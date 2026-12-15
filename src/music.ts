/**
 * @license
 * Copyright 2025 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Live music client.
 *
 * @deprecated Live music generation is no longer supported.
 */

import {ApiClient} from './_api_client.js';
import {WebSocket} from './_websocket.js';
import * as converters from './converters/_live_converters.js';
import * as types from './types.js';

const LIVE_MUSIC_UNSUPPORTED_ERROR =
  'Live music generation is no longer supported. See https://aistudio.google.com/docs/deprecations#lyria-preview-models for more details.';

/**
 * LiveMusic class encapsulates the configuration for live music generation via
 * Lyria Live models.
 *
 * @deprecated Live music generation is no longer supported.
 */
export class LiveMusic {
  /**
   * Establishes a connection to the specified model and returns a
   * LiveMusicSession object representing that connection.
   *
   * @deprecated Live music generation is no longer supported.
   *
   * @param _params - The parameters for establishing a connection to the model.
   * @return A live session.
   */
  async connect(
    _params: types.LiveMusicConnectParameters,
  ): Promise<LiveMusicSession> {
    throw new Error(LIVE_MUSIC_UNSUPPORTED_ERROR);
  }
}

/**
 * Represents a connection to the API.
 *
 * @deprecated Live music generation is no longer supported.
 */
export class LiveMusicSession {
  constructor(
    readonly conn: WebSocket,
    private readonly apiClient: ApiClient,
  ) {}

  /**
    Sets inputs to steer music generation. Updates the session's current
    weighted prompts.

    @param params - Contains one property, `weightedPrompts`.

      - `weightedPrompts` to send to the model; weights are normalized to
        sum to 1.0.

    @experimental
   */
  async setWeightedPrompts(
    params: types.LiveMusicSetWeightedPromptsParameters,
  ) {
    if (
      !params.weightedPrompts ||
      Object.keys(params.weightedPrompts).length === 0
    ) {
      throw new Error(
        'Weighted prompts must be set and contain at least one entry.',
      );
    }
    const clientContent =
      converters.liveMusicSetWeightedPromptsParametersToMldev(params);
    this.conn.send(JSON.stringify({clientContent}));
  }

  /**
    Sets a configuration to the model. Updates the session's current
    music generation config.

    @param params - Contains one property, `musicGenerationConfig`.

      - `musicGenerationConfig` to set in the model. Passing an empty or
    undefined config to the model will reset the config to defaults.

    @experimental
   */
  async setMusicGenerationConfig(params: types.LiveMusicSetConfigParameters) {
    if (!params.musicGenerationConfig) {
      params.musicGenerationConfig = {};
    }
    const setConfigParameters =
      converters.liveMusicSetConfigParametersToMldev(params);
    this.conn.send(JSON.stringify(setConfigParameters));
  }

  private sendPlaybackControl(playbackControl: types.LiveMusicPlaybackControl) {
    const clientMessage = {playbackControl};
    this.conn.send(JSON.stringify(clientMessage));
  }

  /**
   * Start the music stream.
   *
   * @experimental
   */
  play() {
    this.sendPlaybackControl(types.LiveMusicPlaybackControl.PLAY);
  }

  /**
   * Temporarily halt the music stream. Use `play` to resume from the current
   * position.
   *
   * @experimental
   */
  pause() {
    this.sendPlaybackControl(types.LiveMusicPlaybackControl.PAUSE);
  }

  /**
   * Stop the music stream and reset the state. Retains the current prompts
   * and config.
   *
   * @experimental
   */
  stop() {
    this.sendPlaybackControl(types.LiveMusicPlaybackControl.STOP);
  }

  /**
   * Resets the context of the music generation without stopping it.
   * Retains the current prompts and config.
   *
   * @experimental
   */
  resetContext() {
    this.sendPlaybackControl(types.LiveMusicPlaybackControl.RESET_CONTEXT);
  }

  /**
     Terminates the WebSocket connection.

     @experimental
   */
  close() {
    this.conn.close();
  }
}
