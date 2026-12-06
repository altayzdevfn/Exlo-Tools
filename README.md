# Exlo Tools 🚀

A one-click toolkit panel for Adobe After Effects (2019 / v16 and newer, best on 2022+).

## Install

1. Download `ExloTools.zip` from the [Releases](https://github.com/altayzdevfn/Exlo-Tools/releases) page and unzip it.
2. **Mac:** double-click `install_mac.command`. If macOS blocks it, right-click → Open.
   **Windows:** double-click `install_windows.bat`.
3. Restart After Effects → **Window → Extensions → Exlo Tools**.

The installer copies the panel into your CEP extensions folder. It also turns on `PlayerDebugMode`, which After Effects needs before it will load an unsigned extension.

To install by hand, copy the folder to:
- Mac: `~/Library/Application Support/Adobe/CEP/extensions/ExloTools`
- Windows: `%APPDATA%\Adobe\CEP\extensions\ExloTools`

…and set `PlayerDebugMode = 1` for `CSXS.9`–`CSXS.12` yourself.

## Using it

- **Click a card** → the tool runs right away with its saved settings.
- **Sliders icon / right-click** → opens the options sheet. Settings are remembered.
- **★** → adds a tool to Favorites. **/** → search. **Enter** in search runs the first match.
- Every action is one undo step (Undo button or Ctrl/Cmd+Z).

## Tools (v2)

| Tab | Tools |
|---|---|
| Glass | **Liquid Glass**, **Glassify Selected** (any layer: text, logo, shape), Glass Text, Frosted Glass, Glass Pill, Glass Orb, Glass Edges |
| Text | Apple-style: Fade Up, Blur In, Rise, Keynote Zoom, Tracking In · Soft Slide, Cascade, Scale Pop, Drop In, 3D Flip, Spin In, Light Up, Decode, Wave Loop, Typewriter. Every preset can animate **in or out**, by letters / words / lines, in any order |
| Motion | In: Smooth, Pop, Zoom, Slide, Rise, Blur, Rotate, Swing, Drop & Bounce, Wipe, Iris, 3D Flip · Out: Smooth, Pop, Zoom, Slide, Blur, Fade · Emphasis: Pulse, Heartbeat, Jelly, Wobble, Impact Shake, Spin 360 · Keyframe easing |
| Transitions | Zoom, Whip Pan, Spin, Blur Dissolve, Flash, Glitch (put the playhead on your cut) |
| Expressions | Bounce, Loop, Wiggle, Float, Auto Spin, Breathe, Clear |
| Utility | Center Anchor, Null Parent, Stagger, Fill Comp, Trim Comp, Rename, Clean Up |
| Plugins | Plugin Hub: detects Deep Glow 2, Saber, Optical Flares, Trapcode, Sapphire, etc. **Apply** them in one click if installed, or **Get** them from the official site. Also lists every third-party effect you have, ready to apply. |

### New in v3: promo-style editing
| Tab | Tools |
|---|---|
| Curves | Visual **curve editor**: drag the bezier handles, watch the live preview, pick a preset (Apple, Expo, Snappy, Overshoot, Anticipate, Slow Mo…) or save your own, then **Apply** to the selected keyframes |
| Glass | **Glass Lens**: a liquid glass pill glides over the selected text and magnifies it |
| Elements | **Glow Box** (gradient neon outline with light running around it, auto-fits text), **Text Pill** (auto-sizing chip), **Focus Brackets**, **Light Trail**, **Callout** (dot + line + label), **Cursor Click**, **Accent Words**, **3D Float**, **Camera Move** (push / pull / orbit / dutch + handheld) |
| Sync | **Beat Markers** (detects beats in your music), **Beat Pulse**, **Cut to Beats**, **Captions (SRT)** |

**Captions:** After Effects can't transcribe speech from a script. Export an `.srt` file from Premiere Pro (Text → Captions), CapCut or Whisper, then import it with **Captions (SRT)**.

### New in v4: live previews everywhere
Every card now has its own animated preview that plays when you hover it, so you can see what a tool does before you click: glass, lenses, glow boxes, callouts, cursor clicks, grid floors, camera moves, glows, shadows, RGB split, backgrounds, beat sync, captions, expressions, utilities and easing curves.

### New in v5.9

- One-row glass top bar: logo, name, search (press **/**), settings and a status dot. Hover the dot for the comp info, which also shows in the footer.
- "Think different." preview no longer flickers: the words stay sharp and the blur is a crossfade instead of a live blur.

### New in v5.8

- Plain intro: small logo, name and version, a thin loading line with a status line, quick fade. The credit is in the footer only.

### New in v5.7

- Glow & FX tab and Backgrounds tab removed. Adjustment Layer lives in Utility.
- Text tab is back to the original set (Fade Up featured).
- Previews use a plain backdrop (no out-of-focus circles).
- Status dot glow no longer gets cut off.

### New in v5.4: Edit tab (short & long form)

- **Short form:** Make Vertical (9:16 / 4:5 / 1:1 with a blurred fill), Safe Zones (TikTok / Reels / Shorts guide, never renders), Punch-in Zooms (on comp markers or at the playhead).
- **Long form:** Remove Silences (cuts the quiet parts of a selected voice clip and closes the gaps; uses Convert Audio to Keyframes), Lower Third, Chapter Title.
- Previews redrawn without generated textures. New and fixed tools loop their preview on their own (transform/opacity only, paused when the mouse leaves the panel).
- Solid header and credit text, and a smoother start: the splash only fades in after the first frames are drawn.

### New in v5.3: your colours + new tools
- **Colours everywhere:** 51 tools now have colour pickers, including text animations (*Change text color*), shadows, Light Sweep, Vignette, Text Pill, glass edge light, and custom colours for the glow backgrounds. Every colour picker has one-click swatches and an editable hex code.
- **Elements:** **Highlighter** (marker swipe behind text), **Number Counter** (0 → 10,000+ with prefix/suffix), **Progress Bar**, **Smooth Zoom** (Screen Studio-style zoom on a screen recording; drag *Zoom Focus* to aim).

### Settings (gear icon)
- **Clean look:** switches to a flat, neutral, AE-style panel with one accent colour. Turn it off to get the full glowing look back. Your choice is remembered.
- **Calm mode:** stops the background motion.

**Performance:** the panel's own animations pause whenever your mouse isn't over it, and it only checks on After Effects while you're using the panel. That keeps it from slowing down your preview playback. Everything that moves runs on the GPU (transform and opacity only). Nothing re-blurs every frame, pointer effects are limited to one update per frame, and search waits for a short pause in typing before it redraws.

### How the text animations work
Each preset adds a Text Animator with an **Expression Selector** and three sliders in Effect Controls: *Duration*, *Stagger* and *Start*. The expression runs the easing curve itself (Expo, Quint, Back, Elastic), which makes the motion very smooth. You can retime the animation whenever you like by changing the sliders, or by moving the layer.

### How Glassify works
- A hidden copy of your layer acts as the matte. It follows the original's transforms and text.
- A refraction adjustment layer sits under the original: lens bend, frost blur, vibrance and light.
- The original layer becomes the glass surface: Fill Opacity is set low, and layer styles add inner glow, bevel, inner shadow, a hairline stroke and a drop shadow.

## Adding your own tools
1. Add a function to `T` in `jsx/host.jsx` (`T.myTool = function (o) { ... return "message"; }`).
2. Add an entry to `EXLO_TOOLS` in `js/tools.js` with `fn: 'myTool'`. Any `options` you list appear in the options sheet automatically.

## Debugging
With After Effects open, go to `http://localhost:8099` in Chrome to inspect the panel.

## Files
```
CSXS/manifest.xml   extension definition
index.html          panel UI
css/style.css       design & animations
js/tools.js         tool catalog + icons
js/main.js          UI logic + AE bridge
jsx/host.jsx        After Effects engine (ExtendScript)
assets/, icons/     logo
```

## Credits
© 2026 Exlo. All rights reserved.
Exlo Tools is made by **altayz**.
