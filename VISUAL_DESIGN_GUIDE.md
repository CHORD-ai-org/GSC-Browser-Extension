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

### 落地状态（2026-12-13 第二版：逐块对齐原型）

第一版把面板做成了「统一深色卡片堆栈」，与原型不符——原型是**每段一个带色调的圆角色块**
（页/捕获/Context 蓝、Auto 粉、Recent 绿），且顶栏是 logo + 账户 + 连接 + 快捷键 + 设置五个点。
第二版按原型重做，令牌如下（全部在 `src/sidepanel/styles.css`，组件零硬编码色值）：

| 令牌 | 值 | 用途 |
|---|---|---|
| `--bg` | `#0b0d10` | 面板底（比第一版更深，色块才浮得起来） |
| `--surface` | `#11141a` | inset well / 抽屉 / 输入框底 |
| `--border` / `--border-strong` | `#232936` / `#333c4d` | 边框 / 悬停与 kbd 描边 |
| `--fg` | `#e8eaed` | 主文字 |
| `--muted` | `#9aa0a6` | 次要文字 |
| `--faint` | `#828b9b` | 标签 / 元信息（≥4.5:1） |
| `--accent` / `--accent-active` | `#0f6fe6` / `#0a5ecf` | CTA、分段选中（原型 `#0285FF` 的深色可读版：白字 4.73:1） |
| `--accent-soft` | `#7cc0ff` | 深色下的强调文字 / 聚焦环 |
| `--auto` / `--auto-active` | `#f28db6` / `#be366f` | Auto Mode 活跃 |
| `--success` / `--pending` / `--error` | `#4ade80` / `#fbbf24` / `#f87171` | 状态点 / 状态文字 |
| `--radius-block` / `--radius-well` / `--radius-control` | `12px` / `10px` / `8px` | 色块 / well/CTA / 控件 |

色块的配方（`color-mix` 叠在 `--bg` 上，改色只改强调变量）：

| 区块 | 配方 | 边 |
|---|---|---|
| Current Page | `fg 5%` | `fg 7%` |
| Capture | 线性渐变 `accent 7% → 13%` | `accent 24%` |
| Context Selector | `accent 6%` | `accent 14%` |
| Auto Mode | `auto 10%`（关闭态 `fg 4%`） | `auto 18%` |
| Recent Captures | `success 7%` | `success 15%` |
| Contexts 速览 | `success 5%` | `success 11%` |

`html { color-scheme: dark }`（`:root` 内），原生 `<select>` / `<input>` 深色下不闪白底。

对照截图：`docs/s2-after.png`（简中）· `s2-after-zh-tw.png` · `s2-after-en.png` · `s2-after-draft.png` ·
`s2-after-context.png`（Context 抽屉展开）· `s2-after-settings.png`；改前为 `docs/s2-before.png`。
