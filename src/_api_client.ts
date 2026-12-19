/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import pRetry from 'p-retry';
import {GOOGLE_AI_API_DEFAULT_VERSION} from './_api_default_version.js';
import {Auth} from './_auth.js';
import {Downloader} from './_downloader.js';
import {Uploader} from './_uploader.js';
import {uploadToFileSearchStoreConfigToMldev} from './converters/_filesearchstores_converters.js';
import {ApiError} from './errors.js';
import * as types from './types.js';

const CONTENT_TYPE_HEADER = 'Content-Type';
const SERVER_TIMEOUT_HEADER = 'X-Server-Timeout';
const USER_AGENT_HEADER = 'User-Agent';
export const GOOGLE_API_CLIENT_HEADER = 'x-goog-api-client';
export const SDK_VERSION = '3.12.0'; // x-release-please-version
const LIBRARY_LABEL = `google-genai-sdk/${SDK_VERSION}`;
const VERTEX_AI_API_DEFAULT_VERSION = 'v1beta1';
export {GOOGLE_AI_API_DEFAULT_VERSION};

let defaultGoogleAiApiVersionOverride: string | undefined;

/**
 * Overrides the default API version for the Gemini Developer API.
 *
 * @internal
 */
export function setDefaultGoogleAiApiVersion(version?: string) {
  defaultGoogleAiApiVersionOverride = version;
}

const MULTI_REGIONAL_LOCATIONS = new Set<string>(['us', 'eu']);

/**
 * Partial definiion of the NodeJS.Timeout.
 * https://nodejs.org/api/timers.html#timeoutunref
 *
 * Importing the full nodejs typings rewrites setTimeout / clearTimeout
 * signatures on web builds. This causes compile errors in code that stores the
 * timeout handle in an explicitly typed variable. E.g.:
 * ```
 * let timeoutHandle = 0;
 * timeoutHandle = setTimeout(() => {}, 1000);
 * ```
 */
declare interface NodeJSTimeout {
  unref(): this;
}

const UNDICI_GLOBAL_DISPATCHER_SYMBOL = Symbol.for('undici.globalDispatcher.1');

function isNodeRuntime(): boolean {
  const globals = globalThis as {
    process?: {versions?: {node?: string}};
  };
  return typeof globals.process?.versions?.node === 'string';
}

/**
 * Returns a per-request Undici dispatcher that delegates to the global
 * dispatcher with Undici's own header/body timeouts disabled (0).
 *
 * In Node.js, the built-in fetch is backed by Undici, whose default 300s
 * headersTimeout/bodyTimeout would kill long requests (e.g. long-decode) on
 * their own. Like the other SDKs, there is no client-side timeout by default
 * (the server bounds requests: 10 min unary, 20 min streaming); an explicit
 * `httpOptions.timeout` is enforced separately by the SDK's abort timer.
 */
function createUndiciNoTimeoutDispatcher(): unknown {
  return {
    dispatch(opts: Record<string, unknown>, handler: unknown) {
      let globalDispatcher = (
        globalThis as unknown as Record<
          symbol,
          {dispatch?: (o: unknown, h: unknown) => unknown}
        >
      )[UNDICI_GLOBAL_DISPATCHER_SYMBOL];
      if (!globalDispatcher && typeof Headers !== 'undefined') {
        // Trigger Node's lazy Undici initialization if not yet initialized.
        new Headers();
        globalDispatcher = (
          globalThis as unknown as Record<
            symbol,
            {dispatch?: (o: unknown, h: unknown) => unknown}
          >
        )[UNDICI_GLOBAL_DISPATCHER_SYMBOL];
      }
      if (
        !globalDispatcher ||
        typeof globalDispatcher.dispatch !== 'function'
      ) {
        throw new Error('Undici globalDispatcher is not available.');
      }
      return globalDispatcher.dispatch(
        {
          ...opts,
          headersTimeout: 0,
          bodyTimeout: 0,
        },
        handler,
      );
    },
  };
}

/** The abort plumbing for a single HTTP attempt. */
interface AttemptSignal {
  /** Undefined when neither a timeout nor a caller signal is in play. */
  signal?: AbortSignal;
  /**
   * Clears the timeout and detaches the caller-signal listener.
   *
   * Only call this once the response is known to be discarded: the timeout is
   * expected to stay armed while the caller consumes the response body.
   */
  dispose: () => void;
}

/**
 * Creates the abort plumbing for one attempt.
 *
 * A fresh signal per attempt is what makes `HttpOptions.timeout` a per-attempt
 * deadline rather than a budget shared across every retry and backoff.
 */
function createAttemptSignal(
  timeout?: number,
  callerSignal?: AbortSignal,
): AttemptSignal {
  const noop = () => {};
  if (!(timeout && timeout > 0) && !callerSignal) {
    return {signal: undefined, dispose: noop};
  }

  const controller = new AbortController();
  let timeoutHandle: ReturnType<typeof setTimeout> | undefined;

  if (timeout && timeout > 0) {
    timeoutHandle = setTimeout(() => controller.abort(), timeout);
    if (
      timeoutHandle &&
      typeof (timeoutHandle as unknown as NodeJSTimeout).unref === 'function'
    ) {
      // call unref to prevent nodejs process from hanging, see
      // https://nodejs.org/api/timers.html#timeoutunref
      (timeoutHandle as unknown as NodeJSTimeout).unref();
    }
  }

  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) {
      controller.abort();
    } else {
      callerSignal.addEventListener('abort', onCallerAbort);
    }
  }

  return {
    signal: controller.signal,
    dispose: () => {
      if (timeoutHandle !== undefined) {
        clearTimeout(timeoutHandle);
      }
      callerSignal?.removeEventListener('abort', onCallerAbort);
    },
  };
}

// Default retry options.
// The config is based on https://cloud.google.com/storage/docs/retry-strategy.
// LINT.IfChange
const DEFAULT_RETRY_ATTEMPTS = 5; // Including the initial call
const DEFAULT_RETRY_INITIAL_DELAY = 1.0; // seconds
const DEFAULT_RETRY_MAX_DELAY = 60.0; // seconds
const DEFAULT_RETRY_EXP_BASE = 2;
const DEFAULT_RETRY_JITTER = 1;
const DEFAULT_RETRY_HTTP_STATUS_CODES = [
  408, // Request timeout
  429, // Too many requests
  500, // Internal server error
  502, // Bad gateway
  503, // Service unavailable
  504, // Gateway timeout
  529, // Overloaded
];
// LINT.ThenChange(//depot/google3/third_party/py/google/genai/_api_client.py)

/**
 * Options for initializing the ApiClient. The ApiClient uses the parameters
 * for authentication purposes as well as to infer if SDK should send the
 * request to Vertex AI or Gemini API.
 */
export interface ApiClientInitOptions {
  /**
   * The object used for adding authentication headers to API requests.
   */
  auth: Auth;
  /**
   * The uploader to use for uploading files. This field is required for
   * creating a client, will be set through the Node_client or Web_client.
   */
  uploader: Uploader;
  /**
   * Optional. The downloader to use for downloading files. This field is
   * required for creating a client, will be set through the Node_client or
   * Web_client.
   */
  downloader: Downloader;
  /**
   * Optional. The Google Cloud project ID for Vertex AI users.
   * It is not the numeric project name.
   * If not provided, SDK will try to resolve it from runtime environment.
   */
  project?: string;
  /**
   * Optional. The Google Cloud project location for Vertex AI users.
   * If not provided, SDK will try to resolve it from runtime environment.
   */
  location?: string;
  /**
   * The API Key. This is required for Gemini API users.
   */
  apiKey?: string;
  /**
   * Optional. Set to true if you intend to call Vertex AI endpoints.
   * If unset, default SDK behavior is to call Gemini API.
   */
  vertexai?: boolean;
  /**
   * Optional. The API version for the endpoint.
   * If unset, SDK will choose a default api version.
   */
  apiVersion?: string;
  /**
   * Optional. A set of customizable configuration for HTTP requests.
   */
  httpOptions?: types.HttpOptions;
  /**
   * Optional. An extra string to append at the end of the User-Agent header.
   *
   * This can be used to e.g specify the runtime and its version.
   */
  userAgentExtra?: string;
}

/**
 * Represents the necessary information to send a request to an API endpoint.
 * This interface defines the structure for constructing and executing HTTP
 * requests.
 */
export interface HttpRequest {
  /**
   * URL path from the modules, this path is appended to the base API URL to
   * form the complete request URL.
   *
   * If you wish to set full URL, use httpOptions.baseUrl instead. Example to
   * set full URL in the request:
   *
   * const request: HttpRequest = {
   *   path: '',
   *   httpOptions: {
   *     baseUrl: 'https://<custom-full-url>',
   *     apiVersion: '',
   *   },
   *   httpMethod: 'GET',
   * };
   *
   * The result URL will be: https://<custom-full-url>
   *
   */
  path: string;
  /**
   * Optional query parameters to be appended to the request URL.
   */
  queryParams?: Record<string, string>;
  /**
   * Optional request body in json string or Blob format, GET request doesn't
   * need a request body.
   */
  body?: string | Blob;
  /**
   * The HTTP method to be used for the request.
   */
  httpMethod: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  /**
   * Optional set of customizable configuration for HTTP requests.
   */
  httpOptions?: types.HttpOptions;
  /**
   * Optional abort signal which can be used to cancel the request.
   */
  abortSignal?: AbortSignal;
}

/**
 * The ApiClient class is used to send requests to the Gemini API or Vertex AI
 * endpoints.
 *
 * WARNING: This is an internal API and may change without notice. Direct usage
 * is not supported and may break your application.
 */
export class ApiClient {
  readonly clientOptions: ApiClientInitOptions;
  private readonly customBaseUrl?: string;
  constructor(opts: ApiClientInitOptions) {
    this.clientOptions = {
      ...opts,
    };

    this.customBaseUrl = opts.httpOptions?.baseUrl;

    const initHttpOptions: types.HttpOptions = {};

    if (this.clientOptions.vertexai) {
      if (
        !this.clientOptions.location &&
        !this.clientOptions.apiKey &&
        !this.customBaseUrl
      ) {
        this.clientOptions.location = 'global';
      }

      const hasSufficientAuth =
        (this.clientOptions.project && this.clientOptions.location) ||
        this.clientOptions.apiKey;

      if (!hasSufficientAuth && !this.customBaseUrl) {
        throw new Error(
          'Authentication is not set up. Please provide either a project and location, or an API key, or a custom base URL.',
        );
      }

      const hasConstructorAuth =
        (opts.project && opts.location) || !!opts.apiKey;

      if (this.customBaseUrl && !hasConstructorAuth) {
        initHttpOptions.baseUrl = this.customBaseUrl;
        this.clientOptions.project = undefined;
        this.clientOptions.location = undefined;
      } else if (
        (this.clientOptions.apiKey && !this.clientOptions.project) ||
        this.clientOptions.location === 'global'
      ) {
        // Vertex Express or global endpoint case.
        initHttpOptions.baseUrl = 'https://aiplatform.googleapis.com/';
      } else if (
        this.clientOptions.project &&
        this.clientOptions.location &&
        MULTI_REGIONAL_LOCATIONS.has(this.clientOptions.location)
      ) {
        initHttpOptions.baseUrl = `https://aiplatform.${this.clientOptions.location}.rep.googleapis.com/`;
      } else if (this.clientOptions.project && this.clientOptions.location) {
        initHttpOptions.baseUrl = `https://${this.clientOptions.location}-aiplatform.googleapis.com/`;
      }

      initHttpOptions.apiVersion =
        this.clientOptions.apiVersion ?? VERTEX_AI_API_DEFAULT_VERSION;
    } else {
      // Gemini API
      if (!this.clientOptions.apiKey) {
        console.warn('API key should be set when using the Gemini API.');
      }
      initHttpOptions.apiVersion =
        this.clientOptions.apiVersion ??
        defaultGoogleAiApiVersionOverride ??
        GOOGLE_AI_API_DEFAULT_VERSION;
      initHttpOptions.baseUrl = `https://generativelanguage.googleapis.com/`;
    }

    initHttpOptions.headers = this.getDefaultHeaders();

    this.clientOptions.httpOptions = initHttpOptions;

    if (opts.httpOptions) {
      this.clientOptions.httpOptions = this.patchHttpOptions(
        initHttpOptions,
        opts.httpOptions,
      );
    }
  }

  isVertexAI(): boolean {
    return this.clientOptions.vertexai ?? false;
  }

  getProject() {
    return this.clientOptions.project;
  }

  getLocation() {
    return this.clientOptions.location;
  }

  getCustomBaseUrl(): string | undefined {
    return this.customBaseUrl;
  }

  async getAuthHeaders(): Promise<Headers> {
    const headers = new Headers();
    await this.clientOptions.auth.addAuthHeaders(headers);
    return headers;
  }

  getApiVersion() {
    if (
      this.clientOptions.httpOptions &&
      this.clientOptions.httpOptions.apiVersion !== undefined
    ) {
      return this.clientOptions.httpOptions.apiVersion;
    }
    throw new Error('API version is not set.');
  }

  getBaseUrl() {
    if (
      this.clientOptions.httpOptions &&
      this.clientOptions.httpOptions.baseUrl !== undefined
    ) {
      return this.clientOptions.httpOptions.baseUrl;
    }
    throw new Error('Base URL is not set.');
  }

  getRequestUrl() {
    return this.getRequestUrlInternal(this.clientOptions.httpOptions);
  }

  getHeaders() {
    if (
      this.clientOptions.httpOptions &&
      this.clientOptions.httpOptions.headers !== undefined
    ) {
      return this.clientOptions.httpOptions.headers;
    } else {
      throw new Error('Headers are not set.');
    }
  }

  getFetch(): types.Fetch | undefined {
    return this.clientOptions.httpOptions?.fetch;
  }

  /**
   * Returns the configured HTTP timeout in milliseconds, if any.
   */
  getTimeout(): number | undefined {
    return this.clientOptions.httpOptions?.timeout;
  }

  private getRequestUrlInternal(httpOptions?: types.HttpOptions) {
    if (
      !httpOptions ||
      httpOptions.baseUrl === undefined ||
      httpOptions.apiVersion === undefined
    ) {
      throw new Error('HTTP options are not correctly set.');
    }
    const baseUrl = httpOptions.baseUrl.endsWith('/')
      ? httpOptions.baseUrl.slice(0, -1)
      : httpOptions.baseUrl;
    const urlElement: Array<string> = [baseUrl];
    if (httpOptions.apiVersion && httpOptions.apiVersion !== '') {
      urlElement.push(httpOptions.apiVersion);
    }
    return urlElement.join('/');
  }

  getBaseResourcePath() {
    return `projects/${this.clientOptions.project}/locations/${
      this.clientOptions.location
    }`;
  }

  getApiKey() {
    return this.clientOptions.apiKey;
  }

  getWebsocketBaseUrl() {
    const baseUrl = this.getBaseUrl();
    const urlParts = new URL(baseUrl);
    urlParts.protocol = urlParts.protocol == 'http:' ? 'ws' : 'wss';
    return urlParts.toString();
  }

  setBaseUrl(url: string) {
    if (this.clientOptions.httpOptions) {
      this.clientOptions.httpOptions.baseUrl = url;
    } else {
      throw new Error('HTTP options are not correctly set.');
    }
  }

  private resolveApiVersionInPath(path: string, apiVersion: string): string {
    const placeholder = '{api_version}';
    if (apiVersion !== '') {
      return path.replaceAll(placeholder, apiVersion);
    }
    return path
      .replaceAll(`${placeholder}/`, '')
      .replaceAll(`/${placeholder}`, '')
      .replaceAll(placeholder, '');
  }

  private constructUrl(
    path: string,
    httpOptions: types.HttpOptions,
    prependProjectLocation: boolean,
  ): URL {
    if (path.includes('{api_version}')) {
      if (
        !httpOptions ||
        httpOptions.baseUrl === undefined ||
        httpOptions.apiVersion === undefined
      ) {
        throw new Error('HTTP options are not correctly set.');
      }
      const baseUrl = httpOptions.baseUrl.endsWith('/')
        ? httpOptions.baseUrl.slice(0, -1)
        : httpOptions.baseUrl;
      const urlElement: Array<string> = [baseUrl];
      if (prependProjectLocation) {
        urlElement.push(this.getBaseResourcePath());
      }
      const resolvedPath = this.resolveApiVersionInPath(
        path,
        httpOptions.apiVersion,
      );
      if (resolvedPath !== '') {
        urlElement.push(resolvedPath);
      }
      return new URL(`${urlElement.join('/')}`);
    }
    const urlElement: Array<string> = [this.getRequestUrlInternal(httpOptions)];
    if (prependProjectLocation) {
      urlElement.push(this.getBaseResourcePath());
    }
    if (path !== '') {
      urlElement.push(path);
    }
    const url = new URL(`${urlElement.join('/')}`);

    return url;
  }

  private shouldPrependVertexProjectPath(
    request: HttpRequest,
    httpOptions: types.HttpOptions,
  ): boolean {
    if (
      httpOptions.baseUrl &&
      httpOptions.baseUrlResourceScope === types.ResourceScope.COLLECTION
    ) {
      return false;
    }
    if (!this.clientOptions.vertexai) {
      return false;
    }
    if (!this.clientOptions.project || !this.clientOptions.location) {
      return false;
    }
    if (request.path.startsWith('projects/')) {
      // Assume the path already starts with
      // `projects/<project>/location/<location>`.
      return false;
    }
    if (
      request.httpMethod === 'GET' &&
      request.path.startsWith('publishers/google/models')
    ) {
      // These paths are used by Vertex's models.get and models.list
      // calls. For base models Vertex does not accept a project/location
      // prefix (for tuned model the prefix is required).
      return false;
    }
    return true;
  }

  async request(request: HttpRequest): Promise<types.HttpResponse> {
    let patchedHttpOptions = this.clientOptions.httpOptions!;
    if (request.httpOptions) {
      patchedHttpOptions = this.patchHttpOptions(
        this.clientOptions.httpOptions!,
        request.httpOptions,
      );
    }

    const prependProjectLocation = this.shouldPrependVertexProjectPath(
      request,
      patchedHttpOptions,
    );
    const url = this.constructUrl(
      request.path,
      patchedHttpOptions,
      prependProjectLocation,
    );
    if (request.queryParams) {
      for (const [key, value] of Object.entries(request.queryParams)) {
        url.searchParams.append(key, String(value));
      }
    }
    let requestInit: RequestInit = {};
    if (request.httpMethod === 'GET') {
      if (request.body && request.body !== '{}') {
        throw new Error(
          'Request body should be empty for GET request, but got non empty request body',
        );
      }
    } else {
      requestInit.body = request.body;
    }
    requestInit = await this.includeExtraHttpOptionsToRequestInit(
      requestInit,
      patchedHttpOptions,
      url.toString(),
    );
    return this.unaryApiCall(
      url,
      requestInit,
      request.httpMethod,
      patchedHttpOptions.retryOptions,
      patchedHttpOptions.timeout,
      request.abortSignal,
      patchedHttpOptions.fetch,
    );
  }

  private patchHttpOptions(
    baseHttpOptions: types.HttpOptions,
    requestHttpOptions: types.HttpOptions,
  ): types.HttpOptions {
    const patchedHttpOptions = JSON.parse(
      JSON.stringify(baseHttpOptions),
    ) as types.HttpOptions;
    if (baseHttpOptions.fetch) {
      patchedHttpOptions.fetch = baseHttpOptions.fetch;
    }

    for (const [key, value] of Object.entries(requestHttpOptions)) {
      // Records compile to objects.
      if (typeof value === 'object') {
        // @ts-expect-error TS2345TS7053: Element implicitly has an 'any' type
        // because expression of type 'string' can't be used to index type
        // 'HttpOptions'.
        patchedHttpOptions[key] = {...patchedHttpOptions[key], ...value};
      } else if (value !== undefined) {
        // @ts-expect-error TS2345TS7053: Element implicitly has an 'any' type
        // because expression of type 'string' can't be used to index type
        // 'HttpOptions'.
        patchedHttpOptions[key] = value;
      }
    }
    return patchedHttpOptions;
  }

  async requestStream(
    request: HttpRequest,
  ): Promise<AsyncGenerator<types.HttpResponse>> {
    let patchedHttpOptions = this.clientOptions.httpOptions!;
    if (request.httpOptions) {
      patchedHttpOptions = this.patchHttpOptions(
        this.clientOptions.httpOptions!,
        request.httpOptions,
      );
    }

    const prependProjectLocation = this.shouldPrependVertexProjectPath(
      request,
      patchedHttpOptions,
    );
    const url = this.constructUrl(
      request.path,
      patchedHttpOptions,
      prependProjectLocation,
    );
    if (!url.searchParams.has('alt') || url.searchParams.get('alt') !== 'sse') {
      url.searchParams.set('alt', 'sse');
    }
    let requestInit: RequestInit = {};
    requestInit.body = request.body;
    requestInit = await this.includeExtraHttpOptionsToRequestInit(
      requestInit,
      patchedHttpOptions,
      url.toString(),
    );
    return this.streamApiCall(
      url,
      requestInit,
      request.httpMethod,
      patchedHttpOptions.retryOptions,
      patchedHttpOptions.timeout,
      request.abortSignal,
      patchedHttpOptions.fetch,
    );
  }

  private async includeExtraHttpOptionsToRequestInit(
    requestInit: RequestInit,
    httpOptions: types.HttpOptions,
    url: string,
  ): Promise<RequestInit> {
    if (
      isNodeRuntime() &&
      !httpOptions?.fetch &&
      !('dispatcher' in requestInit)
    ) {
      (requestInit as Record<string, unknown>)['dispatcher'] =
        createUndiciNoTimeoutDispatcher();
    }
    if (httpOptions && httpOptions.extraBody !== null) {
      includeExtraBodyToRequestInit(
        requestInit,
        httpOptions.extraBody as Record<string, unknown>,
      );
    }
    requestInit.headers = await this.getHeadersInternal(httpOptions, url);
    return requestInit;
  }

  private async unaryApiCall(
    url: URL,
    requestInit: RequestInit,
    httpMethod: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    retryOptions?: types.HttpRetryOptions,
    timeout?: number,
    abortSignal?: AbortSignal,
    fetchFn?: types.Fetch,
  ): Promise<types.HttpResponse> {
    return this.apiCall(
      url.toString(),
      {
        ...requestInit,
        method: httpMethod,
      },
      retryOptions,
      timeout,
      abortSignal,
      fetchFn,
    )
      .then(async (response) => {
        await throwErrorIfNotOK(response);
        return new types.HttpResponse(response);
      })
      .catch((e) => {
        if (e instanceof Error) {
          throw e;
        } else {
          throw new Error(`exception ${e} sending request`, {cause: e});
        }
      });
  }

  private async streamApiCall(
    url: URL,
    requestInit: RequestInit,
    httpMethod: 'GET' | 'POST' | 'PATCH' | 'DELETE',
    retryOptions?: types.HttpRetryOptions,
    timeout?: number,
    abortSignal?: AbortSignal,
    fetchFn?: types.Fetch,
  ): Promise<AsyncGenerator<types.HttpResponse>> {
    return this.apiCall(
      url.toString(),
      {
        ...requestInit,
        method: httpMethod,
      },
      retryOptions,
      timeout,
      abortSignal,
      fetchFn,
    )
      .then(async (response) => {
        await throwErrorIfNotOK(response);
        return this.processStreamResponse(response);
      })
      .catch((e) => {
        if (e instanceof Error) {
          throw e;
        } else {
          throw new Error(`exception ${e} sending request`, {cause: e});
        }
      });
  }

  async *processStreamResponse(
    response: Response,
  ): AsyncGenerator<types.HttpResponse> {
    const reader = response?.body?.getReader();
    const decoder = new TextDecoder('utf-8');
    if (!reader) {
      throw new Error('Response body is empty');
    }

    try {
      let buffer = '';
      const dataPrefix = 'data:';
      const delimiters = ['\n\n', '\r\r', '\r\n\r\n'];

      while (true) {
        const {done, value} = await reader.read();
        if (done) {
          if (buffer.trim().length > 0) {
            throw new Error('Incomplete JSON segment at the end');
          }
          break;
        }
        const chunkString = decoder.decode(value, {stream: true});

        // Parse and throw an error if the chunk contains an error.
        throwIfStreamErrorChunk(chunkString);
        buffer += chunkString;

        let delimiterIndex = -1;
        let delimiterLength = 0;

        while (true) {
          delimiterIndex = -1;
          delimiterLength = 0;

          for (const delimiter of delimiters) {
            const index = buffer.indexOf(delimiter);
            if (
              index !== -1 &&
              (delimiterIndex === -1 || index < delimiterIndex)
            ) {
              delimiterIndex = index;
              delimiterLength = delimiter.length;
            }
          }

          if (delimiterIndex === -1) {
            break; // No complete event in buffer
          }

          const eventString = buffer.substring(0, delimiterIndex);
          buffer = buffer.substring(delimiterIndex + delimiterLength);

          const trimmedEvent = eventString.trim();

          if (trimmedEvent.startsWith(dataPrefix)) {
            const processedChunkString = trimmedEvent
              .substring(dataPrefix.length)
              .trim();
            throwIfStreamErrorChunk(processedChunkString);
            try {
              const partialResponse = new Response(processedChunkString, {
                headers: response?.headers,
                status: response?.status,
                statusText: response?.statusText,
              });
              yield new types.HttpResponse(partialResponse);
            } catch (e) {
              throw new Error(
                `exception parsing stream chunk ${processedChunkString}. ${e}`,
              );
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }
  }
  private async apiCall(
    url: string,
    requestInit: RequestInit,
    retryOptions?: types.HttpRetryOptions,
    timeout?: number,
    abortSignal?: AbortSignal,
    fetchFn?: types.Fetch,
  ): Promise<Response> {
    const fetchFunc = fetchFn ?? fetch;
    const retryableStatusCodes =
      retryOptions?.httpStatusCodes ?? DEFAULT_RETRY_HTTP_STATUS_CODES;
    const runFetch = async () => {
      // A fresh signal per attempt, so that `timeout` bounds this attempt
      // rather than the whole retry sequence.
      const attempt = createAttemptSignal(timeout, abortSignal);
      let response: Response;
      try {
        response = await fetchFunc(url, {
          ...requestInit,
          signal: attempt.signal,
        });
      } catch (e) {
        attempt.dispose();
        throw e;
      }
      // Every response, including errors and retried attempts, may carry
      // Agent-Message warnings.
      warnFromAgentMessageHeaders(response.headers);

      if (
        !retryOptions ||
        response.ok ||
        !retryableStatusCodes.includes(response.status)
      ) {
        // Either a success, or a failure that must not be retried.
        //
        // The attempt is deliberately not disposed: ownership of the response
        // passes to the caller, and the timeout must stay armed while the body
        // is consumed.
        return response;
      }

      // Retryable failure, and this response is about to be discarded, so the
      // attempt's timeout is no longer needed.
      try {
        // Throw the typed `ApiError` so that callers can still rely on
        // `error.status` once the retries are exhausted.
        await throwErrorIfNotOK(response);
      } finally {
        attempt.dispose();
      }
      // Unreachable: throwErrorIfNotOK always throws for a non-ok response.
      return response;
    };

    if (!retryOptions) {
      return runFetch();
    }

    // `attempts` counts the initial call, so p-retry gets one less.
    const attempts = Math.max(
      1,
      retryOptions.attempts ?? DEFAULT_RETRY_ATTEMPTS,
    );
    const minTimeout = Math.round(
      (retryOptions.initialDelay ?? DEFAULT_RETRY_INITIAL_DELAY) * 1000,
    );

    const maxTimeout = Math.max(
      minTimeout,
      Math.round((retryOptions.maxDelay ?? DEFAULT_RETRY_MAX_DELAY) * 1000),
    );
    return pRetry(runFetch, {
      retries: attempts - 1,
      factor: retryOptions.expBase ?? DEFAULT_RETRY_EXP_BASE,
      minTimeout,
      maxTimeout,
      randomize: (retryOptions.jitter ?? DEFAULT_RETRY_JITTER) > 0,
      onFailedAttempt: (info: unknown) => {
        if (abortSignal?.aborted) {
          throw (info as {error?: Error}).error ?? (info as Error);
        }
      },
    });
  }

  getDefaultHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};

    const versionHeaderValue =
      LIBRARY_LABEL + ' ' + this.clientOptions.userAgentExtra;

    headers[USER_AGENT_HEADER] = versionHeaderValue;
    headers[GOOGLE_API_CLIENT_HEADER] = versionHeaderValue;
    headers[CONTENT_TYPE_HEADER] = 'application/json';

    return headers;
  }

  private async getHeadersInternal(
    httpOptions: types.HttpOptions | undefined,
    url: string,
  ): Promise<Headers> {
    const headers = new Headers();
    if (httpOptions && httpOptions.headers) {
      for (const [key, value] of Object.entries(httpOptions.headers)) {
        headers.append(key, value);
      }
    }
    // Append a timeout header if it is set, note that the timeout option is
    // in milliseconds but the header is in seconds.
    // NOTE: This is intentionally outside the httpOptions.headers guard above
    // so that the X-Server-Timeout header is always sent whenever a timeout
    // is configured, even if the caller did not supply any custom headers.
    if (httpOptions?.timeout && httpOptions.timeout > 0) {
      headers.append(
        SERVER_TIMEOUT_HEADER,
        String(Math.ceil(httpOptions.timeout / 1000)),
      );
    }
    await this.clientOptions.auth.addAuthHeaders(headers, url);
    return headers;
  }

  private getFileName(file: string | Blob): string {
    let fileName: string = '';
    if (typeof file === 'string') {
      fileName = file.replace(/[/\\]+$/, '');
      fileName = fileName.split(/[/\\]/).pop() ?? '';
    }
    return fileName;
  }

  /**
   * Uploads a file asynchronously using Gemini API only, this is not supported
   * in Vertex AI.
   *
   * @param file The string path to the file to be uploaded or a Blob object.
   * @param config Optional parameters specified in the `UploadFileConfig`
   *     interface. @see {@link types.UploadFileConfig}
   * @return A promise that resolves to a `File` object.
   * @throws An error if called on a Vertex AI client.
   * @throws An error if the `mimeType` is not provided and can not be inferred,
   */
  async uploadFile(
    file: string | Blob,
    config?: types.UploadFileConfig,
  ): Promise<types.File> {
    const fileToUpload: types.File = {};
    if (config != null) {
      fileToUpload.mimeType = config.mimeType;
      fileToUpload.name = config.name;
      fileToUpload.displayName = config.displayName;
    }

    if (fileToUpload.name && !fileToUpload.name.startsWith('files/')) {
      fileToUpload.name = `files/${fileToUpload.name}`;
    }

    const uploader = this.clientOptions.uploader;
    const fileStat = await uploader.stat(file);
    fileToUpload.sizeBytes = String(fileStat.size);
    const mimeType = config?.mimeType ?? fileStat.type;
    if (mimeType === undefined || mimeType === '') {
      throw new Error(
        'Can not determine mimeType. Please provide mimeType in the config.',
      );
    }
    fileToUpload.mimeType = mimeType;
    const body: Record<string, unknown> = {
      file: fileToUpload,
    };
    const fileName = this.getFileName(file);
    const uploadUrl = await this.fetchUploadUrl(
      'upload/{api_version}/files',
      fileToUpload.sizeBytes,
      fileToUpload.mimeType,
      fileName,
      body,
      config?.httpOptions,
    );
    return uploader.upload(file, uploadUrl, this);
  }

  /**
   * Uploads a file to a given file search store asynchronously using Gemini API only, this is not supported
   * in Vertex AI.
   *
   * @param fileSearchStoreName The name of the file search store to upload the file to.
   * @param file The string path to the file to be uploaded or a Blob object.
   * @param config Optional parameters specified in the `UploadFileConfig`
   *     interface. @see {@link UploadFileConfig}
   * @return A promise that resolves to a `File` object.
   * @throws An error if called on a Vertex AI client.
   * @throws An error if the `mimeType` is not provided and can not be inferred,
   */
  async uploadFileToFileSearchStore(
    fileSearchStoreName: string,
    file: string | Blob,
    config?: types.UploadToFileSearchStoreConfig,
  ): Promise<types.UploadToFileSearchStoreOperation> {
    const uploader = this.clientOptions.uploader;
    const fileStat = await uploader.stat(file);
    const sizeBytes = String(fileStat.size);
    const mimeType = config?.mimeType ?? fileStat.type;
    if (mimeType === undefined || mimeType === '') {
      throw new Error(
        'Can not determine mimeType. Please provide mimeType in the config.',
      );
    }
    const path = `upload/{api_version}/${fileSearchStoreName}:uploadToFileSearchStore`;
    const fileName = this.getFileName(file);
    const body: Record<string, unknown> = {};
    if (config != null) {
      uploadToFileSearchStoreConfigToMldev(config, body);
    }
    const uploadUrl = await this.fetchUploadUrl(
      path,
      sizeBytes,
      mimeType,
      fileName,
      body,
      config?.httpOptions,
    );
    return uploader.uploadToFileSearchStore(file, uploadUrl, this);
  }

  /**
   * Downloads a file asynchronously to the specified path.
   *
   * @params params - The parameters for the download request, see {@link
   * types.DownloadFileParameters}
   */
  async downloadFile(params: types.DownloadFileParameters): Promise<void> {
    const downloader = this.clientOptions.downloader;
    await downloader.download(params, this);
  }

  private async fetchUploadUrl(
    path: string,
    sizeBytes: string,
    mimeType: string,
    fileName: string,
    body: Record<string, unknown>,
    configHttpOptions?: types.HttpOptions,
  ): Promise<string> {
    const httpOptions: types.HttpOptions = {
      ...configHttpOptions,
      headers: {
        ...configHttpOptions?.headers,
        'Content-Type': 'application/json',
        'X-Goog-Upload-Protocol': 'resumable',
        'X-Goog-Upload-Command': 'start',
        'X-Goog-Upload-Header-Content-Length': `${sizeBytes}`,
        'X-Goog-Upload-Header-Content-Type': `${mimeType}`,
        ...(fileName ? {'X-Goog-Upload-File-Name': fileName} : {}),
      },
    };

    const httpResponse = await this.request({
      path,
      body: JSON.stringify(body),
      httpMethod: 'POST',
      httpOptions,
    });

    if (!httpResponse || !httpResponse?.headers) {
      throw new Error(
        'Server did not return an HttpResponse or the returned HttpResponse did not have headers.',
      );
    }

    const uploadUrl: string | undefined =
      httpResponse?.headers?.['x-goog-upload-url'];
    if (uploadUrl === undefined) {
      throw new Error(
        'Failed to get upload url. Server did not return the x-google-upload-url in the headers',
      );
    }
    return uploadUrl;
  }
}

function throwIfStreamErrorChunk(chunkString: string) {
  try {
    const chunkJson = JSON.parse(chunkString) as Record<string, unknown>;
    if (
      chunkJson !== null &&
      typeof chunkJson === 'object' &&
      'error' in chunkJson &&
      chunkJson['error'] !== null &&
      typeof chunkJson['error'] === 'object'
    ) {
      const errorJson = chunkJson['error'] as Record<string, unknown>;
      const status = errorJson['status'] as string;
      const code = errorJson['code'] as number;
      const errorMessage = `got status: ${status}. ${JSON.stringify(
        chunkJson,
      )}`;
      if (typeof code === 'number' && code >= 400 && code < 600) {
        throw new ApiError({
          message: errorMessage,
          status: code,
        });
      }
    }
  } catch (e: unknown) {
    const error = e as Error;
    if (error?.name === 'ApiError') {
      throw e;
    }
  }
}

async function throwErrorIfNotOK(response: Response | undefined) {
  if (response === undefined) {
    throw new Error('response is undefined');
  }
  if (!response.ok) {
    const status: number = response.status;
    let errorBody: Record<string, unknown>;
    if (response.headers.get('content-type')?.includes('application/json')) {
      errorBody = await response.json();
    } else {
      errorBody = {
        error: {
          message: await response.text(),
          code: response.status,
          status: response.statusText,
        },
      };
    }
    const errorMessage = JSON.stringify(errorBody);
    if (status >= 400 && status < 600) {
      const apiError = new ApiError({
        message: errorMessage,
        status: status,
      });
      throw apiError;
    }
    throw new Error(errorMessage);
  }
}

/**
 * Recursively updates the `requestInit.body` with values from an `extraBody` object.
 *
 * If `requestInit.body` is a string, it's assumed to be JSON and will be parsed.
 * The `extraBody` is then deeply merged into this parsed object.
 * If `requestInit.body` is a Blob, `extraBody` will be ignored, and a warning logged,
 * as merging structured data into an opaque Blob is not supported.
 *
 * The function does not enforce that updated values from `extraBody` have the
 * same type as existing values in `requestInit.body`. Type mismatches during
 * the merge will result in a warning, but the value from `extraBody` will overwrite
 * the original. `extraBody` users are responsible for ensuring `extraBody` has the correct structure.
 *
 * @param requestInit The RequestInit object whose body will be updated.
 * @param extraBody The object containing updates to be merged into `requestInit.body`.
 */
export function includeExtraBodyToRequestInit(
  requestInit: RequestInit,
  extraBody: Record<string, unknown>,
) {
  if (!extraBody || Object.keys(extraBody).length === 0) {
    return;
  }

  if (requestInit.body instanceof Blob) {
    console.warn(
      'includeExtraBodyToRequestInit: extraBody provided but current request body is a Blob. extraBody will be ignored as merging is not supported for Blob bodies.',
    );
    return;
  }

  let currentBodyObject: Record<string, unknown> = {};

  // If adding new type to HttpRequest.body, please check the code below to
  // see if we need to update the logic.
  if (typeof requestInit.body === 'string' && requestInit.body.length > 0) {
    try {
      const parsedBody = JSON.parse(requestInit.body);
      if (
        typeof parsedBody === 'object' &&
        parsedBody !== null &&
        !Array.isArray(parsedBody)
      ) {
        currentBodyObject = parsedBody as Record<string, unknown>;
      } else {
        console.warn(
          'includeExtraBodyToRequestInit: Original request body is valid JSON but not a non-array object. Skip applying extraBody to the request body.',
        );
        return;
      }
      /*  eslint-disable-next-line @typescript-eslint/no-unused-vars */
    } catch (e) {
      console.warn(
        'includeExtraBodyToRequestInit: Original request body is not valid JSON. Skip applying extraBody to the request body.',
      );
      return;
    }
  }

  function deepMerge(
    target: Record<string, unknown>,
    source: Record<string, unknown>,
  ): Record<string, unknown> {
    const output = {...target};
    for (const key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        const sourceValue = source[key];
        const targetValue = output[key];
        if (
          sourceValue &&
          typeof sourceValue === 'object' &&
          !Array.isArray(sourceValue) &&
          targetValue &&
          typeof targetValue === 'object' &&
          !Array.isArray(targetValue)
        ) {
          output[key] = deepMerge(
            targetValue as Record<string, unknown>,
            sourceValue as Record<string, unknown>,
          );
        } else {
          if (
            targetValue &&
            sourceValue &&
            typeof targetValue !== typeof sourceValue
          ) {
            console.warn(
              `includeExtraBodyToRequestInit:deepMerge: Type mismatch for key "${key}". Original type: ${typeof targetValue}, New type: ${typeof sourceValue}. Overwriting.`,
            );
          }
          output[key] = sourceValue;
        }
      }
    }
    return output;
  }

  const mergedBody = deepMerge(currentBodyObject, extraBody);
  requestInit.body = JSON.stringify(mergedBody);
}

const AGENT_MESSAGE_HEADER = 'agent-message';
const AGENT_MESSAGE_TOKEN_RE = /^[A-Za-z*][A-Za-z0-9!#$%&'*+.^_`|~:/-]*$/;
// Bounds memory and output if the server ever puts per-request values in
// messages. Real message codes number in the single digits.
const MAX_SEEN_AGENT_MESSAGES = 1000;
const SEEN_AGENT_MESSAGES_SYMBOL = Symbol.for('google.genai.seenAgentMessages');

// Fallback used if the shared set can't be stored on `globalThis` (for example
// in a runtime with frozen globals).
let localSeenAgentMessages: Set<string> | undefined;

/**
 * Returns the process-wide set of Agent-Message warning strings already
 * emitted. The set lives on `globalThis` so duplicate copies of this module
 * share it. Created lazily, never at import time.
 */
function getSeenAgentMessages(): Set<string> {
  const globals = globalThis as Record<symbol, Set<string> | undefined>;
  let seen = globals[SEEN_AGENT_MESSAGES_SYMBOL] ?? localSeenAgentMessages;
  if (!seen) {
    seen = new Set<string>();
    try {
      globals[SEEN_AGENT_MESSAGES_SYMBOL] = seen;
    } catch {
      localSeenAgentMessages = seen;
    }
  }
  return seen;
}

/** Clears the set of emitted Agent-Message warnings. For tests. */
export function clearSeenAgentMessages(): void {
  getSeenAgentMessages().clear();
}

function splitUnquoted(text: string, delimiter: string): string[] | null {
  const parts: string[] = [];
  let start = 0;
  let inQuotes = false;
  let isDisplayString = false;
  let escaped = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (!isDisplayString) {
        if (escaped) {
          escaped = false;
          continue;
        }
        if (ch === '\\') {
          escaped = true;
          continue;
        }
      }
      if (ch === '"') {
        inQuotes = false;
        isDisplayString = false;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        isDisplayString = i > 0 && text[i - 1] === '%';
      } else if (ch === delimiter) {
        parts.push(text.slice(start, i));
        start = i + 1;
      }
    }
  }

  if (inQuotes) {
    return null;
  }
  parts.push(text.slice(start));
  return parts;
}

function unescapeQuotedString(inner: string): string | null {
  const out: string[] = [];
  let escaped = false;
  for (const ch of inner) {
    if (escaped) {
      if (ch !== '"' && ch !== '\\') {
        return null;
      }
      out.push(ch);
      escaped = false;
    } else if (ch === '\\') {
      escaped = true;
    } else if (ch === '"') {
      return null;
    } else {
      out.push(ch);
    }
  }
  if (escaped) {
    return null;
  }
  return out.join('');
}

function decodePercentEncodedUtf8(inner: string): string {
  if (!inner.includes('%')) {
    return inner;
  }
  const encoder = new TextEncoder();
  const bytes: number[] = [];
  const tokens = inner.split(/(%[0-9A-Fa-f]{2})/);
  for (const token of tokens) {
    if (!token) {
      continue;
    }
    if (token.length === 3 && /^%[0-9A-Fa-f]{2}$/.test(token)) {
      bytes.push(parseInt(token.slice(1), 16));
    } else {
      for (const b of encoder.encode(token)) {
        bytes.push(b);
      }
    }
  }
  return new TextDecoder('utf-8', {fatal: false}).decode(new Uint8Array(bytes));
}

function parseStructuredAgentMessageItem(rawItem: string): string | null {
  const item = rawItem.trim();
  if (!item) {
    return null;
  }

  const parts = splitUnquoted(item, ';');
  if (!parts || parts.length < 2) {
    return null;
  }

  const code = parts[0].trim();
  if (!AGENT_MESSAGE_TOKEN_RE.test(code)) {
    return null;
  }

  let msgValue: string | null = null;
  for (const rawParam of parts.slice(1)) {
    const param = rawParam.trim();
    if (!param) {
      return null;
    }
    const eqIndex = param.indexOf('=');
    if (eqIndex === -1) {
      if (!AGENT_MESSAGE_TOKEN_RE.test(param)) {
        return null;
      }
      continue;
    }

    const key = param.slice(0, eqIndex).trim();
    const val = param.slice(eqIndex + 1).trim();
    if (!AGENT_MESSAGE_TOKEN_RE.test(key) || !val) {
      return null;
    }

    if (key === 'msg') {
      if (val.startsWith('%"') && val.endsWith('"') && val.length >= 3) {
        const inner = val.slice(2, -1);
        if (inner.includes('"')) {
          return null;
        }
        msgValue = decodePercentEncodedUtf8(inner);
      } else if (val.startsWith('"') && val.endsWith('"') && val.length >= 2) {
        msgValue = unescapeQuotedString(val.slice(1, -1));
        if (msgValue === null) {
          return null;
        }
      } else {
        return null;
      }
    }
  }

  return msgValue ? msgValue : null;
}

/**
 * Parses an Agent-Message response header into warning strings.
 */
export function parseAgentMessageHeader(headerValue: string): string[] {
  if (typeof headerValue !== 'string') {
    return [];
  }
  const stripped = headerValue.trim();
  if (!stripped) {
    return [];
  }

  // Plain-text fallback for headers that aren't RFC 9651 structured items.
  if (
    !stripped.includes(';') &&
    !stripped.includes('=') &&
    stripped.includes(' ')
  ) {
    if (!stripped.startsWith('"') && !stripped.endsWith('"')) {
      return [stripped];
    }
  }

  const items = splitUnquoted(stripped, ',');
  if (items === null) {
    return [];
  }

  const messages: string[] = [];
  for (const rawItem of items) {
    const msg = parseStructuredAgentMessageItem(rawItem);
    if (msg) {
      messages.push(msg);
    }
  }
  return messages;
}

/**
 * Emits deduplicated console warnings from Agent-Message response headers.
 *
 * Shared by the GenerateContent client and the Interactions (GAOS) hooks so
 * each message is shown at most once per process.
 */
export function warnFromAgentMessageHeaders(
  headers: Headers | undefined,
): void {
  try {
    // `Headers.get` is case-insensitive and joins repeated headers with ", ",
    // which is a valid structured-field list.
    const headerVal = headers?.get(AGENT_MESSAGE_HEADER);
    if (!headerVal) {
      return;
    }
    const seen = getSeenAgentMessages();
    for (const msg of parseAgentMessageHeader(headerVal)) {
      if (!seen.has(msg) && seen.size < MAX_SEEN_AGENT_MESSAGES) {
        seen.add(msg);
        console.warn(`[Gemini API] ${msg}`);
      }
    }
  } catch {
    // Ignore header parsing errors so API calls are never disrupted.
  }
}
