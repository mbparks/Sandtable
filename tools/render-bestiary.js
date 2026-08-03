/* SANDTABLE :: tools/render-bestiary.js :: v1.4.0
   Renders every default sprite to one contact sheet. Assertions can prove a
   grid is rectangular and its key complete; they cannot tell you the figure
   looks like a bag of laundry. Run this and look. */
const fs = require("fs");
const path = require("path");
const { JSDOM } = require("jsdom");
const { createCanvas } = require("canvas");

const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const SCALE = 8, PAD = 10, COLS = 6, LABEL = 16;

JSDOM.fromFile(path.join(ROOT, "index.html"), {
  resources: "usable", runScripts: "dangerously", pretendToBeVisual: true,
  beforeParse(w) {
    w.HTMLCanvasElement.prototype.getContext = function () {
      return createCanvas(this.width || 300, this.height || 150).getContext("2d");
    };
    w.HTMLCanvasElement.prototype.getBoundingClientRect =
      () => ({ left: 0, top: 0, width: 800, height: 500, right: 800, bottom: 500 });
    if (w.HTMLDialogElement) {
      w.HTMLDialogElement.prototype.showModal = () => {};
      w.HTMLDialogElement.prototype.close = () => {};
    }
    w.requestAnimationFrame = (fn) => setTimeout(() => fn(0), 4);
  }
}).then((dom) => setTimeout(() => {
  const A = dom.window.SANDTABLE;
  const list = A.MONSTERS.map((m) => ({ name: m.name, img: A.decodeSprite(m) }));
  const cell = 16 * SCALE + PAD * 2;
  const rows = Math.ceil(list.length / COLS);
  const trapRows = Math.ceil(A.TRAPS.length / COLS);
  const cv = createCanvas(COLS * cell, (rows + trapRows) * (cell + LABEL) + PAD);
  const g = cv.getContext("2d");
  g.fillStyle = "#171b21";
  g.fillRect(0, 0, cv.width, cv.height);

  list.forEach((it, n) => {
    const cx = (n % COLS) * cell, cy = Math.floor(n / COLS) * (cell + LABEL);
    // a tile-sized plate under each figure, so margins are visible
    g.fillStyle = "#232830";
    g.fillRect(cx + PAD, cy + PAD, it.img.w * SCALE, it.img.h * SCALE);
    for (let y = 0; y < it.img.h; y++) {
      for (let x = 0; x < it.img.w; x++) {
        const c = it.img.data[y * it.img.w + x];
        if (!c) continue;
        g.fillStyle = c;
        g.fillRect(cx + PAD + x * SCALE, cy + PAD + y * SCALE, SCALE, SCALE);
      }
    }
    g.fillStyle = "#a3adb8";
    g.font = "11px sans-serif";
    g.textAlign = "center";
    g.fillText(it.name, cx + cell / 2, cy + cell + 11);
  });

  // traps are vector parts, so they go on a second band drawn through drawProp
  const set = A.setById("crypt");
  const trapY = rows * (cell + LABEL) + PAD;
  A.TRAPS.forEach((t, n) => {
    const cx = (n % COLS) * cell, cy = trapY + Math.floor(n / COLS) * (cell + LABEL);
    g.fillStyle = "#3a3228";
    g.fillRect(cx + PAD, cy + PAD, 16 * SCALE, 16 * SCALE);
    try { A.drawProp(g, cx + PAD, cy + PAD, 16 * SCALE, t, set.pal, 0, 0); } catch (e) { /* shown as an empty plate */ }
    g.fillStyle = "#a3adb8"; g.font = "11px sans-serif"; g.textAlign = "center";
    g.fillText(t.name, cx + cell / 2, cy + cell + 11);
  });

  const out = path.join(ROOT, "docs/plates/bestiary.png");
  fs.writeFileSync(out, cv.toBuffer("image/png"));
  console.log("wrote docs/plates/bestiary.png, " + list.length + " monsters and " + A.TRAPS.length + " traps");
  process.exit(0);
}, 1000));
