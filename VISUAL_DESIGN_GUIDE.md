# GSC Browser Extension — Visual Design Direction

## Vercel-inspired Minimalism × Editorial Computationalism

### 01. Design Vision

Design GSC Browser Extension with the visual discipline of Vercel's product ecosystem.

The interface should feel:

- Precise.
- Minimal.
- Technical.
- Quiet.
- Sophisticated.
- Extremely practical.

We are not building another AI SaaS dashboard.

We are building a lightweight developer-oriented utility that connects the browser to a persistent Context infrastructure.

The UI should communicate that every interaction is intentional and every element has a clear purpose.

**Core aesthetic: Less UI, more precision.**

Use Vercel as a visual reference for its design discipline, not as a template to reproduce.

---

## 02. Visual Language

### Color System

Use a predominantly monochromatic palette.

Light theme:

- Background: `#FFFFFF`
- Primary foreground: `#171717`
- Secondary foreground: `#737373`
- Muted foreground: `#A3A3A3`
- Border: `#E5E5E5`
- Subtle background: `#FAFAFA`
- Elevated surface: `#FFFFFF`

Dark theme may be considered later, but prioritize a polished light theme first.

Avoid colorful AI-style gradients.

Use accent colors only when they communicate a meaningful state.

For example:

- Green: successful capture.
- Amber: processing or pending.
- Red: error or blocked action.

The interface should remain almost entirely black and white.

### Typography

Use a modern sans-serif system.

Preferred candidates:

- Geist Sans
- Inter
- Geist Mono for technical metadata

Typography should be clean, compact, and highly legible.

Use:
- Strong but restrained heading weights.
- Small secondary labels.
- Clear numerical and metadata alignment.
- Monospace for technical details, URLs, identifiers, and status metadata.

Avoid oversized marketing-style typography inside the extension.

This is a narrow utility interface, not a landing page.

---

## 03. Layout & Spatial Design

The extension runs inside a narrow browser Side Panel.

Design for a constrained width from the beginning.

Suggested content width: approximately 320–400px, with graceful behavior at narrower widths.

### Layout Principles

- Single-column layout.
- Consistent horizontal alignment.
- Small, controlled spacing scale.
- Thin separators instead of excessive cards.
- Minimal nesting.
- Strong content hierarchy.
- Avoid unnecessary horizontal navigation.

Prefer a flat editorial layout over a dashboard made of multiple floating cards.

Use whitespace to separate functional groups.

Do not waste space on decorative elements.

### Borders & Surfaces

- Prefer 1px neutral borders.
- Minimal corner radius.
- Avoid heavy shadows.
- Avoid glassmorphism.
- Avoid excessive nested containers.

Buttons should feel like native, precise controls.

---

## 04. Component Design

### Header

A compact header containing:

- GSC symbol / wordmark.
- Connection indicator.
- Settings icon.

Keep it extremely small.

### Current Page

Display the current webpage as a compact information block.

- Page title.
- Domain.
- Capture status.

Avoid large website preview cards.

### Capture Controls

Page / Selection / Link should be presented as simple segmented actions or compact selectable controls.

Use clear labels and recognizable icons.

The active state should be obvious without using excessive color.

The primary Capture action should have strong visual contrast.

### Context Selector

Use a minimal dropdown or searchable popover.

Show:
- Context name.
- Optional short descriptor.
- Selected state.

Do not display an elaborate hierarchy or knowledge graph.

### Recent Captures

Use compact list rows.

Each row contains:
- Title.
- Domain or source.
- Relative time.
- Minimal status indicator.

No oversized thumbnails.

### Auto Mode

Auto Mode is an important product capability.

It should be visually discoverable but should not dominate the interface.

Use a compact toggle with an explicit status label.

When enabled, clearly communicate that automatic capture is active.

Website rules and exclusions belong in Settings.

Avoid making Auto Mode look like a complex automation builder.

---

## 05. Interaction & Motion

Motion should be subtle, fast, and functional.

Reference the precision of modern developer tools.

Recommended behaviors:

- Short fade transitions.
- Small opacity changes.
- Subtle hover feedback.
- Smooth dropdown transitions.
- Clear button pressed states.
- Lightweight capture success feedback.

Avoid:
- Large animated backgrounds.
- Decorative particle systems.
- Excessive spring animations.
- Long transitions.
- Continuous ambient motion.

Capture feedback should be immediate and reassuring.

Auto Mode state changes must be visually unambiguous.

Respect reduced-motion preferences.

---

## 06. Iconography

Use a consistent thin-line icon system.

Prefer Lucide-style icons.

Icons should be:
- Small.
- Geometrically consistent.
- Monochromatic by default.
- Used only when they improve recognition.

Do not use colorful illustrations or emoji as functional icons.

---

## 07. Design References

Study the visual characteristics of:

- Vercel Dashboard: monochromatic precision and restrained component design.
- Vercel Website: typography, spacing, and minimal composition.
- Linear: compact interaction patterns and information hierarchy.
- Raycast: lightweight utility-oriented interface design.
- Geist Design System: typography and foundational visual language.

Do not copy their layouts directly.

Combine their strongest visual principles into a coherent GSC identity.

---

## 08. What to Avoid

Absolutely avoid:

- Generic AI SaaS dashboard aesthetics.
- Purple-blue gradient backgrounds.
- Oversized rounded cards.
- Excessive drop shadows.
- Glassmorphism.
- Decorative charts.
- Unnecessary illustrations.
- Too many navigation items.
- Dense technical metadata.
- Excessive badges.
- Large empty hero sections.
- Unnecessary animations.

The interface should never look like a shrunken web application.

---

## 09. Expected Design Outcome

Create a polished, production-oriented browser extension interface.

Prioritize the following screens:

1. Default Side Panel — Manual Mode.
2. Capture Preview.
3. Capture Success / Processing State.
4. Auto Mode Active.
5. Auto Mode Settings.
6. Context Selection.
7. Recent Captures.
8. Empty / Disconnected / Error States.

Ensure that all screens share the same visual language.

The result should feel like a product that belongs in the Vercel ecosystem:

Quiet, precise, minimal, and technically mature.

### Final Design Principle

**The interface should disappear when the user is working, and become immediately useful when the user needs it.**

---

## 修订 2026-12-11：以 `/extension` 原型为准（方案 A，创始人决定）

本文档上方「Vercel-inspired 单色极简」的方向**被替代**。新基准是
`D://github downloads\GSC_UI-main\GSC_UI-main` 的 `/extension` 路由（原型已跑起来截图存档于
`GSC/ui-prototype/shots/ext-proto-overview.png`）。

### 取到的实际值（从原型代码提取，不是估的）

| 用途 | 值 |
|---|---|
| 主强调色（主按钮 / 选中态） | `#0285FF` |
| 主强调按下态 | `#0051c3` |
| 深色卡片底 | `#1c222e` |
| 浅蓝强调（链接 / 高亮） | `#7CC0FF` |
| Auto Mode 活跃（粉） | `#f28db6` |
| Auto Mode 活跃按下 | `#be366f` |

### 形态

| 项 | 规则 |
|---|---|
| 面板宽度 | ~340px（原型实测） |
| 容器 | **圆角卡片**（不再是"无卡片 + 1px 细边框"） |
| 分段控件 | `Page / Selection / Link`，选中态填充主强调色 |
| 主按钮 | 全宽、实心主强调色、无图标 |
| 状态标签 | 圆角 pill，彩色（绿=已入库/已转正，灰=已去重，琥珀=待同步/草稿，红=失败） |
| 底色 | 深色（`#0a0a0a` ~ `#1c222e`） |

### 与旧规范的冲突处理

旧文档的「Prefer 1px neutral borders」「monochrome」两条**不再适用于 side panel**。
保留它们作为**设置页/高密度列表**的次级规则（那里单色更耐读）——这条是我的建议，你可以否掉。

### 落地状态（2026-12-13 第三版：黑白 Liquid Glass，最终采用）

创始人定调：**黑白 + liquid glass**。第三版把第二版的蓝/粉/绿全部抽掉，只留明度层级，
质感换成毛玻璃。结构仍是原型的六个块，所以组件代码不需要改——`--accent` / `--auto` /
`--success` 这些旧变量保留为**别名，统一映射到白**，只换 `styles.css` 里的配方。

| 令牌 | 值 | 用途 |
|---|---|---|
| `--bg` | `#06070a` | 近黑底（其上叠 4 层白光斑） |
| `--ink` / `--muted` / `--faint` | `#f4f5f7` / `#a8acb4` / `#83878f` | 主 / 次 / 元信息文字 |
| `--glass-1…4` | 白 3.5% / 6% / 9% / 13% | 四档玻璃亮层（well → hover → active → 强调） |
| `--glass-border` / `-strong` | 白 10% / 18% | 玻璃描边 |
| `--glass-edge` | 白 40% | 块顶那一道高光 |
| `--tone-strong` / `--mid` / `--soft` | 白 / 白 72% / 白 46% | 状态的三个明度档 |
| `--radius-block` / `-well` / `-control` | 16 / 12 / 10px | 块 / 凹槽 / 控件 |
| `--blur` | 20px | 玻璃模糊半径 |

玻璃配方（每个块）：

```css
background: linear-gradient(157deg, var(--tint-strong), var(--tint-weak));
backdrop-filter: blur(var(--blur)) saturate(115%);
border: 1px solid var(--glass-border);
box-shadow: 0 10px 28px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.12);
/* ::before 再画一条 1px 顶边高光 */
```

块亮层：页 8.5%→3%、捕获 12.5%→4.5%（描边加强）、Context 9%→3.5%、
Auto 开启 14%→5%（关闭 5%→2%）、Recent 7%→2.5%、Contexts 5.5%→2%。

**黑白下的状态编码**（没有颜色可用，靠形状与明度）：

| 状态 | 圆点 | 文字 |
|---|---|---|
| 已入库 / 已转正 | 实心白 + 6px 外发光 | 白（最亮） |
| 待同步 / 草稿 | 实心白 72% | 白 72% |
| 失败 / 限流 | **空心环**（1.5px 白描边） | 白 + 600 |
| 已去重 / 未捕获 | 实心白 46% | faint |

主按钮 = 白玻璃：`linear-gradient(180deg,#fff,#dedede)` + 黑字 `#08090b`，
白底黑字 20:1，hover 只提亮不换色；禁用态退化成 3.5% 白玻璃。
次级选中（分段控件 / 开关）同样用「白底黑字、关闭态黑底白字」表达，不引入色相。

贴顶 Header 是半透明玻璃条（`rgba(10,11,14,.88→.52)` + blur 16px）。
老内核不支持 `backdrop-filter` 时用 `@supports not (...)` 退化为不透明近黑，不会变糊。

站点图标统一 `filter: grayscale(1)`——否则整屏就它一个彩色；缺图标时回落中性玻璃首字母块。

对照截图：`docs/s2-after.png`（简中）· `s2-after-zh-tw.png` · `s2-after-en.png` ·
`s2-after-draft.png`（白玻璃 CTA）· `s2-after-context.png`（抽屉）· `s2-after-settings.png`；
改前为 `docs/s2-before.png`。
