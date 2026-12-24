/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {Readable} from 'stream';

import {
  _retrySleep,
  ApiClient,
  GOOGLE_AI_API_DEFAULT_VERSION,
  includeExtraBodyToRequestInit,
} from '../../src/_api_client.js';
import {CrossDownloader} from '../../src/cross/_cross_downloader.js';
import {CrossUploader} from '../../src/cross/_cross_uploader.js';
import * as types from '../../src/types.js';
import {FakeAuth} from '../_fake_auth.js';

const fetchOkOptions = {
  status: 200,
  statusText: 'OK',
  ok: true,
  headers: {'Content-Type': 'application/json'},
  url: 'some-url',
};

const fetch500Options = {
  status: 500,
  statusText: 'Internal Server Error',
  ok: false,
  headers: {'Content-Type': 'application/json'},
  url: 'some-url',
};

const fetch529Options = {
  status: 529,
  statusText: 'Overloaded',
  ok: false,
  headers: {'Content-Type': 'application/json'},
  url: 'some-url',
};

const fetch400Options = {
  status: 400,
  statusText: 'Bad Request',
  ok: false,
  headers: {'Content-Type': 'application/json'},
  url: 'some-url',
};

/**
 * Returns a fetch fake that yields a *fresh* `Response` for every call.
 *
 * A `Response` body can only be consumed once, and the retry path reads it to
 * build the typed `ApiError`. Handing the same `Response` instance to every
 * attempt would therefore fail on the second attempt, which is not how a real
 * `fetch` behaves.
 */
function freshResponses(
  body: unknown,
  options: ResponseInit,
): () => Promise<Response> {
  return () => Promise.resolve(new Response(JSON.stringify(body), options));
}

/** Retry options that remove all backoff, to keep unit tests fast. */
const noBackoff = {initialDelay: 0, maxDelay: 0};

const mockGenerateContentResponse: types.GenerateContentResponse =
  Object.setPrototypeOf(
    {
      candidates: [
        {
          content: {
            parts: [
              {
                text: 'The',
              },
            ],
            role: 'model',
          },
          finishReason: types.FinishReason.STOP,
          index: 0,
        },
      ],
      usageMetadata: {
        promptTokenCount: 8,
        candidatesTokenCount: 1,
        totalTokenCount: 9,
      },
    },
    types.GenerateContentResponse.prototype,
  );

describe('processStreamResponse', () => {
  const apiClient = new ApiClient({
    auth: new FakeAuth(),
    apiKey: 'test-api-key',
    uploader: new CrossUploader(),
    downloader: new CrossDownloader(),
  });

  it('should throw an error if the chunk does not start with the data prefix', async () => {
    const invalidChunk = 'invalid chunk';
    const stream = new Readable();
    stream.push(invalidChunk);
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const generator = apiClient.processStreamResponse(response);

    await expectAsync(generator.next()).toBeRejectedWithError(
      'Incomplete JSON segment at the end',
    );
  });

  it('should throw an error if the chunk cannot be parsed as JSON', async () => {
    const invalidChunk = 'data: invalid chunk';
    const stream = new Readable();
    stream.push(invalidChunk);
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const generator = apiClient.processStreamResponse(response);

    await expectAsync(generator.next()).toBeRejectedWithError(
      'Incomplete JSON segment at the end',
    );
  });

  it('should throw an error if encountering an error while parsing the chunk', async () => {
    const validChunk =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
    const invalidChunk =
      '{"error": {"code": 500, "message": "Internal error", "status": "INTERNAL"}}';
    const stream = new Readable();
    stream.push(validChunk);
    stream.push(invalidChunk);
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const expectedResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: 'The',
              },
            ],
            role: 'model',
          },
          finishReason: 'STOP' as types.FinishReason,
          index: 0,
        },
      ],
      usageMetadata: {
        promptTokenCount: 8,
        candidatesTokenCount: 1,
        totalTokenCount: 9,
      },
    };
    const generator = apiClient.processStreamResponse(response);
    const resultHttpResponse = await generator.next();
    const result = await resultHttpResponse.value.json();
    expect(result).toEqual(expectedResponse);

    await expectAsync(generator.next()).toBeRejectedWithError(
      'got status: INTERNAL. {"error":{"code":500,"message":"Internal error","status":"INTERNAL"}}',
    );
  });

  it('should throw an ApiError if an SSE data event contains an error object', async () => {
    const validChunk =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}]}\n\n';
    const errorEvent =
      'data: {"error": {"code": 503, "message": "Service unavailable", "status": "UNAVAILABLE"}}\n\n';
    const stream = new Readable();
    stream.push(validChunk + errorEvent);
    stream.push(null);
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const generator = apiClient.processStreamResponse(response);
    const first = await generator.next();
    expect(first.done).toBeFalse();
    await expectAsync(generator.next()).toBeRejectedWithError(
      'got status: UNAVAILABLE. {"error":{"code":503,"message":"Service unavailable","status":"UNAVAILABLE"}}',
    );
  });

  it('should yield the json chunk data', async () => {
    const validChunk1 =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
    const validChunk2 =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\r';
    const validChunk3 =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\n\r\n';
    const validChunks = [validChunk1, validChunk2, validChunk3];
    for (const validChunk of validChunks) {
      const stream = new Readable();
      stream.push(validChunk);
      stream.push(null); // signal end of stream
      const readableStream = new ReadableStream({
        start(controller) {
          stream.on('data', (chunk) => controller.enqueue(chunk));
          stream.on('end', () => controller.close());
          stream.on('error', (err) => controller.error(err));
        },
      });
      const response = new Response(readableStream);
      const expectedResponse = {
        candidates: [
          {
            content: {
              parts: [
                {
                  text: 'The',
                },
              ],
              role: 'model',
            },
            finishReason: 'STOP' as types.FinishReason,
            index: 0,
          },
        ],
        usageMetadata: {
          promptTokenCount: 8,
          candidatesTokenCount: 1,
          totalTokenCount: 9,
        },
      };
      const generator = apiClient.processStreamResponse(response);
      const resultHttpResponse = await generator.next();
      const result = await resultHttpResponse.value.json();
      expect(result).toEqual(expectedResponse);
    }
  });

  it('should yield all expected chunks', async () => {
    const chunk1 =
      'data: {"candidates": [{"content": {"parts": [{"text": "One"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
    const chunk2 =
      'data: {"candidates": [{"content": {"parts": [{"text": "Two"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\r';
    const chunk3 =
      'data: {"candidates": [{"content": {"parts": [{"text": "Three"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\n\r\n';
    const chunks = [chunk1, chunk2, chunk3];
    const stream = new Readable();
    for (const chunk of chunks) {
      stream.push(chunk);
    }
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const streamResponse = await apiClient.processStreamResponse(response);

    let count = 0;
    const expectedText = ['One', 'Two', 'Three'];
    for await (const jsonChunk of streamResponse) {
      const typedChunk = new types.GenerateContentResponse();
      const jsonChunkData = await jsonChunk.json();
      Object.assign(typedChunk, jsonChunkData);
      expect(typedChunk.text).toEqual(expectedText[count]);
      count++;
    }
    expect(count).toEqual(3);
  });

  it('should yield all expected chunks with leading whitespace', async () => {
    const chunk1 =
      '\n\ndata: {"candidates": [{"content": {"parts": [{"text": "One"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
    const chunk2 =
      '\r\rdata: {"candidates": [{"content": {"parts": [{"text": "Two"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\r';
    const chunk3 =
      '\r\n\r\ndata: {"candidates": [{"content": {"parts": [{"text": "Three"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\r\n\r\n';
    const chunks = [chunk1, chunk2, chunk3];
    const stream = new Readable();
    for (const chunk of chunks) {
      stream.push(chunk);
    }
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);

    const streamResponse = await apiClient.processStreamResponse(response);

    let count = 0;
    const expectedText = ['One', 'Two', 'Three'];
    for await (const jsonChunk of streamResponse) {
      const typedChunk = new types.GenerateContentResponse();
      const jsonChunkData = await jsonChunk.json();
      Object.assign(typedChunk, jsonChunkData);
      expect(typedChunk.text).toEqual(expectedText[count]);
      count++;
    }
    expect(count).toEqual(3);
  });

  it('should yield valid json split into multiple chunk data', async () => {
    const validChunk1 =
      'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],';
    const validChunk2 =
      '"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
    const stream = new Readable();
    stream.push(validChunk1);
    stream.push(validChunk2);
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);
    const expectedResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: 'The',
              },
            ],
            role: 'model',
          },
          finishReason: types.FinishReason.STOP,
          index: 0,
        },
      ],
      usageMetadata: {
        promptTokenCount: 8,
        candidatesTokenCount: 1,
        totalTokenCount: 9,
      },
    };
    const generator = apiClient.processStreamResponse(response);
    const resultHttpResponse = await generator.next();
    const result = await resultHttpResponse.value.json();
    expect(result).toEqual(expectedResponse);
  });

  it('should yield valid json split into multiple chunk data at the middle of multi-byte character', async () => {
    const encoder = new TextEncoder();
    const fullData = new Uint8Array([
      0xe3, 0x81, 0x93, 0xe3, 0x82, 0x93, 0xe3, 0x81, 0xab, 0xe3, 0x81, 0xa1,
      0xe3, 0x81, 0xaf, 0xf0, 0x9f, 0x98, 0x8a,
    ]);
    const validChunkHead = encoder.encode(
      'data: {"candidates": [{"content": {"parts": [{"text": "',
    );
    const validChunkTail = encoder.encode(
      '"}],"role": "model"},"finishReason": "STOP","index": 0}],"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n',
    );
    const validChunkHeadMultibytes = fullData.slice(0, 16);
    const validChunkTailMultibytes = fullData.slice(16);

    const stream = new Readable();
    stream.push(Uint8Array.of(...validChunkHead, ...validChunkHeadMultibytes));
    stream.push(Uint8Array.of(...validChunkTailMultibytes, ...validChunkTail));
    stream.push(null); // signal end of stream
    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) => controller.enqueue(chunk));
        stream.on('end', () => controller.close());
        stream.on('error', (err) => controller.error(err));
      },
    });
    const response = new Response(readableStream);
    const expectedResponse = {
      candidates: [
        {
          content: {
            parts: [
              {
                text: 'こんにちは😊',
              },
            ],
            role: 'model',
          },
          finishReason: types.FinishReason.STOP,
          index: 0,
        },
      ],
      usageMetadata: {
        promptTokenCount: 8,
        candidatesTokenCount: 1,
        totalTokenCount: 9,
      },
    };
    const generator = apiClient.processStreamResponse(response);
    const resultHttpResponse = await generator.next();
    const result = await resultHttpResponse.value.json();
    expect(result).toEqual(expectedResponse);
  });

  it('should handle large fragmented payloads correctly (regression for $O(n^2)$)', async () => {
    const largeData = 'A'.repeat(10 * 1024);
    const jsonPayload = JSON.stringify({data: largeData});
    const ssePayload = `data: ${jsonPayload}\n\n`;

    const stream = new Readable();
    const chunkSize = 1024;
    for (let i = 0; i < ssePayload.length; i += chunkSize) {
      stream.push(ssePayload.substring(i, i + chunkSize));
    }
    stream.push(null);

    const readableStream = new ReadableStream({
      start(controller) {
        stream.on('data', (chunk) =>
          controller.enqueue(new TextEncoder().encode(chunk)),
        );
        stream.on('end', () => controller.close());
      },
    });
    const response = new Response(readableStream);

    const generator = apiClient.processStreamResponse(response);
    const result = await generator.next();
    expect(result.done).toBeFalse();
    const json = await result.value.json();
    expect(json.data).toBe(largeData);

    const final = await generator.next();
    expect(final.done).toBeTrue();
  });
});

describe('ApiClient', () => {
  describe('constructor', () => {
    jasmine.DEFAULT_TIMEOUT_INTERVAL = 60000; // 60 seconds.

    it('should initialize with provided values', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(false);
      expect(client.getProject()).toBe('project-from-opts');
      expect(client.getLocation()).toBe('location-from-opts');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://generativelanguage.googleapis.com/v1beta',
      );
      expect(client.getApiVersion()).toBe('v1beta');
    });

    it('should initialize with Vertex AI if specified', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        apiKey: 'apikey-from-opts',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('vertex-location');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://vertex-location-aiplatform.googleapis.com/v1beta1',
      );
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should initialize with Vertex AI and US multi-regional location', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'us',
        vertexai: true,
        apiVersion: 'v1beta1',
        apiKey: 'apikey-from-opts',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('us');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://aiplatform.us.rep.googleapis.com/v1beta1',
      );
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should initialize with Vertex AI and EU multi-regional location', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'eu',
        vertexai: true,
        apiVersion: 'v1beta1',
        apiKey: 'apikey-from-opts',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('eu');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://aiplatform.eu.rep.googleapis.com/v1beta1',
      );
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should initialize with Vertex AI and US location and custom base URL', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'us',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {baseUrl: 'https://my-custom-url.com/'},
        apiKey: 'apikey-from-opts',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('us');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe('https://my-custom-url.com/v1beta1');
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should preserve api key if project/location is provided for vertexai', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        apiKey: 'apikey-from-opts',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('vertex-location');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://vertex-location-aiplatform.googleapis.com/v1beta1',
      );
      expect(client.getApiVersion()).toBe('v1beta1');
    });
    it('should use default value if not provided', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-api-key',
        project: 'env-project',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      // baseUrl is based on apiVersion
      expect(client.getRequestUrl()).toContain(
        `/${GOOGLE_AI_API_DEFAULT_VERSION}`,
      );
      expect(client.isVertexAI()).toBeFalse();
    });

    it('should initialize with custom base URL and no auth', () => {
      const originalGeminiApiKey = process.env['GEMINI_API_KEY'];
      const originalGoogleApiKey = process.env['GOOGLE_API_KEY'];
      const originalProject = process.env['GOOGLE_CLOUD_PROJECT'];
      const originalLocation = process.env['GOOGLE_CLOUD_LOCATION'];

      delete process.env['GEMINI_API_KEY'];
      delete process.env['GOOGLE_API_KEY'];
      delete process.env['GOOGLE_CLOUD_PROJECT'];
      delete process.env['GOOGLE_CLOUD_LOCATION'];

      try {
        const client = new ApiClient({
          auth: new FakeAuth(),
          vertexai: true,
          httpOptions: {
            baseUrl: 'https://custom-gateway.com',
          },
          uploader: new CrossUploader(),
          downloader: new CrossDownloader(),
        });

        expect(client.isVertexAI()).toBe(true);
        expect(client.getProject()).toBeUndefined();
        expect(client.getLocation()).toBeUndefined();
        expect(client.getApiKey()).toBeUndefined();
        expect(client.getRequestUrl()).toBe(
          'https://custom-gateway.com/v1beta1',
        );
        expect(client.getApiVersion()).toBe('v1beta1');
      } finally {
        process.env['GEMINI_API_KEY'] = originalGeminiApiKey;
        process.env['GOOGLE_API_KEY'] = originalGoogleApiKey;
        process.env['GOOGLE_CLOUD_PROJECT'] = originalProject;
        process.env['GOOGLE_CLOUD_LOCATION'] = originalLocation;
      }
    });

    it('should set websocket protocol to ws when base URL is http', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: {
          baseUrl: 'http://custom-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.getWebsocketBaseUrl()).toBe(
        'ws://custom-base-url.googleapis.com/',
      );
    });

    it('should set websocket protocol to wss when base URL is https', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: {
          baseUrl: 'https://custom-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.getWebsocketBaseUrl()).toBe(
        'wss://custom-base-url.googleapis.com/',
      );
    });

    it('should override base URL with provided values', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: {
          baseUrl: 'https://custom-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(false);
      expect(client.getProject()).toBe('project-from-opts');
      expect(client.getLocation()).toBe('location-from-opts');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://custom-base-url.googleapis.com/v1beta',
      );
      expect(client.getWebsocketBaseUrl()).toBe(
        'wss://custom-base-url.googleapis.com/',
      );
      expect(client.getApiVersion()).toBe('v1beta');
    });

    it('should override API version with provided values', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: {
          apiVersion: 'v1',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(false);
      expect(client.getProject()).toBe('project-from-opts');
      expect(client.getLocation()).toBe('location-from-opts');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://generativelanguage.googleapis.com/v1',
      );
      expect(client.getWebsocketBaseUrl()).toBe(
        'wss://generativelanguage.googleapis.com/',
      );
      expect(client.getApiVersion()).toBe('v1');
    });

    it('should return default HTTP headers', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('vertex-location');
      expect(client.getApiKey()).toBeUndefined(); // API key is ignored when setting opts.vertexai
      expect(client.getRequestUrl()).toBe(
        'https://vertex-location-aiplatform.googleapis.com/v1beta1',
      );
      const headers = client.getHeaders();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['User-Agent']).toContain('google-genai-sdk/');
      expect(headers['x-goog-api-client']).toContain('google-genai-sdk/');
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should append HTTP headers with duplicate keys', () => {
      const httpOptions: types.HttpOptions = {
        headers: {
          'google-custom-header': 'custom-value',
          'Content-Type': 'text/plain',
        },
      };

      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'test-api-key',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: httpOptions,
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(false);
      expect(client.getProject()).toBe('project-from-opts');
      expect(client.getLocation()).toBe('location-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://generativelanguage.googleapis.com/v1beta',
      );
      const headers = client.getHeaders();
      expect(headers['Content-Type']).toBe('text/plain');
      expect(headers['User-Agent']).toContain('google-genai-sdk/');
      expect(headers['x-goog-api-client']).toContain('google-genai-sdk/');
      expect(headers['google-custom-header']).toBe('custom-value');
      expect(client.getApiVersion()).toBe('v1beta');
    });

    it('should append default HTTP headers with provided values MLDev', () => {
      const httpOptions: types.HttpOptions = {
        headers: {
          'x-goog-api-key': 'apikey-from-user',
        },
      };

      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'project-from-opts',
        location: 'location-from-opts',
        apiKey: 'apikey-from-opts',
        vertexai: false,
        apiVersion: 'v1beta',
        httpOptions: httpOptions,
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(false);
      expect(client.getProject()).toBe('project-from-opts');
      expect(client.getLocation()).toBe('location-from-opts');
      expect(client.getApiKey()).toBe('apikey-from-opts');
      expect(client.getRequestUrl()).toBe(
        'https://generativelanguage.googleapis.com/v1beta',
      );
      const headers = client.getHeaders();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['x-goog-api-key']).toBe('apikey-from-user');
      expect(headers['User-Agent']).toContain('google-genai-sdk/');
      expect(headers['x-goog-api-client']).toContain('google-genai-sdk/');
      expect(client.getApiVersion()).toBe('v1beta');
    });

    it('should append default HTTP headers with provided values Vertex', () => {
      const httpOptions: types.HttpOptions = {
        headers: {
          Authorization: 'User Token',
        },
      };

      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: httpOptions,
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      expect(client.isVertexAI()).toBe(true);
      expect(client.getProject()).toBe('vertex-project');
      expect(client.getLocation()).toBe('vertex-location');
      expect(client.getApiKey()).toBeUndefined(); // API key is ignored when setting opts.vertexai
      expect(client.getRequestUrl()).toBe(
        'https://vertex-location-aiplatform.googleapis.com/v1beta1',
      );
      const headers = client.getHeaders();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['Authorization']).toBe('User Token');
      expect(headers['User-Agent']).toContain('google-genai-sdk/');
      expect(headers['x-goog-api-client']).toContain('google-genai-sdk/');
      expect(client.getApiVersion()).toBe('v1beta1');
    });

    it('should retry requests if retry options are set', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          retryOptions: {
            attempts: 2,
            ...noBackoff,
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.status).toEqual(500);
        });
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('should not retry requests if retry options are not set', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.message).toContain('Internal Server Error');
          expect(e.status).toEqual(500);
        });
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('should retry requests with the default attempt count if attempts is not set', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        // `attempts` is intentionally unset so the default applies. The delay
        // fields are zeroed only to keep the test fast; leaving them at their
        // defaults would sleep 1+2+4+8s (up to 30s once jitter is applied).
        httpOptions: {
          retryOptions: {...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
        });
      expect(fetchSpy).toHaveBeenCalledTimes(5); // Default retry attempts is 5.
    });

    it('should retry a 529 status by default', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        // `httpStatusCodes` is intentionally unset so the default list applies.
        httpOptions: {
          retryOptions: {attempts: 3, ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Overloaded'}, fetch529Options),
      );
      let caught: {name?: string; status?: number} | undefined;
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          caught = e;
        });
      expect(caught?.name).toEqual('ApiError');
      expect(caught?.status).toEqual(529);
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    });

    it('should honor per-request retryOptions over client-level ones', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          retryOptions: {attempts: 5, ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({
          path: 'test-path',
          httpMethod: 'POST',
          httpOptions: {retryOptions: {attempts: 2}},
        })
        .catch(() => {});
      // The per-request `attempts: 2` wins, and `initialDelay`/`maxDelay` are
      // still inherited from the client-level options by the merge.
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });

    it('should honor per-request retryOptions when the client sets none', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({
          path: 'test-path',
          httpMethod: 'POST',
          httpOptions: {retryOptions: {attempts: 3, ...noBackoff}},
        })
        .catch(() => {});
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    });

    it('should retry only the status codes listed in httpStatusCodes', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          retryOptions: {attempts: 3, httpStatusCodes: [429], ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.status).toEqual(500);
        });
      // 500 is not in the configured list, so it must not be retried.
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('should retry a non-default status code when httpStatusCodes lists it', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          retryOptions: {attempts: 3, httpStatusCodes: [400], ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Bad Request'}, fetch400Options),
      );
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.status).toEqual(400);
        });
      // 400 is not retryable by default, but the explicit list overrides that.
      expect(fetchSpy).toHaveBeenCalledTimes(3);
    });

    it('should throw a typed ApiError for a non-retryable status when retries are configured', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          retryOptions: {attempts: 3, ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Bad Request'}, fetch400Options),
      );
      let caught: {name?: string; status?: number} | undefined;
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          caught = e;
        });
      // Regression guard: callers such as the shared table tests branch on
      // `error.status`, which must survive the retry wrapper.
      expect(caught?.name).toEqual('ApiError');
      expect(caught?.status).toEqual(400);
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('should make exactly one attempt when attempts is 0 or 1', async () => {
      const fetchSpy = spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      for (const attempts of [0, 1]) {
        const client = new ApiClient({
          auth: new FakeAuth(),
          project: 'vertex-project',
          location: 'vertex-location',
          vertexai: true,
          apiVersion: 'v1beta1',
          httpOptions: {
            retryOptions: {attempts, ...noBackoff},
          },
          uploader: new CrossUploader(),
          downloader: new CrossDownloader(),
        });
        fetchSpy.calls.reset();
        // `attempts: 0` must not produce `retries: -1`, which throws in
        // p-retry v7.
        await client
          .request({path: 'test-path', httpMethod: 'POST'})
          .catch((e) => {
            expect(e.name).toEqual('ApiError');
          });
        expect(fetchSpy).toHaveBeenCalledTimes(1);
      }
    });

    it('should give each retry attempt its own fresh AbortSignal', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          // A long timeout that will not fire during the test.
          timeout: 10000,
          retryOptions: {attempts: 3, ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const seenSignals: Array<AbortSignal | undefined | null> = [];
      spyOn(global, 'fetch').and.callFake((_url, init) => {
        seenSignals.push((init as RequestInit).signal);
        return Promise.resolve(
          new Response(
            JSON.stringify({'error': 'Internal Server Error'}),
            fetch500Options,
          ),
        );
      });

      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch(() => {});

      expect(seenSignals.length).toBe(3);
      // Regression guard: the timeout must bound each attempt individually.
      // Sharing one signal made it a budget spanning every attempt plus the
      // backoff, so once it fired the remaining attempts never left the
      // client.
      expect(new Set(seenSignals).size).toBe(3);
      for (const signal of seenSignals) {
        expect(signal?.aborted).toBeFalse();
      }
    });

    it('should retry an attempt that hits the per-request timeout', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          timeout: 30,
          retryOptions: {attempts: 3, ...noBackoff},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      let call = 0;
      const fetchSpy = spyOn(global, 'fetch').and.callFake((_url, init) => {
        const signal = (init as RequestInit).signal;
        call++;
        if (signal?.aborted) {
          // Real fetch rejects straight away on an already-aborted signal.
          // Sharing one signal across attempts meant every attempt after the
          // timeout fired saw exactly this and never reached the network.
          return Promise.reject(
            new DOMException('The operation was aborted.', 'AbortError'),
          );
        }
        if (call === 1) {
          // Never settle on its own; let this attempt's timeout abort it.
          return new Promise<Response>((_resolve, reject) => {
            signal?.addEventListener('abort', () => {
              reject(
                new DOMException('The operation was aborted.', 'AbortError'),
              );
            });
          });
        }
        return Promise.resolve(
          new Response(JSON.stringify({'ok': true}), fetchOkOptions),
        );
      });

      const response = await client.request({
        path: 'test-path',
        httpMethod: 'POST',
      });

      // A timed-out attempt is retryable, matching Python's handling of
      // httpx.TimeoutException.
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(response).toBeDefined();
    });

    it('should stop retrying when the caller aborts', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {retryOptions: {attempts: 5, ...noBackoff}},
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const controller = new AbortController();
      const fetchSpy = spyOn(global, 'fetch').and.callFake(() => {
        // The caller gives up while the first attempt is in flight.
        controller.abort();
        return Promise.resolve(
          new Response(
            JSON.stringify({'error': 'Internal Server Error'}),
            fetch500Options,
          ),
        );
      });

      await client
        .request({
          path: 'test-path',
          httpMethod: 'POST',
          abortSignal: controller.signal,
        })
        .catch(() => {});

      // A caller abort is terminal even though 500 is retryable.
      expect(fetchSpy).toHaveBeenCalledTimes(1);
    });

    it('should apply initialDelay between attempts', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        project: 'vertex-project',
        location: 'vertex-location',
        vertexai: true,
        apiVersion: 'v1beta1',
        httpOptions: {
          // 60ms base delay, no exponential growth, no jitter: two retries
          // should sleep ~120ms in total.
          retryOptions: {
            attempts: 3,
            initialDelay: 0.06,
            maxDelay: 0.06,
            expBase: 1,
            jitter: 0,
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      spyOn(global, 'fetch').and.callFake(
        freshResponses({'error': 'Internal Server Error'}, fetch500Options),
      );
      const start = Date.now();
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch(() => {});
      expect(Date.now() - start).toBeGreaterThanOrEqual(100);
    });

    it('should respect google.rpc.RetryInfo retryDelay on 429 responses', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      const retryDelays = ['30s', '1.14s', '0.0001s'];
      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 4,
            initialDelay: 0,
            jitter: 0,
          },
          fetch: async () => {
            if (call < retryDelays.length) {
              const retryDelay = retryDelays[call++];
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    message: 'Quota exceeded',
                    status: 'RESOURCE_EXHAUSTED',
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay,
                      },
                    ],
                  },
                }),
                {
                  status: 429,
                  headers: {'content-type': 'application/json'},
                },
              );
            }
            call++;
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      const response = await client.request({
        path: 'test-path',
        httpMethod: 'POST',
      });
      expect(response).toBeDefined();
      expect(call).toBe(4);
      expect(delays).toEqual([30000, 1140, 1]);
    });

    it('should respect Retry-After header in delay-seconds and HTTP-date formats', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      const futureDate = new Date(Date.now() + 25000).toUTCString();
      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 3,
            initialDelay: 1,
            jitter: 0,
          },
          fetch: async () => {
            call++;
            if (call === 1) {
              return new Response('Service Unavailable', {
                status: 503,
                headers: {'content-type': 'text/plain', 'retry-after': '12'},
              });
            }
            if (call === 2) {
              return new Response(
                JSON.stringify({error: {code: 429, message: 'Rate limited'}}),
                {
                  status: 429,
                  headers: {
                    'content-type': 'application/json',
                    'retry-after': futureDate,
                  },
                },
              );
            }
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      const response = await client.request({
        path: 'test-path',
        httpMethod: 'POST',
      });
      expect(response).toBeDefined();
      expect(call).toBe(3);
      expect(delays.length).toBe(2);
      expect(delays[0]).toBe(12000);
      expect(delays[1]).toBeGreaterThanOrEqual(23000);
      expect(delays[1]).toBeLessThanOrEqual(26000);
    });

    it('should use the larger delay when both RetryInfo and Retry-After are present', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 3,
            initialDelay: 1,
            jitter: 0,
          },
          fetch: async () => {
            call++;
            if (call === 1) {
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    status: 'RESOURCE_EXHAUSTED',
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '30.5s',
                      },
                    ],
                  },
                }),
                {
                  status: 429,
                  headers: {
                    'content-type': 'application/json',
                    'retry-after': '30',
                  },
                },
              );
            }
            if (call === 2) {
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    status: 'RESOURCE_EXHAUSTED',
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '10s',
                      },
                    ],
                  },
                }),
                {
                  status: 429,
                  headers: {
                    'content-type': 'application/json',
                    'retry-after': '25',
                  },
                },
              );
            }
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      await client.request({path: 'test-path', httpMethod: 'POST'});
      expect(delays).toEqual([30500, 25000]);
    });

    it('should cap server retryDelay at maxDelay and fall back to backoff when shorter or invalid', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 5,
            initialDelay: 2,
            maxDelay: 10,
            expBase: 2,
            jitter: 0,
          },
          fetch: async () => {
            call++;
            if (call === 1) {
              // 120s exceeds maxDelay (10s) -> capped at 10000ms.
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '120s',
                      },
                    ],
                  },
                }),
                {status: 429, headers: {'content-type': 'application/json'}},
              );
            }
            if (call === 2) {
              // 0.5s is shorter than attempt 2 backoff (4000ms) -> uses 4000ms.
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '0.5s',
                      },
                    ],
                  },
                }),
                {status: 429, headers: {'content-type': 'application/json'}},
              );
            }
            if (call === 3) {
              // Invalid values -> fall back to attempt 3 backoff (8000ms).
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '-5s',
                      },
                    ],
                  },
                }),
                {
                  status: 429,
                  headers: {
                    'content-type': 'application/json',
                    'retry-after': 'not-a-valid-value',
                  },
                },
              );
            }
            if (call === 4) {
              // Past HTTP-date -> falls back to attempt 4 backoff (capped at 10000ms).
              return new Response(
                JSON.stringify({error: {code: 503, message: 'Unavailable'}}),
                {
                  status: 503,
                  headers: {
                    'content-type': 'application/json',
                    'retry-after': 'Wed, 21 Oct 2015 07:28:00 GMT',
                  },
                },
              );
            }
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      await client.request({path: 'test-path', httpMethod: 'POST'});
      expect(delays).toEqual([10000, 4000, 8000, 10000]);
    });

    it('should honor maxDelay even when initialDelay is omitted and shorter than default initialDelay', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 2,
            maxDelay: 0.5,
            jitter: 0,
          },
          fetch: async () => {
            call++;
            if (call === 1) {
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '30s',
                      },
                    ],
                  },
                }),
                {status: 429, headers: {'content-type': 'application/json'}},
              );
            }
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      await client.request({path: 'test-path', httpMethod: 'POST'});
      expect(delays).toEqual([500]);
    });

    it('should not sleep after the final failed attempt and should preserve ApiError', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {attempts: 3},
          fetch: async () =>
            new Response(
              JSON.stringify({
                error: {
                  code: 429,
                  status: 'RESOURCE_EXHAUSTED',
                  details: [
                    {
                      '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                      retryDelay: '30s',
                    },
                  ],
                },
              }),
              {
                status: 429,
                headers: {
                  'content-type': 'application/json',
                  'retry-after': '30',
                },
              },
            ),
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      let caught: {name?: string; status?: number} | undefined;
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          caught = e;
        });

      expect(caught?.name).toEqual('ApiError');
      expect(caught?.status).toEqual(429);
      expect(delays.length).toBe(2);
      for (const delay of delays) {
        expect(delay).toBeGreaterThanOrEqual(30000);
        expect(delay).toBeLessThanOrEqual(31000);
      }
    });

    it('should treat maxDelay as a hard upper bound even when initialDelay exceeds maxDelay', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {
            attempts: 3,
            initialDelay: 2,
            maxDelay: 0.5,
            jitter: 0,
          },
          fetch: async () => {
            call++;
            if (call === 1) {
              return new Response(
                JSON.stringify({
                  error: {code: 500, message: 'Internal Server Error'},
                }),
                fetch500Options,
              );
            }
            if (call === 2) {
              return new Response(
                JSON.stringify({
                  error: {
                    code: 429,
                    details: [
                      {
                        '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                        retryDelay: '30s',
                      },
                    ],
                  },
                }),
                {status: 429, headers: {'content-type': 'application/json'}},
              );
            }
            return new Response(JSON.stringify({ok: true}), fetchOkOptions);
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      await client.request({path: 'test-path', httpMethod: 'POST'});
      expect(call).toBe(3);
      expect(delays).toEqual([500, 500]);
    });

    it('should apply positive jitter above server retryDelay while respecting maxDelay', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });
      spyOn(Math, 'random').and.returnValue(0.5);

      const make429 = (retryDelay: string) =>
        new Response(
          JSON.stringify({
            error: {
              code: 429,
              status: 'RESOURCE_EXHAUSTED',
              details: [
                {
                  '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                  retryDelay,
                },
              ],
            },
          }),
          {status: 429, headers: {'content-type': 'application/json'}},
        );

      const runCase = async (
        retryOptions: types.HttpRetryOptions,
        retryDelay: string,
      ) => {
        delays.length = 0;
        let call = 0;
        const client = new ApiClient({
          auth: new FakeAuth('test-api-key'),
          apiKey: 'test-api-key',
          httpOptions: {
            retryOptions,
            fetch: async () => {
              call++;
              return call === 1
                ? make429(retryDelay)
                : new Response(JSON.stringify({ok: true}), fetchOkOptions);
            },
          },
          uploader: new CrossUploader(),
          downloader: new CrossDownloader(),
        });
        await client.request({path: 'test-path', httpMethod: 'POST'});
        return [...delays];
      };

      // Default jitter (1s) adds 0.5 * 1000ms = 500ms above 30s minimum.
      expect(await runCase({attempts: 2}, '30s')).toEqual([30500]);
      // Custom jitter (2s) adds 0.5 * 2000ms = 1000ms above 30s minimum.
      expect(await runCase({attempts: 2, jitter: 2}, '30s')).toEqual([31000]);
      // Jitter is bounded by remaining headroom below maxDelay (400ms * 0.5 = 200ms).
      expect(
        await runCase({attempts: 2, maxDelay: 30.4, jitter: 1}, '30s'),
      ).toEqual([30200]);
      // Server delay equal to maxDelay stays strictly capped at maxDelay.
      expect(
        await runCase({attempts: 2, maxDelay: 30, jitter: 1}, '30s'),
      ).toEqual([30000]);
      // Setting jitter: 0 disables jitter on server retry delays.
      expect(await runCase({attempts: 2, jitter: 0}, '30s')).toEqual([30000]);
      // Sub-second server hint jitter stays bounded by the hint itself.
      expect(
        await runCase({attempts: 2, initialDelay: 0, jitter: 1}, '0.0001s'),
      ).toEqual([2]);
    });

    it('should respect RetryInfo in array error payloads on streaming requests', async () => {
      const delays: number[] = [];
      spyOn(_retrySleep, 'sleep').and.callFake(async (ms: number) => {
        delays.push(ms);
      });

      let call = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {attempts: 2, jitter: 0},
          fetch: async () => {
            call++;
            if (call === 1) {
              return new Response(
                JSON.stringify([
                  {
                    error: {
                      code: 429,
                      status: 'RESOURCE_EXHAUSTED',
                      details: [
                        {
                          '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                          retryDelay: '15s',
                        },
                      ],
                    },
                  },
                ]),
                {status: 429, headers: {'content-type': 'application/json'}},
              );
            }
            return new Response('data: {"ok":true}\n\n', {
              status: 200,
              headers: {'content-type': 'text/event-stream'},
            });
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      const stream = await client.requestStream({
        path: 'test-path',
        httpMethod: 'POST',
      });
      const chunks = [];
      for await (const chunk of stream) {
        chunks.push(await chunk.json());
      }
      expect(call).toBe(2);
      expect(delays).toEqual([15000]);
      expect(chunks).toEqual([{ok: true}]);
    });

    it('should abort immediately during a long server retry delay when caller aborts', async () => {
      const controller = new AbortController();
      let calls = 0;
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {attempts: 3},
          fetch: async () => {
            calls++;
            return new Response(
              JSON.stringify({
                error: {
                  code: 429,
                  status: 'RESOURCE_EXHAUSTED',
                  details: [
                    {
                      '@type': 'type.googleapis.com/google.rpc.RetryInfo',
                      retryDelay: '30s',
                    },
                  ],
                },
              }),
              {status: 429, headers: {'content-type': 'application/json'}},
            );
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      const start = Date.now();
      setTimeout(() => controller.abort(), 20);
      let caught: Error | undefined;
      await client
        .request({
          path: 'test-path',
          httpMethod: 'POST',
          abortSignal: controller.signal,
        })
        .catch((e: Error) => {
          caught = e;
        });

      expect(caught).toBeDefined();
      expect(calls).toBe(1);
      expect(Date.now() - start).toBeLessThan(1000);
    });

    it('should not retry non-network TypeErrors', async () => {
      let calls = 0;
      const typeError = new TypeError('Invalid header value');
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          retryOptions: {attempts: 3, ...noBackoff},
          fetch: async () => {
            calls++;
            throw typeError;
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      let caught: unknown;
      await client
        .request({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          caught = e;
        });

      expect(caught).toBe(typeError);
      expect(calls).toBe(1);
    });
  });

  describe('getHeaders', () => {
    it('should return default headers if no custom headers are provided', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const headers = client.getHeaders();
      expect(headers).toBeDefined();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['User-Agent']).toBeDefined();
    });

    it('should return merged headers if custom headers are provided', () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-key',
        httpOptions: {
          headers: {
            'X-Custom-Header': 'custom-value',
          },
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const headers = client.getHeaders();
      expect(headers).toBeDefined();
      expect(headers['Content-Type']).toBe('application/json');
      expect(headers['X-Custom-Header']).toBe('custom-value');
    });
  });

  describe('post/get methods', () => {
    it('should prepend base resource path if vertexai is true and path does not start with "projects/"', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        vertexai: true,
        project: 'test-project',
        location: 'test-location',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      spyOn(client, 'getBaseResourcePath').and.returnValue(
        'base-resource-path',
      );
      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'test-path',
        body: JSON.stringify({data: 'test'}),
        httpMethod: 'POST',
      });
      const fetchArgs = (global.fetch as jasmine.Spy).calls.first().args;
      expect(fetchArgs[0]).toContain('base-resource-path');
      expect(client.getBaseResourcePath).toHaveBeenCalled();
    });
    it('should append query parameters to URL', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'GET',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        jasmine.stringMatching(/param1=value1&param2=value2/),
        jasmine.any(Object),
      );
    });
    it('should throw an error if request body is not empty for GET request', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      await client
        .request({
          path: 'test-path',
          body: JSON.stringify({data: 'test'}),
          httpMethod: 'GET',
        })
        .catch((e) => {
          expect(e.message).toEqual(
            'Request body should be empty for GET request, but got non empty request body',
          );
        });
    });
    it('should include AbortSignal when timeout is set', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {timeout: 1000},
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({path: 'test-path', httpMethod: 'POST'});
      const fetchArgs = fetchSpy.calls.allArgs();
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[0][1].signal instanceof AbortSignal).toBeTrue();
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[0][1].signal.aborted).toBeFalse();
    });
    it('should include AbortSignal when AbortSignal is set from request', async () => {
      const externalAbortController = new AbortController();
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
        abortSignal: externalAbortController.signal,
      });

      externalAbortController.abort();

      const fetchArgs = fetchSpy.calls.allArgs();
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[0][1].signal instanceof AbortSignal).toBeTrue();
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[0][1].signal.aborted).toBeTrue();
    });
    it('should apply requestHttpOptions when provided', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      const timeoutSpy = spyOn(global, 'setTimeout').and.returnValue(mockTimer);

      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'GET',
        httpOptions: {
          baseUrl: 'https://custom-request-base-url.googleapis.com',
          apiVersion: 'v1alpha',
          timeout: 1001,
          headers: {'google-custom-header': 'custom-header-value'},
        },
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      const timeoutArgs = timeoutSpy.calls.first().args;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe('custom-header-value');
      expect(timeoutArgs[1]).toEqual(1001);
      expect(headers.get('X-Server-Timeout')).toBe('2'); // Rounds up to 2s.
      expect(fetchArgs[0]).toEqual(
        'https://custom-request-base-url.googleapis.com/v1alpha/test-path?param1=value1&param2=value2',
      );
      expect(mockTimer.unref).toHaveBeenCalled();
    });
    it('should set bearer token for vertexai', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-api-key',
        vertexai: true,
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );

      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'GET',
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('Authorization')).toBe('Bearer token');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
    });
    it('should merge request http options and client http options', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const timeoutSpy = spyOn(global, 'setTimeout');

      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'GET',
        httpOptions: {
          headers: {'google-custom-header': 'custom-header-value'},
          timeout: 1001,
          apiVersion: 'v1alpha',
        },
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe('custom-header-value');
      const timeoutArgs = timeoutSpy.calls.first().args;
      expect(timeoutArgs[1]).toEqual(1001);
      expect(fetchArgs[0]).toEqual(
        'https://custom-client-base-url.googleapis.com/v1alpha/test-path?param1=value1&param2=value2',
      );
    });
    it('should not override the client http options permanently', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
          apiVersion: 'v1beta1',
          timeout: 1000,
          headers: {'google-custom-header': 'custom-header-value'},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      const fetchSpy = spyOn(global, 'fetch').and.returnValues(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const timeoutSpy = spyOn(global, 'setTimeout');

      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpOptions: {
          baseUrl: 'https://custom-request-base-url.googleapis.com',
          apiVersion: 'v1alpha',
          timeout: 1002,
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
        httpMethod: 'GET',
      });

      const fetchArgs = fetchSpy.calls.mostRecent().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe(
        'custom-header-request-value',
      );
      const timeoutArgs = timeoutSpy.calls.mostRecent().args;
      expect(timeoutArgs[1]).toEqual(1002);
      expect(fetchArgs[0]).toEqual(
        'https://custom-request-base-url.googleapis.com/v1alpha/test-path?param1=value1&param2=value2',
      );

      await client.request({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'GET',
      });

      const secondFetchArgs = fetchSpy.calls.mostRecent().args;
      const secondRequestInit = fetchArgs[1] as RequestInit;
      const secondHeaders = secondRequestInit.headers as Headers;
      expect(secondHeaders.get('Content-Type')).toBe('application/json');
      expect(secondHeaders.get('x-goog-api-key')).toBe('test-api-key');
      expect(secondHeaders.get('User-Agent')).toContain('google-genai-sdk/');
      expect(secondHeaders.get('x-goog-api-client')).toContain(
        'google-genai-sdk/',
      );
      expect(secondHeaders.get('google-custom-header')).toBe(
        'custom-header-request-value',
      );
      const secondTimeoutArgs = timeoutSpy.calls.mostRecent().args;
      expect(secondTimeoutArgs[1]).toEqual(1000);
      expect(secondFetchArgs[0]).toEqual(
        'https://custom-client-base-url.googleapis.com/v1beta1/test-path?param1=value1&param2=value2',
      );
    });
    it('should use baseUrl and path correctly when apiVersion is set to empty string', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const json = {data: 'test'};
      await client.request({
        path: 'test-path/shouldBeUsedVersion',
        body: JSON.stringify(json),
        httpOptions: {
          apiVersion: '',
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
        httpMethod: 'POST',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://custom-client-base-url.googleapis.com/test-path/shouldBeUsedVersion',
        jasmine.any(Object),
      );
    });
    it('should use baseUrl and path correctly when apiVersion is set to empty string and baseUrl ends with a slash', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com/',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const json = {data: 'test'};
      await client.request({
        path: 'test-path/shouldBeUsedVersion',
        body: JSON.stringify(json),
        httpOptions: {
          apiVersion: '',
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
        httpMethod: 'POST',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://custom-client-base-url.googleapis.com/test-path/shouldBeUsedVersion',
        jasmine.any(Object),
      );
    });
    it('should use baseUrl when path and apiVersion are both set to empty string in the request http options', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: '',
        body: 'test-content-string',
        httpOptions: {
          apiVersion: '',
          baseUrl:
            'https://custom-client-base-url-set-in-request-path.googleapis.com/test-path/shouldBeUsedVersion',
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
        httpMethod: 'POST',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://custom-client-base-url-set-in-request-path.googleapis.com/test-path/shouldBeUsedVersion',
        jasmine.any(Object),
      );
    });
    it('should consutruct correct url when path, baseUrl and apiVersion are set.', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl:
            'https://custom-client-base-url-set-in-client-options.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });

      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'custom-correct-path',
        body: 'test-content-string',
        httpOptions: {
          apiVersion: 'custom-correct-version',
          baseUrl:
            'https://custom-client-base-url-set-in-request.googleapis.com',
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
        httpMethod: 'POST',
      });
      expect(global.fetch).toHaveBeenCalledWith(
        'https://custom-client-base-url-set-in-request.googleapis.com/custom-correct-version/custom-correct-path',
        jasmine.any(Object),
      );
    });
    it('should return HttpResponse with proper headers', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const customHeaders = {
        'content-type': 'application/json',
        'x-custom-header': 'custom-value',
      };
      const customResponse = new Response(
        JSON.stringify(mockGenerateContentResponse),
        {
          status: 200,
          statusText: 'OK',
          headers: customHeaders,
        },
      );
      spyOn(global, 'fetch').and.returnValue(Promise.resolve(customResponse));

      const postResponse = await client.request({
        path: 'test-path',
        httpMethod: 'GET',
      });

      expect(postResponse instanceof types.HttpResponse).toBeTrue();
      expect(postResponse.headers).toEqual(customHeaders);
      expect(postResponse.headers?.['x-custom-header']).toBe('custom-value');
    });

    it('should merge clientOptions.httpOptions.extraBody into request body', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          extraBody: {clientExtra: 'clientValue'},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'test-path',
        body: JSON.stringify({original: 'originalValue'}),
        httpMethod: 'POST',
      });
      const fetchArgs = fetchSpy.calls.first().args;
      const requestBody = JSON.parse(fetchArgs[1]?.body as string);
      expect(requestBody).toEqual({
        original: 'originalValue',
        clientExtra: 'clientValue',
      });
    });

    it('should merge request.httpOptions.extraBody and take precedence over clientOptions', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          extraBody: {clientExtra: 'clientValue', commonKey: 'clientCommon'},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.request({
        path: 'test-path',
        body: JSON.stringify({original: 'originalValue'}),
        httpMethod: 'POST',
        httpOptions: {
          extraBody: {requestExtra: 'requestValue', commonKey: 'requestCommon'},
        },
      });
      const fetchArgs = fetchSpy.calls.first().args;
      const requestBody = JSON.parse(fetchArgs[1]?.body as string);
      expect(requestBody).toEqual({
        original: 'originalValue',
        clientExtra: 'clientValue', // This remains because request.httpOptions is merged with clientOptions
        requestExtra: 'requestValue',
        commonKey: 'requestCommon', // request commonKey overwrites client commonKey
      });
    });
    it('should disable undici header/body timeouts when no timeout is provided for request', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as Record<string, unknown>;
      expect(requestInit['signal']).toBeUndefined();
      const dispatcher = requestInit['dispatcher'] as {
        dispatch: (opts: Record<string, unknown>, handler: unknown) => unknown;
      };
      expect(dispatcher).toBeDefined();

      const globalDispatcherSymbol = Symbol.for('undici.globalDispatcher.1');
      const globalRecord = globalThis as Record<symbol, unknown>;
      const originalGlobalDispatcher = globalRecord[globalDispatcherSymbol];
      const dispatchSpy = jasmine
        .createSpy('dispatch')
        .and.returnValue('dispatched');
      globalRecord[globalDispatcherSymbol] = {dispatch: dispatchSpy};
      try {
        const handler = {};
        const result = dispatcher.dispatch(
          {path: `/${GOOGLE_AI_API_DEFAULT_VERSION}/models`, method: 'POST'},
          handler,
        );
        expect(result).toBe('dispatched');
        expect(dispatchSpy).toHaveBeenCalledWith(
          {
            path: `/${GOOGLE_AI_API_DEFAULT_VERSION}/models`,
            method: 'POST',
            headersTimeout: 0,
            bodyTimeout: 0,
          },
          handler,
        );
      } finally {
        globalRecord[globalDispatcherSymbol] = originalGlobalDispatcher;
      }
    });

    it('should disable undici timeouts and enforce a short timeout via the abort timer', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      const setTimeoutSpy = spyOn(global, 'setTimeout').and.returnValue(
        mockTimer,
      );

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {timeout: 30000}, // 30s — shorter than undici's 300s default
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as Record<string, unknown>;
      expect(requestInit['signal']).toBeInstanceOf(AbortSignal);
      expect(setTimeoutSpy).toHaveBeenCalledWith(jasmine.any(Function), 30000);
      const dispatcher = requestInit['dispatcher'] as {
        dispatch: (opts: Record<string, unknown>, handler: unknown) => unknown;
      };
      expect(dispatcher).toBeDefined();

      const globalDispatcherSymbol = Symbol.for('undici.globalDispatcher.1');
      const globalRecord = globalThis as Record<symbol, unknown>;
      const originalGlobalDispatcher = globalRecord[globalDispatcherSymbol];
      const dispatchSpy = jasmine.createSpy('dispatch');
      globalRecord[globalDispatcherSymbol] = {dispatch: dispatchSpy};
      try {
        const handler = {};
        dispatcher.dispatch({path: '/test'}, handler);
        expect(dispatchSpy).toHaveBeenCalledWith(
          {
            path: '/test',
            headersTimeout: 0,
            bodyTimeout: 0,
          },
          handler,
        );
      } finally {
        globalRecord[globalDispatcherSymbol] = originalGlobalDispatcher;
      }
    });

    it('should disable undici timeouts and enforce a long timeout via the abort timer', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      const setTimeoutSpy = spyOn(global, 'setTimeout').and.returnValue(
        mockTimer,
      );

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {timeout: 2400000}, // 40 minutes
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as Record<string, unknown>;
      expect(requestInit['signal']).toBeInstanceOf(AbortSignal);
      expect(setTimeoutSpy).toHaveBeenCalledWith(
        jasmine.any(Function),
        2400000,
      );
      const dispatcher = requestInit['dispatcher'] as {
        dispatch: (opts: Record<string, unknown>, handler: unknown) => unknown;
      };
      expect(dispatcher).toBeDefined();

      const globalDispatcherSymbol = Symbol.for('undici.globalDispatcher.1');
      const globalRecord = globalThis as Record<symbol, unknown>;
      const originalGlobalDispatcher = globalRecord[globalDispatcherSymbol];
      const dispatchSpy = jasmine.createSpy('dispatch');
      globalRecord[globalDispatcherSymbol] = {dispatch: dispatchSpy};
      try {
        const handler = {};
        dispatcher.dispatch({path: '/test'}, handler);
        expect(dispatchSpy).toHaveBeenCalledWith(
          {
            path: '/test',
            headersTimeout: 0,
            bodyTimeout: 0,
          },
          handler,
        );
      } finally {
        globalRecord[globalDispatcherSymbol] = originalGlobalDispatcher;
      }
    });

    it('should not set undici dispatcher when custom fetch is provided in httpOptions', async () => {
      const customFetch = jasmine
        .createSpy('customFetch')
        .and.returnValue(
          Promise.resolve(
            new Response(
              JSON.stringify(mockGenerateContentResponse),
              fetchOkOptions,
            ),
          ),
        );
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
        httpOptions: {fetch: customFetch},
      });

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
      });

      const fetchArgs = customFetch.calls.first().args;
      const requestInit = fetchArgs[1] as Record<string, unknown>;
      expect(requestInit['dispatcher']).toBeUndefined();
    });
    it('should send X-Server-Timeout header when timeout is set but no custom headers are provided for request', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      spyOn(global, 'setTimeout').and.returnValue(mockTimer);

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {
          timeout: 60000,
          // intentionally NO headers property — this was the bug trigger
        },
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const headers = (fetchArgs[1] as RequestInit).headers as Headers;
      // Must be '60' (milliseconds converted to seconds, rounded up)
      expect(headers.get('X-Server-Timeout')).toBe('60');
    });

    it('should send X-Server-Timeout header rounded up to nearest second for request', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      spyOn(global, 'setTimeout').and.returnValue(mockTimer);

      await client.request({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {timeout: 1500}, // 1.5s → rounds up to 2
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const headers = (fetchArgs[1] as RequestInit).headers as Headers;
      expect(headers.get('X-Server-Timeout')).toBe('2');
    });

    it('should not send X-Server-Timeout header when no timeout is set for request', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );

      await client.request({path: 'test-path', httpMethod: 'POST'});

      const fetchArgs = fetchSpy.calls.first().args;
      const headers = (fetchArgs[1] as RequestInit).headers as Headers;
      expect(headers.get('X-Server-Timeout')).toBeNull();
    });
  });
  it('should construct correct URL for public API calls', async () => {
    const client = new ApiClient({
      auth: new FakeAuth('test-api-key'),
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: 'https://custom-client-base-url.googleapis.com',
      },
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });

    spyOn(global, 'fetch').and.returnValue(
      Promise.resolve(
        new Response(
          JSON.stringify(mockGenerateContentResponse),
          fetchOkOptions,
        ),
      ),
    );

    const testPath = 'test-public-api-path';
    const apiVersion = 'v1';
    await client.request({
      path: testPath,
      httpMethod: 'GET',
      httpOptions: {
        apiVersion: apiVersion,
      },
    });

    expect(global.fetch).toHaveBeenCalledWith(
      `https://custom-client-base-url.googleapis.com/${apiVersion}/${testPath}`,
      jasmine.any(Object),
    );
  });
  it('should not prepend project/location to path if path already contains it for requestStream', async () => {
    const client = new ApiClient({
      auth: new FakeAuth(),
      vertexai: true,
      project: 'test-project',
      location: 'test-location',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    const fetchSpy = spyOn(global, 'fetch').and.returnValue(
      Promise.resolve(
        new Response(
          JSON.stringify(mockGenerateContentResponse),
          fetchOkOptions,
        ),
      ),
    );
    await client.requestStream({
      path: 'projects/test-project/locations/test-location/test-path',
      httpMethod: 'POST',
    });
    const fetchArgs = fetchSpy.calls.first().args;
    expect(fetchArgs[0]).toBe(
      'https://test-location-aiplatform.googleapis.com/v1beta1/projects/test-project/locations/test-location/test-path?alt=sse',
    );
  });
  it('should not prepend project/location to path if path already contains it for request', async () => {
    const client = new ApiClient({
      auth: new FakeAuth(),
      vertexai: true,
      project: 'test-project',
      location: 'test-location',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    const fetchSpy = spyOn(global, 'fetch').and.returnValue(
      Promise.resolve(
        new Response(
          JSON.stringify(mockGenerateContentResponse),
          fetchOkOptions,
        ),
      ),
    );
    await client.request({
      path: 'projects/test-project/locations/test-location/test-path',
      httpMethod: 'POST',
    });
    const fetchArgs = fetchSpy.calls.first().args;
    expect(fetchArgs[0]).toBe(
      'https://test-location-aiplatform.googleapis.com/v1beta1/projects/test-project/locations/test-location/test-path',
    );
  });
  it('should not prepend project/location to path if path starts with publishers/google/models for request', async () => {
    const client = new ApiClient({
      auth: new FakeAuth(),
      vertexai: true,
      project: 'test-project',
      location: 'test-location',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    const fetchSpy = spyOn(global, 'fetch').and.returnValue(
      Promise.resolve(
        new Response(
          JSON.stringify(mockGenerateContentResponse),
          fetchOkOptions,
        ),
      ),
    );
    await client.request({
      path: 'publishers/google/models/test-model',
      httpMethod: 'GET',
    });
    const fetchArgs = fetchSpy.calls.first().args;
    expect(fetchArgs[0]).toBe(
      'https://test-location-aiplatform.googleapis.com/v1beta1/publishers/google/models/test-model',
    );
  });
  describe('requestStream', () => {
    it('should throw ApiError if response is 500', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify({'error': 'Internal Server Error'}),
            fetch500Options,
          ),
        ),
      );
      await client
        .requestStream({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.message).toContain('Internal Server Error');
          expect(e.status).toEqual(500);
        });
    });
    it('should throw ApiError if response is 400', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify({'error': 'Bad Request'}),
            fetch400Options,
          ),
        ),
      );
      await client
        .requestStream({path: 'test-path', httpMethod: 'POST'})
        .catch((e) => {
          expect(e.name).toEqual('ApiError');
          expect(e.message).toContain('Bad Request');
          expect(e.status).toEqual(400);
        });
    });
    it('should yield data if response is ok', async () => {
      const validChunk1 =
        'data: {"candidates": [{"content": {"parts": [{"text": "The"}],"role": "model"},"finishReason": "STOP","index": 0}],';
      const validChunk2 =
        '"usageMetadata": {"promptTokenCount": 8,"candidatesTokenCount": 1,"totalTokenCount": 9}}\n\n';
      const stream = new Readable();
      stream.push(validChunk1);
      stream.push(validChunk2);
      stream.push(null); // signal end of stream
      const readableStream = new ReadableStream({
        start(controller) {
          stream.on('data', (chunk) => controller.enqueue(chunk));
          stream.on('end', () => controller.close());
          stream.on('error', (err) => controller.error(err));
        },
      });
      const response = new Response(readableStream, fetchOkOptions);
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      spyOn(global, 'fetch').and.returnValue(Promise.resolve(response));
      const generator = await client.requestStream({
        path: 'test-path',
        httpMethod: 'POST',
      });
      const resultHttpResponse = await generator.next();
      const result = await resultHttpResponse.value.json();
      expect(result).toEqual({
        candidates: [
          {
            content: {parts: [{text: 'The'}], role: 'model'},
            finishReason: 'STOP',
            index: 0,
          },
        ],
        usageMetadata: {
          promptTokenCount: 8,
          candidatesTokenCount: 1,
          totalTokenCount: 9,
        },
      });
    });
    it('should use global endpoint for api keys on vertexai', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        vertexai: true,
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.requestStream({path: 'test-path', httpMethod: 'POST'});
      const fetchArgs = fetchSpy.calls.first().args;
      expect(fetchArgs[0]).toBe(
        'https://aiplatform.googleapis.com/v1beta1/test-path?alt=sse',
      );
    });
    it('should use project resource path when project is provided', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        vertexai: true,
        project: 'test-project',
        location: 'test-location',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.requestStream({path: 'test-path', httpMethod: 'POST'});
      const fetchArgs = fetchSpy.calls.first().args;
      expect(fetchArgs[0]).toBe(
        'https://test-location-aiplatform.googleapis.com/v1beta1/projects' +
          '/test-project/locations/test-location/test-path?alt=sse',
      );
    });
    it('should include AbortSignal when timeout is set', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {timeout: 1000},
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      await client.requestStream({path: 'test-path', httpMethod: 'POST'});
      const fetchArgs = fetchSpy.calls.first().args;
      expect(fetchArgs[0]).toBe(
        `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/test-path?alt=sse`,
      );
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[1].signal instanceof AbortSignal).toBeTrue();
      // @ts-expect-error TS2532: Object is possibly 'undefined'.
      expect(fetchArgs[1].signal.aborted).toBeFalse();
    });
    it('should apply requestHttpOptions when provided', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const timeoutSpy = spyOn(global, 'setTimeout');

      await client.requestStream({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {
          baseUrl: 'https://custom-request-base-url.googleapis.com',
          headers: {'google-custom-header': 'custom-header-value'},
          apiVersion: 'v1alpha',
          timeout: 1001,
        },
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe('custom-header-value');
      const timeoutArgs = timeoutSpy.calls.first().args;
      expect(timeoutArgs[1]).toEqual(1001);
      expect(fetchArgs[0]).toEqual(
        'https://custom-request-base-url.googleapis.com/v1alpha/test-path?alt=sse',
      );
    });
    it('should set bearer token for vertexai', async () => {
      const client = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-api-key',
        vertexai: true,
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );

      await client.requestStream({path: 'test-path', httpMethod: 'POST'});

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('Authorization')).toBe('Bearer token');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
    });
    it('should merge request http options and client http options', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams = {'param1': 'value1', 'param2': 'value2'};
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const timeoutSpy = spyOn(global, 'setTimeout');

      await client.requestStream({
        path: 'test-path',
        queryParams: queryParams,
        httpOptions: {
          headers: {'google-custom-header': 'custom-header-value'},
          timeout: 1001,
          apiVersion: 'v1alpha',
        },
        httpMethod: 'GET',
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe('custom-header-value');
      const timeoutArgs = timeoutSpy.calls.first().args;
      expect(timeoutArgs[1]).toEqual(1001);
      expect(fetchArgs[0]).toEqual(
        'https://custom-client-base-url.googleapis.com/v1alpha/test-path?alt=sse',
      );
    });
    it('should not override the client http options permanently', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        httpOptions: {
          baseUrl: 'https://custom-client-base-url.googleapis.com',
          apiVersion: 'v1beta1',
          timeout: 1000,
          headers: {'google-custom-header': 'custom-header-value'},
        },
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const queryParams: Record<string, string> = {
        'param1': 'value1',
        'param2': 'value2',
      };
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const timeoutSpy = spyOn(global, 'setTimeout');

      await client.requestStream({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'POST',
        httpOptions: {
          baseUrl: 'https://custom-request-base-url.googleapis.com',
          apiVersion: 'v1alpha',
          timeout: 1002,
          headers: {'google-custom-header': 'custom-header-request-value'},
        },
      });

      const fetchArgs = fetchSpy.calls.mostRecent().args;
      const requestInit = fetchArgs[1] as RequestInit;
      const headers = requestInit.headers as Headers;
      expect(headers.get('Content-Type')).toBe('application/json');
      expect(headers.get('x-goog-api-key')).toBe('test-api-key');
      expect(headers.get('User-Agent')).toContain('google-genai-sdk/');
      expect(headers.get('x-goog-api-client')).toContain('google-genai-sdk/');
      expect(headers.get('google-custom-header')).toBe(
        'custom-header-request-value',
      );
      const timeoutArgs = timeoutSpy.calls.mostRecent().args;
      expect(timeoutArgs[1]).toEqual(1002);
      expect(fetchArgs[0]).toEqual(
        'https://custom-request-base-url.googleapis.com/v1alpha/test-path?alt=sse',
      );

      await client.requestStream({
        path: 'test-path',
        queryParams: queryParams,
        httpMethod: 'POST',
      });

      const secondFetchArgs = fetchSpy.calls.mostRecent().args;
      const secondRequestInit = fetchArgs[1] as RequestInit;
      const secondHeaders = secondRequestInit.headers as Headers;
      expect(secondHeaders.get('Content-Type')).toBe('application/json');
      expect(secondHeaders.get('x-goog-api-key')).toBe('test-api-key');
      expect(secondHeaders.get('User-Agent')).toContain('google-genai-sdk/');
      expect(secondHeaders.get('x-goog-api-client')).toContain(
        'google-genai-sdk/',
      );
      expect(secondHeaders.get('google-custom-header')).toBe(
        'custom-header-request-value',
      );
      const secondTimeoutArgs = timeoutSpy.calls.mostRecent().args;
      expect(secondTimeoutArgs[1]).toEqual(1000);
      expect(secondFetchArgs[0]).toEqual(
        'https://custom-client-base-url.googleapis.com/v1beta1/test-path?alt=sse',
      );
    });
    it('should set undici dispatcher with timeouts disabled on requestInit for requestStream', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      spyOn(global, 'setTimeout').and.returnValue(mockTimer);

      await client.requestStream({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {timeout: 600000},
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const requestInit = fetchArgs[1] as Record<string, unknown>;
      const dispatcher = requestInit['dispatcher'] as {
        dispatch: (opts: Record<string, unknown>, handler: unknown) => unknown;
      };
      expect(dispatcher).toBeDefined();

      const globalDispatcherSymbol = Symbol.for('undici.globalDispatcher.1');
      const globalRecord = globalThis as Record<symbol, unknown>;
      const originalGlobalDispatcher = globalRecord[globalDispatcherSymbol];
      const dispatchSpy = jasmine.createSpy('dispatch');
      globalRecord[globalDispatcherSymbol] = {dispatch: dispatchSpy};
      try {
        const handler = {};
        dispatcher.dispatch({path: '/test-stream'}, handler);
        expect(dispatchSpy).toHaveBeenCalledWith(
          {
            path: '/test-stream',
            headersTimeout: 0,
            bodyTimeout: 0,
          },
          handler,
        );
      } finally {
        globalRecord[globalDispatcherSymbol] = originalGlobalDispatcher;
      }
    });
    it('should send X-Server-Timeout header when timeout is set but no custom headers are provided for requestStream', async () => {
      const client = new ApiClient({
        auth: new FakeAuth('test-api-key'),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
      });
      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(
            JSON.stringify(mockGenerateContentResponse),
            fetchOkOptions,
          ),
        ),
      );
      const mockTimer = jasmine.createSpyObj('timeout', ['unref']);
      spyOn(global, 'setTimeout').and.returnValue(mockTimer);

      await client.requestStream({
        path: 'test-path',
        httpMethod: 'POST',
        httpOptions: {timeout: 120000},
      });

      const fetchArgs = fetchSpy.calls.first().args;
      const headers = (fetchArgs[1] as RequestInit).headers as Headers;
      expect(headers.get('X-Server-Timeout')).toBe('120');
    });
  });
});

describe('error cause preservation', () => {
  it('should preserve cause on the thrown error when fetch rejects with a non-Error for request (unaryApiCall)', async () => {
    const client = new ApiClient({
      auth: new FakeAuth('test-api-key'),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    // Simulate undici throwing a plain object (e.g. HeadersTimeoutError)
    const undiciError = {
      code: 'UND_ERR_HEADERS_TIMEOUT',
      message: 'Headers Timeout Error',
    };
    spyOn(global, 'fetch').and.rejectWith(undiciError);

    let caughtError: Error | undefined;
    await client
      .request({path: 'test-path', httpMethod: 'POST'})
      .catch((e: Error) => {
        caughtError = e;
      });

    expect(caughtError).toBeDefined();
    expect(caughtError instanceof Error).toBeTrue();
    // The original undici error object must be accessible via .cause
    expect((caughtError as Error & {cause: unknown}).cause).toBe(undiciError);
  });

  it('should preserve cause on the thrown error when fetch rejects with a non-Error for requestStream (streamApiCall)', async () => {
    const client = new ApiClient({
      auth: new FakeAuth('test-api-key'),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    const undiciError = {
      code: 'UND_ERR_HEADERS_TIMEOUT',
      message: 'Headers Timeout Error',
    };
    spyOn(global, 'fetch').and.rejectWith(undiciError);

    let caughtError: Error | undefined;
    await client
      .requestStream({path: 'test-path', httpMethod: 'POST'})
      .catch((e: Error) => {
        caughtError = e;
      });

    expect(caughtError).toBeDefined();
    expect(caughtError instanceof Error).toBeTrue();
    expect((caughtError as Error & {cause: unknown}).cause).toBe(undiciError);
  });

  it('should rethrow original Error unchanged when fetch rejects with an Error instance for request', async () => {
    const client = new ApiClient({
      auth: new FakeAuth('test-api-key'),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    const originalError = new TypeError('fetch failed');
    spyOn(global, 'fetch').and.rejectWith(originalError);

    let caughtError: Error | undefined;
    await client
      .request({path: 'test-path', httpMethod: 'POST'})
      .catch((e: Error) => {
        caughtError = e;
      });

    // Must be the exact same object — not a re-wrapped copy
    expect(caughtError).toBe(originalError);
  });
});
const extraBodyTestCases = [
  {
    testName: 'should not modify requestInit.body if extraBody is null',
    initialBody: JSON.stringify({a: 1}),
    extraBody: null,
    expectedBody: JSON.stringify({a: 1}),
    expectedWarning: undefined,
  },
  {
    testName: 'should not modify requestInit.body if extraBody is empty',
    initialBody: JSON.stringify({a: 1}),
    extraBody: {},
    expectedBody: JSON.stringify({a: 1}),
    expectedWarning: undefined,
  },
  {
    testName: 'should not modify requestInit.body and warn if body is a Blob',
    initialBody: new Blob(['test data']),
    extraBody: {b: 2},
    expectedBody: new Blob(['test data']),
    expectedWarning:
      'includeExtraBodyToRequestInit: extraBody provided but current request body is a Blob. extraBody will be ignored as merging is not supported for Blob bodies.',
  },
  {
    testName:
      'should set requestInit.body to extraBody if original body is empty string',
    initialBody: '',
    extraBody: {b: 2},
    expectedBody: JSON.stringify({b: 2}),
    expectedWarning: undefined,
  },
  {
    testName:
      'should set requestInit.body to extraBody if original body is undefined',
    initialBody: undefined,
    extraBody: {b: 2},
    expectedBody: JSON.stringify({b: 2}),
    expectedWarning: undefined,
  },
  {
    testName: 'should merge extraBody into valid JSON string body',
    initialBody: JSON.stringify({a: 1}),
    extraBody: {b: 2, c: {d: 3}},
    expectedBody: JSON.stringify({a: 1, b: 2, c: {d: 3}}),
    expectedWarning: undefined,
  },
  {
    testName: 'should overwrite existing keys in valid JSON string body',
    initialBody: JSON.stringify({a: 1, b: 0}),
    extraBody: {b: 2, c: 3},
    expectedBody: JSON.stringify({a: 1, b: 2, c: 3}),
    expectedWarning: undefined,
  },
  {
    testName: 'should perform deep merge correctly',
    initialBody: JSON.stringify({a: 1, c: {d: 3, e: 4}}),
    extraBody: {b: 2, c: {d: 5, f: 6}},
    expectedBody: JSON.stringify({a: 1, b: 2, c: {d: 5, e: 4, f: 6}}),
    expectedWarning: undefined,
  },
  {
    testName: 'should warn and overwrite on type mismatch during merge',
    initialBody: JSON.stringify({a: 1}),
    extraBody: {a: 'string'},
    expectedBody: JSON.stringify({a: 'string'}),
    expectedWarning:
      'includeExtraBodyToRequestInit:deepMerge: Type mismatch for key "a". Original type: number, New type: string. Overwriting.',
  },
  {
    testName: 'should not modify body and warn if original body is JSON array',
    initialBody: JSON.stringify([1, 2]),
    extraBody: {a: 1},
    expectedBody: JSON.stringify([1, 2]),
    expectedWarning:
      'includeExtraBodyToRequestInit: Original request body is valid JSON but not a non-array object. Skip applying extraBody to the request body.',
  },
  {
    testName:
      'should not modify body and warn if original body is JSON primitive',
    initialBody: JSON.stringify(123),
    extraBody: {a: 1},
    expectedBody: JSON.stringify(123),
    expectedWarning:
      'includeExtraBodyToRequestInit: Original request body is valid JSON but not a non-array object. Skip applying extraBody to the request body.',
  },
  {
    testName:
      'should not modify body and warn if original body is invalid JSON string',
    initialBody: 'invalid json',
    extraBody: {a: 1},
    expectedBody: 'invalid json',
    expectedWarning:
      'includeExtraBodyToRequestInit: Original request body is not valid JSON. Skip applying extraBody to the request body.',
  },
  {
    testName: 'should handle extraBody with null values',
    initialBody: JSON.stringify({a: 1}),
    extraBody: {b: null, c: {d: null}},
    expectedBody: JSON.stringify({a: 1, b: null, c: {d: null}}),
    expectedWarning: undefined,
  },
  {
    testName: 'should handle extraBody overwriting with null values',
    initialBody: JSON.stringify({a: 1, b: {c: 2}}),
    extraBody: {b: 'b'},
    expectedBody: JSON.stringify({a: 1, b: 'b'}),
    expectedWarning:
      'includeExtraBodyToRequestInit:deepMerge: Type mismatch for key "b". Original type: object, New type: string. Overwriting.',
  },
  {
    testName:
      'should handle extraBody with undefined values (which get stringified as absent)',
    initialBody: JSON.stringify({a: 1}),
    extraBody: {b: undefined, c: {d: undefined}},
    expectedBody: JSON.stringify({a: 1, c: {}}), // undefined values are not included in JSON.stringify
    expectedWarning: undefined,
  },
];

describe('includeExtraBodyToRequestInit', () => {
  let consoleWarnSpy: jasmine.Spy;

  beforeEach(() => {
    consoleWarnSpy = spyOn(console, 'warn').and.stub(); // or .and.callThrough(); if you want the original to execute
  });

  extraBodyTestCases.forEach(
    ({testName, initialBody, extraBody, expectedBody, expectedWarning}) => {
      it(testName, () => {
        const requestInit: RequestInit = {body: initialBody};
        includeExtraBodyToRequestInit(
          requestInit,
          extraBody as Record<string, unknown>,
        );
        if (
          typeof expectedBody === 'string' &&
          typeof requestInit.body === 'string'
        ) {
          if (expectedBody.startsWith('{') || expectedBody.startsWith('[')) {
            expect(JSON.parse(requestInit.body as string)).toEqual(
              JSON.parse(expectedBody),
            );
          } else {
            expect(requestInit.body).toBe(expectedBody);
          }
        } else {
          expect(requestInit.body).toEqual(expectedBody);
        }
        if (expectedWarning) {
          expect(consoleWarnSpy).toHaveBeenCalledWith(expectedWarning);
        } else {
          expect(consoleWarnSpy).not.toHaveBeenCalled();
        }
      });
    },
  );
});
describe('custom fetch', () => {
  let globalFetchSpy: jasmine.Spy;

  beforeEach(() => {
    globalFetchSpy = spyOn(globalThis, 'fetch').and.callFake(() =>
      Promise.resolve(new Response(JSON.stringify({ok: true}), fetchOkOptions)),
    );
  });

  it('should use client-level custom fetch for unary requests', async () => {
    const customFetch = jasmine
      .createSpy('customFetch')
      .and.callFake(() =>
        Promise.resolve(
          new Response(
            JSON.stringify({result: 'from-custom-fetch'}),
            fetchOkOptions,
          ),
        ),
      );
    const client = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        fetch: customFetch,
      },
    });

    const response = await client.request({
      path: 'test-path',
      httpMethod: 'POST',
      body: JSON.stringify({input: 'hello'}),
    });

    expect(customFetch).toHaveBeenCalledTimes(1);
    expect(globalFetchSpy).not.toHaveBeenCalled();
    const [callUrl, callInit] = customFetch.calls.first().args;
    expect(callUrl).toContain(
      `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/test-path`,
    );
    expect((callInit as RequestInit).method).toBe('POST');
    const json = (await response.json()) as Record<string, unknown>;
    expect(json['result']).toBe('from-custom-fetch');
  });

  it('should use client-level custom fetch for streaming requests', async () => {
    const streamContent =
      'data: {"candidates": [{"content": {"parts": [{"text": "streamed"}]}}]}\n\n';
    const customFetch = jasmine.createSpy('customFetch').and.callFake(() =>
      Promise.resolve(
        new Response(streamContent, {
          status: 200,
          statusText: 'OK',
          headers: {'Content-Type': 'text/event-stream'},
        }),
      ),
    );
    const client = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiVersion: 'v1beta',
        fetch: customFetch,
      },
    });

    const stream = await client.requestStream({
      path: 'test-stream',
      httpMethod: 'POST',
    });

    const chunks = [];
    for await (const chunk of stream) {
      chunks.push(chunk);
    }
    expect(customFetch).toHaveBeenCalledTimes(1);
    expect(globalFetchSpy).not.toHaveBeenCalled();
    expect(chunks.length).toBe(1);
  });

  it('should allow request-level fetch to override client-level fetch', async () => {
    const clientFetch = jasmine
      .createSpy('clientFetch')
      .and.callFake(() =>
        Promise.resolve(
          new Response(JSON.stringify({from: 'client'}), fetchOkOptions),
        ),
      );
    const requestFetch = jasmine
      .createSpy('requestFetch')
      .and.callFake(() =>
        Promise.resolve(
          new Response(JSON.stringify({from: 'request'}), fetchOkOptions),
        ),
      );
    const client = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiVersion: 'v1beta',
        fetch: clientFetch,
      },
    });

    const response = await client.request({
      path: 'test-path',
      httpMethod: 'POST',
      httpOptions: {
        fetch: requestFetch,
      },
    });

    expect(requestFetch).toHaveBeenCalledTimes(1);
    expect(clientFetch).not.toHaveBeenCalled();
    expect(globalFetchSpy).not.toHaveBeenCalled();
    const json = (await response.json()) as Record<string, unknown>;
    expect(json['from']).toBe('request');
  });

  it('should preserve client-level fetch when request-level httpOptions does not specify fetch', async () => {
    const clientFetch = jasmine
      .createSpy('clientFetch')
      .and.callFake(() =>
        Promise.resolve(
          new Response(JSON.stringify({from: 'client'}), fetchOkOptions),
        ),
      );
    const client = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiVersion: 'v1beta',
        fetch: clientFetch,
      },
    });

    await client.request({
      path: 'test-path',
      httpMethod: 'POST',
      httpOptions: {
        headers: {'X-Custom-Header': 'custom-val'},
      },
    });

    expect(clientFetch).toHaveBeenCalledTimes(1);
    expect(globalFetchSpy).not.toHaveBeenCalled();
  });

  it('should expose getFetch() on ApiClient', () => {
    const customFetch = () => Promise.resolve(new Response());
    const clientWithFetch = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiVersion: 'v1beta',
        fetch: customFetch,
      },
    });
    expect(clientWithFetch.getFetch()).toBe(customFetch);

    const clientWithoutFetch = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      httpOptions: {
        baseUrl: 'https://generativelanguage.googleapis.com',
        apiVersion: 'v1beta',
      },
    });
    expect(clientWithoutFetch.getFetch()).toBeUndefined();
  });
});

describe('ApiClient apiVersion initialization', () => {
  it('initializes apiVersion from options', () => {
    const client = new ApiClient({
      auth: new FakeAuth(),
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
      apiKey: 'test-key',
      apiVersion: 'v1beta',
    });
    expect(client.clientOptions.httpOptions?.apiVersion).toBe('v1beta');
  });
});
