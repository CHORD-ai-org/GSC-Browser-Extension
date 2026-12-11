# S2 — 视觉重构（方案 A：以原型为准）

Status: `PROPOSED` — 2026-12-11。创始人已选 **A**（见 `00-VISUAL-BASELINE.md`）。
基准：`GSC_UI-main/src/components/extension/ChromeSidePanel.tsx`，截图 `GSC/ui-prototype/shots/ext-proto-overview.png`。

## 1. Purpose

现在面板是浅色单色细边框，原型是深色圆角卡片 + 蓝色主按钮。
照现有规范改出来的东西和原型不像——这不是审美问题，是"照原型做"这个任务本身没完成。

## 2. Scope

### 2.1 令牌层（先做这个，其余都依赖它）

`src/sidepanel/styles.css` 的 `:root` 变量重写：

| 变量 | 现值 | 改为 |
|---|---|---|
| `--bg` | `#ffffff` | `#0f1115`（面板底） |
| `--subtle` | `#fafafa` | `#1c222e`（卡片底） |
| `--border` | `#e5e5e5` | `#2a303c` |
| `--fg` | `#171717` | `#e8eaed` |
| `--muted` | `#737373` | `#9aa0a6` |
| `--faint` | `#a3a3a3` | `#6b7280` |
| 新增 `--accent` | — | `#0285FF` |
| 新增 `--accent-active` | — | `#0051c3` |
| 新增 `--accent-soft` | — | `#7CC0FF` |
| 新增 `--auto` / `--auto-active` | — | `#f28db6` / `#be366f` |
| 新增 `--radius-card` | — | `8px` |
| 新增 `--radius-control` | — | `6px` |

**不要**四处写死色值：所有组件只引用变量，这样以后调色一处改。

### 2.2 组件（按顺序，做完一个验一个）

| # | 组件 | 改什么 |
|---|---|---|
| 1 | `Header.tsx` | 深色底 + logo 反色；连接状态点用 `--success` / `--faint` |
| 2 | `CurrentPage.tsx` | 改成**圆角卡片**（`--subtle` 底 + `--border` + `--radius-card`），内嵌站点图标位置 |
| 3 | `CapturePanel.tsx` | 三段分段控件 `Page / Selection / Link`，选中态填 `--accent`；主按钮全宽实心 `--accent` |
| 4 | `ContextPicker.tsx` | 深色下拉（原生 `<select>` 深色需要 `color-scheme: dark`） |
| 5 | `AutoModeControl.tsx` | 开关打开时状态文字用 `--auto`；「监听中 · 待命中」 |
| 6 | `RecentCaptures.tsx` | 列表项圆角卡；状态 pill 已做（配色可换到新变量） |
| 7 | `CapturePreview.tsx` | 预览区改卡片 |
| 8 | `SettingsView.tsx` | 设置页保持**较高密度、较少装饰**（旧规范的单色逻辑在这里更合适） |
| 9 | `StatusDot.tsx` | 加 `queued` 态（琥珀） |

### 2.3 不加的东西

- 不加图标库（现有零依赖，图标用内联 SVG）
- 不加阴影（原型没有明显的 box-shadow，靠色阶分层）
- 不改 `sidepanel/index.html` 的尺寸（面板宽度由 Chrome 控制，`~340px` 是结果不是设置项）

## 3. Interacts with

`src/sidepanel/styles.css` · `src/ui/*.tsx`（9 个）· 无新依赖。

## 4. Does not own

- 不改任何逻辑（捕获、队列、去重、Auto Mode 规则）
- 不改 content script 与 background
- 不改 manifest

## 5. User flow

1. 点工具栏图标 → 面板以深色出现，顶部是当前页卡片
2. 切 `Selection` → 分段控件高亮切换，主按钮文案变「捕获选中文本」
3. 捕获 → 主按钮短暂 loading，列表新增一条带绿色「已入库」pill
4. 断网捕获 → 琥珀「待同步队列」pill

## 6. Minimum implementation

令牌层 + 前 6 个组件（Header / CurrentPage / CapturePanel / ContextPicker / AutoModeControl / RecentCaptures）。
设置页与预览区可以第二轮——它们是低频界面。

## 7. Test

| 检查 | 期望 |
|---|---|
| `npm run check` | 0 错 |
| `npm test` | 58 + 全绿（样式改动不应影响测试） |
| `npm run build` | 通过 |
| **对比截图** | 改前 / 改后同一页面各一张，与原型并排看 |
| 对比度 | 主文字 `#e8eaed` on `#0f1115` ≥ 7:1；`--muted` ≥ 4.5:1 |
| 深色下的原生控件 | `<select>` / `<input>` 不出白底（`color-scheme: dark`） |

## 8. 风险

| 风险 | 处理 |
|---|---|
| 深色下对比度不足 | 每条文字都过一遍对比度，`--faint` 只用于非必要信息 |
| 原生控件在白底闪一下 | `html { color-scheme: dark; }` 放在 html 而非 body |
| 改样式改出布局跳动 | 每个组件改完立刻截图对比，不攒着一起看 |
