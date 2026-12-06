# GSC Browser Extension — Phase 4 执行计划（Context Access）

Status: `PROPOSED` · Date: 2026-12-05 · Scope: `INIT_PLAN.md` 的 P4 — GSC → Web

前置：Phase 2 已完成。O4（扩展 ID + GSC `GSC_CORS_ORIGINS`）仍是 `OPEN`，真链验收前必须完成。

---

## 1. 本阶段边界

**做**

- 在侧栏展示少量 Context：最近查看过 + 可用的，最多 5 条。
- 选中一个 Context → 在面板内展开最多 5 条相关资源。
- 点 Context 行的「在 GSC 打开」→ 在 GSC 打开 `/contexts/:id`；点行主体只展开相关资源。
- 点击相关资源 → 在 GSC 打开 `/raw/:id` 或 `/objects/:id`。
- 记录最近查看的 Context，独立于 Phase 2 的「捕获默认 Context」。

**不做**

- 不建/改 Context，不增删成员。
- 不做聊天、全文搜索、知识图谱、Detector 界面。
- 不把 Context Access 的选择写回捕获默认 Context。
- 不新增 GSC 端点；不显示超过 5 条资源。

---

## 2. 已核实契约

| 事实 | 证据 |
|---|---|
| `GET /api/v1/contexts` 返回的每个 Context 已含 `member_ids`，无需逐条 `GET /contexts/:id` | `GSC/server/repo/contexts.ts:32-53` |
| `GET /api/v1/items/:id` 返回 `{ ok, item, relations, events }`，`item` 含 `id` / `title` / `type` | `GSC/server/router.ts:561-570`、`src/lib/items.ts:90-101` |
| GSC 路由：`/contexts/:id`、`/raw/:id`、`/objects/:id` | `GSC/src/app/routes.ts:7-15` |
| 对象类型条目需用 `/objects/:id`，原始材料用 `/raw/:id` | 同上 |

结论：**不需要改 GSC**。Phase 4 只读现有 v1 面。

---

## 3. 决策状态

| ID | 决策 | 状态 / 默认 |
|---|---|---|
| D1 | Context 列表来源 | `DECIDED`：复用 Phase 2 已有的 `listContexts` 结果，不新增请求 |
| D2 | 相关资源数量 | `PROPOSED`：最多 5 条；用 `Promise.allSettled`，失败项静默跳过 |
| D3 | 最近查看记录 | `PROPOSED`：新 key `gsc.contextState`，与捕获默认 Context 分离 |
| D4 | Context Access 的选择语义 | `PROPOSED`：只影响本区展示与深链，不改捕获默认 |
| D5 | 空/失败态 | `PROPOSED`：无 Context 显示「GSC 中还没有 Context」；资源加载失败显示「资源加载失败」 |

---

## 4. 状态模型

```ts
type ContextState = {
  recentIds: string[];   // 最近查看，最多 5 条
  selectedId?: string;   // 当前展开的 Context
};
```

存 `chrome.storage.local` 的 `gsc.contextState`。不复用 `gsc.captureState.lastContextIds`——那是「捕获时默认关联」，语义不同。

列表组装规则：

1. 取 `listContexts` 的全部 Context。
2. 按 `recentIds` 顺序把最近查看的排在前面。
3. 剩余 Context 按 API 返回顺序补齐，总条数上限 5。
4. 选中 Context 时，取 `member_ids.slice(0, 5)` 逐个 `GET /api/v1/items/:id`。

---

## 5. 文件目标

```text
src/lib/contextStore.ts      # recentIds / selectedId 读写
src/lib/gsc.ts               # 扩展 listContexts 映射 member_ids；新增 getItem
src/ui/ContextAccess.tsx     # 紧凑 Context 列表 + 相关资源
src/sidepanel/App.tsx        # 接入 ContextAccess
src/sidepanel/styles.css     # 列表与相关资源样式
tests/contextStore.test.ts tests/gsc.context.test.ts
```

不新增依赖，不改 manifest，不改 background。

---

## 6. API 客户端增量

```ts
type ContextSummary = {
  id: string;
  title: string;
  subject: string;
  member_ids: string[];
};

async function getItem(
  settings: Settings,
  id: string,
  fetchImpl?: typeof fetch,
): Promise<{ ok: boolean; item?: { id: string; title: string; type: string } }>;
```

- `listContexts` 把 `member_ids` 从 `string[]` 原样映射进来。
- `getItem` 走 `GET ${apiBase}/api/v1/items/${encodeURIComponent(id)}`，读 `json.item`。
- 深链 helper：`itemPath(type) => type.startsWith('object.') ? '/objects/' : '/raw/'`。

---

## 7. 任务卡

### F4.0 — 契约与状态准备

- **Purpose**：确认只读路径可用，不引入新后端契约。
- **Scope**：扩展 `ContextSummary.member_ids`；新增 `contextStore.ts`；确认 `getItem` 返回 shape。
- **Interacts with**：`src/lib/gsc.ts`、`src/lib/types.ts`、`chrome.storage.local`。
- **Does not own**：不改 GSC、不改捕获默认 Context。
- **User flow**：无 UI。
- **Minimum**：`listContexts` 能拿到 `member_ids`；`getItem` 单测绿。
- **Test**：`tests/gsc.context.test.ts` 覆盖 list 映射与 item 读取。

### F4.1 — Context 列表

- **Purpose**：从浏览器看到少量已有 Context。
- **Scope**：`ContextAccess.tsx` 列表、最近优先、上限 5、空态、最近查看落库。
- **Interacts with**：App 已加载的 `contexts`、`contextStore`。
- **Does not own**：不建 Context、不搜索、不排序全部。
- **User flow**：打开面板 → Contexts 区显示最多 5 条 → 最近看过的排最前。
- **Minimum**：5 条上限；最近查看刷新后仍在。
- **Test**：`tests/contextStore.test.ts` 验证 recentIds 上限与顺序。

### F4.2 — 相关资源

- **Purpose**：选中 Context 后看到少量成员，不离开面板。
- **Scope**：`member_ids.slice(0,5)` → `getItem` 并行读取 → 显示标题与类型。
- **Interacts with**：`GET /api/v1/items/:id`、`Promise.allSettled`。
- **Does not own**：不加载全文、不展示 relations/events、不分页。
- **User flow**：点一个 Context → 下方展开最多 5 行资源 → 点击跳 GSC。
- **Minimum**：部分加载失败不影响其余行；空成员显示「这个 Context 还没有材料」。
- **Test**：`gsc.context.test.ts` 覆盖 item 读取失败不抛。

### F4.3 — 深链

- **Purpose**：Context 与资源都能回到 GSC 原界面。
- **Scope**：Context 行点击 → `/contexts/:id`；资源行点击 → `/raw/:id` 或 `/objects/:id`；「查看全部」→ `/contexts`。
- **Interacts with**：`settings.webBase`、`chrome.tabs.create`。
- **Does not own**：不在扩展内渲染 GSC 详情。
- **User flow**：点 Context 行主体展开资源；点「在 GSC 打开」→ 新标签打开 GSC Context 页；点资源 → 打开对应条目。
- **Minimum**：三类 URL 准确；无 `javascript:` 或以 GSC 地址为前缀的拼接错误。
- **Test**：手测三类深链；单测 `itemPath(type)`。

### F4.4 — 视觉与收口

- **Purpose**：与 Phase 2 的紧凑列表面一致，不增加导航负担。
- **Scope**：样式、reduced-motion、360px 宽检查、README 更新。
- **Interacts with**：`styles.css`、`VISUAL_DESIGN_GUIDE.md`。
- **Does not own**：不加卡片、不加徽章墙、不加第二个侧栏。
- **User flow**：Contexts 区在 Recent Captures 之后，发丝线分隔，无大块留白。
- **Minimum**：无横向滚动；四态（有/无 Context、有/无成员）可区分。
- **Test**：`npm run check/test/build` 全绿；手测四态截图。

---

## 8. 执行顺序

| 步 | 任务 | 门 |
|---|---|---|
| 1 | F4.0 | 契约映射与单测绿 |
| 2 | F4.1 | 列表与最近查看绿 |
| 3 | F4.2 | 相关资源绿 |
| 4 | F4.3 | 三类深链准确 |
| 5 | F4.4 | 全量命令绿 + 四态截图 |

不跳步；每步单独英文 commit。

---

## 9. 验收清单

| 检查 | 动作 | 通过标准 |
|---|---|---|
| 列表 | GSC 有 3 个 Context | 面板显示 3 条，标题与 subject 可见 |
| 上限 | GSC 有 8 个 Context | 面板最多 5 条 |
| 最近 | 看一个 Context 后刷新面板 | 该 Context 排第一 |
| 成员 | 选一个有 7 个成员的 Context | 最多显示 5 条资源 |
| 失败 | 某个 `item_id` 已失效 | 该行跳过，其余仍显示 |
| 空态 | Context 无成员 | 显示「这个 Context 还没有材料」 |
| 深链-Context | 点 Context 行的「在 GSC 打开」 | 打开 `<webBase>/contexts/<id>` |
| 深链-资源 | 点 raw / object 资源 | 分别打开 `/raw/<id>` / `/objects/<id>` |
| 深链-全部 | 点「查看全部」 | 打开 `<webBase>/contexts` |
| 边界 | 在 Contexts 区选中一个 Context | 捕获默认 Context 不变 |
| 视觉 | 360px 截图四态 | 无卡片、无渐变、无横向滚动 |

---

## 10. Handoff

- **Completed**：Phase 4（F4.0–F4.4）已实现；Context Access 可用。
- **Modified Files**：新增 `src/lib/contextStore.ts`、`src/lib/contextLinks.ts`、`src/ui/ContextAccess.tsx`、`tests/contextStore.test.ts`、`tests/gsc.context.test.ts`；更新 `src/lib/types.ts`、`src/lib/gsc.ts`、`src/sidepanel/App.tsx`、`src/sidepanel/styles.css`、`tests/gsc.capture.test.ts`、`README.md`。
- **Design Decisions**：D1 复用现有 list；D2 最多 5 条资源；D3 独立最近查看存储；D4 不改捕获默认；D5 明确空/失败态。
- **Assumptions**：Phase 2 已完成；GSC v1 `contexts` 已含 `member_ids`；O4 CORS 待配。
- **Known Issues**：O4 未配时无法真链；Chrome 真机交互与四态截图未做；未提交 commit。
- **Next Steps**：完成 O4 → Chrome 真链验收 → 确认后提交英文 commit；Phase 3 Auto Mode 仍未开始。
- **Verification**：`npm run check` 0 error；`npm test` 33/33；`npm run build` 绿。

## 11. F4.0–F4.4 执行记录（2026-12-05）

| 项 | 结果 |
|---|---|
| 契约 | `listContexts` 映射 `member_ids`；新增 `getItem` 只读条目摘要；未改 GSC |
| 状态 | `gsc.contextState` 独立存储最近查看 5 条与选中项，不碰捕获默认 |
| 列表 | 最近优先，最多 5 条；空态文案「GSC 中还没有 Context」 |
| 资源 | `member_ids.slice(0,5)` 并行 `getItem`，失败静默跳过；空成员显示明确文案 |
| 深链 | Context `/contexts/:id`、raw `/raw/:id`、object `/objects/:id`、全部 `/contexts` |
| 边界 | Context Access 的选中不改变 Phase 2 捕获默认 Context |

## 12. 真机验证（2026-12-05）

| 项 | 结果 |
|---|---|
| 浏览器 | Edge 158.0.4370.45（Chromium）。Chrome 144 品牌版忽略 `--load-extension`；手动 Load unpacked 等价 |
| 扩展 ID | `chklimjpiomcenbbclfhicgmfnmmageg` |
| CORS / O4 | 从扩展页 `GET /api/v1/items?limit=1` → 200，`ok:true` |
| UI | Header 显示「已连接」；Context Access 显示 `Browser Verify Context`；展开显示 `Browser Verify Item` |
| Context 深链 | 打开 `http://localhost:5174/contexts/ctx_c79dd839-7ae4-4a5f-86f9-733d2712bd96`，页面渲染该 Context 与成员 |
| Item 深链 | 打开 `http://localhost:5174/raw/raw_c5ac4d3b-0d4b-4456-bca4-9020357f6f84`，页面渲染该 Document |
| 截图 | `docs/screenshots/phase4/{extension-contexts,gsc-context,gsc-item}.png` |
| 未覆盖 | 本轮未重跑手动 Page/Selection/Link 写入；Chrome 品牌版需手动 Load unpacked |
