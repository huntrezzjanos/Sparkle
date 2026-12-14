/** The original compiler's version list only describes one of the backends.
 * Explain the action that failed after all compatible writers have been tried. */
export function exportProblem(error:unknown,versions:readonly number[]){
 const raw=error instanceof Error?error.message:String(error);
 const version=versions.length===1?'v'+versions[0]+' ':'';
 const reason=raw.match(/^The source compiler supports .*This project is \d+\.$/s)?'This project version needs its original export for playback edits.'
  :/script_bridging_variables_model|executable script/.test(raw)?'Sparkle cannot compile this script connection yet.'
  :/connected patch graph|populated (patch_graphs_model|components_model) section/.test(raw)?'Sparkle cannot compile this patch graph yet.'
  :/sequenceTexture/.test(raw)?'Sparkle cannot compile this texture sequence yet.'
  :/dependent_texture_model/.test(raw)?'Sparkle cannot compile this model’s embedded texture yet.'
  :/data_texture_metadata_model/.test(raw)?'Sparkle cannot compile this texture layout yet.'
  :null;
 if(!reason)return;
 return {message:'No .arexport created for this '+version+'project. '+reason,detail:raw};
}
