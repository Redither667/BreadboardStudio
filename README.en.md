# Breadboard Studio

[Open the editor](https://redither667.github.io/BreadboardStudio/?lang=en) · [简体中文](README.md) · [繁體中文](README.zh-TW.md)

Draw solderless breadboard layouts in your browser. Start with the editable 555 LED flasher or choose **New** for a blank board and two more examples. For offline use, download [docs/index.html](docs/index.html) and open it in a browser.

The editor starts in the first supported browser language. Switch between English, Simplified Chinese and Traditional Chinese using the menu in the top right. Your drawing, custom labels and undo history stay in place. A language specified in the URL takes priority.

## Drawing a circuit

1. Choose a drawing style and single or dual power rails independently. Disconnect the inner rails before switching to a single rail on each side.
2. Drag parts from the library or select a part and click a hole. Drag endpoints to reconnect. Hold **Alt / Option** and drag to move the body while keeping the pins in place. Use **Body only** and the arrow keys for small adjustments.
3. Press **W** and click two holes to connect them. Shift-click to insert bends. Drag a dot to adjust a bend, or double-click a solid dot to remove it.
4. Press **R** to rotate, **T** to label, **1 / 2 / 3** to change views, **0** to fit and **Esc** to leave a tool. Hold Space to pan. The X-ray view treats rails as continuous. It highlights occupied strips without simulating the circuit.
5. Click **Save** for a JSON project, **Export** for an editable SVG or a PNG, and **Parts list** for CSV. Drafts are local to your browser. Save a file before switching devices.

Capacitor sizes follow capacitance unless you override them. The small and medium limits are 10 nF and 100 nF for ceramics, 10 μF and 100 μF for electrolytics. Each chip starts with a shallow notch, independently of its pin count.

## Artwork and development

The two built-in styles are drawn in code and inspired by Charles Platt’s *Make: Electronics*. This is an independent project. The public build contains no book pages or extracted component artwork.

Import an optional local artwork JSON file via **Drawing style → Part artwork → Import**. Projects and artwork are processed in the browser. The JSON project does not include the artwork pack. Exported SVGs include the rendered shapes and project metadata.

Run `node build.mjs` to regenerate the site and comparison sheets. The build writes `docs/index.html` for GitHub Pages. If an ignored `artwork.local.json` exists, it is embedded only in the separate local HTML file. Run `node tests/model.cjs` with Node.js. The browser tests in `tests/browser.cjs` and `tests/locales.cjs` also require Playwright and Chrome.

[Four layouts](四种版式.svg) · [Parts](元件对照.svg) · [Leads](引脚对照.svg) · [Movable bodies](主体位置.svg) · [Chip notches](芯片缺口.svg)
