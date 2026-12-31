<p align="center">
  <img src="docs/images/banner.svg" width="100%" alt="Nookmark · Your world, bookmarked.">
</p>

<div align="center">

**收藏你的世界，从新标签页开始。**

把浏览器书签变成一张可以搜索、整理和个性化的工作台。

[简体中文](README.md) · [English](README.en.md)

[![Release](https://img.shields.io/github/v/release/QuasarG/nookmark?style=flat-square&color=a76139&label=release)](https://github.com/QuasarG/nookmark/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-73855f?style=flat-square)](manifest.json)
[![Desktop Chrome and Edge](https://img.shields.io/badge/Browser-Chrome%20%26%20Edge-577c86?style=flat-square)](#快速安装)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-c09846?style=flat-square&logo=javascript&logoColor=white)](extension/newtab.js)
[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-927594?style=flat-square)](LICENSE)

<a href="https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho"><img src="docs/images/install-edge.svg" width="255" alt="Microsoft Edge 扩展商店安装"></a>
&nbsp;
<a href="https://github.com/QuasarG/nookmark/releases/latest"><img src="docs/images/install-releases.svg" width="255" alt="Chrome · GitHub Releases 下载 CRX 或 ZIP"></a>

[快速安装](#快速安装) · [功能地图](#功能地图) · [使用指南](#使用指南) · [隐私与权限](#隐私与权限) · [反馈问题](https://github.com/QuasarG/nookmark/issues)

</div>

## 让每个新标签页都是你的书签工作台

Nookmark 是面向桌面 Chrome 和 Microsoft Edge 的新标签页扩展。它直接使用浏览器内已有的书签，不需要建立另一套收藏：文件夹变成轻盈的卡片、常用链接随手可达，还可以自由调整颜色、壁纸与布局。

![Nookmark 中文界面真实演示](docs/images/preview-zh.png)

> 界面截图来自实际运行的演示书签，不包含个人书签或账户数据。

<table>
<tr>
<td width="50%" valign="top"><strong>找到链接</strong><br>即时搜索、方向键导航、置顶与近 7 天 Top 5。</td>
<td width="50%" valign="top"><strong>快速开始</strong><br>按住空格唤起快捷环，按住 Shift 一笔连开，手动保存常用工作场景。</td>
</tr>
<tr>
<td valign="top"><strong>整理而不丢失</strong><br>编辑移动、重复检查、月度清理建议及可选 AI 分类。</td>
<td valign="top"><strong>属于自己的布局</strong><br>拖拽、自动排布、布局地图、按显示器保存及四套配色。</td>
</tr>
</table>

<details>
<summary>查看英文界面 · English preview</summary>

![Nookmark English preview](docs/images/preview-en.png)

</details>

## 快速安装

| 浏览器 | 推荐方式 |
| :-- | :-- |
| <img src="docs/images/edge-logo.svg" width="20" height="20" alt=""> **Microsoft Edge** | [在 Edge Add-ons 安装](https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho)。已在商店上架，商店版本与 GitHub Release 可能不同。 |
| <img src="docs/images/chrome-logo.svg" width="20" height="20" alt=""> **Google Chrome** | 暂未上架 Chrome 网上应用店。[GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest) 提供签名 CRX（推荐）和 ZIP 两种安装包；CRX 安装受限时使用 ZIP。 |
| **其他 Chromium 浏览器** | 可尝试相同 ZIP 加载方式，未逐一验证兼容性。 |

### 方式一 · 签名 CRX（推荐）

[GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest) **提供签名 CRX 安装包**（如 `nookmark-2.4.4.crx`），无需解压。

1. 下载 CRX，打开 `chrome://extensions`（Edge 为 `edge://extensions`）。
2. 开启开发者模式，将 CRX 拖入扩展管理页面；若浏览器允许安装，确认添加即可。
3. 打开新标签页，开始使用 Nookmark。

普通 Windows / macOS Chrome 会限制商店外 CRX 安装。如果浏览器不允许添加，请直接使用下面的 ZIP 方式，不需要关闭安全保护。详见 [Chrome 官方分发说明](https://developer.chrome.com/docs/extensions/how-to/distribute)。

### 方式二 · 手动加载 ZIP（备选）

1. 在 [GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest) 的 **Assets（资源）** 中下载扩展 ZIP（如 `nookmark-2.4.4.zip`，**不是** Source code ZIP），解压到长期保留的文件夹。
2. 打开 `chrome://extensions`（Edge 为 `edge://extensions`），开启 **开发者模式**，点击 **加载已解压的扩展程序**。
3. 选择包含 `manifest.json` 的文件夹，打开新标签页。若出现新标签页更改提示，选择保留更改即可。

无需 Node.js、API Key 或 Nookmark 账号；只有使用 AI 整理时才需要配置自己的模型服务。详见 [Edge 官方手动安装说明](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)。

### 更新与迁移

- **Edge 商店版：** 通过 Edge 的扩展更新机制获取商店已发布版本。
- **手动 ZIP / CRX：** 无 Nookmark 自建自动更新服务。下载新版，ZIP 用户替换原目录内的文件后点击「重新加载」，CRX 用户在支持的环境中安装新版签名包。
- 不要先卸载旧扩展。移除扩展可能清除本地偏好与壁纸；商店、解压版与 CRX 的扩展 ID 也可能不同，其本地设置不会自动互通。
- Release 同时提供 `SHA256SUMS.txt`，可用 `sha256sum -c --ignore-missing SHA256SUMS.txt` 核对下载文件（需先下载校验清单及相应文件）。

## 功能地图

| 功能 | 你可以做什么 |
| :-- | :-- |
| **卡片书签** | 按文件夹浏览书签，展开子文件夹，记住折叠状态；隐藏暂时不用的文件夹 |
| **快捷环** | 按住空格或长按页面空白处，让常用书签来到手边。粘贴报错、文字、网址或图片，可以切换到相应工具 |
| **一笔连开** | 按住 Shift 划过多个书签，按顺序打开或手动存成场景 |
| **即时搜索** | 方向键选择建议，回车打开。结果每批显示 60 条，点击「显示更多书签」继续查看。无匹配时回车搜索网页 |
| **网页搜索** | Google、Bing、百度、DuckDuckGo、搜狗、360 搜索；提示中展示对应引擎图标 |
| **置顶与 Top 5** | 把重要链接放进固定区域，查看从本页面点击的近 7 天 Top 5 |
| **右键菜单** | 页面、链接、文件夹和搜索框都有对应菜单；支持打开、复制、置顶、编辑和移动等操作 |
| **整理书签** | 修改名称、网址或移动到文件夹（包括空文件夹），直接更新当前浏览器的书签 |
| **AI 整理** | 用自选模型根据书签标题、标签和域名推荐文件夹。可先预览再批量移动，也可为新收藏开启自动整理 |
| **书签新陈代谢** | 每月从本机点击记录中挑选至多 10 条少用书签。可打开核对、保留或移入待清理。无需模型 |
| **重复检查** | 按完整网址查看重复副本及路径，删除需确认，并提供 8 秒撤销 |
| **自动排布** | 按卡片实测宽高排列，尽量缩短整页并填补空位。较高的卡片自动跨列，每种显示器和窗口尺寸分别记住调整结果 |
| **布局地图** | 点击卡片标题，点另一张卡片互换，点 ＋ 插入空位。支持设置主卡、调整宽度、多步撤销和重做 |
| **卡片大小** | 横向拖动卡片左侧或右侧的把手按整列调宽，每次按方向键调整一列，双击把手或按回车恢复自动宽度。书签直接显示，高度随内容计算，上限为 480px，超出的内容在卡片内滚动 |
| **拖拽排序** | 按住卡片标题拖动，宽卡片整体移动，松手时吸附到卡片之间的空隙，周围卡片自动让位。布局按显示器和窗口尺寸在本地记住，保存后可撤销 |
| **背景与配色** | 上传本地壁纸，或选择纯色/渐变；调整亮度、模糊、遮罩和背景位置 |
| **首页布局** | 开关侧栏模块、调整模块顺序，切换卡片密度和透明度 |
| **双语与主题** | 中文 / English、浅色 / 深色 / 跟随系统，时钟与秒数可配置 |

**编辑、移动、删除书签和应用 AI 整理方案都会更改当前浏览器的真实书签。** 如需备份，请先从浏览器的书签管理器导出书签。调整卡片位置、置顶链接和点击统计不会改变浏览器书签栏的顺序。

## 使用指南

### 01 / 找到链接 · Find a bookmark

| 中文模式 | English mode |
| :-- | :-- |
| 输入 `GitHub` → `↓` / `↑` 选择结果 → `Enter` 打开 | Type `GitHub` → select with `↓` / `↑` → press `Enter` |
| 输入没有匹配的关键词 → 提示显示默认引擎图标 → `Enter` 搜索网页 | Type an unmatched query → see your engine's icon → press `Enter` to search the web |
| `Esc` 收起搜索建议 | Press `Esc` to dismiss suggestions |

**例子：** 默认引擎选 Google，输入 `明天的天气`，没有书签匹配时，回车即可使用 Google 搜索。

*Example: choose Bing, type `weather tomorrow`, and press Enter when no bookmark matches.*

### 02 / 留住重要链接 · Keep essentials close

**中文：** 右键 `GitHub` →「置顶链接」。它会出现在侧栏置顶区域；再次右键可以取消置顶。

**English:** Right-click `GitHub` → **Pin link**. It appears in the pinned section; right-click again to unpin.

### 03 / 整理收藏 · Tidy your collection

右键书签可编辑、移动或选择「删除书签」。键盘聚焦书签后按 `Delete` 也会打开确认框。确认后只删除选中的那条，可在 8 秒内点「撤销」恢复到原目录和位置。浏览器会为恢复的书签分配新 ID 和收藏时间。拖动卡片标题可以调整页面顺序。

Right-click a bookmark to edit, move or delete it. Pressing `Delete` on a focused bookmark also opens the confirmation dialog. Undo within 8 seconds to restore the link at its original position. Drag a card header to reorder the page.

### 04 / 打造自己的首页 · Make it yours

**中文：** 设置 →「背景与配色」→ 上传本地图片 → 调整遮罩与模糊 → 选择青苔配色和半透明卡片。

**English:** Settings → **Background & Palette** → upload an image → adjust overlay and blur → choose a palette and translucent cards.

### 05 / 布局地图 · Layout map

在「全部内容」点 **布局地图**，或直接点文件夹标题选中它。比如下图中，「学习」已设为两列主卡。「聊天助手」处于选中状态，此时点「平台控制台」就能互换。两张卡片原本宽度不同时，各自会沿用目标位置的宽度。

![布局地图中已选中聊天助手，准备与平台控制台互换](docs/images/layout-map-zh.png)

- 点 **＋** 插入指定位置。书签栏的散书签固定在左上角。单列窗口中可以选「移到最前」，将文件夹放在散书签下方。
- 用 **自动排布** 重新排列整页，或只为选中的卡片指定列数。按 `Ctrl/⌘ + Z` 撤销，配合 `Shift` 重做。
- 点 **应用布局** 才会保存。按 `Esc` 放弃草稿。布局地图只改变当前显示器、窗口尺寸和密度下的卡片位置，不改变侧栏和浏览器书签顺序。切换窗口尺寸会退出编辑。
- 也可以在首页直接拖动标题，虚线框显示松手落点。拖动中按 `Esc` 可取消。

### 06 / 快捷环与一笔连开 · Orbit & Trace

将项目下载到本地后，用浏览器打开 `extension/newtab.html?demo=orbit` 即可试用示例报错。也可以打开本地 `extension/newtab.html`，点击 **快捷环 → 试试一段报错**。演示只使用样例书签。已安装扩展时，请先点击页面空白处，把键盘焦点从浏览器地址栏移回页面。

![划过 ChatGPT、GitHub 和 Stack Overflow 后，在底部核对发送目标](docs/images/orbit-example.png)

- **打开一个网站**　按住空格，移动到目标上松开。停留片刻会在中间展开同组书签。松在空白处或按 Esc 退出。屏幕较小时改用两列按钮。
- **处理一段内容**　在页面空白处粘贴或拖入文字、链接或图片。文字会在本地按规则识别。按住空格划过多个工具，或分别点击，再核对底部网站并确认。可把文字直接拖到支持的书签上预选工具。原有搜索框内仍按普通粘贴处理。
- **保存工作场景**　按 Esc 回到首页，按住 Shift 划过多个网页书签。松手后点「存为场景」。也可以点「一笔连开」再逐个点选。点底部条目可取消单个选择。打开「快捷环 → 我的场景」即可改名或移除。每组最多 8 个网址，最多 24 组。
- **处理图片**　支持 PNG、JPEG、WebP，最多 20 MB 和 2500 万像素。可导出 WebP 或 JPG、复制 PNG、提取主色和尺寸，均在本机完成。

### 07 / AI 整理 · AI organizer

在已安装的扩展侧栏打开 **AI 整理 → 接口设置**，填写兼容 OpenAI Chat Completions 的 Base URL、模型名称和 API Key。**测试连接**只发固定短句，不发送书签，也不保存设置。测试通过后点 **保存设置**。本地演示只用预设建议，不接收密钥。

![AI 整理本地演示，预览建议路径后再核对](docs/images/organizer-demo.png)

> 上图为本地演示预设建议，并非实际模型调用结果。

- **全量整理**　选择分析范围，核对接口和书签数量后点「生成方案」。可在预览中逐项修改目标路径，最多四级子文件夹。勾选要移动的书签，再次确认后才会执行。
- **新收藏**　「自动整理新收藏」默认关闭。在接口设置中开启并保存后，扩展会等待约 30 秒再分析新收藏。模型给出的置信度达到 90% 且有明确目标时，扩展可自动建文件夹并移动书签。其余建议留待确认。下次打开新标签页可查看提示和撤销。
- **整理历史**　移动记录在本机保留 30 天，可逐项或按批次撤销。撤销后，整理过程中创建的空文件夹会保留。

### 08 / 书签新陈代谢

有候选书签时，每个自然月在一个新标签页上显示一次提醒。可在 **设置 → 书签新陈代谢 → 查看本月建议** 重新打开，也可以关闭每月提醒。只在本机计算，不调用 AI，不读取浏览历史。

每批最多 10 条，优先显示点击次数少、收藏时间早的书签。入选条件是收藏超过 90 天，通过 Nookmark 打开的累计记录不超过 2 次，近 30 天未记录点击。旧版记录可能不完整，没有任何点击记录时不会推送。书签栏直属链接、已置顶、隐藏、受管理、已保留及「历史归档」「待清理」中的书签不参与。

「打开」仅供核对。「保留」会让这条书签退出以后的推荐。勾选并点击「移入待清理」后，扩展会移动所选的真实书签，可立即撤销或在 **AI 整理 → 整理历史** 中于 30 天内撤销，无需配置模型。该功能不会删除书签。

## 🎨 设计语言

**像一页被认真整理过的纸，而不是一排拥挤的入口。**

| 元素 | 设计选择 |
| :-- | :-- |
| **标识** | 暖棕色封面、书签切口与圆点，呼应「收藏」和「起点」 |
| **色彩** | 暖纸面底色，暖纸 / 青苔 / 海蓝 / 玫瑰四组配色，搭配柔和边框 |
| **字体** | 未来荧黑 ExtraBold 用于时钟和主标题。思源黑体 Medium 区分文件夹，Regular 用于书签。舒适模式 14px，紧凑模式 13px |
| **结构** | 左侧导航 + 居中搜索 + 瀑布流卡片，让分类与内容各就其位 |
| **动效** | 渐变菜单、拖拽弹簧反馈、时钟滚动，并适配减少动态效果偏好 |
| **个性化** | 纯色、晨光 / 林间 / 暮色渐变、本地壁纸与透明卡片 |

Logo 为项目内的 [SVG 标识](extension/assets/logo.svg)，文档横幅位于 [docs/images/banner.svg](docs/images/banner.svg)。样例图均由实际页面使用演示书签生成；页首横幅为品牌插图。

## 隐私与权限

Nookmark 无需账号，没有独立书签服务器，也没有项目方的统计埋点。壁纸、布局等由扩展保存在本机；书签和部分偏好可能按浏览器自身设置同步。详见 [Edge 隐私政策](docs/EDGE-PRIVACY.md)。

**AI 整理**直接请求你指定的接口，可能产生费用。生成方案或自动整理新收藏时，扩展会发送书签标题、域名、标题中的标签（如 `#设计`、`【开发】`）及文件夹名，范围可能包括已隐藏的文件夹。不会将网址路径、查询参数、片段或网页正文作为单独字段发送；书签标题、标签及文件夹名仍可能包含敏感信息。请确认服务商可信，并核对整理范围后再授权。

**书签新陈代谢**在本机保留本月候选、保留决定及网址最近一次点击的时间，超过 30 天的点击时间会在下次处理时清理。关闭提醒后，仍会统计本机点击，方便手动查看。

快捷环不主动读取剪贴板。确认传递后，内容可能出现在目标网址和浏览记录中。发送前请自行检查隐私信息。第三方网站是否自动填入问题取决于该站的支持情况。若预览页的多标签被拦截，可逐个点击保留的链接。

场景由你手动保存，网址保存在本机。快捷环根据近 7 天内通过本页打开书签的记录为常用书签排序，最多保留 160 次，过期记录在下次写入时清理。粘贴的原文和工具生成的查询不会加入这份记录。

| 内容 / 权限 | 用途 |
| :-- | :-- |
| `bookmarks` | 读取、编辑、移动和删除书签，按整理方案创建文件夹 |
| `storage` | 保存外观、布局、置顶、点击统计等偏好 |
| `favicon` | 显示书签网站图标 |
| `alarms` | 在后台定时处理启用自动整理后加入队列的新收藏 |
| 可选主机访问权限 | 测试或保存时按需申请访问所填接口的主机。远程接口须使用 HTTPS，`localhost` 和 `127.0.0.1` 也可用 HTTP 并按需留空密钥 |
| 本地存储 | 壁纸、外观细项、折叠状态、各屏幕和窗口的卡片布局、点击统计、AI 接口设置、待确认建议及整理历史。API Key 仅用于向所选接口验证身份，保存在本机扩展存储中，不随浏览器同步 |
| 浏览器同步存储 | 语言、基础主题、文件夹顺序及置顶等偏好；取决于当前浏览器的同步设置；Chrome 与 Edge 不互通 |

Top 5 统计的是通过 Nookmark 打开的链接，不是全浏览器历史。打开书签、网页搜索会访问对应网站；书签图标只从浏览器本地缓存读取，缓存未命中或预览时显示文字。搜索引擎提示图标已内置，可离线显示。

## 开发与验证

原生 HTML / CSS / JavaScript，Manifest V3，无需构建页面。

```bash
git clone https://github.com/QuasarG/nookmark.git
cd nookmark
```

在 Chrome 或 Edge 通过「加载已解压的扩展程序」选择项目目录。修改源码后重新加载扩展。

### 浏览器测试

需要 Node.js 20 或更高版本。先安装锁定版本的开发依赖，再检查语法和运行浏览器测试。

```bash
npm install
npm run check
npx playwright install chromium
npm test
```

也可指定已有 Chrome，跳过下载测试浏览器：

```bash
CHROME_BIN=/path/to/chrome npm test
```

测试覆盖搜索引擎图标、壁纸与模块持久化、折叠状态、书签编辑移动、重复检查和撤销、窄屏、拖拽与自动排布、宽卡片与限高、调宽把手。使用独立浏览器配置和演示书签。

### 自行打包 CRX / ZIP

需要 Python 3 和 esbuild（由上面的 `npm install` 安装）。默认打包还需要 Chrome 用于签名并生成 CRX；`--zip-only` 只生成 ZIP。打包会覆盖 dist 下的同名安装包。

```bash
python scripts/package.py
# 只需要 ZIP：不需要 Chrome 或签名密钥
python scripts/package.py --zip-only
# 手动指定 Chrome：
CHROME_BIN=/path/to/chrome python scripts/package.py
```

- 默认生成 `dist/nookmark.crx` 与 `dist/nookmark.zip`，仅 ZIP 模式生成 `dist/nookmark.zip`。包含运行文件、字体及许可证。
- 签名密钥存放在 `.extension-signing/nookmark.pem`，仅本地保存，不进入 Git 或安装包。
- 保留同一密钥，才能保持你打包的 CRX 扩展 ID；自己的密钥会产生不同于官方包的 ID。
- 文档、样例图、测试与开发文件不进入安装包。

### 项目结构

```text
nookmark/
├── manifest.json             # Chromium 扩展清单
├── README.md / README.en.md  # 中英文项目介绍
├── LICENSE                  # 项目授权
├── extension/               # 扩展运行文件
│   ├── newtab.html / css / js
│   ├── preferences.js
│   ├── layout-map.js / css  # 布局地图与编辑历史
│   ├── orbit.js / css / orbit-gestures.js  # 快捷环与轨迹
│   ├── intent-tools.js / intent-image.js  # 内容与图片工具
│   ├── shortcut-memory.js   # 手动保存的场景与常用书签排序
│   ├── assets/              # Logo、图标与搜索引擎标识
│   └── fonts/               # 内置字体与 OFL 授权
├── docs/                    # 样例图与第三方声明
├── scripts/package.py       # CRX / ZIP 打包
├── tests/browser.cjs         # 浏览器验证
└── dist/                    # 本地安装包（不进入 Git）
```

## 欢迎贡献

欢迎通过 [Issues](https://github.com/QuasarG/nookmark/issues) 提交反馈、复现步骤或功能建议，也欢迎 [Pull Requests](https://github.com/QuasarG/nookmark/pulls)。

- 先阅读安装、开发与测试说明；提交变更前运行 `npm run check` 和 `npm test`。
- 报告问题时请注明浏览器、扩展版本和复现步骤，并使用匿名示例；不要上传真实书签、API Key 或私人信息。
- 贡献应与本项目 GPL-3.0-only 许可兼容。第三方素材请注明独立授权来源。

## 授权与致谢

项目采用 **[GNU General Public License v3.0 only（GPL-3.0-only）](LICENSE)** 开源许可证。

- 可以使用、学习、修改及分发本项目，包括商业使用。
- 分发受 GPL 约束的程序或衍生作品时，须按照 GPLv3 条款提供对应源码、保留相关版权与许可声明，并给予接收者相同的许可权利。
- 项目名称与第三方标识不应被用于冒充官方发布。第三方资源遵循其各自的授权；完整法律条款以 `LICENSE` 及第三方声明为准。

**字体独立采用 OFL 1.1。** 未来荧黑来自 [Project Wêlai](https://github.com/welai/glow-sans)，思源黑体来自 [Adobe](https://github.com/adobe-fonts/source-han-sans)。字体及授权随扩展离线提供。思源黑体子集在包内命名为 Nookmark Sans，生僻字使用系统后备字体。搜索引擎标识归各自权利人所有。详见 [第三方声明](docs/THIRD_PARTY_NOTICES.md)。

---

<div align="center">

**Nookmark · 收藏你的世界，从新标签页开始。**

[下载](https://github.com/QuasarG/nookmark/releases/latest) · [English](README.en.md) · [反馈](https://github.com/QuasarG/nookmark/issues)

</div>

<!-- Browser marks are for identification only. Edge and Chrome source: https://github.com/alrra/browser-logos (src/edge/edge.svg, src/chrome/chrome.svg). GitHub mark source: https://github.com/devicons/devicon/blob/master/icons/github/github-original.svg. All marks belong to their respective owners. -->
