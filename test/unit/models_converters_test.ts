/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as modelsConverters from '../../src/converters/_models_converters.js';
import * as types from '../../src/types.js';

describe('direct property access in generated models converters', () => {
  it('handles null, undefined, and primitive inputs without throwing', () => {
    for (const bad of [null, undefined, 'str', 42, true]) {
      expect(
        modelsConverters.partToMldev(bad as unknown as types.Part),
      ).toEqual({});
      expect(
        modelsConverters.contentToMldev(bad as unknown as types.Content),
      ).toEqual({});
    }
    expect(
      modelsConverters.modelFromMldev(null as unknown as types.Model),
    ).toEqual({});
  });

  it('converts null-prototype objects, drops unknown fields, and maps nested parts', () => {
    const nullProtoPart = Object.assign(Object.create(null), {
      text: 'hello',
      thought: undefined,
      unknownField: 'drop-me',
      functionCall: {
        id: 'call-1',
        name: 'lookup',
        args: {q: 'test', n: '9007199254740993'},
      },
    }) as types.Part;

    expect(modelsConverters.partToMldev(nullProtoPart)).toEqual({
      text: 'hello',
      functionCall: {
        id: 'call-1',
        name: 'lookup',
        args: {q: 'test', n: '9007199254740993'},
      },
    });
  });

  it('maps _self and renamed fields in modelFromMldev', () => {
    const wireModel = {
      name: 'models/gemini-2.5-flash',
      displayName: 'Gemini 2.5 Flash',
      supportedGenerationMethods: ['generateContent', 'countTokens'],
      extraField: 123,
    } as unknown as types.Model;

    expect(modelsConverters.modelFromMldev(wireModel)).toEqual({
      name: 'models/gemini-2.5-flash',
      displayName: 'Gemini 2.5 Flash',
      tunedModelInfo: {},
      supportedActions: ['generateContent', 'countTokens'],
    });
  });

  it('shallow-copies identity lists via map in embedContentResponseFromMldev', () => {
    class CustomSliceArray<T> extends Array<T> {
      sliceCalled = false;
      override slice(start?: number, end?: number): T[] {
        this.sliceCalled = true;
        return super.slice(start, end);
      }
    }
    const embeddings = new CustomSliceArray<{values: number[]}>();
    embeddings.push({values: [0.1, 0.2]});
    const resp = modelsConverters.embedContentResponseFromMldev({embeddings});
    const outEmbeddings = resp['embeddings'] as unknown[];

    expect(embeddings.sliceCalled).toBeFalse();
    expect(outEmbeddings.length).toBe(1);
    expect(outEmbeddings[0]).toEqual({values: [0.1, 0.2]});
    expect(outEmbeddings).not.toBe(embeddings);
  });

  it('swallows TypeError from property getters while rethrowing other errors', () => {
    const withTypeErrorGetter: types.Part = {text: 'kept'};
    Object.defineProperty(withTypeErrorGetter, 'thought', {
      enumerable: true,
      get() {
        throw new TypeError('getter failed');
      },
    });
    expect(modelsConverters.partToMldev(withTypeErrorGetter)).toEqual({
      text: 'kept',
    });

    const withRangeErrorGetter: types.Part = {};
    Object.defineProperty(withRangeErrorGetter, 'text', {
      enumerable: true,
      get() {
        throw new RangeError('non-type error');
      },
    });
    expect(() =>
      modelsConverters.partToMldev(withRangeErrorGetter),
    ).toThrowError(RangeError, 'non-type error');
  });
});
