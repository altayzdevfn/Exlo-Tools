# Exlo Tools

An After Effects panel with a bunch of one-click tools I use for edits: text animations, glass, motion presets, beat sync, short-form stuff and some utilities.

Works in After Effects 2019 and newer. 2022+ is where I test it.

## Install

1. Download `ExloTools.zip` from [Releases](https://github.com/altayzdevfn/Exlo-Tools/releases) and unzip it.
2. Run the installer:
   - Mac: `install_mac.command` (if macOS blocks it, right-click it and pick Open)
   - Windows: `install_windows.bat`
3. Restart After Effects and open it from Window > Extensions > Exlo Tools.

The installer copies the folder into your CEP extensions folder and turns on `PlayerDebugMode`. AE needs that to load extensions that aren't signed.

If you'd rather do it by hand, copy the folder here:

- Mac: `~/Library/Application Support/Adobe/CEP/extensions/ExloTools`
- Windows: `%APPDATA%\Adobe\CEP\extensions\ExloTools`

Then set `PlayerDebugMode` to `1` for `CSXS.9` through `CSXS.12`.

## How to use it

- Click a card to run the tool on whatever you have selected.
- Right-click a card (or hit the sliders button) for its options. It remembers what you set.
- Star a tool to put it in Favorites.
- Press `/` to search. Enter runs the top result.
- Everything is one undo step, so Ctrl/Cmd+Z puts it back.

## What's in it

**Glass:** Liquid Glass, Glass Lens, Glassify Selected, Glass Text, Frosted Glass, Glass Pill, Glass Orb, Glass Edges

**Text:** Fade Up, Blur In, Rise, Keynote Zoom, Tracking In, Soft Slide, Cascade, Scale Pop, Drop In, 3D Flip, Spin In, Light Up, Decode, Wave Loop, Typewriter. Each one can go in or out, by letter, word or line.

**Motion:** in and out animations (Smooth, Pop, Zoom, Slide, Rise, Blur, Rotate, Swing, Drop & Bounce, Wipe, Iris, 3D Flip, Fade), emphasis (Pulse, Heartbeat, Jelly, Wobble, Impact Shake, Spin 360) and keyframe easing

**Edit:** Make Vertical, Safe Zones, Punch-in Zooms, Remove Silences, Lower Third, Chapter Title

**Curves:** a bezier editor for your keyframes, with presets, and you can save your own

**Elements:** Glow Box, Text Pill, Focus Brackets, Light Trail, Callout, Cursor Click, Accent Words, Highlighter, 3D Float, Camera Move, Number Counter, Progress Bar, Smooth Zoom

**Transitions:** Zoom, Whip Pan, Spin, Blur Dissolve, Flash, Glitch. Put the playhead on your cut first.

**Sync:** Beat Markers, Beat Pulse, Cut to Beats, Captions (SRT)

**Expressions:** Bounce, Loop, Wiggle, Float, Auto Spin, Breathe, Clear

**Utility:** Adjustment Layer, Center Anchor, Null Parent, Stagger, Fill Comp, Trim Comp, Rename, Clean Up

**Plugins:** finds the third-party effects you have installed (Deep Glow, Saber, Optical Flares, Trapcode, Sapphire and so on) so you can apply them from the panel

## Notes

- The text animations run on an expression, and they add Duration, Stagger and Start sliders in Effect Controls. You can retime them after applying.
- Captions (SRT) imports an `.srt` file. AE can't transcribe audio itself, so export the captions from Premiere, CapCut or Whisper first.
- Remove Silences uses Convert Audio to Keyframes on the selected audio layer.
- In the gear menu, Clean look switches to a flat, plain panel and Calm mode stops the background moving.

## Something broke?

- **Panel isn't in the Extensions menu:** run the installer again and fully restart AE.
- **Panel is blank:** open `http://localhost:8099` in Chrome while AE is running and check the console.
- Or open an issue here with your AE version and what you clicked.

## Adding your own tools

1. Add a function to `T` in `jsx/host.jsx`.
2. Add an entry to `EXLO_TOOLS` in `js/tools.js` with `fn` set to that function's name. Any `options` you list show up in the options sheet automatically.

## Credits

Made by altayz. © 2026 Exlo, all rights reserved.
