# GSC Browser Extension — Phase 2 执行计划

Status: `PROPOSED` · Date: 2026-12-05 · Scope: `INIT_PLAN.md` 的 P2 — Manual Capture · 决策门 O1a/O1b/O2 已于 2026-12-05 批准

前置：Phase 1 已构建通过；Chrome 加载 `dist/`；GSC API 在线且已配 `GSC_CORS_ORIGINS`。

---

## 1. 本阶段边界

**做**

- Page / Selection / Link 三种手动捕获。
- 捕获预览、确认、结果反馈（已捕获 / 跳过（内容未变） / 失败 / 限流）。
- Context 选择（可多选、记住上次、可清除）。
- Recent Captures（本地记录，点击跳 GSC）。
- 正文提取、权限申请、本地去重、幂等键。

**不做**

- Auto Mode、规则页、自动触发。
- 自动语义归类、自动建 Context、自动改成员以外的写操作。
- 浏览器内搜索、Detector 界面、知识图谱。
- 不显示 chunk / DB 字段；不把本地状态说成 GSC 侧状态。

---

## 2. 决策状态

| ID | 问题 | 状态 | 说明 |
|---|---|---|---|
| O1a | GSC `IngestDoc` 加 additive `external_id?`，扩展传 `browser:<sha256(url)>` | `DECIDED`（2026-12-05） | 按推荐路径执行；不批会导致跨页同正文误去重 |
| O1b | GSC batch 返回值加 additive `item_ids: string[]` | `DECIDED`（2026-12-05） | 按推荐路径执行；无 item id 则 Context 成员无法可靠关联 |
| O2 | Link 捕获走 `POST /api/items` | `DECIDED`（2026-12-05） | UI 标注「仅保存链接」 |
| O4 | 扩展 ID 已取得，GSC CORS 已配置 | `OPEN` | 真链验收前必须完成；未配置只验 mock 态 |

按批准路径：在 GSC 仓库做两处 additive 改动（v1 冻结面允许追加字段），扩展侧按 `item_ids[0]` 关联 Context 与深链。降级路径已作废。

---

## 3. 技术增量

| ID | 增量 | 理由 |
|---|---|---|
| B1 | 依赖 `@mozilla/readability` | 免费、无 key；不自己重写正文提取 |
| B2 | `vite.content.config.ts` 单独把 content script 打成 IIFE → `dist/content/extract.js` | 动态注入的 content script 用 classic script 最稳；sidepanel/background 仍走 ESM |
| B3 | manifest 加 `scripting` 权限 + `optional_host_permissions: ["<all_urls>"]` | 只在用户点捕获时按域名 `chrome.permissions.request` |
| B4 | 所有写请求带 `Idempotency-Key`（本地生成 UUID） | GSC `ingest/batch`、`items`、`contexts/:id/members` 均标了 `idem: true`（`server/router.ts:2227, 2191, 2303`） |
| B5 | 本地去重键 `sha256(url + '\n' + text)`，存 `chrome.storage.local` | 同一 URL 同版本正文不重复提交；GSC 侧仍以快照为准 |

---

## 4. 文件目标

```text
vite.config.ts                # 保持 Phase 1；build 脚本串联两次构建
vite.content.config.ts        # 新增：content script IIFE
package.json                  # 加 @mozilla/readability；build = 两次 vite build
public/manifest.json          # 加 scripting + optional_host_permissions
src/content/extract.ts        # Readability 正文提取、选区+上下文
src/lib/gsc.ts                # 扩展：ingestPage / createLinkItem / addContextMember / listContexts
src/lib/capture.ts            # 组包：batch body、幂等键、去重键
src/lib/permissions.ts        # originPatternOf(url)、请求权限
src/lib/captureStore.ts       # 最近捕获 + 去重缓存
src/ui/CapturePanel.tsx       # Page/Selection/Link 分段控件 + 主按钮
src/ui/CapturePreview.tsx     # 预览（来源 URL / 目标 Context / 字数）
src/ui/ContextPicker.tsx      # 多选、上次使用、清除默认
src/ui/RecentCaptures.tsx     # 紧凑列表 + 深链
tests/capture.test.ts tests/permissions.test.ts tests/gsc.capture.test.ts
```

---

## 5. 关键契约

### 5.1 API 调用

| 动作 | 请求 | 成功条件 |
|---|---|---|
| Page / Selection | `POST /api/v1/ingest/batch`，body `{group:{client:'manual',project:'browser-extension',session_id},docs:[{title,content_text,url,captured_at}]}` | `imported=1` → 已捕获；`skipped=1` → 跳过（内容未变） |
| Link | `POST /api/v1/items`，body `{type:'raw.document',title,domain:'knowledge',origin:'user',source_label:'browser:link',fields:{content_text:url,locator:url}}` | 201 `{ok:true,item}` |
| Context 关联 | `POST /api/v1/contexts/:id/members {item_id}`（每个选中的 Context 一次） | 200 `{ok:true}` |
| Context 列表 | `GET /api/v1/contexts` | 取 `id` / `title` / `subject` |

`session_id` 用浏览器安装时生成并持久化的 UUID；`external_id`（O1a 批准后）= `browser:<sha256(url)>`。

### 5.2 提取结果

```ts
type Extracted = {
  title: string;
  text: string;
  url: string;
  selected: boolean;
};
```

- Page：`new Readability(document.cloneNode(true)).parse()` → `textContent`；失败时返回标题 + URL，UI 显示「仅元数据」，禁止显示「已完整捕获」。
- Selection：`window.getSelection()?.toString()`；正文原样置顶，尾部附 `上下文：` + 前后各 120 字（用 `—` 分隔），不改写原文。
- Link：不注入 content script，直接用当前 tab 的 `url` / `title`。

### 5.3 本地状态

```ts
type CaptureRecord = {
  key: string;           // sha256(url + '\n' + text)
  title: string;
  url: string;
  domain: string;
  capturedAt: string;
  result: 'captured' | 'skipped' | 'failed' | 'rate_limited';
  itemId?: string;
};
```

最多保留 20 条；只展示「本次结果」，不称 GSC 侧状态。

### 5.4 UI 规则（沿用视觉指南）

- Capture 分段控件：三等分，1px 边框，选中态用前景色边框 + 2px 圆角，不用彩色填充。
- 主按钮：黑底白字，文案「捕获到 GSC」。
- 预览：普通上下发丝线区块，显示来源 URL（mono）、目标 Context、正文字数；不显示 chunk / field / id。
- Context 选择器：轻量下拉，多选 checkbox，上次使用项标「上次使用」，支持清除。
- Recent：紧凑行，标题 + 域名 + 相对时间 + 小状态点；无缩略图、无大卡片。
- 反馈：面板内一行状态文案；不弹 toast，不逐页通知。

---

## 6. 任务卡

### F2.0 — 决策门与 GSC additive 改动

- **Purpose**：消除去重与关联的两个真缺陷。
- **Scope**：批准 O1a/O1b/O2/O4；在 GSC 改 `src/lib/ingest.ts`、`server/intel/batch.ts`；扩展侧不改。
- **Interacts with**：GSC v1 冻结面；`IngestBatchResult`。
- **Does not own**：不改 GSC 业务语义，只追加字段。
- **User flow**：无 UI，构建/测试通过即可。
- **Minimum**：`external_id` 有值时 batch 优先使用；`item_ids` 返回新条目 id；GSC 原测试全绿。
- **Test**：GSC `npm test` 全绿；一次 batch 返回 `item_ids.length === imported`。

### F2.1 — 提取与注入

- **Purpose**：能拿到网页正文与选区。
- **Scope**：content script、Readability、权限申请、IIFE 构建。
- **Interacts with**：`chrome.scripting.executeScript`、页面 DOM、`chrome.permissions.request`。
- **Does not own**：不抓密码、Cookie、表单值、token；不抓 `chrome://` / `about:` / `file:`。
- **User flow**：点 Page → 若首次访问该域名，浏览器弹权限框 → 允许 → 提取正文。
- **Minimum**：一篇普通文档页能提出正文；拒绝权限时显示明确失败。
- **Test**：`tests/permissions.test.ts` 覆盖 URL→origin pattern；手测允许/拒绝两条路径。

### F2.2 — 捕获控件与预览

- **Purpose**：用户看清将提交什么再确认。
- **Scope**：CapturePanel、CapturePreview、未提交状态跨页面切换保留。
- **Interacts with**：App 状态、当前页信息、Context 选择结果。
- **Does not own**：不发请求、不做归类。
- **User flow**：选 Page → 看预览 → 可切 Selection/Link → 点主按钮。
- **Minimum**：三种模式可切换；预览显示 URL + 字数；取消不清空已选 Context。
- **Test**：手测切页后未提交内容仍在；预览中 grep 不到 `chunk` / `database` / `item_id`。

### F2.3 — Page / Selection 入库

- **Purpose**：把正文真正送进 GSC 管线。
- **Scope**：`ingestPage`、batch body 组包、幂等键、结果映射、本地去重。
- **Interacts with**：`POST /api/v1/ingest/batch`、content script、`captureStore`。
- **Does not own**：不解析提案、不自动改 Cluster。
- **User flow**：确认 → 显示「捕获中…」→ 成功/跳过/失败。
- **Minimum**：真 GSC 下新增 `raw.document`，`fields.locator` = 原 URL；同页重放 `skipped=1`。
- **Test**：`tests/capture.test.ts` + `tests/gsc.capture.test.ts`；真链一次 Page 捕获对账。

### F2.4 — Link 与 Context 关联

- **Purpose**：链接可单独保存；用户可选已有 Context。
- **Scope**：`createLinkItem`、`listContexts`、`ContextPicker`、成员写入、上次使用记忆。
- **Interacts with**：`POST /api/v1/items`、`GET /api/v1/contexts`、`POST /api/v1/contexts/:id/members`。
- **Does not own**：不建 Context、不编辑成员以外字段、不语义归类。
- **User flow**：选 Link → 确认 → GSC 出现带 locator 的 raw.document；选两个 Context → 两条成员边。
- **Minimum**：Link 真落库；Context 多选真落库；清除默认后不再自动选中。
- **Test**：真链 GSC 对 `item_id` 反查 `context_members`；刷新面板后上次 Context 仍在。

### F2.5 — Recent 与反馈收口

- **Purpose**：用户不用离开面板就知道发生了什么。
- **Scope**：RecentCaptures、相对时间、状态点、深链、429 文案、视觉收口。
- **Interacts with**：`captureStore`、`webBase` 深链。
- **Does not own**：不做完整信息管理系统。
- **User flow**：捕获完看列表首行；点击跳 GSC `/raw/:id`；限流时显示「请求过多，稍后再试」。
- **Minimum**：20 条上限；点击深链正确；无 toast。
- **Test**：手测深链 URL；`npm run check/test/build` 全绿；360px 宽无横向滚动。

---

## 7. 执行顺序

| 步 | 任务 | 门 |
|---|---|---|
| 1 | F2.0 决策门 | O1a/O1b/O2/O4 明确；GSC 测试绿 |
| 2 | F2.1 提取与注入 | 能提出一篇正文 |
| 3 | F2.2 控件与预览 | 三模式可切，预览无内部字段 |
| 4 | F2.3 Page/Selection 入库 | 真 GSC 对账通过 |
| 5 | F2.4 Link + Context | 成员边真落库 |
| 6 | F2.5 Recent 收口 | 全量命令绿 + 截图 |

不跳步；每步单独英文 commit。

---

## 8. 验收清单

| 检查 | 动作 | 通过标准 |
|---|---|---|
| 类型 | `npm run check` | 0 error |
| 单测 | `npm test` | 全绿 |
| 构建 | `npm run build` | `dist/content/extract.js` 存在 |
| 加载 | Chrome 加载 `dist/` | 无 manifest error |
| 权限 | 首次点 Page | 弹出域名权限请求；拒绝后显示失败 |
| Page | 捕获一篇普通文章 | GSC 新增 `raw.document`，`locator` = 原 URL |
| 重复 | 同页再捕获一次 | 显示「跳过（内容未变）」，GSC 不新增 |
| Selection | 选中一段文字捕获 | 正文原样保留，尾部附上下文 |
| Link | 保存一个 URL | 新条目 `source_label=browser:link` |
| Context | 选两个 Context 捕获 | 两条 `context_members` 边 |
| 深链 | 点 Recent 首行 | 打开 `<webBase>/raw/<itemId>` |
| 限流 | 连续快速捕获 12 次 | 第 11 次起显示限流文案，不假报成功 |
| 视觉 | 360px 截图 | 无卡片、无渐变、无横向滚动 |

---

## 9. Handoff

- **Completed**：Phase 2（F2.0–F2.5）已实现；Manual Capture 可用。
- **Modified Files**：GSC `src/lib/ingest.ts`、`server/intel/batch.ts`、`src/lib/contracts.test.ts`、`server/ingest.test.ts`、`API_CONTRACT.md`、`DECISION_LOG.md`（D-134）；扩展仓 `package.json`、`package-lock.json`、`vite.content.config.ts`、`public/manifest.json`、`src/content/extract.ts`、`src/lib/{capture,captureStore,inject,permissions,gsc,page,types}.ts`、`src/sidepanel/{App.tsx,styles.css}`、`src/ui/{CapturePanel,CapturePreview,ContextPicker,RecentCaptures}.tsx`、`tests/{capture,captureStore,gsc.capture,permissions}.test.ts`。
- **Design Decisions**：O1a/O1b/O2 已批准；Readability 提取；content script IIFE 构建；按域名申请权限；写请求带幂等键；本地 SHA-256 去重。O4 仍 OPEN。
- **Assumptions**：GSC API/Web 默认地址不变；PAT 为 `rw`；GSC additive 字段已落地。
- **Known Issues**：O4 未配 CORS 时无法真链；无服务端 capture status；Chrome 真机交互未验。
- **Next Steps**：完成 O4 → Chrome 加载 `dist/` 走真链验收 → 确认后提交英文 commit；再进 Phase 3。
- **Verification**：扩展 `npm run check` 0 error；`npm test` 28/28；`npm run build` 绿且 `dist/content/extract.js` 存在；GSC 全量 399 passed / 1 skipped。

## 10. F2.0 执行记录（2026-12-05）

| 项 | 结果 |
|---|---|
| `external_id` | `IngestDoc` 追加字段 + 校验（非空、≤200）；batch 优先使用 |
| `item_ids` | `IngestBatchResult` 追加；`newItems.map(id)`，跳过时为空 |
| 回归测试 | 契约 2 例；API 批次 1 例（两页同正文不误去重、重放跳过、`item_ids` 对齐） |
| 决策记录 | GSC `DECISION_LOG.md` D-134 |
| 未触碰 | GSC 用户原有改动 `src/lib/strings.ts` / `src/views/pages.tsx` / 未跟踪截图 |

### F2.1–F2.5 执行记录（2026-12-05）

| 项 | 结果 |
|---|---|
| 提取 | `@mozilla/readability`；content script 独立 IIFE 构建到 `dist/content/extract.js` |
| 权限 | manifest 加 `scripting` + optional `<all_urls>`；捕获前按域名 `permissions.request` |
| 安全 | 敏感路径、密码框检测、提取失败与空选区均不发送正文 |
| 入库 | `ingestPage` 走 `/api/v1/ingest/batch`；`external_id=browser:<sha256(url)>`；写请求带幂等键 |
| Link | `createLinkItem` 走 `/api/v1/items`，`source_label=browser:link` |
| Context | `listContexts` + `addContextMember`；上次使用记忆与清除 |
| Recent | 本地最多 20 条，点击跳 `<webBase>/raw/<itemId>` |
| 未做 | Chrome 真机交互、四态截图、O4 CORS 配置 |
