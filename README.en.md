<p align="center">
  <img src="docs/images/banner.svg" width="100%" alt="Nookmark · Your world, bookmarked.">
</p>

<div align="center">

**Your bookmarks, your way.**

A search-first bookmark workspace that replaces your desktop browser's new tab.

[简体中文](README.md) · [English](README.en.md)

[![Release](https://img.shields.io/github/v/release/QuasarG/nookmark?style=flat-square&color=a76139&label=release)](https://github.com/QuasarG/nookmark/releases/latest)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-73855f?style=flat-square)](manifest.json)
[![Desktop Chrome and Edge](https://img.shields.io/badge/Browser-Chrome%20%26%20Edge-577c86?style=flat-square)](#installation)
[![Vanilla JS](https://img.shields.io/badge/Vanilla-JavaScript-c09846?style=flat-square&logo=javascript&logoColor=white)](extension/newtab.js)
[![License: GPL-3.0-only](https://img.shields.io/badge/License-GPL--3.0--only-927594?style=flat-square)](LICENSE)

<a href="https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho"><img src="docs/images/install-edge.svg" width="255" alt="Install from Microsoft Edge Add-ons"></a>
&nbsp;
<a href="https://github.com/QuasarG/nookmark/releases/latest"><img src="docs/images/install-releases.svg" width="255" alt="Chrome · Download CRX or ZIP from GitHub Releases"></a>

[Installation](#installation) · [Features](#features) · [User guide](#user-guide) · [Privacy](#privacy-and-permissions) · [Report an issue](https://github.com/QuasarG/nookmark/issues)

</div>

## A home for every bookmark

Nookmark replaces the desktop Chrome and Microsoft Edge new tab with a workspace built around your existing browser bookmarks. Folders become readable cards. Search, open, organize and personalize the collection you already have, with no second bookmark database to maintain.

![Nookmark English live demo](docs/images/preview-en.png)

> Actual interface captures use demo bookmarks, not a personal account or private bookmarks.

<table>
<tr>
<td width="50%" valign="top"><strong>Find a link</strong><br>Instant search, arrow-key navigation, pins and your seven-day Top 5.</td>
<td width="50%" valign="top"><strong>Start a routine</strong><br>Hold Space for Orbit, sweep with Shift for Trace, and manually save scenes.</td>
</tr>
<tr>
<td valign="top"><strong>Tidy your collection</strong><br>Edit, move, check duplicates, review rarely used bookmarks and optionally ask your own AI model.</td>
<td valign="top"><strong>Make it yours</strong><br>Drag, resize, auto-arrange, customize via Layout map and choose from four palettes.</td>
</tr>
</table>

<details>
<summary>Chinese interface preview · 中文页面</summary>

![Nookmark Chinese preview](docs/images/preview-zh.png)

</details>

## Installation

| Browser | Recommended installation |
| :-- | :-- |
| <img src="docs/images/edge-logo.svg" width="20" height="20" alt=""> **Microsoft Edge** | [Install from Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/eecfegompjhljnoehmmoleiglhkhmdho). The store listing is published; its version may differ from GitHub Releases. |
| <img src="docs/images/chrome-logo.svg" width="20" height="20" alt=""> **Google Chrome** | Not currently listed in the Chrome Web Store. [GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest) provides a signed CRX package (recommended) and a ZIP package as a fallback where CRX installation is restricted. |
| **Other Chromium browsers** | Try the same ZIP workflow; individual compatibility has not been verified. |

### Option 1 · Signed CRX (recommended)

[GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest) **provides a signed CRX package** (for example, `nookmark-2.4.4.crx`), with no extraction needed.

1. Download the CRX and open `chrome://extensions` (or `edge://extensions`).
2. Enable Developer mode and drag the CRX onto the extension management page. If your browser permits installation, confirm Add.
3. Open a new tab to start using Nookmark.

Regular Chrome on Windows and macOS restricts installation of off-store CRX files. If your browser does not allow this, use the ZIP method below instead of disabling security protections. See [Chrome's distribution documentation](https://developer.chrome.com/docs/extensions/how-to/distribute).

### Option 2 · Load unpacked ZIP (fallback)

1. Under **Assets** on [GitHub Releases](https://github.com/QuasarG/nookmark/releases/latest), download the extension ZIP (for example, `nookmark-2.4.4.zip`, **not** the automatically generated Source code ZIP). Extract it to a permanent folder.
2. Open `chrome://extensions` (or `edge://extensions`), enable **Developer mode** and choose **Load unpacked**.
3. Select the folder containing `manifest.json` and open a new tab. If the browser asks about the new-tab change, choose to keep it.

No Node.js, API key or Nookmark account is required. Only the optional AI organizer needs your own compatible model service. See [Microsoft's sideloading instructions](https://learn.microsoft.com/en-us/microsoft-edge/extensions/getting-started/extension-sideloading).

### Updates and migration

- **Edge store:** use Edge's normal extension update mechanism for published store versions.
- **Manual ZIP / CRX:** Nookmark has no separate automatic update service. Download the new package; replace files in the existing unpacked directory and click **Reload**, or install the newer signed CRX where supported.
- Do not uninstall the existing extension first; that may clear its local preferences and wallpaper. The store, unpacked and CRX versions may have different extension IDs and won't automatically share local settings.
- Releases provide `SHA256SUMS.txt`; download the checksum file and the relevant packages to verify with `sha256sum -c --ignore-missing SHA256SUMS.txt`.

## Features

| Feature | What it does |
| :-- | :-- |
| **Bookmark cards** | Browse folders and subfolders, remember expanded sections, and hide folders you do not need right now |
| **Orbit** | Hold Space or long-press empty space to bring bookmarks to the pointer. Paste text, errors, links or images to see matching tools. |
| **Trace** | Hold Shift and sweep over bookmarks to open them in sequence or save them as a scene. |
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

## User guide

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

After downloading the project, open `extension/newtab.html?demo=orbit` locally, or open `extension/newtab.html` and select **Orbit → Try a sample error**. The demo uses sample bookmarks. In a new tab, click the page first if the address bar has keyboard focus.

![Orbit demo showing an error message and three selected destinations](docs/images/orbit-example.png)

- Hold Space, move to a destination and release. Pause over a bookmark to see related links. Press Escape to return. Smaller screens use a two-column tool list.
- Paste text or drop it onto a supported bookmark. Click tools or hold Space and sweep across them, then review the destinations before sharing. Pasting in the search box still works normally.
- Hold Shift and sweep over web bookmarks, or choose **Trace** and select them one at a time. Remove a selection by clicking its chip. Save up to 24 scenes of up to 8 URLs each. Manage them under **Orbit → Scenes**.
- Paste PNG, JPEG or WebP images up to 20 MB and 25 megapixels. Export WebP or JPEG, copy PNG, or copy a dominant color or the image dimensions locally.

### 07 / AI organizer

In the installed extension, open **AI organizer → Connection** from the sidebar. Enter the Base URL, model ID and API key for an OpenAI-compatible Chat Completions endpoint. **Test connection** sends a fixed message without any bookmarks and leaves your settings unchanged. Click **Save settings** after the test. The local demo uses preset suggestions and never accepts keys.

![AI organizer local demo showing proposed folders before confirmation](docs/images/organizer-demo.png)

> Screenshot shows the Chinese local demo with preset suggestions, not a live model response.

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

The original logo lives in [logo.svg](extension/assets/logo.svg). The documentation banner is [docs/images/banner.svg](docs/images/banner.svg); the header is brand artwork, and interface previews are real demo captures.

## Privacy and permissions

Nookmark requires no account and has no separate bookmark server or publisher analytics. Wallpapers and layout preferences stay in extension-local storage; bookmarks and selected preferences may sync according to your browser settings. See the [Edge privacy policy](docs/EDGE-PRIVACY.md).

**AI organizer** contacts the endpoint you choose directly. Provider charges may apply. Generating a plan or automatically filing new bookmarks sends titles, hostnames, tags from titles (such as `#design` or `[development]`) and folder names, potentially including hidden folders. URL paths, query strings, fragments and page contents are not sent as separate fields. Titles, tags and folder names can still contain sensitive information. Check the selected scope and trust the provider before granting access.

**Monthly bookmark review** stores its current batch, Keep decisions and the latest click time per URL locally. Click timestamps older than 30 days expire on the next processing pass. Turning reminders off leaves local click tracking available for manual reviews.

Orbit classifies input locally on paste or drop. Check for private details before confirming. Shared content can appear in URLs and browser history. Whether a prompt is prefilled depends on the destination site. When the preview browser blocks multiple tabs, use the individual links provided.

Scenes store the URLs you choose to save locally. Orbit ranks individual bookmarks using up to 160 opens from this page in the last seven days. Older entries expire on the next write. Pasted text and generated searches are excluded.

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

## Development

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

### Build packages from source

Requires Python 3 and esbuild (installed by `npm install` above). The default build also uses Chrome to sign and create the CRX; `--zip-only` creates only the ZIP. Packaging overwrites existing files with the same names in `dist`.

```bash
python scripts/package.py
# ZIP only: no Chrome or signing key required
python scripts/package.py --zip-only
# Or specify a Chrome executable:
CHROME_BIN=/path/to/chrome python scripts/package.py
```

- The default build creates `dist/nookmark.crx` and `dist/nookmark.zip`; ZIP-only mode creates `dist/nookmark.zip`. Packages include runtime files, fonts and license notices.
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
│   ├── shortcut-memory.js   # Saved scenes and bookmark ranking
│   ├── assets/              # Logo, icons and engine identifiers
│   └── fonts/               # Bundled fonts and OFL notices
├── docs/                    # Previews and third-party notices
├── scripts/package.py       # CRX / ZIP packaging
├── tests/browser.cjs         # Browser checks
└── dist/                    # Local packages (Git-ignored)
```

## Contributing

Feedback, reproducible bug reports and feature suggestions are welcome in [Issues](https://github.com/QuasarG/nookmark/issues), and so are [Pull Requests](https://github.com/QuasarG/nookmark/pulls).

- Read the installation, development and test instructions; run `npm run check` and `npm test` before submitting.
- Include your browser, extension version and reproduction steps. Use anonymized demo data; do not share real bookmarks, API keys or personal information.
- Contributions must be compatible with GPL-3.0-only; identify any independently licensed third-party materials.

## License and credits

The project is open source under the **[GNU General Public License v3.0 only (GPL-3.0-only)](LICENSE)**.

- You may use, study, modify and redistribute the project, including for commercial purposes.
- When distributing GPL-covered binaries or derivative works, follow GPLv3 requirements for corresponding source, copyright and license notices, and equivalent license rights for recipients.
- The project name and third-party marks should not be used to impersonate official distributions. Third-party assets retain their separate licenses. See the full `LICENSE` text and third-party notices.

**Fonts retain their independent OFL 1.1 licenses.** The extension bundles [Glow Sans](https://github.com/welai/glow-sans) and [Adobe Source Han Sans](https://github.com/adobe-fonts/source-han-sans) with their copyright and license notices. The Source Han Sans subsets use the internal name Nookmark Sans. Other characters use system fallback fonts. Search engine marks belong to their respective owners. See [third-party notices](docs/THIRD_PARTY_NOTICES.md).

---

<div align="center">

**Nookmark · Your world, bookmarked.**

[Download](https://github.com/QuasarG/nookmark/releases/latest) · [简体中文](README.md) · [Feedback](https://github.com/QuasarG/nookmark/issues)

</div>

<!-- Browser marks are for identification only. Edge and Chrome source: https://github.com/alrra/browser-logos (src/edge/edge.svg, src/chrome/chrome.svg). GitHub mark source: https://github.com/devicons/devicon/blob/master/icons/github/github-original.svg. All marks belong to their respective owners. -->
