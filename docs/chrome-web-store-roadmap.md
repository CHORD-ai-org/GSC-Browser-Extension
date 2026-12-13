# Chrome Web Store 上架 Roadmap（团队执行版 v1.1）

Status: `PROPOSED` — 2026-12-13 · Owner: 项目负责人
目标：把 `gsc-extension-1.0.0.zip` 以**公开条目**发布到 Chrome Web Store（下称 CWS），首版可用、可更新、不踩政策红线。
上游文档：`Sprint Plan/04-RELEASE-PLAN.md`（策略）· `Sprint Plan/03-PACKAGE-PLAN.md`（打包）· 本文是**团队排期与分工版**。

> v1.1 变更：① 关键事实按官方/公开资料核对并标注（见附录 B）② 新增「本周逐日执行表」③ 新增演示实例验收规格 ④ 新增审核问询英文回复模板 ⑤ 素材生产改为真实截图流程。

---

## 0. 一页结论

| 项 | 结论 |
|---|---|
| 距离可提交还差什么 | **4 件硬性物**：公网隐私政策页、1280×800 真实截图、440×280 宣传图、**审核员可用的演示实例** |
| 真正的关键路径 | **不是审核速度，是「审核员能不能验证功能」**——扩展不自带后端，装完默认连不上任何实例 |
| 费用 | US$5 一次性（账号级，不按插件收）；不含域名、演示服务器等自付成本 |
| 审核预期 | 新提交常见 1–3 个工作日；新开发者、敏感权限、说明含糊 → 人工复核，可能拉到数周 |
| 最可能被拒的两条 | ① 功能无法验证（can't determine functionality）② 权限理由与代码不符 |
| 建议提审窗口 | **2026-12-22 前**提，或跳过圣诞/元旦，**2027-01-05** 再提 |
| 团队投入 | 设计 3 人日 · 前端 3 人日 · 后端 5–8 人日（演示实例是最大块）· QA 2 人日 · 负责人 2 人日 |

**给团队的一句话**：扩展代码已经够上架了；卡住的是「商店素材 + 让审核员能跑起来」这两件非代码工作。

---

## 1. 现状盘点（2026-12-13 实查，不是估计）

### 1.1 已就绪

| 项 | 证据 | 备注 |
|---|---|---|
| MV3 包，无远程代码 | `dist/manifest.json` `manifest_version: 3`；bundle 全在包内 | 无 `eval`、无 CDN 脚本 |
| 可复现打包 | `npm run package` → `release/gsc-extension-1.0.0.zip`（14 文件 / 107.6 KB） | zip 根目录即 `manifest.json`，CWS 可直接读 |
| 版本号 | `1.0.0`（manifest 与 package.json 一致，脚本校验） | 首版起点，之后严格递增、不可回退 |
| 三语清单 | `public/_locales/{en,zh_CN,zh_TW}`；`name`/`description` 走 `__MSG_*__` | 商店卡片随浏览器语言 |
| 图标四尺寸 | `public/icons/{16,32,48,128}.png`，脚本按 IHDR 校尺寸 | 128 可直接作商店图标 |
| 权限最小化已做 | `<all_urls>` 在 `optional_host_permissions`，按站点运行时申请 | 决定了审核是「问一句」还是「深查」 |
| 质量门禁 | `npm run check` / `npm test`（68 条）/ `npm run build` 全绿 | 每次提审前必须重跑 |
| 隐私政策**文案** | `docs/privacy-policy.md` | 只差发布到公网 |
| 云端留档 | zip 已上传「我的资料」`/space/d/1G0DGGI3AZgCnGkVlL96N7` | 团队可直接下载，勿与 CWS 后台包混淆 |

### 1.2 未就绪（阻塞提审）

| # | 缺什么 | 当前状态 | 影响 |
|---|---|---|---|
| B1 | 隐私政策**公网 URL** | 只有本地 md，无域名页面 | 有 `tabs` / host permission ⇒ **强制**要求，缺了直接拒 |
| B2 | 商店截图 1280×800 | `docs/s2-*.png` 是 840×2500 的面板长图，还带外层圆角框 | 尺寸不符；CWS 要求 **方角 full-bleed** |
| B3 | 宣传图 440×280 | 无 | 官方要求**必须**提供一张 |
| B4 | **审核员可用环境** | 无 | 装完看到「GSC 未启动」，功能无法验证 = 头号拒审原因 |
| B5 | 开发者账号合规 | 未注册、未开 2SV、未声明确认发布者名/交易者身份 | 无 2SV **完全无法发布** |
| B6 | 权限理由按代码校正 | `04-RELEASE-PLAN.md` §4 里 `webNavigation` 写的是「检测整页加载」，代码实际是 `onCommitted` 抓 **SPA 站内跳转** | 理由与代码不符，属高风险项 |
| B7 | Listing 文案（三语） | 只有英文草稿 | 商店多语言条目为空会降低转化 |

---

## 2. 提交前必须先拍板的 5 个决策

> 这些不是技术问题，拖一天就多一天返工。建议 **12-16** 前定完，结论直接追加到本节下方。

| ID | 决策 | 选项 | 建议 | 决策人 |
|---|---|---|---|---|
| D1 | 发布账号类型 | 个人 / 企业（组发布者） | **企业**。个人账号的交易者信息（真实姓名、地址、电话）会**公开展示在每个条目底部** | 负责人 |
| D2 | 交易者身份（DSA） | Trader / Non-Trader | **Trader**（以公司名义发布 + GSC 是商业产品）。需公开法定名称/地址/电话，电话要 SMS OTP 验证 | 负责人 + 法务 |
| D3 | 审核员如何验证功能 | ① 公网演示实例 + 临时 PAT ② 只给测试说明 ③ 只给录屏 | **① + ③**；② 单独用会被判「无法验证」，③ 只能辅助 | 负责人 + 后端 |
| D4 | 名称与商标口径 | 保留 `GSC — Context Capture` / 改名 | **保留**，描述首段加免责声明：`GSC` 指自托管 Context Gateway，与 Google 无关 | 负责人 |
| D5 | 首版发布范围 | 公开 / unlisted 先灰度 | **先 unlisted 给 5–10 位真实用户**，跑 1 周无致命问题再转公开 | 负责人 |

**决策记录（待填）**

```
D1 = ?  D2 = ?  D3 = ?  D4 = ?  D5 = ?      决定日期：____  决策人：____
```

---

## 3. 阶段路线图

> 日期按「今天 = 2026-12-13（周六）」排。`Owner` 用角色不写人名，方便自领。

### G0 · 决策与账号（12-14 → 12-17，可与其它线并行）

| # | 任务 | Owner | 产出 | DoD |
|---|---|---|---|---|
| G0.1 | 注册开发者账号，付 $5 | 负责人 | 后台可登录 | 账号邮箱**长期可用**（注册后不可改） |
| G0.2 | 开 Google 账号 2SV | 负责人 | — | 后台「发布」按钮不再灰 |
| G0.3 | 设置发布者显示名 | 负责人 | — | 与品牌一致，之后不易改；多人协作可建**组发布者** |
| G0.4 | 完成 Trader 声明 + 电话 OTP | 负责人 | 核验通过 | 法定名称/地址/电话备好；**这些会公开** |
| G0.5 | 冻结 D1–D5 | 负责人 | §2 决策记录 | 五项都有结论 |

**风险提示**：新发布者默认只有 **2 个已上架名额**（2026-08-20 起）。别拿正式名额试包——测试用 draft / unlisted。

### G1 · 素材与法务（12-15 → 12-19）

| # | 任务 | Owner | 产出 | DoD |
|---|---|---|---|---|
| G1.1 | 隐私政策发布到 `gsc.chordai.it.com/privacy` | 前端/运维 | 公网 URL | **未登录可读**；内容与 zip 实际行为一致；含收集范围、用途、共享、保留期、删除方式 |
| G1.2 | 拍 5 张 1280×800 截图 | 设计 + QA | PNG ×5 | 真实数据、真实浏览器窗口、**方角 full-bleed**、无占位；每张只讲一件事 |
| G1.3 | 440×280 宣传图 | 设计 | PNG | 无透明通道、无小字（缩一半仍可读）、不放大段文字 |
| G1.4 | 128×128 商店图标复核 | 设计 | PNG | 96×96 图形 + 每边 16px 透明边；16px 下不糊 |
| G1.5 | 修正 `webNavigation` / `tabs` 理由文案 | 前端 | 文案进 §6 | 与 `src/background/index.ts` 实际调用一致 |
| G1.6 | 三语 Listing 定稿 | 运营 | 后台条目 | 名称 ≤45（上限 75）· 短描述 ≤132 · 详述首段写「需自备 GSC 实例」 |

**截图口径（给 QA，照做即可）**

1. 干净 Chrome profile → 加载 `dist/` → 设置里填**演示实例**地址 + PAT，确认顶部是「已连接」。
2. 窗口调到 **1280×800**，打开 side panel（Chrome 侧栏宽度拖到 ~380–400px）。
3. 访问一篇真实长文（不要 `example.com`），按场景逐张截，**整窗截图、不要带圆角卡片/设备框**。
4. 每张导出 PNG，核对 `1280×800`、四边无留白；文件名 `01-panel.png` … `05-settings.png`。
5. 五张叙事：① 面板全貌（当前页 + 捕获 + 已入库）② 划词/选区捕获 ③ Auto Mode 命中 ④ 离线队列 ⑤ 设置 + 语言切换。

> 也可以在 `chrome://extensions` 用 1280×800 的窗口对着真实页面截，不要求必须 macOS/Windows 同一台机器。

### G2 · 审核员演示环境（12-15 → 12-26）— **关键路径，最先启动**

| # | 任务 | Owner | 产出 | DoD |
|---|---|---|---|---|
| G2.1 | 起一个公网 GSC 演示实例 | 后端 | `https://demo.…` | 独立数据、每日清库；CORS 含 `chrome-extension://<发布ID>` |
| G2.2 | 发放**受限** PAT（`rw`，仅 demo 项目） | 后端 | 一次性 token | 可随时吊销；写明有效期至审核结束 |
| G2.3 | 「Test instructions」文本（英文） | 前端 | 后台字段文案 | 5 步内让审核员看到「已连接 → 捕获 → 已入库」 |
| G2.4 | 30–45 秒无剪辑录屏 | 设计 | YouTube unlisted 链接 | 覆盖三条路径：整页 / 划词 / 离线队列；链接必须匿名可看 |
| G2.5 | 自测：用**非开发机**按 G2.3 走一遍 | QA | 记录 | 每步有截图；任一步失败即回炉 |

**为什么这条最长**：审核员不会自建 GSC、不会配 CORS、不会签 PAT。没有 G2，装完就是一片「连接失败」——这是本次上架最大的单点风险。

**红线**：不要在正式包里塞「假成功」的 mock 模式糊弄审核。一旦被发现 = 隐瞒功能，账号级风险。演示实例必须是真实实例 + 真实数据流。

#### G2 验收规格（后端按此交付，无需再猜）

| 项 | 要求 |
|---|---|
| 可达性 | 公网 HTTPS，**未登录可访问**健康检查；无 IP 白名单、无 VPN |
| 数据 | 独立库（不要接生产库），预置 3 个 Context + 5 条真实条目 |
| 清理 | 每日 03:00 清空演示库；审核期间保留最后 24h 数据供复核 |
| CORS | `GSC_CORS_ORIGINS=chrome-extension://<CWS 发布后的扩展 ID>`；未发布前先用临时 unpacked ID 验证流程 |
| 账号 | 演示用 PAT：`scope=rw`、只属 demo project、有效期覆盖预计审核窗口 +7 天 |
| 可观测 | 保留 7 天访问日志，能回答「审核员到底调了哪些接口」 |
| 回滚 | 若实例挂了，Test instructions 里的地址要能 1 小时内换成备用实例 |

### G3 · Listing 与隐私问卷（12-19 → 12-24）

| # | 任务 | Owner | 产出 | DoD |
|---|---|---|---|---|
| G3.1 | 三语 Listing（en / zh_CN / zh_TW） | 运营 | 后台条目 | 名称 ≤45（上限 75）· 短描述 ≤132 · 详述首段即写「需自备 GSC 实例」 |
| G3.2 | 分类与标签 | 运营 | — | `Productivity`；标签不堆竞品词（违规） |
| G3.3 | 隐私问卷逐题作答（见 §5） | 前端 + 负责人 | 后台声明 | 与隐私政策、代码三方一致 |
| G3.4 | 逐权限理由（见 §6） | 前端 | 后台字段 | 每条都指向一个用户可见功能 |
| G3.5 | 单一用途声明 | 负责人 | 一句话 | 见 §5.1 |
| G3.6 | 内部预审（一人扮审核员） | QA | 问题清单 | 按 §10 checklist 全过 |

### G4 · 提审（12-22 或 2027-01-05）

| # | 任务 | Owner | 说明 |
|---|---|---|---|
| G4.1 | 上传 zip 到 draft | 负责人 | 2026-08 起上传即跑**自动安装测试**，先跑这一步，别等提审当天 |
| G4.2 | 填完所有字段后 **Submit for review** | 负责人 | 提交后「上传新包」会被锁，只能等结果 |
| G4.3 | 盯邮箱 | 负责人 | 审核通知只发注册邮箱；节假日无人值守 = 白等一周 |
| G4.4 | 问询响应 ≤24h | 前端 | 按 §8 模板答，别改代码改口径 |

**窗口判断**：12-22 前提，有机会节前过；否则**别在 12-24–01-02 之间提**，直接排 01-05，避免审核停在假期。

### G5 · 发布与上线后 30 天（审核通过后）

| # | 任务 | Owner | DoD |
|---|---|---|---|
| G5.1 | 先发 unlisted → 5–10 人试用 7 天 | 负责人 | 无 P0 问题 |
| G5.2 | 转公开 | 负责人 | 商店可搜到 |
| G5.3 | 建 1.0.x 修 bug 流程 | 前端 | 改 version → `npm run package` → 上传 → 审核（通常 1–2 天） |
| G5.4 | 留档上一个 zip | 负责人 | CWS **不能撤版**，只能向前发；`release/` 保留历史 zip |
| G5.5 | 用户反馈渠道 | 运营 | 商店支持邮箱 + 至少一个公开入口（GSC 文档页/README） |
| G5.6 | 30 天指标 | 负责人 | 安装数、卸载率、1–2 星评论归因、崩溃反馈（无遥测，靠自述） |

---

## 4. 依赖关系（谁等谁）

```
G0 账号 ──┬─→ G4 提审 ──→ G5 发布
          │      ↑   ↑
G3 Listing ┘      │   │
                  │   └── G2 演示环境（最长，先启动）
G1 素材 ──────────┘

G1.2 截图 必须等「视觉定稿 + 演示实例可用」（否则重拍两遍）
G2.3 测试说明 依赖 G2.1/G2.2
G3.3 隐私问卷 依赖 G1.1 隐私政策定稿
```

唯一不能并行的是：**G1.2 截图**要等 G2 的演示实例（截图里必须显示「已连接」和真实条目，不能是 mock）。

---

## 5. 隐私与单一用途口径

### 5.1 单一用途（Single purpose，一句话）

> Capture the page you are reading, a text selection, or a link into the GSC workspace that **you** host and configure — nothing else.

中文版：把当前网页、选中文字或链接，存进**你自己部署并配置的** GSC 工作区。

### 5.2 数据类型声明（Privacy practices 逐项）

| CWS 数据类别 | 是否勾选 | 口径 |
|---|---|---|
| Website content（网页正文/标题/URL） | **是** | 仅在用户点击捕获或 Auto Mode 命中白名单时读取；**只发往用户自填的 GSC 地址**，不经开发者服务器 |
| Authentication information（PAT） | **是** | 存 `chrome.storage.local`，仅作为 `Authorization: Bearer` 发往用户自填地址；不同步、不上传第三方 |
| Personally identifiable information | 否 | 不收集姓名/邮箱/账号 |
| Health / Financial / Location / Web history | 否 | 不读浏览历史、不采位置、只读当前标签页标题与 URL |

必勾承诺：

- **不向第三方出售或转让用户数据**（Limited Use 合规）
- **不将数据用于与扩展单一用途无关的目的**
- **不用于判定信用、贷款或广告定向**

**最容易翻车的一句**：把「数据发往用户自己的服务器」说成「不传输任何数据」。审核员看得懂——照实写「transmitted only to the endpoint the user configures」反而更快过。

---

## 6. 逐权限理由（英文，直接粘贴到后台）

> `webNavigation` 与 `tabs` 已按**实际代码**校正，`04-RELEASE-PLAN.md` §4 里的旧文案请作废。

| 权限 | 理由（English） |
|---|---|
| `sidePanel` | The entire UI is a side panel opened from the toolbar icon; the extension has no popup. |
| `storage` | Persists the user's GSC endpoint, access token, language, and capture history locally via `chrome.storage.local`. Nothing is sent to the developer. |
| `tabs` | Reads the **active tab's** title, URL and favicon so the panel can show which page the user is about to capture, and so captures can be attributed to the right URL. The extension never enumerates other tabs or browsing history. |
| `scripting` | Injects the bundled readability extractor into the current tab **only after the user explicitly clicks capture** (or when Auto Mode's allow-list matches that exact host). No script runs on page load. |
| `webNavigation` | Detects main-frame commits, including in-page (SPA) navigations that `tabs.onUpdated` does not report, so Auto Mode sees the new URL on hosts the user has explicitly allowed. `frameId !== 0` events are ignored. |
| `<all_urls>`（optional host access） | Declared as **optional** and requested **one origin at a time** at the moment the user captures a page or adds a host to Auto Mode. The extension cannot know which sites a user needs, and the developer never receives the list. |

**写理由的三条硬规则**：

1. 每条必须点名一个**用户可见功能**（不要写「for better experience」）。
2. 理由里的行为必须能在包里找到对应调用。
3. 宽权限必须解释**为什么不能更窄**（这里：`<all_urls>` 是运行时按站点申请，不是装机即得）。

**提交前自查命令**（在仓库根跑，逐项对照 §6）：

```bash
grep -rn "sidePanel\|storage\.\|tabs\.\|scripting\.\|webNavigation\." src/ | grep -v test | cut -d: -f1 | sort -u
```

---

## 7. 审核问询回复模板（英文，直接改地址/日期用）

**Q: Why does the extension request host permissions for all sites?**

> GSC is self-hosted by the user, so no fixed host list exists. The manifest declares `<all_urls>` only under `optional_host_permissions`; the extension requests a single origin at the moment the user captures that page or adds that host to Auto Mode (`chrome.permissions.request`, see `src/lib/permissions.ts`). Nothing is requested at install time, and the developer never receives the list of origins a user granted.

**Q: How can we verify the extension works?**

> Use the demo instance and reviewer token in Test instructions: (1) paste the API base and token in Settings → the header shows "Online"; (2) open any long article → press Capture Page to GSC → the Recent Captures row shows "Saved" with a green dot; (3) select a sentence → switch to Selection → capture → same result; (4) disconnect the network → capture → the row shows "Queued offline"; reconnect to flush. The 45-second recording covers the same four steps.

**Q: Is any user data sent to the developer or a third party?**

> No. The only outbound request is to the GSC endpoint the user typed into Settings; the token is stored locally and sent as an `Authorization: Bearer` header to that endpoint. There is no analytics, telemetry, or remote config. See the privacy policy URL in the listing.

**Q: Why `webNavigation` in addition to `tabs`?**

> `tabs.onUpdated` misses same-document (SPA) navigations, so Auto Mode would keep watching the old URL on an allowed host. `webNavigation.onCommitted` with `frameId === 0` covers those. Sub-frame events are ignored.

---

## 8. 风险登记册

| # | 风险 | 概率 | 影响 | 触发信号 | 预案 | Owner |
|---|---|---|---|---|---|---|
| R1 | 审核员无法验证功能 → 拒 | **高** | 阻塞 | 拒审文案含 "functionality could not be determined" | G2 演示实例 + 录屏 + 测试说明；提交前用干净机器自测 | 后端 + QA |
| R2 | 权限理由与代码不符 | 中 | 退回重写 | 问询「justify permissions」 | §6 文案；提交前跑 §6 自查命令 | 前端 |
| R3 | 隐私政策与行为不一致 | 中 | 拒/下架风险 | 问询数据用途 | 政策逐条对齐 §5.2；`docs/privacy-policy.md` 已是底稿 | 负责人 |
| R4 | 名称含 "GSC" 被判误导（与 Google Search Console 混淆） | 中 | 拒或要求改名 | 拒审文案含 "misleading" | 描述首段声明「self-hosted, not affiliated with Google」；备用名 `Context Capture` | 负责人 |
| R5 | 截图/宣传图不合规 | 中 | 退回 | 后台图片状态「已拒绝」 | 按 §3 G1.2 规格重拍；方角 full-bleed | 设计 |
| R6 | 交易者核验卡住（电话/OTP） | 中 | 阻塞发布 | 后台报错或长期 pending | 提前备可收短信的号码；核验只由发起账号完成 | 负责人 |
| R7 | 节假日审核停摆 | 高 | 延期 1–2 周 | 提交后 >5 工作日无动静 | 避开 12-24–01-02 提交 | 负责人 |
| R8 | 上架后「装完就报错」的差评 | 中 | 口碑 | 1 星评论提到连接失败 | 详述首段写「需自备实例」+ 设置页引导；unlisted 灰度验证 | 运营 |
| R9 | 首版名额被测试包占用 | 低 | 阻塞 | 后台提示达上限 | 只用 draft/unlisted 测试 | 负责人 |
| R10 | 演示实例被审核流量打挂 | 低 | 阻塞 | 实例 5xx / 超时 | 独立小机器 + 健康检查 + 备用实例地址 | 后端 |

---

## 9. 本周逐日执行表（12-15 周一 → 12-19 周五）

> 给团队照着开站会用的最小版本。每天 10 分钟同步：昨天做了什么 / 今天做什么 / 卡在哪。

| 日期 | 负责人 | 设计 | 前端 | 后端 | QA / 运营 |
|---|---|---|---|---|---|
| 12-15 一 | 注册账号、付 $5、开 2SV | 收集视觉基准，定截图叙事 | 校正 §6 权限理由 | **启动演示实例**（G2.1） | 运营起草三语 Listing |
| 12-16 二 | 冻结 D1–D5，定发布者名 | 截第一版 5 张构图 | 隐私政策页上线（G1.1） | PAT 发放 + CORS（G2.2） | 隐私问卷逐题预填 |
| 12-17 三 | Trader 声明 + OTP | 出 440×280 宣传图 | Test instructions 文案（G2.3） | 清库任务 + 日志（G2 验收） | QA 用干净机器自测 |
| 12-18 四 | 组发布者/协作权限 | 重拍正式 1280×800 ×5 | 三语界面逐屏走查 | 备用实例 + 健康检查 | 内部预审（扮审核员） |
| 12-19 五 | 全量 checklist 过一遍 | 图标 16px 复核 | 修预审问题 | 演练「实例挂掉」预案 | 录屏 45s 定稿 |

**周五出口条件**：§10 checklist 的「代码与包 / 账号 / 素材 / 后台字段」四组全绿，才允许 12-22 提审；否则顺延到 01-05。

---

## 10. 提审前 Checklist（逐项打勾，缺一不提）

**代码与包**

- [ ] `npm run package` 全绿（tsc 0 错 · 68 tests · zip 校验含三语长度）
- [ ] zip 根目录是 `manifest.json`（不是 `dist/`）
- [ ] `manifest.version` = `1.0.0`，且高于线上任何版本
- [ ] 包内无 sourcemap、无 `eval`、无远程脚本
- [ ] `minimum_chrome_version` 存在（114）
- [ ] 干净 profile 用「加载已解压」跑通：连接 → 整页捕获 → 划词 → 离线队列 → 切语言
- [ ] 三语界面逐屏检查（`zh-CN` / `zh-TW` / `en-US`），无漏翻、无截断

**账号**

- [ ] 2SV 已开 · 邮箱已验证且长期可收
- [ ] 发布者显示名已定
- [ ] Trader 声明 + 电话 OTP 完成
- [ ] 知道首版只有 2 个上架名额

**素材**

- [ ] 隐私政策公网 URL，未登录可读
- [ ] 截图 5 张：1280×800、方角、真实数据、无占位
- [ ] 宣传图 440×280，无透明通道
- [ ] 图标 128×128（96 图形 + 16px 边距）

**后台字段**

- [ ] 单一用途一句话
- [ ] 每条权限理由（§6），与代码一致
- [ ] 隐私问卷逐项（§5.2），勾 Limited Use 承诺
- [ ] 三语 Listing，短描述 ≤132
- [ ] **Test instructions** 含演示实例地址、临时 PAT、有效期、5 步验证路径
- [ ] 录屏链接可匿名访问

**提审当天**

- [ ] 上传后先看自动安装测试是否报错
- [ ] 提交时间避开节假日窗口
- [ ] 提交后不改包（按钮会锁），有改动等结果出来提新版本

---

## 11. 团队分工（RACI 简版）

| 工作流 | 负责 | 协作 | 被通知 |
|---|---|---|---|
| 账号与交易者合规 | 负责人 | 法务 | 全员 |
| 隐私政策与数据口径 | 负责人 | 前端、法务 | 运营 |
| 演示实例 + PAT | 后端 | 运维 | QA、前端 |
| 商店素材（截图/宣传图/图标） | 设计 | QA、前端 | 运营 |
| Listing 三语与 SEO | 运营 | 前端 | 负责人 |
| 权限理由与问卷 | 前端 | 负责人 | QA |
| 提审与问询响应 | 负责人 | 前端 | 全员 |
| 上线后监控与迭代 | 运营 | 前端 | 负责人 |

**并行建议**：G0/G1 由负责人 + 设计 + 前端推；G2 单独拉一条后端线，**今天就能开工**，不要等素材。

---

## 12. 明确不做（首版）

- 不做 Firefox / Edge 版（MV3 与权限模型有差异，等 Chrome 版稳定）
- 不做自动发布 CI（CWS 首发手动上传更可控）
- 不做付费/订阅（商店支付已关停，钱在 GSC 实例侧收）
- **不做「审核专用 mock 模式」**——假成功会变成账号级风险
- 不做截图美化到失真（CWS 明令禁止占位与不实展示）

---

## 附录 A · 素材规格速查（以后台当天显示为准）

| 素材 | 规格 | 硬性要求 |
|---|---|---|
| 商店图标 | 128×128 PNG | 96×96 图形 + 每边 16px 透明 |
| 截图 | 1280×800（或 640×400）PNG/JPEG | 1–5 张；**方角、full-bleed、真实体验** |
| 小宣传图 | 440×280 | **必须提供**；不得带透明通道 |
| 大宣传图 | 920×680 | 可选 |
| 跑马灯 | 1400×560 | 可选，首页精选位，不可本地化 |
| 名称 | ≤75 字符（建议 ≤45） | 禁堆关键词/竞品名 |
| 短描述 | ≤132 字符 | 搜索权重最高 |
| 详细描述 | ≤16,384 字符 | 首段写「需自备 GSC 实例」 |
| 隐私政策 | 公网 URL | 未登录可读；与包行为一致 |

## 附录 B · 事实核对（2026-12-13 查证，提审当天请再核一次）

| 事实 | 状态 | 依据 |
|---|---|---|
| 注册费 US$5，一次性、账号级 | 已核对 | 官方注册说明 + 多份 2026 指南 |
| 发布必须开 2SV | 已核对 | 官方要求（2021 起，2026 仍执行） |
| 新发布者默认 2 个已上架名额（2026-08-20 起） | 已核对 | 第三方指南与开发者社区 |
| 上传到 draft 会跑自动安装测试（2026-08 起） | 已核对 | 同上 |
| 截图 1280×800 或 640×400，1–5 张，方角 full-bleed | 已核对 | 官方图片指南 |
| 小宣传图 440×280 **必需**，不得透明 | 已核对 | 官方图片指南 |
| 图标 128×128（96 图形 + 16 边距） | 已核对 | 官方图片指南 |
| Trader 声明与公开联系方式（DSA） | 已核对 | 官方后台流程 |
| 审核 1–3 个工作日常见，可能数周 | 已核对（区间） | 官方口径 + 社区实测 |
| MV2 新提交已不受理 | 已核对（不写具体日期） | 2026 政策 |
| 「组发布者」可免邀请成员（2026-04 起） | 部分核对 | 第三方指南，后台以实际为准 |

> 结论：本文的排期假设成立；唯一无法提前确认的是**审核时长**与**Trader 核验耗时**，两者都排了缓冲。

---

## 附录 C · 一页交接（给第一次接手的人）

1. 包在哪：`release/gsc-extension-1.0.0.zip`（云端副本 `/space/d/1G0DGGI3AZgCnGkVlL96N7`）。
2. 先做什么：G2（演示实例）今天启动；其余按 §3 排期。
3. 谁能卡住谁：没有 G2，截图（G1.2）拍不了 → 提审（G4）不能提。
4. 最容易被拒：功能无法验证、权限理由与代码不符（§6/§7 已备好口径）。
5. 提审窗口：12-22 前，或 2027-01-05；节假日别提。
