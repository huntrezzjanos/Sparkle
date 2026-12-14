// Tokens come from saved instruction graph sockets. English captions are
// documented in the Spark AR Community's May 2020 Custom Instructions list:
// https://github.com/Spark-AR-Community/Spark-AR-Scripting-Reference/blob/master/custom-instructions.md
const labels = new Map([
  ['flip_camera', 'Flip camera'],
  ['switch_camera_view_to_place', 'Switch camera view to place'],
  ['tap_to_place', 'Tap to place'],
  ['tap_to_play', 'Tap to play'],
  ['tap_to_start', 'Tap to start'],
  ['tap_try_on', 'Tap to try on'],
  ['tap_to_change', 'Tap to change'],
  ['try_with_friends', 'Try it with friends'],
  ['tap_to_add_text', 'Tap to add text'],
]);

export function instructionLabel(token:unknown):string|undefined {
  return typeof token === 'string' ? labels.get(token) : undefined;
}
