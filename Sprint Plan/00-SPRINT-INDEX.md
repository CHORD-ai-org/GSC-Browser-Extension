# Sprint Plan — Index

Status: `OPEN` — 2026-12-11。
本文件夹是**扩展项目的执行计划**，取代 `INIT_PLAN.md` 之后的分阶段推进方式（后者已滞后于代码）。

> **先读 `05-MASTER-PLAN.md`**——那里把所有待办按顺序串成一条线。
> 本文件是现状盘点，其余是各 Sprint 的细节。

## 1. 现状（2026-12-11 实查，代码为准）

| 项 | 事实 |
|---|---|
| 仓库 | `D:\github projects\GSC Browser Extension`，独立 git，工作区干净 |
| 最近提交 | `0b1a401 Implement rule-based Auto Mode capture` |
| 源码 | 13 个 tsx，`src/{auto,background,content,lib,sidepanel,ui}` |
| 构建 | `dist/` 已有产物 |
| 文档状态 | `PHASE_3 = IMPLEMENTED`，其余 `PROPOSED`；但 README 列出的功能**超过**这些计划的状态 |

**已实现（README 与代码一致）**：

- Side panel（工具栏图标开启，无 popup）
- 设置：API base / Web base / PAT，仅存 `chrome.storage.local`
- 连接探针 `GET /api/v1/items?limit=1`，四类状态（检查中／已连接／GSC 未启动／Token 无效／CORS 未配置）
- 手动捕获 Page / Selection / Link，预览 + 多 Context 关联 + 最近捕获
- content script 里的 readability 提取，按域名申请权限
- SHA-256 本地去重、`external_id` 按 URL、每次写入带 `Idempotency-Key`
- Context Access：最多 5 个最近上下文、5 个相关资源、深链回 GSC
- Auto Mode：按 host 白/黑名单、可选 per-host 默认 Context、活动标签整页捕获
- 安全阀：2s 防抖、1 槽队列、10/min 令牌桶、429 `Retry-After`、密码框与敏感路径跳过
- 视觉：深色底 + 每段一个带色调的圆角 block + 胶囊分段 + 蓝色 CTA + 粉色 Auto（照 `/extension` 原型；令牌见 `VISUAL_DESIGN_GUIDE.md` 修订节）
- 三语：`zh-CN` / `zh-TW` / `en-US`，商店名与面板全部文案都本地化（`public/_locales` + `src/i18n`）

## 2. 原型位置（已确认，2026-12-11）

`D://github downloads\GSC_UI-main\GSC_UI-main` — React+Vite 工程，扩展部分 4445 行：

| 文件 | 行数 | 作用 |
|---|---|---|
| `src/components/extension/ChromeSidePanel.tsx` | 1619 | **主视觉基准**：侧边面板全貌 |
| `src/components/extension/ExtensionSettingsView.tsx` | 1442 | 扩展设置页 |
| `src/components/extension/FloatingSelectionPopover.tsx` | 119 | 选中文字后的浮动气泡 |
| `src/components/extension/SiteFavicons.tsx` | 127 | 按 host 显示站点图标 |
| `src/pages/ExtensionPrototypePage.tsx` | 868 | **模拟浏览器**：标签栏 + 地址栏 + 可切换网页 + 面板开合（⌘.） |
| `src/data/extensionPages.ts` | 176 | 4 个场景数据 |

**4 个场景**覆盖了扩展的全部状态：未捕获页 / 自动规则命中 / 重复内容 / 被排除域名。

## 3. 已知功能缺口（无论原型在哪都要补）

对照 GSC 主前端 `frontend/src/components/extension/*` 与 `ExtensionGatewayState`：

| # | 缺口 | 说明 |
|---|---|---|
| 1 | 浮动选区气泡 | 原型 `FloatingSelectionPopover.tsx` 有；扩展只有 panel 内捕获 → **S2** |
| 2 | 站点图标 | ✅ 2026-12-13 已实现（真实 favIconUrl + 首字母块回落）→ `SiteFavicon.tsx` |
| 3 | **离线队列** | 原型有 6 态含「待同步队列」；扩展写入失败即丢 → **S1** |
| 4 | autoRules 粒度 | 原型是「规则对象」，扩展是 host 白/黑名单 → **S4** |
| 5 | excludedDomains | 原型单独一档，扩展混在白名单里 → **S4** |
| 6 | 快捷键参考 | 原型有；扩展无 → **S3** |
| 7 | 账户绑定引导 | 原型「尚未绑定 · 点击前往绑定」；扩展只有 PAT 输入框 → **S3** |

## 3.5 视觉基线：已定 A（原型为准，2026-12-11）

原型是**深色 + 圆角卡片 + 蓝/粉强调色**（`#0285FF` / `#f28db6`），
现有 `VISUAL_DESIGN_GUIDE.md` 是**单色 + 1px 细边框 + 无卡片**。
**方案 A 已确认**：原型色值/圆角/主按钮为基线，`VISUAL_DESIGN_GUIDE.md` 已加修订节。
执行清单见 `02-S2-VISUAL-REBUILD.md`。

## 4. Sprint 路线

| Sprint | 主题 | 文档 | 前置 |
|---|---|---|---|
| **S1** | 捕获状态 6 态 + 离线队列 + 去重反馈 | `01-S1-...md` ✅ 逻辑已实现 | 无 |
| **S2** | **视觉重构（方案 A：深色卡片 + 蓝色主按钮）** | `02-S2-VISUAL-REBUILD.md` ✅ 2026-12-12 已实现 | S1 令牌（已定色值） |
| S3 | 浮动选区气泡（站点图标 ✅ 已随 S2 第二版完成） | 待写 | S2 令牌 |
| S4 | 快捷键参考 + 账户绑定引导态 | 待写 | S1 |
| S5 | autoRules 对象化 + excludedDomains 拆分 | 待写 | 设置页改造 |
| S6 | 设置页视觉对齐 | `styles.css` 令牌已覆盖，待细调 | S2 |
| **P1** | **封装（可上传 zip）** | `03-PACKAGE-PLAN.md` ✅ 2026-12-12 `npm run package` | **可与 S2 并行** |
| **P2** | **发布（Chrome Web Store）** | `04-RELEASE-PLAN.md` | P1 ✅ + S2 ✅（截图可拍） |

## 5. 每个 Sprint 的验收（沿用主仓口径）

1. `npm run check`（tsc）0 错
2. `npm test`（vitest）全绿
3. `npm run build` 通过，`dist/` 可加载
4. **截图对比**：改前 / 改后各一张（视觉类改动必须给）
5. 真机验证：在真实网页上跑一次目标流程，记录 URL 与结果

## 6. 我不擅自做的事

- 不改已实现的捕获/去重/安全阀逻辑（除非 Sprint 明确要求）
- 不引入 UI 框架（当前零依赖，保持轻）
- 不在原型不明确时"猜一个视觉方向"——那等于把已有的 `VISUAL_DESIGN_GUIDE.md` 推翻重做
