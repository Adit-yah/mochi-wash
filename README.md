# Mochi Wash · Rug Reveal

Open `index.html` in a browser. The game, rug patterns, surface textures and Nunito font are bundled for offline play. Drag the pink blade down to the grate to reveal a calico cat relaxing in a yuzu bath. Sound starts with your first interaction.

Select **326** or press **B** to browse the album. The 320 new rugs pair 20 animals with 16 illustrated scenes. The game draws full-size art on demand and keeps a small thumbnail cache. Search by number, animal, or scene. Use the heart to save a favourite. **Mystery rug** picks an unwashed rug when possible. **Daily rug** picks the same surprise for everyone on the same local calendar date. Restorations and favourites are saved in this browser when local storage is available. Demos do not earn restorations. Photos stay in the current tab.

The six original rugs have a quick wash. For the rest, follow the care strip. Cotton, wool and shag differ in how much water they hold. A jet rinses away paw prints. For berry juice and tea stains, add foam and work it into the pile with the scrubber. A green dot suggests a tool, and a flower ring marks a remaining patch after a short pause. Push the rinse water out and finish with the extractor.

Use the selector in the top right to switch between English, 日本語 and 한국어 at any time. The game remembers the language if browser storage is available. Device fonts provide the Japanese and Korean characters. The falling petals follow your device’s reduced-motion setting.

Press **Reset** for a fully dirty rug. You can change tools at any time. The last small traces clear automatically when the rug is clean enough. The new rugs check for residual dirt, deep stains, surface water, soap and moisture separately.

The magnifier pauses cleaning while you inspect the weave. Select it again to resume. Tap the rug stack on a phone to choose a design. **Photo** crops a picture to a square, adds a woven border and uses it as the next rug. Photos stay in the current browser tab. Once restored, hold **Hold for before** to compare or use the download button to save a side-by-side PNG.

Keyboard: `1`–`6` choose tools, `M` toggles sound, `Z` toggles the magnifier, `R` resets, `F` toggles fullscreen where supported, `H` toggles the interface, and `Esc` leaves the demo or inspection view.

## Sharing

For a playable link, serve just `index.html` on a static host. The opening shows the cat partway through a stroke. For the final pass use `#last`. Append `?lang=ja`, `?lang=ko` or `?lang=en` before a hash to set the opening language. For example, `index.html?lang=ja#last` gives a Japanese player the last swipe. Uploaded photos stay on the device.

To start fully dirty, choose a rug on the shelf or append a hash. Use `#mystery` or `#daily` for a surprise, or `#m01-01` for the red panda at a lantern parade. New rug IDs run from `#m01-01` through `#m20-16` (animal then scene).

| Hash | Rug |
| --- | --- |
| `#yuzu` | Calico cat in a yuzu bath |
| `#fuji` | Shiba Inu at Mount Fuji |
| `#dango` | Moon rabbit and three-colour dango |
| `#plume` | Peacock |
| `#royal` | Royal medallion |
| `#pond` | Koi pond |

`Mochi-Wash.mp4` shows the in-game demonstration with the controls hidden. `Mochi-Wash.png` shows the opening screen. `Mochi-Wash-X.txt` has English, Japanese and Korean post drafts.

## Source and export

* `src/` contains the interface, interaction, wash model, artwork rendering and audio synthesizer. The water and dirt move on a grid. A texture provides the individual threads, and local wetness and brushing direction affect their shading. WebGL 2 renders the rug, with a lighter Canvas 2D fallback.
* `python tools/build.py` rebuilds the standalone HTML from source and existing assets using the Python standard library.
* `src/prints.js` draws the 320 themed rugs. `python tools/album_check.py` checks thumbnail uniqueness, the nine wash profiles and album controls with the browser tooling below.
* `python tools/onsen.py` redraws the cat, Shiba and rabbit rugs. `python tools/textiles.py` redraws the first three designs and the dirt and fibre textures. These optional steps need Pillow with WebP and NumPy. Run the build script after editing an asset.
* The Nunito font is distributed under the SIL Open Font License, included in `assets/Nunito-OFL.txt` and embedded in the HTML.
* `python tools/publish.py --only-check` builds the game, runs desktop and touch checks and saves the opening image. `python tools/publish.py --video` also records the scripted demo using the game's own tools and sound engine. Install Playwright, Chromium or Chrome, Pillow, NumPy, FFmpeg and FFprobe first.
