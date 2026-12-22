<div align="center">

# 📖 Yora Reader

**A lightweight, ad-free local manga reader, multi-tab chapter browser, and HD panel cropper built for storytelling creators.**

![Version](https://img.shields.io/badge/version-v2.8-06b6d4?style=for-the-badge)
![Extension](https://img.shields.io/badge/Chrome_Extension-v2.7-3b82f6?style=for-the-badge)
![Runtime](https://img.shields.io/badge/Node.js-18+-10b981?style=for-the-badge&logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-f59e0b?style=for-the-badge)

</div>

![Yora Reader Preview](preview.png)

## ✨ Features

- **Multi-Tab Reading**: Built-in Chrome-style tab bar with instant cached switching and independent scroll memory. Middle-click (`scroll wheel`) or `Ctrl+Click` any chapter or Prev/Next button to open in a background tab.
- **Precision Free Crop Modal**: Click any page to crop with aspect guides, rotation, and fast shortcuts (`V` / `Enter` to save & close, `Ctrl+Z` to undo).
- **Companion Chrome Extension (Manifest V3)**:
  - `Alt+Shift+Y`: Send a chapter from any browser tab directly to Yora Reader.
  - `Alt+Shift+C`: Crop panels directly on any webpage using native full-resolution `<img>` extraction (with screen-capture fallback).
- **Real-Time Panel Sync**: Live SSE sync keeps collected panels updated in real time with **Yora Studio**.
- **Zero NPM Dependencies**: Runs natively on Node.js 18+ with a silent Windows `.vbs` launcher and in-app `⏻` shutdown button.

## 🚀 Quick Start (Windows)

1. Install **[Node.js 18+](https://nodejs.org/)**.
2. Download or clone this repository.
3. Double-click **`Yora Reader.vbs`** (no CMD window) or run `node server.js` and open `http://localhost:3456`.
4. *(Optional)* Install the Chrome Extension: open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select the `chrome-extension/` folder.

## ⚠️ Disclaimer

Yora Reader is a local personal/educational utility and **does not host, distribute, or provide any copyrighted manga content**. Users are responsible for complying with the terms of any websites they access.

## 📄 License

MIT License © 2026 Yora
