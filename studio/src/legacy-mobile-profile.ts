import type {Project} from './core';
// Unchanged v150 documents paired with original compiled exports. These two
// profiles have one tracker, high-resolution halo-off faces and no face targets.
// fixtures/mobile/legacy/provenance.json records the exact faces and mesh bindings.
const documents=new Set([
 '0f96f7bf46d5275e58eccc79d71cc55a7bb9d289f4cab39e1a314ffdc536b2e7',
 '4afd96d2e2df36bb4b893a5f973179428172402620172d0140b92649ba5f2662',
]);
export function supportsLegacyMobilePreview(project:Project){return project.versions.length===1&&project.versions[0]===150&&documents.has(project.source_documents['main.json']?.original_sha256??'');}

// These version 135 projects also have separated version 174 saves with the
// same authored mesh transforms and byte-identical GLB resources.
const authoring135Documents=new Set([
 // Driva authoring revision: single face tracker, 180 matching archived scene transforms.
 '2993cfcd33e442cdc2d662a47321879f78407f2d15e4140c3492b5ebbd3882fb',
 '8c6292ab8c7cf631a1e320f2241aefa8e9bb90ffbcaff70abf6200663d46bf3d',
 'f1a9d14140b44a4af62d22bfb44fc30e7084aa1a2fede65700abb251660dadd6',
]);
export function supportsAuthoring135Preview(project:Project){
 return project.versions.length===1&&project.versions[0]===135&&authoring135Documents.has(project.source_documents['main.json']?.original_sha256??'');
}
