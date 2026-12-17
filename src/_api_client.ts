/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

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
export const SDK_VERSION = '3.11.1'; // x-release-please-version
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

const RETRY_INFO_TYPE_URL = 'type.googleapis.com/google.rpc.RetryInfo';

// Network TypeError messages treated as transient across browsers and Node.js.
const NETWORK_ERROR_MESSAGES = new Set<string>([
  'Failed to fetch', // Chrome
  'NetworkError when attempting to fetch resource.', // Firefox
  'The Internet connection appears to be offline.', // Safari
  'Network request failed', // cross-fetch
  'fetch failed', // Node.js undici
]);

function isRetryableThrownError(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }
  if (error instanceof TypeError) {
    return NETWORK_ERROR_MESSAGES.has(error.message);
  }
  return true;
}

function parseNonNegativeSecondsToMs(
  wholeSecondsStr: string,
  fractionalStr?: string,
): number | undefined {
  const wholeSeconds = Number(wholeSecondsStr);
  if (!Number.isFinite(wholeSeconds) || wholeSeconds < 0) {
    return undefined;
  }
  const frac = fractionalStr ?? '';
  const msPart = Number(frac.slice(0, 3).padEnd(3, '0'));
  const hasSubMs = /[1-9]/.test(frac.slice(3));
  const totalMs = wholeSeconds * 1000 + msPart + (hasSubMs ? 1 : 0);
  return Number.isFinite(totalMs) ? totalMs : undefined;
}

/**
 * Parses a Protobuf Duration value (JSON string like `"30s"` or `"1.5s"`, or
 * `{seconds, nanos}` object) into milliseconds.
 */
function parseProtobufDurationMs(value: unknown): number | undefined {
  if (typeof value === 'string') {
    const match = /^(\d+)(?:\.(\d+))?s$/.exec(value.trim());
    if (!match) {
      return undefined;
    }
    return parseNonNegativeSecondsToMs(match[1], match[2]);
  }
  if (value && typeof value === 'object') {
    const duration = value as {seconds?: unknown; nanos?: unknown};
    if (duration.seconds === undefined && duration.nanos === undefined) {
      return undefined;
    }
    let seconds = 0;
    if (duration.seconds !== undefined) {
      if (typeof duration.seconds === 'number') {
        seconds = duration.seconds;
      } else if (
        typeof duration.seconds === 'string' &&
        /^\d+$/.test(duration.seconds.trim())
      ) {
        seconds = Number(duration.seconds.trim());
      } else {
        return undefined;
      }
    }
    let nanos = 0;
    if (duration.nanos !== undefined) {
      if (typeof duration.nanos === 'number') {
        nanos = duration.nanos;
      } else {
        return undefined;
      }
    }
    if (
      !Number.isFinite(seconds) ||
      seconds < 0 ||
      !Number.isFinite(nanos) ||
      nanos < 0 ||
      nanos >= 1_000_000_000
    ) {
      return undefined;
    }
    const totalMs = Math.ceil(seconds * 1000 + nanos / 1_000_000);
    return Number.isFinite(totalMs) ? totalMs : undefined;
  }
  return undefined;
}

/**
 * Extracts a retry delay in milliseconds from a `google.rpc.RetryInfo` entry
 * in a Google API JSON error payload, if present.
 */
function parseRetryInfoDelayMs(errorBody: unknown): number | undefined {
  const root = Array.isArray(errorBody) ? errorBody[0] : errorBody;
  if (!root || typeof root !== 'object') {
    return undefined;
  }
  const errorObj = (root as {error?: unknown}).error;
  if (!errorObj || typeof errorObj !== 'object') {
    return undefined;
  }
  const details = (errorObj as {details?: unknown}).details;
  if (!Array.isArray(details)) {
    return undefined;
  }
  let maxDelayMs: number | undefined;
  for (const detail of details) {
    if (!detail || typeof detail !== 'object') {
      continue;
    }
    const record = detail as Record<string, unknown>;
    if (record['@type'] !== RETRY_INFO_TYPE_URL) {
      continue;
    }
    const delayMs = parseProtobufDurationMs(record['retryDelay']);
    if (delayMs !== undefined) {
      maxDelayMs =
        maxDelayMs === undefined ? delayMs : Math.max(maxDelayMs, delayMs);
    }
  }
  return maxDelayMs;
}

/**
 * Extracts a retry delay in milliseconds from an HTTP `Retry-After` header
 * (supporting both RFC 9110 delay-seconds and HTTP-date formats).
 */
function parseRetryAfterHeaderMs(
  headers: Headers | undefined,
): number | undefined {
  const rawValue = headers?.get('retry-after');
  if (!rawValue) {
    return undefined;
  }
  const trimmed = rawValue.trim();
  if (trimmed === '') {
    return undefined;
  }
  const secondsMatch = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (secondsMatch) {
    return parseNonNegativeSecondsToMs(secondsMatch[1], secondsMatch[2]);
  }
  // Reject negative numbers before falling through to Date.parse.
  if (/^-\d+(?:\.\d+)?$/.test(trimmed)) {
    return undefined;
  }
  const dateMs = Date.parse(trimmed);
  if (!Number.isNaN(dateMs)) {
    const deltaMs = dateMs - Date.now();
    return deltaMs > 0 ? Math.ceil(deltaMs) : 0;
  }
  return undefined;
}

/**
 * Extracts the server-requested retry delay in milliseconds from
 * `google.rpc.RetryInfo` in the error body and/or the HTTP `Retry-After`
 * header. When both are present, returns the larger delay so retries do not
 * fire before either requested window has elapsed.
 */
function extractServerRetryDelayMs(
  response: Response,
  errorBody: unknown,
): number | undefined {
  const retryInfoMs = parseRetryInfoDelayMs(errorBody);
  const retryAfterMs = parseRetryAfterHeaderMs(response.headers);
  if (retryInfoMs !== undefined && retryAfterMs !== undefined) {
    return Math.max(retryInfoMs, retryAfterMs);
  }
  return retryInfoMs ?? retryAfterMs;
}

function computeBackoffDelayMs(
  retryIndex: number,
  minTimeout: number,
  maxTimeout: number,
  factor: number,
  randomize: boolean,
): number {
  const random = randomize ? Math.random() + 1 : 1;
  const rawDelay = random * minTimeout * Math.pow(factor, retryIndex);
  if (!Number.isFinite(rawDelay)) {
    return maxTimeout;
  }
  return Math.min(Math.round(rawDelay), maxTimeout);
}

/**
 * Computes the retry wait for a server-requested delay (`RetryInfo.retryDelay`
 * or `Retry-After`), applying bounded positive jitter when jitter is enabled
 * to avoid thundering herds while strictly respecting `maxTimeout`.
 */
function computeServerRetryDelayMs(
  serverRetryDelayMs: number,
  maxTimeout: number,
  serverJitterMs: number,
): number {
  if (serverRetryDelayMs >= maxTimeout) {
    return maxTimeout;
  }
  if (serverRetryDelayMs <= 0 || serverJitterMs <= 0) {
    return serverRetryDelayMs;
  }
  const maxJitterMs = Math.min(
    serverRetryDelayMs,
    serverJitterMs,
    maxTimeout - serverRetryDelayMs,
  );
  return serverRetryDelayMs + Math.round(Math.random() * maxJitterMs);
}

function sleepWithAbort(ms: number, abortSignal?: AbortSignal): Promise<void> {
  if (ms <= 0) {
    return Promise.resolve();
  }
  return new Promise<void>((resolve, reject) => {
    if (abortSignal?.aborted) {
      reject(
        abortSignal.reason instanceof Error
          ? abortSignal.reason
          : new Error('The operation was aborted.'),
      );
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(
        abortSignal?.reason instanceof Error
          ? abortSignal.reason
          : new Error('The operation was aborted.'),
      );
    };
    const timer = setTimeout(() => {
      abortSignal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    abortSignal?.addEventListener('abort', onAbort, {once: true});
  });
}

/** @internal Exposed for deterministic unit testing of retry delays. */
export const _retrySleep = {
  sleep: sleepWithAbort,
};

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

    if (!retryOptions) {
      const attempt = createAttemptSignal(timeout, abortSignal);
      try {
        // The attempt is deliberately not disposed on return: ownership of the
        // response passes to the caller, and the timeout must stay armed while
        // the body is consumed.
        return await fetchFunc(url, {
          ...requestInit,
          signal: attempt.signal,
        });
      } catch (e) {
        attempt.dispose();
        throw e;
      }
    }

    const retryableStatusCodes =
      retryOptions.httpStatusCodes ?? DEFAULT_RETRY_HTTP_STATUS_CODES;
    const rawAttempts = retryOptions.attempts ?? DEFAULT_RETRY_ATTEMPTS;
    const attempts = Number.isFinite(rawAttempts)
      ? Math.max(1, Math.floor(rawAttempts))
      : DEFAULT_RETRY_ATTEMPTS;
    const rawInitialDelay =
      retryOptions.initialDelay !== undefined &&
      Number.isFinite(retryOptions.initialDelay)
        ? retryOptions.initialDelay
        : DEFAULT_RETRY_INITIAL_DELAY;
    const rawMaxDelay =
      retryOptions.maxDelay !== undefined &&
      Number.isFinite(retryOptions.maxDelay)
        ? retryOptions.maxDelay
        : DEFAULT_RETRY_MAX_DELAY;
    const maxTimeout = Math.max(0, Math.round(rawMaxDelay * 1000));
    const minTimeout = Math.min(
      Math.max(0, Math.round(rawInitialDelay * 1000)),
      maxTimeout,
    );
    const factor =
      retryOptions.expBase !== undefined &&
      Number.isFinite(retryOptions.expBase) &&
      retryOptions.expBase >= 0
        ? retryOptions.expBase
        : DEFAULT_RETRY_EXP_BASE;
    const rawJitter =
      retryOptions.jitter !== undefined && Number.isFinite(retryOptions.jitter)
        ? retryOptions.jitter
        : DEFAULT_RETRY_JITTER;
    const randomize = rawJitter > 0;
    const serverJitterMs = rawJitter > 0 ? rawJitter * 1000 : 0;

    for (let attemptIndex = 0; attemptIndex < attempts; attemptIndex++) {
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
        if (
          attemptIndex >= attempts - 1 ||
          abortSignal?.aborted ||
          !isRetryableThrownError(e)
        ) {
          throw e;
        }
        const delayMs = computeBackoffDelayMs(
          attemptIndex,
          minTimeout,
          maxTimeout,
          factor,
          randomize,
        );
        await _retrySleep.sleep(delayMs, abortSignal);
        continue;
      }

      if (response.ok || !retryableStatusCodes.includes(response.status)) {
        // Either a success, or a failure that must not be retried.
        //
        // The attempt is deliberately not disposed: ownership of the response
        // passes to the caller, and the timeout must stay armed while the body
        // is consumed.
        return response;
      }

      // Retryable failure, and this response is about to be discarded, so the
      // attempt's timeout is no longer needed.
      let retryError: Error;
      let serverRetryDelayMs: number | undefined;
      try {
        // Build the typed `ApiError` so that callers can still rely on
        // `error.status` once the retries are exhausted, and extract any
        // server-requested retry delay from RetryInfo or Retry-After.
        const built = await buildErrorFromResponse(response);
        retryError = built.error;
        serverRetryDelayMs = extractServerRetryDelayMs(
          response,
          built.errorBody,
        );
      } catch (e) {
        serverRetryDelayMs = parseRetryAfterHeaderMs(response.headers);
        if (e instanceof Error) {
          retryError = e;
        } else {
          throw e;
        }
      } finally {
        attempt.dispose();
      }

      if (attemptIndex >= attempts - 1 || abortSignal?.aborted) {
        throw retryError;
      }

      let delayMs = computeBackoffDelayMs(
        attemptIndex,
        minTimeout,
        maxTimeout,
        factor,
        randomize,
      );
      if (serverRetryDelayMs !== undefined) {
        const cappedServerDelayMs = computeServerRetryDelayMs(
          serverRetryDelayMs,
          maxTimeout,
          serverJitterMs,
        );
        delayMs = Math.max(delayMs, cappedServerDelayMs);
      }
      await _retrySleep.sleep(delayMs, abortSignal);
    }

    // Unreachable: the loop runs at least once and either returns or throws.
    throw new Error('Retry attempts exhausted.');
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

async function buildErrorFromResponse(
  response: Response,
): Promise<{error: Error; errorBody: unknown}> {
  const status: number = response.status;
  let errorBody: unknown;
  if (response.headers?.get('content-type')?.includes('application/json')) {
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
    return {
      error: new ApiError({
        message: errorMessage,
        status: status,
      }),
      errorBody,
    };
  }
  return {
    error: new Error(errorMessage),
    errorBody,
  };
}

async function throwErrorIfNotOK(response: Response | undefined) {
  if (response === undefined) {
    throw new Error('response is undefined');
  }
  if (!response.ok) {
    const {error} = await buildErrorFromResponse(response);
    throw error;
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
