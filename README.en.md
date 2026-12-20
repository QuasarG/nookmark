![Nookmark brand banner](docs/images/banner.svg)

<div align="center">

[简体中文](README.md) · [English](README.en.md)

[![Release](https://img.shields.io/github/v/release/QuasarG/nookmark?style=flat-square&color=b77848)](https://github.com/QuasarG/nookmark/releases/latest)
[![Chrome MV3](https://img.shields.io/badge/Chrome-Manifest_V3-8a9e72?style=flat-square&logo=googlechrome&logoColor=white)](manifest.json)
[![Edge](https://img.shields.io/badge/Edge-Supported-527d96?style=flat-square)](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading)
[![Vanilla JavaScript](https://img.shields.io/badge/JavaScript-Vanilla-c9a351?style=flat-square&logo=javascript&logoColor=white)](extension/newtab.js)
[![License](https://img.shields.io/badge/License-Noncommercial_Source-927594?style=flat-square)](LICENSE)
[![Languages](https://img.shields.io/badge/Language-中文_%2F_English-7095a4?style=flat-square)](README.md)

[Download](https://github.com/QuasarG/nookmark/releases/latest) · [Installation](#-installation) · [Examples](#-everyday-examples) · [Report an issue](https://github.com/QuasarG/nookmark/issues)

</div>

## ✨ A calmer home for your bookmarks

Nookmark is a desktop new tab extension for Chrome and Microsoft Edge that turns your real bookmarks into soft, readable cards. Find a saved link, tidy your collection, choose a wallpaper, and start here.

`New tab` `Bookmark manager` `Instant search` `Custom wallpaper` `Bilingual` `Warm paper design`

## 🖼️ Preview

![Nookmark English light theme preview](docs/images/preview-en.png)

> These screenshots use sample bookmarks for design, development and learning. The current interface pairs Glow Sans SC for the clock and page headings with Source Han Sans for bookmarks, folders and controls.

<details>
<summary>Chinese interface preview · 中文页面</summary>

![Nookmark Chinese preview](docs/images/preview-zh.png)

</details>

## 🧭 Features

| Feature | What it does |
| :-- | :-- |
| **Bookmark cards** | Browse folders and subfolders, remember expanded sections, and hide folders you do not need right now |
| **Orbit** | Hold Space or long-press empty space to bring bookmarks to the pointer. Paste text, errors, links or images to see matching tools. |
| **Trace** | Sweep over bookmarks with Shift held down, open them in sequence or save them as a scene. Repeated combinations become suggestions. |
| **Instant search** | Use arrow keys and Enter to open a suggestion. Select “Show more bookmarks” for the next 60 matches. Press Enter to search the web when nothing matches. |
| **Search engines** | Google, Bing, Baidu, DuckDuckGo, Sogou and 360 Search, with a matching icon in the fallback prompt |
| **Pinned links & Top 5** | Keep essentials in a dedicated section and see your most clicked links from the last seven days |
| **Context menus** | Page, link, folder and search menus with actions such as open, copy, pin, edit and move |
| **Bookmark editing** | Change titles and URLs, or move bookmarks into folders, including empty ones; changes update the current browser's bookmarks |
| **AI organizer** | Use your chosen model to suggest folders from titles, tags and domains. Review a batch before moving bookmarks or opt into automatic filing for new bookmarks. |
| **Monthly bookmark review** | Review up to ten rarely opened links a month using local clicks. Inspect, keep or move them without a model. |
| **Duplicate check** | Compare complete URLs and show each copy's folder; confirm deletion and undo within eight seconds |
| **Automatic layout** | Uses measured card widths and heights to fill gaps and keep the board compact. Taller cards can span columns. Layout changes are saved separately for each display and window size |
| **Layout map** | Click a title, then another card to swap or ＋ to insert. Feature a card, choose a width, undo and redo before saving. |
| **Card sizing** | Drag either side grip horizontally to snap to whole columns. Each arrow-key press changes the width by one column. Double-click a grip or press Enter to restore automatic width. Bookmarks are visible immediately. Height follows the content up to 480px, then the card scrolls internally |
| **Drag to reorder** | Drag a card by its header. A wide card moves as one piece, slots between cards on release, and nearby cards make room. Changes are stored locally for each display and window size and can be undone |
| **Wallpaper & palettes** | Upload a local image or choose a solid/gradient background; adjust brightness, blur, overlay and position |
| **Home layout** | Toggle and reorder sidebar modules, change card density, and use translucent cards |
| **Language & themes** | Chinese / English, light / dark / system theme, and configurable clock behavior |

**Editing, moving, deleting or applying an AI plan changes your browser's real bookmarks.** For a backup, export your bookmarks from the browser's bookmark manager first. Card positions, pinned links and click statistics do not change the order of your bookmarks bar.

## 📦 Installation

Download from **[Releases](https://github.com/QuasarG/nookmark/releases/latest)**. `nookmark.crx` is the signed package; `nookmark.zip` contains the extension files.

### Option A: Load the ZIP · Chrome / Edge desktop

1. Download and extract `nookmark.zip`. Keep the extracted folder.
2. In Chrome, open `chrome://extensions`; in Edge, open `edge://extensions`. Enable **Developer mode**.
3. Click **Load unpacked** and select the folder containing `manifest.json`.
4. Open a new tab.

### Option B: Install the CRX · Linux Chrome

1. Download `nookmark.crx`.
2. Open `chrome://extensions` and enable **Developer mode**.
3. Drag the CRX onto the extensions page and confirm installation.

Regular Chrome on Windows and macOS restricts off-store CRX installation. Use the ZIP workflow instead. See [Chrome's distribution documentation](https://developer.chrome.com/docs/extensions/how-to/distribute).

For Edge, use the ZIP workflow above. See [Microsoft's sideloading instructions](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading).

### Updates and migration

- **ZIP:** replace the extension files in the existing directory, then click **Reload** on the extensions page.
- **CRX:** install the newer CRX. Official packages reuse the signing key to retain the extension ID.
- An unpacked copy and the CRX may have different IDs. Pinned links and layout preferences do not automatically migrate between them.
- There is no automatic update service. Removing the extension may clear its local settings and wallpaper; keep the existing installation when updating.

## ⌨️ Everyday examples

### 01 / Find a bookmark

Type `GitHub`, select a result with `↓` / `↑`, and press `Enter` to open it. Press `Esc` to dismiss suggestions.

Choose Bing as your default engine, type `weather tomorrow`, and press `Enter` if no bookmark matches. The fallback prompt shows the Bing icon.

**中文范例：** 输入 `GitHub` → 方向键选择 → 回车打开。没有匹配时，回车使用默认引擎搜索网页。

### 02 / Keep essentials close

Right-click `GitHub` → **Pin link**. It appears in the dedicated pinned section. Right-click again to unpin.

**中文范例：** 右键链接 →「置顶链接」→ 在侧栏置顶区域快速访问。

### 03 / Tidy your collection

Right-click a bookmark to edit, move or delete it. Pressing `Delete` on a focused bookmark also opens the confirmation dialog. Only the selected bookmark is removed. Undo within 8 seconds to restore it at its original position with a new ID and save date. Drag a card header to reorder the page.

右键书签可编辑、移动或删除。删除前需确认，删除后 8 秒内可撤销。

### 04 / Make it yours

Open Settings → **Background & Palette**, upload an image, and adjust blur and overlay. Choose a palette and translucent cards, then toggle the sidebar modules you want to see.

**中文范例：** 设置 →「背景与配色」→ 上传本地壁纸 → 调整遮罩与模糊 → 选择配色。

### 05 / Layout map

Open **Layout map** from All Bookmarks, or click a folder title to start with it selected. In this example, 学习 is featured across two columns. Click 平台控制台 to swap it with the selected 聊天助手 card. Cards of different widths take on the width of their destination.

![Layout map showing a featured folder and two cards ready to swap](docs/images/layout-map-en.png)

- Select **＋** to insert a card. Loose bookmarks stay at the top left. In a single column, **Move to top** places the folder just below them.
- Choose **Auto arrange** for the entire board or pick a width for one card. Press `Ctrl/⌘ + Z` to undo and add `Shift` to redo.
- Choose **Apply layout** to save or press `Esc` to discard the draft. The map affects only this display, window size and density. Sidebar order and browser bookmarks stay unchanged. Resizing the window exits the editor.
- For a quick move on the home page, drag a card title. A dashed outline shows the destination. Press `Esc` during the drag to cancel.

### 06 / Orbit & Trace

Open the [local example](extension/newtab.html?demo=orbit), or open `extension/newtab.html` and select **Orbit → Try a sample error**. The demo uses sample bookmarks. In a new tab, click the page first if the address bar has keyboard focus.

- Hold Space, move to a destination and release. Pause over a bookmark to see related links. Press Escape to return. Smaller screens use a two-column tool list.
- Paste text or drop it onto a supported bookmark. Click tools or hold Space and sweep across them, then review the destinations before sharing. Pasting in the search box still works normally.
- Hold Shift and sweep over web bookmarks, or choose **Trace** and select them one at a time. Remove a selection by clicking its chip. Save up to 24 scenes of up to 8 URLs each. Manage them under **Orbit → Scenes**.
- Paste PNG, JPEG or WebP images up to 20 MB and 25 megapixels. Export WebP or JPEG, copy PNG, or copy a dominant color or the image dimensions locally.

### 07 / AI organizer

In the installed extension, open **AI organizer → Connection** from the sidebar. Enter the Base URL, model ID and API key for an OpenAI-compatible Chat Completions endpoint. **Test connection** sends a fixed message without any bookmarks and leaves your settings unchanged. Click **Save settings** after the test. The local demo uses preset suggestions and never accepts keys.

- **Organize** — Choose a scope, check the endpoint and bookmark count, then select **Generate plan**. Edit destinations in the preview, up to four folder levels deep. Select the bookmarks to move and confirm before applying.
- **New bookmarks** — Automatic filing is off by default. If you enable it under **Connection** and save, Nookmark waits about 30 seconds before analyzing a new bookmark. It can create folders and move the bookmark when the model suggests a destination with at least 90% confidence. Other suggestions await review. Open a new tab to see the result or undo a move.
- **History** — Move records stay on this device for 30 days. Undo one move or a whole batch. Folders created during filing remain even if empty.

### 08 / Monthly bookmark review

When there are candidates, one new tab shows a reminder each calendar month. Reopen it from **Settings → Monthly bookmark review → Review this month**, or turn off reminders. All calculations stay on this device and require no AI or browser history.

Each batch contains up to ten bookmarks saved more than 90 days ago, with at most two recorded Nookmark clicks and none known in the last 30 days. Fewer clicks take priority, then older bookmarks. Earlier records may be incomplete. Reminders stay quiet until there is click data. Direct bookmarks on the bar, pinned, hidden, managed and kept items, and bookmarks under Archive or To review are excluded.

Use **Open** to inspect a link without counting it as regular use. **Keep** exempts that bookmark from future batches. Only checked items move to **To review** after you click **Move to review**. The feature never deletes bookmarks. Undo immediately or for 30 days under **AI organizer → History**, even without a model connection.

## 🎨 Design notes

**A carefully kept page of paper, with room for your next idea.**

| Element | Direction |
| :-- | :-- |
| **Identity** | A warm brown cover, a bookmark cutout and a dot representing a starting point |
| **Color** | Paper, sage, ocean and rose palettes, with soft borders and quiet contrast |
| **Typography** | Glow Sans SC ExtraBold for the clock and page headings. Source Han Sans Medium for folders and Regular for bookmarks at 14px or 13px in compact mode |
| **Layout** | Sidebar navigation, centered search and masonry bookmark cards |
| **Motion** | Fading menus, spring feedback when dragging, rolling clock digits and reduced-motion support |
| **Personalization** | Solid colors, dawn / forest / dusk gradients, local wallpaper and translucent cards |

The original logo lives in [logo.svg](extension/assets/logo.svg). The documentation banner is [docs/images/banner.svg](docs/images/banner.svg); both previews are real interface captures.

## 🔒 Data and permissions

Nookmark has no separate backend and does not upload wallpapers to a project server.

**AI organizer** contacts the endpoint you choose directly. Provider charges may apply. Generating a plan or automatically filing new bookmarks sends titles, hostnames, tags from titles (such as `#design` or `[development]`) and folder names, potentially including hidden folders. URL paths, query strings, fragments and page contents are excluded. Check that you trust the provider before granting access.

**Monthly bookmark review** stores its current batch, Keep decisions and the latest click time per URL locally. Click timestamps older than 30 days expire on the next processing pass. Turning reminders off leaves local click tracking available for manual reviews.

Orbit classifies input locally on paste or drop. Check for private details before confirming. Shared content can appear in URLs and browser history. Whether a prompt is prefilled depends on the destination site. When the preview browser blocks multiple tabs, use the individual links provided.

Scenes store the saved URLs locally. Suggestions use up to 160 bookmark opens in the last seven days. Older entries expire on the next write. A sequence of clicks within five minutes or an explicit batch must repeat twice to be suggested. Pasted text and generated searches are excluded.

| Data / permission | Purpose |
| :-- | :-- |
| `bookmarks` | Read, edit, move and delete bookmarks and create folders for filing |
| `storage` | Save appearance, layout, pinned links and click statistics |
| `favicon` | Display website icons for bookmarks |
| `alarms` | Schedule background processing of new bookmarks queued for automatic filing |
| Optional host access | Requested for the configured host when testing or saving. Remote endpoints require HTTPS. On `localhost` and `127.0.0.1`, HTTP is allowed and the key is optional. |
| Local storage | Wallpaper, appearance details, expanded sections, per-display and per-window card layouts, click statistics, AI settings, pending suggestions and move history. Nookmark stores your API key locally, excludes it from browser sync and sends it to your chosen endpoint for authentication. |
| Browser sync storage | Language, base theme, folder order and pinned preferences, depending on the current browser’s sync settings; Chrome and Edge do not share this data |

Top 5 counts links opened through Nookmark, not your entire browsing history. Opening bookmarks or running web searches visits the corresponding websites; bookmark icons use the browser’s local cache. Cache misses and demo mode use text instead. Search engine prompt icons are bundled and work offline.

## 🛠️ Development

Plain HTML, CSS and JavaScript, using Manifest V3. No page build step is required.

```bash
git clone https://github.com/QuasarG/nookmark.git
cd nookmark
```

Load the repository through **Load unpacked** in Chrome or Edge. After changing source files, reload the extension.

### Browser tests

Use Node.js 20 or later. Install the locked development dependencies before running the syntax checks and browser tests.

```bash
npm install
npm run check
npx playwright install chromium
npm test
```

To use an existing Chrome installation instead of downloading a test browser:

```bash
CHROME_BIN=/path/to/chrome npm test
```

Tests cover engine icons, wallpaper and module persistence, expanded sections, bookmark editing and moves, duplicate deletion and undo, narrow layouts, dragging and the automatic layout, wide cards and the height limit, and the resize handle. They use isolated browser profiles and demo bookmarks.

### Package CRX / ZIP

Requires Python 3, Chrome and esbuild (installed by `npm install` above). Packaging overwrites existing packages with the same names in `dist`.

```bash
python scripts/package.py
# Or specify a Chrome executable:
CHROME_BIN=/path/to/chrome python scripts/package.py
```

- Creates `dist/nookmark.crx` and `dist/nookmark.zip`, including runtime files, fonts and license notices.
- Keeps the private key in `.extension-signing/nookmark.pem`, excluded from Git and packages.
- Reuse the key to keep your CRX ID. A new personal key produces an ID different from the official package.
- Documentation, screenshots, tests and development files are excluded from packages.

### Repository map

```text
nookmark/
├── manifest.json             # Chromium extension manifest
├── README.md / README.en.md  # Project documentation
├── LICENSE                  # Project license
├── extension/               # Extension runtime
│   ├── newtab.html / css / js
│   ├── preferences.js
│   ├── layout-map.js / css  # Layout map and edit history
│   ├── orbit.js / css / orbit-gestures.js  # Orbit and Trace
│   ├── intent-tools.js / intent-image.js  # Local content tools
│   ├── shortcut-memory.js   # Saved scenes and suggestions
│   ├── assets/              # Logo, icons and engine identifiers
│   └── fonts/               # Bundled fonts and OFL notices
├── docs/                    # Previews and third-party notices
├── scripts/package.py       # CRX / ZIP packaging
├── tests/browser.cjs         # Browser checks
└── dist/                    # Local packages (Git-ignored)
```

## 📄 License and credits

The project uses the **[Nookmark Noncommercial Source License](LICENSE)**:

- Noncommercial use, modification and redistribution are permitted. Preserve notices and provide the corresponding editable source when redistributing.
- Commercial exploitation, closed-source redistribution, and uploading the project or derivatives to any extension/application store require the copyright holder's written permission.
- This is a **source-available license**, not an OSI-approved open-source license. The complete `LICENSE` text governs.

**Fonts retain their independent OFL 1.1 licenses.** The extension bundles [Glow Sans](https://github.com/welai/glow-sans) and [Adobe Source Han Sans](https://github.com/adobe-fonts/source-han-sans) with their copyright and license notices. The Source Han Sans subsets use the internal name Nookmark Sans. Other characters use system fallback fonts. Search engine marks belong to their respective owners. See [third-party notices](docs/THIRD_PARTY_NOTICES.md).

---

<div align="center">

**Nookmark · Your world, bookmarked. Start here.**

[Download](https://github.com/QuasarG/nookmark/releases/latest) · [简体中文](README.md) · [Feedback](https://github.com/QuasarG/nookmark/issues)

</div>
