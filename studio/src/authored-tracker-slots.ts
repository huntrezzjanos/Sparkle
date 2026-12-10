import type {Project,PreviewNode} from './core';

/** The authored faceId selects a detection slot. Independently saved and
 * compiled v73/v84/v88/v148 projects retain its identity across nested and
 * sibling trackers. A missing slot in a multi-tracker document is ambiguous
 * except in the previously verified v171 serialization. */
export function authoredTrackerSlots(project:Pick<Project,'nodes'|'versions'>,trackers:readonly PreviewNode[]):Map<string,number>|undefined {
  if (!trackers.length) return;
  const records = new Map(project.nodes.filter(node => node.model === 'facetracker').map(node => [node.id,node]));
  const slots = new Map<string,number>();
  const allowMissing = trackers.length === 1 || (project.versions.length === 1 && project.versions[0] === 171);
  for (const tracker of trackers) {
    const record = records.get(tracker.id);
    if (!record) return;
    const properties = JSON.parse(record.properties_json);
    const slot = properties.faceId === undefined && allowMissing ? 0 : properties.faceId;
    if (!Number.isInteger(slot) || slot < 0 || slot >= 5) return;
    slots.set(tracker.id,slot);
  }
  return slots;
}
