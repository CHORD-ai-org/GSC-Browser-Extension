# Sprint Plan — Index

Status: `OPEN` — 2026-12-11。
本文件夹是**扩展项目的执行计划**，取代 `INIT_PLAN.md` 之后的分阶段推进方式（后者已滞后于代码）。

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
- 视觉：单色、1px 边框、单列、无卡片（`VISUAL_DESIGN_GUIDE.md`）

## 2. 待确认（不确认就无法写 Sprint）

**「那个浏览器扩展的 UI/UX 原型」在哪？**

我在以下位置都找过，**没有扩展原型**：

| 查过的位置 | 结果 |
|---|---|
| `GSC/ui-prototype/shots/` | 320 张，全是**主应用**（overview/raw/objects/canvas/clusters…） |
| `GSC/ui-prototype/refs/` | 5 张，是主应用侧栏动画/外壳/composer/画布/logo |
| `GSC/docs/*.md` | 没有任何文件提到 extension |
| `GSC/*.miora` | 两个设计文件，引用的是主应用截图（`01-overview.png`） |
| 扩展项目自身 | 只有已实现代码 + `VISUAL_DESIGN_GUIDE.md`，无原型 |

**需要你指出：**

- 文件路径（png / html / figma 导出 / 截图文件夹），或
- 「就是主应用那套视觉，套到扩展上」——若是这个意思，Sprint 内容完全不同（不是"应用原型"，而是"统一视觉语言"）

## 3. 已知功能缺口（无论原型在哪都要补）

对照 GSC 主前端 `frontend/src/components/extension/*` 与 `ExtensionGatewayState`：

| # | 缺口 | 说明 |
|---|---|---|
| 1 | 浮动选区气泡 | 主前端有（选中文本后原地出现），扩展只有 side panel 内的选区捕获 |
| 2 | 站点图标 | 主前端按 host 显示 favicon；扩展当前是通用图标 |
| 3 | 离线队列 | 主前端有 offline 队列 + first-flight 回执；扩展写入失败即丢 |
| 4 | autoRules 粒度 | 主前端是「规则对象」，扩展是「host 白/黑名单」 |
| 5 | excludedDomains | 主前端单独一档，扩展混在白名单里 |

## 4. Sprint 路线（原型确认后细化）

| Sprint | 主题 | 前置 |
|---|---|---|
| S1 | 视觉对齐（把原型落到 side panel / 气泡 / 状态件） | **原型确认** |
| S2 | 浮动选区气泡 + 站点图标 | S1 的令牌 |
| S3 | 离线队列 + 写入失败重试（对齐 first-flight） | 无 |
| S4 | autoRules 对象化 + excludedDomains 拆分 | 设置页改造 |
| S5 | 与线上 GSC 联调（`app.gsc.chordai.it.com`） | 线上已通（已就绪） |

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
