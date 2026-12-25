/**
 * Hugunn-style 9-Slice Pixel CSS Skin for Milky Way Idle.
 * Injects a toggleable <style id="mwi-pw-skin-style"> using hash-resilient
 * [class*="..."] selectors. Preserves native React layout and pointer events.
 */

export const HUGUNN_SKIN_STYLE_ID = 'mwi-pw-skin-style';

const HUGUNN_SKIN_CSS = /* css */ `
/* === MWI · Pixel World — Hugunn 9-Slice Pixel Skin === */
:root {
  --mwi-pw-bg: #0c0e1a;
  --mwi-pw-panel: #13172b;
  --mwi-pw-panel-elevated: #1a203c;
  --mwi-pw-border-outer: #3d4b80;
  --mwi-pw-border-inner: #232b4d;
  --mwi-pw-border-highlight: #6174b8;
  --mwi-pw-accent: #7ec8ff;
  --mwi-pw-gold: #f5c96b;
  --mwi-pw-text: #e6ecff;
  --mwi-pw-text-muted: #9aa7d1;
  --mwi-pw-pixel-shadow:
    inset 0 0 0 2px var(--mwi-pw-border-inner),
    inset 0 2px 0 0 rgba(126, 200, 255, 0.14),
    0 0 0 2px var(--mwi-pw-bg);
}

/* Deep midnight-indigo base canvas */
body,
[class*="GamePage_"] {
  background-color: var(--mwi-pw-bg) !important;
  color: var(--mwi-pw-text);
}

/* Crisp pixel rendering for game icons, sprites, and canvases */
[class*="GamePage_"] img,
[class*="GamePage_"] svg,
[class*="GamePage_"] canvas,
[class*="Item_"] img,
[class*="Header_"] img {
  image-rendering: pixelated;
  image-rendering: crisp-edges;
}

/* Hugunn double-border 9-slice pixel frames for major panels */
[class*="Header_header"],
[class*="NavigationBar_navigationBar"],
[class*="MainPanel_mainPanel"],
[class*="SkillActionDetail_skillActionDetail"],
[class*="Chat_chat"],
[class*="Modal_modal"] {
  background-color: var(--mwi-pw-panel) !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow: var(--mwi-pw-pixel-shadow) !important;
}

/* Subtle pixel corner notches on cards & item slots */
[class*="Item_item"] {
  background-color: var(--mwi-pw-panel-elevated) !important;
  border: 2px solid var(--mwi-pw-border-inner) !important;
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 1px rgba(126, 200, 255, 0.08);
  transition: border-color 120ms steps(2, end), transform 120ms steps(2, end);
}

[class*="Item_item"]:hover {
  border-color: var(--mwi-pw-accent) !important;
}

/* Crisp pixel buttons */
[class*="Button_button"] {
  background-color: var(--mwi-pw-panel-elevated) !important;
  color: var(--mwi-pw-text) !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow:
    inset 0 -2px 0 0 var(--mwi-pw-border-inner),
    inset 0 2px 0 0 rgba(255, 255, 255, 0.08) !important;
  text-shadow: 1px 1px 0 #080a12;
  transition: background-color 100ms steps(2, end), border-color 100ms steps(2, end);
}

[class*="Button_button"]:hover:not(:disabled) {
  background-color: #242d54 !important;
  border-color: var(--mwi-pw-accent) !important;
}

[class*="Button_button"]:active:not(:disabled) {
  box-shadow: inset 0 2px 0 0 var(--mwi-pw-bg) !important;
}

/* Chunky stepped pixel progress bars */
[class*="ProgressBar_"] {
  background-color: #090b16 !important;
  border: 2px solid var(--mwi-pw-border-outer) !important;
  border-radius: 0 !important;
  box-shadow: inset 0 0 0 1px var(--mwi-pw-border-inner);
  overflow: hidden;
}

[class*="ProgressBar_fill"],
[class*="ProgressBar_bar"],
[class*="ProgressBar_inner"] {
  border-radius: 0 !important;
  background-image: linear-gradient(
    180deg,
    #7ec8ff 0%,
    #4c8fe0 50%,
    #3567b8 100%
  ) !important;
  box-shadow: inset 0 -2px 0 rgba(12, 14, 26, 0.45);
}

/* Tabs */
[class*="TabsComponent_"] [role="tab"],
[class*="TabsComponent_"] button {
  border-radius: 0 !important;
  border-bottom: 2px solid var(--mwi-pw-border-inner);
}

[class*="TabsComponent_"] [aria-selected="true"] {
  border-bottom-color: var(--mwi-pw-gold) !important;
  color: var(--mwi-pw-gold) !important;
}

/* Pixel scrollbars */
[class*="GamePage_"] ::-webkit-scrollbar {
  width: 10px;
  height: 10px;
}

[class*="GamePage_"] ::-webkit-scrollbar-track {
  background: var(--mwi-pw-bg);
  border-left: 2px solid var(--mwi-pw-border-inner);
}

[class*="GamePage_"] ::-webkit-scrollbar-thumb {
  background: var(--mwi-pw-border-outer);
  border: 2px solid var(--mwi-pw-bg);
}
`;

export class HugunnSkin {
  private enabled = false;

  public isEnabled(): boolean {
    return this.enabled;
  }

  public enable(): void {
    this.enabled = true;
    if (typeof document === 'undefined') return;
    let styleEl = document.getElementById(
      HUGUNN_SKIN_STYLE_ID,
    ) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = HUGUNN_SKIN_STYLE_ID;
      styleEl.textContent = HUGUNN_SKIN_CSS;
      (document.head ?? document.documentElement).appendChild(styleEl);
    }
    styleEl.disabled = false;
    document.documentElement.dataset.mwiPwSkin = 'on';
  }

  public disable(): void {
    this.enabled = false;
    if (typeof document === 'undefined') return;
    const styleEl = document.getElementById(
      HUGUNN_SKIN_STYLE_ID,
    ) as HTMLStyleElement | null;
    if (styleEl) {
      styleEl.remove();
    }
    document.documentElement.dataset.mwiPwSkin = 'off';
  }

  public setEnabled(enabled: boolean): void {
    if (enabled) {
      this.enable();
    } else {
      this.disable();
    }
  }

  public toggle(): boolean {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }
}
