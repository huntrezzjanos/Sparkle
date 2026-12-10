import type {CompatibilityCore,Project} from './core';

export function hasEditableMakeupSink(project:Project,materialIds:readonly string[]):boolean;
export function authoredStockMakeup(project:Project,materialIds:readonly string[],core:CompatibilityCore):
  Promise<{inputs:Map<string,unknown>;textures:Map<string,string>}|undefined>;
