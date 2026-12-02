/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {once} from 'node:events';
import {createServer, Server} from 'node:http';

import {GoogleGenAI} from '../../src/client.js';

describe('Agent Templates and Agents Update API', () => {
  let server: Server;
  let port: number;
  let lastRequest: {
    url: string | undefined;
    method: string | undefined;
    body: Record<string, unknown> | null;
  };
  let nextResponse: Record<string, unknown> = {};

  beforeAll(async () => {
    server = createServer((req, res) => {
      let body = '';
      req.on('data', (chunk) => {
        body += chunk;
      });
      req.on('end', () => {
        lastRequest = {
          url: req.url,
          method: req.method,
          body: body ? (JSON.parse(body) as Record<string, unknown>) : null,
        };
        res.setHeader('connection', 'close');
        res.writeHead(200, {'Content-Type': 'application/json'});
        res.end(JSON.stringify(nextResponse));
      });
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    port = (server.address() as {port: number}).port;
  });

  afterAll(async () => {
    server.closeAllConnections?.();
    server.close();
    await once(server, 'close');
  });

  function makeClient(): GoogleGenAI {
    return new GoogleGenAI({
      apiKey: 'test-key',
      httpOptions: {
        baseUrl: `http://127.0.0.1:${port}`,
        apiVersion: 'v1beta',
      },
    });
  }

  it('supports CRUD on client.agents.templates', async () => {
    const ai = makeClient();

    nextResponse = {
      id: 'video-agent@v1',
      base_agent: 'antigravity-preview-09-2026',
      system_instruction: 'Analyze video.',
    };
    const created = await ai.agents.templates.create({
      id: 'video-agent',
      base_agent: 'antigravity-preview-09-2026',
      system_instruction: 'Analyze video.',
      from_agent: 'seed-agent',
    });
    expect(created.id).toBe('video-agent@v1');
    expect(lastRequest.method).toBe('POST');
    expect(lastRequest.url).toBe('/v1beta/agents/templates');
    expect(lastRequest.body).toEqual({
      id: 'video-agent',
      base_agent: 'antigravity-preview-09-2026',
      system_instruction: 'Analyze video.',
      from_agent: 'seed-agent',
    });

    nextResponse = {
      agent_templates: [{id: 'video-agent@v1'}],
      next_page_token: 'tok2',
    };
    const listed = await ai.agents.templates.list({
      page_size: 5,
      page_token: 'tok1',
    });
    expect(listed.agent_templates?.[0]?.id).toBe('video-agent@v1');
    expect(listed.next_page_token).toBe('tok2');
    expect(lastRequest.method).toBe('GET');
    expect(lastRequest.url).toBe(
      '/v1beta/agents/templates?page_size=5&page_token=tok1',
    );

    nextResponse = {id: 'video-agent@v1'};
    const fetched = await ai.agents.templates.get('video-agent@v1');
    expect(fetched.id).toBe('video-agent@v1');
    expect(lastRequest.method).toBe('GET');
    expect(lastRequest.url).toBe('/v1beta/agents/templates/video-agent%40v1');

    nextResponse = {
      id: 'video-agent@v2',
      system_instruction: 'Updated instruction.',
    };
    const updated = await ai.agents.templates.update('video-agent', {
      system_instruction: 'Updated instruction.',
      update_mask: 'system_instruction',
    });
    expect(updated.id).toBe('video-agent@v2');
    expect(lastRequest.method).toBe('PATCH');
    expect(lastRequest.url).toBe(
      '/v1beta/agents/templates/video-agent?update_mask=system_instruction',
    );
    expect(lastRequest.body).toEqual({
      system_instruction: 'Updated instruction.',
    });

    nextResponse = {};
    await ai.agents.templates.delete('video-agent');
    expect(lastRequest.method).toBe('DELETE');
    expect(lastRequest.url).toBe('/v1beta/agents/templates/video-agent');
  });

  it('supports templated agents create, list filter, and update', async () => {
    const ai = makeClient();

    nextResponse = {id: 'my-agent', template: 'video-agent@v1'};
    const created = await ai.agents.create({
      id: 'my-agent',
      template: 'video-agent@v1',
    });
    expect(created.template).toBe('video-agent@v1');
    expect(lastRequest.method).toBe('POST');
    expect(lastRequest.url).toBe('/v1beta/agents');
    expect(lastRequest.body).toEqual({
      id: 'my-agent',
      template: 'video-agent@v1',
    });

    nextResponse = {agents: [{id: 'my-agent', template: 'video-agent@v1'}]};
    const listed = await ai.agents.list({template: 'video-agent@v1'});
    expect(listed.agents?.[0]?.id).toBe('my-agent');
    expect(lastRequest.method).toBe('GET');
    expect(lastRequest.url).toBe('/v1beta/agents?template=video-agent%40v1');

    nextResponse = {id: 'my-agent', template: 'video-agent@v2'};
    const updated = await ai.agents.update('my-agent', {
      template: 'video-agent@v2',
      update_mask: 'template',
    });
    expect(updated.template).toBe('video-agent@v2');
    expect(lastRequest.method).toBe('PATCH');
    expect(lastRequest.url).toBe(
      '/v1beta/agents/my-agent?update_mask=template',
    );
    expect(lastRequest.body).toEqual({template: 'video-agent@v2'});
  });
});
