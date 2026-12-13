#!/usr/bin/env node
/**
 * 把 Side Panel 渲染成一个自包含的静态 HTML（内联 CSS + JS），用于截图与视觉验收。
 * 用法：
 *   node scripts/preview.mjs                     # 当前视觉 → preview-dist/after.html
 *   node scripts/preview.mjs --rev HEAD --out before.html
 *   node scripts/preview.mjs --open              # 同时复制一份 index.html 便于预览
 *
 * --rev 用 git 里某个提交的 styles.css，用来拍「改前」。
 */
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const valueOf = (flag) => {
  const index = args.indexOf(flag);
  return index >= 0 ? args[index + 1] : undefined;
};

const outName = valueOf('--out') ?? 'index.html';
const rev = valueOf('--rev');

const cssPath = join(root, 'src/sidepanel/styles.css');
const css = rev ? execSync(`git show ${rev}:src/sidepanel/styles.css`, { cwd: root, encoding: 'utf8' }) : readFileSync(cssPath, 'utf8');

const bundle = await build({
  entryPoints: [join(root, 'preview/main.tsx')],
  bundle: true,
  write: false,
  format: 'iife',
  platform: 'browser',
  jsx: 'automatic',
  target: 'chrome114',
  minify: true,
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'warning',
});

const js = bundle.outputFiles[0].text.replace(/<\/script>/g, '<\\/script>');

const shell = `
  html, body { background-color: #06070a; }
  body {
    display: flex;
    justify-content: center;
    padding: 26px 20px;
    min-height: 100vh;
  }
  /* 面板本身透一点，好让 body 的光斑透上来被玻璃块折射 */
  #root.panel {
    width: 340px;
    height: 780px;
    overflow-y: auto;
    background: rgba(6, 7, 10, 0.35);
    border: 1px solid rgba(255, 255, 255, 0.09);
    border-radius: 18px;
    box-shadow: 0 30px 80px rgba(0, 0, 0, 0.6);
  }
`;

const htmlFor = (locale, view) => `<!doctype html>
<html lang="${locale}">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>GSC Side Panel — preview${rev ? ` (${rev})` : ''} · ${locale}${view ? ` · ${view}` : ''}</title>
    <style>${css}</style>
    <style>${shell}</style>
  </head>
  <body>
    <div id="root" class="panel"></div>
    <script>window.__GSC_PREVIEW_LOCALE__='${locale}';${view ? `window.__GSC_PREVIEW_VIEW__='${view}';` : ''}</script>
    <script>${js}</script>
  </body>
</html>
`;

const outDir = join(root, 'preview-dist');
mkdirSync(outDir, { recursive: true });

const base = outName.replace(/\.html$/, '');
const variants = [
  ['zh-CN', '', ''],
  ['zh-CN', 'draft', '.draft'],
  ['zh-CN', 'context', '.context'],
  ['zh-CN', 'settings', '.settings'],
  ['zh-TW', '', '.zh-tw'],
  ['en-US', '', '.en'],
];
for (const [locale, view, suffix] of variants) {
  const file = join(outDir, `${base}${suffix}.html`);
  const html = htmlFor(locale, view);
  writeFileSync(file, html);
  console.log(`✓ ${file}（${(Buffer.byteLength(html) / 1024).toFixed(0)} KB · ${locale}${view ? ` · ${view}` : ''}${rev ? ` · styles from ${rev}` : ''}）`);
}

if (args.includes('--open')) {
  writeFileSync(join(outDir, 'index.html'), htmlFor('zh-CN', ''));
}
