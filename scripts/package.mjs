#!/usr/bin/env node
/**
 * 打包脚本：把已构建的 dist/ 变成可直接上传 Chrome Web Store 的 zip。
 *
 * 规则（见 Sprint Plan/03-PACKAGE-PLAN.md）：
 * 1. 只打包 dist/，源码 / tests / node_modules 一律不进 zip
 * 2. 校验 manifest：版本与 package.json 一致、描述与名称不超限、图标存在且尺寸正确、
 *    side_panel.default_path 与 background.service_worker 指向真实文件、无 sourcemap
 * 3. zip 根目录直接是 manifest.json（不多一层文件夹，否则 CWS 报「清单不可读」）
 * 4. 打印文件数、解压体积、zip 体积
 */
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import AdmZip from 'adm-zip';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const releaseDir = join(root, 'release');

const NAME_MAX = 45;
const DESCRIPTION_MAX = 132;

const problems = [];
const notes = [];

function fail(message) {
  problems.push(message);
}

function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch (error) {
    throw new Error(`无法解析 ${path}：${error.message}`);
  }
}

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

/** PNG 的宽高在 IHDR 里：8 字节签名 + 4 长度 + 'IHDR' + 宽 4 + 高 4。 */
function pngSize(file) {
  const buf = readFileSync(file);
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (buf.length < 24 || !buf.subarray(0, 8).equals(signature)) return null;
  const declared = buf.toString('ascii', 12, 16);
  if (declared !== 'IHDR') return null;
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

if (!existsSync(dist)) {
  console.error('✗ dist/ 不存在。先跑 npm run build。');
  process.exit(1);
}

const pkg = readJson(join(root, 'package.json'));
const manifest = readJson(join(dist, 'manifest.json'));

/* ---------- manifest 校验 ---------- */

if (manifest.manifest_version !== 3) fail(`manifest_version 必须是 3，当前 ${manifest.manifest_version}`);

if (manifest.version !== pkg.version) {
  fail(`版本不一致：manifest ${manifest.version} / package.json ${pkg.version}`);
}

/* ---------- 多语言文案（manifest 用 __MSG_x__ 引用） ---------- */

const defaultLocale = String(manifest.default_locale ?? '');
if (!defaultLocale) fail('default_locale 缺失：manifest 用 __MSG_ 引用文案时必须声明');

const localesDir = join(dist, '_locales');
const localeNames = existsSync(localesDir)
  ? readdirSync(localesDir, { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name)
  : [];
if (localeNames.length === 0) fail('_locales/ 缺失（界面文案与商店名称都靠它）');
else if (defaultLocale && !localeNames.includes(defaultLocale)) {
  fail(`_locales/${defaultLocale} 缺失（default_locale 指向的目录不存在）`);
}

function messagesOf(locale) {
  const file = join(localesDir, locale, 'messages.json');
  if (!existsSync(file)) return {};
  try {
    return readJson(file);
  } catch (error) {
    fail(`_locales/${locale}/messages.json 无法解析：${error.message}`);
    return {};
  }
}

function resolveMessage(value, locale) {
  const raw = String(value ?? '');
  const match = /^__MSG_([A-Za-z0-9_]+)__$/.exec(raw);
  if (!match) return raw;
  const entry = messagesOf(locale)[match[1]];
  if (!entry || typeof entry.message !== 'string' || !entry.message.trim()) {
    fail(`_locales/${locale} 缺少可用文案 __MSG_${match[1]}__`);
    return '';
  }
  return entry.message;
}

const localized = localeNames.map((locale) => ({
  locale,
  name: resolveMessage(manifest.name, locale),
  description: resolveMessage(manifest.description, locale),
}));

for (const entry of localized) {
  if (!entry.name) fail(`_locales/${entry.locale} 的名称为空`);
  if (entry.name.length > NAME_MAX) fail(`_locales/${entry.locale} 名称超限：${entry.name.length}/${NAME_MAX} 字符`);
  if (!entry.description) fail(`_locales/${entry.locale} 的描述为空`);
  if (entry.description.length > DESCRIPTION_MAX) {
    fail(`_locales/${entry.locale} 描述超限：${entry.description.length}/${DESCRIPTION_MAX} 字符`);
  }
}

if (!manifest.minimum_chrome_version) {
  fail('minimum_chrome_version 缺失（sidePanel 需要 114）');
}

const panelPath = manifest.side_panel?.default_path;
if (!panelPath) fail('side_panel.default_path 缺失');
else if (!existsSync(join(dist, panelPath))) fail(`side_panel.default_path 指向的文件不存在：${panelPath}`);

const worker = manifest.background?.service_worker;
if (!worker) fail('background.service_worker 缺失');
else if (!existsSync(join(dist, worker))) fail(`service_worker 指向的文件不存在：${worker}`);

/* 内容脚本不在 manifest 里（由 chrome.scripting.executeScript 注入），单独校验 */
const contentScript = 'content/extract.js';
if (!existsSync(join(dist, contentScript))) fail(`内容脚本缺失：${contentScript}`);

const requiredIcons = { 16: 16, 32: 32, 48: 48, 128: 128 };
for (const [key, size] of Object.entries(requiredIcons)) {
  const rel = manifest.icons?.[key];
  if (!rel) {
    fail(`icons.${key} 缺失`);
    continue;
  }
  const file = join(dist, rel);
  if (!existsSync(file)) {
    fail(`icons.${key} 指向的文件不存在：${rel}`);
    continue;
  }
  const dim = pngSize(file);
  if (!dim) fail(`icons.${key} 不是有效 PNG：${rel}`);
  else if (dim.width !== size || dim.height !== size) {
    fail(`icons.${key} 尺寸是 ${dim.width}×${dim.height}，应为 ${size}×${size}`);
  }
}

if (!Array.isArray(manifest.permissions) || manifest.permissions.length === 0) {
  fail('permissions 为空');
}
if (!Array.isArray(manifest.optional_host_permissions) || !manifest.optional_host_permissions.includes('<all_urls>')) {
  fail('optional_host_permissions 需保留 <all_urls>（按域名申请依赖它）');
}
if (/webNavigation/.test(JSON.stringify(manifest.permissions))) {
  notes.push('permissions 含 webNavigation：src/background/index.ts 用它捕获 SPA 站内跳转，保留');
}

/* ---------- 产物校验 ---------- */

const files = walk(dist);
const sourceMaps = files.filter((file) => file.endsWith('.map'));
if (sourceMaps.length > 0) fail(`dist 含 sourcemap（不上架）：${sourceMaps.map((f) => relative(dist, f)).join(', ')}`);

const htmlFiles = files.filter((file) => file.endsWith('.html'));
for (const html of htmlFiles) {
  const text = readFileSync(html, 'utf8');
  const refs = [...text.matchAll(/(?:src|href)="([^"]+)"/g)].map((match) => match[1]);
  for (const ref of refs) {
    if (/^(?:https?:|data:|#)/.test(ref)) continue;
    const target = resolve(dirname(html), ref.split('?')[0]);
    if (!existsSync(target)) fail(`${relative(dist, html)} 引用了不存在的资源：${ref}`);
  }
}

/* ---------- 打包 ---------- */

const zip = new AdmZip();
for (const file of files) {
  /* zip 条目用 / 分隔，根目录直接是 manifest.json，不多一层 dist/ */
  const entryName = relative(dist, file).split('\\').join('/');
  zip.addFile(entryName, readFileSync(file));
}

if (problems.length > 0) {
  console.error('✗ 打包校验未通过：');
  for (const problem of problems) console.error(`  · ${problem}`);
  process.exit(1);
}

const zipName = `gsc-extension-${manifest.version}.zip`;
const zipPath = join(releaseDir, zipName);
mkdirSync(releaseDir, { recursive: true });
zip.writeZip(zipPath);

/* 现算一遍，避免 adm-zip 内部 buffer 与实际写盘不一致时误报 */
const raw = readFileSync(zipPath);
const zipSize = statSync(zipPath).size;
const unpacked = files.reduce((sum, file) => sum + statSync(file).size, 0);

/* 发布产物带校验和：仓库里存的是二进制，至少要能证明「这个 zip 没被改过」 */
const sha256 = createHash('sha256').update(raw).digest('hex');
const checksumName = `${zipName}.sha256`;
writeFileSync(join(releaseDir, checksumName), `${sha256}  ${zipName}\n`);

const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;
const manifestNotes = [];
manifestNotes.push(manifest.version);
manifestNotes.push(`${localeNames.length} 个语言（${localeNames.join(' / ')}）`);
manifestNotes.push(`最低 Chrome ${manifest.minimum_chrome_version}`);

console.log(`✓ ${zipName}`);
console.log(`  文件数   ${files.length}`);
console.log(`  解压体积 ${kb(unpacked)}`);
console.log(`  zip 体积 ${kb(zipSize)}（${raw.length === zipSize ? '写盘一致' : '体积读取异常'}）`);
console.log(`  清单     ${manifestNotes.join(' · ')}`);
for (const entry of localized) {
  console.log(`  文案     ${entry.locale.padEnd(6)} ${entry.name} · 描述 ${entry.description.length}/${DESCRIPTION_MAX}`);
}
console.log(`  输出     ${zipPath}`);
console.log(`  校验和   ${sha256.slice(0, 16)}… → ${checksumName}`);
for (const note of notes) console.log(`  备注     ${note}`);

if (unpacked > 2 * 1024 * 1024) {
  console.warn('⚠ 解压体积超过 2MB，检查是否误打包了源码或资源');
}
