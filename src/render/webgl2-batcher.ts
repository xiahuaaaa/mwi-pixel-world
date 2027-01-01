/**
 * Layer 3: Tiny Zero-Dependency Native WebGL2 Instanced Sprite Batcher
 * + Lightweight Boss Arena Fragment Shader Effects + Canvas2D Fallback.
 *
 * - Logical reference resolution: 480x270 (exact 4x integer scale at 1920x1080,
 *   strictly zero Mixels across both sprites and fragment shader effects).
 * - Single instanced draw call per blend mode (alpha + additive).
 * - Zero third-party dependencies (@require = 0).
 */

import type { ActionNodeAtlasSlot, ActionNodePixelAtlas } from '../assets/action-node-pixel-atlas.ts';
import type { AtlasFrame, AtlasManifest, LoadedAtlas } from '../assets/atlas-cache.ts';
import {
  AVATAR_FOOT_ANCHOR_X,
  AVATAR_FOOT_ANCHOR_Y,
  type AvatarAtlasSlot,
  type AvatarPixelAtlas,
} from '../assets/avatar-pixel-atlas.ts';
import type { ItemAtlasSlot, ItemPixelAtlas } from '../assets/item-pixel-atlas.ts';
import {
  MONSTER_FOOT_ANCHOR_X,
  MONSTER_FOOT_ANCHOR_Y,
  type MonsterAtlasSlot,
  type MonsterPixelAtlas,
} from '../assets/monster-pixel-atlas.ts';

export const LOGICAL_WIDTH = 480;
export const LOGICAL_HEIGHT = 270;
const MAX_INSTANCES = 512;
const FLOATS_PER_INSTANCE = 16; // dstRect(4) + uvRect(4) + color(4) + xform(rot, pivX, pivY, skewX)(4)

export interface QuadCorner {
  readonly x: number;
  readonly y: number;
}

/**
 * Pure helper mirroring `SPRITE_VS` quad vertex transform:
 * 1. Top-vertex horizontal shear (`skewX` px applied to top 2 vertices relative to grounded bottom 2).
 * 2. 2D rotation (`rotation` radians) around normalized pivot `(pivotX, pivotY)`.
 * Returns 4 corners in TRIANGLE_STRIP order: TL (0,0), TR (1,0), BL (0,1), BR (1,1).
 */
export function computeTransformedQuadCorners(
  dx: number,
  dy: number,
  dw: number,
  dh: number,
  rotation = 0,
  pivotX = 0.5,
  pivotY = 0.5,
  skewX = 0,
): readonly [QuadCorner, QuadCorner, QuadCorner, QuadCorner] {
  const hasRot = Math.abs(rotation) > 0.0001;
  const c = hasRot ? Math.cos(rotation) : 1;
  const s = hasRot ? Math.sin(rotation) : 0;
  const pivX = pivotX * dw;
  const pivY = pivotY * dh;
  const cornerOf = (cx: number, cy: number): QuadCorner => {
    let lx = cx * dw + (1 - cy) * skewX;
    let ly = cy * dh;
    if (hasRot) {
      const rx = lx - pivX;
      const ry = ly - pivY;
      lx = pivX + rx * c - ry * s;
      ly = pivY + rx * s + ry * c;
    }
    return { x: dx + lx, y: dy + ly };
  };
  return [cornerOf(0, 0), cornerOf(1, 0), cornerOf(0, 1), cornerOf(1, 1)];
}

export interface IntegerScaleLayout {
  readonly logicalWidth: number;
  readonly logicalHeight: number;
  readonly scale: number;
  readonly cssWidth: number;
  readonly cssHeight: number;
}

/**
 * Computes exact integer pixel scaling (zero Mixels) for a viewport container.
 * At 1920x1080 -> scale=4, cssWidth=1920, cssHeight=1080.
 */
export function computeIntegerScale(
  containerWidth: number,
  containerHeight: number,
  logicalWidth = LOGICAL_WIDTH,
  logicalHeight = LOGICAL_HEIGHT,
): IntegerScaleLayout {
  const safeW = Math.max(logicalWidth, Math.floor(containerWidth));
  const safeH = Math.max(logicalHeight, Math.floor(containerHeight));
  const scale = Math.max(
    1,
    Math.min(Math.floor(safeW / logicalWidth), Math.floor(safeH / logicalHeight)),
  );
  return {
    logicalWidth,
    logicalHeight,
    scale,
    cssWidth: logicalWidth * scale,
    cssHeight: logicalHeight * scale,
  };
}

export interface SpriteDrawOptions {
  readonly frame: string;
  readonly x: number;
  readonly y: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly flipX?: boolean;
  readonly r?: number;
  readonly g?: number;
  readonly b?: number;
  readonly a?: number;
  readonly additive?: boolean;
  /** Optional explicit width/height override (e.g. for solid rects using white_px) */
  readonly w?: number;
  readonly h?: number;
}

export interface ItemSpriteDrawOptions {
  readonly slot: ItemAtlasSlot;
  readonly x: number;
  readonly y: number;
  readonly w?: number;
  readonly h?: number;
  readonly anchorX?: number;
  readonly anchorY?: number;
  readonly flipX?: boolean;
  /** Optional clockwise rotation in radians around `(pivotX, pivotY)`. */
  readonly rotation?: number;
  /** Normalized rotation/grip pivot X in [0..1] (default 0.5). */
  readonly pivotX?: number;
  /** Normalized rotation/grip pivot Y in [0..1] (default 0.5). */
  readonly pivotY?: number;
  readonly r?: number;
  readonly g?: number;
  readonly b?: number;
  readonly a?: number;
}

export interface ColorRampStops {
  readonly shadow: readonly [number, number, number];
  readonly mid: readonly [number, number, number];
  readonly highlight: readonly [number, number, number];
}

export interface AvatarSpriteDrawOptions {
  readonly atlas: AvatarPixelAtlas;
  readonly slot: AvatarAtlasSlot;
  readonly x: number;
  readonly y: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly flipX?: boolean;
  /** Horizontal shear (logical px) applied to top 2 vertices relative to grounded bottom 2 vertices. */
  readonly skewX?: number;
  readonly flash?: number;
  readonly alpha?: number;
}

export interface MonsterSpriteDrawOptions {
  readonly atlas: MonsterPixelAtlas | ActionNodePixelAtlas;
  readonly slot: MonsterAtlasSlot;
  readonly x: number;
  readonly y: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly flipX?: boolean;
  readonly r?: number;
  readonly g?: number;
  readonly b?: number;
  readonly a?: number;
}

export interface ActionNodeSpriteDrawOptions extends MonsterSpriteDrawOptions {
  readonly atlas: ActionNodePixelAtlas;
  readonly slot: ActionNodeAtlasSlot;
}

export interface PaperDollLayerDrawOptions {
  readonly atlas: LoadedAtlas;
  readonly texture: WebGLTexture | null;
  readonly frame: string;
  readonly x: number;
  readonly y: number;
  readonly scaleX?: number;
  readonly scaleY?: number;
  readonly flipX?: boolean;
  readonly flash?: number;
  readonly alpha?: number;
  readonly colorRamp?: ColorRampStops | null;
}

export interface ArenaShaderParams {
  readonly time: number;
  readonly arenaCenterX: number;
  readonly arenaCenterY: number;
  readonly bossX: number;
  readonly bossY: number;
  readonly playerX: number;
  readonly playerY: number;
  readonly weaponGlowR: number;
  readonly weaponGlowG: number;
  readonly weaponGlowB: number;
  readonly bossAuraIntensity: number;
  readonly hitFlash: number;
  readonly aoeActive: boolean;
  readonly aoeProgress: number;
  readonly aoeKind: 'ring' | 'sector';
  readonly aoeCenterX: number;
  readonly aoeCenterY: number;
  readonly aoeRadius: number;
  readonly runeIntensity?: number;
  readonly sconceIntensity?: number;
  readonly runeColor?: readonly [number, number, number];
  readonly primaryLightColor?: readonly [number, number, number];
  readonly secondaryLightColor?: readonly [number, number, number];
}

export type RenderBackend = 'webgl2' | 'canvas2d';

// ============================================================================
// WebGL2 GLSL 300 es Shaders (Ultra-lean, pixel-grid snapped)
// ============================================================================
const SPRITE_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
layout(location = 1) in vec4 a_dstRect;
layout(location = 2) in vec4 a_uvRect;
layout(location = 3) in vec4 a_color;
layout(location = 4) in vec4 a_xform; // (rotation, pivotX, pivotY, skewX)

uniform vec2 u_resolution;

out vec2 v_uv;
out vec4 v_color;

void main() {
  vec2 local = a_corner * a_dstRect.zw;
  local.x += (1.0 - a_corner.y) * a_xform.w;
  float rot = a_xform.x;
  if (abs(rot) > 0.0001) {
    vec2 piv = a_xform.yz * a_dstRect.zw;
    vec2 rel = local - piv;
    float c = cos(rot);
    float s = sin(rot);
    local = piv + vec2(rel.x * c - rel.y * s, rel.x * s + rel.y * c);
  }
  vec2 pos = a_dstRect.xy + local;
  vec2 clip = (pos / u_resolution) * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
  v_uv = mix(a_uvRect.xy, a_uvRect.zw, a_corner);
  v_color = a_color;
}
`;

const SPRITE_FS = `#version 300 es
precision mediump float;

uniform sampler2D u_tex;

in vec2 v_uv;
in vec4 v_color;

out vec4 outColor;

void main() {
  vec4 texel = texture(u_tex, v_uv);
  if (texel.a < 0.01) discard;
  // Flash boost when RGB > 1.0 (e.g. hit flash white)
  vec3 tinted = texel.rgb * min(v_color.rgb, vec3(1.0));
  float flash = max(0.0, max(v_color.r, max(v_color.g, v_color.b)) - 1.0);
  tinted = mix(tinted, vec3(1.0, 0.96, 0.9), clamp(flash, 0.0, 1.0));
  outColor = vec4(tinted, texel.a * v_color.a);
}
`;

const RAMP_SPRITE_FS = `#version 300 es
precision mediump float;
uniform sampler2D u_tex;
uniform vec3 u_shadow, u_mid, u_highlight;
in vec2 v_uv;
in vec4 v_color;
out vec4 outColor;
void main(){
  vec4 t=texture(u_tex,v_uv);
  if(t.a<0.01)discard;
  float l=dot(t.rgb,vec3(0.299,0.587,0.114));
  vec3 c=l<0.16?t.rgb:(clamp((l-0.25)/0.72,0.0,1.0)<0.5
    ?mix(u_shadow,u_mid,clamp((l-0.25)/0.72,0.0,1.0)*2.0)
    :mix(u_mid,u_highlight,(clamp((l-0.25)/0.72,0.0,1.0)-0.5)*2.0));
  float f=max(0.0,max(v_color.r,max(v_color.g,v_color.b))-1.0);
  outColor=vec4(mix(c,vec3(1.0,0.96,0.9),clamp(f,0.0,1.0)),t.a*v_color.a);
}`;

const FX_VS = `#version 300 es
precision highp float;

layout(location = 0) in vec2 a_corner;
out vec2 v_uv;

void main() {
  v_uv = a_corner;
  vec2 clip = a_corner * 2.0 - 1.0;
  gl_Position = vec4(clip.x, -clip.y, 0.0, 1.0);
}
`;

/**
 * Lightweight Boss Arena Fragment Shader (runs natively at 480x270 -> zero Mixels!):
 * - Rotating additive arcane rune circle on isometric arena plane
 * - Pulsing emissive floor cracks radiating from the central seal
 * - 2D point lights (Boss astral core, Player weapon, Pillar crystal sconces)
 * - Golden/Violet AoE telegraph ring & directional sector with charge wave
 */
const FX_FS = `#version 300 es
precision mediump float;

uniform float u_time;
uniform vec2 u_resolution;
uniform vec2 u_arenaCenter;
uniform vec2 u_bossPos;
uniform vec2 u_playerPos;
uniform vec3 u_weaponGlow;
uniform float u_bossAura;
uniform float u_hitFlash;
uniform float u_aoeActive;
uniform float u_aoeProgress;
uniform float u_aoeKind;
uniform vec2 u_aoeCenter;
uniform float u_aoeRadius;
uniform float u_runeIntensity;
uniform float u_sconceIntensity;
uniform vec3 u_runeColor;
uniform vec3 u_primaryLightColor;
uniform vec3 u_secondaryLightColor;

in vec2 v_uv;
out vec4 outColor;

void main() {
  // Snap fragment to exact logical pixel center (480x270)
  vec2 px = floor(v_uv * u_resolution) + 0.5;
  vec3 col = vec3(0.0);

  // 1. Rotating arcane rune circle & emissive floor cracks (isometric plane)
  if (u_runeIntensity > 0.01) {
    vec2 dArena = px - u_arenaCenter;
    vec2 iso = vec2(dArena.x, dArena.y * 2.45);
    float r = length(iso);
    float ang = atan(iso.y, iso.x);

    float rot1 = ang + u_time * 0.55;
    float rot2 = ang - u_time * 0.38;

    // Outer rotating rune ring
    float ring1 = exp(-pow((r - 78.0) * 0.38, 2.0)) * (0.45 + 0.55 * step(0.15, sin(rot1 * 12.0)));
    // Inner counter-rotating celestial ring
    float ring2 = exp(-pow((r - 48.0) * 0.42, 2.0)) * (0.55 + 0.45 * sin(rot2 * 6.0));
    // Subtle emissive cracks radiating from seal across stone tiles
    float crackAngle = abs(sin(ang * 4.0 + 0.35 + sin(r * 0.08) * 0.35));
    float cracks = smoothstep(0.09, 0.0, crackAngle) * smoothstep(168.0, 72.0, r) * smoothstep(32.0, 56.0, r);
    float pulse = 0.65 + 0.35 * sin(u_time * 2.4 - r * 0.04);

    col += u_runeColor * (ring1 * 0.34 + ring2 * 0.30) * pulse * u_runeIntensity;
    col += u_runeColor * cracks * 0.28 * pulse * u_runeIntensity;
  }

  // 2. 2D Point Lights (Primary focal light, Player/Secondary light, Pillar crystal sconces)
  float dBoss = length(px - u_bossPos);
  float bossGlow = exp(-dBoss * 0.017) * (0.38 + 0.14 * sin(u_time * 3.1)) * u_bossAura;
  col += u_primaryLightColor * bossGlow;
  col += u_secondaryLightColor * exp(-dBoss * 0.045) * 0.32 * u_bossAura;

  float dPlayer = length(px - u_playerPos);
  col += u_weaponGlow * exp(-dPlayer * 0.036) * 0.34;

  // Left & Right crystal pillar sconces
  if (u_sconceIntensity > 0.01) {
    float dPillarL = length(px - vec2(84.0, 118.0));
    float dPillarR = length(px - vec2(396.0, 118.0));
    float sconcePulse = 0.78 + 0.22 * sin(u_time * 3.8);
    col += u_runeColor * (exp(-dPillarL * 0.045) + exp(-dPillarR * 0.045)) * 0.28 * sconcePulse * u_sconceIntensity;
  }

  // 3. Golden / Violet AoE Telegraph Zone (Ring or Directional Sector)
  if (u_aoeActive > 0.5) {
    vec2 dAoe = px - u_aoeCenter;
    vec2 isoAoe = vec2(dAoe.x, dAoe.y * 2.35);
    float ra = length(isoAoe);
    float rad = max(16.0, u_aoeRadius);
    float normR = ra / rad;

    float inShape = step(normR, 1.0);
    if (u_aoeKind > 0.5) {
      // Directional sector aimed left toward player
      float aAng = atan(isoAoe.y, isoAoe.x);
      float sectorMask = step(abs(abs(aAng) - 3.14159265), 0.78);
      inShape *= sectorMask;
    }

    if (inShape > 0.5) {
      float fillWave = smoothstep(u_aoeProgress + 0.05, u_aoeProgress - 0.04, normR);
      float outerBorder = smoothstep(0.88, 0.96, normR);
      float chargeRing = exp(-pow((normR - u_aoeProgress) * 14.0, 2.0));
      float warnFlash = 0.75 + 0.25 * sin(u_time * 18.0);

      vec3 violetFill = vec3(0.58, 0.18, 0.92);
      vec3 goldEdge = vec3(1.0, 0.78, 0.22);

      col += violetFill * (0.20 + 0.28 * fillWave) * warnFlash;
      col += goldEdge * (outerBorder * 0.65 + chargeRing * 0.85);
    }
  }

  // 4. Subtle screen-wide kinetic flash on critical hit
  if (u_hitFlash > 0.01) {
    col += vec3(0.95, 0.88, 0.62) * u_hitFlash * 0.16;
  }

  // Subtle quantization for Hi-Bit posterized glow
  col = floor(col * 16.0) / 16.0;
  float alpha = clamp(max(col.r, max(col.g, col.b)), 0.0, 0.88);
  outColor = vec4(col, alpha);
}
`;

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function linkProgram(
  gl: WebGL2RenderingContext,
  vsSource: string,
  fsSource: string,
): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) {
    if (vs) gl.deleteShader(vs);
    if (fs) gl.deleteShader(fs);
    return null;
  }
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export class WebGL2SpriteBatcher {
  private canvas: HTMLCanvasElement | null = null;
  private gl: WebGL2RenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private backend: RenderBackend = 'canvas2d';
  private layout: IntegerScaleLayout = computeIntegerScale(LOGICAL_WIDTH, LOGICAL_HEIGHT);

  // WebGL2 resources
  private spriteProg: WebGLProgram | null = null;
  private rampProg: WebGLProgram | null = null;
  private fxProg: WebGLProgram | null = null;
  private quadVbo: WebGLBuffer | null = null;
  private instanceVbo: WebGLBuffer | null = null;
  private spriteVao: WebGLVertexArrayObject | null = null;
  private fxVao: WebGLVertexArrayObject | null = null;
  private uSpriteRes: WebGLUniformLocation | null = null;
  private uSpriteTex: WebGLUniformLocation | null = null;
  private uRampRes: WebGLUniformLocation | null = null;
  private uRampTex: WebGLUniformLocation | null = null;
  private uRampShadow: WebGLUniformLocation | null = null;
  private uRampMid: WebGLUniformLocation | null = null;
  private uRampHighlight: WebGLUniformLocation | null = null;
  private readonly singleInstanceData = new Float32Array(FLOATS_PER_INSTANCE);
  private rampScratchCanvas: HTMLCanvasElement | null = null;
  private rampScratchCtx: CanvasRenderingContext2D | null = null;

  // FX uniform locations
  private fxUniforms: Record<string, WebGLUniformLocation | null> = {};

  // CPU-side batch buffers
  private readonly alphaData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
  private alphaCount = 0;
  private readonly addData = new Float32Array(MAX_INSTANCES * FLOATS_PER_INSTANCE);
  private addCount = 0;
  private readonly itemData = new Float32Array(128 * FLOATS_PER_INSTANCE);
  private itemCount = 0;

  // Canvas2D fallback command queue
  private readonly c2dAlphaQueue: SpriteDrawOptions[] = [];
  private readonly c2dAddQueue: SpriteDrawOptions[] = [];
  private readonly c2dItemQueue: ItemSpriteDrawOptions[] = [];

  private activeAtlas: LoadedAtlas | null = null;
  private activeTexture: WebGLTexture | null = null;

  public getBackend(): RenderBackend {
    return this.backend;
  }

  public getWebGLContext(): WebGL2RenderingContext | null {
    return this.gl;
  }

  public getLayout(): IntegerScaleLayout {
    return this.layout;
  }

  public mount(canvas: HTMLCanvasElement): RenderBackend {
    this.canvas = canvas;
    canvas.width = LOGICAL_WIDTH;
    canvas.height = LOGICAL_HEIGHT;

    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      preserveDrawingBuffer: true,
      powerPreference: 'default',
    });

    if (gl && this.initWebGL2(gl)) {
      this.gl = gl;
      this.ctx2d = null;
      this.backend = 'webgl2';
    } else {
      this.gl = null;
      this.ctx2d = canvas.getContext('2d', { alpha: false });
      if (this.ctx2d) {
        this.ctx2d.imageSmoothingEnabled = false;
      }
      this.backend = 'canvas2d';
    }

    return this.backend;
  }

  public resizeToContainer(containerWidth: number, containerHeight: number): IntegerScaleLayout {
    this.layout = computeIntegerScale(containerWidth, containerHeight);
    if (this.canvas) {
      if (this.canvas.width !== LOGICAL_WIDTH || this.canvas.height !== LOGICAL_HEIGHT) {
        this.canvas.width = LOGICAL_WIDTH;
        this.canvas.height = LOGICAL_HEIGHT;
      }
      this.canvas.style.width = `${this.layout.cssWidth}px`;
      this.canvas.style.height = `${this.layout.cssHeight}px`;
    }
    if (this.gl) {
      this.gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
    return this.layout;
  }

  private initWebGL2(gl: WebGL2RenderingContext): boolean {
    const spriteProg = linkProgram(gl, SPRITE_VS, SPRITE_FS);
    const rampProg = linkProgram(gl, SPRITE_VS, RAMP_SPRITE_FS);
    const fxProg = linkProgram(gl, FX_VS, FX_FS);
    if (!spriteProg || !rampProg || !fxProg) {
      if (spriteProg) gl.deleteProgram(spriteProg);
      if (rampProg) gl.deleteProgram(rampProg);
      if (fxProg) gl.deleteProgram(fxProg);
      return false;
    }

    this.spriteProg = spriteProg;
    this.rampProg = rampProg;
    this.fxProg = fxProg;
    this.uSpriteRes = gl.getUniformLocation(spriteProg, 'u_resolution');
    this.uSpriteTex = gl.getUniformLocation(spriteProg, 'u_tex');
    this.uRampRes = gl.getUniformLocation(rampProg, 'u_resolution');
    this.uRampTex = gl.getUniformLocation(rampProg, 'u_tex');
    this.uRampShadow = gl.getUniformLocation(rampProg, 'u_shadow');
    this.uRampMid = gl.getUniformLocation(rampProg, 'u_mid');
    this.uRampHighlight = gl.getUniformLocation(rampProg, 'u_highlight');

    for (const name of [
      'u_time',
      'u_resolution',
      'u_arenaCenter',
      'u_bossPos',
      'u_playerPos',
      'u_weaponGlow',
      'u_bossAura',
      'u_hitFlash',
      'u_aoeActive',
      'u_aoeProgress',
      'u_aoeKind',
      'u_aoeCenter',
      'u_aoeRadius',
      'u_runeIntensity',
      'u_sconceIntensity',
      'u_runeColor',
      'u_primaryLightColor',
      'u_secondaryLightColor',
    ]) {
      this.fxUniforms[name] = gl.getUniformLocation(fxProg, name);
    }

    // Shared unit quad (TRIANGLE_STRIP: 0,0 -> 1,0 -> 0,1 -> 1,1)
    const quadVerts = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]);
    this.quadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(gl.ARRAY_BUFFER, quadVerts, gl.STATIC_DRAW);

    // Dynamic instance buffer
    this.instanceVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      MAX_INSTANCES * FLOATS_PER_INSTANCE * 4,
      gl.DYNAMIC_DRAW,
    );

    // Sprite VAO
    this.spriteVao = gl.createVertexArray();
    gl.bindVertexArray(this.spriteVao);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const stride = FLOATS_PER_INSTANCE * 4;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);

    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, stride, 0);
    gl.vertexAttribDivisor(1, 1);

    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 4, gl.FLOAT, false, stride, 16);
    gl.vertexAttribDivisor(2, 1);

    gl.enableVertexAttribArray(3);
    gl.vertexAttribPointer(3, 4, gl.FLOAT, false, stride, 32);
    gl.vertexAttribDivisor(3, 1);

    gl.enableVertexAttribArray(4);
    gl.vertexAttribPointer(4, 4, gl.FLOAT, false, stride, 48);
    gl.vertexAttribDivisor(4, 1);

    // FX fullscreen quad VAO
    this.fxVao = gl.createVertexArray();
    gl.bindVertexArray(this.fxVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    gl.bindVertexArray(null);
    gl.bindBuffer(gl.ARRAY_BUFFER, null);
    gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    return true;
  }

  public beginFrame(r = 0.03, g = 0.04, b = 0.09): void {
    this.alphaCount = 0;
    this.addCount = 0;
    this.itemCount = 0;
    this.c2dAlphaQueue.length = 0;
    this.c2dAddQueue.length = 0;
    this.c2dItemQueue.length = 0;

    if (this.gl) {
      this.gl.viewport(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      this.gl.clearColor(r, g, b, 1.0);
      this.gl.clear(this.gl.COLOR_BUFFER_BIT);
    } else if (this.ctx2d) {
      this.ctx2d.imageSmoothingEnabled = false;
      this.ctx2d.fillStyle = `rgb(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)})`;
      this.ctx2d.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  }

  public bindAtlas(atlas: LoadedAtlas, texture: WebGLTexture | null): void {
    this.activeAtlas = atlas;
    this.activeTexture = texture;
  }

  public getActiveTexture(): WebGLTexture | null {
    return this.activeTexture;
  }

  public drawSprite(opts: SpriteDrawOptions): void {
    if (!this.activeAtlas) return;
    const manifest: AtlasManifest = this.activeAtlas.manifest;
    const frame: AtlasFrame | undefined = manifest.frames[opts.frame];
    if (!frame) return;

    if (this.backend === 'canvas2d') {
      if (opts.additive) {
        this.c2dAddQueue.push(opts);
      } else {
        this.c2dAlphaQueue.push(opts);
      }
      return;
    }

    const sx = opts.scaleX ?? 1;
    const sy = opts.scaleY ?? 1;
    const dw = Math.round(opts.w ?? frame.w * sx);
    const dh = Math.round(opts.h ?? frame.h * sy);
    const dx = Math.round(opts.x - frame.anchorX * dw);
    const dy = Math.round(opts.y - frame.anchorY * dh);

    const invW = 1 / manifest.width;
    const invH = 1 / manifest.height;
    let u0 = frame.x * invW;
    const v0 = frame.y * invH;
    let u1 = (frame.x + frame.w) * invW;
    const v1 = (frame.y + frame.h) * invH;
    if (opts.flipX) {
      const tmp = u0;
      u0 = u1;
      u1 = tmp;
    }

    const buf = opts.additive ? this.addData : this.alphaData;
    const count = opts.additive ? this.addCount : this.alphaCount;
    if (count >= MAX_INSTANCES) return;

    const base = count * FLOATS_PER_INSTANCE;
    buf[base] = dx;
    buf[base + 1] = dy;
    buf[base + 2] = dw;
    buf[base + 3] = dh;
    buf[base + 4] = u0;
    buf[base + 5] = v0;
    buf[base + 6] = u1;
    buf[base + 7] = v1;
    buf[base + 8] = opts.r ?? 1;
    buf[base + 9] = opts.g ?? 1;
    buf[base + 10] = opts.b ?? 1;
    buf[base + 11] = opts.a ?? 1;
    buf[base + 12] = 0;
    buf[base + 13] = 0.5;
    buf[base + 14] = 0.5;
    buf[base + 15] = 0;

    if (opts.additive) {
      this.addCount += 1;
    } else {
      this.alphaCount += 1;
    }
  }

  public drawRect(
    x: number,
    y: number,
    w: number,
    h: number,
    r: number,
    g: number,
    b: number,
    a = 1,
    additive = false,
  ): void {
    this.drawSprite({
      frame: 'white_px',
      x: Math.round(x),
      y: Math.round(y),
      w: Math.max(0, Math.round(w)),
      h: Math.max(0, Math.round(h)),
      r,
      g,
      b,
      a,
      additive,
    });
  }

  private drawSingleQuadGl(
    tex: WebGLTexture,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    u0: number,
    v0: number,
    u1: number,
    v1: number,
    r: number,
    al: number,
    ramp?: ColorRampStops | null,
    g = r,
    b = r,
    rot = 0,
    pivX = 0.5,
    pivY = 0.5,
    skewX = 0,
  ): void {
    const gl = this.gl;
    const prog = ramp ? this.rampProg : this.spriteProg;
    if (!gl || !this.spriteVao || !this.instanceVbo || !prog) return;
    const d = this.singleInstanceData;
    d[0] = dx; d[1] = dy; d[2] = dw; d[3] = dh;
    d[4] = u0; d[5] = v0; d[6] = u1; d[7] = v1;
    d[8] = r; d[9] = g; d[10] = b; d[11] = al;
    d[12] = rot; d[13] = pivX; d[14] = pivY; d[15] = skewX;
    gl.useProgram(prog);
    gl.bindVertexArray(this.spriteVao);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.uniform1i(ramp ? this.uRampTex : this.uSpriteTex, 0);
    gl.uniform2f(ramp ? this.uRampRes : this.uSpriteRes, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    if (ramp) {
      gl.uniform3fv(this.uRampShadow, ramp.shadow);
      gl.uniform3fv(this.uRampMid, ramp.mid);
      gl.uniform3fv(this.uRampHighlight, ramp.highlight);
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, d);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, 1);
    gl.bindVertexArray(null);
  }

  private drawSingleQuad2d(
    src: CanvasImageSource,
    sx: number,
    sy: number,
    sw: number,
    sh: number,
    dx: number,
    dy: number,
    dw: number,
    dh: number,
    al: number,
    flipX?: boolean,
    skewX = 0,
  ): void {
    const ctx = this.ctx2d;
    if (!ctx) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = al;
    if (Math.abs(skewX) > 0.001 && dh > 0) {
      ctx.translate(dx, dy);
      ctx.transform(1, 0, -skewX / dh, 1, skewX, 0);
      if (flipX) {
        ctx.translate(dw, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
    } else if (flipX) {
      ctx.translate(dx + dw, dy);
      ctx.scale(-1, 1);
      ctx.drawImage(src, sx, sy, sw, sh, 0, 0, dw, dh);
    } else {
      ctx.drawImage(src, sx, sy, sw, sh, dx, dy, dw, dh);
    }
    ctx.restore();
  }

  public drawPaperDollLayer(opts: PaperDollLayerDrawOptions): void {
    const m = opts.atlas.manifest;
    const f = m.frames[opts.frame];
    if (!f) return;
    this.flushAlpha();
    const dw = Math.round(f.w * (opts.scaleX ?? 1));
    const dh = Math.round(f.h * (opts.scaleY ?? 1));
    const dx = Math.round(opts.x - f.anchorX * dw);
    const dy = Math.round(opts.y - f.anchorY * dh);
    const fl = opts.flash ?? 1;
    const al = opts.alpha ?? 1;

    if (this.gl && opts.texture) {
      const iw = 1 / m.width, ih = 1 / m.height;
      this.drawSingleQuadGl(
        opts.texture, dx, dy, dw, dh,
        (opts.flipX ? f.x + f.w : f.x) * iw, f.y * ih,
        (opts.flipX ? f.x : f.x + f.w) * iw, (f.y + f.h) * ih,
        fl, al, opts.colorRamp,
      );
      return;
    }

    if (this.ctx2d) {
      let src: CanvasImageSource = opts.atlas.image, sx = f.x, sy = f.y;
      if (opts.colorRamp && typeof document !== 'undefined') {
        const sc = this.rampScratchCanvas ?? (this.rampScratchCanvas = document.createElement('canvas'));
        if (sc.width !== f.w || sc.height !== f.h) { sc.width = f.w; sc.height = f.h; }
        const sctx = this.rampScratchCtx ?? (this.rampScratchCtx = sc.getContext('2d', { willReadFrequently: true }));
        if (sctx) {
          sctx.clearRect(0, 0, f.w, f.h);
          sctx.drawImage(opts.atlas.image, f.x, f.y, f.w, f.h, 0, 0, f.w, f.h);
          const id = sctx.getImageData(0, 0, f.w, f.h), px = id.data;
          const { shadow: s, mid: md, highlight: h } = opts.colorRamp;
          for (let i = 0; i < px.length; i += 4) {
            if (px[i + 3] < 10) continue;
            const l = (0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]) / 255;
            if (l < 0.16) continue;
            const t = Math.max(0, Math.min(1, (l - 0.25) / 0.72));
            const a0 = t < 0.5 ? s : md, a1 = t < 0.5 ? md : h, u = t < 0.5 ? t * 2 : (t - 0.5) * 2;
            for (let c = 0; c < 3; c++) px[i + c] = Math.min(255, Math.round((a0[c] + (a1[c] - a0[c]) * u) * 255));
          }
          sctx.putImageData(id, 0, 0);
          src = sc; sx = sy = 0;
        }
      }
      this.drawSingleQuad2d(src, sx, sy, f.w, f.h, dx, dy, dw, dh, al, opts.flipX);
    }
  }

  public drawAvatarSprite(opts: AvatarSpriteDrawOptions): void {
    const { slot } = opts;
    this.flushAlpha();
    const dw = Math.max(1, Math.round(slot.w * (opts.scaleX ?? 1)));
    const dh = Math.max(1, Math.round(slot.h * (opts.scaleY ?? 1)));
    const dx = Math.round(opts.x - (AVATAR_FOOT_ANCHOR_X / slot.w) * dw);
    const dy = Math.round(opts.y - (AVATAR_FOOT_ANCHOR_Y / slot.h) * dh);
    const skewX = opts.skewX ?? 0;
    if (this.gl) {
      const tex = opts.atlas.syncWebGLTexture(this.gl);
      if (tex) {
        const fl = opts.flash ?? 1;
        this.drawSingleQuadGl(
          tex, dx, dy, dw, dh,
          opts.flipX ? slot.u1 : slot.u0, slot.v0,
          opts.flipX ? slot.u0 : slot.u1, slot.v1,
          fl, opts.alpha ?? 1, null, fl, fl, 0, 0.5, 0.5, skewX,
        );
      }
      return;
    }
    const surface = opts.atlas.getBackingCanvas();
    if (surface) this.drawSingleQuad2d(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh, opts.alpha ?? 1, opts.flipX, skewX);
  }

  public drawMonsterSprite(opts: MonsterSpriteDrawOptions): void {
    const { slot } = opts;
    this.flushAlpha();
    const dw = Math.max(1, Math.round(slot.w * (opts.scaleX ?? 1)));
    const dh = Math.max(1, Math.round(slot.h * (opts.scaleY ?? 1)));
    const dx = Math.round(opts.x - (MONSTER_FOOT_ANCHOR_X / slot.w) * dw);
    const dy = Math.round(opts.y - (MONSTER_FOOT_ANCHOR_Y / slot.h) * dh);
    const cr = opts.r ?? 1;
    const cg = opts.g ?? 1;
    const cb = opts.b ?? 1;
    const ca = opts.a ?? 1;
    if (this.gl) {
      const tex = opts.atlas.syncWebGLTexture(this.gl);
      if (tex) {
        this.drawSingleQuadGl(
          tex, dx, dy, dw, dh,
          opts.flipX ? slot.u1 : slot.u0, slot.v0,
          opts.flipX ? slot.u0 : slot.u1, slot.v1,
          cr, ca, null, cg, cb,
        );
      }
      return;
    }
    const surface = opts.atlas.getBackingCanvas();
    if (surface) this.drawSingleQuad2d(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh, ca, opts.flipX);
  }

  public drawActionNodeSprite(opts: ActionNodeSpriteDrawOptions): void {
    this.drawMonsterSprite(opts);
  }

  public flushAlpha(): void {
    if (this.gl) {
      this.flushWebGLBuffer(this.alphaData, this.alphaCount, false);
      this.alphaCount = 0;
    } else if (this.ctx2d) {
      this.flushCanvas2DQueue(this.c2dAlphaQueue, false);
      this.c2dAlphaQueue.length = 0;
    }
  }

  public flushAdditive(): void {
    if (this.gl) {
      this.flushWebGLBuffer(this.addData, this.addCount, true);
      this.addCount = 0;
    } else if (this.ctx2d) {
      this.flushCanvas2DQueue(this.c2dAddQueue, true);
      this.c2dAddQueue.length = 0;
    }
  }

  /**
   * Queues a dynamic 24x24 pixelized item sprite from `ItemPixelAtlas` for single-pass batched rendering.
   */
  public drawItemSprite(opts: ItemSpriteDrawOptions): void {
    if (this.backend === 'canvas2d') {
      this.c2dItemQueue.push(opts);
      return;
    }
    if (this.itemCount >= 128) return;
    const { slot } = opts;
    const dw = Math.round(opts.w ?? slot.w);
    const dh = Math.round(opts.h ?? slot.h);
    const pivX = opts.pivotX ?? 0.5;
    const pivY = opts.pivotY ?? 0.5;
    const ax = opts.anchorX ?? pivX;
    const ay = opts.anchorY ?? pivY;
    const dx = Math.round(opts.x - ax * dw);
    const dy = Math.round(opts.y - ay * dh);
    let u0 = slot.u0;
    let u1 = slot.u1;
    if (opts.flipX) {
      u0 = slot.u1;
      u1 = slot.u0;
    }
    const base = this.itemCount * FLOATS_PER_INSTANCE;
    this.itemData[base] = dx;
    this.itemData[base + 1] = dy;
    this.itemData[base + 2] = dw;
    this.itemData[base + 3] = dh;
    this.itemData[base + 4] = u0;
    this.itemData[base + 5] = slot.v0;
    this.itemData[base + 6] = u1;
    this.itemData[base + 7] = slot.v1;
    this.itemData[base + 8] = opts.r ?? 1;
    this.itemData[base + 9] = opts.g ?? 1;
    this.itemData[base + 10] = opts.b ?? 1;
    this.itemData[base + 11] = opts.a ?? 1;
    this.itemData[base + 12] = opts.rotation ?? 0;
    this.itemData[base + 13] = pivX;
    this.itemData[base + 14] = pivY;
    this.itemData[base + 15] = 0;
    this.itemCount += 1;
  }

  /**
   * Flushes all queued dynamic item sprites in a single instanced WebGL2 draw call (or Canvas2D pass).
   */
  public flushItems(itemAtlas: ItemPixelAtlas | null | undefined): void {
    if (!itemAtlas) {
      this.itemCount = 0;
      this.c2dItemQueue.length = 0;
      return;
    }
    if (this.gl) {
      if (this.itemCount <= 0) return;
      const itemTex = itemAtlas.syncWebGLTexture(this.gl);
      if (itemTex) {
        const prevTex = this.activeTexture;
        this.activeTexture = itemTex;
        this.flushWebGLBuffer(this.itemData, this.itemCount, false);
        this.activeTexture = prevTex;
      }
      this.itemCount = 0;
      return;
    }
    if (this.ctx2d && this.c2dItemQueue.length > 0) {
      const surface = itemAtlas.getBackingCanvas();
      if (surface) {
        const ctx = this.ctx2d;
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        for (const opts of this.c2dItemQueue) {
          const { slot } = opts;
          const dw = Math.round(opts.w ?? slot.w);
          const dh = Math.round(opts.h ?? slot.h);
          const pivX = opts.pivotX ?? 0.5;
          const pivY = opts.pivotY ?? 0.5;
          const dx = Math.round(opts.x - (opts.anchorX ?? pivX) * dw);
          const dy = Math.round(opts.y - (opts.anchorY ?? pivY) * dh);
          const rot = opts.rotation ?? 0;
          ctx.globalAlpha = opts.a ?? 1;
          if (Math.abs(rot) > 0.0001 || opts.flipX) {
            ctx.save();
            ctx.translate(dx + pivX * dw, dy + pivY * dh);
            if (Math.abs(rot) > 0.0001) ctx.rotate(rot);
            ctx.translate(-pivX * dw, -pivY * dh);
            if (opts.flipX) {
              ctx.translate(dw, 0);
              ctx.scale(-1, 1);
            }
            ctx.drawImage(surface, slot.x, slot.y, slot.w, slot.h, 0, 0, dw, dh);
            ctx.restore();
          } else {
            ctx.drawImage(surface, slot.x, slot.y, slot.w, slot.h, dx, dy, dw, dh);
          }
        }
        ctx.restore();
      }
      this.c2dItemQueue.length = 0;
    }
  }

  /**
   * Renders the Boss Arena Fragment Shader effects pass (rotating rune circle,
   * floor cracks, 2D point lights, and AoE telegraph ring/sector).
   */
  public drawArenaShaderFx(params: ArenaShaderParams): void {
    if (this.gl && this.fxProg && this.fxVao) {
      const gl = this.gl;
      gl.useProgram(this.fxProg);
      gl.bindVertexArray(this.fxVao);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

      gl.uniform1f(this.fxUniforms.u_time, params.time);
      gl.uniform2f(this.fxUniforms.u_resolution, LOGICAL_WIDTH, LOGICAL_HEIGHT);
      gl.uniform2f(this.fxUniforms.u_arenaCenter, params.arenaCenterX, params.arenaCenterY);
      gl.uniform2f(this.fxUniforms.u_bossPos, params.bossX, params.bossY);
      gl.uniform2f(this.fxUniforms.u_playerPos, params.playerX, params.playerY);
      gl.uniform3f(
        this.fxUniforms.u_weaponGlow,
        params.weaponGlowR,
        params.weaponGlowG,
        params.weaponGlowB,
      );
      gl.uniform1f(this.fxUniforms.u_bossAura, params.bossAuraIntensity);
      gl.uniform1f(this.fxUniforms.u_hitFlash, params.hitFlash);
      gl.uniform1f(this.fxUniforms.u_aoeActive, params.aoeActive ? 1.0 : 0.0);
      gl.uniform1f(this.fxUniforms.u_aoeProgress, params.aoeProgress);
      gl.uniform1f(this.fxUniforms.u_aoeKind, params.aoeKind === 'sector' ? 1.0 : 0.0);
      gl.uniform2f(this.fxUniforms.u_aoeCenter, params.aoeCenterX, params.aoeCenterY);
      gl.uniform1f(this.fxUniforms.u_aoeRadius, params.aoeRadius);
      gl.uniform1f(this.fxUniforms.u_runeIntensity, params.runeIntensity ?? 1.0);
      gl.uniform1f(this.fxUniforms.u_sconceIntensity, params.sconceIntensity ?? 1.0);
      const rc = params.runeColor ?? [0.24, 0.74, 1.0];
      const pc = params.primaryLightColor ?? [0.56, 0.24, 0.95];
      const sc = params.secondaryLightColor ?? [0.18, 0.75, 1.0];
      gl.uniform3f(this.fxUniforms.u_runeColor, rc[0], rc[1], rc[2]);
      gl.uniform3f(this.fxUniforms.u_primaryLightColor, pc[0], pc[1], pc[2]);
      gl.uniform3f(this.fxUniforms.u_secondaryLightColor, sc[0], sc[1], sc[2]);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindVertexArray(null);
      return;
    }

    // Canvas2D lightweight fallback for rune glow & AoE telegraph
    if (this.ctx2d) {
      const ctx = this.ctx2d;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Pulsing central arcane rune ring
      const pulse = 0.25 + 0.12 * Math.sin(params.time * 2.4);
      ctx.strokeStyle = `rgba(92, 198, 255, ${pulse.toFixed(3)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(params.arenaCenterX, params.arenaCenterY, 76, 31, 0, 0, Math.PI * 2);
      ctx.stroke();

      // AoE Telegraph zone
      if (params.aoeActive) {
        const rx = params.aoeRadius;
        const ry = Math.round(params.aoeRadius / 2.35);
        ctx.fillStyle = 'rgba(155, 58, 235, 0.28)';
        ctx.beginPath();
        ctx.ellipse(params.aoeCenterX, params.aoeCenterY, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = 'rgba(255, 206, 72, 0.85)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(
          params.aoeCenterX,
          params.aoeCenterY,
          Math.max(4, rx * params.aoeProgress),
          Math.max(2, ry * params.aoeProgress),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  /**
   * Renders crisp placeholder starfield + card when viewing an upcoming non-combat scene.
   */
  public drawPlaceholderBackdrop(time: number, accentHex: string): void {
    if (this.gl && this.fxProg && this.fxVao) {
      // Reuse FX shader for atmospheric starlit shrine glow
      this.drawArenaShaderFx({
        time,
        arenaCenterX: LOGICAL_WIDTH / 2,
        arenaCenterY: LOGICAL_HEIGHT * 0.62,
        bossX: LOGICAL_WIDTH / 2,
        bossY: LOGICAL_HEIGHT * 0.44,
        playerX: LOGICAL_WIDTH * 0.35,
        playerY: LOGICAL_HEIGHT * 0.62,
        weaponGlowR: 0.4,
        weaponGlowG: 0.78,
        weaponGlowB: 1.0,
        bossAuraIntensity: 0.65,
        hitFlash: 0,
        aoeActive: false,
        aoeProgress: 0,
        aoeKind: 'ring',
        aoeCenterX: LOGICAL_WIDTH / 2,
        aoeCenterY: LOGICAL_HEIGHT / 2,
        aoeRadius: 60,
      });
      return;
    }
    if (this.ctx2d) {
      const ctx = this.ctx2d;
      ctx.save();
      ctx.strokeStyle = accentHex;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(LOGICAL_WIDTH / 2, LOGICAL_HEIGHT * 0.62, 92, 36, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  private flushWebGLBuffer(
    data: Float32Array,
    count: number,
    additive: boolean,
  ): void {
    const gl = this.gl;
    if (!gl || !this.spriteProg || !this.spriteVao || !this.instanceVbo || !this.activeTexture) {
      return;
    }
    if (count <= 0) return;

    gl.useProgram(this.spriteProg);
    gl.bindVertexArray(this.spriteVao);
    gl.enable(gl.BLEND);
    if (additive) {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
    } else {
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    }

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.activeTexture);
    gl.uniform1i(this.uSpriteTex, 0);
    gl.uniform2f(this.uSpriteRes, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.instanceVbo);
    gl.bufferSubData(
      gl.ARRAY_BUFFER,
      0,
      data.subarray(0, count * FLOATS_PER_INSTANCE),
    );

    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    gl.bindVertexArray(null);
  }

  private flushCanvas2DQueue(queue: SpriteDrawOptions[], additive: boolean): void {
    const ctx = this.ctx2d;
    const atlas = this.activeAtlas;
    if (!ctx || !atlas || queue.length === 0) return;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (additive) {
      ctx.globalCompositeOperation = 'lighter';
    }

    for (const opts of queue) {
      const frame = atlas.manifest.frames[opts.frame];
      if (!frame) continue;
      const sx = opts.scaleX ?? 1;
      const sy = opts.scaleY ?? 1;
      const dw = Math.round(opts.w ?? frame.w * sx);
      const dh = Math.round(opts.h ?? frame.h * sy);
      const dx = Math.round(opts.x - frame.anchorX * dw);
      const dy = Math.round(opts.y - frame.anchorY * dh);

      ctx.globalAlpha = opts.a ?? 1;
      if (opts.frame === 'white_px') {
        const r = Math.min(255, Math.round((opts.r ?? 1) * 255));
        const g = Math.min(255, Math.round((opts.g ?? 1) * 255));
        const b = Math.min(255, Math.round((opts.b ?? 1) * 255));
        ctx.fillStyle = `rgb(${r},${g},${b})`;
        ctx.fillRect(dx, dy, dw, dh);
        continue;
      }

      if (opts.flipX) {
        ctx.save();
        ctx.translate(dx + dw, dy);
        ctx.scale(-1, 1);
        ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, 0, 0, dw, dh);
        ctx.restore();
      } else {
        ctx.drawImage(atlas.image, frame.x, frame.y, frame.w, frame.h, dx, dy, dw, dh);
      }
    }

    ctx.restore();
  }

  public destroy(): void {
    const gl = this.gl;
    if (gl) {
      if (this.spriteProg) gl.deleteProgram(this.spriteProg);
      if (this.rampProg) gl.deleteProgram(this.rampProg);
      if (this.fxProg) gl.deleteProgram(this.fxProg);
      if (this.quadVbo) gl.deleteBuffer(this.quadVbo);
      if (this.instanceVbo) gl.deleteBuffer(this.instanceVbo);
      if (this.spriteVao) gl.deleteVertexArray(this.spriteVao);
      if (this.fxVao) gl.deleteVertexArray(this.fxVao);
    }
    this.spriteProg = null;
    this.rampProg = null;
    this.fxProg = null;
    this.rampScratchCanvas = null;
    this.rampScratchCtx = null;
    this.quadVbo = null;
    this.instanceVbo = null;
    this.spriteVao = null;
    this.fxVao = null;
    this.gl = null;
    this.ctx2d = null;
    this.canvas = null;
    this.activeAtlas = null;
    this.activeTexture = null;
  }
}
