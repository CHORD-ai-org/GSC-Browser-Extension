# prototype-reference — 扩展 UI/UX 原型（只读参考）

来源：`D:/github downloads\GSC_UI-main\GSC_UI-main`，复制于 2026-12-12。
**不是能跑的工程**——只复制了扩展相关的 7 个文件，它们依赖原工程里的
`i18n/locale`、`router`、`store`、`components/brand/BrandAssets`、全局样式，这些没带过来。

用途只有一个：做 `S2 视觉重构` 时对照结构、色值、文案。**不要试图编译它。**

## 文件

| 文件 | 行数 | 作用 |
|---|---|---|
| `src/components/extension/ChromeSidePanel.tsx` | 1619 | **主视觉基准**：侧边面板全貌 |
| `src/components/extension/ExtensionSettingsView.tsx` | 1442 | 扩展设置页 |
| `src/components/extension/FloatingSelectionPopover.tsx` | 119 | 选中文字后的浮动气泡 |
| `src/components/extension/SiteFavicons.tsx` | 127 | 按 host 显示站点图标 |
| `src/pages/ExtensionPrototypePage.tsx` | 868 | `/extension` 路由：模拟浏览器（标签栏 + 地址栏 + 面板开合） |
| `src/pages/ExtensionSettingsPage.tsx` | 94 | 设置页外壳 |
| `src/data/extensionPages.ts` | 176 | 4 个示例网页（未捕获 / 自动规则 / 重复 / 排除） |
| `overview.png` | — | 实际渲染截图（1440×900） |

## 视觉值（从代码提取，不是估的）

| 用途 | 值 |
|---|---|
| 主强调（主按钮 / 分段选中） | `#0285FF` |
| 按下态 | `#0051c3` |
| 卡片底 | `#1c222e` |
| 浅蓝强调 | `#7CC0FF` |
| Auto Mode 活跃 | `#f28db6` / 按下 `#be366f` |

## 面板结构（自上而下）

1. Logo + 连接状态点
2. 当前页卡（站点图标 + 标题 + 域名，圆角卡片）
3. 捕获模式分段：`Page | Selection | Link`
4. 附言备注输入（占位符示例见源码）
5. 主按钮：`捕获整页到 GSC`（全宽实心蓝）
6. Context 下拉
7. Auto Mode 开关 + `监听中 · 待命中`
8. Recent Captures：带彩色状态 pill

## 状态词表（照抄，别自创）

```
选区摘录 / 网页链接 / 整页快照
已入库 / 已去重跳过 / 待同步队列 / 草稿待整理 / 已转正入库 / 暂不归类
```

## 怎么用

1. 先看 `overview.png` 建立整体印象
2. 再看 `ChromeSidePanel.tsx` 找具体实现细节（间距、字号、圆角）
3. 落地清单见 `../Sprint Plan/02-S2-VISUAL-REBUILD.md`

**不要照抄它的组件结构**——原工程用 `styles` CSS module + 自己的 i18n，扩展仓是零依赖 + `styles.css` 单文件。
