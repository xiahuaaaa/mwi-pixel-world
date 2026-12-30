#!/usr/bin/env python3
"""
Playwright E2E Verification for MWI Pixel World v0.11.1:
- Desktop Landscape (1280x800, 1440x900, and 1920x1080) with native Header_actionInfo { justify-content: center } mocked:
  * Default 'banner' mode with compactHud=true mounted inside Header_header (no overflow:hidden on host -> QuestModal unclipped)
  * Zero DOM reparenting: Header_myActions and Header_communityBuffs stay inside Header_actionInfo
  * Header_myActions is left-docked flush next to Logo (no dead-center drift), opening Action Clear Zone
  * Zero overlap between Header_myActions and .mwi-pw-banner-viewport; .mwi-pw-hud-overlap is NOT set (opacity === 1)
  * Community buffs start collapsed (opacity 0 / visibility hidden) and expand on hover and click via #mwi-pw-buff-pill
  * Action bar & Stop/Flee button remain visible and clickable
  * Exact 16:9 aspect ratio (zero stretch), horizontal edge-feather vignette, 18 FPS pacing
  * Toggling compactHud off cleanly restores native header layout
  * Clicking compact 28x28 expand button switches to 'fullscreen' reusing the EXACT SAME <canvas> (===) at 60 FPS
  * Pressing Esc returns to 'banner' with exact same <canvas>; 'off' yields strict 0 rAF ticks
- Narrow Desktop (900x800):
  * .mwi-pw-hud-overlap IS set; idle Header_myActions opacity is faded (~0.42)
  * Hovering Header_myActions wakes opacity back to 1
  * Zero horizontal overflow (scrollWidth <= innerWidth)
- Mobile Portrait (430x932):
  * .mwi-pw-hud-overlap IS set; idle Header_myActions opacity is faded (~0.42)
  * Tapping Header_myActions adds .mwi-pw-actions-awake and wakes opacity back to 1
  * Compact 28x28 expand button & top-left compact buff pill
  * Zero horizontal overflow (scrollWidth <= innerWidth) both with buffs collapsed and expanded
  * Action bar & Stop/Flee button docked cleanly and clickable
  * Non-stretched 16:9 pixel focal band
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
SHOT_DESKTOP_1280 = Path("/tmp/v0111-desktop-1280-banner.png")
SHOT_NARROW_900 = Path("/tmp/v0111-narrow-900-banner.png")
SHOT_DESKTOP_BANNER = Path("/tmp/v011-desktop-banner.png")
SHOT_DESKTOP_BUFFS = Path("/tmp/v011-desktop-buffs-expanded.png")
SHOT_DESKTOP_NATIVE = Path("/tmp/v011-desktop-native.png")
SHOT_DESKTOP_FULL = Path("/tmp/v011-desktop-fullscreen.png")
SHOT_MOBILE_BANNER = Path("/tmp/v0111-mobile-430-banner.png")
SHOT_MOBILE_BUFFS = Path("/tmp/v011-mobile-buffs-expanded.png")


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


def verify_desktop_viewport(browser, base_url: str, width: int, height: int, capture_shots: bool) -> None:
    console_errors: list[str] = []
    context = browser.new_context(viewport={"width": width, "height": height})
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

    # 1. Verify default v0.11.0 banner + compactHud, zero DOM reparenting, QuestModal unclipped, clear-zone framing
    info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const header = document.querySelector('[class*="Header_header"]');
            const actionInfo = document.querySelector('[class*="Header_actionInfo"]');
            const myActions = document.querySelector('[class*="Header_myActions"]');
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const rightHeader = document.querySelector('[class*="Header_rightHeader"]');
            const questModal = document.querySelector('[class*="QuestModal_questModalContainer"]');
            const topControls = document.getElementById('mwi-pw-top-controls');
            const pill = document.getElementById('mwi-pw-buff-pill');
            const underlay = document.getElementById('mwi-pw-banner-underlay');
            const viewport = underlay?.querySelector('.mwi-pw-banner-viewport');
            const scrim = underlay?.querySelector('.mwi-pw-banner-scrim');
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const btn = document.getElementById('mwi-pw-toggle-btn');
            window.__REF_CANVAS__ = canvas;

            const logo = document.querySelector('[class*="Header_navLogoAndPlayerCount"]');
            const hStyle = header ? getComputedStyle(header) : null;
            const uStyle = underlay ? getComputedStyle(underlay) : null;
            const vStyle = viewport ? getComputedStyle(viewport) : null;
            const sStyle = scrim ? getComputedStyle(scrim) : null;
            const bStyle = buffs ? getComputedStyle(buffs) : null;
            const pStyle = pill ? getComputedStyle(pill) : null;
            const aStyle = myActions ? getComputedStyle(myActions) : null;

            const hRect = header ? header.getBoundingClientRect() : null;
            const lRect = logo ? logo.getBoundingClientRect() : null;
            const aRect = myActions ? myActions.getBoundingClientRect() : null;
            const rRect = rightHeader ? rightHeader.getBoundingClientRect() : null;
            const vRect = viewport ? viewport.getBoundingClientRect() : null;
            const cRect = canvas ? canvas.getBoundingClientRect() : null;
            const btnRect = btn ? btn.getBoundingClientRect() : null;
            const pillRect = pill ? pill.getBoundingClientRect() : null;

            return {
                version: api.version,
                mode: api.getPresentationMode(),
                compactHud: api.getCompactHud(),
                bannerOpacity: api.getBannerOpacity(),
                headerHasCompactClass: Boolean(header?.classList.contains('mwi-pw-compact-hud')),
                headerHasOverlapClass: Boolean(header?.classList.contains('mwi-pw-hud-overlap')),
                myActionsOpacity: aStyle ? parseFloat(aStyle.opacity) : -1,
                logoRight: lRect ? lRect.right : -1,
                myActionsLeft: aRect ? aRect.left : -1,
                headerOverflow: hStyle?.overflow,
                underlayOverflow: uStyle?.overflow,
                underlayPointerEvents: uStyle?.pointerEvents,
                scrimPointerEvents: sStyle?.pointerEvents,
                myActionsParentIsActionInfo: myActions?.parentElement === actionInfo,
                buffsParentIsActionInfo: buffs?.parentElement === actionInfo,
                questModalParentIsHeader: questModal?.parentElement === header,
                topControlsHasBoth: Boolean(topControls && pill?.parentElement === topControls && btn?.parentElement === topControls),
                buffPillVisible: pStyle?.display !== 'none',
                buffPillText: pill?.textContent,
                buffsOpacityCollapsed: bStyle ? parseFloat(bStyle.opacity) : -1,
                buffsVisibilityCollapsed: bStyle?.visibility,
                viewportLeft: vRect ? vRect.left : -1,
                viewportRight: vRect ? vRect.right : -1,
                viewportTop: vRect ? vRect.top : -1,
                viewportBottom: vRect ? vRect.bottom : -1,
                myActionsRight: aRect ? aRect.right : -1,
                rightHeaderLeft: rRect ? rRect.left : -1,
                headerLeft: hRect ? hRect.left : -1,
                headerTop: hRect ? hRect.top : -1,
                viewportOpacity: vStyle ? parseFloat(vStyle.opacity) : -1,
                hasFeather: Boolean(viewport?.classList.contains('mwi-pw-banner-feather')),
                canvasAspect: cRect && cRect.height > 0 ? cRect.width / cRect.height : 0,
                btnWidth: btnRect ? Math.round(btnRect.width) : 0,
                btnHeight: btnRect ? Math.round(btnRect.height) : 0,
                btnTop: btnRect ? btnRect.top : -1,
                btnRight: btnRect ? btnRect.right : -1,
                pillRight: pillRect ? pillRect.right : -1,
                btnLeft: btnRect ? btnRect.left : -1,
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
                diag: api.getDiagnostics(),
            };
        }"""
    )

    assert info["version"] == "0.13.1", info
    assert info["mode"] == "banner", info
    assert info["compactHud"] is True, info
    assert info["headerHasCompactClass"] is True, info
    assert info["headerHasOverlapClass"] is False, f"Wide desktop should not trigger hud-overlap: {info}"
    assert abs(info["myActionsOpacity"] - 1.0) < 0.01, f"Wide desktop myActions should stay at opacity 1: {info}"
    # Verify Header_myActions is left-docked flush next to Logo (gap <= 24px, not dead-center!)
    logo_gap = info["myActionsLeft"] - info["logoRight"]
    assert 0 <= logo_gap <= 24, f"Header_myActions drifted away from logo (gap={logo_gap}px): {info}"
    assert info["scrollWidth"] <= info["innerWidth"], f"Horizontal overflow: {info}"
    assert info["headerOverflow"] != "hidden", f"Header_header must not clip QuestModal: {info}"
    assert info["underlayOverflow"] == "hidden", info
    assert info["underlayPointerEvents"] == "none", info
    assert info["scrimPointerEvents"] == "none", info
    assert info["myActionsParentIsActionInfo"] is True, "React DOM reparenting detected!"
    assert info["buffsParentIsActionInfo"] is True, "React DOM reparenting detected!"
    assert info["questModalParentIsHeader"] is True, info
    assert info["topControlsHasBoth"] is True, f"Expected unified #mwi-pw-top-controls group: {info}"
    assert info["buffPillVisible"] is True, info
    assert info["buffPillText"] == "✦ Buff ×6", info
    assert info["buffsOpacityCollapsed"] == 0, f"Community buffs should start collapsed: {info}"
    assert info["buffsVisibilityCollapsed"] == "hidden", info
    assert info["viewportLeft"] >= info["myActionsRight"] - 1, (
        f"Pixel viewport ({info['viewportLeft']}) overlaps Header_myActions ({info['myActionsRight']})"
    )
    assert info["viewportRight"] <= info["rightHeaderLeft"] + 1, (
        f"Pixel viewport ({info['viewportRight']}) overlaps Header_rightHeader ({info['rightHeaderLeft']})"
    )
    assert abs(info["canvasAspect"] - (16 / 9)) < 0.02, info
    assert info["hasFeather"] is True, info
    assert info["btnHeight"] == 24 and info["btnWidth"] >= 26, info
    # Verify #mwi-pw-toggle-btn sits beside #mwi-pw-buff-pill along the top edge, left of Header_rightHeader (NOT bottom-right!)
    assert info["btnLeft"] >= info["pillRight"], f"Expected toggle btn right of buff pill: {info}"
    assert info["btnRight"] <= info["rightHeaderLeft"] + 1, f"Toggle btn overlaps rightHeader: {info}"
    assert info["btnTop"] - info["headerTop"] <= 14, f"Toggle btn should be top-docked: {info}"
    assert info["diag"]["targetFps"] == 18, info

    if width == 1280:
        page.screenshot(path=str(SHOT_DESKTOP_1280))
    if capture_shots:
        page.screenshot(path=str(SHOT_DESKTOP_BANNER))

    # 2. Verify Action bar Stop/Flee & Queue buttons remain visible and clickable
    page.click("#mock-stop-btn")
    page.click("#mock-header-btn")
    btn_clicks = page.evaluate(
        """() => ({
            stop: document.getElementById('mock-stop-btn').dataset.clicks,
            queue: document.getElementById('mock-header-btn').dataset.clicks,
        })"""
    )
    assert btn_clicks == {"stop": "1", "queue": "1"}, btn_clicks

    # 3. Verify Community Buffs expand on hover and on click
    page.hover("#mwi-pw-buff-pill")
    time.sleep(0.22)
    hover_state = page.evaluate(
        """() => {
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const s = getComputedStyle(buffs);
            return { opacity: parseFloat(s.opacity), visibility: s.visibility, pointerEvents: s.pointerEvents };
        }"""
    )
    assert hover_state["opacity"] > 0.9 and hover_state["visibility"] == "visible", hover_state
    assert hover_state["pointerEvents"] == "auto", hover_state

    # Move away and wait for grace close, then click pill to pin open
    page.mouse.move(10, 500)
    time.sleep(0.32)
    page.click("#mwi-pw-buff-pill")
    time.sleep(0.22)
    click_state = page.evaluate(
        """() => {
            const header = document.querySelector('[class*="Header_header"]');
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const s = getComputedStyle(buffs);
            return {
                expandedClass: header.classList.contains('mwi-pw-buffs-expanded'),
                opacity: parseFloat(s.opacity),
                visibility: s.visibility,
            };
        }"""
    )
    assert click_state["expandedClass"] is True and click_state["opacity"] > 0.9, click_state

    if capture_shots:
        page.screenshot(path=str(SHOT_DESKTOP_BUFFS))

    # Click pill again to collapse
    page.click("#mwi-pw-buff-pill")
    time.sleep(0.22)

    # 4. Verify toggling compactHud off cleanly restores native header layout
    page.evaluate("() => window.__MWI_PIXEL_WORLD__.setCompactHud(false)")
    time.sleep(0.22)
    native_info = page.evaluate(
        """() => {
            const header = document.querySelector('[class*="Header_header"]');
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const pill = document.getElementById('mwi-pw-buff-pill');
            return {
                compactHud: window.__MWI_PIXEL_WORLD__.getCompactHud(),
                hasCompactClass: header.classList.contains('mwi-pw-compact-hud'),
                buffsPosition: getComputedStyle(buffs).position,
                buffsOpacity: parseFloat(getComputedStyle(buffs).opacity),
                pillDisplay: getComputedStyle(pill).display,
            };
        }"""
    )
    assert native_info["compactHud"] is False, native_info
    assert native_info["hasCompactClass"] is False, native_info
    assert native_info["buffsPosition"] == "static", native_info
    assert native_info["buffsOpacity"] == 1, native_info
    assert native_info["pillDisplay"] == "none", native_info

    if capture_shots:
        page.screenshot(path=str(SHOT_DESKTOP_NATIVE))

    # Restore compactHud on
    page.evaluate("() => window.__MWI_PIXEL_WORLD__.setCompactHud(true)")
    time.sleep(0.2)

    # 5. Click compact expand button -> fullscreen reusing EXACT SAME <canvas> at 60 FPS
    page.click("#mwi-pw-toggle-btn")
    time.sleep(0.25)
    fs_info = page.evaluate(
        """() => {
            const api = window.__MWI_PIXEL_WORLD__;
            const canvas = document.querySelector('canvas.mwi-pw-canvas');
            const stage = document.querySelector('.mwi-pw-stage');
            const compactBtn = document.getElementById('mwi-pw-compact-hud-btn');
            return {
                mode: api.getPresentationMode(),
                sameCanvas: canvas === window.__REF_CANVAS__,
                canvasInStage: Boolean(stage && canvas && stage.contains(canvas)),
                compactBtnText: compactBtn?.textContent,
                diag: api.getDiagnostics(),
            };
        }"""
    )
    assert fs_info["mode"] == "fullscreen", fs_info
    assert fs_info["sameCanvas"] is True, "Canvas was recreated instead of reparented!"
    assert fs_info["canvasInStage"] is True, fs_info
    assert fs_info["compactBtnText"] == "顶栏精简: 开 / ON", fs_info
    assert fs_info["diag"]["targetFps"] == 60, fs_info

    if capture_shots:
        page.screenshot(path=str(SHOT_DESKTOP_FULL))

    # 6. Press Escape -> returns to banner with EXACT SAME <canvas> at 18 FPS
    page.keyboard.press("Escape")
    time.sleep(0.2)
    back_info = page.evaluate(
        """() => ({
            mode: window.__MWI_PIXEL_WORLD__.getPresentationMode(),
            sameCanvas: document.querySelector('canvas.mwi-pw-canvas') === window.__REF_CANVAS__,
            targetFps: window.__MWI_PIXEL_WORLD__.getDiagnostics().targetFps,
        })"""
    )
    assert back_info == {"mode": "banner", "sameCanvas": True, "targetFps": 18}, back_info

    # 6b. Zero-interference double-click: interactive HUD does NOT expand, empty banner stage DOES expand
    page.dblclick('[class*="Header_myActions"]')
    time.sleep(0.15)
    assert page.evaluate("() => window.__MWI_PIXEL_WORLD__.getPresentationMode()") == "banner"
    page.dblclick('[class*="Header_rightHeader"]')
    time.sleep(0.15)
    assert page.evaluate("() => window.__MWI_PIXEL_WORLD__.getPresentationMode()") == "banner"
    page.dblclick("#mock-stop-btn")
    time.sleep(0.15)
    assert page.evaluate("() => window.__MWI_PIXEL_WORLD__.getPresentationMode()") == "banner"

    stage_x = (info["viewportLeft"] + info["viewportRight"]) / 2
    stage_y = (info["viewportTop"] + info["viewportBottom"]) / 2
    page.mouse.dblclick(stage_x, stage_y)
    time.sleep(0.2)
    dbl_info = page.evaluate(
        """() => ({
            mode: window.__MWI_PIXEL_WORLD__.getPresentationMode(),
            sameCanvas: document.querySelector('canvas.mwi-pw-canvas') === window.__REF_CANVAS__,
        })"""
    )
    assert dbl_info == {"mode": "fullscreen", "sameCanvas": True}, dbl_info
    page.keyboard.press("Escape")
    time.sleep(0.15)

    # 7. Switch to 'off' -> strict 0 rAF ticks
    page.evaluate("() => window.__MWI_PIXEL_WORLD__.setPresentationMode('off')")
    time.sleep(0.1)
    ticks_a = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
    time.sleep(0.35)
    ticks_b = page.evaluate("() => window.__MWI_PIXEL_WORLD__.getDiagnostics().rafTickCount")
    assert ticks_b == ticks_a, f"Expected 0 rAF ticks in off mode, got {ticks_b - ticks_a}"

    assert not console_errors, f"Desktop ({width}x{height}) console errors: {console_errors}"
    context.close()
    print(f"[e2e-banner] Desktop ({width}x{height}) PASS")


def verify_narrow_desktop(browser, base_url: str) -> None:
    console_errors: list[str] = []
    context = browser.new_context(viewport={"width": 900, "height": 800})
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

    narrow_info = page.evaluate(
        """() => {
            const header = document.querySelector('[class*="Header_header"]');
            const myActions = document.querySelector('[class*="Header_myActions"]');
            return {
                hasCompactClass: Boolean(header?.classList.contains('mwi-pw-compact-hud')),
                hasOverlapClass: Boolean(header?.classList.contains('mwi-pw-hud-overlap')),
                idleOpacity: myActions ? parseFloat(getComputedStyle(myActions).opacity) : -1,
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
            };
        }"""
    )
    assert narrow_info["hasCompactClass"] is True, narrow_info
    assert narrow_info["hasOverlapClass"] is True, f"Narrow 900x800 should set .mwi-pw-hud-overlap: {narrow_info}"
    assert abs(narrow_info["idleOpacity"] - 0.42) < 0.05, f"Expected idle opacity ~0.42: {narrow_info}"
    assert narrow_info["scrollWidth"] <= narrow_info["innerWidth"], f"Horizontal overflow: {narrow_info}"

    page.screenshot(path=str(SHOT_NARROW_900))

    # Hover over Header_myActions -> wakes back to opacity 1
    page.hover('[class*="Header_myActions"]')
    time.sleep(0.25)
    hover_opacity = page.evaluate(
        """() => parseFloat(getComputedStyle(document.querySelector('[class*="Header_myActions"]')).opacity)"""
    )
    assert hover_opacity > 0.95, f"Expected hover wake opacity ~1, got {hover_opacity}"

    assert not console_errors, f"Narrow Desktop (900x800) console errors: {console_errors}"
    context.close()
    print("[e2e-banner] Narrow Desktop (900x800) PASS")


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
            const topControls = document.getElementById('mwi-pw-top-controls');
            const btn = document.getElementById('mwi-pw-toggle-btn');
            const pill = document.getElementById('mwi-pw-buff-pill');
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const header = document.querySelector('[class*="Header_header"]');
            const myActions = document.querySelector('[class*="Header_myActions"]');
            window.__MOBILE_CANVAS__ = canvas;
            const cRect = canvas ? canvas.getBoundingClientRect() : null;
            const bRect = btn ? btn.getBoundingClientRect() : null;
            const pRect = pill ? pill.getBoundingClientRect() : null;
            const hRect = header ? header.getBoundingClientRect() : null;
            return {
                mode: api.getPresentationMode(),
                compactHud: api.getCompactHud(),
                hasOverlapClass: Boolean(header?.classList.contains('mwi-pw-hud-overlap')),
                idleMyActionsOpacity: myActions ? parseFloat(getComputedStyle(myActions).opacity) : -1,
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
                topControlsHasBoth: Boolean(topControls && pill?.parentElement === topControls && btn?.parentElement === topControls),
                btnWidth: bRect ? Math.round(bRect.width) : 0,
                btnHeight: bRect ? Math.round(bRect.height) : 0,
                btnTopOffset: bRect && hRect ? Math.round(bRect.top - hRect.top) : -1,
                btnLeft: bRect ? bRect.left : -1,
                pillRight: pRect ? pRect.right : -1,
                btnInsideHeader: Boolean(bRect && hRect && bRect.right <= hRect.right + 1 && bRect.bottom <= hRect.bottom + 1 && bRect.top >= hRect.top - 1),
                pillVisible: pill ? getComputedStyle(pill).display !== 'none' : false,
                buffsOpacityCollapsed: buffs ? parseFloat(getComputedStyle(buffs).opacity) : -1,
                canvasAspect: cRect && cRect.height > 0 ? cRect.width / cRect.height : 0,
                targetFps: api.getDiagnostics().targetFps,
            };
        }"""
    )

    assert mobile_info["mode"] == "banner", mobile_info
    assert mobile_info["compactHud"] is True, mobile_info
    assert mobile_info["hasOverlapClass"] is True, f"Mobile should set .mwi-pw-hud-overlap: {mobile_info}"
    assert abs(mobile_info["idleMyActionsOpacity"] - 0.42) < 0.05, f"Expected mobile idle opacity ~0.42: {mobile_info}"
    assert mobile_info["scrollWidth"] <= mobile_info["innerWidth"], f"Horizontal overflow: {mobile_info}"
    assert mobile_info["topControlsHasBoth"] is True, mobile_info
    assert mobile_info["btnHeight"] == 22 and mobile_info["btnWidth"] >= 24, mobile_info
    assert mobile_info["btnTopOffset"] <= 12, f"Expected mobile toggle btn top-left docked: {mobile_info}"
    assert mobile_info["btnLeft"] >= mobile_info["pillRight"], f"Expected toggle btn right of buff pill on mobile: {mobile_info}"
    assert mobile_info["btnInsideHeader"] is True, mobile_info
    assert mobile_info["pillVisible"] is True, mobile_info
    assert mobile_info["buffsOpacityCollapsed"] == 0, mobile_info
    assert abs(mobile_info["canvasAspect"] - (16 / 9)) < 0.02, mobile_info
    assert mobile_info["targetFps"] == 18, mobile_info

    page.screenshot(path=str(SHOT_MOBILE_BANNER))

    # Tap Header_myActions (non-button title area) -> wakes opacity back to 1 via .mwi-pw-actions-awake
    page.tap("#mock-action-name")
    time.sleep(0.25)
    awake_mobile = page.evaluate(
        """() => {
            const header = document.querySelector('[class*="Header_header"]');
            const myActions = document.querySelector('[class*="Header_myActions"]');
            return {
                hasAwakeClass: Boolean(header?.classList.contains('mwi-pw-actions-awake')),
                opacity: myActions ? parseFloat(getComputedStyle(myActions).opacity) : -1,
            };
        }"""
    )
    assert awake_mobile["hasAwakeClass"] is True, awake_mobile
    assert awake_mobile["opacity"] > 0.95, f"Expected mobile tap wake opacity ~1: {awake_mobile}"

    # Native Stop/Flee and Queue buttons clickable on mobile
    page.tap("#mock-stop-btn")
    page.tap("#mock-header-btn")
    clicks = page.evaluate(
        """() => ({
            stop: document.getElementById('mock-stop-btn').dataset.clicks,
            queue: document.getElementById('mock-header-btn').dataset.clicks,
        })"""
    )
    assert clicks == {"stop": "1", "queue": "1"}, clicks

    # Tap buff pill to expand buffs on mobile and verify zero horizontal overflow
    page.tap("#mwi-pw-buff-pill")
    time.sleep(0.22)
    expanded_mobile = page.evaluate(
        """() => {
            const header = document.querySelector('[class*="Header_header"]');
            const buffs = document.querySelector('[class*="Header_communityBuffs"]');
            const s = getComputedStyle(buffs);
            return {
                expandedClass: header.classList.contains('mwi-pw-buffs-expanded'),
                opacity: parseFloat(s.opacity),
                visibility: s.visibility,
                scrollWidth: document.documentElement.scrollWidth,
                innerWidth: window.innerWidth,
            };
        }"""
    )
    assert expanded_mobile["expandedClass"] is True, expanded_mobile
    assert expanded_mobile["opacity"] > 0.9 and expanded_mobile["visibility"] == "visible", expanded_mobile
    assert expanded_mobile["scrollWidth"] <= expanded_mobile["innerWidth"], expanded_mobile

    page.screenshot(path=str(SHOT_MOBILE_BUFFS))

    # Tap buff pill again to collapse
    page.tap("#mwi-pw-buff-pill")
    time.sleep(0.22)
    collapsed_again = page.evaluate(
        "() => document.querySelector('[class*=\"Header_header\"]').classList.contains('mwi-pw-buffs-expanded')"
    )
    assert collapsed_again is False, "Mobile second tap should collapse buffs"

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
    assert m_fs == {"mode": "fullscreen", "sameCanvas": True, "targetFps": 60}, m_fs

    page.tap("#mwi-pw-minimize-btn")
    time.sleep(0.2)
    m_back = page.evaluate(
        """() => ({
            mode: window.__MWI_PIXEL_WORLD__.getPresentationMode(),
            sameCanvas: document.querySelector('canvas.mwi-pw-canvas') === window.__MOBILE_CANVAS__,
            targetFps: window.__MWI_PIXEL_WORLD__.getDiagnostics().targetFps,
        })"""
    )
    assert m_back == {"mode": "banner", "sameCanvas": True, "targetFps": 18}, m_back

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
            verify_desktop_viewport(browser, base_url, 1280, 800, capture_shots=False)
            verify_desktop_viewport(browser, base_url, 1440, 900, capture_shots=False)
            verify_desktop_viewport(browser, base_url, 1920, 1080, capture_shots=True)
            verify_narrow_desktop(browser, base_url)
            verify_mobile(browser, base_url)
            browser.close()
    finally:
        httpd.shutdown()
        httpd.server_close()


if __name__ == "__main__":
    main()
