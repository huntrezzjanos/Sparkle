import compilerUrl from './v181-compiler/compiler.wasm?url';
import materialCompilerUrl from './v181-compiler/material-compiler.wasm?url';
import {openCompiler} from './v181-compiler/index.mjs';
import type {NativeSparkExport} from './core';

const compilers = new Map<string, ReturnType<typeof openCompiler>>();

export function getCompiler(url: string) {
  let pending = compilers.get(url);
  if (!pending) {
    pending = (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error('The project compiler could not be loaded.');
      return openCompiler(new Uint8Array(await response.arrayBuffer()));
    })().catch((error: unknown) => {
      compilers.delete(url);
      throw error;
    });
    compilers.set(url, pending);
  }
  return pending;
}

export async function compileSavedProject(saved: NativeSparkExport, name: string): Promise<NativeSparkExport> {
  if (saved.extension !== 'arproj' && saved.extension !== 'arprojpkg') {
    throw new Error('The project compiler needs an editable Spark project.');
  }
  const filename = name + '.' + saved.extension;
  const compile = await getCompiler(compilerUrl);
  try {
    return await compile(saved.bytes, filename, name);
  } catch (error) {
    // This saved material flag needs the Rust clearcoat writer for all device profiles.
    if (!(error instanceof Error) || !/^Source compilation of clearcoatEnabled on /.test(error.message)) throw error;
    const compileMaterials = await getCompiler(materialCompilerUrl);
    return compileMaterials(saved.bytes, filename, name);
  }
}
