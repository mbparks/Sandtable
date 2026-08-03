/* SANDTABLE :: js/render/surface.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/render/surface.js"] = "1.4.0";
const { $, CHUNK, DIRS4, bestiaryDef, encAt, encRevealed, objAt, S, T, clamp, floorDiv, getChunk, hash32, isBlocked, setById, tileAt } = ST;

/* ============================================================================
   THE RENDERER
   Nothing is loaded. Floors, walls, voids and props are all drawn from the set
   data every frame, seeded off the tile's own coordinate so the same speck of
   gravel is in the same place every time the tile comes back on screen.
   ========================================================================== */

const cv = $("#map");
const ctx = cv.getContext("2d");
let VW = 0, VH = 0, DPR = 1;

const markDirty = () => { S.needsDraw = true; };

function tilePx() { return S.ppi * S.zoom; }

function resizeCanvas() {
  const r = cv.getBoundingClientRect();
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  VW = Math.max(1, Math.round(r.width)); VH = Math.max(1, Math.round(r.height));
  cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
  markDirty();
}

/* deterministic 0..1 for a tile, stream i */
const tr = (tx, ty, i) => (hash32(S.seedN, tx, ty, i) % 100000) / 100000;

function col(v, pal) {
  if (typeof v === "string" && v.charCodeAt(0) === 64) return pal[v.slice(1)] || "#f0f";
  return v;
}
function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = clamp(Math.round(r + amt), 0, 255); g = clamp(Math.round(g + amt), 0, 255); b = clamp(Math.round(b + amt), 0, 255);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/* ------------------------------------------------------------- floor pats */
function drawFloor(g, px, py, s, pat, pal, tx, ty, fine) {
  const j = (tr(tx, ty, 11) - 0.5) * 14;
  g.fillStyle = shade(pal.floor, j);
  g.fillRect(px, py, s + 1, s + 1);
  if (!fine) return;
  const alt = pal.floorAlt, gr = pal.grout;
  switch (pat) {
    case "flagstone": {
      const n = 2;
      const cell = s / n;
      for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
        const k = tr(tx * 4 + a, ty * 4 + b, 3);
        g.fillStyle = shade(k > .5 ? alt : pal.floor, (k - .5) * 22);
        const inset = cell * 0.07;
        g.fillRect(px + a * cell + inset, py + b * cell + inset, cell - inset * 2, cell - inset * 2);
      }
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .02);
      g.strokeRect(px + s * .02, py + s * .02, s - s * .04, s - s * .04);
      break;
    }
    case "plank": {
      const rows = 4, h = s / rows;
      const off = (ty % 2) * (s * .25);
      for (let a = 0; a < rows; a++) {
        g.fillStyle = shade(a % 2 ? alt : pal.floor, (tr(tx, ty * 4 + a, 5) - .5) * 18);
        g.fillRect(px, py + a * h, s + 1, h);
        g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .012);
        g.beginPath(); g.moveTo(px, py + a * h); g.lineTo(px + s, py + a * h); g.stroke();
      }
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .015);
      g.beginPath(); g.moveTo(px + off, py); g.lineTo(px + off, py + s); g.stroke();
      break;
    }
    case "plate": {
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .022);
      g.strokeRect(px + s * .04, py + s * .04, s * .92, s * .92);
      g.fillStyle = shade(alt, -6);
      for (let a = 0; a < 3; a++) g.fillRect(px + s * .16, py + s * (.2 + a * .24), s * .68, s * .05);
      g.fillStyle = shade(pal.floor, 26);
      const rr = Math.max(1, s * .022);
      for (const [ax, ay] of [[.1, .1], [.9, .1], [.1, .9], [.9, .9]]) { g.beginPath(); g.arc(px + s * ax, py + s * ay, rr, 0, 6.2832); g.fill(); }
      break;
    }
    case "parquet": {
      const half = s / 2;
      for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) {
        const horiz = (a + b + tx + ty) % 2 === 0;
        g.fillStyle = shade((a + b) % 2 ? alt : pal.floor, (tr(tx * 3 + a, ty * 3 + b, 9) - .5) * 16);
        g.fillRect(px + a * half, py + b * half, half, half);
        g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .01);
        g.beginPath();
        for (let q = 1; q < 4; q++) {
          if (horiz) { g.moveTo(px + a * half, py + b * half + q * half / 4); g.lineTo(px + a * half + half, py + b * half + q * half / 4); }
          else { g.moveTo(px + a * half + q * half / 4, py + b * half); g.lineTo(px + a * half + q * half / 4, py + b * half + half); }
        }
        g.stroke();
      }
      break;
    }
    case "carpet": {
      g.fillStyle = alt; g.globalAlpha = .5;
      for (let a = 0; a < 10; a++) {
        const rx = tr(tx * 7 + a, ty * 13, 21), ry = tr(tx * 7, ty * 13 + a, 22);
        g.fillRect(px + rx * s, py + ry * s, s * .06, s * .06);
      }
      g.globalAlpha = 1;
      break;
    }
    case "terrazzo": {
      const speck = ["#e5487f", "#38c6c0", "#f2b04a", "#7f6bd6", "#8b8478"];
      for (let a = 0; a < 12; a++) {
        const rx = tr(tx * 17 + a, ty * 5, 31), ry = tr(tx * 17, ty * 5 + a, 32), rk = tr(tx + a, ty + a, 33);
        g.fillStyle = speck[Math.floor(rk * speck.length)];
        g.globalAlpha = .55;
        g.beginPath(); g.ellipse(px + rx * s, py + ry * s, s * .022 + rk * s * .02, s * .016 + rk * s * .016, rk * 3, 0, 6.2832); g.fill();
      }
      g.globalAlpha = 1;
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .012);
      g.strokeRect(px, py, s, s);
      break;
    }
    case "epoxy": {
      g.fillStyle = shade(alt, 4); g.globalAlpha = .35;
      g.beginPath(); g.moveTo(px, py + s * .7); g.lineTo(px + s, py + s * .3); g.lineTo(px + s, py + s * .5); g.lineTo(px, py + s * .9); g.closePath(); g.fill();
      g.globalAlpha = 1;
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .01);
      g.strokeRect(px, py, s, s);
      break;
    }
    case "dirt": {
      for (let a = 0; a < 9; a++) {
        const rx = tr(tx * 23 + a, ty * 3, 41), ry = tr(tx * 23, ty * 3 + a, 42), rk = tr(tx + a * 5, ty, 43);
        g.fillStyle = shade(rk > .6 ? alt : gr, (rk - .5) * 20);
        g.beginPath(); g.arc(px + rx * s, py + ry * s, s * (.012 + rk * .026), 0, 6.2832); g.fill();
      }
      break;
    }
    case "tile":
    default: {
      g.strokeStyle = gr; g.lineWidth = Math.max(1, s * .015);
      g.strokeRect(px + .5, py + .5, s, s);
    }
  }
}

/* -------------------------------------------------------------- wall pats */
function drawWall(g, px, py, s, pat, pal, tx, ty, fine, openBelow) {
  g.fillStyle = shade(pal.wall, (tr(tx, ty, 51) - .5) * 10);
  g.fillRect(px, py, s + 1, s + 1);
  if (!fine) return;
  const face = pal.wallFace, edge = pal.wallEdge;
  switch (pat) {
    case "block": {
      const rows = 3, h = s / rows;
      for (let a = 0; a < rows; a++) {
        const off = ((ty * rows + a) % 2) * (s * .5);
        g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .022);
        g.beginPath(); g.moveTo(px, py + a * h); g.lineTo(px + s, py + a * h);
        g.moveTo(px + off, py + a * h); g.lineTo(px + off, py + a * h + h);
        const o2 = off + s * .5 > s ? off - s * .5 : off + s * .5;
        g.moveTo(px + o2, py + a * h); g.lineTo(px + o2, py + a * h + h);
        g.stroke();
      }
      break;
    }
    case "bulkhead": {
      g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .03);
      for (let a = 1; a < 4; a++) { g.beginPath(); g.moveTo(px + a * s / 4, py); g.lineTo(px + a * s / 4, py + s); g.stroke(); }
      g.fillStyle = face; g.fillRect(px, py, s + 1, s * .1);
      break;
    }
    case "wainscot": {
      g.fillStyle = shade(face, -6); g.fillRect(px, py, s + 1, s * .55);
      g.fillStyle = edge; g.fillRect(px, py + s * .55, s + 1, s * .06);
      g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .018);
      for (let a = 1; a < 3; a++) { g.beginPath(); g.moveTo(px + a * s / 3, py + s * .62); g.lineTo(px + a * s / 3, py + s); g.stroke(); }
      break;
    }
    case "clapboard": {
      const rows = 5, h = s / rows;
      for (let a = 0; a < rows; a++) {
        g.fillStyle = shade(a % 2 ? face : pal.wall, (tr(tx, ty * 5 + a, 55) - .5) * 12);
        g.fillRect(px, py + a * h, s + 1, h);
        g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .012);
        g.beginPath(); g.moveTo(px, py + a * h + h); g.lineTo(px + s, py + a * h + h); g.stroke();
      }
      break;
    }
    case "concrete": {
      for (let a = 0; a < 6; a++) {
        const rx = tr(tx * 9 + a, ty, 61), ry = tr(tx, ty * 9 + a, 62);
        g.fillStyle = shade(face, -14 + tr(tx + a, ty + a, 63) * 28);
        g.beginPath(); g.arc(px + rx * s, py + ry * s, s * .07, 0, 6.2832); g.fill();
      }
      g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .016);
      g.strokeRect(px + .5, py + .5, s, s);
      break;
    }
    case "partition":
    default: {
      g.fillStyle = face; g.fillRect(px, py, s + 1, s * .16);
      g.strokeStyle = edge; g.lineWidth = Math.max(1, s * .014);
      g.strokeRect(px + .5, py + .5, s, s);
    }
  }
  if (openBelow) { g.fillStyle = "rgba(0,0,0,.32)"; g.fillRect(px, py + s * .88, s + 1, s * .12); }
}

/* --------------------------------------------------------------- void pats */
function drawVoid(g, px, py, s, pat, pal, tx, ty, fine) {
  g.fillStyle = pal.void; g.fillRect(px, py, s + 1, s + 1);
  if (!fine) return;
  if (pat === "space") {
    for (let a = 0; a < 4; a++) {
      const rx = tr(tx * 31 + a, ty * 7, 71), ry = tr(tx * 31, ty * 7 + a, 72), rk = tr(tx + a, ty * 3, 73);
      if (rk < .55) continue;
      g.globalAlpha = .3 + rk * .7;
      g.fillStyle = rk > .9 ? "#bfe6ff" : "#ffffff";
      g.beginPath(); g.arc(px + rx * s, py + ry * s, s * (.008 + rk * .016), 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  } else if (pat === "scrub") {
    g.fillStyle = pal.voidAlt; g.fillRect(px, py, s + 1, s + 1);
    for (let a = 0; a < 4; a++) {
      const rx = tr(tx * 13 + a, ty * 11, 74), ry = tr(tx * 13, ty * 11 + a, 75);
      g.fillStyle = "#6d7a55"; g.globalAlpha = .5;
      g.beginPath(); g.arc(px + rx * s, py + ry * s, s * .06, 0, 6.2832); g.fill();
    }
    g.globalAlpha = 1;
  } else {
    g.strokeStyle = pal.voidAlt; g.lineWidth = Math.max(1, s * .03);
    g.beginPath();
    for (let a = 0; a < 3; a++) {
      const o = (a + (tx + ty) % 3) * s / 3;
      g.moveTo(px + o, py); g.lineTo(px + o - s * .3, py + s);
    }
    g.stroke();
  }
}

/* ------------------------------------------------------------------- doors */
function drawDoor(g, px, py, s, pal, tx, ty, set, kind) {
  drawFloor(g, px, py, s, set.floorPat, pal, tx, ty, s > 26);
  const vertical = isWallish(tx, ty - 1) && isWallish(tx, ty + 1);
  const w = s * .82, th = s * .2;
  g.save(); g.translate(px + s / 2, py + s / 2);
  if (!vertical) g.rotate(Math.PI / 2);
  if (kind === T.THRESHOLD) {
    g.fillStyle = pal.door; g.globalAlpha = .35;
    g.fillRect(-w / 2, -th / 2, w, th); g.globalAlpha = 1;
    g.strokeStyle = pal.doorAcc; g.lineWidth = Math.max(1, s * .03);
    g.beginPath(); g.moveTo(-w / 2, 0); g.lineTo(w / 2, 0); g.stroke();
    for (let a = -3; a <= 3; a++) { g.beginPath(); g.moveTo(a * w / 8, -th / 2); g.lineTo(a * w / 8, th / 2); g.stroke(); }
  } else {
    g.fillStyle = pal.door; g.strokeStyle = pal.doorAcc; g.lineWidth = Math.max(1, s * .035);
    g.fillRect(-w / 2, -th / 2, w, th);
    g.strokeRect(-w / 2, -th / 2, w, th);
    g.fillStyle = pal.doorAcc;
    g.beginPath(); g.arc(w * .3, 0, Math.max(1, s * .045), 0, 6.2832); g.fill();
  }
  g.restore();
}
function isWallish(tx, ty) { const t = tileAt(tx, ty); return t.kind === T.WALL || t.kind === T.VOID; }

/* ------------------------------------------------------------------- props */
function drawProp(g, px, py, s, def, pal, tx, ty) {
  const rot = def.rot ? (tr(tx, ty, 81) * 6.2832) : 0;
  g.save();
  g.translate(px + s / 2, py + s / 2);
  if (rot) g.rotate(rot);
  g.translate(-s / 2, -s / 2);
  for (const p of def.parts) {
    const f = col(p.f, pal), st = col(p.s, pal);
    g.lineWidth = (p.sw || 0.03) * s;
    g.lineCap = "round"; g.lineJoin = "round";
    switch (p.k) {
      case "r":
        if (p.rot) { g.save(); g.translate((p.x + p.w / 2) * s, (p.y + p.h / 2) * s); g.rotate(p.rot); g.translate(-(p.x + p.w / 2) * s, -(p.y + p.h / 2) * s); }
        if (f) { g.fillStyle = f; g.fillRect(p.x * s, p.y * s, p.w * s, p.h * s); }
        if (st) { g.strokeStyle = st; g.strokeRect(p.x * s, p.y * s, p.w * s, p.h * s); }
        if (p.rot) g.restore();
        break;
      case "c":
        g.beginPath(); g.arc(p.x * s, p.y * s, p.r * s, 0, 6.2832);
        if (f) { g.fillStyle = f; g.fill(); }
        if (st) { g.strokeStyle = st; g.stroke(); }
        break;
      case "l":
        g.beginPath(); g.moveTo(p.x1 * s, p.y1 * s); g.lineTo(p.x2 * s, p.y2 * s);
        g.strokeStyle = st || f || "#000"; g.stroke();
        break;
      case "p":
        g.beginPath(); p.pts.forEach((pt, i) => i ? g.lineTo(pt[0] * s, pt[1] * s) : g.moveTo(pt[0] * s, pt[1] * s)); g.closePath();
        if (f) { g.fillStyle = f; g.fill(); }
        if (st) { g.strokeStyle = st; g.stroke(); }
        break;
      case "a":
        g.beginPath(); g.arc(p.x * s, p.y * s, p.r * s, p.a0, p.a1);
        g.strokeStyle = st || "#000"; g.stroke();
        break;
      case "g": {
        const c0 = col(p.c, pal);
        const gr = g.createRadialGradient(p.x * s, p.y * s, 0, p.x * s, p.y * s, p.r * s);
        gr.addColorStop(0, hexA(c0, .45)); gr.addColorStop(1, hexA(c0, 0));
        g.fillStyle = gr;
        g.beginPath(); g.arc(p.x * s, p.y * s, p.r * s, 0, 6.2832); g.fill();
        break;
      }
    }
  }
  g.restore();
}
function hexA(hex, a) {
  const n = parseInt(String(hex).slice(1), 16);
  return "rgba(" + ((n >> 16) & 255) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
}

/* ==================================================================== draw */
function render() {
  if (!VW) return;
  const set = setById(S.setId), pal = set.pal;
  const s = tilePx();
  const g = ctx;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  g.clearRect(0, 0, VW, VH);
  g.fillStyle = pal.void; g.fillRect(0, 0, VW, VH);

  const fine = s > 26;
  const halfW = VW / 2, halfH = VH / 2;
  const x0 = Math.floor(S.cam.x - halfW / s) - 1, x1 = Math.ceil(S.cam.x + halfW / s) + 1;
  const y0 = Math.floor(S.cam.y - halfH / s) - 1, y1 = Math.ceil(S.cam.y + halfH / s) + 1;
  const toPX = (tx) => (tx - S.cam.x) * s + halfW;
  const toPY = (ty) => (ty - S.cam.y) * s + halfH;

  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const t = tileAt(tx, ty);
      const px = toPX(tx), py = toPY(ty);
      const rt = t.room >= 0 ? t.c.rooms[t.room] : null;
      const fp = (rt && rt.type && rt.type.floorPat) || set.floorPat;
      switch (t.kind) {
        case T.VOID: drawVoid(g, px, py, s, set.voidPat, pal, tx, ty, fine); break;
        case T.WALL: drawWall(g, px, py, s, set.wallPat, pal, tx, ty, fine, !isWallish(tx, ty + 1)); break;
        case T.DOOR: case T.THRESHOLD: drawDoor(g, px, py, s, pal, tx, ty, set, t.kind); break;
        default: drawFloor(g, px, py, s, fp, pal, tx, ty, fine);
      }
      if (t.prop && fine) {
        const def = set.props[t.prop];
        if (def) drawProp(g, px, py, s, def, pal, tx, ty);
      }
      const placed = objAt(tx, ty);
      if (placed && fine) {
        const pd = set.props[placed];
        if (pd) drawProp(g, px, py, s, pd, pal, tx, ty);
      }
    }
  }

  if (S.grid) {
    g.strokeStyle = "rgba(255,255,255,.10)";
    if (S.theme === "hc") g.strokeStyle = "rgba(255,255,255,.55)";
    g.lineWidth = 1;
    g.beginPath();
    for (let tx = x0; tx <= x1 + 1; tx++) { const px = Math.round(toPX(tx)) + .5; g.moveTo(px, 0); g.lineTo(px, VH); }
    for (let ty = y0; ty <= y1 + 1; ty++) { const py = Math.round(toPY(ty)) + .5; g.moveTo(0, py); g.lineTo(VW, py); }
    g.stroke();
  }

  /* Sightings are evaluated here rather than in each thing that can move a
     token, because there are five of those (keyboard, drag, place, set change,
     file load) and a sixth will be added one day by someone who does not know
     they had to call it. A frame is drawn after every one of them. */
  const noticed = ST.updateSightings ? ST.updateSightings() : 0;
  if (noticed && ST.onSighting) ST.onSighting(noticed);
  drawEncounters(g, x0, y0, x1, y1, toPX, toPY, s);
  if (S.footing) drawFooting(g, x0, y0, x1, y1, toPX, toPY, s);
  if (S.labels && s > 30) drawRoomLabels(g, x0, y0, x1, y1, toPX, toPY, s);
  drawTokens(g, toPX, toPY, s);
  if (S.atmo) drawAtmosphere(g, set);
}

/* ------------------------------------------------------------- encounters */
/* A monster is a character grid, so it is rasterised once into a small canvas
   and blitted after that. The cache is keyed by id alone because the artwork
   does not vary by tile: two crawlers look the same, which is correct. */
const monCache = {};
function monsterCanvas(id) {
  if (monCache[id]) return monCache[id];
  const def = bestiaryDef("monster", id);
  if (!def || !ST.decodeSprite) return null;
  let img;
  try { img = ST.decodeSprite(def); } catch (e) { return null; }
  const c = document.createElement("canvas");
  c.width = img.w; c.height = img.h;
  const g = c.getContext("2d");
  if (!g) return null;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) {
    const px = img.data[y * img.w + x];
    if (!px) continue;
    g.fillStyle = px; g.fillRect(x, y, 1, 1);
  }
  monCache[id] = c;
  return c;
}

/* The whole point of the feature lives in the first line of the loop. An
   encounter that has not been noticed is drawn only when the DM view is on,
   and when it is, it is drawn differently: dimmed, with a dashed ring, so a
   glance tells the person running the table which of these the players can
   already see. Nothing else about a hidden encounter reaches the screen, and
   nothing about it reaches the collision check either, so the footing outline
   cannot trace around a monster nobody has met. */
function drawEncounters(g, x0, y0, x1, y1, toPX, toPY, s) {
  const set = setById(S.setId), pal = set.pal;
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      const e = encAt(tx, ty);
      if (!e) continue;
      const shown = encRevealed(e);
      if (!shown && !S.dmView) continue;
      const px = toPX(tx), py = toPY(ty);
      g.save();
      if (!shown) g.globalAlpha = 0.45;
      if (e.kind === "trap") {
        const def = bestiaryDef("trap", e.id);
        if (def) drawProp(g, px, py, s, def, pal, tx, ty);
      } else {
        const c = monsterCanvas(e.id);
        if (c) {
          g.imageSmoothingEnabled = false;
          g.drawImage(c, px + s * 0.04, py + s * 0.04, s * 0.92, s * 0.92);
        }
      }
      if (!shown) {
        // the DM ring: this one is still a secret
        g.globalAlpha = 0.9;
        g.setLineDash([s * 0.09, s * 0.07]);
        g.lineWidth = Math.max(1.2, s * 0.035);
        g.strokeStyle = e.kind === "trap" ? "rgba(255,196,90,.85)" : "rgba(255,120,120,.85)";
        g.strokeRect(px + s * .1, py + s * .1, s * .8, s * .8);
        g.setLineDash([]);
      }
      g.restore();
    }
  }
}

/* ----------------------------------------------------------------- footing */
/* Palettes carry a set's mood, and a mood is a poor way to answer "can I stand
   there". HOLLOWAY is brown furniture in a brown room, and no amount of
   repainting fixes that for every set at once. So the answer to where you can
   walk is drawn rather than implied: one bright line along every boundary
   between a tile you can stand on and one you cannot.

   It reads isBlocked, not the tile kind, so a solid sideboard in a doorway
   shows up as the wall it functionally is. */
function drawFooting(g, x0, y0, x1, y1, toPX, toPY, s) {
  const hc = S.theme === "hc";
  g.save();
  g.lineCap = "round";
  g.lineWidth = Math.max(1.5, Math.min(3.5, s * 0.055));
  g.strokeStyle = hc ? "rgba(255,255,255,.95)" : "rgba(255,236,190,.62)";
  g.shadowColor = "rgba(0,0,0,.75)";
  g.shadowBlur = hc ? 0 : Math.max(1, s * 0.03);
  g.beginPath();
  for (let ty = y0; ty <= y1; ty++) {
    for (let tx = x0; tx <= x1; tx++) {
      if (isBlocked(tx, ty)) continue;
      const px = toPX(tx), py = toPY(ty);
      for (const [dx, dy] of DIRS4) {
        if (!isBlocked(tx + dx, ty + dy)) continue;
        // the shared edge between this open tile and its blocked neighbour
        if (dx === 1) { g.moveTo(px + s, py); g.lineTo(px + s, py + s); }
        else if (dx === -1) { g.moveTo(px, py); g.lineTo(px, py + s); }
        else if (dy === 1) { g.moveTo(px, py + s); g.lineTo(px + s, py + s); }
        else { g.moveTo(px, py); g.lineTo(px + s, py); }
      }
    }
  }
  g.stroke();
  g.restore();
}

function drawRoomLabels(g, x0, y0, x1, y1, toPX, toPY, s) {
  const seen = new Set();
  const c0x = floorDiv(x0, CHUNK), c1x = floorDiv(x1, CHUNK);
  const c0y = floorDiv(y0, CHUNK), c1y = floorDiv(y1, CHUNK);
  g.textAlign = "center"; g.textBaseline = "middle";
  for (let cy = c0y; cy <= c1y; cy++) for (let cx = c0x; cx <= c1x; cx++) {
    const c = getChunk(cx, cy);
    c.rooms.forEach((rec, i) => {
      const key = cx + "," + cy + "," + i;
      if (seen.has(key)) return; seen.add(key);
      const r = rec.rect;
      if (r.w * r.h < 12) return;
      const wx = cx * CHUNK + r.x + r.w / 2, wy = cy * CHUNK + r.y + r.h / 2;
      const px = toPX(wx), py = toPY(wy);
      if (px < -160 || px > VW + 160 || py < -40 || py > VH + 40) return;
      const fs = clamp(s * .15, 9, 15);
      g.font = "600 " + fs.toFixed(1) + "px ui-monospace, Menlo, Consolas, monospace";
      const txt = rec.name.toUpperCase();
      const w = g.measureText(txt).width;
      if (w > r.w * s * 0.94) return;   // a label that does not fit its room is noise
      g.fillStyle = "rgba(0,0,0,.42)";
      g.fillRect(px - w / 2 - 6, py - fs * .74, w + 12, fs * 1.48);
      g.fillStyle = "rgba(255,255,255,.82)";
      g.fillText(txt, px, py + 1);
    });
  }
}

function drawAtmosphere(g, set) {
  const a = set.atmo || {};
  if (a.a) {
    g.save(); g.globalCompositeOperation = "overlay"; g.globalAlpha = a.a;
    g.fillStyle = a.tint; g.fillRect(0, 0, VW, VH); g.restore();
  }
  if (a.vig) {
    const R = Math.hypot(VW, VH) * .62;
    const gr = g.createRadialGradient(VW / 2, VH / 2, R * .34, VW / 2, VH / 2, R);
    gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(0,0,0," + a.vig + ")");
    g.fillStyle = gr; g.fillRect(0, 0, VW, VH);
  }
}

/* ------------------------------------------------------------------ tokens */
function drawTokens(g, toPX, toPY, s) {
  S.tokens.forEach((tk, i) => {
    const slot = S.slots[tk.slot];
    if (!slot) return;
    const size = s * tk.scale;
    const px = toPX(tk.x + .5), py = toPY(tk.y + .5);
    if (px < -size || px > VW + size || py < -size || py > VH + size) return;
    g.save();
    g.beginPath(); g.arc(px, py + size * .1, size * .5, 0, 6.2832);
    g.fillStyle = "rgba(0,0,0,.35)"; g.fill();
    g.beginPath(); g.arc(px, py, size * .48, 0, 6.2832);
    g.strokeStyle = tk.ring; g.lineWidth = Math.max(2, size * .07); g.stroke();
    if (i === S.leadIdx) { g.setLineDash([size * .12, size * .09]); g.strokeStyle = "#fff"; g.lineWidth = Math.max(1, size * .035); g.beginPath(); g.arc(px, py, size * .56, 0, 6.2832); g.stroke(); g.setLineDash([]); }
    const cvs = ST.slotCanvas(tk.slot);
    g.imageSmoothingEnabled = false;
    g.drawImage(cvs, px - size * .42, py - size * .42, size * .84, size * .84);
    g.imageSmoothingEnabled = true;
    if (s > 40) {
      g.font = "600 " + clamp(s * .14, 9, 14).toFixed(1) + "px ui-monospace, Menlo, monospace";
      g.textAlign = "center"; g.textBaseline = "top";
      const label = slot.name || ("Slot " + (tk.slot + 1));
      const w = g.measureText(label).width;
      g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(px - w / 2 - 5, py + size * .5, w + 10, s * .19);
      g.fillStyle = "#fff"; g.fillText(label, px, py + size * .5 + s * .03);
    }
    g.restore();
  });
}

/* ------------------------------------------------------ the standard inch */
const ruleCv = $("#ruleCv"), ruleCtx = ruleCv.getContext("2d");

function drawRule() {
  const r = ruleCv.getBoundingClientRect();
  const w = Math.max(1, Math.round(r.width)), h = 46;
  ruleCv.width = Math.round(w * DPR); ruleCv.height = Math.round(h * DPR);
  const g = ruleCtx;
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const cs = getComputedStyle(document.documentElement);
  const brass = cs.getPropertyValue("--brass").trim() || "#c9974b";
  const ink3 = cs.getPropertyValue("--ink3").trim() || "#6f7a86";
  const ink = cs.getPropertyValue("--ink").trim() || "#e9e7e2";
  g.clearRect(0, 0, w, h);

  const span = S.calRef * S.ppi;              // pixels the reference object should span
  g.strokeStyle = ink3; g.lineWidth = 1;
  g.beginPath(); g.moveTo(0, h - 10.5); g.lineTo(w, h - 10.5); g.stroke();

  // graduations every eighth inch across the whole strip
  const step = S.ppi / 8;
  for (let i = 0; i * step < w; i++) {
    const x = Math.round(i * step) + .5;
    const isInch = i % 8 === 0, isHalf = i % 4 === 0, isQ = i % 2 === 0;
    const len = isInch ? 20 : isHalf ? 13 : isQ ? 9 : 6;
    g.strokeStyle = isInch ? brass : ink3;
    g.lineWidth = isInch ? 1.6 : 1;
    g.beginPath(); g.moveTo(x, h - 10); g.lineTo(x, h - 10 - len); g.stroke();
    if (isInch && i > 0 && step * 8 > 26) {
      g.fillStyle = ink3; g.font = "9px ui-monospace, Menlo, monospace"; g.textAlign = "center";
      g.fillText(String(i / 8), x, h - 1);
    }
  }
  // the reference span, drawn as a brass bar with a grab handle at its end
  g.fillStyle = hexA(brass, .18); g.fillRect(0, 2, Math.min(span, w), 12);
  g.strokeStyle = brass; g.lineWidth = 1.4; g.strokeRect(.5, 2.5, Math.min(span, w) - 1, 11);
  const hx = clamp(span, 6, w - 3);
  g.fillStyle = brass;
  g.beginPath(); g.moveTo(hx, 1); g.lineTo(hx + 7, 8); g.lineTo(hx, 15); g.lineTo(hx - 7, 8); g.closePath(); g.fill();
  g.fillStyle = ink; g.font = "10px ui-monospace, Menlo, monospace"; g.textAlign = "left";
  if (span > 90) g.fillText(S.calRef.toFixed(3) + " in", 7, 12);
  S.calSpanPx = span;
}

function ruleSet(clientX) {
  const r = ruleCv.getBoundingClientRect();
  const px = clamp(clientX - r.left, 20, r.width);
  ST.setPPI(px / S.calRef);
}

Object.assign(ST, { drawEncounters, drawFooting, monsterCanvas, DPR, VH, VW, col, ctx, cv, drawAtmosphere, drawDoor, drawFloor, drawProp, drawRoomLabels, drawRule, drawTokens, drawVoid, drawWall, hexA, isWallish, markDirty, render, resizeCanvas, ruleCtx, ruleCv, ruleSet, shade, tilePx, tr });
})(window.SANDTABLE = window.SANDTABLE || {});
