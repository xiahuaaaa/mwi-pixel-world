import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import {
  ATLAS_FETCH_TIMEOUT_MS,
  AtlasCache,
  DEFAULT_ATLAS_BASE_URL,
  DEFAULT_ATLAS_BASE_URLS,
  resolveAtlasBaseUrl,
  resolveAtlasBaseUrls,
} from '../src/assets/atlas-cache.ts';
import { classifyCombatZone, normalizeMonsterId } from '../src/core/state-mirror.ts';
import {
  getBackdropFrameForArchetype,
  resolveMonsterFrame,
} from '../src/scenes/boss-arena.ts';
import { getCombatBiome } from '../src/scenes/combat-biomes.ts';

test('v0.15.2 Gate 1: resolveAtlasBaseUrls() prioritizes fastly.jsdelivr.net -> cdn.jsdelivr.net -> raw.githubusercontent.com with deduplication', () => {
  assert.equal(ATLAS_FETCH_TIMEOUT_MS, 6000);
  assert.deepEqual(DEFAULT_ATLAS_BASE_URLS, [
    'https://fastly.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases',
    'https://cdn.jsdelivr.net/gh/xiahuaaaa/mwi-pixel-world@main/assets/atlases',
    'https://raw.githubusercontent.com/xiahuaaaa/mwi-pixel-world/main/assets/atlases',
  ]);
  assert.equal(DEFAULT_ATLAS_BASE_URL, DEFAULT_ATLAS_BASE_URLS[0]);
  assert.deepEqual(resolveAtlasBaseUrls(), DEFAULT_ATLAS_BASE_URLS);
  assert.equal(resolveAtlasBaseUrl(), DEFAULT_ATLAS_BASE_URLS[0]);

  // Explicit base goes first and falls back to DEFAULT_ATLAS_BASE_URLS (deduplicated)
  const withCustom = resolveAtlasBaseUrls('https://mirror.example.cn/atlases///');
  assert.deepEqual(withCustom, [
    'https://mirror.example.cn/atlases',
    ...DEFAULT_ATLAS_BASE_URLS,
  ]);

  // Deduplicates when explicit base matches an existing CDN
  const withDuplicate = resolveAtlasBaseUrls(`${DEFAULT_ATLAS_BASE_URLS[1]}/`);
  assert.deepEqual(withDuplicate, [
    DEFAULT_ATLAS_BASE_URLS[1],
    DEFAULT_ATLAS_BASE_URLS[0],
    DEFAULT_ATLAS_BASE_URLS[2],
  ]);

  // Sticky winner takes highest priority once a CDN succeeds
  const withSticky = resolveAtlasBaseUrls(undefined, DEFAULT_ATLAS_BASE_URLS[1]);
  assert.deepEqual(withSticky, [
    DEFAULT_ATLAS_BASE_URLS[1],
    DEFAULT_ATLAS_BASE_URLS[0],
    DEFAULT_ATLAS_BASE_URLS[2],
  ]);
});

test('v0.15.2 Gate 2: Primary CDN failure cleanly falls back to secondary CDN, succeeds, and promotes sticky winner', async () => {
  const prevFetch = globalThis.fetch;
  const prevIdb = globalThis.indexedDB;
  const prevCreateImageBitmap = globalThis.createImageBitmap;
  const requestedUrls = [];

  const mockManifest = (sceneId) => ({
    id: sceneId,
    version: 2,
    image: `${sceneId}.webp`,
    width: 512,
    height: 512,
    logicalWidth: 480,
    logicalHeight: 270,
    frames: {
      backdrop_cavern: { x: 0, y: 0, w: 480, h: 270, anchorX: 0, anchorY: 0 },
      hero_magic_idle_0: { x: 0, y: 0, w: 32, h: 48, anchorX: 0.5, anchorY: 1 },
      green_dragon: { x: 0, y: 0, w: 44, h: 44, anchorX: 0.5, anchorY: 0.92 },
      frostfire_dragon: { x: 44, y: 0, w: 44, h: 44, anchorX: 0.5, anchorY: 0.92 },
    },
  });

  try {
    globalThis.indexedDB = undefined;
    globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });
    globalThis.fetch = async (url) => {
      const s = String(url);
      requestedUrls.push(s);
      // Simulate primary fastly.jsdelivr.net failing (e.g., reset/503)
      if (s.startsWith(DEFAULT_ATLAS_BASE_URLS[0])) {
        throw new Error('ECONNRESET primary CDN');
      }
      // Secondary cdn.jsdelivr.net succeeds
      if (s.startsWith(DEFAULT_ATLAS_BASE_URLS[1])) {
        if (s.includes('.json')) {
          const id = s.includes('monsters.json') ? 'monsters' : 'boss-arena';
          return { ok: true, status: 200, text: async () => JSON.stringify(mockManifest(id)) };
        }
        return { ok: true, status: 200, blob: async () => new Blob(['webp-data']) };
      }
      throw new Error(`Unexpected CDN call: ${s}`);
    };

    const cache = new AtlasCache();
    assert.equal(cache.getStickyBaseUrl(), null);

    // First load fails on fastly, succeeds on cdn.jsdelivr.net
    const first = await cache.loadAtlas('boss-arena');
    assert.equal(first.source, 'network');
    assert.equal(cache.getStickyBaseUrl(), DEFAULT_ATLAS_BASE_URLS[1]);
    assert.equal(cache.getDiagnostics().stickyBaseUrl, DEFAULT_ATLAS_BASE_URLS[1]);
    assert.deepEqual(requestedUrls, [
      `${DEFAULT_ATLAS_BASE_URLS[0]}/boss-arena.json?v=2`,
      `${DEFAULT_ATLAS_BASE_URLS[1]}/boss-arena.json?v=2`,
      `${DEFAULT_ATLAS_BASE_URLS[1]}/boss-arena.webp?v=2`,
    ]);

    // Second atlas load hits the sticky winner immediately with ZERO retry on failed primary CDN
    requestedUrls.length = 0;
    const second = await cache.loadAtlas('monsters');
    assert.equal(second.source, 'network');
    assert.deepEqual(requestedUrls, [
      `${DEFAULT_ATLAS_BASE_URLS[1]}/monsters.json?v=2`,
      `${DEFAULT_ATLAS_BASE_URLS[1]}/monsters.webp?v=2`,
    ]);
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.indexedDB = prevIdb;
    globalThis.createImageBitmap = prevCreateImageBitmap;
  }
});

test('v0.15.2 Gate 3: Per-request timeout aborts hung CDN and falls back; throws aggregated error only when all CDNs fail', async () => {
  const prevFetch = globalThis.fetch;
  const prevIdb = globalThis.indexedDB;
  const prevCreateImageBitmap = globalThis.createImageBitmap;

  try {
    globalThis.indexedDB = undefined;
    globalThis.createImageBitmap = async () => ({ width: 512, height: 512, close() {} });

    // Case A: First CDN hangs -> AbortController fires timeout -> falls back to second CDN
    globalThis.fetch = (url, init) => {
      const s = String(url);
      if (s.startsWith(DEFAULT_ATLAS_BASE_URLS[0])) {
        return new Promise((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new Error('Aborted'));
          });
        });
      }
      if (s.startsWith(DEFAULT_ATLAS_BASE_URLS[1])) {
        if (s.includes('.json')) {
          return Promise.resolve({
            ok: true,
            status: 200,
            text: async () =>
              JSON.stringify({
                id: 'monsters',
                version: 2,
                image: 'monsters.webp',
                width: 512,
                height: 512,
                logicalWidth: 480,
                logicalHeight: 270,
                frames: { green_dragon: { x: 0, y: 0, w: 44, h: 44, anchorX: 0.5, anchorY: 0.92 } },
              }),
          });
        }
        return Promise.resolve({ ok: true, status: 200, blob: async () => new Blob(['ok']) });
      }
      return Promise.reject(new Error('unreachable'));
    };

    const cacheTimeout = new AtlasCache({ timeoutMs: 25 });
    const loaded = await cacheTimeout.loadAtlas('monsters');
    assert.equal(loaded.source, 'network');
    assert.equal(cacheTimeout.getStickyBaseUrl(), DEFAULT_ATLAS_BASE_URLS[1]);

    // Case B: All CDNs fail -> throws aggregated error mentioning all 3 CDNs
    globalThis.fetch = async (url) => {
      throw new Error(`down:${String(url)}`);
    };
    const cacheAllFail = new AtlasCache({ timeoutMs: 25 });
    await assert.rejects(
      () => cacheAllFail.loadAtlas('monsters'),
      (err) => {
        assert.ok(err instanceof Error);
        assert.match(err.message, /Failed to load atlas "monsters" from all 3 CDN\(s\)/);
        assert.match(err.message, /fastly\.jsdelivr\.net/);
        assert.match(err.message, /cdn\.jsdelivr\.net/);
        assert.match(err.message, /raw\.githubusercontent\.com/);
        return true;
      },
    );
  } finally {
    globalThis.fetch = prevFetch;
    globalThis.indexedDB = prevIdb;
    globalThis.createImageBitmap = prevCreateImageBitmap;
  }
});

test('v0.15.2 Gate 4: Built userscript @connect whitelist includes fastly.jsdelivr.net, cdn.jsdelivr.net, raw.githubusercontent.com and zero @connect *', () => {
  const distPath = resolve(process.cwd(), 'dist/mwi-pixel-world.user.js');
  const content = readFileSync(distPath, 'utf8');
  const headerMatch = content.match(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
  assert.ok(headerMatch, 'Missing ==UserScript== header in dist/mwi-pixel-world.user.js');
  const header = headerMatch[0];

  assert.match(header, /^\s*\/\/\s*@connect\s+fastly\.jsdelivr\.net\s*$/m);
  assert.match(header, /^\s*\/\/\s*@connect\s+cdn\.jsdelivr\.net\s*$/m);
  assert.match(header, /^\s*\/\/\s*@connect\s+raw\.githubusercontent\.com\s*$/m);
  assert.doesNotMatch(header, /^\s*\/\/\s*@connect\s+\*\s*$/m);
  assert.match(header, /^\s*\/\/\s*@license\s+MIT\s*$/m);
  assert.match(header, /^\s*\/\/\s*@version\s+0\.16\.3\s*$/m);
});

test('v0.15.2 Gate 5: Dragon Planet monsters (evergreen_dragon, frostfire_dragon, etc.) & zone backdrops resolve cleanly', () => {
  const monstersManifest = JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/monsters.json'), 'utf8'),
  );
  const bossArenaManifest = JSON.parse(
    readFileSync(resolve(process.cwd(), 'assets/atlases/boss-arena.json'), 'utf8'),
  );

  const expectedDragonFrames = [
    ['evergreen_dragon', 'green_dragon'],
    ['/monsters/evergreen_dragon', 'green_dragon'],
    ['Evergreen Dragon', 'green_dragon'],
    ['frostfire_dragon', 'frostfire_dragon'],
    ['/monsters/frostfire_dragon', 'frostfire_dragon'],
    ['red_dragon', 'red_dragon'],
    ['blue_dragon', 'blue_dragon'],
    ['green_dragon', 'green_dragon'],
    ['black_dragon', 'black_dragon'],
    ['ancient_dragon', 'ancient_dragon'],
    ['elder_dragon', 'elder_dragon'],
    ['obsidian_dragon', 'black_dragon'],
    ['infernal_dragon', 'red_dragon'],
  ];

  for (const [input, expectedFrame] of expectedDragonFrames) {
    const resolved = resolveMonsterFrame(input, monstersManifest.frames);
    assert.equal(
      resolved,
      expectedFrame,
      `Expected resolveMonsterFrame("${input}") -> "${expectedFrame}", got "${resolved}"`,
    );
    assert.ok(
      monstersManifest.frames[resolved],
      `Resolved dragon frame "${resolved}" missing from assets/atlases/monsters.json`,
    );
  }

  // State mirror normalization for EN & CN dragon names
  assert.equal(normalizeMonsterId('Evergreen Dragon'), 'green_dragon');
  assert.equal(normalizeMonsterId('/monsters/evergreen_dragon'), 'green_dragon');
  assert.equal(normalizeMonsterId('常青巨龙'), 'green_dragon');
  assert.equal(normalizeMonsterId('Frostfire Dragon'), 'frostfire_dragon');
  assert.equal(normalizeMonsterId('冰火巨龙'), 'frostfire_dragon');
  assert.equal(normalizeMonsterId('Obsidian Dragon'), 'black_dragon');
  assert.equal(normalizeMonsterId('Infernal Dragon'), 'red_dragon');

  // Dragon Planet & Planet of the Eyes combat zone + backdrop resolution
  assert.equal(classifyCombatZone('/actions/combat/dragon_planet'), 'dragon_planet');
  assert.equal(classifyCombatZone('巨龙星球'), 'dragon_planet');
  assert.equal(classifyCombatZone('/actions/combat/planet_of_the_eyes'), 'planet_of_the_eyes');

  for (const zoneId of ['dragon_planet', 'planet_of_the_eyes']) {
    const biome = getCombatBiome(zoneId);
    const backdropFrame = getBackdropFrameForArchetype(biome.backdropArchetype);
    assert.ok(
      bossArenaManifest.frames[backdropFrame],
      `Backdrop frame "${backdropFrame}" for zone "${zoneId}" missing from boss-arena.json`,
    );
  }
});
