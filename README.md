# 抖音网页版画质调节 · douyin-web-quality

[中文](#中文文档) · [English](#english) · [安装](#一键安装)

**把抖音网页版（douyin.com）的播放画质锁定在你选的档位：4K / 2K / 1080P / 720P / 540P。原生清晰度菜单里没有这一档时，用同步播放的视频层叠加上接口里的高码率画面。支持 Tampermonkey、Violentmonkey 与脚本猫 ScriptCat。**

![抖音网页版画质调节悬浮面板：4K / 2K / 1080P 档位与原生同步状态](assets/panel.png)

> 版本 `1.5.3`　·　许可证 GPL-3.0-only　·　适用 Tampermonkey / Violentmonkey / 脚本猫 ScriptCat　·　适用站点 douyin.com

---

# 中文文档

## 项目简介

抖音网页版播放器会根据账号状态、实验分组和设备能力决定每条视频能选到哪一档清晰度。有些视频明明带 4K / 2K 码率，页面上的清晰度菜单里却只有 1080P 甚至更低。

本脚本接管这个决策，做三件事：

1. 把你选的档位写进播放器启动时读取的位置，让它一开始就按这个档位取流；
2. 驱动网页自己的清晰度菜单切到目标档位；
3. 原生菜单里根本没有这一档时，用接口返回的高码率源，在原始视频上方叠一层同步播放的视频。

不转码、不做代理、不发外部请求。

## 功能介绍

| 功能 | 说明 |
| --- | --- |
| 画质档位锁定 | 超清 4K、超清 2K、高清 1080P、高清 720P、标清 540P、极速、智能、不干预，共 8 档 |
| 新视频自动应用 | 切视频、换页、播放器重建时自动重新套用当前档位 |
| 高画质兼容模式 | 声称更高的设备能力，改写限制高画质的实验开关 |
| 接口码率捕获 | 读页面自身请求返回的码率列表（分辨率、码率、编码、是否 HDR） |
| 原生菜单同步 | 自动找到网页自己的清晰度菜单并触发目标档位；缺档时退到可用最高档 |
| 叠加视频层兜底 | 原生菜单取不到目标档位时，用静音视频层承载接口高码率源，跟随进度、播放状态和速率 |
| 悬浮控制面板 | Shadow DOM 渲染，不污染页面样式；可拖拽、记忆位置 |
| 脚本管理器菜单 | 档位切换、功能开关、面板显隐、重新应用 |

## 支持的网站

| 域名 | 状态 |
| --- | --- |
| `douyin.com` | 支持 |
| `*.douyin.com`（如 `www.douyin.com`） | 支持 |
| `iesdouyin.com` / `*.iesdouyin.com` | 支持 |
| `creator.douyin.com`（创作者中心） | 明确排除，脚本不运行 |

脚本在页面顶部框架运行（`@noframes`），不注入内嵌 iframe。

## 支持的浏览器与脚本管理器

**浏览器**：Chromium 内核（Microsoft Edge、Google Chrome 及同内核国产浏览器）。脚本使用 `Shadow DOM`、`PointerEvent`、`unsafeWindow`，**未在 Firefox / Safari 上做过实际测试**。

| 管理器 | 状态 |
| --- | --- |
| Tampermonkey | 按 Tampermonkey 的 API 编写；**未在真实浏览器做安装验证** |
| Violentmonkey | 仅使用通用 API；**未在真实浏览器做安装验证** |
| 脚本猫 ScriptCat | 兼容 Tampermonkey 脚本格式；本脚本用到的 `GM_*` 接口脚本猫均有实现；**未在真实浏览器做安装验证** |

脚本用到的 4 个 `GM_*` API（`GM_getValue`、`GM_setValue`、`GM_registerMenuCommand`、`GM_unregisterMenuCommand`）是通用 userscript 接口，三家管理器都实现了；管理器不支持时自动降级为页面 `localStorage`。

## 安装前准备

1. 一个 Chromium 内核浏览器（Edge / Chrome）。
2. 已安装 Tampermonkey、Violentmonkey 或脚本猫 ScriptCat，并允许运行用户脚本。
3. 能访问 GitHub（打不开时自动更新也拿不到新版本）。

## 一键安装

把下面的地址粘贴到浏览器地址栏回车，脚本管理器会弹出安装页：

```
https://raw.githubusercontent.com/hsien926/douyin-web-quality/main/douyin-web-quality.user.js
```

也可以在管理器里新建脚本，把仓库中的 [`douyin-web-quality.user.js`](./douyin-web-quality.user.js) 全文粘贴保存。

需要离线安装包时，到 [Releases](https://github.com/hsien926/douyin-web-quality/releases) 下载对应版本的 `douyin-web-quality.user.js`。

## Tampermonkey 安装教程

1. 扩展商店安装 Tampermonkey，固定到工具栏。
2. 图标 →「管理面板」，确认扩展已启用。
3. 打开上面的安装地址。
4. 核对安装页显示的名称「抖音网页版画质调节」、版本 `1.5.3`、匹配站点 `douyin.com`，点「安装」。
5. 刷新已打开的抖音页面（脚本在 `document-start` 运行）。

## Violentmonkey 安装教程

1. 安装 Violentmonkey。
2. 打开同一个安装地址，Violentmonkey 会接管并显示安装确认页。
3. 点「安装」，刷新抖音页面。

没被接管时手动装：图标 →「新建脚本」→ 清空编辑区 → 粘贴脚本全文 → 保存（Ctrl+S）。

## 脚本猫 ScriptCat 安装教程

脚本猫（ScriptCat）是国产开源的用户脚本管理器（GitHub 6k+ star），直接执行 Tampermonkey 格式的 `.user.js`，本项目无需改脚本即可安装。

### 方式一：直接打开安装地址（推荐）

1. 安装脚本猫扩展：Chrome 应用商店 / Edge 加载项 / Firefox 附加组件 搜索「ScriptCat」或「脚本猫」，安装后打开一次扩展面板。
2. 打开安装地址（与上面一键安装同一个链接）：

   ```
   https://raw.githubusercontent.com/hsien926/douyin-web-quality/main/douyin-web-quality.user.js
   ```

3. 脚本猫会拦截 `.user.js` 并显示自己的安装页，核对名称「抖音网页版画质调节」与版本 `1.5.3`，点「安装」。
4. 刷新已打开的抖音页面（脚本在 `document-start` 运行）。

### 方式二：导入 URL

脚本猫面板 →「脚本列表」右上角「+」→「导入 URL」→ 粘贴同一个 raw 地址 → 确认。

### 方式三：粘贴安装

脚本猫面板 →「+」→「新建脚本」→ 清空编辑区 → 粘贴 [`douyin-web-quality.user.js`](./douyin-web-quality.user.js) 全文 → 保存。

### 安装后在脚本猫里怎么用

- 档位切换、开关、面板显隐这些命令，在脚本猫扩展面板的「脚本菜单」里，与 Tampermonkey 的菜单位置一致。
- 配置存在脚本猫自己的存储里，键名与 Tampermonkey 下相同（见[配置说明](#配置说明)），换管理器时设置不会自动带过去。
- 自动更新同样生效：脚本头部的 `@updateURL` / `@downloadURL` 指向 raw 地址，脚本猫按 `@version` 比对。

## 使用说明

安装后抖音左下角会出现一个带圆点的按钮，按钮上是当前档位（如 `1080P`）。

![抖音网页版画质调节实际效果：左下角悬浮面板显示 4K 已生效，右侧为网页原生清晰度菜单中的超清 4K 档位，面板显示实际画面 2160 x 3840](assets/panel-in-page.png)

- **点击**：展开/收起面板。
- **拖动**：移动位置，位置会记住。
- **选择档位**：立即尝试切换，面板下方显示实际画面尺寸与同步状态。
- **立即同步原生播放器**：手动触发一次原生菜单同步。
- **尝试解锁高画质**：控制设备能力伪装与实验配置改写（默认开）。
- **同步原生清晰度菜单**：控制自动点原生菜单（默认开）。
- **×**：隐藏面板，从管理器菜单恢复。

### 档位阈值

| 档位 | 目标 |
| --- | --- |
| 超清 4K | 短边 ≥ 1800 |
| 超清 2K | 短边 ≥ 1300 |
| 高清 1080P | 短边 ≥ 1000 |
| 高清 720P | 短边 ≥ 700 |
| 标清 540P | 短边 ≥ 500 |
| 极速 / 智能 / 不干预 | 交回播放器自身策略 |

优先用 H.264 / AV1 源，H.265（HEVC）排在后面——不少浏览器不能硬解 HEVC。只有 HEVC 的 4K 源时会提示「源为 H.265，当前浏览器不支持 HEVC」。

## 配置说明

配置通过 `GM_getValue` / `GM_setValue` 保存；不支持时退回页面 `localStorage`。共 5 个键：

| 键 | 默认值 | 含义 |
| --- | --- | --- |
| `douyin_quality_gear` | `1080` | 当前档位：`4k` `2k` `1080` `720` `540` `fast` `auto` `off` |
| `douyin_quality_unlock` | `true` | 高画质兼容模式 |
| `douyin_quality_native_sync` | `true` | 是否自动同步原生清晰度菜单 |
| `douyin_quality_visible` | `true` | 面板是否显示 |
| `douyin_quality_position` | 空 | 面板位置 `{left, top}` |

脚本还会向页面 `sessionStorage` 写入 `MANUAL_SWITCH`（抖音播放器本来就会读的键），选「不干预」时删除它。

## 权限说明

| 元数据 | 用途 |
| --- | --- |
| `@match douyin.com / *.douyin.com / iesdouyin.com / *.iesdouyin.com` | 仅在抖音站点运行 |
| `@exclude creator.douyin.com` | 创作者中心不需要画质控制 |
| `@grant GM_getValue` / `GM_setValue` | 保存 5 个配置项 |
| `@grant GM_registerMenuCommand` / `GM_unregisterMenuCommand` | 注册/刷新菜单命令 |
| `@grant unsafeWindow` | 需要页面真实的 `fetch`、`XMLHttpRequest`、`navigator` |
| `@run-at document-start` | 抢在播放器读取 `MANUAL_SWITCH` 之前 |
| `@noframes` | 只在顶层页面运行 |
| `@connect` / `@require` / `@resource` | **未声明**：无跨域请求、无远程资源 |

## 隐私与数据安全

- **没有网络请求**：不发 `fetch` / `XMLHttpRequest`，不加载远程资源，无统计上报。
- **读了什么**：页面自身发往 `/aweme/v1|v2/web/*`、`/aweme/detail/*` 的响应（提取码率列表），以及 `/service/2/abtest_config/` 的实验配置。码率信息只驻留页面内存，最多 30 条。
- **不碰什么**：不读 `document.cookie`、登录凭据、账号信息、观看记录。
- **对页面的改动**：写 `sessionStorage.MANUAL_SWITCH`；改写 `__tea_sdk_ab_version_` 开头的实验值；覆盖 `navigator.hardwareConcurrency` / `deviceMemory`；插入一个 Shadow DOM 面板。刷新即恢复。

## 常见问题

**Q：面板不见了？** 管理器菜单 →「显示画质悬浮面板」。

**Q：选了 4K 还是 1080P？** 看面板状态行：`已满足 4K` 表示已是 4K；`原生菜单：…；接口码率：…` 表示视频本身没有 4K 码率；HEVC 提示表示最高档只有 H.265，浏览器解不了。

**Q：为什么有的档位提示「登录即享」？** 带登录门控的选项会被跳过，不会被点击。要 4K 请先登录。

**Q：切换时画面黑一下？** 叠加层兜底会新建视频元素并隐藏原视频，换源瞬间有短暂过渡，属正常。

**Q：会自动更新吗？** 会，`@updateURL` / `@downloadURL` 指向本仓库 raw 地址，管理器按 `@version` 比对。

**Q：做过真机测试吗？** 本仓库没有附带自动化浏览器测试。截图是实际运行画面，但安装与功能需要你在自己的环境验收。

**Q：会不会被判异常？** 只操作本地播放器状态和页面请求返回值，不批量请求、不模拟账号操作。但这仍是对页面行为的改写，前端更新后可能失效。

## 更新记录

见 [CHANGELOG.md](./CHANGELOG.md)。当前版本 `1.5.3`。

## 反馈与问题提交

- Issue：<https://github.com/hsien926/douyin-web-quality/issues>
- 提交时请附：浏览器与版本、脚本管理器与版本、脚本版本号、面板状态文字、出问题视频链接（如方便）。

## 开源许可证

**GPL-3.0-only**，全文见 [LICENSE](./LICENSE)。

实现思路参考 [WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript)（同为 GPLv3）中关于抖音网页版画质的研究方向；本仓库为独立实现，未直接复制该项目源码。

使用本脚本即表示你了解：它通过改写页面行为解除画质限制，可能与抖音服务条款存在冲突，风险由使用者自行承担。

---

# English

**A Tampermonkey / Violentmonkey / ScriptCat userscript that locks the Douyin web player to your chosen quality — and falls back to a synced overlay video layer when the site's own quality menu has no such gear.**

## About

Douyin's web player (douyin.com) decides which quality gears each video gets, based on account state, A/B experiment buckets and reported device capability. Videos that actually carry 4K or 2K bitrates often only expose 1080P in the player's quality menu.

`douyin-web-quality` is a userscript that takes over that decision:

1. writes the chosen gear into the place the player reads at boot, so it requests that bitrate from the start;
2. drives the site's own quality menu to the target gear;
3. if the native menu has no such gear, plays the higher-bitrate stream returned by the page's own API in a synchronized overlay layer.

No transcoding, no proxying, no external requests.

## Features

- **8 quality gears** — 超清 4K, 超清 2K, 高清 1080P, 高清 720P, 标清 540P, 极速, 智能, 不干预 (off)
- **Auto re-apply** — every video switch, SPA navigation and player rebuild re-applies the gear
- **Unlock mode** — reports higher device capability and rewrites the A/B experiment flags that gate high quality
- **Bitrate capture** — reads the page's own video API responses (resolution, bitrate, codec, HDR) to know what a video really offers
- **Native menu sync** — locates Douyin's own quality menu and triggers the target option; degrades to the highest available gear
- **Overlay fallback** — a muted `<video>` layer carrying the high-bitrate stream, synced to the original by time, play state and rate
- **Draggable panel** — Shadow DOM UI, no page style pollution, position persisted
- **Manager commands** — gear switching, toggles, panel visibility, re-apply

## Supported sites

| Domain | Status |
| --- | --- |
| `douyin.com` | Supported |
| `*.douyin.com` (e.g. `www.douyin.com`) | Supported |
| `iesdouyin.com`, `*.iesdouyin.com` | Supported |
| `creator.douyin.com` | Excluded — script does not run |

Top frame only (`@noframes`).

## Browsers and managers

Chromium-based browsers (Microsoft Edge, Google Chrome and same-engine browsers). Uses Shadow DOM, PointerEvent and `unsafeWindow`; **no Firefox / Safari testing has been done**.

| Manager | Status |
| --- | --- |
| Tampermonkey | APIs used as intended; **not install-tested in a real browser** |
| Violentmonkey | Only generic APIs used; **not install-tested in a real browser** |
| ScriptCat (脚本猫) | Tampermonkey-compatible format; `GM_*` APIs used here are implemented in ScriptCat; **not install-tested in a real browser** |

The script uses four generic `GM_*` APIs (`GM_getValue`, `GM_setValue`, `GM_registerMenuCommand`, `GM_unregisterMenuCommand`) plus `unsafeWindow`. If a manager lacks them, configuration falls back to the page's `localStorage`.

## Installation

### Tampermonkey

1. Install Tampermonkey and pin it.
2. Open the install URL below — Tampermonkey opens the install page.
3. Verify name `抖音网页版画质调节`, version `1.5.3`, match `douyin.com`, then click **Install**.
4. Refresh any already-open Douyin tab (the script runs at `document-start`).

### Violentmonkey

1. Install Violentmonkey.
2. Open the same install URL; Violentmonkey takes over the install page.
3. Click **Install**, then refresh Douyin.

### ScriptCat (脚本猫)

ScriptCat executes Tampermonkey-format scripts, so the same `.user.js` installs as-is.

1. Install the ScriptCat extension (Chrome Web Store / Edge Add-ons / Firefox Add-ons) and open its dashboard once.
2. Open the install URL above. ScriptCat intercepts the `.user.js` and shows its own install page — check the script name and version `1.5.3`, then click **安装 (Install)**.
3. If interception does not fire, use ScriptCat's **导入 URL / Import URL** entry and paste the same raw URL.
4. Refresh Douyin. ScriptCat's menu commands appear in the extension popup, same place as Tampermonkey's.

Manual fallback for any of the three: create a new script, paste the full contents of [`douyin-web-quality.user.js`](./douyin-web-quality.user.js), save.

### Install URL

```
https://raw.githubusercontent.com/hsien926/douyin-web-quality/main/douyin-web-quality.user.js
```

Offline package: download `douyin-web-quality.user.js` from [Releases](https://github.com/hsien926/douyin-web-quality/releases).

## Usage

After install, a small pill appears at the bottom-left of Douyin:

- **click** — open the quality panel
- **drag** — move it, position is remembered
- **pick a gear** — applied immediately; the panel shows the real resolution and sync status
- **立即同步原生播放器** — force one native-menu sync pass
- **尝试解锁高画质** — device capability spoof + experiment rewrite (on by default)
- **同步原生清晰度菜单** — auto-drive the native menu (on by default)
- **×** — hide the panel; restore it from the userscript manager menu

Gear thresholds are by short edge: 4K ≥ 1800, 2K ≥ 1300, 1080P ≥ 1000, 720P ≥ 700, 540P ≥ 500. H.264 / AV1 sources are preferred over H.265 because many browsers cannot decode HEVC.

## Permissions

| Directive | Why |
| --- | --- |
| `@match` on `douyin.com`, `*.douyin.com`, `iesdouyin.com`, `*.iesdouyin.com` | Runs only on Douyin |
| `@exclude creator.douyin.com` | Creator Center needs no quality control |
| `GM_getValue` / `GM_setValue` | Stores the five config keys |
| `GM_registerMenuCommand` / `GM_unregisterMenuCommand` | Userscript manager menu commands |
| `unsafeWindow` | Must touch the page's real `fetch`, `XMLHttpRequest`, `navigator` |
| `@run-at document-start` | Douyin reads `MANUAL_SWITCH` before the player boots |
| `@noframes` | Top frame only |
| `@connect` / `@require` / `@resource` | **Not declared** — the script makes no cross-origin requests and loads no remote code |

## Privacy

- **No network requests** of its own: no `GM_xmlhttpRequest`, no remote JS/CSS, no telemetry.
- Reads only the page's own responses: `/aweme/v1|v2/web/*`, `/aweme/detail/*` (bitrate lists) and `/service/2/abtest_config/` (experiment flags). Bitrate data lives in page memory, capped at 30 entries.
- Does **not** read `document.cookie`, login credentials, account data or watch history.
- Page modifications: writes `sessionStorage.MANUAL_SWITCH`, rewrites `__tea_sdk_ab_version_*` values, overrides `navigator.hardwareConcurrency` / `deviceMemory`, injects one Shadow DOM panel. All revert on refresh.

## FAQ

**4K selected but still 1080P?** Check the panel status line: `已满足 4K` means it is 4K; `原生菜单：…；接口码率：…` means the video genuinely has no 4K bitrate; `H.265` warning means the only 4K source is HEVC and your browser cannot decode it.

**Options marked 登录即享?** Login-gated entries are skipped, not clicked. Log in for 4K.

**Short black flash on switch?** The overlay fallback creates a new video element and hides the original; a brief transition is expected.

**Panel disappeared?** Manager menu → `显示画质悬浮面板`.

**Does it auto-update?** Yes — `@updateURL` / `@downloadURL` point at this repo's raw URL and the manager compares `@version`.

**Browser compatibility tested?** No automated browser tests ship with this repo. The screenshots are real runs, but you should verify the install once on your own setup.

## License

GPL-3.0-only. See [LICENSE](./LICENSE).

Implementation direction was informed by [WhiteSevs/TamperMonkeyScript](https://github.com/WhiteSevs/TamperMonkeyScript) (also GPLv3). The code here is an independent implementation; no source files were copied, and the `@author` field credits that origin.

---

## 相关关键词 / Keywords

`抖音网页版画质` · `抖音 4K` · `抖音 清晰度` · `油猴脚本` · `Tampermonkey` · `Violentmonkey` · `脚本猫` · `ScriptCat` · `douyin userscript` · `douyin video quality` · `douyin 4K` · `douyin 2K` · `douyin quality enhancer` · `网页版画质调节` · `H.265 / HEVC 播放` · `video quality lock`

这些词只描述本项目实际做的事：在 douyin.com 网页版锁定清晰度档位。项目不提供视频下载、批量操作、去广告、账号管理或任何客户端（Android / iOS / PC 客户端）相关功能。
