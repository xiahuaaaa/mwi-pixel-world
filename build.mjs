import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import esbuild from 'esbuild';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(resolve(__dirname, 'package.json'), 'utf8'));
const version = pkg.version;

// 16x16 crisp pixel-art Bifrost rainbow bridge + starlight SVG icon
const bifrostIconSvg = [
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" shape-rendering="crispEdges">',
  '<rect width="16" height="16" rx="3" fill="#121426"/>',
  '<rect x="11" y="2" width="1" height="3" fill="#fff4c2"/>',
  '<rect x="10" y="3" width="3" height="1" fill="#fff4c2"/>',
  '<rect x="4" y="3" width="1" height="1" fill="#93c5fd"/>',
  '<rect x="5" y="7" width="6" height="1" fill="#ff5c77"/>',
  '<rect x="3" y="8" width="2" height="1" fill="#ff5c77"/>',
  '<rect x="11" y="8" width="2" height="1" fill="#ff5c77"/>',
  '<rect x="2" y="9" width="1" height="2" fill="#ff5c77"/>',
  '<rect x="13" y="9" width="1" height="2" fill="#ff5c77"/>',
  '<rect x="5" y="8" width="6" height="1" fill="#ffd166"/>',
  '<rect x="3" y="9" width="2" height="1" fill="#ffd166"/>',
  '<rect x="11" y="9" width="2" height="1" fill="#ffd166"/>',
  '<rect x="3" y="10" width="1" height="2" fill="#ffd166"/>',
  '<rect x="12" y="10" width="1" height="2" fill="#ffd166"/>',
  '<rect x="5" y="9" width="6" height="1" fill="#4ade80"/>',
  '<rect x="4" y="10" width="1" height="2" fill="#4ade80"/>',
  '<rect x="11" y="10" width="1" height="2" fill="#4ade80"/>',
  '<rect x="5" y="10" width="6" height="1" fill="#38bdf8"/>',
  '<rect x="5" y="11" width="1" height="2" fill="#38bdf8"/>',
  '<rect x="10" y="11" width="1" height="2" fill="#38bdf8"/>',
  '<rect x="6" y="11" width="4" height="1" fill="#a78bfa"/>',
  '<rect x="1" y="12" width="3" height="2" fill="#2a2f52"/>',
  '<rect x="12" y="12" width="3" height="2" fill="#2a2f52"/>',
  '</svg>',
].join('');
const bifrostIconDataUri = `data:image/svg+xml;utf8,${encodeURIComponent(bifrostIconSvg)}`;

const userscriptBanner = [
  '// ==UserScript==',
  '// @name         MWI · Bifrost',
  '// @name:zh-CN   MWI · Bifrost（彩虹桥 · 像素世界）',
  '// @namespace    https://milkywayidle.com/mwi-bifrost',
  `// @version      ${version}`,
  '// @description  Hi-Bit WebGL2 live pixel world for Milky Way Idle — 1:1 real-time mirror of all 13 skills, combat, labyrinth & 8-layer paper-doll gear. Zero UI skinning, strictly read-only (0 ws.send).',
  '// @description:zh-CN 银河奶牛放置（Milky Way Idle）高精像素世界插件（MWI · Hugunn 姐妹套件）——WebGL2 原生渲染，1:1 实时同步全部 13 项技能、战斗、迷宫与 8 层纸娃娃装备，零侵入原生 UI，严格只读安全（0 ws.send）。',
  '// @author       adudu',
  '// @license      MIT',
  '// @homepageURL  https://github.com/xiahuaaaa/mwi-pixel-world',
  `// @icon         ${bifrostIconDataUri}`,
  '// @match        https://www.milkywayidle.com/*',
  '// @match        https://test.milkywayidle.com/*',
  '// @match        https://www.milkywayidlecn.com/*',
  '// @match        https://test.milkywayidlecn.com/*',
  '// @grant        GM_addStyle',
  '// @grant        GM_getValue',
  '// @grant        GM_setValue',
  '// @grant        GM_xmlhttpRequest',
  '// @connect      fastly.jsdelivr.net',
  '// @connect      cdn.jsdelivr.net',
  '// @connect      raw.githubusercontent.com',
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
  charset: 'utf8',
  minify: false,
  keepNames: true,
  legalComments: 'none',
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
