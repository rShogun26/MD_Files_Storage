# Pro Screenshot Maker (Chrome Extension)

A Chrome Manifest V3 extension for 1×/2×/3× Retina HiDPI screenshots, drag-to-select region captures, true Vector PDF export, and built-in annotation & history tools.

## Features

- **4 Capture Modes**
  - **Entire Page** — Scrolls and stitches the full page (including inner scrollable containers) with automatic fixed/sticky header hiding and mid-capture **Stop & Stitch Now**.
  - **From Here** — Captures from the current scroll position to the bottom.
  - **Visible Area** — Instant single-viewport HiDPI capture.
  - **Select Region** — Drag-to-select any area on the page with live pixel dimensions (`Esc` to cancel) and automatic viewer open.
- **HiDPI Retina Quality**: Choose `1×`, `2×`, or `3×` device scale factor via Chrome DevTools Protocol.
- **Capture Delay**: Optional `3s` or `5s` countdown with live toolbar badge timer for capturing hover menus, tooltips, and dropdowns.
- **Export Formats**: Lossless PNG, JPEG, WebP (with adjustable quality slider), Copy to Clipboard, and Vector PDF.
- **After-Capture Auto-Actions**: Show Preview, Auto-Copy, Auto-Save Image, or Auto-Save PDF.
- **Built-in Viewer, Annotator & History**: Crop, Highlight, Arrow, Blur/Redact, Text labels, Undo/Reset, and IndexedDB history of the last 5 captures.

## Installation (Load Unpacked in Chrome)

1. Clone or download this repository.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select this repository folder.
5. Pin **Pro Screenshot Maker** to your Chrome toolbar for quick access.

## Usage

1. Click the **Pro Screenshot Maker** icon in the toolbar.
2. Click the gear icon to configure **Capture Quality (1×/2×/3×)**, **After Capture** action, **Image Format**, and **Capture Delay (None / 3s / 5s)**.
3. Choose **1. Entire Page**, **2. From Here**, **3. Visible Area**, or **4. Select Region**.
4. Export directly from the popup or click the preview / **Annotate / Crop / History** to open the full editor tab.

> Note: Close Chrome DevTools (`F12`) on the target tab before capturing, as Chrome only allows one active debugger session per tab.
