# GSC Browser Extension — 初始化计划

Status: `PROPOSED` · Date: 2026-12-05 · Target: `D:\github projects\GSC Browser Extension`

Brief 中明确写死的约束记为 `DECIDED`；本计划中的技术选型全部 `PROPOSED`，需批准后才开工。

---

## 0. 已核实事实（不是假设）

| 项 | 事实 | 证据 |
|---|---|---|
| 目标仓库 | `main`，1 个 commit `38d2a6d`，仅 `README.md` / `LICENSE` / `.gitattributes`，无 remote、无 package manifest、无代码 | `git status/log/remote` 实测 |
| GSC API | `/api/v1/*` 冻结，Bearer PAT；`read` 只能 GET，`rw` 才能写；错误统一 `{ok:false,kind,message,retryable}` | `GSC/API_CONTRACT.md:3-35`、`server/router.ts:2617-2630` |
| 建 PAT | `POST /api/tokens` `{name,scope:'rw'}` → 201，明文只回显一次 | `server/router.ts:2105-2112` |
| 采集入口 | `POST /api/ingest/batch`，docs 支持 `title/content_text/url/captured_at`；`POST /api/ingest/url` **只预览、不入库** | `GSC/src/lib/ingest.ts:1-21`、`API_CONTRACT.md:58`、`server/router.ts:1412-1420` |
| 入库结果 | batch 建 `source = agent:manual:<project>`，生成 `raw.document`，`fields.locator = url`，并产出提案 | `server/intel/batch.ts:32-69`、`server/intel/pipeline.ts:43-55` |
| 去重键 | `(external_id, content_hash)`；`external_id = agent:<client>:<project>:<session_id>:<doc index>` | `server/repo/snapshots.ts:20-25`、`server/intel/batch.ts:48` |
| batch 返回 | 只有 `{source_id, imported, skipped, block_proposals}`，**不返回 item id** | `server/intel/batch.ts:13-18` |
| Context 关联 | `GET /api/contexts`、`POST /api/contexts/:id/members {item_id}` | `API_CONTRACT.md:46-48` |
| CORS | 默认只允许同源；扩展请求必须把完整 `chrome-extension://<ID>` 加进 `GSC_CORS_ORIGINS`，否则 403 | `server/router.ts:2562-2581`、`server/config.ts:102` |
| 限流 | `/api/ingest/*` 每分钟 10 次；写操作 60/min | `server/ratelimit.ts:9-13` |
| GSC 深链 | `/contexts/:id`、`/raw/:id`、`/objects/:id` | `GSC/src/app/routes.ts:7-15` |
| GSC 无 inbox | 全局搜不到 `inbox` / `unassigned`；不分配 Context 就保持不分配 | 全仓 grep 无匹配 |

---

## 1. 边界

| 谁 | 负责 | 不负责 |
|---|---|---|
| 扩展 | 当前页识别、正文/选区提取、规则判断、去重缓存、预览、状态展示、PAT 与偏好存储 | 切块、命名、归类、判定、持久化 |
| GSC | 入库、快照版本、提案、Context 成员、来源与历史 | 浏览器事件、DOM 提取、侧栏 UI |
| Chrome | Side Panel、Service Worker、Content Script、`chrome.storage.local`、host permission | — |

不进 MVP：GSC 全面板、完整 Context 管理、知识图谱、Detector 界面、全文搜索、Agent 聊天、浏览历史 ingestion、自动语义分类、自动重组 Context、本地 Agent Runtime。

---

## 2. 决策状态

**DECIDED（来自 brief）**：Manifest V3 · Side Panel 为主界面 · 手动为默认模式 · Auto 默认关闭且需显式开启 · 仅显式网站规则触发自动采集 · 自动只采整页 · 选区只能手动 · 提取失败不得显示「已完整捕获」 · GSC 是唯一事实源。

**PROPOSED（待批准）**

| ID | 选型 | 理由 |
|---|---|---|
| A1 | Vite + React 19 + TypeScript；CRXJS 插件做 MV3 构建 | 与 GSC 前端栈一致；Side Panel 有列表/表单/状态，React 足够 |
| A2 | `@mozilla/readability` 在 content script 内提正文，`DOMParser` 解析 | 免费、无 key；不自己重写正文抽取 |
| A3 | 复用 `POST /api/ingest/batch` 作为唯一采集管线（手动/自动同一条） | 直接复用 GSC 的快照、来源、提案，不在扩展里另造管线 |
| A4 | PAT 存 `chrome.storage.local`（不同步），只发给用户填的 GSC base URL | 最小权限；不落盘到网页可访问位置 |
| A5 | host permission 用 optional + `chrome.permissions.request` 按域名申请 | 避免默认 `<all_urls>` |
| A6 | 自动采集事件源：`chrome.tabs.onUpdated` + `chrome.webNavigation.onCommitted`，2 秒 debounce，队列上限 1 | 事件驱动，不轮询；受 GSC 10/min 限制 |

**OPEN（需拍板）**

| ID | 问题 | 默认建议 |
|---|---|---|
| O1 | 是否在 GSC 仓库做增量契约改动（`external_id` / `item_ids`）？ | 做；两处都是 additive，v1 冻结面允许追加字段 |
| O2 | 链接捕获走哪条路？ | 先走 `POST /api/items`（`raw.document` + `fields.locator=url` + `source_label=browser:link`），不新开后端端点 |
| O3 | Auto 默认允许列表从哪来？ | 空列表；用户手动添加域名后才生效，绝不内置大站名单 |
| O4 | 扩展 ID 何时定？ | 先以 unpacked 加载取 ID，再写入 GSC `GSC_CORS_ORIGINS`；未配置时连接状态显示「CORS 未配置」 |
| O5 | 命名：Context 在 UI 里沿用 GSC 原词还是叫「主题」？ | 沿用 Context，避免概念漂移 |

2026-12-05 更新：O1（GSC additive `external_id` / `item_ids`）与 O2（Link 走 `POST /api/items`）已批准，见 `PHASE_2_EXEC_PLAN.md`。O3/O4/O5 仍 OPEN。

**DEFERRED**：OAuth / CHORD JWT、服务端 capture status 端点、浏览器内搜索、批量处置 UI、发布到 Chrome Web Store。

---

## 3. 缺失契约（不能拿 mock 冒充真集成）

| 缺口 | 后果 | 建议 | 改动位置 |
|---|---|---|---|
| `IngestDoc` 无 `external_id` | batch 用 `<session>:<index>` 当外部 id，同文本的不同页面会被误判重复 | additive `external_id?: string`，batch 有值则优先用它（取 `browser:<sha256(url)>`） | `GSC/src/lib/ingest.ts:10`、`server/intel/batch.ts:48` |
| batch 不回 item id | 选了 Context 后无法知道给哪条加成员 | additive `item_ids: string[]` 进 `IngestBatchResult` | `GSC/server/intel/batch.ts:13` |
| `IngestGroup.client` 无 `browser` | 只能用 `manual` + `project:'browser-extension'` | 先用 manual，不改枚举 | 无 |
| 无「捕获状态」端点 | 只能展示本地记录 + `imported/skipped` | UI 标为「本次结果」；不称 GSC 侧状态 | 无 |
| 链接捕获无专用端点 | 走 `POST /api/items`，不进快照/提案管线 | UI 明确写「仅保存链接」 | 无 |
| CORS 未含扩展 origin | 真请求 403 | 加载扩展取 ID → 写 GSC 环境变量 → 重启 API | GSC 配置，非代码 |

上述契约改动未批准前，扩展侧只做 `DEV_MOCK=1` 的本地假响应，且 UI 顶部常驻「开发模拟 · 未接入 GSC」标记。

---

## 4. 目标仓库结构

```text
public/manifest.json           # MV3：side_panel、service_worker、optional_host_permissions（构建后到 dist/）
vite.config.ts                 # 三个入口：sidepanel / background / content
package.json  tsconfig.json
public/icons/                  # 16/32/48/128
src/
  sidepanel/  index.html main.tsx App.tsx styles.css
  ui/         Header.tsx CurrentPage.tsx CapturePanel.tsx ContextPicker.tsx
              RecentCaptures.tsx Settings.tsx
  background/ index.ts navigation.ts auto.ts queue.ts
  content/    extract.ts selection.ts
  lib/        gsc.ts storage.ts rules.ts hash.ts types.ts status.ts
tests/        hash.test.ts rules.test.ts extract.test.ts gsc.test.ts auto.test.ts
README.md             # 安装、权限、架构、限制
VISUAL_DESIGN_GUIDE.md # 视觉规范（Vercel-inspired Minimalism）
INIT_PLAN.md          # 本文件
PHASE_1_EXEC_PLAN.md  # Phase 1 执行计划
PHASE_2_EXEC_PLAN.md  # Phase 2 执行计划
PHASE_3_EXEC_PLAN.md  # Phase 3 执行计划（Auto Mode）
PHASE_4_EXEC_PLAN.md  # Phase 4 执行计划（Context Access）
```

---

## 5. 阶段任务卡

### P0 — 决策与脚手架（无后端改动）

- **Purpose**：把 O1–O5 拍板，仓库能构建、能加载。
- **Scope**：`manifest.json`、Vite/TS 配置、空 Side Panel、设置页表单（PAT/base URL）、README 骨架。
- **Interacts with**：目标仓库根目录；GSC `DECISION_LOG.md`（批准后记 D-134…）。
- **Does not own**：不改 GSC 代码、不写任何采集逻辑。
- **User flow**：`chrome://extensions` 加载 unpacked → 点图标 → Side Panel 打开 → 填 base URL + PAT → 显示「未验证」。
- **Minimum**：面板可见、设置可存、刷新不丢。
- **Test**：`npm install && npm run check && npm test && npm run build` 通过；浏览器加载后无 manifest 错误。

### P1 — Foundation（brief Phase 1）

- **Purpose**：让面板知道「当前是什么页、连没连上 GSC」。
- **Scope**：Header（logo / 连接状态 / 设置）、Current Page（标题 / 域名 / 捕获状态）、连接探测 `GET /api/items?limit=1`、CORS 错误文案。
- **Interacts with**：`chrome.tabs.query({active:true,currentWindow:true})`；`GET /api/v1/items`。
- **Does not own**：不抓正文，不显示多余元数据。
- **User flow**：打开面板 → 自动填当前页标题和域名 → 连接成功显示「已连接」，失败显示具体原因（401 / CORS / 未启动）。
- **Minimum**：三种状态可区分，点击设置可回到配置。
- **Test**：真 GSC 在线→「已连接」；关掉 GSC→「连接失败」；未配 CORS→「CORS 未配置」。

### P2 — Manual Capture（brief Phase 2）

- **Purpose**：用户主动把页面 / 选区 / 链接送进 GSC，过程可见、可控。
- **Scope**：Capture 三按钮、预览（来源 URL + 目标 Context）、Context 选择器（可多选、记住上次、可清除）、`捕获到 GSC`、Recent Captures（标题 / 域名 / 时间 / 本次结果）、点击跳 GSC 深链。
- **Interacts with**：content script 提正文；`POST /api/ingest/batch`；`POST /api/contexts/:id/members`；`GET /api/contexts`；`chrome.storage.local`。
- **Does not own**：不切块、不命名、不自动归 Context、不显示内部字段。
- **User flow**：打开面板 → 选 Page/Selection/Link → 可选 Context → 看预览 → 确认 → 显示「已捕获 / 跳过（内容未变） / 失败」。切页不清掉未提交的手动捕获。
- **Minimum**：Page 真入库 + Context 成员真落库；Selection / Link 至少可用。
- **Test**：真 API 下一次 Page 捕获 → GSC 出现 `raw.document`，`fields.locator` = 原 URL；同页重放 `skipped=1`；选中 Context 后成员出现；预览中不出现 chunk/DB 字段。

### P3 — Auto Mode（brief Phase 3）

- **Purpose**：允许用户在明确配置的网站上少点几次，同时不被偷偷全量采集。
- **Scope**：显式开关（默认关）、允许域名列表、排除域名、暂停/恢复、状态「手动模式 / 自动模式 · 已开启 / 已暂停」、整页 only、本地 `(url,sha256)` 去重、2 秒 debounce、10/min 上限、失败退避、轻量状态行。
- **Interacts with**：`chrome.tabs.onUpdated`、`chrome.webNavigation.onCommitted`、`chrome.permissions.request`、`chrome.storage.local`、P2 的同一条 batch 管线。
- **Does not own**：不采选区、不采 `chrome://` / `chrome-extension://` / `about:` / `file:`、不采密码/表单/Cookie/token、不明语义归 Context、不每条弹通知。
- **User flow**：设置里开 Auto → 添加 `docs.example.com` → 浏览该站文章 → 面板状态出现「已捕获」；刷新同页→「跳过（内容未变）」；点暂停→不再捕获。
- **Minimum**：允许/排除生效、去重生效、暂停立即生效、失败不冒充成功。
- **Test**：3 个允许页 + 1 个排除页 → 3 捕获 1 跳过；同页重载不新增；连续 12 次导航第 11 次起排队或显示限流；含密码框的页面不发送正文。

### P4 — Context Access（brief Phase 4）

- **Purpose**：从浏览器就能看到少量已有 Context，并跳回 GSC。
- **Scope**：最近几个 Context 列表、选中后打开 GSC `/contexts/:id`、若 API 可用则显示少量相关资源（点开跳 `/raw/:id`）。
- **Interacts with**：`GET /api/contexts`、`GET /api/contexts/:id`、`GET /api/items/:id`。
- **Does not own**：不建 Context、不编辑成员、不内建搜索、不画知识图谱。
- **User flow**：Context 区看列表 → 点一个 → 新标签打开 GSC 对应 Context 页。
- **Minimum**：列表来自真 API，深链可点。
- **Test**：GSC 有 3 个 Context → 面板显示 3 条；点击后 URL = `<webBase>/contexts/<id>`。

### P5 — 收尾

- **Purpose**：交付可复现的安装与验证路径。
- **Scope**：`README.md`（setup / 权限 / CORS 配置 / 架构 / 限制）、单测、真链记录、已知问题清单。
- **Test**：从干净 clone 按 README 走一遍，构建 + 加载 + 一次真捕获全通。

---

## 6. 验收命令与现象

| 命令 / 动作 | 期望 |
|---|---|
| `npm install && npm run check && npm test && npm run build` | 全绿；无 TS 错误 |
| `chrome://extensions` → 加载已解压的扩展 | 无 manifest 报错，图标可打开 Side Panel |
| 设置填 PAT + base URL | 连接状态从「未验证」变「已连接」 |
| 手动 Page 捕获一篇文档 | GSC 出现条目，`locator` 是原 URL；面板显示成功 |
| 同页再次捕获 | 显示「跳过（内容未变）」，GSC 不新增 |
| Auto 加白名单后浏览 | 状态行出现「已捕获」；排除域名无记录 |
| 触发 401 / CORS 错误 | 面板显示具体原因，不退化为「已捕获」 |
| `DEV_MOCK=1` | 顶部常驻「开发模拟 · 未接入 GSC」 |

---

## 7. Handoff

- **Completed**：仓库与 GSC 契约核查；本计划出稿。
- **Modified Files**：仅新建 `D:\github projects\GSC Browser Extension\INIT_PLAN.md`。
- **Design Decisions**：见 §2；全部实现选型为 `PROPOSED`，未动代码。
- **Assumptions**：GSC API 地址默认 `http://127.0.0.1:8788`；Web UI 默认 `http://localhost:5174`。
- **Known Issues**：§3 六处契约缺口；未批准前不得做真集成。
- **Next Steps**：批准 O1–O5 → 在 GSC 记决策 → 执行 P0。
- **Verification**：`git status` 只显示新增计划文件；GSC 仓库零改动。
