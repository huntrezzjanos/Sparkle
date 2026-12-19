import type {Project} from './core';
import {compiledAntialias} from './compiled-antialias';
import {ImageAntialias} from './image-antialias';

/** Standalone Viewer owns this pass for exactly one loaded device profile. */
export function viewerAntialias(project:Project){
  const settings=compiledAntialias(project);
  return settings?new ImageAntialias(settings):undefined;
}
