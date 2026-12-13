# Sparkle

Sparkle is Huntrezz Janos’s browser editor for making and restoring Spark AR filters. Open a project, preview it, and export a supported effect as an `.arexport` file.

[Open Sparkle](https://huntrezz.com/sparkle/) · [Try the Mint Cube example](https://huntrezz.com/infilteriteration_viewer/#github=https%3A%2F%2Fgithub.com%2Fhuntrezzjanos%2FSparkle%2Fblob%2Fmain%2Fexamples%2FMint-Cube.arexport) · [Explore Infilteriterations](https://huntrezz.com/infilteriterations)

## Recover an old project

On the [Sparkle welcome screen](https://huntrezz.com/sparkle/), use the arrow next to **Open** and choose **Recover from .arexport…**. If you already opened the effect, use **File → Recover Original Project…**. Choose **Open Project** to edit a separate copy or **Download .arprojpkg** to keep the original package with its bundled assets. Save current changes before switching. Recovery reads the original file on your device.

Recovery requires an embedded project. Playback-only exports can still be tried in the [Viewer](https://huntrezz.com/infilteriteration_viewer/). For exports over 64 MiB, Studio checks the package separately. It can offer a download up to 256 MiB. Editing and fresh export support vary by project size, version and features.

## Publish a filter

1. **Export your filter.** Save your finished `.arexport` from Sparkle, or use an existing export.
2. **Put it on your GitHub.** [Create a public repository](https://github.com/new), or open one you own. Choose **Add file → Upload files**, add your `.arexport`, and commit. In an empty repository, choose **uploading an existing file**. People with the link can download the export, including any editable project it contains.
3. **Copy the file’s address.** Click the `.arexport` filename in your repository and copy the address from your browser. Use the page for that specific file.
4. **Share the playable link.** [Open the link maker](https://huntrezz.com/infilteriteration_viewer/?publish=1), paste the address, and choose **Copy playable link**. Send that link to anyone. **Open filter** lets you test it first.

Your GitHub account hosts the file. Visitors open it in their browser without signing in. Camera access is optional for supported effects. Replacing the file at the same branch and path updates the filter behind your link.

GitHub’s website accepts files up to 25 MiB per upload. For a larger export, use Git to push a file up to 100 MiB. [GitHub file limits](https://docs.github.com/en/repositories/working-with-files/managing-large-files/about-large-files-on-github)

## Develop the editor

[Editable Studio source and local setup](studio/README.md) · [Camera input](studio/src/camera-tracking.ts) · [Project opening](studio/src/welcome-entry.ts)

## Run the editor on your computer

The [browser distribution](web/sparkle/) includes the Studio entry page. [The Viewer](web/infilteriteration_viewer/) opens exports and makes links for GitHub-hosted filters. The [GitHub sharing module](viewer/github-filters.js) contains the readable implementation of that feature.

Download the [Sparkle browser package](https://github.com/huntrezzjanos/Sparkle/archive/refs/heads/main.zip), extract it, and run `python run_sparkle.py` from the extracted folder using Python 3.10 or newer. On Windows you can also use `py run_sparkle.py`. Open **http://127.0.0.1:4173/sparkle/**. The first time you use a feature, the launcher downloads its matching public runtime assets and caches them locally. Stop the server with Ctrl+C.

The [release manifest](release-runtime.json) pins the Studio and Viewer to the same verified Netlify deployment. Sparkle supports eye-corner and mouth-driven particle playback, export for the tested legacy particle projects, and Inspector controls that preserve the live preview when you change particle settings. The archived laser effect now uses its Blink and Switch patches to control both particle birthrate and when the eye groups are drawn. The renderer uses the saved diffuse inputs for the beam and eye flares. Tapping while the blink switch is on cycles the saved red, purple, and green palette.

Shader graphs support the thirteen v181 Blend patch modes, circular gradients, scalar exponential smoothing, the Mix patch, and Swizzle channels that insert zero or one. Laser's background tint now fades after a blink and changes color with the eye flares when you tap. Its saved tracked transforms now aim both beams from head movement. Sparkle also plays and preserves Shader Derivative patches in supported graphs.

Supported v67 effects such as Laser now export directly from source with uncompressed, ETC2, and PVRTC profiles. Sparkle preserves texture filtering, mip levels, and one-bit alpha where the original export used them.

The stock Background template exports directly with its packaged PNG and foreground mask. The compiler reads the PNG dimensions from the verified asset and retains the original editable data in the embedded project.

The stock Face Mask template now exports its artwork and mask as separate textures and preserves their alpha and base-color patch connections. On single-face playback, the other saved tracker slots stay idle.

The original Area51 export exercises SDK 68 face-warp masks, camera retouching, and a tap-driven subtractive tint with person segmentation. Sparkle plays these passes in Studio and the Viewer with the same prepared camera crop.

Sparkle also saves and re-exports the editable Area51 project. The generated profiles retain its saved tracker slots, warp shapes, retouching, and person-masked tint parameters. Changes to tint opacity survive saving, reopening, and playing the new export.

The editable Area51 simulator now draws the saved warp and retouch passes and the person-masked tint before export. Tint opacity changes appear on the paused simulator frame, and Simulate Touch switches the saved colors.

Scrubbing through a recorded preview now advances particles according to their age. This keeps short-lived particles, including the tears in Lagrimas, visible after a jump in both Studio and the Viewer. A seek uses the pose at the selected frame. Dense emitters use up to 60 age groups.

The editor supports a growing subset of Spark AR projects. Open the Compatibility report in Sparkle for details about a particular project.

[Huntrezz Janos](https://huntrezz.com/) · [Third-party notices](notices/)
