/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {ApiClient} from '../../src/_api_client.js';
import {WebSocketCallbacks} from '../../src/_websocket.js';
import {CrossDownloader} from '../../src/cross/_cross_downloader.js';
import {CrossUploader} from '../../src/cross/_cross_uploader.js';
import {Live} from '../../src/live.js';
import {LiveMusic, LiveMusicSession} from '../../src/music.js';
import * as types from '../../src/types.js';
import {FakeAuth} from '../_fake_auth.js';
import {FakeWebSocket, FakeWebSocketFactory} from '../_fake_websocket.js';

const EXPECTED_UNSUPPORTED_ERROR =
  'Live music generation is no longer supported. See https://aistudio.google.com/docs/deprecations#lyria-preview-models for more details.';

describe('LiveMusic', () => {
  let apiClient: ApiClient;
  let websocketFactory: FakeWebSocketFactory;
  let music: LiveMusic;
  let fakeWebSocket: FakeWebSocket;
  let webSocketSendSpy: jasmine.Spy;

  beforeEach(() => {
    apiClient = new ApiClient({
      auth: new FakeAuth(),
      apiKey: 'test-api-key',
      uploader: new CrossUploader(),
      downloader: new CrossDownloader(),
    });
    websocketFactory = new FakeWebSocketFactory();
    music = new LiveMusic();

    // Setup spy on websocket creation and send method
    spyOn(websocketFactory, 'create').and.callFake(
      (
        url: string,
        headers: Record<string, string>,
        callbacks: WebSocketCallbacks,
      ) => {
        fakeWebSocket = new FakeWebSocket(url, headers, callbacks);
        spyOn(fakeWebSocket, 'connect').and.callThrough();
        webSocketSendSpy = spyOn(fakeWebSocket, 'send').and.callThrough();
        spyOn(fakeWebSocket, 'close').and.callThrough();
        return fakeWebSocket;
      },
    );
  });

  describe('connect', () => {
    it('rejects in Gemini Developer API mode without opening a websocket', async () => {
      await expectAsync(
        music.connect({
          model: 'models/lyria-realtime-exp',
          callbacks: {
            onmessage: () => {},
          },
        }),
      ).toBeRejectedWithError(EXPECTED_UNSUPPORTED_ERROR);
      expect(websocketFactory.create).not.toHaveBeenCalled();
    });

    it('rejects in Vertex AI mode without opening a websocket', async () => {
      apiClient = new ApiClient({
        auth: new FakeAuth(),
        apiKey: 'test-api-key',
        uploader: new CrossUploader(),
        downloader: new CrossDownloader(),
        vertexai: true,
        project: 'test-project',
        location: 'test-location',
      });
      const live = new Live(apiClient, new FakeAuth(), websocketFactory);

      await expectAsync(
        live.music.connect({
          model: 'models/lyria-realtime-exp',
          callbacks: {
            onmessage: () => {},
          },
        }),
      ).toBeRejectedWithError(EXPECTED_UNSUPPORTED_ERROR);
      expect(websocketFactory.create).not.toHaveBeenCalled();
    });

    it('rejects when called via Live.music', async () => {
      const live = new Live(apiClient, new FakeAuth(), websocketFactory);

      await expectAsync(
        live.music.connect({
          model: 'models/lyria-realtime-exp',
          callbacks: {
            onmessage: () => {},
          },
        }),
      ).toBeRejectedWithError(EXPECTED_UNSUPPORTED_ERROR);
      expect(websocketFactory.create).not.toHaveBeenCalled();
    });
  });

  describe('LiveMusicServerMessage', () => {
    it('audioChunk accessor should return the first audio chunk when serverContent and audioChunks are present', () => {
      const message = new types.LiveMusicServerMessage();
      const firstChunk = {data: 'first_audio_sample'};
      const secondChunk = {data: 'second_audio_sample'};
      message.serverContent = {
        audioChunks: [firstChunk, secondChunk],
      };
      // Assuming LiveMusicServerMessage has a getter like:
      // get audioChunk() { return this.serverContent?.audioChunks?.[0]; }
      expect(message.audioChunk).toEqual(firstChunk);
    });

    it('audioChunk accessor should return undefined if audioChunks is empty', () => {
      const message = new types.LiveMusicServerMessage();
      message.serverContent = {
        audioChunks: [],
      };
      expect(message.audioChunk).toBeUndefined();
    });

    it('audioChunk accessor should return undefined if audioChunks is missing from serverContent', () => {
      const message = new types.LiveMusicServerMessage();
      message.serverContent = {
        // audioChunks property is deliberately omitted
      };
      expect(message.audioChunk).toBeUndefined();
    });

    it('audioChunk accessor should return undefined if serverContent is missing', () => {
      const message = new types.LiveMusicServerMessage();
      // serverContent property is deliberately omitted
      expect(message.audioChunk).toBeUndefined();
    });

    it('audioChunk accessor should return undefined if LiveMusicServerMessage is empty', () => {
      const message = new types.LiveMusicServerMessage();
      expect(message.audioChunk).toBeUndefined();
    });
  });

  describe('LiveMusicSession', () => {
    let session: LiveMusicSession;

    beforeEach(() => {
      const callbacks: WebSocketCallbacks = {
        onopen: () => {},
        onmessage: () => {},
        onerror: () => {},
        onclose: () => {},
      };
      websocketFactory.create('wss://example.com', {}, callbacks);
      session = new LiveMusicSession(fakeWebSocket, apiClient);
    });

    it('setWeightedPrompts sends weightedPrompts', async () => {
      const weightedPrompts: types.WeightedPrompt[] = [
        {
          text: 'minimal',
          weight: 0.4,
        },
        {text: 'ambient', weight: 0.6},
      ];
      await session.setWeightedPrompts({weightedPrompts});

      expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
      expect(sentMessage).toEqual({
        clientContent: {weightedPrompts},
      });
    });

    describe('setMusicGenerationConfig', () => {
      it('sets musicGenerationConfig', async () => {
        const config: types.LiveMusicGenerationConfig = {
          temperature: 0.5,
          topK: 100,
          guidance: 3.0,
          bpm: 140,
          density: 0.5,
          brightness: 0.5,
          scale: types.Scale.C_MAJOR_A_MINOR,
          muteBass: true,
          muteDrums: true,
          onlyBassAndDrums: true,
          musicGenerationMode: types.MusicGenerationMode.QUALITY,
        };
        await session.setMusicGenerationConfig({musicGenerationConfig: config});

        expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
        const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
        expect(sentMessage).toEqual({
          musicGenerationConfig: config,
        });
      });

      it('sends empty config if musicGenerationConfig property is an empty object', async () => {
        await session.setMusicGenerationConfig({musicGenerationConfig: {}});

        expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
        const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
        expect(sentMessage).toEqual({
          musicGenerationConfig: {},
        });
      });
    });

    it('play sends correct playbackControl message', async () => {
      await session.play();
      expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
      expect(sentMessage).toEqual({
        playbackControl: types.LiveMusicPlaybackControl.PLAY,
      });
    });

    it('pause sends correct playbackControl message', async () => {
      await session.pause();
      expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
      expect(sentMessage).toEqual({
        playbackControl: types.LiveMusicPlaybackControl.PAUSE,
      });
    });

    it('stop sends correct playbackControl message', async () => {
      await session.stop();
      expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
      expect(sentMessage).toEqual({
        playbackControl: types.LiveMusicPlaybackControl.STOP,
      });
    });

    it('resetContext sends correct playbackControl message', async () => {
      await session.resetContext();
      expect(webSocketSendSpy).toHaveBeenCalledTimes(1);
      const sentMessage = JSON.parse(webSocketSendSpy.calls.all()[0].args[0]);
      expect(sentMessage).toEqual({
        playbackControl: types.LiveMusicPlaybackControl.RESET_CONTEXT,
      });
    });

    it('close calls websocket close', () => {
      session.close();
      expect(fakeWebSocket.close).toHaveBeenCalledTimes(1);
    });
  });
});
