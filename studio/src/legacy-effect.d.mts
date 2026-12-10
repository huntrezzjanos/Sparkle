import type {NativeSparkExport} from './core';
export function projectLegacyShading(saved: NativeSparkExport): Uint8Array;
export function compileLegacyEffect(saved: NativeSparkExport, projectName: string, now?: Date): Promise<NativeSparkExport>;
