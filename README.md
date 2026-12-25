# MWI · Pixel World (v0.1.0)

Standalone, strictly read-only Tampermonkey userscript for **Milky Way Idle** (`milkywayidle.com` & `test.milkywayidle.com`) combining:

1. **Hugunn 9-Slice Pixel Skin** (`src/skin/hugunn-skin.ts`) — Deep midnight-indigo (`#0c0e1a` / `#13172b`) double-border pixel frames (`#3d4b80` outer, `#232b4d` inner bevel), crisp buttons, progress bars, and `image-rendering: pixelated` using hash-resilient `[class*="..."]` selectors. Toggleable on/off at any time.
2. **Read-Only MWI State Mirror** (`src/core/state-mirror.ts`) — Strictly `0 ws.send`, zero synthetic clicks. Safely observes DOM / React Fiber state on a throttled interval (auto-pauses when `document.hidden`) and classifies EN/CN actions into 6 island zones (`milking`, `woodcutting`, `crafting`, `labyrinth`, `combat`, `market`) + `idle`.
3. **Direction C Panoramic World Toggle Shell** (`src/world/`) — Glowing `✦ 像素世界` header toggle button that opens a fullscreen or halfscreen panoramic 16-bit floating island diorama canvas (`12fps` integer-pixel rendering, `imageSmoothingEnabled = false`, auto-pause when hidden) with a compact HUD bar.

## Build & Verify

```bash
npm install
npm test
node --check dist/mwi-pixel-world.user.js
```

`npm test` runs:
- `npm run typecheck` (`tsc --noEmit`)
- `npm run build` (`node build.mjs` -> `dist/mwi-pixel-world.user.js`)
- `npm run check:arch` (`0 ws.send`, `@require = 0`, `new MutationObserver <= 1`, `@version` sync)
- `npm run test:unit` (`node --test tests/*.test.mjs`)

## Local Preview

Open `preview/index.html` via any local static server (for example `npx serve .` or `python3 -m http.server 8080`) and navigate to `/preview/index.html` to test the Hugunn 9-slice skin and panoramic Pixel World overlay in a mocked Milky Way Idle DOM.

## Architecture

```text
src/
  core/
    selectors.ts      # Hash-resilient [class*="..."] DOM selectors
    state-mirror.ts   # Pure classifyActionCategory + read-only throttled poller
    storage.ts        # GM_getValue/GM_setValue with localStorage & memory fallback
  skin/
    hugunn-skin.ts    # Toggleable <style id="mwi-pw-skin-style">
  world/
    types.ts          # PixelWorldEngine / PixelWorldRenderer interface & zone metadata
    starter-canvas.ts # Wave 1 12fps 16-bit floating island starter canvas
    shell.ts          # Header toggle button, fullscreen/halfscreen overlay, HUD bar
  index.ts            # Userscript entrypoint
scripts/
  check-architecture.mjs
preview/
  index.html
tests/
  state-mirror.test.mjs
dist/
  mwi-pixel-world.user.js
```
