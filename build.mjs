import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'));
const version = pkg.version;

const userscriptBanner = [
  '// ==UserScript==',
  '// @name         MWI · Pixel World',
  '// @namespace    mwi-pixel-world',
  `// @version      ${version}`,
  '// @description  Milky Way Idle — Native WebGL2 Hi-Bit Boss Arena, WebP Atlas/IndexedDB Cache & Mini-Overworld Entry',
  '// @match        https://www.milkywayidle.com/*',
  '// @match        https://test.milkywayidle.com/*',
  '// @grant        GM_addStyle',
  '// @grant        GM_getValue',
  '// @grant        GM_setValue',
  '// @grant        GM_xmlhttpRequest',
  '// @connect      raw.githubusercontent.com',
  '// @connect      *',
  '// @run-at       document-idle',
  '// ==/UserScript==',
  '',
].join('\n');

const outFile = resolve(__dirname, 'dist/mwi-pixel-world.user.js');
mkdirSync(dirname(outFile), { recursive: true });

await esbuild.build({
  entryPoints: [resolve(__dirname, 'src/index.ts')],
  bundle: true,
  format: 'iife',
  target: ['es2022'],
  minify: false,
  sourcemap: false,
  outfile: outFile,
  banner: {
    js: userscriptBanner,
  },
  define: {
    __MWI_PW_VERSION__: JSON.stringify(version),
  },
});

console.log(`[build] Built ${outFile} (v${version})`);
