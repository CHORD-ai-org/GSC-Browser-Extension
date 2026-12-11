# S1 — 捕获状态 + 离线队列

Status: `PARTIAL` — 2026-12-11。逻辑层已实现并通过测试；**视觉主题（深色/圆角卡片）待确认 `00-VISUAL-BASELINE.md` A/B/C**。
原型：`D:\github downloads\GSC_UI-main\GSC_UI-main\src\components\extension\ChromeSidePanel.tsx`（1619 行）。

## 1. Purpose（为什么）

现在捕获完只有一句「捕获到 GSC」，用户不知道发生了哪种结果：
- 真的入库了？
- 还是被去重跳过了？
- 还是写失败了？

原型把这件事拆成 **6 个明确状态**，并且承认「离线」是一等公民。缺了这两块，
扩展在断网/重复抓取时的行为对用户是黑盒——而这两种情况恰好最常见。

## 2. Scope（做什么）

### 2.1 捕获状态词表（对齐原型）

| 状态 | 什么时候出现 | 现在显示什么 |
|---|---|---|
| `saved` 已入库 | 写入成功 | 「捕获到 GSC」 |
| `duplicate` 已去重跳过 | 本地 SHA-256 命中 | 无提示（页面像没反应） |
| `queued` 待同步队列 | 离线且已入队 | **不存在** |
| `draft` 草稿待整理 | 后端返回 `status=draft` | 无 |
| `promoted` 已转正入库 | 后端返回 `status=active` 且来源是草稿 | 无 |
| `unclassified` 暂不归类 | 捕获时未选 Context | 「已准备好，确认后捕获」（语义不对） |

原型文案基准（照抄，不要自创）：

```
选区摘录 / 网页链接 / 整页快照
已入库 / 已去重跳过 / 待同步队列 / 草稿待整理 / 已转正入库 / 暂不归类
```

### 2.2 离线队列

原型行为：

- 顶栏可切换「离线队列模式」，切换后提示「已切换离线队列：新捕获将在重连后自动同步」
- 离线时捕获进队，状态显示「待同步队列」
- 重连后提示「已恢复连接 GSC 本地工作台」并 flush

### 2.3 去重反馈

原型：「检测到主库已有同源内容，已去重跳过」。
现有代码已有 SHA-256 去重（README 第 12 条），只是**没把结果告诉用户**。

## 3. Interacts with（动哪些文件）

| 文件 | 改什么 |
|---|---|
| `src/ui/CapturePanel.tsx` | 捕获结果从布尔改成状态枚举 |
| `src/lib/`（新增 `queue.ts`） | 离线队列：`chrome.storage.local` + 重连 flush |
| `src/background/` | 监听 `online` / 重连时触发 flush |
| `src/ui/StatusDot.tsx` | 增加 `offline` / `queued` 两态 |
| `src/sidepanel/App.tsx` | 顶栏加离线队列开关 |

## 4. Does not own（不碰）

- 不改 readability 提取、不改进 content script 的权限申请流程
- 不改 Auto Mode 规则（那是 S4）
- 不引入队列库/状态管理库——队列用 `chrome.storage.local` 的一个数组就够

## 5. User flow（用户会经历什么）

**正常路径**：
1. 打开 side panel，显示「已连接」
2. 选中网页文字 → 「选区摘录」→ 点击捕获
3. 面板显示「已入库」，最近捕获列表出现一条

**重复路径**：
1. 对同一页面再捕获一次
2. 显示「已去重跳过」，列表不新增

**离线路径**：
1. 断网（或后端 503）
2. 捕获 → 显示「待同步队列」，列表标「待同步」
3. 恢复网络 → 自动 flush → 该条变「已入库」

## 6. Minimum implementation（最小可交付）

1. 6 个状态在 UI 上可区分（文案 + 视觉层级）
2. 离线队列：内存 + `chrome.storage.local` 持久化，重开后仍在
3. flush 一次成功即可（不做重试退避、不做冲突合并）
4. 去重时给出明确文案

## 7. Test method（怎么算过）

| 检查 | 期望 |
|---|---|
| `npm run check` | 0 错 |
| `npm test` | 全绿；新增队列的单测（入队/出队/flush 幂等） |
| `npm run build` | 通过 |
| 真机：正常捕获 | 显示「已入库」 |
| 真机：重复捕获同一页 | 显示「已去重跳过」，条目数不变 |
| 真机：断网后捕获 → 恢复网络 | 先「待同步队列」，恢复后变「已入库」 |
| 截图 | 改前/改后各一张，含离线态 |

## 8. 风险

| 风险 | 处理 |
|---|---|
| 队列与 `Idempotency-Key` 重复提交 | flush 时复用入队时生成的 key，不重新生成 |
| `chrome.storage.local` 有配额（约 10MB） | 队列只存元数据 + 正文前 4KB，超限时丢最旧并提示 |
| 离线判定不准（后端挂但网络通） | 以「连接探针失败」为离线判据，不只看 `navigator.onLine` |

## 9. 实现记录（2026-12-11）

已落地：

| 项 | 文件 | 说明 |
|---|---|---|
| 状态枚举 8 态 | `src/lib/types.ts` | `saved/duplicate/queued/unclassified/draft/promoted` + `failed/rate_limited` |
| 离线队列 | `src/lib/queue.ts`（新） | 入队时生成幂等键、正文截断 4KB、上限 50 条、flush 复用 key |
| 离线入队 | `src/sidepanel/App.tsx` | 判据是连接探针 `status !== 'connected'`，不是 `navigator.onLine` |
| 恢复冲刷 | `src/sidepanel/App.tsx` | `refresh()` 在 connected 分支调 `flushQueue`，成功/跳过出队、失败留队 |
| 状态文案 | `src/ui/RecentCaptures.tsx` | 照原型词表：已入库 / 已去重跳过 / 待同步队列 / 草稿待整理 / 已转正入库 / 暂不归类 |
| 状态 pill | `src/sidepanel/styles.css` | 圆角 + 描边；配色用本仓语义变量，未引原型蓝/粉 |
| 单测 | `tests/queue.test.ts`（新，8 个） | 幂等键复用、截断、上限丢最旧、成功出队/失败留队、抛错当失败 |

**未落地（缺口）**：

| 项 | 原因 |
|---|---|
| `draft` / `promoted` 真实出现 | 后端 `/api/v1/ingest/batch` 的 `BatchResult` 只有 `imported/skipped`，不返回条目 status |
| 离线队列**开关**（原型有切换） | 当前是自动判定，没做手动切换；原型那版是演示用的模拟 |
| 深色主题 / 圆角卡片 / 蓝色主按钮 | 等 `00-VISUAL-BASELINE.md` 确认 |

**验收**：`tsc` 0 · `vitest` 58 passed（50 + 8）· `build` 通过。
