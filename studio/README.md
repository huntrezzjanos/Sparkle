# Develop Sparkle Studio

This is the editable TypeScript and Vite application behind [Sparkle](https://huntrezz.com/sparkle/). The root Python launcher runs the published browser distribution.

## Working with materials

Add a plane, face mesh or rectangle in a blank project. Leaving its material slot empty displays the editor checkerboard. Sparkle packages that preview as an unlit PNG for playback and keeps the editable slot empty. Assign a material to replace the checkerboard. A face mesh used to extract a texture stays separate from this preview.

The preview is a Sparkle compatibility feature. Original Studio export behavior for an empty slot is still unverified. Run `node --test tests/surface-export.test.mjs` after setup to check the editable source and the Basic, ETC and PVR device profiles.

## Text and screen canvases

Add 2D Text or 3D Text, edit the wording, then choose File → Export Effect. In supported projects, Sparkle packages static 2D lettering as a transparent PNG and 3D lettering as indexed glTF geometry. Separate front, side and back materials stay bound to their triangles. File → Recover Project restores the editable source and font. Split v181 projects can also export full-screen canvases with simple rectangles.

Use a stock font and a screen canvas for 2D labels. A 2D Stack can hold rectangles, labels and other stacks. Its background, padding, gaps, direction and alignment are resolved at export in the design canvas coordinates. Recover the project to edit the layout again.

This is a playback conversion. The original Meta text compiler has yet to be verified. Dynamic or viewer-editable text, unsupported fonts, rotated or scaled stacks and more complex layouts may prevent export. Run `node --test tests/text-export.test.mjs` for the three device profiles, recovery and re-editing checks. Use the browser for 2D text export because it needs a font renderer and canvas.

## Tracked transforms and blocks

The editable simulator follows the Mouth Open signal through scalar math, Pack and vector math to 3D Scale in Face Decoration, Head Decoration and Neck Decoration. The mouth signal uses an estimated lip gap relative to mouth width. Imported meshes inherit the scene layer of their block instance. Run `node --test tests/tracked-scale.test.mjs` after setup to check all three templates. Compiling these templates still requires additional graph and block support.

## Previewing back-camera effects

Open a template with camera-specific objects, play a recording and choose **Simulator options → Back Camera**. The same video now shows the scene's back-camera layers. Switch back to check the front-camera layers. With a live camera, Studio follows the actual device facing when reported.

In World Object and Object Reveal, automatic drop places a simulated surface at the saved focal depth, initially three quarters down the frame. In 2D Stickers and 3D Stickers, tap the preview to place the object and choose a sticker from the picker. Turn on **Simulate Touch** to reposition it. Preview placement is temporary and leaves the saved project unchanged.

The 3D Animated Poster rotation follows the recording clock. Studio reads the numeric transform ports even when the project also has nested material groups. When a rotation transition omits its start and the receiving rotation explicitly stores zero, Studio uses that neutral pose.

These previews do not perform physical surface or image-target detection. Some shader graphs, gestures, block animations and compiled exports remain unsupported. In particular a highlight, manipulation ring or cover can appear as a solid plane. Run `node --test tests/simulator-animation.test.mjs` for the template and graph checks.

## Start locally

Install Node.js 22.12+ (tested on Node 24) and Python 3.10+. From the root of your clone:

```sh
cd studio
npm ci
python restore_assets.py
npm run dev
```

Open the local address Vite prints, under `/sparkle/`. The first setup restores the matching templates, recordings, fonts, and runtime inputs from the pinned public deployment. Each file is checked by SHA-256. Running the script again reuses verified files. If your Python command is `python3` or `py`, use that instead.

Run `npm run build` to type-check and bundle the edited Studio. Use `npm run preview` to try that build. Shared mirror resources and links to the standalone Viewer use the published runtime. A phone needs an HTTPS origin for live camera access.

## Where to make changes

- **Recorded particle playback** — [particle-session.ts](src/particle-session.ts) keeps the original birth schedule when you scrub through a recording. After restoring the runtime assets, run `node --test --test-concurrency=1 tests/*.test.mjs` from this folder to check particle timing and project recovery.

- **Project recovery** — [project-recovery.ts](src/project-recovery.ts) opens the file picker. [export-playback.ts](src/export-playback.ts) reads the original package declared by `export.json` and checks the archive before opening or downloading it. Run `node --test tests/recovery.test.mjs` from the studio folder to check recovery with small generated fixtures.

- **Mobile camera and tracking** — [camera-controls.ts](src/camera-controls.ts) starts the camera UI, [camera-tracking.ts](src/camera-tracking.ts) acquires frames, and [tracking-feed.ts](src/tracking-feed.ts) submits them for tracking. [player.ts](src/player.ts) is the Studio player entry point.
- **Opening projects** — [welcome-entry.ts](src/welcome-entry.ts) handles the initial file and folder selection. [project-folder.ts](src/project-folder.ts) assembles folder inputs. [core.ts](src/core.ts) connects the browser app to the compatibility runtime.
- **Preview and export** — [viewport.ts](src/viewport.ts) renders the scene. [compile-saved-project.ts](src/compile-saved-project.ts) selects an export path. The runtime and some compiler components are supplied as WebAssembly or JavaScript bundles. This checkout builds the Studio frontend; it does not rebuild those components from Rust.
- **Try an export** — Use the Open control on the welcome screen and choose [the Mint Cube sample](../examples/Mint-Cube.arexport). For a file-format change, include a small shareable fixture, its Spark version, and what you expect to see after opening or exporting it.

Please propose changes in a pull request. For mobile changes, include the device, browser, and whether you used the live camera or a recording. [Third-party notices](../notices/)
