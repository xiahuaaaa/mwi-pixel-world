import { LOGICAL_HEIGHT, LOGICAL_WIDTH } from '../render/webgl2-batcher.ts';

/** Vertical focal band in logical 480x270 coordinates centered on hero + workstation/monster (y ≈ 165). */
export const FOCAL_Y_MIN = 105;
export const FOCAL_Y_MAX = 225;
export const FOCAL_BAND_HEIGHT = FOCAL_Y_MAX - FOCAL_Y_MIN; // 120px
export const FOCAL_CENTER_Y = (FOCAL_Y_MIN + FOCAL_Y_MAX) / 2; // 165px
export const FOCAL_CENTER_X = LOGICAL_WIDTH / 2; // 240px

/** Responsive breakpoint distinguishing Desktop/Landscape from Mobile/Portrait headers. */
export const DESKTOP_BREAKPOINT_PX = 820;

/** Minimum horizontal clear-zone width (CSS px) required before shifting Desktop banner framing. */
export const MIN_CLEAR_ZONE_WIDTH_PX = 220;

export interface BannerClearZone {
  readonly left: number;
  readonly right: number;
}

export interface BannerFramingOptions {
  readonly logicalWidth?: number;
  readonly logicalHeight?: number;
  readonly focalYMin?: number;
  readonly focalYMax?: number;
  readonly focalCenterX?: number;
  readonly desktopBreakpointPx?: number;
  readonly clearZone?: BannerClearZone | null;
}

export interface BannerFramingLayout {
  readonly isDesktop: boolean;
  readonly headerWidth: number;
  readonly headerHeight: number;
  /** Uniform pixel scale applied equally to X and Y (preserves strict 1:1 square pixels). */
  readonly scale: number;
  /** Rendered CSS width of the 480x270 canvas (exact 16:9 with canvasHeight). */
  readonly canvasWidth: number;
  /** Rendered CSS height of the 480x270 canvas (exact 16:9 with canvasWidth). */
  readonly canvasHeight: number;
  /** Width of the masked viewport container inside the header. */
  readonly viewportWidth: number;
  /** Horizontal offset of the viewport container inside the header. */
  readonly viewportLeft: number;
  /** Horizontal offset of the canvas inside the viewport container. */
  readonly canvasOffsetX: number;
  /** Vertical offset of the canvas inside the viewport container (centers focal band). */
  readonly canvasOffsetY: number;
  /** Visible logical Y range [visibleYMin, visibleYMax] mapped to header [0, headerHeight]. */
  readonly visibleYMin: number;
  readonly visibleYMax: number;
  /** Visible logical X range [visibleXMin, visibleXMax] mapped to viewport [0, viewportWidth]. */
  readonly visibleXMin: number;
  readonly visibleXMax: number;
  /** True when horizontal edge-feather vignette mask should be applied (desktop wide header). */
  readonly edgeFeather: boolean;
  /** True when Desktop Action Clear-Zone framing was actively applied. */
  readonly clearZoneApplied: boolean;
}

/**
 * Computes crisp, zero-stretch focal-band viewport framing for the 480x270 Pixel World canvas
 * mounted as an underlay inside MWI's native top header on both Desktop Landscape and Mobile Portrait.
 *
 * Guarantees:
 * - Strict 1:1 square pixel aspect ratio (`canvasWidth / canvasHeight === logicalWidth / logicalHeight`).
 * - Vertical focal band (`y = 105..225`) fills `headerHeight` cleanly.
 * - Desktop (`>= 820px`): when a usable `clearZone` (`width >= 220px`) is supplied, centers the pixel
 *   viewport inside `[clearZone.left, clearZone.right]` (clamped to `[0, headerWidth]`); otherwise
 *   centers horizontally with smooth edge-feather vignette.
 * - Mobile (`< 820px`): tightens horizontal framing onto hero + target core (`focalCenterX = 240`)
 *   with zero horizontal overflow.
 */
export function computeBannerFraming(
  headerWidth: number,
  headerHeight: number,
  options?: BannerFramingOptions,
): BannerFramingLayout {
  const logicalWidth = options?.logicalWidth ?? LOGICAL_WIDTH;
  const logicalHeight = options?.logicalHeight ?? LOGICAL_HEIGHT;
  const focalYMin = options?.focalYMin ?? FOCAL_Y_MIN;
  const focalYMax = options?.focalYMax ?? FOCAL_Y_MAX;
  const focalBandHeight = Math.max(1, focalYMax - focalYMin);
  const focalCenterY = (focalYMin + focalYMax) / 2;
  const focalCenterX = options?.focalCenterX ?? logicalWidth / 2;
  const desktopBreakpointPx = options?.desktopBreakpointPx ?? DESKTOP_BREAKPOINT_PX;

  const safeW = Math.max(1, Number.isFinite(headerWidth) ? headerWidth : logicalWidth);
  const safeH = Math.max(1, Number.isFinite(headerHeight) ? headerHeight : focalBandHeight);
  const isDesktop = safeW >= desktopBreakpointPx;

  // Uniform scale so the 120px vertical focal band fills the header height with zero stretch.
  const scale = safeH / focalBandHeight;
  const canvasWidth = logicalWidth * scale;
  const canvasHeight = logicalHeight * scale;

  // Center the focal Y band vertically inside the header.
  const rawOffsetY = safeH / 2 - focalCenterY * scale;
  const minOffsetY = safeH - canvasHeight;
  const canvasOffsetY = Math.min(0, Math.max(minOffsetY, rawOffsetY));

  let viewportWidth = 0;
  let viewportLeft = 0;
  let canvasOffsetX = 0;
  let edgeFeather = false;
  let clearZoneApplied = false;

  const rawClear = isDesktop ? options?.clearZone : null;
  if (
    rawClear &&
    Number.isFinite(rawClear.left) &&
    Number.isFinite(rawClear.right)
  ) {
    const clampedLeft = Math.max(0, Math.min(safeW, rawClear.left));
    const clampedRight = Math.max(clampedLeft, Math.min(safeW, rawClear.right));
    const clearWidth = clampedRight - clampedLeft;
    if (clearWidth >= MIN_CLEAR_ZONE_WIDTH_PX) {
      clearZoneApplied = true;
      viewportWidth = Math.min(canvasWidth, clearWidth);
      const clearCenter = (clampedLeft + clampedRight) / 2;
      viewportLeft = Math.max(0, Math.min(safeW - viewportWidth, clearCenter - viewportWidth / 2));
      if (canvasWidth <= viewportWidth) {
        canvasOffsetX = 0;
      } else {
        const rawOffsetX = viewportWidth / 2 - focalCenterX * scale;
        const minOffsetX = viewportWidth - canvasWidth;
        canvasOffsetX = Math.min(0, Math.max(minOffsetX, rawOffsetX));
      }
      edgeFeather = viewportWidth < safeW - 8;
    }
  }

  if (!clearZoneApplied) {
    if (canvasWidth <= safeW) {
      // Canvas fits horizontally within header -> center viewport and feather left/right edges on desktop.
      viewportWidth = canvasWidth;
      viewportLeft = (safeW - viewportWidth) / 2;
      canvasOffsetX = 0;
      edgeFeather = isDesktop && canvasWidth < safeW - 8;
    } else {
      // Narrow header (e.g. mobile portrait 390x115 or 430x120) -> fill header width and focus on hero+target core.
      viewportWidth = safeW;
      viewportLeft = 0;
      const rawOffsetX = viewportWidth / 2 - focalCenterX * scale;
      const minOffsetX = viewportWidth - canvasWidth;
      canvasOffsetX = Math.min(0, Math.max(minOffsetX, rawOffsetX));
      edgeFeather = false;
    }
  }

  const visibleYMin = -canvasOffsetY / scale;
  const visibleYMax = (safeH - canvasOffsetY) / scale;
  const visibleXMin = -canvasOffsetX / scale;
  const visibleXMax = (viewportWidth - canvasOffsetX) / scale;

  return {
    isDesktop,
    headerWidth: safeW,
    headerHeight: safeH,
    scale,
    canvasWidth,
    canvasHeight,
    viewportWidth,
    viewportLeft,
    canvasOffsetX,
    canvasOffsetY,
    visibleYMin,
    visibleYMax,
    visibleXMin,
    visibleXMax,
    edgeFeather,
    clearZoneApplied,
  };
}
