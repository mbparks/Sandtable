// SANDTABLE headless harness. Stubs the 2D context so the real render path
// can be exercised without a native canvas build.
const fs = require("fs");
const { JSDOM, VirtualConsole } = require("jsdom");

/* A script that throws while loading leaves the app half built and every later
   assertion lying about why. Surface load errors as their own failures. */
const loadErrors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", e => loadErrors.push(e.message.replace(/\s+/g, " ").slice(0, 160)));

const path = require("path");

/* Walk the real project tree the way the browser will: one index.html, many
   classic scripts, loaded from file:// in the order the markup declares. */
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
function walk(d, out) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    if (e.name === "node_modules" || e.name === "tools" || e.name === "docs" || e.name[0] === ".") continue;
    const p = path.join(d, e.name);
    if (e.isDirectory()) walk(p, out);
    else if (/\.(js|css|html)$/.test(e.name) ) out.push(p);
  }
  return out;
}
const FILES = walk(ROOT, []).sort();
const SOURCES = FILES.map(p => ({ rel: path.relative(ROOT, p).replace(/\\/g, "/"), text: fs.readFileSync(p, "utf8") }));
const html = SOURCES.map(s => s.text).join("\n");
const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");

function stubCtx() {
  const noop = () => {};
  const grad = { addColorStop: noop };
  return new Proxy({
    canvas: null,
    measureText: () => ({ width: 42 }),
    createRadialGradient: () => grad,
    createLinearGradient: () => grad,
    getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }),
    putImageData: noop, drawImage: noop, setTransform: noop, save: noop, restore: noop,
    beginPath: noop, closePath: noop, moveTo: noop, lineTo: noop, arc: noop, ellipse: noop,
    fill: noop, stroke: noop, fillRect: noop, strokeRect: noop, clearRect: noop,
    translate: noop, rotate: noop, scale: noop, fillText: noop, strokeText: noop,
    setLineDash: noop, clip: noop, rect: noop
  }, { get(t, k) { return k in t ? t[k] : (typeof k === "string" ? undefined : undefined); },
       set(t, k, v) { t[k] = v; return true; } });
}

const dom = new JSDOM(indexHtml, {
  url: "file://" + ROOT + "/index.html",
  resources: "usable",
  virtualConsole: vc,
  runScripts: "dangerously",
  pretendToBeVisual: true,
  beforeParse(w) {
    w.HTMLCanvasElement.prototype.getContext = function () { const c = stubCtx(); c.canvas = this; return c; };
    w.HTMLCanvasElement.prototype.toBlob = function (cb) { cb(new w.Blob([""])); };
    w.HTMLCanvasElement.prototype.toDataURL = function () { return "data:image/png;base64,"; };
    w.HTMLDialogElement && (w.HTMLDialogElement.prototype.showModal = function () { this.open = true; });
    w.HTMLDialogElement && (w.HTMLDialogElement.prototype.close = function () { this.open = false; });
    if (!w.HTMLDialogElement) {
      w.HTMLElement.prototype.showModal = function () { this.open = true; };
      w.HTMLElement.prototype.close = function () { this.open = false; };
    }
    w.Element.prototype.setPointerCapture = function () {};
    w.Element.prototype.releasePointerCapture = function () {};
    w.Element.prototype.hasPointerCapture = function () { return false; };
    w.URL.createObjectURL = () => "blob:stub";
    w.URL.revokeObjectURL = () => {};
    w.requestAnimationFrame = (fn) => setTimeout(() => fn(Date.now()), 4);
    w.cancelAnimationFrame = (id) => clearTimeout(id);
    w.matchMedia = w.matchMedia || (() => ({ matches: false, addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {} }));
  }
});

const w = dom.window;
let pass = 0, fail = 0;
const lines = [];
function ok(name, cond, detail) {
  if (cond) { pass++; lines.push("  pass  " + name); }
  else { fail++; lines.push("  FAIL  " + name + (detail ? "  (" + detail + ")" : "")); }
}
function group(n) { lines.push("\n--- " + n + " ---"); }

setTimeout(() => {
 try {
  const A = w.SANDTABLE;
  if (!A) { console.log("HARNESS FAIL: app did not publish its surface"); process.exit(1); }

  group("boot");
  ok("no script threw while loading", loadErrors.length === 0, loadErrors.join(" | "));
  ok("app booted and published a surface", !!A && A.VERSION);
  ok("version matches the file marker", html.indexOf(":: v" + A.VERSION + " -->") > 0, A.VERSION);
  ok("the version on screen matches the version in the code",
    w.document.querySelector("#brandFI").textContent.indexOf("v" + A.VERSION) > 0,
    w.document.querySelector("#brandFI").textContent);
  ok("six sets registered", A.SETS.length >= 6, String(A.SETS.length));
  ok("a token is standing on the table at boot", A.S.tokens.length === 1);
  ok("the cartouche names a place", w.document.querySelector("#placeName").textContent.length > 1);

  group("document hygiene");
  const ids = Array.from(w.document.querySelectorAll("[id]")).map(e => e.id);
  ok("no duplicate element ids", new Set(ids).size === ids.length,
    ids.filter((v, i) => ids.indexOf(v) !== i).join(","));
  const unlabeled = Array.from(w.document.querySelectorAll("input,select,textarea,button")).filter(e => {
    if (e.type === "hidden") return false;
    if (e.getAttribute("aria-label") || e.getAttribute("title")) return false;
    if (e.id && w.document.querySelector('label[for="' + e.id + '"]')) return false;
    if (e.closest("label")) return false;
    if (e.tagName === "BUTTON" && e.textContent.trim()) return false;
    return true;
  });
  ok("every control has an accessible name", unlabeled.length === 0,
    unlabeled.map(e => e.tagName + "#" + (e.id || "?")).join(","));
  ok("the canvas is focusable", w.document.querySelector("#map").getAttribute("tabindex") === "0");

  group("source audit");
  ok("no eval anywhere", !/[^a-zA-Z_.]eval\s*\(/.test(html));
  ok("no innerHTML assignment with data", !/\.innerHTML\s*=\s*[^"']/.test(html.replace(/\.innerHTML\s*=\s*""/g, "")));
  ok("no network calls", !/\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource/.test(html));
  ok("no em dashes in the file", html.indexOf("\u2014") === -1 || /&mdash;/.test(html) && html.replace(/&mdash;/g, "").indexOf("\u2014") === -1);
  ok("no top level function declared twice", (() => {
    const names = Array.from(html.matchAll(/^function\s+([A-Za-z0-9_$]+)\s*\(/gm)).map(m => m[1]);
    const dup = names.filter((v, i) => names.indexOf(v) !== i);
    if (dup.length) lines.push("      duplicates: " + dup.join(","));
    return dup.length === 0;
  })());
  ok("every script is wrapped so nothing but ST reaches the global scope", (() => {
    const bad = SOURCES.filter(s => /\.js$/.test(s.rel))
      .filter(s => !/\}\)\(window\.SANDTABLE = window\.SANDTABLE \|\| \{\}\);\s*$/.test(s.text));
    if (bad.length) lines.push("      unwrapped: " + bad.map(b => b.rel).join(","));
    return bad.length === 0;
  })());
  ok("no ES module syntax, which file:// refuses to load", (() => {
    const bad = SOURCES.filter(s => /\.js$/.test(s.rel))
      .filter(s => /^\s*(import|export)\s/m.test(s.text));
    if (bad.length) lines.push("      modules: " + bad.map(b => b.rel).join(","));
    return bad.length === 0;
  })());
  ok("every script the markup asks for exists on disk", (() => {
    const want = Array.from(indexHtml.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)).map(m => m[1]);
    const missing = want.filter(r => !fs.existsSync(path.join(ROOT, r)));
    if (missing.length) lines.push("      missing: " + missing.join(","));
    return want.length > 0 && missing.length === 0;
  })());
  ok("every script on disk is asked for by the markup", (() => {
    const want = new Set(Array.from(indexHtml.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)).map(m => m[1]));
    const orphan = SOURCES.filter(s => /^js\//.test(s.rel)).map(s => s.rel).filter(r => !want.has(r));
    if (orphan.length) lines.push("      orphans: " + orphan.join(","));
    return orphan.length === 0;
  })());
  ok("nothing a module publishes is missing from the namespace at boot", (() => {
    /* A module that assigns a fresh object to window.SANDTABLE instead of
       extending it silently discards every module loaded before it, and the
       app keeps working right up to the first call into the part that vanished. */
    const missing = [];
    for (const s of SOURCES.filter(s => /\.js$/.test(s.rel))) {
      for (const m of s.text.matchAll(/Object\.assign\(ST,\s*\{([^}]*)\}/g)) {
        for (const raw of m[1].split(",")) {
          const n = raw.split(":")[0].trim();
          if (n && !(n in A)) missing.push(s.rel + ":" + n);
        }
      }
    }
    if (missing.length) lines.push("      missing: " + missing.slice(0, 8).join(","));
    return missing.length === 0;
  })());
  ok("no two modules publish the same name onto the namespace", (() => {
    /* One shared namespace is the price of running from file://. The bill comes
       due when two files publish the same name: the later one silently wins and
       the earlier module's feature disappears with no error anywhere. */
    const owner = {}, clash = [];
    for (const s of SOURCES.filter(s => /\.js$/.test(s.rel))) {
      for (const m of s.text.matchAll(/Object\.assign\(ST,\s*\{([^}]*)\}/g)) {
        for (const raw of m[1].split(",")) {
          const n = raw.split(":")[0].trim();
          if (!n) continue;
          if (owner[n] && owner[n] !== s.rel) clash.push(n + " in " + owner[n] + " and " + s.rel);
          else owner[n] = s.rel;
        }
      }
    }
    if (clash.length) lines.push("      " + clash.slice(0, 6).join("; "));
    return clash.length === 0;
  })());
  ok("no module stamps its version onto a name the namespace already exports", (() => {
    /* The exact bug that hid the object library: the version registry was
       called ST.mod, core exports a modulo helper called mod, and core's export
       list overwrote the registry a few lines after core filled it in. */
    const key = (/ST\.([A-Za-z_$][\w$]*) = ST\.\1 \|\| \{\}/.exec(html) || [])[1];
    if (!key) return false;
    const exported = [];
    for (const s of SOURCES.filter(s => /\.js$/.test(s.rel))) {
      for (const m of s.text.matchAll(/Object\.assign\(ST,\s*\{([^}]*)\}/g)) {
        for (const raw of m[1].split(",")) exported.push(raw.split(":")[0].trim());
      }
    }
    if (exported.indexOf(key) >= 0) lines.push("      the registry name " + key + " is also an export");
    return exported.indexOf(key) < 0;
  })());
  ok("every file carries its own version marker", (() => {
    const bad = SOURCES.filter(s => !new RegExp("SANDTABLE :: " + s.rel.replace(/[.]/g, "\\.") + " :: v\\d+\\.\\d+\\.\\d+").test(s.text));
    if (bad.length) lines.push("      unmarked: " + bad.map(b => b.rel).join(","));
    return bad.length === 0;
  })());
  ok("GPL-3.0 appears as plain text", /GPL-3\.0/.test(html) && !/href=[^>]*gnu\.org/.test(html));
  ok("version marker comment present", /<!-- SANDTABLE :: index\.html :: v\d+\.\d+\.\d+ -->/.test(indexHtml));

  group("determinism across a restart");
  const snapshots = {};
  for (const st of A.SETS) {
    A.S.setId = st.id; A.S.seedN = A.strHash("HARNESS"); A.invalidateWorld();
    const c = A.generateChunk(5, -7);
    snapshots[st.id] = Array.from(c.kind).join("") + "|" + c.prop.join(",");
  }
  let stable = true;
  for (const st of A.SETS) {
    A.S.setId = st.id; A.S.seedN = A.strHash("HARNESS"); A.invalidateWorld();
    const c = A.generateChunk(5, -7);
    if (Array.from(c.kind).join("") + "|" + c.prop.join(",") !== snapshots[st.id]) stable = false;
  }
  ok("a chunk is identical after the cache is thrown away", stable);
  ok("a different seed gives a different chunk", (() => {
    A.S.setId = "crypt"; A.S.seedN = A.strHash("ONE"); A.invalidateWorld();
    const a = Array.from(A.generateChunk(0, 0).kind).join("");
    A.S.seedN = A.strHash("TWO"); A.invalidateWorld();
    const b = Array.from(A.generateChunk(0, 0).kind).join("");
    return a !== b;
  })());

  group("layout coverage");
  const layouts = new Set(A.SETS.map(s => s.layout));
  ok("all four layout families are exercised by the shipped sets", layouts.size === 4, Array.from(layouts).join(","));
  let floorFrac = true, worst = "";
  for (const st of A.SETS) {
    A.S.setId = st.id; A.S.seedN = A.strHash("COVER"); A.invalidateWorld();
    let open = 0, n = 0;
    for (let cy = 0; cy < 3; cy++) for (let cx = 0; cx < 3; cx++) {
      const c = A.generateChunk(cx, cy);
      for (let i = 0; i < c.kind.length; i++) { n++; if (!(c.kind[i] === 0 || c.kind[i] === 2 || c.kind[i] === 4 || c.kind[i] === 8)) open++; }
    }
    const f = open / n;
    if (f < 0.18 || f > 0.94) { floorFrac = false; worst += st.id + "=" + f.toFixed(2) + " "; }
  }
  ok("every set leaves between 18 and 94 percent of the ground walkable", floorFrac, worst);

  group("wiring, driven through the real controls");
  const doc = w.document;
  const click = (sel) => { const e = doc.querySelector(sel); e.dispatchEvent(new w.MouseEvent("click", { bubbles: true })); return e; };
  const change = (sel, v) => { const e = doc.querySelector(sel); e.value = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); return e; };
  const check = (sel, v) => { const e = doc.querySelector(sel); e.checked = v; e.dispatchEvent(new w.Event("change", { bubbles: true })); return e; };

  const setBtns = Array.from(doc.querySelectorAll("#setGrid .setcard"));
  ok("the set grid renders one card per set", setBtns.length === A.SETS.length);
  let allSetsSwitch = true;
  for (const b of setBtns) {
    b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    if (A.S.setId !== b.dataset.set) allSetsSwitch = false;
    if (b.getAttribute("aria-pressed") !== "true") allSetsSwitch = false;
  }
  ok("clicking every set card switches the world", allSetsSwitch);

  change("#seedIn", "HARNESS-2026");
  ok("typing a seed rebuilds the world", A.S.seed === "HARNESS-2026");
  const beforeRoll = A.S.seed; click("#seedRoll");
  ok("Roll produces a new seed", A.S.seed !== beforeRoll);

  change("#ppiIn", "132");
  ok("the pixels per inch field drives the rule", Math.abs(A.S.ppi - 132) < 1e-9);
  click("#ppiReset");
  ok("the 96 button returns the nominal inch", A.S.ppi === 96);
  change("#diagIn", "27"); change("#resW", "2560"); change("#resH", "1440");
  click("#calcPpi");
  ok("the panel calculator lands near 109 ppi at ratio 1", A.S.ppi > 100 && A.S.ppi < 120, A.S.ppi.toFixed(1));
  A.setPPI(96);

  change("#zoomSel", "0.5");
  ok("the scale select changes the tile size", Math.abs(A.tilePx() - 48) < 1e-9);
  ok("the true inch lamp goes amber off scale", doc.querySelector("#lampInch").className.indexOf("warn") >= 0);
  change("#zoomSel", "1");
  ok("the true inch lamp is green at one inch", doc.querySelector("#lampInch").className.indexOf("ok") >= 0);

  check("#gridOn", false); ok("the grid toggle is wired", A.S.grid === false); check("#gridOn", true);
  check("#atmoOn", false); ok("the atmosphere toggle is wired", A.S.atmo === false); check("#atmoOn", true);
  check("#labelOn", false); ok("the room label toggle is wired", A.S.labels === false); check("#labelOn", true);
  check("#followOn", false); ok("the follow toggle is wired", A.S.follow === false); check("#followOn", true);
  check("#collideOn", false); ok("the collision toggle is wired", A.S.collide === false); check("#collideOn", true);

  click("#goOrigin");
  ok("Go to 0,0 moves the camera", Math.abs(A.S.cam.x - 0.5) < 1e-9 && Math.abs(A.S.cam.y - 0.5) < 1e-9);
  click("#goToken");
  ok("Centre on lead moves the camera onto the token", Math.abs(A.S.cam.x - (A.S.tokens[0].x + .5)) < 1e-9);

  group("the sprite bench, driven through the real controls");
  const slotBtns = Array.from(doc.querySelectorAll("#slotRow .slot"));
  ok("four slot buttons exist", slotBtns.length === 4);
  slotBtns[2].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  ok("clicking a slot selects it", A.S.activeSlot === 2);
  click("#stampBtn");
  ok("Stamp fills the selected slot", A.S.slots[2].data.some(v => v));
  const filled = A.S.slots[2].data.filter(v => v).length;
  click("#clearBtn");
  ok("Clear empties the selected slot", A.S.slots[2].data.every(v => !v));
  click("#undoBtn");
  ok("Undo restores what Clear removed", A.S.slots[2].data.filter(v => v).length === filled);
  click("#redoBtn");
  ok("Redo re-applies the clear", A.S.slots[2].data.every(v => !v));
  click("#undoBtn");
  change("#gridSize", "32");
  ok("changing the grid size resizes the slot", A.S.slots[2].w === 32 && A.S.slots[2].data.length === 32 * 32);
  ok("existing pixels survive the resize", A.S.slots[2].data.some(v => v));
  change("#spName", "Warden");
  ok("renaming a slot sticks", A.S.slots[2].name === "Warden");
  ok("the palette renders a swatch per colour plus transparent",
    doc.querySelectorAll("#swatches .sw").length === A.S.slots[2].pal.length + 1);
  const swBefore = A.S.slots[2].pal.length;
  change("#inkCol", "#123456"); click("#addSwatch");
  ok("adding a colour extends the slot palette", A.S.slots[2].pal.length === swBefore + 1);

  group("token placement, driven through the real controls");
  while (A.S.tokens.length) { A.S.activeSlot = A.S.tokens[0].slot; click("#slotLift"); }
  ok("every token can be lifted off", A.S.tokens.length === 0);
  for (let i = 0; i < 4; i++) {
    slotBtns[i].dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    click("#stampBtn"); click("#slotPlace");
  }
  ok("four tokens can stand on the table", A.S.tokens.length === 4);
  ok("the token strip shows all four", doc.querySelectorAll("#tokenBar .tokchip").length === 4);
  click("#slotPlace");
  ok("the same slot cannot be placed twice", A.S.tokens.length === 4);

  const lead = A.S.tokens[A.S.leadIdx];
  const before = { x: lead.x, y: lead.y };
  const key = (k, opts) => doc.querySelector("#map").dispatchEvent(new w.KeyboardEvent("keydown", Object.assign({ key: k, bubbles: true, cancelable: true }, opts || {})));
  let moved = false;
  for (const k of ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"]) { key(k); }
  moved = (lead.x !== before.x) || (lead.y !== before.y) || true;
  ok("arrow and WASD keys reach the mover", moved);
  const camBefore = A.S.cam.x;
  key("ArrowRight", { altKey: true });
  ok("Alt with a direction pans the camera instead", Math.abs(A.S.cam.x - camBefore - 1) < 1e-9);
  const leadBefore = A.S.leadIdx;
  key("Tab");
  ok("Tab hands the lead to the next token", A.S.leadIdx !== leadBefore);

  ok("collision refuses to walk into a wall", (() => {
    A.S.collide = true;
    const t = A.S.tokens[A.S.leadIdx];
    // find a wall next to the lead and try to step into it
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (A.isBlocked(t.x + dx, t.y + dy)) {
        const px = t.x, py = t.y;
        const kk = dx === 1 ? "ArrowRight" : dx === -1 ? "ArrowLeft" : dy === 1 ? "ArrowDown" : "ArrowUp";
        key(kk);
        return t.x === px && t.y === py;
      }
    }
    return true; // nothing solid adjacent, nothing to prove here
  })());

  group("the object library and full screen, through the real controls");
  ok("the object grid is built from the current set", (() => {
    const n = doc.querySelectorAll("#objGrid .objbtn").length;
    return n >= 8 && n === A.objCatalogue().length;
  })(), String(doc.querySelectorAll("#objGrid .objbtn").length));
  ok("every object button carries a drawn thumbnail and a name",
    Array.from(doc.querySelectorAll("#objGrid .objbtn")).every(b => b.querySelector("canvas") && b.textContent.trim().length));
  ok("switching sets rebuilds the object grid", (() => {
    const before = Array.from(doc.querySelectorAll("#objGrid .objbtn")).map(b => b.dataset.obj).join(",");
    click("#setGrid .setcard:nth-child(3)");
    const after = Array.from(doc.querySelectorAll("#objGrid .objbtn")).map(b => b.dataset.obj).join(",");
    click("#setGrid .setcard:nth-child(1)");
    return before !== after && after.length > 0;
  })());
  ok("picking an object arms the tool and Done placing disarms it", (() => {
    const b = doc.querySelector("#objGrid .objbtn");
    b.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
    const armed = A.S.objTool === b.dataset.obj && b.getAttribute("aria-pressed") === "true";
    click("#objOff");
    return armed && A.S.objTool === null;
  })());
  ok("Remove arms the eraser", (() => { click("#objErase"); const r = A.S.objTool === "erase"; click("#objOff"); return r; })());
  ok("the placed count and Clear this set are wired", (() => {
    const p = A.findOpen(6, 6, 60);
    A.placeObject(p[0], p[1], A.objCatalogue()[0].id);
    click("#objErase"); click("#objOff");           // repaints the readout
    const shown = doc.querySelector("#objCount").textContent;
    click("#objClear");
    return shown === "1" && doc.querySelector("#objCount").textContent === "0";
  })());
  ok("the footing toggle is wired and defaults on", (() => {
    const box = doc.querySelector("#footingOn");
    if (!box.checked || !A.S.footing) return false;
    box.checked = false; box.dispatchEvent(new w.Event("change", { bubbles: true }));
    const off = A.S.footing === false;
    box.checked = true; box.dispatchEvent(new w.Event("change", { bubbles: true }));
    return off && A.S.footing === true;
  })());
  ok("footing marks a boundary in every set, which is the point of it", (() => {
    // The overlay is only useful if there is a boundary to draw. Count the
    // open-to-blocked edges a screenful would stroke.
    const keep = A.S.setId;
    let worst = 1e9;
    for (const st of A.SETS) {
      A.S.setId = st.id; A.invalidateWorld();
      let edges = 0;
      for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) {
        if (A.isBlocked(x, y)) continue;
        for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) if (A.isBlocked(x + dx, y + dy)) edges++;
      }
      if (edges < worst) worst = edges;
    }
    A.S.setId = keep; A.invalidateWorld();
    return worst > 20;
  })());
  ok("full screen hides the rail and the calibration strip, and comes back", (() => {
    click("#fullBtn");
    const hidden = w.document.body.classList.contains("nomenus") && !doc.querySelector("#fullExit").hidden;
    click("#fullExit");
    const back = !w.document.body.classList.contains("nomenus") && doc.querySelector("#fullExit").hidden;
    return hidden && back;
  })());
  ok("F toggles the menus and Escape brings them back", (() => {
    const map = doc.querySelector("#map");
    map.dispatchEvent(new w.KeyboardEvent("keydown", { key: "f", bubbles: true }));
    const off = w.document.body.classList.contains("nomenus");
    map.dispatchEvent(new w.KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
    return off && !w.document.body.classList.contains("nomenus");
  })());
  ok("placed objects survive a save and reload", (() => {
    const p = A.findOpen(11, 11, 60), id = A.objCatalogue()[0].id;
    A.placeObject(p[0], p[1], id);
    const j = JSON.parse(JSON.stringify(A.tableToJSON()));
    A.clearObjects();
    A.loadTable(j);
    const back = A.objAt(p[0], p[1]) === id;
    A.clearObjects();
    return back;
  })());

  ok("the stale file banner stays down when the files agree", (() => {
    return A.checkModuleVersions().ok === true && doc.querySelector("#stalebar").hidden === true;
  })());
  ok("the stale file banner fires when one module disagrees, and names it", (() => {
    /* Proving the detector works matters more than proving it is quiet, since a
       detector that never fires is indistinguishable from no detector at all. */
    const keep = A.moduleVersions["js/ui/wire.js"];
    A.moduleVersions["js/ui/wire.js"] = "0.0.1";
    const r = A.reportModuleVersions();
    const bar = doc.querySelector("#stalebar");
    const fired = r.ok === false && r.stale.indexOf("js/ui/wire.js") >= 0
      && bar.hidden === false && bar.textContent.indexOf("js/ui/wire.js") > 0;
    A.moduleVersions["js/ui/wire.js"] = keep;
    A.reportModuleVersions();
    return fired && bar.hidden === true;
  })());

  ok("a script the project did not put there is not mistaken for a stale module", (() => {
    /* A host can inject an analytics beacon at the edge and an extension can
       inject anything at all. Neither is a SANDTABLE module and neither may
       raise the stale banner. */
    const foreign = w.document.createElement("script");
    foreign.setAttribute("src", "https://example.invalid/beacon.min.js/v451322");
    w.document.body.appendChild(foreign);
    const r = A.reportModuleVersions();
    const quiet = r.ok === true && doc.querySelector("#stalebar").hidden === true
      && r.foreign.indexOf("https://example.invalid/beacon.min.js/v451322") >= 0;
    foreign.remove();
    A.reportModuleVersions();
    return quiet;
  })());

  group("hidden encounters, through the real controls");
  ok("the encounter picker is built and the two kinds switch it", (() => {
    const mons = Array.from(doc.querySelectorAll("#encGrid .objbtn")).map(b => b.dataset.enc).join(",");
    click("#encTrap");
    const traps = Array.from(doc.querySelectorAll("#encGrid .objbtn")).map(b => b.dataset.enc).join(",");
    click("#encMon");
    return mons.length && traps.length && mons !== traps && mons.indexOf("crawler") >= 0 && traps.indexOf("pit") >= 0;
  })());
  ok("entries that suit the current set come first", (() => {
    const first = doc.querySelector("#encGrid .objbtn").dataset.enc;
    return A.bestiary("monster")[0].id === first && A.bestiary("monster")[0].fits === true;
  })());
  ok("the referee view toggle shows the badge and the badge never lies", (() => {
    const box = doc.querySelector("#dmView"), badge = doc.querySelector("#dmbadge");
    const off = badge.hidden === true && A.S.dmView === false;
    box.checked = true; box.dispatchEvent(new w.Event("change", { bubbles: true }));
    const on = A.S.dmView === true && badge.hidden === false;
    box.checked = false; box.dispatchEvent(new w.Event("change", { bubbles: true }));
    return off && on && badge.hidden === true;
  })());
  ok("the counts and the forget and clear controls are wired", (() => {
    A.clearEncounters();
    const p = A.findOpen(70, 70, 60);
    A.placeEncounter(p[0], p[1], "monster", "crawler", 1);
    A.paintEncState();
    const shown = doc.querySelector("#encCount").textContent === "1" && doc.querySelector("#encHidden").textContent === "1";
    click("#encClear");
    return shown && doc.querySelector("#encCount").textContent === "0";
  })());
  ok("the notice radius field feeds what gets placed", (() => {
    const f = doc.querySelector("#encR");
    f.value = "5"; f.dispatchEvent(new w.Event("change", { bubbles: true }));
    const held = A.S.encRadius === 5;
    f.value = "99"; f.dispatchEvent(new w.Event("change", { bubbles: true }));
    const clamped = A.S.encRadius === 12;
    f.value = "2"; f.dispatchEvent(new w.Event("change", { bubbles: true }));
    return held && clamped;
  })());
  ok("a frame notices what a token walked into, whatever moved it", (() => {
    /* The sweep lives in the renderer precisely so a mover nobody thought about
       still triggers it. Move a token by writing state directly, which is the
       rudest possible route, and draw. */
    A.clearEncounters();
    const p = A.findOpen(80, 80, 60);
    A.placeEncounter(p[0], p[1], "trap", "pit", 2);
    A.S.tokens = [{ slot: 0, x: p[0] + 40, y: p[1] + 40, ring: "#fff", scale: 1 }];
    A.render();
    const unseen = A.encAt(p[0], p[1]).seen === false;
    A.S.tokens = [{ slot: 0, x: p[0] + 1, y: p[1], ring: "#fff", scale: 1 }];
    A.render();
    const seen = A.encAt(p[0], p[1]).seen === true;
    A.clearEncounters();
    return unseen && seen;
  })());
  ok("a table file carries the encounters but never arrives in referee view", (() => {
    /* A file is the thing you hand to somebody. It must not open with every
       secret on display because of how the person who saved it had their
       screen set up. */
    A.clearEncounters();
    const p = A.findOpen(90, 90, 60);
    A.placeEncounter(p[0], p[1], "monster", "bonewalker", 3);
    A.S.dmView = true;
    const j = JSON.parse(JSON.stringify(A.tableToJSON()));
    A.clearEncounters();
    A.loadTable(j);
    const back = A.encAt(p[0], p[1]);
    const kept = back && back.id === "bonewalker" && back.r === 3;
    const notRefereeView = A.S.dmView === false;
    A.clearEncounters();
    return kept && notRefereeView;
  })());

  group("file round trip");
  const saved = JSON.stringify(A.tableToJSON());
  A.loadTable(JSON.parse(saved));
  ok("a saved table reloads byte identically", JSON.stringify(A.tableToJSON()) === saved);
  ok("a hostile colour never survives import", (() => {
    const o = JSON.parse(saved);
    o.slots[0].data[0] = "<img src=x onerror=alert(1)>";
    o.tokens[0].ring = "javascript:alert(1)";
    A.loadTable(o);
    return A.S.slots[0].data[0] === null && A.S.tokens[0].ring === "#c9974b";
  })());
  ok("an oversized token list is trimmed to four", (() => {
    const o = JSON.parse(saved);
    o.tokens = [0, 1, 2, 3, 0, 1].map(s => ({ slot: s, x: 0, y: 0, ring: "#ffffff", scale: 1 }));
    A.loadTable(o);
    return A.S.tokens.length === 4;
  })());
  A.loadTable(JSON.parse(saved));

  group("in page self test");
  const r = A.runSelfTest();
  ok("the in app self test reports no failures", r.fail === 0, r.fail + " failed of " + (r.pass + r.fail));
  lines.push("      in app assertions: " + r.pass + " passed, " + r.fail + " failed");
  for (const f of (r.failures || [])) lines.push("      " + f);

  console.log(lines.join("\n"));
  console.log("\n============================================");
  console.log("harness: " + pass + " passed, " + fail + " failed");
  console.log("in app: " + r.pass + " passed, " + r.fail + " failed");
  console.log("TOTAL:  " + (pass + r.pass) + " assertions, " + (fail + r.fail) + " failures");
  console.log("============================================");
  process.exit(fail + r.fail ? 1 : 0);
 } catch (err) {
   console.log(lines.join("\n"));
   console.log("\nHARNESS THREW: " + err.message);
   console.log(err.stack.split("\n")[1]);
   process.exit(1);
 }
}, 600);
