const fs = require("fs");
const { JSDOM } = require("jsdom");
const { createCanvas } = require("canvas");
const path = require("path");
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));

const W = 1000, H = 620;
const dom = new JSDOM(fs.readFileSync(ROOT + "/index.html", "utf8"), {
  url: "file://" + ROOT + "/index.html", resources: "usable",
  runScripts: "dangerously", pretendToBeVisual: true,
  beforeParse(w) {
    w.HTMLCanvasElement.prototype.getContext = function (t) {
      if (!this.__c || this.__c.width !== (this.width || 300)) {
        this.__c = createCanvas(this.width || 300, this.height || 150);
      }
      this.__c.width = this.width || 300; this.__c.height = this.height || 150;
      this.__real = this.__c;
      const g = this.__c.getContext("2d");
      if (!g.__wrapped) {
        const orig = g.drawImage.bind(g);
        g.drawImage = function (img) {
          const real = (img && img.__real) ? img.__real : img;
          const rest = Array.prototype.slice.call(arguments, 1);
          try { return orig.apply(null, [real].concat(rest)); } catch (e) { return undefined; }
        };
        g.__wrapped = true;
      }
      return g;
    };
    w.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new w.Blob([""])); };
    w.HTMLCanvasElement.prototype.getBoundingClientRect = function () {
      if (this.id === "map") return { left: 0, top: 0, width: W, height: H, right: W, bottom: H };
      if (this.id === "ruleCv") return { left: 0, top: 0, width: 420, height: 46, right: 420, bottom: 46 };
      return { left: 0, top: 0, width: 512, height: 512, right: 512, bottom: 512 };
    };
    if (w.HTMLDialogElement) { w.HTMLDialogElement.prototype.showModal = function () {}; w.HTMLDialogElement.prototype.close = function () {}; }
    w.Element.prototype.setPointerCapture = () => {};
    w.Element.prototype.releasePointerCapture = () => {};
    w.Element.prototype.hasPointerCapture = () => false;
    w.URL.createObjectURL = () => "blob:"; w.URL.revokeObjectURL = () => {};
    w.requestAnimationFrame = (fn) => setTimeout(() => fn(0), 4);
    w.devicePixelRatio = 1;
  }
});

setTimeout(() => {
  const w = dom.window, A = w.SANDTABLE;
  const mapEl = w.document.querySelector("#map");
  A.setSeed("PLATE-2026");
  A.setPPI(72);              // fit more of the world into the review plate
  for (const st of A.SETS) {
    A.S.setId = st.id; A.invalidateWorld();
    const p = A.findOpen(3, 3, 40);
    A.S.cam.x = p[0] + .5; A.S.cam.y = p[1] + .5;
    A.S.tokens = [{ slot: 0, x: p[0], y: p[1], ring: "#ffffff", scale: 1 }];
    // scatter a few library objects so the plates show the feature working
    const cat = A.objCatalogue();
    A.clearObjects();
    for (let k = 0; k < 14; k++) {
      const q = A.findOpen(p[0] + ((k * 5) % 13) - 6, p[1] + ((k * 3) % 9) - 4, 20);
      A.placeObject(q[0], q[1], cat[(k * 3) % cat.length].id);
    }
    A.S.leadIdx = 0;
    w.dispatchEvent(new w.Event("resize"));
    A.S.__force = Math.random();
    // force a synchronous render
    A.render();
    fs.writeFileSync(path.join(ROOT, "docs/plates/shot-" + st.id + ".png"), mapEl.__real.toBuffer("image/png"));
    console.log("wrote shot-" + st.id + ".png");
  }
  process.exit(0);
}, 1200);
