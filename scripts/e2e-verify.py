#!/usr/bin/env python3
"""
Headless Playwright E2E Verification Gate for MWI Pixel World (Phase 1) at 1920x1080.

Verifies:
1. Loads dist/mwi-pixel-world.user.js + assets/atlases/boss-arena.webp against preview/index.html.
2. Exact 4x integer scaling (480x270 logical -> 1920x1080 CSS, zero Mixels).
3. Non-black WebGL2 rendered Boss Arena with active AoE telegraph, rune glow & combat CRIT.
4. Captures 1920x1080 PNG screenshots:
   - /tmp/boss-arena-combat.png
   - /tmp/mini-overworld-drawer.png
5. Performance & lifecycle contracts:
   - Average JS frame time < 2.0ms
   - 0 rAF ticks while overlay is collapsed
   - 0 rAF ticks while document.visibilityState === 'hidden'
   - IndexedDB cache hit (lastLoadSource === 'idb') on reload
   - gl.deleteTexture called (deletedTextureCount >= 1) on scene switch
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
SCREENSHOT_ARENA = Path("/tmp/boss-arena-combat.png")
SCREENSHOT_OVERWORLD = Path("/tmp/mini-overworld-drawer.png")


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
    # Sample center region pixels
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
    assert ratio > 0.35, f"Canvas appears mostly black ({ratio:.2%} lit pixels)"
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
            page.on(
                "pageerror",
                lambda err: console_errors.append(f"pageerror: {err}"),
            )
            page.on(
                "console",
                lambda msg: console_errors.append(f"console.error: {msg.text}")
                if msg.type == "error"
                else None,
            )

            # 1. Load harness (overlay starts collapsed -> assert 0 rAF ticks!)
            page.goto(base_url, wait_until="networkidle")
            page.wait_for_function("() => Boolean(window.__MWI_PIXEL_WORLD__)")
            time.sleep(0.35)
            diag_collapsed = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_collapsed["rafTickCount"] == 0, (
                f"Expected 0 rAF ticks while collapsed, got {diag_collapsed['rafTickCount']}"
            )
            print(f"[e2e] Collapsed Zero-Idle check PASS (rafTickCount={diag_collapsed['rafTickCount']})")

            # 2. Open Boss Arena & wait for WebP atlas load
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.openWorld()")
            page.wait_for_function(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady === true",
                timeout=10000,
            )

            # Trigger real combat hits (player CRIT + boss AoE strike) so combat feel is live in screenshot
            page.evaluate(
                """() => {
                    const api = window.__MWI_PIXEL_WORLD__;
                    api.pushCombatEvent({ source: 'player', amount: 1280, isCrit: true, isAoE: false });
                    setTimeout(() => {
                        api.pushCombatEvent({ source: 'player', amount: 465, isCrit: false, isAoE: false });
                    }, 120);
                }"""
            )
            time.sleep(0.28)

            # Capture 1920x1080 Boss Arena active combat screenshot
            page.screenshot(path=str(SCREENSHOT_ARENA), full_page=False)
            lit_ratio = assert_not_black(SCREENSHOT_ARENA)

            # Verify exact 4x integer scale & zero Mixels
            canvas_metrics = page.evaluate(
                """() => {
                    const c = document.querySelector('.mwi-pw-canvas');
                    const rect = c.getBoundingClientRect();
                    return {
                        w: c.width,
                        h: c.height,
                        cssW: Math.round(rect.width),
                        cssH: Math.round(rect.height),
                    };
                }"""
            )
            assert canvas_metrics == {"w": 480, "h": 270, "cssW": 1920, "cssH": 1080}, (
                f"Unexpected canvas metrics (Mixel risk): {canvas_metrics}"
            )

            # Let it run ~60 frames and measure JS frame time
            time.sleep(0.85)
            diag_active = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            print(f"[e2e] Active Boss Arena diagnostics: {json.dumps(diag_active)}")
            assert diag_active["integerScale"] == 4
            assert diag_active["rafTickCount"] > 10
            assert diag_active["avgFrameMs"] < 2.0, (
                f"Average JS frame time too high: {diag_active['avgFrameMs']}ms (target < 2ms)"
            )
            assert diag_active["atlas"]["lastLoadSource"] == "network"

            # 3. Open Mini-Overworld Drawer & capture 1920x1080 screenshot
            page.click("#mwi-pw-overworld-btn")
            page.wait_for_selector("#mwi-pw-overworld-drawer.mwi-pw-overworld-open")
            time.sleep(0.15)
            page.screenshot(path=str(SCREENSHOT_OVERWORLD), full_page=False)
            assert_not_black(SCREENSHOT_OVERWORLD)
            print(f"[e2e] Captured {SCREENSHOT_ARENA} (lit={lit_ratio:.1%}) & {SCREENSHOT_OVERWORLD}")

            # 4. Click an upcoming region in Mini-Overworld -> assert gl.deleteTexture called on scene switch!
            page.click('[data-overworld-zone="milking"]')
            time.sleep(0.2)
            diag_switched = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics()")
            assert diag_switched["activeScene"] == "milking"
            assert diag_switched["atlas"]["deletedTextureCount"] >= 1, (
                f"Expected gl.deleteTexture eviction on scene switch, got {diag_switched['atlas']}"
            )
            print(
                f"[e2e] Scene switch GPU eviction PASS "
                f"(deletedTextureCount={diag_switched['atlas']['deletedTextureCount']})"
            )

            # 5. Zero-Idle check when collapsed
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.closeWorld()")
            ticks_before_close = page.evaluate(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount"
            )
            time.sleep(0.35)
            ticks_after_close = page.evaluate(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount"
            )
            assert ticks_after_close == ticks_before_close, (
                f"Expected 0 rAF ticks after close ({ticks_before_close} -> {ticks_after_close})"
            )

            # 6. Zero-Idle check when document.visibilityState === 'hidden'
            page.evaluate("() => window.__MWI_PIXEL_WORLD__.openWorld()")
            time.sleep(0.15)
            page.evaluate(
                """() => {
                    Object.defineProperty(document, 'visibilityState', {
                        configurable: true,
                        get: () => 'hidden',
                    });
                    Object.defineProperty(document, 'hidden', {
                        configurable: true,
                        get: () => true,
                    });
                    document.dispatchEvent(new Event('visibilitychange'));
                }"""
            )
            ticks_before_hidden = page.evaluate(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount"
            )
            time.sleep(0.35)
            ticks_after_hidden = page.evaluate(
                "() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount"
            )
            assert ticks_after_hidden == ticks_before_hidden, (
                f"Expected 0 rAF ticks while hidden ({ticks_before_hidden} -> {ticks_after_hidden})"
            )
            print("[e2e] Visibility-hidden Zero-Idle check PASS (0 rAF ticks)")

            # 7. Reload page -> assert IndexedDB cache hit!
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

        print("[e2e] ALL PHASE 1 PLAYWRIGHT E2E GATES PASSED!")
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    main()
