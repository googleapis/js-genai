/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @fileoverview Unit tests for `historyConfig` serialization in Live API and
 * auth token setup converters.
 */

import * as liveConverters from '../../src/converters/_live_converters.js';
import * as tokensConverters from '../../src/converters/_tokens_converters.js';
import * as types from '../../src/types.js';

describe('liveConnectConfig historyConfig converters', () => {
  it('maps historyConfig into setup in liveConnectConfigToMldev', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      responseModalities: [types.Modality.AUDIO],
      historyConfig: {initialHistoryInClientContent: true},
    };

    liveConverters.liveConnectConfigToMldev(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        generationConfig: {responseModalities: [types.Modality.AUDIO]},
        historyConfig: {initialHistoryInClientContent: true},
      },
    });
  });

  it('omits historyConfig in liveConnectConfigToMldev when unset', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      responseModalities: [types.Modality.AUDIO],
    };

    liveConverters.liveConnectConfigToMldev(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        generationConfig: {responseModalities: [types.Modality.AUDIO]},
      },
    });
  });

  it('maps historyConfig into setup in liveConnectConfigToVertex', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      responseModalities: [types.Modality.AUDIO],
      historyConfig: {initialHistoryInClientContent: true},
    };

    liveConverters.liveConnectConfigToVertex(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        generationConfig: {responseModalities: [types.Modality.AUDIO]},
        historyConfig: {initialHistoryInClientContent: true},
      },
    });
  });

  it('omits historyConfig in liveConnectConfigToVertex when unset', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      responseModalities: [types.Modality.AUDIO],
    };

    liveConverters.liveConnectConfigToVertex(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        generationConfig: {responseModalities: [types.Modality.AUDIO]},
      },
    });
  });

  it('maps historyConfig into setup in tokens liveConnectConfigToMldev', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      historyConfig: {initialHistoryInClientContent: true},
    };

    tokensConverters.liveConnectConfigToMldev(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        historyConfig: {initialHistoryInClientContent: true},
      },
    });
  });

  it('omits historyConfig in tokens liveConnectConfigToMldev when unset', () => {
    const parentObject: Record<string, unknown> = {};
    const config: types.LiveConnectConfig = {
      responseModalities: [types.Modality.AUDIO],
    };

    tokensConverters.liveConnectConfigToMldev(config, parentObject);

    expect(parentObject).toEqual({
      setup: {
        generationConfig: {responseModalities: [types.Modality.AUDIO]},
      },
    });
  });
});
