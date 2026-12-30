#!/usr/bin/env python3
"""
Playwright E2E Verification for MWI Pixel World v0.10.0:
- Desktop Landscape (1920x1080):
  * Default 'banner' mode mounted inside Header_header with pointer-events: none, opacity ~0.70
  * Protective dark scrim layered above canvas, clean banner (no HUD / no DOM actor nameplates)
  * Exact 16:9 aspect ratio (zero stretch), horizontal edge-feather vignette
  * Native header button remains clickable through the underlay
  * Adaptive 18 FPS pacing in banner mode
  * Clicking compact 28x28 expand button switches to 'fullscreen' reusing the EXACT SAME <canvas> (===) at 60 FPS
  * Clicking minimize / pressing Esc returns to 'banner' with exact same <canvas>
  * Switching to 'off' yields strict 0 rAF ticks
- Mobile Portrait (430x932):
  * Compact 28x28 expand button (no oversized text block)
  * Zero horizontal overflow (scrollWidth <= clientWidth)
  * Non-stretched 16:9 pixel focal band centered on hero + target core
  * Native header controls unobstructed & clickable
  * One-tap expand to fullscreen and minimize back to banner (exact same <canvas>)
"""

from __future__ import annotations

import functools
import http.server
import socketserver
import threading
import time
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
SHOT_DESKTOP_BANNER = Path("/tmp/v010-desktop-banner.png")
SHOT_DESKTOP_FULL = Path("/tmp/v010-desktop-fullscreen.png")
SHOT_MOBILE_BANNER = Path("/tmp/v010-mobile-banner.png")
SHOT_MOBILE_FULL = Path("/tmp/v010-mobile-fullscreen.png")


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


def verify_desktop(browser, base_url: str) -> None:
    console_errors: list[str] = []
    context = browser.new_context(viewport={"width": 1920, "height": 1080})
    page = context.new_page()
    page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
    page.on(
        "console",
        lambda msg: console_errors.append(f"console.error: {msg.text}")
        if msg.type == "error"
        else None,
    )

    page.goto(base_url, wait_until="networkidle")
    page.wait_for_function("() => Boolean(window.__MWI_PIXEL_WORLD__)")
    page.wait_for_function("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady")
    time.sleep(0.35)

    # 1. Verify default 'banner' mode, underlay mount, pointer-events, opacity, feather, aspect ratio
    desktop_info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const header = document.querySelector('[class*="Header_header"]');
            const underlay = document.getElementById('mwi-pw-banner-underlay');
            const viewport = underlay?.querySelector('.mwi-pw-banner-viewport');
            const scrim = underlay?.querySelector('.mwi-pw-banner-scrim');
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const btn = document.getElementById('mwi-pw-toggle-btn');
            const overlay = document.getElementById('mwi-pw-overlay');
            const combatLabels = document.querySelector('.mwi-pw-combat-labels');
            window.__REF_CANVAS__ = canvas;

            const uStyle = underlay ? getComputedStyle(underlay) : null;
            const vStyle = viewport ? getComputedStyle(viewport) : null;
            const sStyle = scrim ? getComputedStyle(scrim) : null;
            const cRect = canvas ? canvas.getBoundingClientRect() : null;
            const bRect = btn ? btn.getBoundingClientRect() : null;
            const hRect = header ? header.getBoundingClientRect() : null;

            return {
                version: api.version,
                mode: api.getPresentationMode(),
                bannerOpacity: api.getBannerOpacity(),
                underlayInHeader: Boolean(header && underlay && header.contains(underlay)),
                canvasInUnderlay: Boolean(underlay && canvas && underlay.contains(canvas)),
                underlayPointerEvents: uStyle?.pointerEvents,
                scrimPointerEvents: sStyle?.pointerEvents,
                viewportOpacity: vStyle ? parseFloat(vStyle.opacity) : -1,
                hasFeather: Boolean(viewport?.classList.contains('mwi-pw-banner-feather')),
                overlayOpen: Boolean(overlay?.classList.contains('mwi-pw-open')),
                combatLabelsHidden: !combatLabels || getComputedStyle(combatLabels).display === 'none',
                canvasAspect: cRect && cRect.height > 0 ? cRect.width / cRect.height : 0,
                btnWidth: bRect ? Math.round(bRect.width) : 0,
                btnHeight: bRect ? Math.round(bRect.height) : 0,
                btnBottomOffset: bRect && hRect ? Math.round(hRect.bottom - bRect.bottom) : -1,
                btnRightOffset: bRect && hRect ? Math.round(hRect.right - bRect.right) : -1,
                diag: api.getDiagnostics(),
            };
        }"""
    )

    assert desktop_info["version"] == "0.10.0", desktop_info
    assert desktop_info["mode"] == "banner", desktop_info
    assert abs(desktop_info["bannerOpacity"] - 0.7) < 0.02, desktop_info
    assert desktop_info["underlayInHeader"] is True, desktop_info
    assert desktop_info["canvasInUnderlay"] is True, desktop_info
    assert desktop_info["underlayPointerEvents"] == "none", desktop_info
    assert desktop_info["scrimPointerEvents"] == "none", desktop_info
    assert abs(desktop_info["viewportOpacity"] - 0.7) < 0.05, desktop_info
    assert desktop_info["hasFeather"] is True, desktop_info
    assert desktop_info["overlayOpen"] is False, desktop_info
    assert desktop_info["combatLabelsHidden"] is True, desktop_info
    assert abs(desktop_info["canvasAspect"] - (16 / 9)) < 0.02, desktop_info
    assert desktop_info["btnWidth"] == 28 and desktop_info["btnHeight"] == 28, desktop_info
    assert abs(desktop_info["btnBottomOffset"] - 6) <= 2, desktop_info
    assert abs(desktop_info["btnRightOffset"] - 6) <= 2, desktop_info
    assert desktop_info["diag"]["targetFps"] == 18, desktop_info
    assert desktop_info["diag"]["avgFrameMs"] < 5.0, desktop_info

    # 2. Verify native header button remains clickable
    page.click("#mock-header-btn")
    clicks = page.evaluate("() => document.getElementById('mock-header-btn').dataset.clicks")
    assert clicks == "1", f"Native header button click blocked (clicks={clicks})"

    # Capture Desktop Banner screenshot
    page.screenshot(path=str(SHOT_DESKTOP_BANNER))

    # 3. Click compact expand button -> fullscreen reusing EXACT SAME <canvas> at 60 FPS
    page.click("#mwi-pw-toggle-btn")
    time.sleep(0.25)
    fs_info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const stage = document.querySelector('.mwi-pw-stage');
            const overlay = document.getElementById('mwi-pw-overlay');
            return {
                mode: api.getPresentationMode(),
                sameCanvas: canvas === window.__REF_CANVAS__,
                canvasInStage: Boolean(stage && canvas && stage.contains(canvas)),
                overlayOpen: Boolean(overlay?.classList.contains('mwi-pw-open')),
                diag: api.getDiagnostics(),
            };
        }"""
    )
    assert fs_info["mode"] == "fullscreen", fs_info
    assert fs_info["sameCanvas"] is True, "Canvas was recreated instead of reparented!"
    assert fs_info["canvasInStage"] is True, fs_info
    assert fs_info["overlayOpen"] is True, fs_info
    assert fs_info["diag"]["targetFps"] == 60, fs_info

    page.screenshot(path=str(SHOT_DESKTOP_FULL))

    # 4. Press Escape -> returns to banner with EXACT SAME <canvas> at 18 FPS
    page.keyboard.press("Escape")
    time.sleep(0.2)
    back_info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const underlay = document.getElementById('mwi-pw-banner-underlay');
            return {
                mode: api.getPresentationMode(),
                sameCanvas: canvas === window.__REF_CANVAS__,
                canvasInUnderlay: Boolean(underlay && canvas && underlay.contains(canvas)),
                diag: api.getDiagnostics(),
            };
        }"""
    )
    assert back_info["mode"] == "banner", back_info
    assert back_info["sameCanvas"] is True, back_info
    assert back_info["canvasInUnderlay"] is True, back_info
    assert back_info["diag"]["targetFps"] == 18, back_info

    # 5. Switch to 'off' -> strict 0 rAF ticks
    page.evaluate("() => window.__MWI_PIXEL_WORLD__.setPresentationMode('off')")
    time.sleep(0.1)
    ticks_a = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
    time.sleep(0.35)
    ticks_b = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
    assert ticks_b == ticks_a, f"Expected 0 rAF ticks in off mode, got {ticks_b - ticks_a}"

    assert not console_errors, f"Desktop console errors: {console_errors}"
    context.close()
    print("[e2e-banner] Desktop (1920x1080) PASS")


def verify_mobile(browser, base_url: str) -> None:
    console_errors: list[str] = []
    context = browser.new_context(viewport={"width": 430, "height": 932}, is_mobile=True, has_touch=True)
    page = context.new_page()
    page.on("pageerror", lambda err: console_errors.append(f"pageerror: {err}"))
    page.on(
        "console",
        lambda msg: console_errors.append(f"console.error: {msg.text}")
        if msg.type == "error"
        else None,
    )

    page.goto(base_url, wait_until="networkidle")
    page.wait_for_function("() => Boolean(window.__MWI_PIXEL_WORLD__)")
    page.wait_for_function("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().atlasReady")
    time.sleep(0.35)

    mobile_info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const btn = document.getElementById('mwi-pw-toggle-btn');
            const header = document.querySelector('[class*="Header_header"]');
            window.__MOBILE_CANVAS__ = canvas;
            const cRect = canvas ? canvas.getBoundingClientRect() : null;
            const bRect = btn ? btn.getBoundingClientRect() : null;
            const hRect = header ? header.getBoundingClientRect() : null;
            return {
                mode: api.getPresentationMode(),
                scrollWidth: document.documentElement.scrollWidth,
                clientWidth: document.documentElement.clientWidth,
                btnWidth: bRect ? Math.round(bRect.width) : 0,
                btnHeight: bRect ? Math.round(bRect.height) : 0,
                btnInsideHeader: Boolean(bRect && hRect && bRect.right <= hRect.right + 1 && bRect.bottom <= hRect.bottom + 1 && bRect.top >= hRect.top - 1),
                btnBottomOffset: bRect && hRect ? Math.round(hRect.bottom - bRect.bottom) : -1,
                btnRightOffset: bRect && hRect ? Math.round(hRect.right - bRect.right) : -1,
                canvasAspect: cRect && cRect.height > 0 ? cRect.width / cRect.height : 0,
                targetFps: api.getDiagnostics().targetFps,
            };
        }"""
    )

    assert mobile_info["mode"] == "banner", mobile_info
    assert mobile_info["scrollWidth"] <= mobile_info["clientWidth"], f"Horizontal overflow detected: {mobile_info}"
    assert mobile_info["btnWidth"] == 28 and mobile_info["btnHeight"] == 28, mobile_info
    assert mobile_info["btnInsideHeader"] is True, mobile_info
    assert abs(mobile_info["btnBottomOffset"] - 6) <= 2, mobile_info
    assert abs(mobile_info["btnRightOffset"] - 6) <= 2, mobile_info
    assert abs(mobile_info["canvasAspect"] - (16 / 9)) < 0.02, mobile_info
    assert mobile_info["targetFps"] == 18, mobile_info

    # Native header button clickable on mobile
    page.tap("#mock-header-btn")
    clicks = page.evaluate("() => document.getElementById('mock-header-btn').dataset.clicks")
    assert clicks == "1", f"Mobile native header button blocked (clicks={clicks})"

    page.screenshot(path=str(SHOT_MOBILE_BANNER))

    # One-tap expand to fullscreen and back to banner
    page.tap("#mwi-pw-toggle-btn")
    time.sleep(0.25)
    m_fs = page.evaluate(
        """() => ({
            mode: window.__MWI_PIXEL_WORLD__.getPresentationMode(),
            sameCanvas: document.querySelector('canvas.mwi-pw-canvas') === window.__MOBILE_CANVAS__,
            targetFps: window.__MWI_PIXEL_WORLD__.getDiagnostics().targetFps,
        })"""
    )
    assert m_fs["mode"] == "fullscreen", m_fs
    assert m_fs["sameCanvas"] is True, m_fs
    assert m_fs["targetFps"] == 60, m_fs

    page.screenshot(path=str(SHOT_MOBILE_FULL))

    page.tap("#mwi-pw-minimize-btn")
    time.sleep(0.2)
    m_back = page.evaluate(
        """() => ({
            mode: window.__MWI_PIXEL_WORLD__.getPresentationMode(),
            sameCanvas: document.querySelector('canvas.mwi-pw-canvas') === window.__MOBILE_CANVAS__,
            targetFps: window.__MWI_PIXEL_WORLD__.getDiagnostics().targetFps,
        })"""
    )
    assert m_back["mode"] == "banner", m_back
    assert m_back["sameCanvas"] is True, m_back
    assert m_back["targetFps"] == 18, m_back

    assert not console_errors, f"Mobile console errors: {console_errors}"
    context.close()
    print("[e2e-banner] Mobile Portrait (430x932) PASS")


def main() -> None:
    httpd, port = start_static_server(ROOT)
    base_url = f"http://127.0.0.1:{port}/preview/index.html"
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
            verify_desktop(browser, base_url)
            verify_mobile(browser, base_url)
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
