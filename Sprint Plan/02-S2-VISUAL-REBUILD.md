# S2 — 视觉重构（方案 A：以原型为准）

Status: `IMPLEMENTED` — 2026-12-12。创始人已选 **A**（见 `00-VISUAL-BASELINE.md`）。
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

## 9. 执行记录（2026-12-12）

| 项 | 结果 |
|---|---|
| 令牌层 | 已按 §2.1 全量替换；容器色另加 `--surface-2`（分段控件底 / 列表行 / 输入框），`--border-strong` 给悬停与开关描边 |
| 六个组件 | Header（状态 pill）/ CurrentPage（圆角卡）/ CapturePanel（分段控件 + 全宽实心主按钮）/ ContextPicker / AutoModeControl（`监听中 · 待命中` + 粉色开关）/ RecentCaptures（行卡 + 彩色 pill）；CapturePreview、ContextAccess、SettingsView、AutoSettings 一并过令牌 |
| `color-scheme: dark` | 在 `:root`（即 html）上，设置页原生 `<select>` 已确认不闪白底 |
| 硬编码色值 | `src/**/*.{ts,tsx}` 中 0 处；只在 `styles.css` 的令牌表与按钮白字/开关白点上出现 |
| 对比度（实测） | fg 13.2:1 / 15.7:1，muted 6.0:1，faint 4.7:1，accent-soft 8.2:1，auto 7.0:1，pill 5.8–9.6:1 |
| 已知取舍 | 主按钮白字 on `#0285FF` = 3.62:1（与原型取色一致，未达 AA 正文 4.5:1）；若要达标把 `--accent` 换成 `#0070e0`（4.78:1），单变量改动 |
| 截图口径 | 新增 `preview/` + `npm run preview`：用 stub 的 `chrome.*`/`fetch` 渲染真实组件成自包含 HTML，再用无头 Chrome 出图；`preview-dist/` 已 gitignore |
| 门禁 | `npm run package` 全绿：tsc 0 错 · 58 tests · build ✓ · zip 校验通过 |

改动文件：`src/sidepanel/styles.css`（重写）· `src/sidepanel/App.tsx`（状态行移到主按钮上方 + `role=status`）·
`src/ui/AutoModeControl.tsx`（状态文案与 live 样式）· `package.json`（version/package/preview）·
`scripts/package.mjs`、`scripts/preview.mjs`、`preview/main.tsx`（新增）。

对比截图已存档（同一渲染器、同一状态）：

| 文件 | 内容 |
|---|---|
| `docs/s2-before.png` | 改前：浅色单色细边框、无卡片 |
| `docs/s2-after.png` | 改后：深色卡片、蓝色分段控件、粉色 Auto Mode |
| `docs/s2-after-draft.png` | 改后 + 预览卡与可点的全宽主按钮 |
| `docs/s2-after-settings.png` | 改后设置页，原生 `<select>` 深色

## 10. 第二版返工（2026-12-13）：创始人指出「与你给的原型不匹配 / 没做多语言」

第一版做成了「统一深色卡片堆栈」，丢掉了原型的两件事：**每段一个带色调的色块**，以及**三语**。
对照原型 `ChromeSidePanel.tsx` 逐段重做：

| 原型元素 | 第二版做法 |
|---|---|
| 六个带色调的 block（页 / 捕获 / Context / Auto / Recent） | `color-mix` 叠在 `--bg` 上，配方写进 `VISUAL_DESIGN_GUIDE.md`；Auto 开/关两套底色 |
| 顶栏 logo + 账户 + 连接 + 快捷键 + 设置 | `Header.tsx`：`G` 字标 + PAT 绑定态 + 连接态 + 快捷键开关 + 设置 |
| 当前页卡：favicon + 2 行标题 + 域名 + 状态点 | 新增 `SiteFavicon.tsx`（真实 `tab.favIconUrl`，失败回落域名色相首字母块）；状态由本地记录推导（未捕获/已去重/草稿/队列/已排除） |
| 分段控件带图标 + 胶囊底 | `Page/Selection/Link` + FileText/Highlighter/Link 内联 SVG |
| Context Selector 折叠成单行 well + 抽屉 | 摘要行（名字/`+n`/⌘K/箭头）+ 搜索 + 多选 + 「记住上次 Context」开关 + 完成 |
| Auto Mode 一行开关 + hover 详情 + 站点操作 | 状态文案（关闭/暂停/排除/规则命中/待命）+ 最近一次事件 + 暂停/允许/排除/规则设置 |
| Recent：`[模式]` 前缀 + 色点 + hover 详情 | 行首 `[自动]`/`[整页]`/`[选区]`/`[链接]`，右侧状态点，详情行常驻占位、hover/focus 显示 |
| 快捷键面板 | `ShortcutsPanel.tsx`，并且**真的接了键盘**（1/2/3、⌘⏎、⌘K、⌘,） |
| 三语 `L({zh-CN, zh-TW, en-US})` | `_locales`（商店名/描述）+ `src/i18n`（面板全部文案，`auto` 跟随浏览器，设置里可锁定） |

**刻意没做的两项**（不是漏，是缺契约/缺数据）：
- 附言备忘输入框：`IngestDoc` 没有 `note` 字段，加了就是假装存进 GSC。
- 阅读时长 `n min read`：面板在提取正文前拿不到文本。

新增测试：`tests/i18n.test.ts`（三语 key 集一致、占位符一致、`detectLocale` 映射、
相对时间与数字格式化）。门禁：tsc 0 错 · 68 tests · build ✓ · zip 14 文件 / 106.9 KB / 3 语言。
截图：`docs/s2-after.png`（简中）、`s2-after-zh-tw.png`、`s2-after-en.png`、
`s2-after-context.png`（抽屉展开）、`s2-after-draft.png`、`s2-after-settings.png`。

主按钮蓝色从 `#0285FF` 改为 `#0f6fe6`：白字 4.73:1（原型色只有 3.62:1，过不了 AA），
视觉上仍是同一个蓝，属可读性优先的取舍。

## 11. 第三版（2026-12-13）：黑白 Liquid Glass

创始人定调：「把视觉风格变成黑白的 liquid glass」。

第二版的蓝/粉/绿全部抽掉，只留明度与形状；质感换成毛玻璃。结构不变，所以**组件代码零改动**——
`--accent` / `--auto` / `--success` 等旧变量保留为别名，统一映射到白，只换 `styles.css` 的配方：

| 项 | 做法 |
|---|---|
| 底层 | `#06070a` + 4 层白光斑（固定 attachment），让玻璃有东西可折 |
| 玻璃块 | `linear-gradient(157deg, 白 8.5%→3%)` + `backdrop-filter: blur(20px) saturate(115%)` + `inset 0 1px 0 白 12%` + 外阴影；`::before` 画 1px 顶边高光 |
| 亮层分档 | 页 8.5% / 捕获 12.5% / Context 9% / Auto 14%（关 5%）/ Recent 7% / Contexts 5.5% |
| 凹槽 | `well` / Context 摘要行 / 输入框 = 黑 32%→16% + inset 阴影（比玻璃更暗更凹） |
| 主按钮 | 白玻璃 `#fff→#dedede` + 黑字（19.9:1），hover 提亮、按下位移 1px；禁用=3.5% 白玻璃 |
| 分段 / 开关 | 选中=白底黑字；开关开=白轨黑点，关=黑轨白点 |
| 状态 | 不再用颜色：实心白（已入库）/ 白 72%（待同步·草稿）/ **空心环**（失败）/ 白 46%（去重·未捕获） |
| Header | 贴顶半透明玻璃条（`.88→.52` + blur 16px），滚动时内容从下面穿过 |
| 站点图标 | `filter: grayscale(1)`；缺图标回落中性玻璃首字母块（不再用域名色相） |
| 降级 | `@supports not (backdrop-filter)` → 不透明近黑，不会糊成一团 |

对比度（实测，最亮玻璃块 `#25262a` 上）：主文字 13.9:1 · 次要 6.6:1 · 标签 4.6:1 ·
白底黑字按钮 19.9:1。`--faint` 因此从 `#83878f` 提到 `#8a8e97`。

顺手修的：窄面板下 `1·2·3` 提示会顶爆分段控件，改成 `<380px` 隐藏；`Link` 不再被裁。
截图全部重拍：`docs/s2-after*.png`（简/繁/英 + draft/context/settings）。
