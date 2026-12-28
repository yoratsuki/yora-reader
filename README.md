<div align="center">

# 📖 Yora Reader

**A lightweight, ad-free, zero-dependency local manga reader, multi-tab chapter browser, and HD panel cropper built for storytelling creators.**

![Version](https://img.shields.io/badge/version-v3.2-38BDF8?style=for-the-badge&labelColor=0B132B)
![Extension](https://img.shields.io/badge/Chrome_Extension-v2.10.1-38BDF8?style=for-the-badge&labelColor=0B132B)
![Runtime](https://img.shields.io/badge/Node.js-18+-10b981?style=for-the-badge&logo=node.js&logoColor=white&labelColor=0B132B)
![Dependencies](https://img.shields.io/badge/npm_dependencies-0-38BDF8?style=for-the-badge&labelColor=0B132B)
![License](https://img.shields.io/badge/license-MIT-f59e0b?style=for-the-badge&labelColor=0B132B)

</div>

<p align="center">
  <img src="preview.png" alt="Yora Reader Preview" />
  <br />
  <sub><em>Preview captured from v2.8 UI</em></sub>
</p>

## ✨ Features

- **MangaDex Public API v5 Integration**: Open `/title/` or `/chapter/` links directly with full chapter-feed pagination (beyond the first 500 chapters, up to 5,000), chapter number search, language filter, and per-tab page size (`20` / `50` / `All`).
- **Multi-Tab Reading**: Chrome-style tab bar with independent scroll memory per tab. Middle-click (`scroll wheel`) or `Ctrl+Click` chapters to open them in new tabs.
- **Precision Free Crop Modal**: Click any manga page to crop with guide lines and rotation (`-45°` to `+45°`). Fast keyboard shortcuts: `V` / `Enter` to save & close, `Esc` to close, `Ctrl+Z` to undo the last saved panel.
- **Sidebar Panel Preview & Real-Time Sync**: Click any collected panel to open the lightbox preview (with dimensions, `←` / `→` navigation, and delete). `fs.watch` + SSE (`/api/panel-events`) updates `import_panels/` live without refreshing.
- **Companion Chrome Extension v2.10.1 (Manifest V3)**:
  - `Alt+Shift+Y`: Send a chapter from any browser tab directly to Yora Reader.
  - `Alt+Shift+C`: Toggle in-tab HD cropping directly on anti-hotlink websites (`C` toggles the selection area, `V` / `Enter` saves to `import_panels/`).
- **Chapter Downloader & Network Resilience**: Save full chapters to `downloads/`, powered by a built-in zero-dependency HTTP helper (`net.js`) with DNS-over-HTTPS (Cloudflare & Google DNS), IPv4-first lookup, and automatic gzip/deflate/brotli decompression.
- **Zero NPM Dependencies**: Runs natively on Node.js 18+ with a silent Windows `.vbs` launcher, desktop shortcut generator, and in-app `⏻` shutdown button.

## 🚀 Quick Start (Windows)

1. Install **[Node.js 18+](https://nodejs.org/)**.
2. Clone or download this repository.
3. Launch the app using one of these options:
   - Double-click **`Yora Reader.vbs`** (silent background server + Chrome/Edge app mode), or
   - Run **`Buat Shortcut Desktop.vbs`** to add a desktop shortcut with the official icon, or
   - Run **`start.bat`** / `node server.js` and open `http://localhost:3456`.
4. *(Optional)* Load the Chrome Extension:
   - Open `chrome://extensions` and enable **Developer mode**.
   - Click **Load unpacked** and select the **`chrome-extension/`** folder.
   - Shortcuts can be customized at `chrome://extensions/shortcuts`.

## ⌨️ Keyboard Shortcuts

| Scope | Shortcut | Action |
| :--- | :--- | :--- |
| Reader | `←` / `→` | Previous / next chapter |
| Reader | `Middle-Click` / `Ctrl+Click` | Open chapter in a new tab |
| Free Crop Modal | `V` / `Enter` | Save cropped panel & close |
| Free Crop / Preview | `Esc` | Close modal |
| Panel Sidebar | `Ctrl+Z` | Undo last cropped panel |
| Panel Preview | `←` / `→` | Previous / next saved panel |
| Chrome Extension | `Alt+Shift+Y` | Send current tab's chapter to Yora Reader |
| Chrome Extension | `Alt+Shift+C` | Toggle in-tab HD crop overlay |

## 📁 Project Structure

```text
yora-reader/
├── server.js                  # Zero-dependency HTTP server, API & SSE watcher (port 3456)
├── net.js                     # DoH, IPv4-first, redirect & decompression helper
├── scrapers/                  # Modular MangaDex Public API v5 scraper
├── public/                    # Web reader UI (index.html, app.js, style.css, favicon.ico)
├── chrome-extension/          # Companion Manifest V3 extension (v2.10.1)
├── Yora Reader.vbs            # Silent Windows launcher (app mode)
├── Buat Shortcut Desktop.vbs  # Creates Desktop shortcut with yora-reader.ico
├── start.bat                  # Console launcher
├── yora-reader.ico            # Application icon
├── import_panels/             # Local cropped panels (gitignored)
└── downloads/                 # Local downloaded chapters (gitignored)
```

## 🔄 Updating to v3.2

1. Stop any running server using the **`⏻`** button in the top bar.
2. Pull the latest changes (`git pull`) or overwrite the project files (keep your local `import_panels/` and `downloads/` intact).
3. Chrome Extension updated to **v2.10.1** (click **Reload** in `chrome://extensions` and refresh open manga tabs).
4. Start **`Yora Reader.vbs`** as usual.

## ⚠️ Disclaimer

Yora Reader is a local personal/educational utility and **does not host, distribute, or provide any copyrighted manga content**. Users are responsible for complying with the terms of any websites they access.

## 📄 License

[MIT License](LICENSE) © 2026 Yora
