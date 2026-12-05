# GSC Browser Extension — Phase 1 执行计划

Status: `PROPOSED` · Date: 2026-12-05 · Scope: `INIT_PLAN.md` 的 P0 + P1（brief 的 Phase 1 — Extension Foundation）

> P0 脚手架是 Foundation 的前置切片，合并进本阶段执行；不跳阶段，不提前做 P2 采集。

---

## 1. 本阶段边界

**做**

- MV3 脚手架：manifest、Vite、TS、Vitest。
- Side Panel 打开即可用：Header、Current Page、Settings。
- 连接探测：`GET /api/v1/items?limit=1`，区分「已连接 / 未启动 / PAT 无效 / CORS 未配置」。
- 视觉规范落地：按 `VISUAL_DESIGN_GUIDE.md` 的 token 做单列、1px 边框、无卡片布局。

**不做**

- 不抓正文、不做 Page/Selection/Link 按钮、不调写接口。
- 不建 Context 列表、不做 Auto Mode、不申请 host permission。
- 不改 GSC 代码；GSC 侧只做一次 CORS 配置（用户手动改 `.env.local`）。

**依赖状态**

| 决策 | 与 Phase 1 的关系 |
|---|---|
| A1–A6、O1/O2/O3/O5 | 不影响本阶段，保持 `PROPOSED` |
| O4（扩展 ID / CORS） | 影响「真连接」验收；未配置时只验 mock 态与错误文案，不宣称真集成 |
| O5（Context 命名） | 本阶段不出现 Context 字样 |

---

## 2. 技术选型修订（仍为 `PROPOSED`）

| ID | 修订 | 理由 |
|---|---|---|
| A1' | 去掉 CRXJS，改用 Vite 多入口 + 手写 `public/manifest.json` | 少一个依赖；避免插件与 Vite 版本耦合；构建产物路径可控 |
| A7 | 样式用原生 CSS + CSS 变量，不引 Tailwind / UI 库 | 视觉指南要求 token 精确、窄栏、少组件 |
| A8 | 测试用 Vitest；Chrome API 用 `@types/chrome` 类型，测试里打桩 | 无需浏览器即可测错误映射和存储 |

依赖清单（最小）：

- runtime: `react`, `react-dom`
- dev: `typescript`, `vite`, `vitest`, `@types/react`, `@types/react-dom`, `@types/chrome`

Node 实测 `v22.23.4`，npm `10.9.9`，满足要求。

---

## 3. 文件目标

```text
public/manifest.json            # MV3 声明，构建后到 dist/manifest.json
public/icons/{16,32,48,128}.png # 单色 G 字形
vite.config.ts                  # 多入口：sidepanel / background
tsconfig.json
package.json
src/sidepanel/index.html main.tsx App.tsx styles.css
src/ui/Header.tsx StatusDot.tsx CurrentPage.tsx SettingsView.tsx
src/lib/types.ts gsc.ts storage.ts errorLabel.ts
src/background/index.ts         # 仅 setPanelBehavior
tests/gsc.test.ts storage.test.ts
docs/screenshots/phase1/*.png   # 验收截图（不忽略）
```

---

## 4. 关键契约（写死，后续阶段复用）

### 4.1 manifest.json

```json
{
  "manifest_version": 3,
  "name": "GSC Browser Extension",
  "version": "0.1.0",
  "description": "Bring browser context into GSC.",
  "action": { "default_title": "GSC" },
  "side_panel": { "default_path": "src/sidepanel/index.html" },
  "background": { "service_worker": "background/background.js" },
  "permissions": ["sidePanel", "storage", "tabs"],
  "icons": { "16": "icons/16.png", "32": "icons/32.png", "48": "icons/48.png", "128": "icons/128.png" }
}
```

- 不设 `action.default_popup`；点图标由 background 调 `chrome.sidePanel.setPanelBehavior({openPanelOnActionClick:true})` 打开侧栏。
- 不声明 host permission；Phase 1 只读 `tab.url` / `tab.title`，用 `tabs` 权限即可。
- `side_panel.default_path` 指向构建后的 HTML 路径；Vite 多入口需保证 `dist/src/sidepanel/index.html` 或改为 `sidepanel/index.html`（以 build 实测为准）。

### 4.2 本地存储 schema（`chrome.storage.local`）

```ts
type Settings = {
  apiBase: string;   // 默认 http://127.0.0.1:8788
  webBase: string;   // 默认 http://localhost:5174，仅用于后续深链
  token: string;     // PAT，不同步；UI 标注「需要 rw」
};
```

### 4.3 连接探测与错误映射

`probe(apiBase, token)` → `GET ${apiBase}/api/v1/items?limit=1`，header `Authorization: Bearer <token>`，超时 5s。

| 结果 | UI 状态 | 文案 |
|---|---|---|
| 200 且 `ok:true` | connected | 已连接 |
| fetch reject / 超时 | unreachable | GSC 未启动 |
| 401 | bad_token | Token 无效 |
| 403 且 body 含 `Origin not allowed` | cors | CORS 未配置 |
| 其他 | failed | 连接失败 |

映射函数放 `src/lib/errorLabel.ts`，纯函数、可单测。

### 4.4 视觉 token（照 `VISUAL_DESIGN_GUIDE.md`）

| 用途 | 值 |
|---|---|
| 背景 / 表面 | `#FFFFFF` |
| 主文字 / 次文字 / 弱文字 | `#171717` / `#737373` / `#A3A3A3` |
| 边框 | `#E5E5E5` 1px |
| 弱背景 | `#FAFAFA` |
| 圆角 | 2px；无阴影、无渐变、无玻璃拟态 |
| 主字体 | `Inter, system-ui, sans-serif`（不联网加载） |
| 等宽字体 | `Geist Mono, ui-monospace, Menlo, monospace`，仅用于 URL / 域名 / 状态 |
| 内容宽 | 320–400px，单列，左右 padding 16px |
| Header | 高 44px，底部 1px 边框；字标 13px/600；状态 11px |
| 动效 | 120ms opacity；`prefers-reduced-motion` 下关闭 |

状态点用色（唯一允许的非灰阶）：success `#16A34A`、pending `#D97706`、error `#DC2626`。

---

## 5. 任务卡（按 AGENTS.md 七项）

### F1.0 — 脚手架

- **Purpose**：仓库能构建、能加载，后续阶段有稳定落点。
- **Scope**：`package.json` / `tsconfig.json` / `vite.config.ts` / `public/manifest.json` / 4 个图标 / background 最小入口。
- **Interacts with**：`npm`、Chrome `chrome://extensions`、Vite 多入口输出。
- **Does not own**：业务逻辑、采集、网络请求。
- **User flow**：`npm install` → `npm run build` → Chrome 加载 `dist/` → 点图标 → Side Panel 空白壳出现。
- **Minimum**：面板能打开、无 manifest error、`npm run check/test/build` 全绿。
- **Test**：`npm install && npm run check && npm test && npm run build`；Chrome 控制台零错误。

### F1.1 — Settings

- **Purpose**：用户能填 GSC 地址和 PAT，且刷新不丢。
- **Scope**：Settings 视图（apiBase / webBase / token）、保存到 `chrome.storage.local`、返回按钮。
- **Interacts with**：`src/lib/storage.ts`、Header 的设置入口。
- **Does not own**：不验证 PAT 有效性（验证在 Header 连接探测）、不上传 token。
- **User flow**：Header 点齿轮 → 填三项 → 保存 → 返回 → 刷新面板 → 值仍在。
- **Minimum**：三个字段可存可读；token 输入框用 password 类型。
- **Test**：存储打桩单测 1 个；手测刷新后值保留。

### F1.2 — Header 与连接状态

- **Purpose**：一眼看出是否连上 GSC，以及失败原因。
- **Scope**：字标、状态点+文案、设置图标；进入面板自动跑 `probe`；设置保存后立即重跑。
- **Interacts with**：`src/lib/gsc.ts`、`errorLabel.ts`、`storage.ts`。
- **Does not own**：不轮询（只在打开与保存时探测）、不弹通知。
- **User flow**：打开面板 → 显示「检查中…」→ 变成四种状态之一 → 点设置改 token → 返回后状态刷新。
- **Minimum**：五种文案（检查中 / 已连接 / 未启动 / Token 无效 / CORS 未配置）都能稳定复现。
- **Test**：`tests/gsc.test.ts` 覆盖 200 / 401 / 403-CORS / reject / 503；手测四种真实场景。

### F1.3 — Current Page

- **Purpose**：面板打开就知道自己对着哪个页面。
- **Scope**：`chrome.tabs.query({active:true,currentWindow:true})` 取 title / url；显示标题、域名、捕获状态占位「尚未捕获」。
- **Interacts with**：`src/lib/types.ts` 的 PageInfo、CurrentPage 组件。
- **Does not own**：不抓 DOM、不提取正文、不判断页面类型。
- **User flow**：在 `github.com` 打开面板 → 标题显示网页 title，域名显示 `github.com`，状态「尚未捕获」。切标签后重新打开面板 → 内容更新。
- **Minimum**：标题单行省略；域名 monospace；非法 URL 显示「不支持的页面」。
- **Test**：手测两个不同网站；单测 `hostnameOf(url)` 对 `chrome://` / `about:blank` / 正常 https 的处理。

### F1.4 — 视觉收口与截图

- **Purpose**：界面符合已存档的视觉规范。
- **Scope**：styles.css token 落地、reduced-motion、4 张验收截图。
- **Interacts with**：`VISUAL_DESIGN_GUIDE.md`、四个 UI 组件。
- **Does not own**：不改视觉指南内容。
- **User flow**：360px 宽侧栏看四态，无横向滚动、无卡片、无渐变。
- **Minimum**：四态各一张图存 `docs/screenshots/phase1/`。
- **Test**：逐张比对视觉指南 §8「What to Avoid」；控制台零错误。

---

## 6. 执行顺序

| 步 | 任务 | 产出 | 门 |
|---|---|---|---|
| 1 | F1.0 | 可构建的空壳 | `npm run build` 绿，Chrome 能加载 |
| 2 | F1.1 | 设置页 + 存储 | 刷新不丢 |
| 3 | F1.2 | 连接探测 | 四种状态可复现 |
| 4 | F1.3 | 当前页信息 | 两个网站切换正确 |
| 5 | F1.4 | 样式与截图 | 四张图 + 零横向滚动 |

每步单独提交，英文 commit message；不跨步混改。

---

## 7. 验收清单

| 检查 | 命令 / 动作 | 通过标准 |
|---|---|---|
| 类型 | `npm run check` | 0 error |
| 单测 | `npm test` | 全绿 |
| 构建 | `npm run build` | `dist/manifest.json` 存在，入口文件齐全 |
| 加载 | Chrome → 加载已解压 `dist/` | 无 manifest error；点图标打开 Side Panel |
| 连接-在线 | GSC API 运行 + CORS 已配 + PAT 正确 | 显示「已连接」 |
| 连接-未启动 | 关掉 GSC API | 显示「GSC 未启动」 |
| 连接-坏 token | 填错 PAT | 显示「Token 无效」 |
| 连接-CORS | 不配 `GSC_CORS_ORIGINS` | 显示「CORS 未配置」 |
| 当前页 | 在两网站间切换 | 标题 / 域名同步更新 |
| 视觉 | 360px 宽截图 4 张 | 无卡片、无渐变、无横向滚动 |

**CORS 配置步骤（用户手动）**

1. Chrome 加载 unpacked 扩展，复制扩展 ID。
2. 在 GSC `.env.local` 追加：`GSC_CORS_ORIGINS=chrome-extension://<ID>`（原有值用逗号分隔追加，不覆盖）。
3. 重启 GSC API。

未做这三步时，只验「CORS 未配置」文案，不宣称完成真连接。

---

## 8. Handoff

- **Completed**：Phase 1 执行计划出稿；F1.0–F1.4 已实现。
- **Modified Files**：新建 `PHASE_1_EXEC_PLAN.md`、`package.json`、`package-lock.json`、`tsconfig.json`、`vite.config.ts`、`public/manifest.json`、4 枚图标、`src/**`、`tests/**`；更新 `README.md`、`INIT_PLAN.md`。
- **Design Decisions**：按 A1' 去掉 CRXJS，用 Vite 多入口；按 A7 用原生 CSS token；按 A8 用 Vitest + 全局打桩。O4 仍需在真链验收前解决。
- **Assumptions**：GSC API `http://127.0.0.1:8788`；Web UI `http://localhost:5174`；Node v22+。
- **Known Issues**：O1–O5 未拍板；GSC CORS 未含扩展 ID；Phase 1 无写接口、无采集；四态截图未采集（需真机加载扩展后手截）。
- **Next Steps**：用户在 Chrome 加载 `dist/` → 配 CORS → 走四态验收 → 确认后提交英文 commit。
- **Verification**：`npm run check` 0 error；`npm test` 11/11 绿；`npm run build` 绿；`dist/manifest.json` 中 side panel / background / 4 图标路径全部存在且 PNG 签名正确。

## 9. 执行记录（2026-12-05）

| 项 | 结果 |
|---|---|
| 依赖 | `npm install` 成功，62 包 |
| 构建 | `dist/src/sidepanel/index.html`、`dist/background/background.js`、4 图标齐全 |
| 测试 | 3 文件 / 11 用例全绿（probe 6、page 3、storage 2） |
| 类型 | `tsc --noEmit` 0 error |
| 未做 | Chrome 真机加载与四态截图；GSC CORS 配置（需用户操作） |
