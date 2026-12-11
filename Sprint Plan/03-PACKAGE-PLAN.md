# 03 — 封装计划（Packaging）

Status: `PROPOSED` — 2026-12-11。
目标：产出一个**能直接上传 Chrome Web Store** 的 zip，且这个 zip 能用 `npm run package` 一键复现。

## 1. 现状（实查）

| 项 | 状态 |
|---|---|
| manifest | v3，字段齐（`side_panel` / `background.service_worker` / `optional_host_permissions`） |
| 版本 | `0.1.0` |
| 图标 | `public/icons/{16,32,48,128}.png` 四尺寸齐 |
| 构建 | `vite build` + `vite build --config vite.content.config.ts`（内容脚本单独入口） |
| 产物 | `dist/`：`assets/` · `background/` · `content/` · `icons/` · `src/sidepanel/index.html` · `manifest.json` |

**已经能加载**（`chrome://extensions` → 加载已解压的 `dist/`），但**还不能直接上架**——缺打包脚本、缺商店素材、权限说明没写。

## 2. manifest 定稿要做的事

| # | 项 | 现在 | 改成 |
|---|---|---|---|
| 1 | `version` | `0.1.0` | 首发用 `1.0.0`；之后按 semver 递增 |
| 2 | `description` | 「Bring browser context into GSC.」 | 上架文案要具体（见 §4），且**英文 ≤132 字符**（CWS 限制） |
| 3 | `name` | `GSC Browser Extension` | 商店名建议 `GSC — Context Capture`（含关键词，≤45 字符） |
| 4 | `permissions` | `sidePanel, storage, tabs, scripting, webNavigation` | 逐项复核：`webNavigation` 是否真用到？用不到就删（多一项多一轮审核问询） |
| 5 | `optional_host_permissions` | `<all_urls>` | **保留可选**（不是必选）。这是审核里最敏感的一条，必须在提交说明里讲清用途 |
| 6 | `minimum_chrome_version` | 无 | 补 `"114"`（`sidePanel` API 从 114 稳定） |
| 7 | `content_security_policy` | 默认 | 保持默认；若引入内联脚本必须显式声明 |

## 3. 打包脚本

新增 `package.json` 一项：

```json
"package": "npm run check && npm test && npm run build && node scripts/package.mjs"
```

`scripts/package.mjs` 要做四件事：

1. **只打包 `dist/`**——源码、`tests/`、`node_modules` 一律不进 zip（CWS 会拒收含源码包的提交，也因为体积）
2. **校验 `manifest.json`**：`version` 与 `package.json` 一致、四尺寸图标存在且能被解析、`default_path` 指向真实文件
3. **产出 `gsc-extension-<version>.zip`**：zip 根目录直接是 `manifest.json`（不能多一层文件夹，否则 CWS 报"清单不可读"）
4. **打印体积与文件数**：`dist` 目标 < 2MB（当前产物约 200KB 级，很安全）

验收：`npm run package` → 清空 `dist` 重跑 → zip 可被 `chrome://extensions` 通过"加载已解压"反解压后正常加载。

## 4. 商店文案（草稿，待你定稿）

| 字段 | 限制 | 草稿 |
|---|---|---|
| 名称 | ≤45 字符 | `GSC — Context Capture` |
| 简短描述 | ≤132 字符 | `Capture pages, selections and links into your GSC workspace. Local-first, no cloud middleman.` |
| 详细描述 | ≤16,000 字符 | 说明：捕获三种粒度 / 自动模式 / 离线队列 / 需自备 GSC 实例（这是关键限制，必须写在前三行） |

**必须诚实的一条**：扩展**不自带后端**，用户需要有自己的 GSC 实例（或在设置里填 API 地址）。
这不是缺点，但不写清楚会被差评——上架首屏就要说。

## 5. 图标与素材

| 项 | 现状 | 要做 |
|---|---|---|
| 扩展图标 16/32/48/128 | 已有 | 检查：16px 下文字/细节是否糊成一团（必须只用形状） |
| 商店图标 128×128 | 同上 | CWS 要求独立上传，不能有透明边过多 |
| 截图 1280×800 | 无 | 拍 3–5 张：面板全貌 / 划词浮窗 / 自动模式 / 离线队列 / 设置页 |
| 宣传图 440×280 | 无 | 一张，放 logo + 一句价值主张 |

截图必须**用真实数据**（不能是原型里那种 `martinfowler.com` 假页），CWS 会拒用占位内容的截图。

## 6. 版本策略

| 场景 | 版本 | 说明 |
|---|---|---|
| 首发 | `1.0.0` | 功能集：捕获 / 自动模式 / 离线队列 / Context 关联 |
| 修 bug | `1.0.x` | 只改代码，不动权限 |
| 加功能 | `1.x.0` | |
| **改权限** | `x.0.0` | CWS 会重新审核权限，老用户会看到权限变更提示 → 尽量避免 |

## 7. 与其他 Sprint 的关系

**封装可以在 S2（视觉重构）之前做**——`dist` 能加载就能打包，视觉不影响打包正确性。
顺序建议：先跑通 `package` 脚本（半天），再改视觉（S2），最后用最终视觉拍商店截图（否则要重拍两遍）。

## 8. 不做

- 不做 Firefox / Edge 版本（Manifest V3 在 Firefox 的实现有差异，等 Chrome 版稳定再说）
- 不做自动发布 CI（CWS 的 API 需要 OAuth，首发手动上传即可）
- 不打包 sourcemap（增加体积，且暴露源码结构）
