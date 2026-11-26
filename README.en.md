<div align="center">

<h1>bilibili-margin-mod</h1>

<p><strong>A mod of a Bilibili interface extension, with a redesigned look.</strong></p>
<p>Keeps the existing features and native playback experience, while the interface appearance has been reworked.</p>

<p>
  <img src="https://img.shields.io/badge/browser-Edge%20%2F%20Chrome%20%2F%20Firefox-535b66" alt="Edge, Chrome and Firefox" />
  <img src="https://img.shields.io/badge/extension-Manifest%20V3-535b66" alt="Manifest V3" />
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-535b66" alt="MIT license" /></a>
</p>

<p>
  <a href="#quick-start">Quick start</a> ·
  <a href="#features">Features</a> ·
  <a href="#faq">FAQ</a> ·
  <a href="CHANGELOG.en.md">Changelog</a>
</p>

<p><a href="README.md">简体中文</a> | <strong>English</strong></p>

</div>

## About

This is a mod of a Bilibili interface extension: the features come from the upstream code, and the interface appearance has been reworked. This repository is maintained independently from the current code and does not include the upstream commit history.

The upstream project is published under the MIT license; its original copyright notice is kept in [LICENSE](LICENSE). Third-party components and fonts keep their respective terms; see [design references and credits](docs/design-references.en.md) and [font licenses](public/fonts/FONTS-LICENSES.md).

## Quick start

Build and load it yourself (Node.js 22 required):

```bash
npm ci
npm run build
```

1. Open `edge://extensions` or `chrome://extensions` and enable **Developer mode**.
2. Select **Load unpacked** and choose the `dist/` folder.
3. Open or refresh [Bilibili](https://www.bilibili.com/).

To update, rebuild, click **Reload** on the extension management page, then refresh Bilibili. See the [changelog](CHANGELOG.en.md).

In an environment with the `zip` command, `npm run pack` creates `margin.zip`; `npm run pack:firefox` creates `margin-firefox.zip`, which can be loaded temporarily in Firefox 140+ via `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** (temporary add-ons are removed when Firefox restarts).

Other Chromium browsers (Brave, Opera, Vivaldi, Arc and others) can follow the Chrome steps but are not individually tested. Safari is not supported yet.

## Features

| Area | What it offers |
| --- | --- |
| Home and search | Personalized recommendations, popular videos, infinite scrolling, refresh, and filters for keywords, uploaders, view counts and duration. |
| Native playback | Redesigned titles, uploader cards, episode lists and recommendations, while retaining the native player, danmaku, comments, quality and fullscreen controls. |
| Favorites and watch later | Glass folder cards, watch-later lists, viewing progress and video context menus. |
| Activity | Year and month heatmaps, first opening time and daily usage, viewing-history backfill and data-source labels. |
| Reading and account pages | Reading layouts for posts, opus articles and columns, plus matching interfaces for spaces, history, feeds and messages. |
| Appearance | Light, dark and system themes; 13 animated backgrounds, custom images and intensity controls, including Gateway flow and click shockwaves. |
| Shortcuts | Search suggestions, command palette, hover previews, a flippable profile card and an editable-city weather widget. |
| Local data | Settings and activity records stored locally, with JSON import and export. |

Some account features require a Bilibili login. Availability also depends on Bilibili's APIs, permissions and regional restrictions.

## FAQ

### How do I return to the original interface?

Choose the original-page option in the header menu, or add `?margin=off` to the page URL. You can also disable the extension from its popup.

### Does it replace the player or change my account?

Bilibili's native player handles playback. The extension requests page data using your current Bilibili session; favorites and watch-later actions still use Bilibili's APIs.

### Does it update automatically?

No. A manually built and unpacked install must be rebuilt and reloaded as described above.

### Do backgrounds keep animating?

Backgrounds remain animated while scrolling and playing videos on a visible page. They pause in hidden tabs and respect reduced-motion preferences. The opening animation temporarily suspends the covered background. Rendering adapts to device and page load; a fixed 60fps is not guaranteed in every scenario. See the [performance notes](docs/performance-v0.31.0.md).

## Privacy

The extension does not operate an analytics or data-collection server. Settings, activity records and custom background images stay on your device; exported backups are yours to store.

Weather requests use `ipwho.is` for an approximate city and Open-Meteo for city search and forecasts. Those services receive the IP, city or coordinates needed for their requests. Bilibili account details, favorites and viewing history are not sent to weather providers. Read the [privacy policy](PRIVACY.md).

This is an independent personal mod, **not an official Bilibili product and not affiliated with Bilibili**.

## Development

The project uses native TypeScript, CSS and Shadow DOM. Vite splits page modules by route, a background service worker merges activity timing, and Chinese fonts are split by character range. The build output in `dist/` can be loaded as an unpacked extension. See [design references and credits](docs/design-references.en.md) for third-party attribution.

## License

[MIT License](LICENSE). This repository is a mod of an upstream MIT project, and the original copyright notice is kept in LICENSE. Third-party components, fonts and assets retain their respective terms; see [design references and credits](docs/design-references.en.md) and [font licenses](public/fonts/FONTS-LICENSES.md).