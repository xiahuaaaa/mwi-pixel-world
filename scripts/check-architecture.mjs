import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');

function collectTsFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const stat = statSync(full);
    if (stat.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (entry.endsWith('.ts')) {
      results.push(full);
    }
  }
  return results;
}

function stripComments(source) {
  return source
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/(^|[^:])\/\/.*$/gm, '$1');
}

export function checkArchitecture() {
  const errors = [];
  const pkgPath = resolve(rootDir, 'package.json');
  const distPath = resolve(rootDir, 'dist/mwi-pixel-world.user.js');
  const srcDir = resolve(rootDir, 'src');

  const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'));

  if (!existsSync(distPath)) {
    errors.push(`Built userscript not found at ${distPath}`);
    return { ok: false, errors };
  }

  const distContent = readFileSync(distPath, 'utf8');
  const headerMatch = distContent.match(/\/\/ ==UserScript==[\s\S]*?\/\/ ==\/UserScript==/);
  if (!headerMatch) {
    errors.push('Missing Tampermonkey ==UserScript== metadata header in dist/mwi-pixel-world.user.js');
  } else {
    const header = headerMatch[0];

    // 1. @require = 0
    const requireMatches = header.match(/^\s*\/\/\s*@require\b/gm) ?? [];
    if (requireMatches.length > 0) {
      errors.push(`Forbidden @require directives found: ${requireMatches.length} (must be 0)`);
    }

    // 2. @version matches package.json
    const versionMatch = header.match(/^\s*\/\/\s*@version\s+([^\s]+)\s*$/m);
    if (!versionMatch) {
      errors.push('Missing @version in userscript metadata header');
    } else if (versionMatch[1] !== pkg.version) {
      errors.push(`Userscript @version (${versionMatch[1]}) does not match package.json (${pkg.version})`);
    }

    // 3. Required @match, @grant, and GreasyFork metadata
    const requiredMeta = [
      '@license      MIT',
      '@match        https://www.milkywayidle.com/*',
      '@match        https://test.milkywayidle.com/*',
      '@match        https://www.milkywayidlecn.com/*',
      '@match        https://test.milkywayidlecn.com/*',
      '@grant        GM_addStyle',
      '@grant        GM_getValue',
      '@grant        GM_setValue',
      '@grant        GM_xmlhttpRequest',
      '@connect      fastly.jsdelivr.net',
      '@connect      cdn.jsdelivr.net',
      '@connect      raw.githubusercontent.com',
      '@run-at       document-idle',
    ];
    for (const meta of requiredMeta) {
      const [key, val] = meta.split(/\s+/);
      const regex = new RegExp(`^\\s*//\\s*${key}\\s+${val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'm');
      if (!regex.test(header)) {
        errors.push(`Missing required metadata directive: ${key} ${val}`);
      }
    }

    // 3b. Reject wildcard @connect *
    if (/^\s*\/\/\s*@connect\s+\*\s*$/m.test(header)) {
      errors.push('Forbidden wildcard @connect * detected in userscript metadata header');
    }
  }

  // 4. 0 ws.send across src/ and dist/
  const filesToInspect = [
    ...collectTsFiles(srcDir).map((p) => ({ path: p, content: readFileSync(p, 'utf8') })),
    { path: distPath, content: distContent },
  ];

  const wsSendPatterns = [
    /\bws\s*\.\s*send\s*\(/g,
    /\bWebSocket\s*\.\s*prototype\s*\.\s*send\b/g,
    /\bsocket\s*\.\s*send\s*\(/g,
  ];

  for (const file of filesToInspect) {
    const code = stripComments(file.content);
    for (const pattern of wsSendPatterns) {
      const matches = code.match(pattern);
      if (matches && matches.length > 0) {
        errors.push(`Forbidden read-only violation (${pattern}) in ${file.path}: ${matches.length} occurrence(s)`);
      }
    }
  }

  // 5. new MutationObserver <= 1 across src/ and dist/
  const srcFiles = collectTsFiles(srcDir);
  let srcObserverCount = 0;
  for (const filePath of srcFiles) {
    const code = stripComments(readFileSync(filePath, 'utf8'));
    const matches = code.match(/\bnew\s+MutationObserver\s*\(/g) ?? [];
    srcObserverCount += matches.length;
  }
  if (srcObserverCount > 1) {
    errors.push(`Too many MutationObserver instances in src/: ${srcObserverCount} (max 1)`);
  }

  const distObserverMatches = stripComments(distContent).match(/\bnew\s+MutationObserver\s*\(/g) ?? [];
  if (distObserverMatches.length > 1) {
    errors.push(`Too many MutationObserver instances in dist bundle: ${distObserverMatches.length} (max 1)`);
  }

  // 6. No hardcoded CSS module hashes in src/core/selectors.ts
  const selectorsPath = resolve(rootDir, 'src/core/selectors.ts');
  if (existsSync(selectorsPath)) {
    const selectorsCode = stripComments(readFileSync(selectorsPath, 'utf8'));
    const hashRegex = /__[a-zA-Z0-9]{4,}/g;
    const hashMatches = selectorsCode.match(hashRegex) ?? [];
    if (hashMatches.length > 0) {
      errors.push(`Hardcoded CSS module hash(es) detected in src/core/selectors.ts: ${hashMatches.join(', ')}`);
    }
  }

  // 7. GM_setValue < 30 KB guard present in src/core/storage.ts
  const storagePath = resolve(rootDir, 'src/core/storage.ts');
  if (existsSync(storagePath)) {
    const storageCode = stripComments(readFileSync(storagePath, 'utf8'));
    if (!storageCode.includes('MAX_GM_STORAGE_BYTES')) {
      errors.push('Missing MAX_GM_STORAGE_BYTES (<30 KB) guard in src/core/storage.ts');
    }
  }

  // 8. Zero heavy third-party engines (PixiJS, Phaser, Three.js)
  const deps = { ...(pkg.dependencies ?? {}), ...(pkg.devDependencies ?? {}) };
  for (const banned of ['pixi.js', 'phaser', 'three']) {
    if (banned in deps) {
      errors.push(`Forbidden heavy third-party engine dependency in package.json: ${banned}`);
    }
  }

  // 9. Retired floating island procedural slop files must be removed
  for (const retired of ['src/world/sprites.ts', 'src/world/pathfinding.ts', 'src/world/island-engine.ts']) {
    if (existsSync(resolve(rootDir, retired))) {
      errors.push(`Retired procedural floating island file still exists: ${retired}`);
    }
  }

  // 10. All committed Phase 1-6 + v0.13.0 WebP + JSON atlas artifacts must exist
  const requiredAtlases = [
    'boss-arena',
    'arcane-sanctuary',
    'indoor-workshop',
    'wilds-town',
    'monsters',
    'monsters-animated',
    'monsters-animated-2',
    'monsters-animated-3',
    'monsters-animated-4',
    'monsters-animated-5',
    'vfx-flipbooks',
    'hero-paperdoll',
  ];
  for (const id of requiredAtlases) {
    for (const ext of ['webp', 'json']) {
      const asset = `assets/atlases/${id}.${ext}`;
      if (!existsSync(resolve(rootDir, asset))) {
        errors.push(`Missing committed atlas artifact: ${asset}`);
      }
    }
  }

  // 10d. v0.13.0 hero-paperdoll.webp must stay compact (<= 65 KB)
  const heroPdWebpPath = resolve(rootDir, 'assets/atlases/hero-paperdoll.webp');
  if (existsSync(heroPdWebpPath)) {
    const heroPdBytes = statSync(heroPdWebpPath).size;
    if (heroPdBytes > 65 * 1024) {
      errors.push(
        `hero-paperdoll.webp size ${(heroPdBytes / 1024).toFixed(1)}KB exceeds 65KB v0.13.0 budget`,
      );
    }
  }

  // 10b. v0.15.0 vfx-flipbooks.webp (v6, 78 archetypes / 59/59 abilities) must stay compact (<= 220 KB)
  const vfxWebpPath = resolve(rootDir, 'assets/atlases/vfx-flipbooks.webp');
  if (existsSync(vfxWebpPath)) {
    const vfxBytes = statSync(vfxWebpPath).size;
    if (vfxBytes > 220 * 1024) {
      errors.push(
        `vfx-flipbooks.webp size ${(vfxBytes / 1024).toFixed(1)}KB exceeds 220KB v0.15.0 budget`,
      );
    }
  }

  // 10c. Phase 6 monsters.webp (v2, 115 monsters) must stay compact (<= 45 KB)
  const monstersWebpPath = resolve(rootDir, 'assets/atlases/monsters.webp');
  if (existsSync(monstersWebpPath)) {
    const monstersBytes = statSync(monstersWebpPath).size;
    if (monstersBytes > 45 * 1024) {
      errors.push(
        `monsters.webp size ${(monstersBytes / 1024).toFixed(1)}KB exceeds 45KB Phase 6 budget`,
      );
    }
  }

  // 10e. v0.19.0 monsters-animated.webp (Batch 2, 22 animated monsters / 176 frames) must stay compact (<= 420 KB)
  const monstersAnimWebpPath = resolve(rootDir, 'assets/atlases/monsters-animated.webp');
  if (existsSync(monstersAnimWebpPath)) {
    const monstersAnimBytes = statSync(monstersAnimWebpPath).size;
    if (monstersAnimBytes > 420 * 1024) {
      errors.push(
        `monsters-animated.webp size ${(monstersAnimBytes / 1024).toFixed(1)}KB exceeds 420KB v0.19.0 budget`,
      );
    }
  }

  // 10f. v0.24.0 monsters-animated-2.webp (v2, Batch 3B, 12 animated bosses / 96 frames) must stay compact (<= 420 KB)
  const monstersAnim2WebpPath = resolve(rootDir, 'assets/atlases/monsters-animated-2.webp');
  if (existsSync(monstersAnim2WebpPath)) {
    const monstersAnim2Bytes = statSync(monstersAnim2WebpPath).size;
    if (monstersAnim2Bytes > 420 * 1024) {
      errors.push(
        `monsters-animated-2.webp size ${(monstersAnim2Bytes / 1024).toFixed(1)}KB exceeds 420KB v0.24.0 budget`,
      );
    }
  }

  // 10g. v0.26.0 monsters-animated-3.webp (v2, Batch 4B+4C, 21 animated monsters / 168 frames) must stay compact (<= 420 KB)
  const monstersAnim3WebpPath = resolve(rootDir, 'assets/atlases/monsters-animated-3.webp');
  if (existsSync(monstersAnim3WebpPath)) {
    const monstersAnim3Bytes = statSync(monstersAnim3WebpPath).size;
    if (monstersAnim3Bytes > 420 * 1024) {
      errors.push(
        `monsters-animated-3.webp size ${(monstersAnim3Bytes / 1024).toFixed(1)}KB exceeds 420KB v0.26.0 budget`,
      );
    }
  }

  // 10h. v0.28.0 monsters-animated-4.webp (v2, Batch 5B+Bears, 29 animated monsters / 232 frames) must stay compact (<= 420 KB)
  const monstersAnim4WebpPath = resolve(rootDir, 'assets/atlases/monsters-animated-4.webp');
  if (existsSync(monstersAnim4WebpPath)) {
    const monstersAnim4Bytes = statSync(monstersAnim4WebpPath).size;
    if (monstersAnim4Bytes > 420 * 1024) {
      errors.push(
        `monsters-animated-4.webp size ${(monstersAnim4Bytes / 1024).toFixed(1)}KB exceeds 420KB v0.28.0 budget`,
      );
    }
  }

  // 10i. v0.29.0 monsters-animated-5.webp (v1, Batch 6A, 12 animated monsters / 96 frames) must stay compact (<= 420 KB)
  const monstersAnim5WebpPath = resolve(rootDir, 'assets/atlases/monsters-animated-5.webp');
  if (existsSync(monstersAnim5WebpPath)) {
    const monstersAnim5Bytes = statSync(monstersAnim5WebpPath).size;
    if (monstersAnim5Bytes > 420 * 1024) {
      errors.push(
        `monsters-animated-5.webp size ${(monstersAnim5Bytes / 1024).toFixed(1)}KB exceeds 420KB v0.29.0 budget`,
      );
    }
  }

  const distBytes = statSync(distPath).size;
  const maxBundleBytes = 624 * 1024;
  if (distBytes > maxBundleBytes) {
    errors.push(
      `Bundle size ${(distBytes / 1024).toFixed(1)}KB exceeds 624KB GreasyFork unminified budget`,
    );
  }

  return {
    ok: errors.length === 0,
    errors,
    stats: {
      version: pkg.version,
      srcObserverCount,
      distObserverCount: distObserverMatches.length,
      distBytes,
    },
  };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = checkArchitecture();
  if (!result.ok) {
    console.error('[check:arch] Architecture invariant check FAILED:');
    for (const err of result.errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }
  console.log(
    `[check:arch] PASS (v${result.stats.version}, ws.send=0, @require=0, MutationObserver=${result.stats.distObserverCount}/1, GM_setValue<30KB, bundle=${(result.stats.distBytes / 1024).toFixed(1)}KB)`
  );
}
