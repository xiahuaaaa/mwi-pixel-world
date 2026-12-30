# MWI · Bifrost（彩虹桥 · 像素世界）

> **Milky Way Idle（银河奶牛放置）高精 Hi-Bit 实时像素世界插件 · `MWI · Hugunn` 姐妹套件**
>
> **Hi-Bit WebGL2 live pixel world for Milky Way Idle — sister suite to `MWI · Hugunn`.**

[中文介绍](#中文介绍) · [English](#english) · [安装 / Install](#安装与使用) · [安全与性能](#架构性能与只读安全保证)

---

## 中文介绍

在北欧神话中，**Hugunn（胡金）**是奥丁洞察万物的渡鸦，而 **Bifrost（彩虹桥）**则连接神域与现实。作为 **MWI · Hugunn** 的官方姐妹套件，**MWI · Bifrost** 将你在《银河奶牛放置》中的每一次采集、锻造、强化、迷宫探索与 Boss 激战，1:1 实时投影为一座鲜活的 16/32-bit Hi-Bit 像素世界——同时保持原生界面 100% 干净无侵入。

两款插件完全解耦，**既可独立安装，也可无缝共存**。

### 核心特性

- **100% 零侵入原生 UI**
  - 不修改、不覆盖任何 Milky Way Idle 原生样式与布局。
  - 仅在顶栏挂载精致的胶囊控制组，支持**顶部氛围横幅（Ambient Banner）**、**半屏 / 全屏舞台**（双击横幅空白区域即可快速展开）、透明度循环切换与紧凑 HUD。
- **全 13 项技能 + 迷宫 + 空闲 1:1 实时同步**
  - 告别低像素拥挤小岛，采用**按技能切换的独立高精全屏场景 + 迷你大地图（Mini-Overworld）**架构：
    - **采集与生产**：挤奶（神圣牧场）、采摘（星光花圃）、伐木（远古林地）、奶酪锻造、制作、裁缝、烹饪、冲泡、炼金、强化——配备精细工坊设施与 5 套专属技能动作编排。
    - **战斗与探索**：Boss 战阵（支持实时角色/怪物血条、蓝条与施法条、暴击顿帧 Hitstop、粒子特效与 115 种怪物图集）、迷宫探索（Labyrinth 实时房间与状态）、银河交易所与空闲广场。
    - **迷你大地图**：随时一键预览或固定切换任意场景，亦可一键切回跟随实时角色状态。
- **Hi-Bit 48×64 预烘焙纸娃娃 & 8 层装备同步**
  - 预烘焙 48×64 像素勇者图集 + 3 阶色阶着色（3-Stop Color-Ramp）。
  - 运行时自动将游戏内 SVG 装备图标像素化，通过 8 层纸娃娃实时映射你的主手武器、护甲与外观配装。

### 安装与使用

支持站点：`www.milkywayidle.com`、`test.milkywayidle.com`、`www.milkywayidlecn.com`、`test.milkywayidlecn.com`

1. 安装浏览器脚本管理器：[Tampermonkey](https://www.tampermonkey.net/) 或 [Violentmonkey](https://violentmonkey.github.io/)。
2. 选择以下任一渠道安装 **MWI · Bifrost**：
   - **GreasyFork（油叉）**：在 GreasyFork 搜索 **`MWI · Bifrost`** 安装官方发布版（源码完全未压缩/未混淆，符合油叉审核规范）。
   - **GitHub Raw 直装**：[`dist/mwi-pixel-world.user.js`](https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/dist/mwi-pixel-world.user.js)
   - **jsDelivr CDN 直装**：[`dist/mwi-pixel-world.user.js`](https://cdn.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/dist/mwi-pixel-world.user.js)
3. 刷新游戏页面，点击顶栏像素世界胶囊即可开启 / 切换氛围横幅、全屏舞台与迷你大地图。

### 架构、性能与只读安全保证

严格遵循 **MWI · Hugunn 四大工程原则**（高性能、低耦合、单一职责精简模块、轻量运行时）：

| 维度 | 工程保证 |
| :--- | :--- |
| **绝对只读安全** | **`0 ws.send`**、零模拟点击、零修改游戏协议与 DOM 逻辑；仅只读镜像 React Fiber / `gameCore.state`（带 DOM 降级）。 |
| **零重型依赖** | **`@require = 0`**，不引入 PixiJS / Phaser / Three.js；自研原生 WebGL2 实例化精灵批处理器（带 Canvas2D 降级）。 |
| **极致低占用** | 目标 `< 2ms` JS 帧预算；折叠或页面隐藏时立即停止 `requestAnimationFrame`（0 空转）；切换场景主动释放非活跃 GPU 纹理。 |
| **轻量网络与存储** | WebP 精灵图集按需远程加载并缓存至 IndexedDB；`GM_setValue < 30 KB` 硬上限；`MutationObserver <= 1`。 |
| **最小权限透明** | 禁用 `@connect *` 通配权限（仅白名单 `raw.githubusercontent.com` 与 `cdn.jsdelivr.net`）；MIT 开源协议，发布产物未压缩/未混淆，100% 可审计。 |

---

## English

In Norse mythology, **Hugunn** is Odin's raven of thought and insight, while **Bifrost** is the shimmering rainbow bridge linking realms. As the official sister suite to **MWI · Hugunn**, **MWI · Bifrost** mirrors your live *Milky Way Idle* journey—every gathering swing, workshop craft, enhancement, labyrinth run, and boss battle—into a crisp 16/32-bit Hi-Bit pixel world, while leaving the native MWI interface 100% untouched.

Both userscripts are fully decoupled: install **MWI · Bifrost** standalone or run it seamlessly alongside **MWI · Hugunn**.

### Key Features

- **100% Untouched Native MWI UI**
  - Zero invasive CSS skinning or DOM restyling.
  - Mounts a compact unified capsule group in the header with **Ambient Banner**, **Halfscreen / Fullscreen Stage** (double-click empty banner stage to expand), opacity presets, and compact HUD toggles.
- **1:1 Live Sync Across All 13 Skills, Labyrinth & Idle**
  - Per-skill full-screen Hi-Bit dioramas paired with a **Mini-Overworld** quick navigator:
    - **Gathering & Production**: Milking, Foraging, Woodcutting, Cheesesmithing, Crafting, Tailoring, Cooking, Brewing, Alchemy, and Enhancing—complete with detailed workshop stations and 5 skill choreographies.
    - **Combat & Exploration**: Boss Arena (live HP/MP/cast bars below actor feet, crit hitstop, flipbook VFX, and 115-monster atlas), Labyrinth telemetry, Marketplace, and Idle plaza.
- **Hi-Bit 48×64 Pre-Baked Paper-Doll & 8-Layer Gear Sync**
  - Pre-baked 48×64 hero sprites with 3-stop color-ramp equipment shading and runtime SVG-to-pixel item atlas rendering reflecting your real equipped weapon and armor.

### Installation

Supported domains: `www.milkywayidle.com`, `test.milkywayidle.com`, `www.milkywayidlecn.com`, `test.milkywayidlecn.com`

1. Install [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/).
2. Install **MWI · Bifrost** from any official source:
   - **GreasyFork**: Search **`MWI · Bifrost`** on GreasyFork (unminified, human-readable bundle compliant with GreasyFork policy).
   - **GitHub Raw**: [`dist/mwi-pixel-world.user.js`](https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/dist/mwi-pixel-world.user.js)
   - **jsDelivr CDN**: [`dist/mwi-pixel-world.user.js`](https://cdn.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/dist/mwi-pixel-world.user.js)
3. Reload Milky Way Idle and use the header capsule to toggle the Ambient Banner, Fullscreen Stage, or Mini-Overworld.

### Performance & Read-Only Safety Guarantees

Built on the four **MWI · Hugunn** engineering tenets (high performance, low coupling, lean single-responsibility modules, lightweight runtime):

- **Strictly Read-Only**: `0 ws.send`, zero synthetic clicks, zero game-state mutation. Passive state mirroring from React Fiber / `gameCore.state` with DOM fallback.
- **Zero External Runtime Dependencies**: `@require = 0`. Native WebGL2 instanced sprite batcher (with Canvas2D fallback)—no PixiJS, Phaser, or Three.js.
- **Zero Idle Overhead**: Halts `requestAnimationFrame` immediately when collapsed or backgrounded; `< 2ms` JS frame budget; explicit GPU texture eviction on scene switch.
- **Lean Caching & Minimal Permissions**: On-demand remote WebP texture atlases cached in IndexedDB, `GM_setValue < 30 KB` guard, `MutationObserver <= 1`, no wildcard `@connect *` (strictly `raw.githubusercontent.com` & `cdn.jsdelivr.net`).
- **Open & Auditable**: MIT licensed, unminified & unobfuscated userscript bundle.

---

## Development & Verification

```bash
npm install
npm test
npm run build
node --check dist/mwi-pixel-world.user.js
```

`npm test` runs:
- `npm run typecheck` (`tsc --noEmit`)
- `npm run build` (`node build.mjs` -> `dist/mwi-pixel-world.user.js`)
- `npm run check:arch` (`0 ws.send`, `@require = 0`, `MutationObserver <= 1`, no `@connect *`, `@license` present, `@version` sync, `<= 480 KB` unminified bundle budget)
- `npm run test:unit` (`node --test tests/*.test.mjs`)

## License

[MIT](https://github.com/xiahuaaaa/mwi-pixel-world) © adudu
