# MWI · Pixel World (v0.3.0)

Standalone, strictly read-only Tampermonkey userscript for **Milky Way Idle** (`milkywayidle.com` & `test.milkywayidle.com`).

## Highlights (v0.3.0)

1. **Zero Invasive Skinning** — The original Milky Way Idle interface remains 100% untouched. Only a clean `✦ 像素世界` toggle button in the header and the fullscreen/halfscreen Pixel World overlay are mounted.
2. **Crisp `640×360` High-Detail Pixel Art + Native-Res Overlays** (`src/world/`) — Upgraded to classic 16:9 Stardew/Celeste pixel density (`640×360`, exact 3× integer scale at 1080p, 4× at 1440p) with `devicePixelRatio`-aware nearest-neighbor scaling (`imageSmoothingEnabled = false`) and razor-sharp native-resolution zone labels, tooltips, floating `+XP`/combat numbers, and live action HUD.
3. **1:1 Live MWI Action & Monster Sync** (`src/core/state-mirror.ts`) — Strictly `0 ws.send`, zero synthetic clicks. Inspects React Fiber / `gameCore.state` (`characterActions[0]`, `currentCount`, `maxCount`, `primaryItemHash`, active monster) with DOM fallback, mapping **all 13 MWI skills/activities + Idle 1:1** to distinct island workstations and character tool animations:
   - `milking` (神圣牧场), `foraging` (星光花圃), `woodcutting` (远古林地),
   - `cheesesmithing` (奶酪铁砧), `crafting` (制作工台), `tailoring` (缝纫纺车), `cooking` (像素灶台), `brewing` (冲泡茶炉), `alchemy` (炼金坩埚), `enhancing` (强化祭坛),
   - `combat` (星座战阵), `labyrinth` (迷宫石门), `market` (银河交易所), `idle` (星光广场).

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

Open `preview/index.html` via any local static server (for example `python3 -m http.server 8080`) and navigate to `/preview/index.html` to test the un-skinned native MWI page and panoramic `640×360` Pixel World overlay across all 13 skills + idle.
