/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {BrowserWebSocketFactory} from '../../../src/web/_browser_websocket.js';

describe('BrowserWebSocket', () => {
  it('sets binaryType to arraybuffer on connect', () => {
    const globalWithWs = globalThis as unknown as {WebSocket?: unknown};
    const originalWebSocket = globalWithWs.WebSocket;
    const createdSockets: MockWebSocket[] = [];

    class MockWebSocket {
      binaryType = 'blob';
      onopen: (() => void) | null = null;
      onerror: ((e: unknown) => void) | null = null;
      onclose: ((e: unknown) => void) | null = null;
      onmessage: ((e: unknown) => void) | null = null;

      constructor(readonly url: string) {
        createdSockets.push(this);
      }

      send(_message: string): void {}
      close(): void {}
    }

    globalWithWs.WebSocket = MockWebSocket;
    try {
      const factory = new BrowserWebSocketFactory();
      const callbacks = {
        onopen: jasmine.createSpy('onopen'),
        onerror: jasmine.createSpy('onerror'),
        onclose: jasmine.createSpy('onclose'),
        onmessage: jasmine.createSpy('onmessage'),
      };
      const socket = factory.create('wss://example.com/ws', {}, callbacks);
      socket.connect();

      expect(createdSockets.length).toBe(1);
      const createdSocket = createdSockets[0];
      expect(createdSocket.url).toBe('wss://example.com/ws');
      expect(createdSocket.binaryType).toBe('arraybuffer');
      expect(createdSocket.onopen).toBe(callbacks.onopen);
      expect(createdSocket.onerror).toBe(callbacks.onerror);
      expect(createdSocket.onclose).toBe(callbacks.onclose);
      expect(createdSocket.onmessage).toBe(callbacks.onmessage);
    } finally {
      globalWithWs.WebSocket = originalWebSocket;
    }
  });
});
