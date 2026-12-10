import type {NativeSparkExport} from '../core';
export function openCompiler(wasm: Uint8Array): Promise<(
  bytes: Uint8Array, filename: string, name: string
) => Promise<NativeSparkExport>>;
