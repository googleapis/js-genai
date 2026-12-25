/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import * as fs from 'fs';
import * as path from 'path';
import * as ts from 'typescript';
import type {
  Fetch,
  LiveCallbacks,
  LiveMusicCallbacks,
} from '../../../src/types.js';

function getSdkDiagnosticsWithoutDom(rootFiles: string[]): string[] {
  const repoRoot = process.cwd();
  const distDir = path.resolve(repoRoot, 'dist') + path.sep;
  const program = ts.createProgram(rootFiles, {
    target: ts.ScriptTarget.ES2022,
    lib: ['lib.es2022.d.ts'],
    types: ['node'],
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    strict: true,
    skipLibCheck: false,
    noEmit: true,
  });

  return ts
    .getPreEmitDiagnostics(program)
    .filter(
      (diagnostic) =>
        diagnostic.file !== undefined &&
        path.resolve(diagnostic.file.fileName).startsWith(distDir),
    )
    .map((diagnostic) => {
      const file = diagnostic.file!;
      const {line, character} = file.getLineAndCharacterOfPosition(
        diagnostic.start ?? 0,
      );
      const message = ts.flattenDiagnosticMessageText(
        diagnostic.messageText,
        '\n',
      );
      return `${path.relative(repoRoot, file.fileName)}(${line + 1},${character + 1}): TS${diagnostic.code}: ${message}`;
    });
}

describe('Node TypeScript declarations without DOM lib', () => {
  it('typechecks emitted source declarations without DOM lib', () => {
    const repoRoot = process.cwd();
    const sourceDtsFiles = [
      path.resolve(repoRoot, 'dist/src/types.d.ts'),
      path.resolve(repoRoot, 'dist/src/gaos/lib/http.d.ts'),
      path.resolve(repoRoot, 'dist/src/gaos/lib/sdks.d.ts'),
      path.resolve(repoRoot, 'dist/src/_interactions_websocket.d.ts'),
    ];

    for (const file of sourceDtsFiles) {
      expect(fs.existsSync(file)).toBeTrue();
    }

    const diagnostics = getSdkDiagnosticsWithoutDom(sourceDtsFiles);
    expect(diagnostics).toEqual([]);
  }, 30_000);

  it('typechecks rolled-up Node declaration bundles without DOM lib when built', () => {
    const repoRoot = process.cwd();
    const candidateBundles = [
      path.resolve(repoRoot, 'dist/node/node.d.ts'),
      path.resolve(repoRoot, 'dist/genai.d.ts'),
      path.resolve(repoRoot, 'dist/tokenizer/node.d.ts'),
      path.resolve(repoRoot, 'dist/vertex_internal/index.d.ts'),
    ].filter((file) => fs.existsSync(file));

    if (candidateBundles.length === 0) {
      pending('Rolled-up declaration bundles have not been built yet.');
      return;
    }

    for (const bundle of candidateBundles) {
      const diagnostics = getSdkDiagnosticsWithoutDom([bundle]);
      expect(diagnostics).toEqual([]);
    }
  }, 30_000);

  it('remains assignable with DOM Fetch, ErrorEvent, and CloseEvent types', () => {
    const domFetch: (
      input: RequestInfo | URL,
      init?: RequestInit,
    ) => Promise<Response> = async (input, init) => fetch(input, init);
    const sdkFetch: Fetch = domFetch;
    const domFetchRoundTrip: (
      input: RequestInfo | URL,
      init?: RequestInit,
    ) => Promise<Response> = sdkFetch;

    const liveCallbacks: LiveCallbacks = {
      onmessage: () => {},
      onerror: (_e: ErrorEvent) => {},
      onclose: (_e: CloseEvent) => {},
    };

    const liveMusicCallbacks: LiveMusicCallbacks = {
      onmessage: () => {},
      onerror: (_e: ErrorEvent) => {},
      onclose: (_e: CloseEvent) => {},
    };

    expect(typeof domFetchRoundTrip).toBe('function');
    expect(typeof liveCallbacks.onerror).toBe('function');
    expect(typeof liveCallbacks.onclose).toBe('function');
    expect(typeof liveMusicCallbacks.onerror).toBe('function');
    expect(typeof liveMusicCallbacks.onclose).toBe('function');
  });
});
