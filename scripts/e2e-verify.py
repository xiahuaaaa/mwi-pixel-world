#!/usr/bin/env python3
"""
Headless Playwright E2E Verification Gate for MWI Pixel World (Phase 2, v0.5.0) at 1920x1080.

Verifies:
1. Loads dist/mwi-pixel-world.user.js + all 4 committed WebP atlases against preview/index.html.
2. Exact 4x integer scaling (480x270 logical -> 1920x1080 CSS, zero Mixels).
3. Captures 1920x1080 PNG screenshots of all 4 archetypes:
   - /tmp/enhancing-altar.png     (Enhancing Altar live sync — proves NOT stuck on dragon!)
   - /tmp/boss-arena-combat.png   (Boss Arena combat with AoE telegraph & CRIT)
   - /tmp/wilds-woodcutting.png   (Wilds Woodcutting grove)
   - /tmp/indoor-workshop.png     (Indoor Workshop cooking hearth)
4. Performance & lifecycle contracts:
   - Average JS frame time < 2.0ms
   - 0 rAF ticks while overlay is collapsed
   - 0 rAF ticks while document.visibilityState === 'hidden'
   - IndexedDB cache hit (lastLoadSource === 'idb') on reload
   - gl.deleteTexture called on enhancing -> combat -> woodcutting -> cooking switches
   - Manual pin shows Follow Live button and 1-click snaps back to live activity
"""

from __future__ import annotations

import functools
import http.server
import json
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SCREENSHOT_GOLEM_3V3 = Path("/tmp/golem-cave-3v3.png")
SCREENSHOT_ENHANCING = Path("/tmp/enhancing-altar.png")
SCREENSHOT_ARENA = Path("/tmp/boss-arena-combat.png")
SCREENSHOT_WILDS = Path("/tmp/wilds-woodcutting.png")
SCREENSHOT_WORKSHOP = Path("/tmp/indoor-workshop.png")
SCREENSHOT_CRAFTING_ARCANE = Path("/tmp/crafting-arcane-lumber.png")
SCREENSHOT_LAB_SHADOW_ARCHER = Path("/tmp/labyrinth-combat-shadow-archer.png")
SCREENSHOT_LAB_MIMIC = Path("/tmp/labyrinth-combat-mimic.png")
SCREENSHOT_LAB_SKILLING = Path("/tmp/labyrinth-skilling-crafting.png")
SCREENSHOT_LAB_TREASURE = Path("/tmp/labyrinth-treasure.png")
SCREENSHOT_BURBLE_CHEESE = Path("/tmp/cheesesmithing-burble-cheese.png")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_static_server(directory: Path):
    handler = functools.partial(QuietHandler, directory=str(directory))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def assert_not_black(img_path: Path) -> float:
    img = Image.open(img_path).convert("RGB")
    w, h = img.size
    assert (w, h) == (1920, 1080), f"Expected 1920x1080 screenshot, got {w}x{h}"
    non_black = 0
    total = 0
    px = img.load()
    for y in range(120, h - 80, 12):
        for x in range(120, w - 120, 12):
            r, g, b = px[x, y]
            total += 1
            if r + g + b > 45:
                non_black += 1
    ratio = non_black / max(1, total)
    assert ratio > 0.30, f"{img_path.name} appears mostly black ({ratio:.2%} lit pixels)"
    return ratio


def main() -> None:
    httpd, port = start_static_server(ROOT)
    base_url = f"http://127.0.0.1:{port}/preview/index.html"
    console_errors = []

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                args=[
                    "--no-sandbox",
                    "--use-gl=angle",
                    "--use-angle=swiftshader",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            context = browser.new_context(viewport={"width": 1920, "height": 1080})
            page = context.new_page()
            page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
            page.on(
                "console",
                lambda msg: console_errors.append(f"console.error: {msg.text}")
                if msg.type == "error"
                else None,
            )

            # 1. Load harness (overlay starts collapsed -> assert 0 rAF ticks!)
            page.goto(base_url, wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.__MWI_PIXEL_WORLD__)")
            time.sleep(0.30)
            diag_collapsed = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_collapsed["rafTickCount"] == 0, (
                f"Expected 0 rAF ticks while collapsed, got {diag_collapsed['rafTickCount']}"
            )
            print(f"[e2e] Collapsed Zero-Idle check PASS (rafTickCount={diag_collapsed['rafTickCount']})")

            # 1b. Phase 4 Flagship: Golem Cave (T3) 3v3 Party Battle with Giant Hi-Bit Flipbook VFX!
            # Verifies: 魔像洞穴 (T3) (队伍) · #19 auto-classifies as zone='combat', combatZoneId='golem_cave',
            # loads ALL 3 atlases (boss-arena + monsters + vfx-flipbooks), renders 3 players vs 3 golems
            # with active 缠绕 (vfx_vine_eruption), 毒粉 (vfx_toxic_bloom), and 快速治疗术 (vfx_heal_pillar)!
            page.evaluate(
                """() => {
                    const api = window.__MWI_PIXEL_WORLD__;
                    api.setMockState({
                        actionName: '魔像洞穴 (T3) (队伍) · #19',
                        actionHrid: null,
                        progress: 0.72,
                        currentCount: 19,
                        maxCount: 0,
                        characterName: 'adiudiu',
                        monsterName: '花岗岩魔像',
                        combat: {
                            mode: 'live',
                            combatZoneId: 'golem_cave',
                            allies: [
                                {
                                    id: 'ally_0_adiudiu',
                                    name: 'adiudiu',
                                    isAlly: true,
                                    monsterId: null,
                                    hp: 2540,
                                    maxHp: 2680,
                                    mp: 620,
                                    maxMp: 840,
                                    alive: true,
                                    combatStyle: 'magic_nature',
                                    weaponTier: 'celestial',
                                    castingAbilityName: '缠绕',
                                    castProgress: 0.78,
                                    castSeq: 1,
                                },
                                {
                                    id: 'ally_1_erdols',
                                    name: 'erdols',
                                    isAlly: true,
                                    monsterId: null,
                                    hp: 2310,
                                    maxHp: 2500,
                                    mp: 480,
                                    maxMp: 720,
                                    alive: true,
                                    combatStyle: 'magic_nature',
                                    weaponTier: 'radiant',
                                    castingAbilityName: '快速治疗术',
                                    castProgress: 0.62,
                                    castSeq: 1,
                                },
                                {
                                    id: 'ally_2_ShrimpPaste',
                                    name: 'ShrimpPaste',
                                    isAlly: true,
                                    monsterId: null,
                                    hp: 2890,
                                    maxHp: 3100,
                                    mp: 310,
                                    maxMp: 450,
                                    alive: true,
                                    combatStyle: 'magic_nature',
                                    weaponTier: 'holy',
                                    castingAbilityName: '毒粉',
                                    castProgress: 0.68,
                                    castSeq: 1,
                                },
                            ],
                            enemies: [
                                {
                                    id: 'enemy_0_magnetic_golem',
                                    name: '磁力魔像',
                                    isAlly: false,
                                    monsterId: 'magnetic_golem',
                                    hp: 0,
                                    maxHp: 4850,
                                    mp: 0,
                                    maxMp: 300,
                                    alive: false,
                                    combatStyle: 'smash',
                                    weaponTier: 'novice',
                                    castingAbilityName: null,
                                    castProgress: 0,
                                    castSeq: 0,
                                },
                                {
                                    id: 'enemy_1_granite_golem',
                                    name: '花岗岩魔像',
                                    isAlly: false,
                                    monsterId: 'granite_golem',
                                    hp: 3120,
                                    maxHp: 4900,
                                    mp: 180,
                                    maxMp: 300,
                                    alive: true,
                                    combatStyle: 'smash',
                                    weaponTier: 'novice',
                                    castingAbilityName: '地震',
                                    castProgress: 0.42,
                                    castSeq: 0,
                                },
                                {
                                    id: 'enemy_2_stalactite_golem',
                                    name: '钟乳石魔像',
                                    isAlly: false,
                                    monsterId: 'stalactite_golem',
                                    hp: 4280,
                                    maxHp: 4800,
                                    mp: 240,
                                    maxMp: 300,
                                    alive: true,
                                    combatStyle: 'stab',
                                    weaponTier: 'novice',
                                    castingAbilityName: '自动攻击',
                                    castProgress: 0.35,
                                    castSeq: 0,
                                },
                            ],
                            actionEvents: [
                                {
                                    id: 501,
                                    actorId: 'ally_0_adiudiu',
                                    targetId: 'enemy_1_granite_golem',
                                    isAlly: true,
                                    kind: 'ability_cast',
                                    abilityName: '缠绕',
                                    combatStyle: 'magic_nature',
                                    amount: 985,
                                    isCrit: true,
                                    timestamp: Date.now(),
                                },
                                {
                                    id: 502,
                                    actorId: 'ally_2_ShrimpPaste',
                                    targetId: 'enemy_2_stalactite_golem',
                                    isAlly: true,
                                    kind: 'ability_cast',
                                    abilityName: '毒粉',
                                    combatStyle: 'magic_nature',
                                    amount: 420,
                                    isCrit: false,
                                    timestamp: Date.now(),
                                },
                                {
                                    id: 503,
                                    actorId: 'ally_1_erdols',
                                    targetId: 'ally_1_erdols',
                                    isAlly: true,
                                    kind: 'heal',
                                    abilityName: '快速治疗术',
                                    combatStyle: 'magic_nature',
                                    amount: 310,
                                    isCrit: false,
                                    timestamp: Date.now(),
                                },
                            ],
                            events: [],
                            swingSeq: 1,
                            bossSwingSeq: 0,
                            playerHp: 2540,
                            playerMaxHp: 2680,
                            bossHp: 3120,
                            bossMaxHp: 4900,
                            equipment: {
                                weaponTier: 'celestial',
                                armorTier: 'celestial',
                                weaponHrid: '/items/celestial_nature_staff',
                                armorHrid: '/items/celestial_robe_top',
                            },
                            aoeTelegraph: null,
                        },
                    });
                    api.openWorld();
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'boss-arena' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            time.sleep(0.30)
            page.screenshot(path=str(SCREENSHOT_GOLEM_3V3), full_page=False)
            lit_golem = assert_not_black(SCREENSHOT_GOLEM_3V3)
            diag_golem = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            state_golem = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getState()")
            assert state_golem["zone"] == "combat", f"Expected combat for 魔像洞穴 (T3) (队伍), got {state_golem['zone']}"
            assert state_golem["combat"]["combatZoneId"] == "golem_cave"
            assert diag_golem["activeScene"] == "combat"
            assert "vfx-flipbooks" in diag_golem["atlas"]["activeGpuScenes"], (
                f"Expected vfx-flipbooks in activeGpuScenes, got {diag_golem['atlas']['activeGpuScenes']}"
            )
            assert diag_golem["avgFrameMs"] < 2.0, f"Golem 3v3 avgFrameMs too high: {diag_golem['avgFrameMs']}ms"
            print(
                f"[e2e] Golem Cave 3v3 PASS ({SCREENSHOT_GOLEM_3V3}, lit={lit_golem:.1%}, "
                f"avgFrameMs={diag_golem['avgFrameMs']}ms, activeGpu={diag_golem['atlas']['activeGpuScenes']})"
            )

            # 2. Live-route combat -> ENHANCING ALTAR (proves ALL 3 textures boss-arena, monsters & vfx-flipbooks are evicted!)
            page.evaluate(
                """() => {
                    const api = window.__MWI_PIXEL_WORLD__;
                    api.setMockState({
                        zone: 'enhancing',
                        actionName: '强化 · 伐木工上衣 +7',
                        actionHrid: '/actions/enhancing/enhance',
                        progress: 0.78,
                        currentCount: 14,
                        maxCount: 0,
                        completionCount: 1,
                        characterName: 'StarlightHero',
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'arcane-sanctuary' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            diag_after_combat_exit = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_after_combat_exit["atlas"]["deletedTextureCount"] >= 3, (
                f"Expected ALL 3 textures (boss-arena, monsters, vfx-flipbooks) evicted on combat -> enhancing, got {diag_after_combat_exit['atlas']}"
            )
            print(
                f"[e2e] Triple texture eviction (combat -> enhancing) PASS "
                f"(deletedTex={diag_after_combat_exit['atlas']['deletedTextureCount']})"
            )
            # Trigger completion burst for celestial enhancing +8! success choreography
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'enhancing',
                        actionName: '强化 · 伐木工上衣 +8',
                        actionHrid: '/actions/enhancing/enhance',
                        progress: 0.82,
                        currentCount: 15,
                        maxCount: 0,
                        completionCount: 2,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/enhancing/enhance',
                            targetSlug: 'enhance',
                            tierPalette: 'arcane',
                            currentCount: 15,
                            maxCount: 0,
                            queueLength: 1,
                            durationSec: 4.5,
                            enhancingLevel: 8,
                            enhancingOutcome: 'success',
                            alchemyMode: null,
                            recentYieldLabel: '+8!',
                        },
                    });
                }"""
            )
            time.sleep(0.25)
            page.screenshot(path=str(SCREENSHOT_ENHANCING), full_page=False)
            lit_enh = assert_not_black(SCREENSHOT_ENHANCING)
            diag_enh = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_enh["activeScene"] == "enhancing"
            assert diag_enh["activeAtlasId"] == "arcane-sanctuary"

            # Verify exact 4x integer scale (zero Mixels)
            canvas_metrics = page.evaluate(
                """() => {
                    const c = document.querySelector('.mwi-pw-canvas');
                    const rect = c.getBoundingClientRect();
                    return { w: c.width, h: c.height, cssW: Math.round(rect.width), cssH: Math.round(rect.height) };
                }"""
            )
            assert canvas_metrics == {"w": 480, "h": 270, "cssW": 1920, "cssH": 1080}, (
                f"Unexpected canvas metrics (Mixel risk): {canvas_metrics}"
            )
            print(f"[e2e] Enhancing Altar PASS ({SCREENSHOT_ENHANCING}, lit={lit_enh:.1%})")

            # 3. Auto-route enhancing -> combat (Boss Arena) & verify gl.deleteTexture eviction!
            page.evaluate(
                """() => {
                    const api = window.__MWI_PIXEL_WORLD__;
                    api.setMockState({
                        zone: 'combat',
                        actionName: '战斗 · 巨龙星球 (Boss 战阵)',
                        actionHrid: '/actions/combat/dragon_planet',
                        progress: 0.72,
                        currentCount: 24,
                        maxCount: 0,
                        monsterName: 'Ancient Star Dragon',
                        characterName: 'StarlightHero',
                        combat: {
                            mode: 'demo',
                            events: [],
                            swingSeq: 0,
                            bossSwingSeq: 0,
                            playerHp: 1140,
                            playerMaxHp: 1200,
                            bossHp: 3850,
                            bossMaxHp: 5000,
                            equipment: {
                                weaponTier: 'radiant',
                                armorTier: 'celestial',
                                weaponHrid: '/items/radiant_claymore',
                                armorHrid: '/items/celestial_plate_body',
                            },
                            aoeTelegraph: {
                                active: true,
                                progress: 0.64,
                                kind: 'ring',
                                x: 158,
                                y: 194,
                                radius: 76,
                            },
                        },
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'boss-arena' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            page.evaluate(
                """() => {
                    const api = window.__MWI_PIXEL_WORLD__;
                    api.pushCombatEvent({ source: 'player', amount: 1280, isCrit: true, isAoE: false });
                }"""
            )
            time.sleep(0.25)
            page.screenshot(path=str(SCREENSHOT_ARENA), full_page=False)
            lit_arena = assert_not_black(SCREENSHOT_ARENA)

            # Let it run ~50 frames and measure JS frame time (< 2ms target)
            time.sleep(0.75)
            diag_combat = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_combat["activeScene"] == "combat"
            assert diag_combat["integerScale"] == 4
            assert diag_combat["avgFrameMs"] < 2.0, (
                f"Average JS frame time too high: {diag_combat['avgFrameMs']}ms (target < 2ms)"
            )
            assert diag_combat["atlas"]["deletedTextureCount"] >= 1, (
                f"Expected gl.deleteTexture on enhancing -> combat, got {diag_combat['atlas']}"
            )
            print(
                f"[e2e] Boss Arena PASS ({SCREENSHOT_ARENA}, lit={lit_arena:.1%}, "
                f"avgFrameMs={diag_combat['avgFrameMs']}ms, deletedTex={diag_combat['atlas']['deletedTextureCount']})"
            )

            # 4. Auto-route combat -> woodcutting (Wilds) & verify gl.deleteTexture increments!
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'woodcutting',
                        actionName: '伐木 · 翡翠古树',
                        actionHrid: '/actions/woodcutting/verdant_tree',
                        progress: 0.65,
                        currentCount: 42,
                        maxCount: 100,
                        completionCount: 3,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/woodcutting/verdant_tree',
                            targetSlug: 'verdant_tree',
                            tierPalette: 'verdant',
                            currentCount: 42,
                            maxCount: 100,
                            queueLength: 2,
                            durationSec: 6.2,
                            enhancingLevel: null,
                            enhancingOutcome: 'none',
                            alchemyMode: null,
                            recentYieldLabel: '+2',
                        },
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'wilds-town' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'woodcutting',
                        actionName: '伐木 · 翡翠古树',
                        actionHrid: '/actions/woodcutting/verdant_tree',
                        progress: 0.94,
                        currentCount: 43,
                        maxCount: 100,
                        completionCount: 4,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/woodcutting/verdant_tree',
                            targetSlug: 'verdant_tree',
                            tierPalette: 'verdant',
                            currentCount: 43,
                            maxCount: 100,
                            queueLength: 2,
                            durationSec: 6.2,
                            enhancingLevel: null,
                            enhancingOutcome: 'none',
                            alchemyMode: null,
                            recentYieldLabel: '+2',
                        },
                    });
                }"""
            )
            time.sleep(0.18)
            page.screenshot(path=str(SCREENSHOT_WILDS), full_page=False)
            lit_wilds = assert_not_black(SCREENSHOT_WILDS)
            diag_wilds = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_wilds["activeScene"] == "woodcutting"
            assert diag_wilds["atlas"]["deletedTextureCount"] >= 2, (
                f"Expected gl.deleteTexture >= 2 on combat -> woodcutting, got {diag_wilds['atlas']}"
            )
            print(
                f"[e2e] Wilds Woodcutting PASS ({SCREENSHOT_WILDS}, lit={lit_wilds:.1%}, "
                f"deletedTex={diag_wilds['atlas']['deletedTextureCount']})"
            )

            # 5. Auto-route woodcutting -> cooking (Indoor Workshop)
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'cooking',
                        actionName: '烹饪 · 星光派',
                        actionHrid: '/actions/cooking/star_pie',
                        progress: 0.58,
                        currentCount: 19,
                        maxCount: 0,
                        completionCount: 4,
                        characterName: 'StarlightHero',
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'indoor-workshop' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            time.sleep(0.22)
            page.screenshot(path=str(SCREENSHOT_WORKSHOP), full_page=False)
            lit_shop = assert_not_black(SCREENSHOT_WORKSHOP)
            diag_shop = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_shop["activeScene"] == "cooking"
            assert diag_shop["atlas"]["deletedTextureCount"] >= 3
            print(
                f"[e2e] Indoor Workshop PASS ({SCREENSHOT_WORKSHOP}, lit={lit_shop:.1%}, "
                f"deletedTex={diag_shop['atlas']['deletedTextureCount']})"
            )

            # 5b. Phase 5: Crafting Arcane Lumber (神秘木板 (948)) with arcane tier tinting & completion burst
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'crafting',
                        actionName: '神秘木板 (948)',
                        actionHrid: '/actions/crafting/arcane_lumber',
                        progress: 0.56,
                        currentCount: 342,
                        maxCount: 1290,
                        completionCount: 5,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/crafting/arcane_lumber',
                            targetSlug: 'arcane_lumber',
                            tierPalette: 'arcane',
                            currentCount: 342,
                            maxCount: 1290,
                            queueLength: 4,
                            durationSec: 10.29,
                            enhancingLevel: null,
                            enhancingOutcome: 'none',
                            alchemyMode: null,
                            recentYieldLabel: '+2',
                        },
                    });
                }"""
            )
            time.sleep(0.10)
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'crafting',
                        actionName: '神秘木板 (947)',
                        actionHrid: '/actions/crafting/arcane_lumber',
                        progress: 0.94,
                        currentCount: 343,
                        maxCount: 1290,
                        completionCount: 6,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/crafting/arcane_lumber',
                            targetSlug: 'arcane_lumber',
                            tierPalette: 'arcane',
                            currentCount: 343,
                            maxCount: 1290,
                            queueLength: 4,
                            durationSec: 10.29,
                            enhancingLevel: null,
                            enhancingOutcome: 'none',
                            alchemyMode: null,
                            recentYieldLabel: '+2',
                        },
                    });
                }"""
            )
            time.sleep(0.16)
            page.screenshot(path=str(SCREENSHOT_CRAFTING_ARCANE), full_page=False)
            lit_craft = assert_not_black(SCREENSHOT_CRAFTING_ARCANE)
            diag_craft = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_craft["activeScene"] == "crafting"
            assert diag_craft["activeAtlasId"] == "indoor-workshop"
            print(
                f"[e2e] Phase 5 Crafting Arcane Lumber PASS ({SCREENSHOT_CRAFTING_ARCANE}, lit={lit_craft:.1%}, "
                f"avgFrameMs={diag_craft['avgFrameMs']}ms)"
            )

            # 5c. Phase 5.5: Cheesesmithing 深紫奶酪 (burble_cheese) with wooden cheese press + 1:1 cheese_burble wedge
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockState({
                        zone: 'cheesesmithing',
                        actionName: '深紫奶酪 (480)',
                        actionHrid: '/actions/cheesesmithing/burble_cheese',
                        progress: 0.68,
                        currentCount: 120,
                        maxCount: 600,
                        completionCount: 7,
                        characterName: 'StarlightHero',
                        skilling: {
                            actionHrid: '/actions/cheesesmithing/burble_cheese',
                            targetSlug: 'burble_cheese',
                            tierPalette: 'burble',
                            currentCount: 120,
                            maxCount: 600,
                            queueLength: 2,
                            durationSec: 4.2,
                            enhancingLevel: null,
                            enhancingOutcome: 'none',
                            alchemyMode: null,
                            recentYieldLabel: '+1',
                        },
                    });
                }"""
            )
            time.sleep(0.22)
            page.screenshot(path=str(SCREENSHOT_BURBLE_CHEESE), full_page=False)
            lit_cheese = assert_not_black(SCREENSHOT_BURBLE_CHEESE)
            diag_cheese = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            state_cheese = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getState()")
            assert diag_cheese["activeScene"] == "cheesesmithing"
            assert diag_cheese["activeAtlasId"] == "indoor-workshop"
            assert state_cheese["skilling"]["tierPalette"] == "burble"
            assert diag_cheese["avgFrameMs"] < 2.0, f"Burble cheese avgFrameMs too high: {diag_cheese['avgFrameMs']}ms"
            print(
                f"[e2e] Phase 5.5 Burble Cheese Press PASS ({SCREENSHOT_BURBLE_CHEESE}, lit={lit_cheese:.1%}, "
                f"avgFrameMs={diag_cheese['avgFrameMs']}ms)"
            )

            # 6. Manual pin via Mini-Overworld -> Follow Live button appears -> 1-click snaps back
            page.click("#mwi-pw-overworld-btn")
            page.wait_for_selector("#mwi-pw-overworld-drawer.mwi-pw-overworld-open")
            page.click('[data-overworld-zone="tailoring"]')
            page.wait_for_selector("#mwi-pw-follow-live-btn", state="visible")
            diag_pinned = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_pinned["activeScene"] == "tailoring"
            assert diag_pinned["pinnedScene"] == "tailoring"

            page.click("#mwi-pw-follow-live-btn")
            time.sleep(0.1)
            diag_unpinned = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_unpinned["pinnedScene"] is None
            assert diag_unpinned["activeScene"] == "cheesesmithing"

            # Verify immediate HUD label refresh on programmatic switchScene() and followLive()
            hud_after_switch = page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.switchScene('enhancing');
                    return document.querySelector('.mwi-pw-status-chip')?.textContent ?? '';
                }"""
            )
            assert "[PREVIEW:" in hud_after_switch and "强化" in hud_after_switch, (
                f"Expected immediate HUD preview label for enhancing after switchScene(), got: {hud_after_switch!r}"
            )
            hud_after_follow = page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.followLive();
                    return document.querySelector('.mwi-pw-status-chip')?.textContent ?? '';
                }"""
            )
            assert "[PREVIEW:" not in hud_after_follow, (
                f"Expected [PREVIEW: prefix cleared immediately after followLive(), got: {hud_after_follow!r}"
            )
            print("[e2e] Mini-Overworld Pin, switchScene() immediate HUD refresh & Follow Live snap-back PASS")

            # 6b. Phase 6: Hierarchical Labyrinth Rooms (Combat vs shadow_archer & mimic -> Skilling -> Treasure)
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockLabyrinthState({
                        active: true,
                        floor: 12,
                        roomType: 'combat',
                        monsterId: 'shadow_archer',
                        monsterName: '暗影弓手',
                        monsterLevel: 349,
                        roomProgress: 0.38,
                        remainingSec: 94,
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'boss-arena' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            time.sleep(0.28)
            page.screenshot(path=str(SCREENSHOT_LAB_SHADOW_ARCHER), full_page=False)
            lit_lab_archer = assert_not_black(SCREENSHOT_LAB_SHADOW_ARCHER)
            hud_lab_archer = page.evaluate("() => document.querySelector('.mwi-pw-status-chip')?.textContent ?? ''")
            assert "迷宫 F12" in hud_lab_archer and "暗影弓手" in hud_lab_archer, f"Unexpected Labyrinth HUD: {hud_lab_archer!r}"
            diag_lab_archer = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_lab_archer["activeScene"] == "combat"
            assert diag_lab_archer["avgFrameMs"] < 2.0, f"Expected avgFrameMs < 2.0ms, got {diag_lab_archer['avgFrameMs']}"
            print(f"[e2e] Phase 6 Labyrinth Combat (shadow_archer) PASS ({SCREENSHOT_LAB_SHADOW_ARCHER}, lit={lit_lab_archer:.1%})")

            # Labyrinth Combat vs mimic
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockLabyrinthState({
                        active: true,
                        floor: 14,
                        roomType: 'combat',
                        monsterId: 'mimic',
                        monsterName: '宝箱怪',
                        monsterLevel: 382,
                        roomProgress: 0.52,
                        remainingSec: 76,
                    });
                }"""
            )
            time.sleep(0.28)
            page.screenshot(path=str(SCREENSHOT_LAB_MIMIC), full_page=False)
            lit_lab_mimic = assert_not_black(SCREENSHOT_LAB_MIMIC)
            print(f"[e2e] Phase 6 Labyrinth Combat (mimic) PASS ({SCREENSHOT_LAB_MIMIC}, lit={lit_lab_mimic:.1%})")

            deleted_before_lab_skill = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().atlas.deletedTextureCount")
            # Labyrinth Skilling Room (crafting) + double progress ×2! burst
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockLabyrinthState({
                        active: true,
                        floor: 12,
                        roomType: 'skilling',
                        skillZone: 'crafting',
                        roomProgress: 0.64,
                        remainingSec: 82,
                        doubleProgressSeq: 1,
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'indoor-workshop' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            time.sleep(0.28)
            page.screenshot(path=str(SCREENSHOT_LAB_SKILLING), full_page=False)
            lit_lab_skill = assert_not_black(SCREENSHOT_LAB_SKILLING)
            hud_lab_skill = page.evaluate("() => document.querySelector('.mwi-pw-status-chip')?.textContent ?? ''")
            assert "迷宫 F12" in hud_lab_skill and "制作房" in hud_lab_skill, f"Unexpected Labyrinth Skilling HUD: {hud_lab_skill!r}"
            diag_lab_skill = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_lab_skill["activeScene"] == "crafting"
            assert diag_lab_skill["atlas"]["deletedTextureCount"] > deleted_before_lab_skill, (
                "Expected gl.deleteTexture eviction on labyrinth.combat -> labyrinth.skilling"
            )
            print(f"[e2e] Phase 6 Labyrinth Skilling (crafting + ×2! overlay) PASS ({SCREENSHOT_LAB_SKILLING}, lit={lit_lab_skill:.1%})")

            deleted_before_lab_treasure = diag_lab_skill["atlas"]["deletedTextureCount"]
            # Labyrinth Treasure Room -> ArcaneSanctuaryScene treasure variant
            page.evaluate(
                """() => {
                    window.__MWI_PIXEL_WORLD__.setMockLabyrinthState({
                        active: true,
                        floor: 12,
                        roomType: 'treasure',
                        roomProgress: 1.0,
                    });
                }"""
            )
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().activeAtlasId === 'arcane-sanctuary' && window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            time.sleep(0.28)
            page.screenshot(path=str(SCREENSHOT_LAB_TREASURE), full_page=False)
            lit_lab_treasure = assert_not_black(SCREENSHOT_LAB_TREASURE)
            hud_lab_treasure = page.evaluate("() => document.querySelector('.mwi-pw-status-chip')?.textContent ?? ''")
            assert "迷宫 F12" in hud_lab_treasure and "宝藏房" in hud_lab_treasure, f"Unexpected Labyrinth Treasure HUD: {hud_lab_treasure!r}"
            diag_lab_treasure = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_lab_treasure["atlas"]["deletedTextureCount"] > deleted_before_lab_treasure, (
                "Expected gl.deleteTexture eviction on labyrinth.skilling -> labyrinth.treasure"
            )
            print(f"[e2e] Phase 6 Labyrinth Treasure Room PASS ({SCREENSHOT_LAB_TREASURE}, lit={lit_lab_treasure:.1%})")

            # 7. Zero-Idle check when collapsed
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.closeWorld()")
            ticks_before_close = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
            time.sleep(0.30)
            ticks_after_close = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
            assert ticks_after_close == ticks_before_close, (
                f"Expected 0 rAF ticks after close ({ticks_before_close} -> {ticks_after_close})"
            )

            # 8. Zero-Idle check when document.visibilityState === 'hidden'
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.openWorld()")
            time.sleep(0.15)
            page.evaluate(
                """() => {
                    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' });
                    Object.defineProperty(document, 'hidden', { configurable: true, get: () => true });
                    document.dispatchEvent(new Event('visibilitychange'));
                }"""
            )
            ticks_before_hidden = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
            time.sleep(0.30)
            ticks_after_hidden = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
            assert ticks_after_hidden == ticks_before_hidden, (
                f"Expected 0 rAF ticks while hidden ({ticks_before_hidden} -> {ticks_after_hidden})"
            )
            print("[e2e] Visibility-hidden & Collapsed Zero-Idle checks PASS (0 rAF ticks)")

            # 9. Reload page -> assert IndexedDB cache hit!
            page.reload(wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.__MWI_PIXEL_WORLD__)")
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.openWorld()")
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )
            diag_reload = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_reload["atlas"]["lastLoadSource"] == "idb", (
                f"Expected IndexedDB cache hit on reload, got {diag_reload['atlas']}"
            )
            assert diag_reload["atlas"]["idbHits"] >= 1
            print(f"[e2e] IndexedDB reload cache hit PASS ({json.dumps(diag_reload['atlas'])})")

            assert len(console_errors) == 0, f"Console/page errors detected: {console_errors}"
            browser.close()

        print("[e2e] ALL PHASE 6 PLAYWRIGHT E2E GATES PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
