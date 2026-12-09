/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {GoogleGenAI} from '../../src/client.js';
import * as types from '../../src/types.js';

describe('Candidate.finishMessage on Gemini Developer API', () => {
  let client: GoogleGenAI;
  let originalGeminiBaseUrl: string | undefined;
  let originalVertexBaseUrl: string | undefined;

  const FINISH_MESSAGE = 'Malformed function call: call:default_api:x{';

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

  it('preserves finishMessage in models.generateContent responses', async () => {
    spyOn(global, 'fetch').and.resolveTo(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {role: 'model', parts: []},
              finishReason: types.FinishReason.MALFORMED_FUNCTION_CALL,
              finishMessage: FINISH_MESSAGE,
              index: 0,
            },
          ],
        }),
        {status: 200, headers: {'content-type': 'application/json'}},
      ),
    );

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'hi',
    });

    expect(response.candidates?.[0]?.finishReason).toEqual(
      types.FinishReason.MALFORMED_FUNCTION_CALL,
    );
    expect(response.candidates?.[0]?.finishMessage).toEqual(FINISH_MESSAGE);
  });

  it('leaves finishMessage undefined when omitted from generateContent responses', async () => {
    spyOn(global, 'fetch').and.resolveTo(
      new Response(
        JSON.stringify({
          candidates: [
            {
              content: {role: 'model', parts: [{text: 'hello'}]},
              finishReason: types.FinishReason.STOP,
              index: 0,
            },
          ],
        }),
        {status: 200, headers: {'content-type': 'application/json'}},
      ),
    );

    const response = await client.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'hi',
    });

    expect(response.candidates?.[0]?.finishMessage).toBeUndefined();
  });

  it('preserves finishMessage in models.generateContentStream responses', async () => {
    const ssePayload =
      'data: ' +
      JSON.stringify({
        candidates: [
          {
            content: {role: 'model', parts: []},
            finishReason: types.FinishReason.MALFORMED_FUNCTION_CALL,
            finishMessage: FINISH_MESSAGE,
            index: 0,
          },
        ],
      }) +
      '\n\n';
    const encoded = new TextEncoder().encode(ssePayload);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoded);
        controller.close();
      },
    });
    spyOn(global, 'fetch').and.resolveTo(
      new Response(stream, {
        status: 200,
        headers: {'content-type': 'text/event-stream'},
      }),
    );

    const chunks: types.GenerateContentResponse[] = [];
    const responseStream = await client.models.generateContentStream({
      model: 'gemini-2.5-flash',
      contents: 'hi',
    });
    for await (const chunk of responseStream) {
      chunks.push(chunk);
    }

    expect(chunks.length).toBe(1);
    expect(chunks[0].candidates?.[0]?.finishMessage).toEqual(FINISH_MESSAGE);
  });
});
