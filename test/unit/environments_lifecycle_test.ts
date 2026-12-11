/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {once} from 'node:events';
import {existsSync, unlinkSync, writeFileSync} from 'node:fs';
import {createServer, type IncomingHttpHeaders} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';

import {GOOGLE_AI_API_DEFAULT_VERSION} from '../../src/_api_client.js';
import {GoogleGenAI} from '../../src/client.js';
import {type Environments} from '../../src/index.js';

describe('Environments Lifecycle', () => {
  it('routes through Google GenAI client', async () => {
    const captured: string[] = [];
    const capturedBodies: unknown[] = [];
    const server = createServer((request, response) => {
      captured.push(`${request.method} ${request.url}`);
      let body = '';
      request.on('data', (chunk) => {
        body += chunk;
      });
      request.on('end', () => {
        if (body) {
          try {
            capturedBodies.push(JSON.parse(body));
          } catch {
            capturedBodies.push(body);
          }
        }
        response.setHeader('content-type', 'application/json');
        response.end(
          JSON.stringify({
            id: 'env_abc_123',
            created: '2026-07-22T15:18:38Z',
            updated: '2026-07-22T15:18:38Z',
            status: 'active',
            sources: [
              {
                type: 'INLINE',
                content: 'print("hello")',
                target: 'main.py',
              },
            ],
          }),
        );
      });
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    expect(typeof address).toBe('object');
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const environment = await ai.environments.create({
        sources: [
          {
            type: 'INLINE',
            content: 'print("hello")',
            target: 'main.py',
          },
        ],
      });
      const copiedEnvironment = await ai.environments.create({
        from_environment: 'environments/env_abc_123',
      });
      await ai.environments.list({page_size: 10});
      await ai.environments.list({mode: 'self_hosted', page_size: 10});
      const fetched = await ai.environments.get('env_abc_123');
      await ai.environments.delete('env_abc_123');

      expect(environment.id).toBe('env_abc_123');
      expect(copiedEnvironment.id).toBe('env_abc_123');
      expect(fetched.id).toBe('env_abc_123');
      expect(captured).toEqual([
        `POST /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `POST /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments?page_size=10`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments?mode=self_hosted&page_size=10`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123`,
        `DELETE /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123`,
      ]);
      expect(capturedBodies[0]).toEqual({
        sources: [
          {
            type: 'INLINE',
            content: 'print("hello")',
            target: 'main.py',
          },
        ],
      });
      expect(capturedBodies[1]).toEqual({
        from_environment: 'environments/env_abc_123',
      });
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('routes environment files requests through Google GenAI client', async () => {
    const captured: string[] = [];
    const server = createServer((request, response) => {
      captured.push(`${request.method} ${request.url}`);
      response.setHeader('content-type', 'application/json');
      response.end(
        JSON.stringify({
          files: [
            {
              name: 'main.py',
              path: 'workspace/main.py',
              type: 'FILE',
              size_bytes: '123',
            },
          ],
        }),
      );
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    expect(typeof address).toBe('object');
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const res = await ai.environments.files.list({
        environment: 'env_abc_123',
        path: 'main.py',
      });
      expect(res.files?.[0]?.name).toBe('main.py');

      const resById = await ai.environments.files.list({
        environment: 'env_abc_123',
        path: 'main.py',
        page_size: 5,
      });
      expect(resById.files?.[0]?.name).toBe('main.py');

      const listRes = await ai.environments.files.list({
        environment: 'env_abc_123',
        path: 'src/',
        recursive: true,
      });
      expect(listRes.files?.[0]?.name).toBe('main.py');

      expect(captured).toEqual([
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123/files/main.py`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123/files/main.py?page_size=5`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123/files/src/?recursive=true`,
      ]);
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('downloads environment files through Google GenAI client', async () => {
    const captured: string[] = [];
    const server = createServer((request, response) => {
      captured.push(`${request.method} ${request.url}`);
      response.setHeader('content-type', 'application/octet-stream');
      response.end(Buffer.from('hello world content'));
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const content = await ai.environments.files.download({
        environment: 'env_abc_123',
        path: 'main.py',
      });
      expect(new TextDecoder().decode(content)).toBe('hello world content');
      expect(captured).toEqual([
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123/files/main.py?alt=media`,
      ]);
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('uploads environment file via Scotty resumable upload', async () => {
    const capturedRequests: Array<{
      method: string;
      url: string;
      headers: IncomingHttpHeaders;
      body?: string;
    }> = [];
    let serverPort = 0;

    const server = createServer(async (request, response) => {
      request.setEncoding('utf8');
      let body = '';
      for await (const chunk of request) {
        body += chunk;
      }

      capturedRequests.push({
        method: request.method!,
        url: request.url!,
        headers: request.headers,
        body,
      });

      if (request.method === 'PUT') {
        response.setHeader(
          'x-goog-upload-url',
          `http://127.0.0.1:${serverPort}/upload_target`,
        );
        response.setHeader('x-goog-upload-status', 'active');
        response.end();
      } else if (
        request.method === 'POST' &&
        request.url === '/upload_target'
      ) {
        response.setHeader('content-type', 'application/json');
        response.setHeader('x-goog-upload-status', 'final');
        response.end(
          JSON.stringify({
            file: {
              name: 'test.txt',
              path: 'workspace/test.txt',
              size_bytes: '11',
            },
          }),
        );
      }
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }
    serverPort = address.port;

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const fileBytes = new TextEncoder().encode('hello world');
      const res = await ai.environments.files.upload({
        environment: 'env_abc_123',
        path: 'test.txt',
        file: fileBytes,
        mime_type: 'text/plain',
        overwrite: true,
      });

      expect(res.files).toBeDefined();
      expect(res.files.length).toBe(1);
      expect(res.files[0].name).toBe('test.txt');
      expect(res.files[0].path).toBe('workspace/test.txt');
      expect(capturedRequests.length).toBe(2);

      const handshake = capturedRequests[0];
      expect(handshake.method).toBe('PUT');
      expect(handshake.url).toBe(
        `/upload/${GOOGLE_AI_API_DEFAULT_VERSION}/environments/env_abc_123/files/test.txt?overwrite=true`,
      );
      expect(handshake.headers['x-goog-upload-protocol']).toBe('resumable');
      expect(handshake.headers['x-goog-upload-command']).toBe('start');
      expect(handshake.headers['x-goog-upload-header-content-length']).toBe(
        '11',
      );
      expect(handshake.headers['x-goog-upload-header-content-type']).toBe(
        'text/plain',
      );

      const chunkPost = capturedRequests[1];
      expect(chunkPost.method).toBe('POST');
      expect(chunkPost.url).toBe('/upload_target');
      expect(chunkPost.headers['x-goog-upload-command']).toBe(
        'upload, finalize',
      );
      expect(chunkPost.headers['x-goog-upload-offset']).toBe('0');
      expect(chunkPost.body).toBe('hello world');
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('uploads archive file with extract: true', async () => {
    let serverPort = 0;

    const server = createServer(async (request, response) => {
      if (request.method === 'PUT') {
        response.setHeader(
          'x-goog-upload-url',
          `http://127.0.0.1:${serverPort}/upload_archive`,
        );
        response.setHeader('x-goog-upload-status', 'active');
        response.end();
      } else if (request.method === 'POST') {
        response.setHeader('content-type', 'application/json');
        response.setHeader('x-goog-upload-status', 'final');
        response.end(
          JSON.stringify({
            files: [
              {name: 'a.txt', path: 'workspace/a.txt'},
              {name: 'b.txt', path: 'workspace/b.txt'},
            ],
          }),
        );
      }
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }
    serverPort = address.port;

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const res = await ai.environments.files.upload({
        environment: 'env_abc_123',
        path: 'archive.tar.gz',
        file: new Uint8Array([1, 2, 3, 4]),
        extract: true,
      });

      expect(res.files).toBeDefined();
      expect(res.files.length).toBe(2);
      expect(res.files[0].name).toBe('a.txt');
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('uploads environment file with Blob, Buffer, ArrayBuffer, and file path string', async () => {
    const capturedRequests: Array<{
      method: string;
      url: string;
      headers: IncomingHttpHeaders;
      body?: string;
    }> = [];
    let serverPort = 0;

    const server = createServer(async (request, response) => {
      request.setEncoding('utf8');
      let body = '';
      for await (const chunk of request) {
        body += chunk;
      }

      capturedRequests.push({
        method: request.method!,
        url: request.url!,
        headers: request.headers,
        body,
      });

      if (request.method === 'PUT') {
        response.setHeader(
          'x-goog-upload-url',
          `http://127.0.0.1:${serverPort}/upload_multi`,
        );
        response.setHeader('x-goog-upload-status', 'active');
        response.end();
      } else if (request.method === 'POST' && request.url === '/upload_multi') {
        response.setHeader('content-type', 'application/json');
        response.setHeader('x-goog-upload-status', 'final');
        response.end(
          JSON.stringify({
            file: {
              name: 'uploaded.txt',
              path: 'workspace/uploaded.txt',
              size_bytes: `${body.length}`,
            },
          }),
        );
      }
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    expect(address).toBeDefined();
    if (!address || typeof address !== 'object') {
      server.close();
      return;
    }
    serverPort = address.port;

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      // 1. Upload Blob
      const blob = new Blob(['hello blob content'], {type: 'text/plain'});
      const blobRes = await ai.environments.files.upload({
        environment: 'env_abc_123',
        path: 'blob.txt',
        file: blob,
      });
      expect(blobRes.files).toBeDefined();
      expect(blobRes.files.length).toBe(1);

      // 2. Upload Buffer
      const buffer = Buffer.from('hello buffer content');
      const bufRes = await ai.environments.files.upload({
        environment: 'env_abc_123',
        path: 'buf.txt',
        file: buffer,
      });
      expect(bufRes.files).toBeDefined();
      expect(bufRes.files.length).toBe(1);

      // 3. Upload ArrayBuffer
      const arrayBuffer = new TextEncoder().encode(
        'hello arraybuffer content',
      ).buffer;
      const abRes = await ai.environments.files.upload({
        environment: 'env_abc_123',
        path: 'arraybuffer.txt',
        file: arrayBuffer,
      });
      expect(abRes.files).toBeDefined();
      expect(abRes.files.length).toBe(1);

      // 4. Upload file path string
      const tempFilePath = join(tmpdir(), `test_env_upload_${Date.now()}.txt`);
      writeFileSync(tempFilePath, 'hello file path content');
      try {
        const pathRes = await ai.environments.files.upload({
          environment: 'env_abc_123',
          path: 'filepath.txt',
          file: tempFilePath,
        });
        expect(pathRes.files).toBeDefined();
        expect(pathRes.files.length).toBe(1);
      } finally {
        if (existsSync(tempFilePath)) {
          unlinkSync(tempFilePath);
        }
      }

      // Check captured requests bodies for chunk posts
      const chunkPosts = capturedRequests.filter(
        (r) => r.method === 'POST' && r.url === '/upload_multi',
      );
      expect(chunkPosts.length).toBe(4);
      expect(chunkPosts[0].body).toBe('hello blob content');
      expect(chunkPosts[1].body).toBe('hello buffer content');
      expect(chunkPosts[2].body).toBe('hello arraybuffer content');
      expect(chunkPosts[3].body).toBe('hello file path content');
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('supports from_environment parameter and models exported from index', async () => {
    const resourceRequest: Environments.CreateEnvironmentRequest = {
      from_environment: 'environments/env_abc_123',
    };
    expect(resourceRequest.from_environment).toBe('environments/env_abc_123');
  });

  it('supports self_hosted mode, system_instruction, custom_config, environment_key, and optional list filter', async () => {
    const captured: string[] = [];
    const capturedBodies: unknown[] = [];
    const server = createServer((request, response) => {
      captured.push(`${request.method} ${request.url}`);
      let body = '';
      request.on('data', (chunk) => {
        body += chunk;
      });
      request.on('end', () => {
        if (body) {
          capturedBodies.push(JSON.parse(body));
        }
        response.setHeader('content-type', 'application/json');
        response.end(
          JSON.stringify(
            request.method === 'GET'
              ? {environments: []}
              : {
                  id: 'env_self_hosted_1',
                  mode: 'self_hosted',
                  custom_config: {atespace: 'team-a'},
                  environment_key: 'secret_env_key_123',
                },
          ),
        );
      });
    });

    server.listen(0, '127.0.0.1');
    await once(server, 'listening');

    const address = server.address();
    if (!address || typeof address !== 'object') {
      server.close();
      throw new Error('Expected server address object');
    }

    const ai = new GoogleGenAI({
      apiKey: 'test-api-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${address.port}`,
      },
    });

    try {
      const mode: Environments.EnvironmentMode = 'self_hosted';
      const created = await ai.environments.create({
        mode,
        system_instruction: 'Use custom runtime.',
        custom_config: {atespace: 'team-a'},
      });
      await ai.environments.list();
      await ai.environments.list(null);
      await ai.environments.list({mode: undefined});
      await ai.environments.list({mode: 'on_demand'});

      expect(created.mode).toBe('self_hosted');
      expect(created.custom_config).toEqual({atespace: 'team-a'});
      expect(created.environment_key).toBe('secret_env_key_123');
      expect(capturedBodies).toEqual([
        {
          mode: 'self_hosted',
          system_instruction: 'Use custom runtime.',
          custom_config: {atespace: 'team-a'},
        },
      ]);
      expect(captured).toEqual([
        `POST /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments`,
        `GET /${GOOGLE_AI_API_DEFAULT_VERSION}/environments?mode=on_demand`,
      ]);
    } finally {
      server.close();
      await once(server, 'close');
    }
  });

  it('rejects path traversal in files download and upload', async () => {
    const ai = new GoogleGenAI({apiKey: 'test-api-key'});
    const fetchSpy = spyOn(global, 'fetch');
    const invalidCases: Array<[string, string]> = [
      ['env_123', '../../models'],
      ['env_123', 'src/../../../v1beta/files'],
      ['env_123', 'src/%2e%2e/secret'],
      ['env_123', 'src/..;foo/bar'],
      ['env_123', 'src\\..\\secret'],
      ['env_123', 'src/main.py?extra=1'],
      ['env_123', 'src/main.py#frag'],
      ['env_123', 'src/{api_version}/main.py'],
      ['env_123', 'src/main.py\n'],
      ['env_123', 'src//main.py'],
      ['env_123', 'src/./main.py'],
      ['env_123', 'src/'],
      ['env_123', '/'],
      ['env_123', ''],
      ['', 'src/main.py'],
      ['environments/', 'src/main.py'],
      ['../other', 'src/main.py'],
      ['..;foo', 'src/main.py'],
      ['env_123/extra', 'src/main.py'],
      ['env_123?x=1', 'src/main.py'],
      ['{path}', 'src/main.py'],
      ['env\n1', 'src/main.py'],
    ];

    for (const [environment, path] of invalidCases) {
      const ctx = `${JSON.stringify(environment)}, ${JSON.stringify(path)}`;
      await expectAsync(ai.environments.files.download({environment, path}))
        .withContext(`download(${ctx})`)
        .toBeRejectedWithError();
      await expectAsync(
        ai.environments.files.upload({
          environment,
          path,
          file: new Uint8Array([1, 2, 3]),
        }),
      )
        .withContext(`upload(${ctx})`)
        .toBeRejectedWithError();
      expect(fetchSpy).not.toHaveBeenCalled();
    }
  });
});
