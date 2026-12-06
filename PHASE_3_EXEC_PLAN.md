# GSC Browser Extension — Phase 3 执行计划（Auto Mode）

Status: `IMPLEMENTED` · Date: 2026-12-06 · Scope: `INIT_PLAN.md` 的 P3 — Auto Mode

前置：**Phase 2 的 F2.1–F2.5 已完成（2026-12-05）**。`extractFromTab` / `ingestPage` / `item_ids` 可用；Auto Mode 不再阻塞。仍须先完成 O4 的 CORS 配置才能做真链验收。

---

## 1. 本阶段边界

**做**

- 显式开启/关闭 Auto Mode，默认关闭；暂停/恢复。
- 允许域名、排除域名、按域名指定默认 Context。
- 活动标签页导航事件驱动的整页自动捕获，2 秒 debounce，队列上限 1。
- 本地去重 + GSC `external_id` 去重；429 退避；轻量状态行。
- 跳过内部页、不支持 URL、敏感页、含密码框页面、非活动标签页。

**不做**

- 不自动采选区、不自动归类、不自动建 Context。
- 不逐页弹通知、不轮询浏览历史、不监控后台标签页。
- 不采密码、Cookie、表单值、token。
- 不做通配符域名规则、不做复杂自动化编排器。

---

## 2. 决策状态

| ID | 问题 | 状态 / 默认 |
|---|---|---|
| O3 | Auto 默认允许列表 | `DECIDED`：默认空 allow；用户加域名才生效 |
| O4 | 扩展 ID + GSC CORS | `DECIDED`（2026-12-05）：`chrome-extension://chklimjpiomcenbbclfhicgmfnmmageg` 已写入 GSC `.env.local` |
| C1 | 域名规则粒度 | `DECIDED`：MVP 只做精确 hostname，不做 `*.example.com` |
| C2 | 敏感页处理 | `DECIDED`：敏感路径 + `input[type=password]` 双重跳过 |
| C3 | 自动捕获的 Context | `DECIDED`：仅用按域名显式配置的默认 Context；没配就不关联 |

---

## 3. 状态模型

```ts
type AutoConfig = {
  enabled: boolean;          // 默认 false
  paused: boolean;           // 手动暂停
  allow: string[];           // 精确 hostname，如 docs.example.com
  exclude: string[];         // 精确 hostname，优先级高于 allow
  defaultContextByHost: Record<string, string>; // host -> context id
};

type AutoEvent = {
  url: string;
  title: string;
  at: string;
  result: 'captured' | 'skipped' | 'skipped_unchanged' | 'skipped_sensitive' | 'rate_limited' | 'failed';
  reason?: string;
};
```

`AutoConfig` / 最近 20 条 `AutoEvent` 存在 `chrome.storage.local`，键名 `gsc.auto`。不改 Phase 1 的 `gsc.settings` schema。

---

## 4. 触发与调度

| 环节 | 规则 |
|---|---|
| 事件源 | `chrome.tabs.onUpdated`（`status:'complete'`）+ `chrome.webNavigation.onCommitted`（`frameId === 0`） |
| 活动页检查 | 触发时 `chrome.tabs.query({active:true,currentWindow:true})`，tabId 不匹配则丢弃 |
| 事件去重 | key = `${tabId}:${url}:${Math.floor(Date.now()/1000)}`，同一秒同一导航只处理一次 |
| debounce | 2 秒；期间同一 URL 的新事件覆盖旧的 |
| 队列 | 最多 1 个待处理；已有任务时新事件记 `skipped` 并覆盖，不堆积 |
| 权限 | 添加域名时 `chrome.permissions.request({origins:[originPatternOf(host)]})`；拒绝则不写入 allow |
| 限流 | 本地令牌桶 capacity 10 / 10 per minute；GSC 返回 429 时读 `Retry-After`，暂停到该时间并标「限流中」 |

**UI 状态文案**：`手动模式` · `自动模式 · 已开启` · `自动模式 · 已暂停` · `自动模式 · 限流中`。状态行放在 Capture 区上方，不占大块空间；最近一条事件用一行小字显示在状态行下。

---

## 5. 安全门（按顺序，任一命中即跳过）

1. URL 不是 `http:` / `https:` → `skipped`。
2. hostname 在 `exclude` → `skipped`。
3. hostname 不在 `allow` → `skipped`（空 allow = 全部跳过）。
4. 路径命中敏感词 → `skipped_sensitive`。
5. 未获得该 host 的 host permission → `skipped`。
6. 注入 content script 后，页面含 `input[type=password]` → `skipped_sensitive`，不发正文。
7. 提取失败或只剩元数据 → `failed`，UI 不写「已捕获」。
8. `(url, sha256(text))` 与上次相同 → `skipped_unchanged`。

content script 在 Readability 之前先移除 `input` / `textarea` / `select` / `script` / `style` 节点，避免把表单值或脚本内容当正文。

---

## 6. 文件目标

```text
src/auto/rules.ts          # isEligible / sensitivePath / originPatternOf / hostOf
src/auto/scheduler.ts      # debounce、事件去重、队列上限 1
src/auto/orchestrator.ts   # 调 Phase 2 ingestPage + 可选 Context 成员
src/auto/limiter.ts        # 本地令牌桶 + 429 退避
src/auto/status.ts         # AutoEvent 存储与最近一条
src/background/index.ts    # 接入导航事件与调度器
src/lib/storage.ts         # 加 gsc.auto 读写
src/ui/AutoModeControl.tsx # 主面板紧凑开关 + 状态行
src/ui/AutoSettings.tsx    # 允许/排除/默认 Context/暂停
public/manifest.json       # 无需新增权限（沿用 Phase 2 的 scripting + optional host）
tests/rules.test.ts scheduler.test.ts limiter.test.ts orchestrator.test.ts
```

**复用，不重写**：Phase 2 的 `src/content/extract.ts`、`src/lib/gsc.ts::ingestPage`、`src/lib/capture.ts`、`src/lib/captureStore.ts`。

---

## 7. 任务卡

### F3.0 — 前置核对

- **Purpose**：确认 Auto 能复用一条已经能真入库的管线。
- **Scope**：检查 Phase 2 F2.1–F2.5 是否完成；确认 `ingestPage` / `extractPage` / `item_ids` 可用；确认 O4 的 CORS 已配。
- **Interacts with**：扩展 Phase 2 代码、GSC additive 字段。
- **Does not own**：不补写 Phase 2 功能。
- **User flow**：无 UI。
- **Minimum**：一次手动 Page 捕获在真 GSC 下通过，返回 `item_ids[0]`。
- **Test**：跑 Phase 2 验收清单中的「Page」与「重复」两项。

### F3.1 — 规则与权限

- **Purpose**：用户能明确控制哪些网站触发自动采集。
- **Scope**：`rules.ts`、允许/排除编辑、默认 Context 绑定、权限申请与回收提示。
- **Interacts with**：`chrome.permissions.request/remove`、`chrome.storage.local`、Phase 2 的 Context 列表。
- **Does not own**：不内置大站名单、不猜测用户意图。
- **User flow**：设置里点「添加域名」→ 输入 `docs.example.com` → 浏览器授权 → 列表出现该域名和「已授权」。
- **Minimum**：空 allow 时 Auto 开启也不捕获；exclude 覆盖 allow；拒绝权限不落库。
- **Test**：`rules.test.ts` 覆盖 8 种 hostname / 路径组合；手测授权与拒绝。

### F3.2 — 调度器与活动页事件

- **Purpose**：导航事件驱动，不轮询、不堆积。
- **Scope**：`scheduler.ts`、background 接线、2 秒 debounce、队列 1、活动页校验。
- **Interacts with**：`chrome.tabs.onUpdated`、`chrome.webNavigation.onCommitted`、background service worker。
- **Does not own**：不做定时抓取、不监控非活动标签。
- **User flow**：切到允许页 → 2 秒后触发一次；同秒重复事件只触发一次；快速连开 12 页不堆积。
- **Minimum**：事件去重与 debounce 可单测；切换标签不会触发旧页。
- **Test**：`scheduler.test.ts` 用假时钟验证 2s 合并与队列上限。

### F3.3 — 编排与去重

- **Purpose**：自动把整页内容送进同一条 GSC 管线，且不重复。
- **Scope**：`orchestrator.ts`、安全门、`external_id=browser:<sha256(url)>`、Context 成员写入、`AutoEvent` 记录。
- **Interacts with**：Phase 2 `ingestPage` / `extractPage` / `captureStore`、`gsc.item_ids`。
- **Does not own**：不改正文提取逻辑、不语义归类。
- **User flow**：浏览允许站文章 → 显示「已捕获」；刷新同页 →「跳过（内容未变）」；含密码框页面 →「跳过（敏感页）」。
- **Minimum**：三页允许 + 一页排除 → 3 捕获 1 跳过；重放不新增；失败不假报成功。
- **Test**：`orchestrator.test.ts` 注入假 extract/ingest，覆盖 6 种结果。

### F3.4 — 限流与暂停

- **Purpose**：不把 GSC 10/min 限流变成一堆失败写入。
- **Scope**：`limiter.ts`、429 `Retry-After` 解析、「限流中」状态、手动暂停/恢复立即生效。
- **Interacts with**：`ingestPage` 的 429 响应、`AutoConfig.paused`。
- **Does not own**：不做无限重试、不改 GSC 限流配置。
- **User flow**：第 11 次快速捕获 → 显示「限流中」，到点自动恢复；点暂停 → 立即停止。
- **Minimum**：令牌桶可单测；暂停在 100ms 内生效（下一次事件前）。
- **Test**：`limiter.test.ts` 假时钟验证 10 次放行、第 11 次拒绝、60s 后恢复。

### F3.5 — UI 与收口

- **Purpose**：Auto 状态一眼可见，但不抢主操作。
- **Scope**：`AutoModeControl.tsx`、`AutoSettings.tsx`、状态行、最近事件、视觉检查。
- **Interacts with**：`AutoConfig`、`AutoEvent`、Phase 2 CapturePanel。
- **Does not own**：不做复杂自动化构建器、不加徽章墙。
- **User flow**：主面板看到「自动模式 · 已开启」和上一行结果；点开设置改规则；返回后状态不变。
- **Minimum**：四种状态文案可区分；360px 宽无横向滚动；无 toast。
- **Test**：手测四态截图；`npm run check/test/build` 全绿。

---

## 8. 执行顺序

| 步 | 任务 | 门 |
|---|---|---|
| 1 | F3.0 前置核对 | Phase 2 真链通过，否则停止 |
| 2 | F3.1 规则与权限 | 空 allow + exclude 生效 |
| 3 | F3.2 调度 | 事件去重/debounce 单测绿 |
| 4 | F3.3 编排与去重 | 6 种结果单测绿 |
| 5 | F3.4 限流与暂停 | 假时钟测试绿 |
| 6 | F3.5 UI 收口 | 四态截图 + 全量命令绿 |

不跳步；每步单独英文 commit。

---

## 9. 验收清单

| 检查 | 动作 | 通过标准 |
|---|---|---|
| 默认 | 全新安装打开面板 | 显示「手动模式」，无任何自动捕获 |
| 开启 | 设置里开启 Auto，allow 为空 | 浏览任意页无记录 |
| 白名单 | 加 `docs.example.com` 并授权 | 浏览该站文章 → 显示「已捕获」 |
| 排除 | 同域名加入 exclude | 不再捕获 |
| 重复 | 刷新同页 | 显示「跳过（内容未变）」，GSC 不新增 |
| 敏感 | 打开含密码框页面 | 显示「跳过（敏感页）」，无正文外发 |
| 非活动 | 后台标签导航 | 不触发捕获 |
| 限流 | 连续 12 次导航 | 第 11 次起「限流中」，到点恢复 |
| 暂停 | 点暂停 | 下一次事件前停止，状态立即变 |
| Context | 只给某 host 配默认 Context | 该站条目有成员边；其他站没有 |
| 视觉 | 360px 截图四态 | 无卡片、无渐变、无横向滚动 |

---

## 10. Handoff

- **Completed**：Phase 3（F3.1–F3.5）已实现；Auto Mode 可用。
- **Modified Files**：新增 `src/auto/{types,store,rules,scheduler,limiter,orchestrator}.ts`、`src/ui/{AutoModeControl,AutoSettings}.tsx`、`tests/auto/**`；更新 `src/background/index.ts`、`src/sidepanel/App.tsx`、`src/sidepanel/styles.css`、`src/ui/SettingsView.tsx`、`public/manifest.json`、`README.md`。
- **Design Decisions**：O3/O4/C1–C3 已按实现默认落定；精确 hostname、敏感路径+密码框、按域名默认 Context。
- **Assumptions**：Phase 2 已完成；GSC additive `item_ids` 可用；O4 CORS 已配置。
- **Known Issues**：Chrome 品牌版需手动 Load unpacked；本轮未做自动触发真机验收；服务端无 capture status。
- **Next Steps**：Chrome/Edge 手动加载 `dist/` → 配 allow → 真机走 Auto 验收 → 确认后提交英文 commit。
- **Verification**：`npm run check` 0 error；`npm test` 50/50；`npm run build` 绿；manifest 含 `webNavigation`。

## 11. F3.1–F3.5 执行记录（2026-12-06）

| 项 | 结果 |
|---|---|
| 规则 | `normalizeHost` / `eligibility`；空 allow 不捕获，exclude 优先，敏感路径跳过 |
| 调度 | 2s debounce、同秒去重、队列 1；`tabs.onUpdated` + `webNavigation.onCommitted` |
| 编排 | 活动页校验、origin 权限、正文提取、ingest、可选 Context 成员、AutoEvent |
| 限流 | 10/min 令牌桶；429 `Retry-After` 暂停；手动 paused 立即生效 |
| UI | 主面板紧凑开关与状态行；设置页允许/排除/默认 Context/暂停 |
| 真机 | Edge 158 Chromium 加载 `dist/`；allow `localhost`；导航 GSC 页面 → AutoEvent `captured` |
| 未做 | Chrome 品牌版自动加载；限流/敏感页真机路径 |

## 12. 真机验证（2026-12-06）

| 项 | 结果 |
|---|---|
| 浏览器 | Edge 158.0.4370.45（Chromium）。Chrome 品牌版仍不支持 `--load-extension`，需手动 Load unpacked |
| 权限 | `chrome.permissions.request({origins:['http://localhost:5174/*']})` → true |
| 配置 | Auto 开启、未暂停、allow `localhost`、exclude 空 |
| 触发 | 导航到 `http://localhost:5174/raw/raw_c5ac4...` → 2s 后自动捕获 |
| 事件 | `{ result:'captured', title:'GSC — Global Shared Context', url:'http://localhost:5174/raw/...' }` |
| UI | 主面板显示「自动模式 · 已开启」「最近：已捕获 · GSC — Global Shared Context」 |
| 截图 | `docs/screenshots/phase3/auto-mode.png` |
| 备注 | 两次导航同 URL 产生两条 Recent（内容哈希不同）；URL+内容去重按设计视为不同版本 |
