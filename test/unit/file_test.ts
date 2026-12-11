/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {GOOGLE_AI_API_DEFAULT_VERSION} from '../../src/_api_client.js';
import {GoogleGenAI} from '../../src/node/index.js';
import * as types from '../../src/types.js';
import {createZeroFilledTempFile} from '../_generate_test_file.js';

describe('File', () => {
  let client: GoogleGenAI;
  let originalGeminiBaseUrl: string | undefined;
  let originalVertexBaseUrl: string | undefined;

  beforeEach(() => {
    originalGeminiBaseUrl = process.env['GOOGLE_GEMINI_BASE_URL'];
    originalVertexBaseUrl = process.env['GOOGLE_VERTEX_BASE_URL'];
    delete process.env['GOOGLE_GEMINI_BASE_URL'];
    delete process.env['GOOGLE_VERTEX_BASE_URL'];

    client = new GoogleGenAI({vertexai: false, apiKey: 'fake-api-key'});
  });

  afterEach(() => {
    if (originalGeminiBaseUrl !== undefined) {
      process.env['GOOGLE_GEMINI_BASE_URL'] = originalGeminiBaseUrl;
    } else {
      delete process.env['GOOGLE_GEMINI_BASE_URL'];
    }
    if (originalVertexBaseUrl !== undefined) {
      process.env['GOOGLE_VERTEX_BASE_URL'] = originalVertexBaseUrl;
    } else {
      delete process.env['GOOGLE_VERTEX_BASE_URL'];
    }
  });

  describe('delete', () => {
    it('It should delete the file by given config', async () => {
      const deleteUrl = `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/files/6h7lat0gfq5n`;
      const deleteOkoptions = {
        status: 200,
        statusText: 'OK',
        ok: true,
        headers: {
          'Content-Type': 'application/json',
        },
        url: 'some-url',
      };

      spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(new Response('{}', deleteOkoptions)),
      );
      await client.files.delete({
        name: 'files/6h7lat0gfq5n',
      });

      expect(global.fetch).toHaveBeenCalledWith(
        jasmine.stringMatching(deleteUrl),
        jasmine.any(Object),
      );
    });
  });
  describe('upload', () => {
    const DEFAULT_CHUNK_SIZE = 1024 * 1024 * 8; // bytes
    const TEST_FILE_SIZE = 1024 * 1024 * 30; // bytes
    const DEFAULT_TEST_MIMETYPE = 'text/plain';
    const TEST_CREATE_URL = `https://generativelanguage.googleapis.com/upload/${GOOGLE_AI_API_DEFAULT_VERSION}/files`;
    const TEST_UPLOAD_URL =
      'https://generativelanguage.googleapis.com/upload/v1beta/files?upload_id=test-upload-id&upload_protocol=resumable';

    const createUrlOkoptions = {
      status: 200,
      statusText: 'OK',
      ok: true,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-upload-url': TEST_UPLOAD_URL,
      },
      url: 'some-url',
    };
    const uploadOkOptions = {
      status: 200,
      statusText: 'OK',
      ok: true,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-upload-status': 'active',
      },
      url: 'some-url',
    };
    const lastCorrectFetchOkOptions = {
      status: 200,
      statusText: 'OK',
      ok: true,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-upload-status': 'final',
      },
      url: 'some-url',
    };
    const mockResponse = new Response(
      JSON.stringify({
        data: 'data1',
      }),
      uploadOkOptions,
    );
    const fileSize = TEST_FILE_SIZE;
    describe('Node_client', () => {
      it('It should upload the file from a string path.', async () => {
        const filePath = await createZeroFilledTempFile(TEST_FILE_SIZE);
        const numRequests = Math.ceil(TEST_FILE_SIZE / DEFAULT_CHUNK_SIZE);

        // one initial request to get the upload url, and then the rest
        // of the requests to upload the file.
        const mockResponses = [
          Promise.resolve(new Response('', createUrlOkoptions)),
        ];

        for (let i = 0; i < numRequests - 1; i++) {
          mockResponses.push(Promise.resolve(mockResponse));
        }
        mockResponses.push(
          Promise.resolve(
            new Response(
              JSON.stringify({
                data: 'data12',
              }),
              lastCorrectFetchOkOptions,
            ),
          ),
        );

        const fetchSpy = spyOn(global, 'fetch').and.returnValues(
          ...mockResponses,
        );

        await client.files.upload({file: filePath});
        expect(fetchSpy).toHaveBeenCalledTimes(numRequests + 1);

        const allArgs = fetchSpy.calls.allArgs();

        // make sure we get the correct create url. mimeType and fileSize in the
        // first request.
        expect(allArgs[0][0]).toBe(TEST_CREATE_URL);
        expect(allArgs[0][1]?.['body']).toContain(DEFAULT_TEST_MIMETYPE);
        expect(allArgs[0][1]?.['body']).toContain(TEST_FILE_SIZE);

        let byteProcessed = 0;
        for (let i = 1; i < numRequests + 1; i++) {
          // make sure we get the correct upload url in the first
          // request.
          expect(allArgs[i][0]).toBe(TEST_UPLOAD_URL);
          expect(allArgs[i][1]?.['body']).toBeInstanceOf(Blob);
          const body = allArgs[i][1]?.['body'] as Blob;
          expect(
            body?.size ==
              Math.min(DEFAULT_CHUNK_SIZE, fileSize - byteProcessed),
          ).toBeTrue();
          byteProcessed += body?.size;
        }
        // make sure we have processed all the bytes.
        expect(byteProcessed).toBe(fileSize);
      });
      it('It should retry upload the file from a string path if the response does not have x-goog-upload-status header.', async () => {
        const filePath = await createZeroFilledTempFile(TEST_FILE_SIZE);
        const numRequests = Math.ceil(TEST_FILE_SIZE / DEFAULT_CHUNK_SIZE);
        const uploadMissingStatusOptions = {
          status: 200,
          statusText: 'OK',
          ok: true,
          headers: {
            'Content-Type': 'application/json',
          },
          url: 'some-url',
        };

        // one initial request to get the upload url, and then the rest
        // of the requests to upload the file.
        const mockResponses = [
          Promise.resolve(new Response('', createUrlOkoptions)),
          Promise.resolve(new Response('', uploadMissingStatusOptions)),
        ];

        for (let i = 0; i < numRequests - 1; i++) {
          mockResponses.push(Promise.resolve(mockResponse));
        }
        mockResponses.push(
          Promise.resolve(
            new Response(
              JSON.stringify({
                data: 'data12',
              }),
              lastCorrectFetchOkOptions,
            ),
          ),
        );

        const fetchSpy = spyOn(global, 'fetch').and.returnValues(
          ...mockResponses,
        );

        await client.files.upload({file: filePath});
        // 1 initial request to get the upload url, 1 response missing x-goog-upload-status header and then the rest
        // of the requests to upload the file.
        expect(fetchSpy).toHaveBeenCalledTimes(numRequests + 1 + 1);

        const allArgs = fetchSpy.calls.allArgs();

        // make sure we get the correct create url. mimeType and fileSize in
        // the first request.
        expect(allArgs[0][0]).toBe(TEST_CREATE_URL);
        expect(allArgs[0][1]?.['body']).toContain(DEFAULT_TEST_MIMETYPE);
        expect(allArgs[0][1]?.['body']).toContain(TEST_FILE_SIZE);

        let byteProcessed = 0;
        for (let i = 2; i < numRequests + 1 + 1; i++) {
          // make sure we get the correct upload url in the first
          // request.
          expect(allArgs[i][0]).toBe(TEST_UPLOAD_URL);
          expect(allArgs[i][1]?.['body']).toBeInstanceOf(Blob);
          const body = allArgs[i][1]?.['body'] as Blob;
          expect(
            body?.size ==
              Math.min(DEFAULT_CHUNK_SIZE, fileSize - byteProcessed),
          ).toBeTrue();
          byteProcessed += body?.size;
        }
        // make sure we have processed all the bytes.
        expect(byteProcessed).toBe(fileSize);
      });
      it('It should upload the file from a blob.', async () => {
        const testBlob = new Blob([new Uint8Array(fileSize)], {
          type: DEFAULT_TEST_MIMETYPE,
        });
        const numRequests = Math.ceil(TEST_FILE_SIZE / DEFAULT_CHUNK_SIZE);

        // one initial request to get the upload url, and then the rest
        // of the requests to upload the file.
        const mockResponses = [
          Promise.resolve(new Response('', createUrlOkoptions)),
        ];

        for (let i = 0; i < numRequests - 1; i++) {
          mockResponses.push(Promise.resolve(mockResponse));
        }
        mockResponses.push(
          Promise.resolve(
            new Response(
              JSON.stringify({
                data: 'data12',
              }),
              lastCorrectFetchOkOptions,
            ),
          ),
        );

        const fetchSpy = spyOn(global, 'fetch').and.returnValues(
          ...mockResponses,
        );

        await client.files.upload({file: testBlob});

        expect(fetchSpy).toHaveBeenCalledTimes(numRequests + 1);
        const allArgs = fetchSpy.calls.allArgs();

        // make sure we get the correct create url. mimeType and fileSize in the
        // first request.
        expect(allArgs[0][0]).toBe(TEST_CREATE_URL);
        expect(allArgs[0][1]?.['body']).toContain(DEFAULT_TEST_MIMETYPE);
        expect(allArgs[0][1]?.['body']).toContain(TEST_FILE_SIZE);
        let byteProcessed = 0;
        for (let i = 1; i < numRequests + 1; i++) {
          // make sure we get the correct upload url in the first
          // request.
          expect(allArgs[i][0]).toBe(TEST_UPLOAD_URL);
          expect(allArgs[i][1]?.['body']).toBeInstanceOf(Blob);
          const body = allArgs[i][1]?.['body'] as Blob;
          expect(
            body?.size ==
              Math.min(DEFAULT_CHUNK_SIZE, fileSize - byteProcessed),
          ).toBeTrue();
          byteProcessed += body?.size;
        }
        expect(byteProcessed).toBe(fileSize);
      });
      it('It should retry upload the file from a blob if the response does not have x-goog-upload-status header.', async () => {
        const testBlob = new Blob([new Uint8Array(fileSize)], {
          type: DEFAULT_TEST_MIMETYPE,
        });
        const numRequests = Math.ceil(TEST_FILE_SIZE / DEFAULT_CHUNK_SIZE);
        const uploadMissingStatusOptions = {
          status: 200,
          statusText: 'OK',
          ok: true,
          headers: {
            'Content-Type': 'application/json',
          },
          url: 'some-url',
        };

        // 1 initial request to get the upload url, 2 response missing x-goog-upload-status header and then the rest
        // of the requests to upload the file.
        const mockResponses = [
          Promise.resolve(new Response('', createUrlOkoptions)),
          Promise.resolve(new Response('', uploadMissingStatusOptions)),
        ];

        for (let i = 0; i < numRequests - 1; i++) {
          mockResponses.push(Promise.resolve(mockResponse));
        }
        mockResponses.push(
          Promise.resolve(
            new Response(
              JSON.stringify({
                data: 'data12',
              }),
              lastCorrectFetchOkOptions,
            ),
          ),
        );

        const fetchSpy = spyOn(global, 'fetch').and.returnValues(
          ...mockResponses,
        );

        await client.files.upload({file: testBlob});

        // 1 initial request to get the upload url, 1 response missing x-goog-upload-status header and then the rest
        expect(fetchSpy).toHaveBeenCalledTimes(numRequests + 1 + 1);
        const allArgs = fetchSpy.calls.allArgs();

        // make sure we get the correct create url. mimeType and fileSize in the
        // first request.
        expect(allArgs[0][0]).toBe(TEST_CREATE_URL);
        expect(allArgs[0][1]?.['body']).toContain(DEFAULT_TEST_MIMETYPE);
        expect(allArgs[0][1]?.['body']).toContain(TEST_FILE_SIZE);
        let byteProcessed = 0;
        for (let i = 2; i < numRequests + 1 + 1; i++) {
          // make sure we get the correct upload url in the first
          // request.
          expect(allArgs[i][0]).toBe(TEST_UPLOAD_URL);
          expect(allArgs[i][1]?.['body']).toBeInstanceOf(Blob);
          const body = allArgs[i][1]?.['body'] as Blob;
          expect(
            body?.size ==
              Math.min(DEFAULT_CHUNK_SIZE, fileSize - byteProcessed),
          ).toBeTrue();
          byteProcessed += body?.size;
        }
        expect(byteProcessed).toBe(fileSize);
      });
      it('It should not send a Content-Length that undici >= 7.26 would reject.', async () => {
        const testBlob = new Blob([new Uint8Array(8)], {
          type: DEFAULT_TEST_MIMETYPE,
        });

        spyOn(global, 'fetch').and.callFake((_input, init) => {
          const headers = init?.headers as Headers | undefined;
          // Mimic undici >= 7.26, which rejects a request that carries both a
          // body and an explicit Content-Length (#1718).
          if (init?.body && headers?.get('Content-Length')) {
            return Promise.reject(
              new TypeError('fetch failed', {
                cause: {code: 'UND_ERR_INVALID_ARG'},
              }),
            );
          }
          // The chunk request carries the upload offset; anything else is the
          // initial request that returns the upload url.
          if (headers?.get('X-Goog-Upload-Offset') !== null) {
            return Promise.resolve(
              new Response(
                JSON.stringify({file: {name: 'files/test-file'}}),
                lastCorrectFetchOkOptions,
              ),
            );
          }
          return Promise.resolve(new Response('', createUrlOkoptions));
        });

        const uploaded = await client.files.upload({file: testBlob});

        expect(uploaded.name).toBe('files/test-file');
      });
    });
  });
  describe('upload API version', () => {
    const BASE_URL = 'https://generativelanguage.googleapis.com';
    const RESUMABLE_URL = `${BASE_URL}/upload/resumable?upload_id=test-upload-id`;
    let originalApiVersionEnv: string | undefined;

    beforeEach(() => {
      originalApiVersionEnv = process.env['GOOGLE_GENAI_API_VERSION'];
      delete process.env['GOOGLE_GENAI_API_VERSION'];
    });

    afterEach(() => {
      if (originalApiVersionEnv !== undefined) {
        process.env['GOOGLE_GENAI_API_VERSION'] = originalApiVersionEnv;
      } else {
        delete process.env['GOOGLE_GENAI_API_VERSION'];
      }
    });

    // Fakes the resumable upload protocol: the start request returns the
    // upload url, the chunk request finalizes the upload with `finalBody`.
    function fakeUploadFetch(finalBody: unknown): jasmine.Spy {
      return spyOn(global, 'fetch').and.callFake((_input, init) => {
        const headers = init?.headers as Headers | undefined;
        if (headers?.get('X-Goog-Upload-Offset') !== null) {
          return Promise.resolve(
            new Response(JSON.stringify(finalBody), {
              status: 200,
              headers: {
                'Content-Type': 'application/json',
                'x-goog-upload-status': 'final',
              },
            }),
          );
        }
        return Promise.resolve(
          new Response('', {
            status: 200,
            headers: {
              'Content-Type': 'application/json',
              'x-goog-upload-url': RESUMABLE_URL,
            },
          }),
        );
      });
    }

    function testBlob(): Blob {
      return new Blob([new Uint8Array(8)], {type: 'text/plain'});
    }

    async function uploadFile(
      genai: GoogleGenAI,
      httpOptions?: types.HttpOptions,
    ): Promise<jasmine.Spy> {
      const fetchSpy = fakeUploadFetch({file: {name: 'files/test-file'}});
      await genai.files.upload({file: testBlob(), config: {httpOptions}});
      return fetchSpy;
    }

    async function uploadToStore(
      genai: GoogleGenAI,
      httpOptions?: types.HttpOptions,
    ): Promise<jasmine.Spy> {
      const fetchSpy = fakeUploadFetch({
        name: 'fileSearchStores/test-store/upload/operations/test-op',
      });
      await genai.fileSearchStores.uploadToFileSearchStore({
        fileSearchStoreName: 'fileSearchStores/test-store',
        file: testBlob(),
        config: {mimeType: 'text/plain', httpOptions},
      });
      return fetchSpy;
    }

    it('files.upload uses the default API version', async () => {
      const genai = new GoogleGenAI({apiKey: 'fake-api-key'});
      const fetchSpy = await uploadFile(genai);
      expect(fetchSpy.calls.argsFor(0)[0]).toBe(
        `${BASE_URL}/upload/${GOOGLE_AI_API_DEFAULT_VERSION}/files`,
      );
      expect(fetchSpy.calls.argsFor(1)[0]).toBe(RESUMABLE_URL);
    });

    it('uploadToFileSearchStore uses the default API version', async () => {
      const genai = new GoogleGenAI({apiKey: 'fake-api-key'});
      const fetchSpy = await uploadToStore(genai);
      expect(fetchSpy.calls.argsFor(0)[0]).toBe(
        `${BASE_URL}/upload/${GOOGLE_AI_API_DEFAULT_VERSION}/fileSearchStores/test-store:uploadToFileSearchStore`,
      );
    });

    const clientOptionCases: Array<[string, () => GoogleGenAI]> = [
      [
        'apiVersion',
        () => new GoogleGenAI({apiKey: 'fake-api-key', apiVersion: 'v1alpha'}),
      ],
      [
        'httpOptions.apiVersion',
        () =>
          new GoogleGenAI({
            apiKey: 'fake-api-key',
            httpOptions: {apiVersion: 'v1alpha'},
          }),
      ],
      [
        'GOOGLE_GENAI_API_VERSION',
        () => {
          process.env['GOOGLE_GENAI_API_VERSION'] = 'v1alpha';
          return new GoogleGenAI({apiKey: 'fake-api-key'});
        },
      ],
    ];
    for (const [name, makeClient] of clientOptionCases) {
      it(`files.upload uses the API version from ${name}`, async () => {
        const fetchSpy = await uploadFile(makeClient());
        expect(fetchSpy.calls.argsFor(0)[0]).toBe(
          `${BASE_URL}/upload/v1alpha/files`,
        );
      });

      it(`uploadToFileSearchStore uses the API version from ${name}`, async () => {
        const fetchSpy = await uploadToStore(makeClient());
        expect(fetchSpy.calls.argsFor(0)[0]).toBe(
          `${BASE_URL}/upload/v1alpha/fileSearchStores/test-store:uploadToFileSearchStore`,
        );
      });
    }

    it('files.upload uses a per-request API version and keeps upload headers', async () => {
      const genai = new GoogleGenAI({apiKey: 'fake-api-key'});
      const fetchSpy = await uploadFile(genai, {
        apiVersion: 'v1alpha',
        headers: {'X-Custom': 'custom'},
      });
      const [url, init] = fetchSpy.calls.argsFor(0);
      expect(url).toBe(`${BASE_URL}/upload/v1alpha/files`);
      const headers = init?.headers as Headers;
      expect(headers.get('X-Goog-Upload-Protocol')).toBe('resumable');
      expect(headers.get('X-Goog-Upload-Command')).toBe('start');
      expect(headers.get('X-Custom')).toBe('custom');
    });

    it('uploadToFileSearchStore uses a per-request API version', async () => {
      const genai = new GoogleGenAI({apiKey: 'fake-api-key'});
      const fetchSpy = await uploadToStore(genai, {apiVersion: 'v1alpha'});
      expect(fetchSpy.calls.argsFor(0)[0]).toBe(
        `${BASE_URL}/upload/v1alpha/fileSearchStores/test-store:uploadToFileSearchStore`,
      );
    });
  });
  describe('registerFiles', () => {
    it('should call the API client with the correct parameters', async () => {
      const mockResponse = {
        files: [
          {
            name: 'files/123',
            displayName: 'object1',
            mimeType: 'image/jpeg',
            sizeBytes: '12345',
            createTime: '2025-01-06T10:00:00Z',
            updateTime: '2025-01-06T10:00:00Z',
            expirationTime: '2025-01-07T10:00:00Z',
            sha256Hash: 'abc123',
            uri: 'gs://bucket/object1',
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            state: 'ACTIVE' as any,
          },
        ],
      };

      const fetchSpy = spyOn(global, 'fetch').and.returnValue(
        Promise.resolve(
          new Response(JSON.stringify(mockResponse), {
            status: 200,
            headers: {'Content-Type': 'application/json'},
          }),
        ),
      );

      const params = {
        auth: {
          getRequestHeaders: jasmine
            .createSpy()
            .and.returnValue(Promise.resolve({})),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
        uris: ['gs://bucket/object1'],
      };

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const response = await client.files.registerFiles(params as any);
      expect(response.files).toEqual(mockResponse.files);

      expect(fetchSpy).toHaveBeenCalledWith(
        jasmine.stringMatching(/files:register$/),
        jasmine.objectContaining({
          method: 'POST',
          body: JSON.stringify({uris: ['gs://bucket/object1']}),
        }),
      );
    });

    it('should throw an error if called on a Vertex AI client', async () => {
      const vertexClient = new GoogleGenAI({
        vertexai: true,
        apiKey: 'fake-api-key',
      });
      const params = {
        auth: {
          getRequestHeaders: jasmine
            .createSpy()
            .and.returnValue(Promise.resolve({})),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
        } as any,
        uris: ['gs://bucket/object1'],
      };

      await expectAsync(
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        vertexClient.files.registerFiles(params as any),
      ).toBeRejectedWithError(
        'This method is only supported by the Gemini Developer API.',
      );
    });
  });

  describe('fileSearchStores.downloadMedia', () => {
    const validCases: Array<[string, string]> = [
      [
        'fileSearchStores/store-1/media/blob-1',
        `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/fileSearchStores/store-1/media/blob-1?alt=media`,
      ],
      [
        '/fileSearchStores/store-1/media/blob-1',
        `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/fileSearchStores/store-1/media/blob-1?alt=media`,
      ],
      [
        'fileSearchStores/store-1/media/genai-api/blobref/abc_123:456.png',
        `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/fileSearchStores/store-1/media/genai-api/blobref/abc_123:456.png?alt=media`,
      ],
      [
        'fileSearchStores/store-1/media/blob..v1.png',
        `https://generativelanguage.googleapis.com/${GOOGLE_AI_API_DEFAULT_VERSION}/fileSearchStores/store-1/media/blob..v1.png?alt=media`,
      ],
    ];

    const invalidUris = [
      'https://example.com/foo/media/../../../../v1beta/models',
      'fileSearchStores/store-1/media/../../../v1beta/models',
      'https://example.com/foo/media/%2e%2e/%2e%2e/v1beta/models',
      'https://example.com/foo/media/%2E%2E/%2E%2E/v1beta/models',
      'fileSearchStores/store-1/media/.%2e/models',
      'fileSearchStores/store-1/media/..%2f..%2fv1beta/models',
      'fileSearchStores/store-1/media/%252e%252e/%252e%252e/models',
      'fileSearchStores/store-1/media/..%5c..%5cmodels',
      'fileSearchStores/store-1/media/..\\..\\models',
      'fileSearchStores/store-1/media/./blob',
      'fileSearchStores/store-1/media/..',
      'fileSearchStores/store-1/media/.. ',
      'fileSearchStores/store-1/media/%2e%2e%20',
      'fileSearchStores/store-1/media/.',
      'fileSearchStores/store-1/media/..;jsessionid=1/models',
      'fileSearchStores/store-1/media//blob',
      'https://example.com//foo/media/bar',
      'fileSearchStores/store-1/media/',
      'fileSearchStores/store-1/media',
      'https://example.com/v1beta/models?x=/media/blob',
      'fileSearchStores/store-1/media/blob%3Fextra=1',
      'fileSearchStores/store-1/media/blob%23frag',
      'file:///foo/media/bar',
      'http:fileSearchStores/store-1/media/blob',
      'https:/evil.com/fileSearchStores/store-1/media/blob',
      '//evil.com/foo/media/bar',
      '',
    ];

    it('should allow valid media URIs and IDs', async () => {
      const fetchSpy = spyOn(global, 'fetch').and.callFake(() =>
        Promise.resolve(
          new Response(new Uint8Array([1, 2, 3]), {
            status: 200,
            statusText: 'OK',
          }),
        ),
      );

      for (const [uri, expectedUrl] of validCases) {
        fetchSpy.calls.reset();
        const bytes = await client.fileSearchStores.downloadMedia(uri);
        expect(bytes).toEqual(new Uint8Array([1, 2, 3]));
        expect(fetchSpy).toHaveBeenCalledWith(expectedUrl, jasmine.any(Object));
      }
    });

    it('should reject traversal and malformed URIs', async () => {
      const fetchSpy = spyOn(global, 'fetch');

      for (const uri of invalidUris) {
        await expectAsync(
          client.fileSearchStores.downloadMedia(uri),
        ).toBeRejectedWithError();
        expect(fetchSpy).not.toHaveBeenCalled();
      }
    });
  });

  describe('files path traversal rejection', () => {
    const invalidFileNames = [
      '',
      'files/',
      '..',
      '.. ',
      '.',
      '..;foo',
      '../models',
      'files/../models',
      'files/../models?',
      'files/abc#frag',
      'files/%2e%2e/models',
      'files/a/b',
      'files/a\\b',
    ];

    it('should reject traversal and malformed file names on get', async () => {
      const fetchSpy = spyOn(global, 'fetch');

      for (const name of invalidFileNames) {
        await expectAsync(client.files.get({name})).toBeRejectedWithError();
        expect(fetchSpy).not.toHaveBeenCalled();
      }
    });
  });
});
