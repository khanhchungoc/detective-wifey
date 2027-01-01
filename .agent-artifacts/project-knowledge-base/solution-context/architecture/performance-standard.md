---
type: Engineering Standard
title: Performance Standard
description: Rules, budgets and checks that keep the game fast and fluid on Safari and Chrome, desktop and mobile.
tags: [system, performance, standard]
timestamp: "2026-12-26T00:00:00+07:00"
---

# Performance standard

Read this document before you change UI, motion, gestures, media or app loading.

**Targets:** Safari and Chrome on desktop, iOS and Android. The reference device is a mid-range phone on slow 4G.

## 1. Goals

| Moment | Goal on the reference device |
|---|---|
| Start button ready, first visit | 4 seconds or less |
| Reaction to a tap or drag | Visible within 100 ms |
| Drag, swipe, pan | One paint per frame, no React update per move |
| App opening | The first frame shows real content, never an empty screen |
| Home screen at rest | No animation runs that the player cannot see |

File size limits live only in [budget.test.mjs](../../../../scripts/perf/budget.test.mjs). Do not copy the numbers. Do not raise a limit to make a build pass. First remove weight, then ask the owner.

## 2. Commands

| Command | When |
|---|---|
| `npm run build` then `npm run perf:check` | Once for each change to UI, media, dependencies or loading, after the user approves the result. CI runs it too. |
| `node --test scripts/pwa.test.mjs` | Every change to `public/sw.js` or the web app manifest. Needs a build. |
| `npm run perf:measure` | Before and after a change that claims to be faster, or that touches motion or gestures. |
| `npm run audio:encode -- <folder>` | After you add or replace a voice recording. |

To compare two builds, copy the old `dist` folder, then run `npm run perf:measure -- path/to/old-dist`. Use the same computer, and run each build at least twice. Single runs vary by 20% or more. Report a gain only when it repeats.

`perf:measure` uses Chromium without a graphics chip. It finds script, style and layout cost. It does not prove smoothness on a real phone.

## 3. Rules

### 3.1 Interaction and React

- **Drags write to the element, not to state.** Store the position in a ref, paint in `requestAnimationFrame`, and update React once at the end. Reuse `useSwipeBack`, `useSwipeHome`, `useCoverFlowPager` or `useCorkboardGestures`.
- **Treat wheel events as drags.** Update React after the wheel settles. Example: `RideCauGiayMap`.
- **Read layout before you write styles.** Measure once at gesture start and keep the result.
- **Visited apps stay mounted.** Each prop passed to `RetainedApp` or `WifeNotebookModal` must keep its identity between renders. Use `useCallback`, `useMemo` or a module constant. Do not pass inline functions.
- **Isolate text that types itself.** A large part next to it must use `memo`. Example: `HusbandCharacterImage`.

### 3.2 Motion and effects

- **Animate only `transform` and `opacity`.** Do not animate size, position, margin, shadow, filter or blur. `useMotionState`, `transition` and `SlideStackView` already follow this rule.
- **Keep the `transition-all` limit in [motion.css](../../../../src/shared/motion/motion.css).** It restricts that class to cheap properties. Without it, more than 100 controls would animate every property.
- **Do not put blur behind a surface that is 85% opaque or more.** Use the solid color.
- **Do not put blur inside a scrolling list or on a surface that moves.** Glass belongs to the dock, the clock widget and short-lived system panels. Use the `glass-*` classes, which reduce blur on touch devices.
- **Stop endless animations when their view is closed.** The notebook stays mounted off-screen, so its rules need `[data-open='true']`.
- **Do not write inherited CSS variables on `<html>` or `<body>` at runtime.** Each write restyles every element. Register the variable with `inherits: false`, as in [motion.css](../../../../src/shared/motion/motion.css), or write it on the smallest element that needs it.
- **Set `will-change` at the start of a gesture and clear it at the end.** Keep it permanent only for the few full-screen layers that already have it.
- **Honor reduced motion** in each new animation.

### 3.3 Loading

- **The first screen loads only what it shows.** Do not add to the startup preload list. Load the next screen's media while the player is on the current screen. One exception: the startup bar also waits, for at most 8 seconds, for the fonts of the screens before the phone ([startupFonts.ts](../../../../src/features/game-flow/startupFonts.ts)), because a late font visibly changes the text.
- **Each virtual app stays a separate download** through `lazy` and `preload` in its `index.ts`. Export no app view from `index.ts`.
- **Open a downloaded app through `getAppComponent`.** A lazy component always shows its placeholder first, and the opening animation captures it.
- **Do not add a dependency to the first screen** without a size comparison in the pull request.

### 3.4 Media

- **Pictures:** WebP, at most 2x to 3x the displayed size. Do not ship JPEG or PNG photos.
- **Pictures that the player can zoom** (photos, chat pictures, portraits, evidence): keep the original pixel size and use WebP quality 95. Do not apply the 2x to 3x rule. Compare small text and skin texture with the original at 3x zoom before you replace a picture.
- **Images in lists or below the fold:** set `width`, `height`, `loading="lazy"` and `decoding="async"`.
- **Voice:** WAV originals go in `audio-masters/`, never in `public/`. `npm run audio:encode` creates the MP3 files and updates the manifest.
- **Music and sound effects:** originals go in `audio-masters/music` and `audio-masters/sfx`. `npm run audio:encode-game` (needs ffmpeg) creates the MP3 files. They load on demand, after the first tap.
- **Fonts:** `woff2` only, Latin and Vietnamese subsets. Do not add a new family or weight before you check that an existing one does not fit.

### 3.5 No offline play, per-level download

- The game has no offline cache. [sw.js](../../../../public/sw.js) only removes the cache of older installs. Keep it at the same URL, with no `fetch` handler.
- On entry to a level, [levelMedia.ts](../../../../src/bootstrap/levelMedia.ts) downloads that level's pictures, voice clips and videos in small batches. Failures are silent, and the screen that needs a file requests it again.
- An app with its own case media declares it through `media` in its `AppDefinition`. Do not keep a hand-written file list.
- Music and sound effects stay on demand.
- The game keeps the web app manifest, so players can still install it on the home screen.

### 3.6 Browser differences

- Test a new web feature in both engines. Give Safari a fallback when the feature is newer than the oldest supported iOS version.
- Hover styles apply only to devices with a real pointer (`hoverOnlyWhenSupported`).
- Use `100dvh`, not `100vh`. Set `touch-action` on each draggable surface.
- iOS plays sound only after a tap. Call `unlock()` in the tap handler.

## 4. Review checklist

1. `npm run build` and `npm run perf:check` pass.
2. No React update runs per pointer move, wheel event or frame.
3. Nothing animates while its view is closed.
4. New props on retained views are stable.
5. New media follows section 3.4.
6. A speed claim has repeated before and after numbers.
7. For motion or gesture changes, state which real devices you tested. If none, say so.

## 5. Known limits

- App opening uses browser snapshots. The first opening of each app blocks briefly, because the app renders before the animation starts.
- The first chat opened in Zola also pauses once, while the browser prepares the text. Later openings are smooth.
- `RideTripDetailView` and one progress bar in `ConfrontationConfirmModal` animate size. Both changes are small and rare. Do not copy the pattern.
- The start script holds the case data of every level. Split it by level when `perf:check` gets close to its limit.
