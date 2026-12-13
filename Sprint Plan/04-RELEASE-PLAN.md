# 04 — 发布计划（Chrome Web Store）

Status: `PROPOSED` — 2026-12-11（2026-12-13 校正文案）。
前置：`03-PACKAGE-PLAN.md` 完成（有可复现的 zip）。

> 团队排期、分工、风险登记与提审 checklist 见 **`docs/chrome-web-store-roadmap.md`**（本文只保留策略与点击顺序）。

## 1. 发布前必须解决的三件事

这三件不做，提交会被拒或上架后被差评：

| # | 事 | 为什么 |
|---|---|---|
| 1 | **隐私政策页**（公网可访问 URL） | 扩展读网页正文 → CWS 强制要求隐私政策，且必须在商店页填链接 |
| 2 | **数据流向说明** | 用户会问「我的网页内容传到哪了」。真实答案：**只传到你自己填的 GSC 地址**，不经第三方 |
| 3 | **「需要自备 GSC 实例」写在前三行** | 不然装了打不开，直接一星 |

## 2. 账号与前置

| 项 | 状态 | 说明 |
|---|---|---|
| Chrome Web Store 开发者账号 | 待确认 | 一次性 $5，需 Google 账号 + 信用卡；**个人**账号发布后显示真实姓名，介意就用**企业**账号（需审核营业执照） |
| 已验证的发布者邮箱 | 待确认 | 与账号绑定，用于接收审核通知 |
| 隐私政策 URL | **无** | 可放在 `gsc.chordai.it.com/privacy`（官网已有域名，加一页即可） |
| 商店素材 | **无** | 见 `03-PACKAGE-PLAN.md` §5 |

## 3. 提交步骤（实际点击顺序）

1. `chrome.google.com/webstore/devconsole` → 新建项目
2. 上传 zip（`gsc-extension-1.0.0.zip`）
3. 填写商店信息
   - 名称 / 简短描述 / 详细描述
   - 分类：`Productivity`
   - 语言：English（主）+ 中文
4. **上传素材**：商店图标 128、截图（1280×800，3–5 张）、宣传图 440×280
5. **隐私权规范**（这一步最容易卡）
   - 单一用途说明：一句话（「把网页内容捕获到你自己的 GSC 工作区」）
   - 权限理由：**每个** permission 都要一句话（见 §4）
   - 数据使用声明：勾「不向第三方出售/传输用户数据」
   - 隐私政策 URL
6. 提交审核

## 4. 权限理由（照抄可用）

CWS 的审核员会逐条看这些。空着或写「为了更好体验」会被打回。

| 权限 | 理由（英文，提交时用） |
|---|---|
| `sidePanel` | The extension's entire UI is the side panel; it has no popup. |
| `storage` | Stores the user's GSC endpoint + access token locally in `chrome.storage.local`. Nothing leaves the device except to the user's own GSC endpoint. |
| `tabs` | Reads the active tab's title, URL and favicon so the panel can show which page the user is about to capture. The extension never enumerates other tabs or browsing history. |
| `scripting` | Injects the readability extractor into the page **only after the user clicks capture**, and only for the tab they are on. |
| `webNavigation` | Detects main-frame commits, including in-page (SPA) navigations that `tabs.onUpdated` does not report, so Auto Mode sees the new URL on hosts the user has explicitly allowed. `frameId !== 0` events are ignored. |
| `<all_urls>`（optional） | Requested **per domain at runtime**, never granted up front. Needed because the user decides which sites to capture from; the extension cannot know the list in advance. |

**关键区分**：`<all_urls>` 放在 `optional_host_permissions` 而不是 `permissions`——这决定了审核是"问一句"还是"深查"。

## 5. 审核预期与风险

| 风险 | 概率 | 应对 |
|---|---|---|
| 审核 1–3 天 | 正常 | 无 |
| 因 `<all_urls>` 被问询 | 中 | 理由是「按域名运行时申请」，代码里确实是这么做的，能答上 |
| 因「数据用途」被打回 | 中 | 隐私政策必须写明：网页正文只发往用户自填的 GSC 地址 |
| 首次提交被拒（素材不合格） | 中 | 截图必须真实数据、不能有占位文字 |

**被拒不可怕**：CWS 会给具体条目，改完重提即可，不影响账号。真正会影响账号的是"隐瞒数据用途"，别做。

## 6. 发布后

| 项 | 做法 |
|---|---|
| 灰度 | CWS 不支持百分比灰度，只能全量；靠版本回滚（保留上一个 zip） |
| 崩溃收集 | 无后端遥测（这是隐私优势），靠用户反馈 + 自己的 GSC 实例日志 |
| 更新 | 改 `manifest.version` → `npm run package` → 上传新 zip → 审核（通常 1 天内） |
| 回滚 | CWS 只能**向前**发版：修好后提 `x.y.z+1`，不能撤回已发布版本 |

## 7. 时间线（建议）

| 阶段 | 内容 | 依赖 |
|---|---|---|
| D1 | 跑通 `npm run package`，产出可上传 zip | `03` 完成 |
| D1 | 检查 `webNavigation` 是否真用到；用不到就删 | 代码自查 |
| D2 | 写隐私政策页（官网加一页） | 你确认隐私措辞 |
| D3 | 视觉重构（S2）完成后拍商店截图 | S2 完成 |
| D4 | 提交审核 | 素材齐 |
| D5–D7 | 等审核 | — |

**关键路径**：不是审核速度，是**商店截图**——它必须等视觉定稿（S2），否则要重拍。

## 8. 不做

- 不做 Firefox 版（MV3 差异）
- 不做付费/订阅（扩展本身免费，钱在 GSC 实例那侧收）
- 不做自动更新公告页（首版不需要）
