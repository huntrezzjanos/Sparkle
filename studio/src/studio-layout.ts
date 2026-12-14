import {sparkleLogoUrl} from './branding';
import {capturedMenuBar} from './captured-menu-layout';
import {deviceSimulatorMarkup} from './studio-simulator';
import {scenePickerMarkup} from './studio-object-picker';
import {productName, version} from '../package.json';
const emptyTransformRows = ['Position', 'Scale', 'Rotation'].map(group => `
  <div class="empty-axis-row" role="group" aria-label="${group}">
    <span>${group}</span>
    <div class="empty-axis-values">${['X','Y','Z'].map(axis => `
      <label><input type="text" readonly value="-" aria-label="${group} ${axis}"><span aria-hidden="true">${axis}</span></label>
    `).join('')}</div>
  </div>`).join('');

export const studioLayout=`
<nav class="spark-menu" aria-label="Studio menus">${capturedMenuBar}</nav>
<header id="studio-actions-header">
  <div class="brand"><img class="brand-logo" src="${sparkleLogoUrl}" alt=""><div><strong>${productName}</strong><span>SPARK STUDIO · ${version}</span></div></div>
  <div class="header-actions"><button id="new">New</button><button id="open">Open</button><input id="file" type="file" accept=".json,.arproj,.arprojpkg,.zip,.arexport,.arfx" hidden><input id="original-export" type="file" accept=".arexport" hidden><input id="project-folder" type="file" webkitdirectory directory multiple hidden><button id="save">Save...</button><button id="save-as" hidden>Save As...</button><button id="save-workspace" hidden>Save Sparkle Workspace Copy...</button><button id="export-native" hidden>Export Spark</button><button class="sample" data-sample="gaze">Gaze</button><button class="sample" data-sample="tinsel">Tinsel</button><button id="player" class="accent">Open in Player</button></div>
</header>
<dialog id="save-as-dialog" aria-labelledby="save-as-title">
  <form method="dialog">
    <h2 id="save-as-title">Save As</h2>
    <label for="save-file-name">File name</label>
    <div class="save-name"><input id="save-file-name" type="text" maxlength="200" required spellcheck="false" autocomplete="off"><span data-extension></span></div>
    <div class="save-actions"><button type="submit" value="cancel" formnovalidate>Cancel</button><button type="submit" value="save" class="accent">Save</button></div>
  </form>
</dialog>
<dialog id="project-choice" aria-labelledby="project-choice-title"><form method="dialog">
  <h2 id="project-choice-title">Choose a Spark project</h2>
  <label for="project-choice-file">Project file</label><select id="project-choice-file"></select>
  <div><button value="cancel" type="submit">Cancel</button><button value="open" type="submit" class="accent" autofocus>Open project</button></div>
</form></dialog>
<dialog id="project-settings-dialog" aria-labelledby="project-settings-title">
  <form id="project-settings-form"><h2 id="project-settings-title">Project Settings</h2>
  <label for="project-face-limit">Maximum tracked faces</label>
  <select id="project-face-limit" autofocus><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option></select>
  <p id="project-settings-error" role="alert"></p>
  <div class="settings-actions"><button type="button" id="project-settings-cancel">Cancel</button><button type="submit" class="accent">Apply</button></div></form>
</dialog>
<div class="workspace-bar"><div class="project-heading"><span class="live-dot"></span><strong id="title">Preparing studio</strong><span id="format"></span><span id="dirty" hidden>Unsaved</span></div><div class="tools"><button id="undo" title="Undo">Undo</button><button id="redo" title="Redo">Redo</button><span id="core-status">Loading Rust core…</span></div></div>
<main id="studio-workspace">
  <nav class="tool-rail" aria-label="Workspace tools">
    <details class="rail-menu"><summary title="Workspace" aria-label="Workspace"></summary><div class="rail-pop"><button data-toggle-panel="scene-panel">Scene</button><button data-toggle-panel="assets-panel">Assets</button><button data-toggle-panel="device-simulator">Simulator</button><button data-toggle-panel="inspector-panel">Inspector</button><button data-toggle-panel="patch-editor">Patch Editor</button></div></details>
    <button id="rail-video" title="Video" aria-label="Video"></button>
    <button id="rail-play" title="Play or pause" aria-label="Play" disabled></button>
    <button id="rail-step" title="Advance one frame" aria-label="Advance one frame" disabled></button>
    <button id="rail-stop" title="Stop" aria-label="Stop" disabled></button>
    <button id="rail-restart" title="Restart" aria-label="Restart" disabled></button>
    <button id="rail-search" title="Search scene" aria-label="Search scene"></button>
    <div class="rail-settings-group">
      <button id="project-settings" type="button" title="Project Settings" aria-label="Project Settings"></button>
    </div>
    <div id="rail-display-menu" popover="auto" role="menu" aria-label="Toolbar display">
      <button type="button" role="menuitemradio" aria-checked="false" data-mode="labels">Icons and Text</button>
      <button type="button" role="menuitemradio" aria-checked="true" data-mode="icons">Icons only</button>
    </div>
  </nav><aside class="library">
    <section class="scene-panel" id="scene-panel" aria-label="Scene and Layers">
      <div class="section-title library-heading">
        <button type="button" id="scene-tab" aria-pressed="true" aria-controls="tree">Scene</button>
        <button type="button" id="layers-tab" aria-pressed="false" aria-controls="layer-list">Layers</button>
        <span id="object-count" class="library-report"></span>
      </div>
      <div id="layer-list" hidden></div>
      <div id="tree" role="tree" aria-label="Scene objects"></div>
      <button type="button" id="scene-more" hidden></button>
      <small id="scene-results" class="library-report" aria-live="polite"></small>
      <div class="library-bottom" id="scene-bottom">
        <input id="scene-search" type="text" placeholder="Search" aria-label="Find a scene object" autocomplete="off" hidden>
        <input id="layers-search" type="text" placeholder="Search" aria-label="Find a layer" autocomplete="off" hidden>
        <div class="library-actions">
          <button type="button" id="scene-find" class="library-icon find" aria-label="Search scene" title="Search" aria-controls="scene-search" aria-expanded="false"></button>
          <button type="button" id="layers-find" class="library-icon find" aria-label="Search layers" title="Search" aria-controls="layers-search" aria-expanded="false" hidden></button>
          <details class="library-command-menu" id="scene-filters">
            <summary class="library-icon filter" aria-label="Filter scene objects" title="Filter"></summary>
            <div class="library-popup">
              <div id="scene-types" role="group" aria-label="Object type"></div>
              <div class="tree-actions">
                <button type="button" id="scene-expand" aria-label="Expand all scene branches">Expand all</button>
                <button type="button" id="scene-collapse" aria-label="Collapse all scene branches">Collapse all</button>
              </div>
            </div>
          </details>
          <div class="library-action-end">
            <button type="button" id="add" class="library-icon add" aria-label="Add Object" title="Add Object" aria-expanded="false" aria-controls="add-objects"></button>
            ${scenePickerMarkup}
            <button type="button" id="add-layer" class="library-icon add" aria-label="Add Layer" title="Add Layer" hidden></button>
          </div>
        </div>
      </div>
    </section>
    <span id="library-divider" role="separator" aria-label="Resize Assets panel" aria-orientation="horizontal" aria-controls="scene-panel assets-panel" tabindex="0"></span>
    <section class="asset-panel" id="assets-panel" aria-label="Assets">
      <div class="section-title library-heading">Assets <span id="asset-count" class="library-report"></span></div>
      <div id="asset-empty" hidden><button type="button" data-command="import-asset">Import</button><small>PNG textures and ARP patches</small></div>
      <div id="asset-tree" role="list" aria-label="Asset records"></div>
      <small id="list-note" class="library-report" aria-live="polite"></small>
      <div class="library-bottom">
        <input id="search" type="text" placeholder="Search assets..." aria-label="Find an object" autocomplete="off" hidden>
        <div class="library-actions">
          <button type="button" id="assets-find" class="library-icon find" aria-label="Search assets" title="Search" aria-controls="search" aria-expanded="false"></button>
          <details class="library-command-menu" id="assets-filters">
            <summary class="library-icon filter" aria-label="Filter assets" title="Filter"></summary>
            <div class="filters library-popup" role="group" aria-label="Asset filters">
              <button type="button" data-filter="all" aria-pressed="true" class="active">All</button>
              <button type="button" data-filter="material" aria-pressed="false">Materials</button>
              <button type="button" data-filter="patch" aria-pressed="false">Patches</button>
              <button type="button" data-filter="records" aria-pressed="false">Source records</button>
            </div>
          </details>
          <details class="library-command-menu library-action-end" id="add-asset-menu">
            <summary class="library-icon add" aria-label="Add Asset" title="Add Asset"></summary>
            <div class="asset-menu-popup library-popup"><details><summary>Import</summary><button type="button" id="import-asset">From Computer…</button></details><button type="button" id="new-material-asset">Material</button></div>
          </details>
        </div>
      </div>
      <input type="file" id="asset-file" multiple accept=".arp,.png,.jpg,.jpeg,.dae,.fbx,.glb,.gltf,.obj,.arblock,.arblockpkg,.js,.ts" hidden>
    </section>
  </aside>
  <section class="center">
    <section id="simulator-panel" class="simulator-panel">
      <div class="viewport-heading"><span>Viewport</span><span id="preview-mode">SCENE PREVIEW</span>
        <details name="viewport-menu" class="viewport-header-menu"><summary>Filter</summary><div class="viewport-options" role="group" aria-label="Gizmos">
          <button type="button" data-gizmo-filter="Default" aria-pressed="true">Default</button>
          <button type="button" data-gizmo-filter="None" aria-pressed="false">None</button>
        </div></details>
        <details name="viewport-menu" class="viewport-header-menu"><summary>View</summary><div class="viewport-options">
          <button type="button" data-projection="orthographic" aria-pressed="false">Orthographic Projection</button>
          <button type="button" data-projection="perspective" aria-pressed="true">Perspective Projection</button>
          ${['Left','Right','Front','Back','Top','Bottom'].map(name=>'<button type="button" data-viewport-direction="'+name+'">'+name+'</button>').join('')}
        </div></details>
        <div class="viewport-tools"><button id="frame-all">Frame all</button><button id="frame-selected">Focus</button><button id="frame-faces">Face view</button><select id="lighting" aria-label="Preview lighting"><option value="studio">Studio lighting</option><option value="source">Saved lighting</option><option value="recovered" disabled>Recovered lighting</option></select></div></div>
      <details class="view-settings"><summary>Video</summary><div class="motion-controls"><div id="simulation-source"><fieldset id="simulation-cameras"><legend>Cameras</legend></fieldset><fieldset id="simulation-videos"><legend>Real-Time Simulation <button id="simulation-add" type="button" aria-label="Import simulation video or image" title="Import simulation video or image">+</button></legend><input type="file" id="simulation-import" accept="video/*,.webm,.mp4,.mov,image/jpeg,image/png,image/webp,image/avif" hidden><div id="simulation-grid"></div></fieldset></div><button id="face-neutral">Neutral pose</button><button id="face-camera" aria-pressed="false">Camera view</button><input id="face-motion-frame" type="range" min="0" max="0" value="0" aria-label="Simulation frame" disabled><span id="face-motion-status"></span></div>
      </details><div class="scene-stage"><div id="viewport"><div id="preview-message" class="preview-message" hidden><p></p><button type="button" id="preview-folder" hidden>Attach project folder…</button></div><div id="render-status" class="render-status" role="status"></div><div class="viewport-badge" id="viewport-badge"></div></div>${deviceSimulatorMarkup}</div>
    </section>
    <div class="report" id="compat-report" hidden><div class="report-heading"><strong>Compatibility</strong><span id="summary"></span></div><div id="diagnostics"></div></div>
    <section id="patch-editor" class="patch-editor" hidden><div class="section-title">Patch Editor <span id="patch-count"></span></div><div class="patch-graph-tools"><label for="patch-graph-document">Saved graph</label><select id="patch-graph-document" aria-label="Patch graph document"></select><div class="patch-zoom-controls" role="group" aria-label="Patch graph zoom"><button id="patch-zoom-out" type="button" aria-label="Zoom out" title="Zoom out">−</button><output id="patch-zoom-level" aria-live="polite">100%</output><button id="patch-zoom-in" type="button" aria-label="Zoom in" title="Zoom in">+</button><button id="patch-zoom-fit" type="button" title="Fit graph">Fit</button></div><small class="patch-graph-hint">Scroll to zoom · drag empty space to pan</small></div><div id="patch-canvas-wrap"><svg id="patch-canvas" role="group" aria-label="Patch graph canvas"></svg></div><small id="patch-note"></small></section>
  </section>
  <aside class="inspector" id="inspector-panel"><div class="section-title" id="selected-inspector-heading" hidden>Properties <span id="category"></span></div>
    <div id="empty-properties">
      <details open><summary>Properties</summary><label class="visibility-row"><span>Visible</span><input type="checkbox" disabled></label></details>
      <details open><summary>Transformations</summary><fieldset aria-label="Transformation values" disabled>${emptyTransformRows}</fieldset></details>
    </div><div id="selected-properties" hidden><h2 id="node-title">Select an object</h2><div id="model" class="model"></div><label class="field-label" for="node-name">Name</label><div class="name-editor"><input id="node-name"><button id="rename">Apply</button></div><div id="light-layer"></div><label class="visibility-row" id="scene-visibility">Visible <input type="checkbox" id="object-visible"></label><div id="light-controls"></div><div id="face-properties"></div><details open id="scene-transforms"><summary>Transformations</summary><div id="scene-axis-fields" hidden></div><div id="transform"></div></details><div id="material-slots"></div><div id="spark-inspector"></div><div id="material-controls"></div><details><summary>Source properties</summary><div class="property-heading"><label class="field-label" for="properties">Source properties</label><span>JSON</span></div><textarea id="properties" spellcheck="false" aria-label="Source properties"></textarea><button id="apply" class="accent full">Apply properties</button><p class="hint">Edits merge with existing properties. Original source values remain preserved in the saved project.</p></details><details><summary>Source location</summary><code id="location"></code></details></div></aside>
</main>
<footer id="studio-status"><span id="status" role="status">Starting local workspace</span><button type="button" id="attach-project-folder" hidden>Attach project folder…</button><button type="button" id="attach-project-zip" hidden>Attach project ZIP…</button><input id="project-zip" type="file" accept=".zip,application/zip" hidden><button type="button" id="dismiss-studio-status" aria-label="Dismiss status">×</button></footer>`;

export const transformToolbar = `<div class="transform-tools" role="toolbar" aria-label="Transform selected object">
  <div class="transform-modes" role="group" aria-label="Transform mode">
    <button type="button" data-transform-mode="translate" aria-label="Move" aria-keyshortcuts="R" title="Adjust the position of the selected object or objects" aria-pressed="true"></button>
    <button type="button" data-transform-mode="rotate" aria-label="Rotate" aria-keyshortcuts="T" title="Rotate the selected object or objects" aria-pressed="false"></button>
    <button type="button" data-transform-mode="scale" aria-label="Scale" aria-keyshortcuts="Y" title="Edit the scale of the selected object or objects" aria-pressed="false"></button>
  </div>
  <button type="button" id="transform-space" aria-pressed="true" title="Use the object's local coordinate system" disabled>Local</button>
  <button type="button" id="transform-pivot" aria-pressed="true" title="Use each object's pivot position as a reference point when manipulating them as a selection">Pivot</button>
</div>`;
