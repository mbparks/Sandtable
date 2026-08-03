/* SANDTABLE :: js/sprite/bench.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sprite/bench.js"] = "1.4.0";
const { $, MAXTOK, S, T, clamp, findOpen, isBlocked, markDirty, setById, tileAt, toast } = ST;

/* ============================================================================
   THE SPRITE BENCH
   Four slots. Each slot holds one pixel figure and its own working palette.
   A slot only becomes a token when it is placed on the table, so you can draw
   a fifth thing without disturbing what is already standing on the surface.
   ========================================================================== */

const DEFAULT_PAL = ["#000000", "#ffffff", "#c9974b", "#8d5a2b", "#3b6ea5", "#4f8f4f", "#b03a3a", "#e3d6b8",
  "#2a2a2a", "#6f7a86", "#57c8dd", "#e5487f", "#d8c531", "#7f6bd6", "#f2846b", "#3f5a3a"];

function newSlot(i) {
  const n = 24;
  return { name: "Figure " + (i + 1), w: n, h: n, data: new Array(n * n).fill(null), pal: DEFAULT_PAL.slice(), _cv: null, _dirty: true };
}
function initSlots() { S.slots = [0, 1, 2, 3].map(newSlot); }

const undoStack = [[], [], [], []], redoStack = [[], [], [], []];
function pushUndo(i) {
  const s = S.slots[i];
  undoStack[i].push(s.data.slice());
  if (undoStack[i].length > 40) undoStack[i].shift();
  redoStack[i].length = 0;
}
function doUndo(i) {
  if (!undoStack[i].length) return toast("Nothing to undo");
  redoStack[i].push(S.slots[i].data.slice());
  S.slots[i].data = undoStack[i].pop();
  slotChanged(i);
}
function doRedo(i) {
  if (!redoStack[i].length) return toast("Nothing to redo");
  undoStack[i].push(S.slots[i].data.slice());
  S.slots[i].data = redoStack[i].pop();
  slotChanged(i);
}
function slotChanged(i) { S.slots[i]._dirty = true; drawPx(); ST.paintSlotThumbs(); ST.paintTokenBar(); markDirty(); }

function slotCanvas(i) {
  const s = S.slots[i];
  if (!s) return document.createElement("canvas");
  if (!s._cv) { s._cv = document.createElement("canvas"); s._dirty = true; }
  if (s._dirty || s._cv.width !== s.w) {
    s._cv.width = s.w; s._cv.height = s.h;
    const g = s._cv.getContext("2d");
    g.clearRect(0, 0, s.w, s.h);
    for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
      const c = s.data[y * s.w + x];
      if (!c) continue;
      g.fillStyle = c; g.fillRect(x, y, 1, 1);
    }
    s._dirty = false;
  }
  return s._cv;
}

/* -------------------------------------------------------------- the editor */
const pxCv = $("#px"), pxCtx = pxCv.getContext("2d");
/* Shared with the UI module, so it is an object rather than a set of
   bindings: a binding cannot be reassigned across a script boundary. */
const PEN = { tool: "pen", ink: "#c9974b", drawing: false, dragStart: null, preview: null };

function drawPx() {
  const s = S.slots[S.activeSlot]; if (!s) return;
  const N = s.w, SIZE = 512, cell = SIZE / N;
  pxCv.width = SIZE; pxCv.height = SIZE;
  const g = pxCtx;
  g.clearRect(0, 0, SIZE, SIZE);
  // checkerboard for transparency
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    g.fillStyle = ((x + y) & 1) ? "#1c1f24" : "#14171b";
    g.fillRect(x * cell, y * cell, cell, cell);
  }
  const data = PEN.preview || s.data;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const c = data[y * N + x];
    if (!c) continue;
    g.fillStyle = c; g.fillRect(x * cell, y * cell, cell, cell);
  }
  g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i <= N; i++) {
    const p = Math.round(i * cell) + .5;
    g.moveTo(p, 0); g.lineTo(p, SIZE); g.moveTo(0, p); g.lineTo(SIZE, p);
  }
  g.stroke();
  if (N % 4 === 0) {
    g.strokeStyle = "rgba(201,151,75,.30)"; g.lineWidth = 1.4;
    g.beginPath();
    const q = N / 2 * cell + .5;
    g.moveTo(q, 0); g.lineTo(q, SIZE); g.moveTo(0, q); g.lineTo(SIZE, q);
    g.stroke();
  }
}

function pxCell(ev) {
  const r = pxCv.getBoundingClientRect();
  const s = S.slots[S.activeSlot];
  const x = Math.floor((ev.clientX - r.left) / r.width * s.w);
  const y = Math.floor((ev.clientY - r.top) / r.height * s.h);
  return [clamp(x, 0, s.w - 1), clamp(y, 0, s.h - 1)];
}
function setPixel(data, s, x, y, c) {
  if (x < 0 || y < 0 || x >= s.w || y >= s.h) return;
  data[y * s.w + x] = c;
  if ($("#mirrorX").checked) {
    const mx = s.w - 1 - x;
    data[y * s.w + mx] = c;
  }
}
function floodFill(data, s, x, y, c) {
  const target = data[y * s.w + x];
  if (target === c) return;
  const stack = [[x, y]];
  let guard = s.w * s.h * 8 + 64;
  while (stack.length && guard-- > 0) {
    const [cx, cy] = stack.pop();
    if (cx < 0 || cy < 0 || cx >= s.w || cy >= s.h) continue;
    if (data[cy * s.w + cx] !== target) continue;
    data[cy * s.w + cx] = c;
    stack.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
  }
}
function lineInto(data, s, x0, y0, x1, y1, c) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, guard = 4096;
  while (guard-- > 0) {
    setPixel(data, s, x0, y0, c);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x0 += sx; }
    if (e2 < dx) { err += dx; y0 += sy; }
  }
}
function rectInto(data, s, x0, y0, x1, y1, c) {
  const ax = Math.min(x0, x1), bx = Math.max(x0, x1), ay = Math.min(y0, y1), by = Math.max(y0, y1);
  for (let x = ax; x <= bx; x++) { setPixel(data, s, x, ay, c); setPixel(data, s, x, by, c); }
  for (let y = ay; y <= by; y++) { setPixel(data, s, ax, y, c); setPixel(data, s, bx, y, c); }
}

/* Procedural starter figure, tinted from the current set. Something has to be
   standing on the table before you have drawn anything. */
function stampFigure(i) {
  const s = S.slots[i], set = setById(S.setId);
  pushUndo(i);
  s.data.fill(null);
  const N = s.w, cx = N / 2;
  const skin = "#d8b48c", cloth = set.pal.accent, boot = set.pal.wallEdge, hi = set.pal.glow;
  const put = (x, y, c) => { if (x >= 0 && y >= 0 && x < N && y < N) s.data[Math.round(y) * N + Math.round(x)] = c; };
  const disc = (x, y, r, c) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r) put(x + a, y + b, c); };
  const u = N / 24;
  disc(cx - .5, 8 * u, 3.6 * u, cloth);            // shoulders and cloak
  disc(cx - .5, 13 * u, 4.2 * u, cloth);
  disc(cx - .5, 6 * u, 2.6 * u, skin);             // head
  for (let a = -2; a <= 2; a++) put(cx - .5 + a * u, 5 * u, "#3a2a1c");
  disc(cx - 4.2 * u, 11 * u, 1.5 * u, skin);       // hands
  disc(cx + 3.2 * u, 11 * u, 1.5 * u, skin);
  disc(cx - 2 * u, 18 * u, 1.8 * u, boot);         // feet
  disc(cx + 1 * u, 18 * u, 1.8 * u, boot);
  for (let y = 6 * u; y < 13 * u; y++) put(cx + 4.4 * u, y, hi);   // a lit implement
  disc(cx + 4.4 * u, 5.4 * u, 1.3 * u, hi);
  slotChanged(i);
}

/* ---------------------------------------------------------------- placement */
function placeActive() {
  if (S.tokens.length >= MAXTOK) return toast("Four tokens is the table limit. Lift one off first.");
  if (S.tokens.some(t => t.slot === S.activeSlot)) return toast("That slot is already on the table");
  const slot = S.slots[S.activeSlot];
  const empty = slot.data.every(v => !v);
  if (empty) return toast("Slot is blank. Draw something or press Stamp.");
  const [x, y] = findOpen(Math.round(S.cam.x), Math.round(S.cam.y));
  S.tokens.push({ slot: S.activeSlot, x, y, ring: $("#ringCol").value, scale: parseFloat($("#spScale").value) || 1 });
  if (S.tokens.length === 1) S.leadIdx = 0;
  ST.paintTokenBar(); markDirty(); ST.updateCartouche();
  toast(slot.name + " placed");
}
function liftActive() {
  const i = S.tokens.findIndex(t => t.slot === S.activeSlot);
  if (i < 0) return toast("That slot is not on the table");
  S.tokens.splice(i, 1);
  S.leadIdx = clamp(S.leadIdx, 0, Math.max(0, S.tokens.length - 1));
  ST.paintTokenBar(); markDirty(); ST.updateCartouche();
}
function leadToken() { return S.tokens[S.leadIdx] || null; }

function moveLead(dx, dy) {
  const tk = leadToken();
  if (!tk) return toast("No token on the table yet");
  const nx = tk.x + dx, ny = tk.y + dy;
  if (S.collide && isBlocked(nx, ny)) {
    const t = tileAt(nx, ny);
    toast(t.kind === T.WALL ? "Wall" : t.kind === T.VOID ? "No footing" : "Blocked");
    return;
  }
  tk.x = nx; tk.y = ny;
  if (S.follow) { S.cam.x = tk.x + .5; S.cam.y = tk.y + .5; }
  markDirty(); ST.updateCartouche();
}

Object.assign(ST, { DEFAULT_PAL, PEN, doRedo, doUndo, drawPx, floodFill, initSlots, leadToken, liftActive, lineInto, moveLead, newSlot, placeActive, pushUndo, pxCell, pxCtx, pxCv, rectInto, redoStack, setPixel, slotCanvas, slotChanged, stampFigure, undoStack });
})(window.SANDTABLE = window.SANDTABLE || {});
