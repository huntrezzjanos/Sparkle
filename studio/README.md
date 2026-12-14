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

## Previewing dance and hand motion

Open the camera icon in the left toolbar. Under **Real-Time Simulation**, choose **Dance & body** or **Hands**. The six silent recordings load on selection. Pause, step or drag the timeline to check a pose in both the simulator and the viewport. Use **Motion video credits** for the source, author and license of each cropped excerpt.

Sparkle reads the active scene's saved body and hand capabilities and recognized tracking patches. Body scenes default to Robot dance, hand scenes to Hand alphabet. A project using both starts with the full-body recording. Choose a different recording to override the default for that category during the session. The selection does not change the saved project.

These are supplemental clips. The corresponding movies and template assignments from Spark's online preview catalog remain unrecovered. Choosing a recording does not establish that every body or hand patch in an imported effect can run. After restoring assets, run `node --test tests/simulation-sources.test.mjs` to check project selection and the recording timelines.

### Testing an existing body effect

The [Spark AR × Lenslist workshop](https://github.com/bb1100/Spark-AR-x-Lenslist-Body-Tracking) by Balraj Bains, Beth Wickerson and Gijs Wahl is a useful independent example. Download the **Complete Simpler** project from the authors and open its `.arprojpkg` in Sparkle. Select **Two-step** and scrub through frames 82 and 95 to see the side controls, the color change on the wrists and the moving mask. The introductory text uses the project's saved timer.

The four body clips carry 24 fps poses computed offline with the preserved v181 body network. Each row of `src/simulation-body-*.json` holds zero or more people. Each person has twelve pairs of coordinates in units of 1/4096 of the full image, grouped by right arm, left arm, right leg and left leg. Attribution and licenses follow the corresponding videos. The editor reads Body Finder, Body Select and supported 2D limb outputs in legacy patch graphs, follows group and broadcast connections, and applies screen offsets, smoothing, collisions, pulses and selected animation and material operations. Seeking replays intervening samples, without writing tracked positions into the project.

This preview supports a single camera-space canvas and a white plane as a render-pass mask. It approximates mask edges and person association. Fast movements can lose a wrist or switch people. Live body inference, arbitrary render passes, the original final anti-aliasing shader and compiling the full workshop for Player remain open. No workshop project or model weights are included. Set `SPARKLE_BODY_PROJECT` to the local package path before running `node --test tests/body-motion.test.mjs` from the studio directory to include the workshop check.

### Building a body graph

Start a blank project and open the Patch Editor with **Ctrl+Alt+P**. Use **Add Patch** to place **Body Finder**, **Body Select** and **Right Arm 2D**. Connect **Bodies** to **Bodies**, then **Body** to **Body**. Left Arm 2D works the same way. Click the ports or focus each one and press Enter. With real-time values enabled, Count and the shoulder, elbow and wrist positions follow the selected recording. Use the camera menu to select **Charleston**, pause at frame 25, select Body Select and change **Index** from 0 to 1 in Properties. Negative coordinates can occur when someone is outside the simulator crop.

Saving and reopening the project keeps the graph and selected index. An empty v181 `.patches` file gains its first graph on insertion. Blank and split projects use the port numbers from the saved workshop above. Compatibility with Meta's original compiler is unverified. These four patches expose numeric values during recorded preview. They do not automatically move a scene object. Unsupported inputs, missing people and disconnected paths leave the corresponding coordinates blank.

### Trying a hand attachment

Start a blank project. Choose **Add → Scene Understanding → Hand Tracker**. Leave the tracker selected and choose **Add → 3D Object → Plane**. The checkerboard shows where a material could go. Change the simulation to **Counting** and step from the beginning. The plane appears with the hand and follows its center. Save the project to keep the hierarchy and authored offsets. Returning to the project selects the default hand clip again in a fresh session.

The six added recordings include positions computed offline using the v181 HandTrackingV2 network, with compatibility implementations of older inference operations. In `src/simulation-hand-centers.json`, each 24 fps frame stores two normalized x, y pairs in units of 1/4096. A missing hand has coordinates of −1. Coordinates apply at the project focal distance. The simulator leaves authored transforms intact. The track association and smoothing are approximations, and detection can miss a hand or swap hands during fast motion. These tracks cover saved hand-tracker objects directly under Focal Distance in Studio. Live hand inference, new recordings, gesture patches, 3D hand rotation and compiled hand playback remain open.

The tracks are derived from the six clips in `src/simulation-motion.ts`. Each track carries the same attribution and license as its corresponding clip, including the share-alike terms for Jumping jacks and Hand alphabet. Open **Motion video credits** for author, source and license links.

To check this workflow from the repository root, start `python run_sparkle.py`. With Pillow, Playwright and its Chromium browser installed, run `python studio/tests/hand-preview.py` in a second terminal. This headless check compares the unmodified clip and the attached object at two frames. It catches a dimmed or obscured camera preview and checks that both frames match after saving and reopening the project.

## Previewing back-camera effects

Open **World Object**, **Object Reveal**, **2D Stickers**, **3D Stickers** or **3D Animated Poster**. Studio starts on an indoor scene for projects whose visual content is attached to a single supported rear tracker. Use **Simulator options → Back Camera** to switch sides. Each side remembers the last source you selected in this session. Live video follows the actual device facing when reported.

Click the video camera in the left toolbar to open **Real-Time Simulation**. Choose a face video, world image or portrait, or use **+** to try a video or image from your device. Local media stays in the browser session. The seven images are downsampled previews from Studio v181. A still runs the effect on a 15-second loop at 30 frames per second. Pause, step and scrub to inspect the animation. The indoor default is a Sparkle choice. The exact media assignments from the online catalog have yet to be recovered.

World Object and Object Reveal place the simulated surface automatically. The simulator starts with the saved focal distance and moves the surface back if the artwork would be cropped. In 2D Stickers and 3D Stickers, tap to place, then choose a sticker. Turn on **Simulate Touch** to drag, tap again to reposition, or use two fingers to scale and rotate on supported touch displays. In Object Reveal, press and hold while the recording plays to reverse the reveal. Preview placement leaves the saved project unchanged.

The 3D Animated Poster begins with a dotted highlight. After its two-second delay the model fades in and rotates. Toggle **Simulate Target** in simulator options to test losing and finding the target. Seeking the recording also moves the saved animation, including the vertical motion of 2D stickers and the rotation of the world models.

The preview simulates placement and target detection on a recording. It cannot detect physical surfaces or images in a live feed. The template picker has a dedicated implementation. A script using unsupported modules can still show a warning. Other shader graphs, gesture combinations, block animations and compiled exports remain incomplete.

The editable renderer reads connected material and transform graphs, including procedural shapes, camera projection, delayed animation and the 31 saved transition curves. It uses the v181 lighting equation for supported solid default materials and respects manual alpha order under plane trackers. Run `node --test --test-concurrency=1 tests/simulator-animation.test.mjs tests/surface-signals.test.mjs` for the template and graph checks.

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
