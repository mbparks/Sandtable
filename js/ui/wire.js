/* SANDTABLE :: js/ui/wire.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/ui/wire.js"] = "1.4.0";
const { $, $$, APP, SPRITES, bestiary, bestiaryDef, clearEncounters, encAt, encounterCount, forgetSightings, hiddenCount, monsterCanvas, placeEncounter, removeEncounter, sanitizeEncounters, updateSightings, sanitizeObjects, clearObjects, drawProp, objAt, objCatalogue, objectCount, placeObject, removeObject, loadSprite, spriteById, CHUNK, DEFAULT_PAL, DPR, MAXTOK, PEN, S, SETS, Store, VERSION, VH, clamp, cv, dlog, doRedo, doUndo, drawPx, drawRule, findOpen, floodFill, floorDiv, invalidateWorld, isBlocked, leadToken, liftActive, lineInto, markDirty, moveLead, placeActive, placeName, pushUndo, pxCell, pxCv, rectInto, resizeCanvas, ruleCv, ruleSet, setById, setPixel, slotCanvas, slotChanged, stampFigure, strHash, tilePx, toast } = ST;

/* ============================================================================
   THE PANEL
   ========================================================================== */

/* ------------------------------------------------------------------- setup */
function paintSetGrid() {
  const host = $("#setGrid");
  host.textContent = "";
  for (const st of SETS) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "setcard";
    b.setAttribute("aria-pressed", String(st.id === S.setId));
    b.dataset.set = st.id;
    const n = document.createElement("span"); n.className = "sn"; n.textContent = st.name;
    const d = document.createElement("span"); d.className = "sd"; d.textContent = st.kicker.split(".")[0];
    b.append(n, d);
    b.addEventListener("click", () => selectSet(st.id));
    host.appendChild(b);
  }
}
function selectSet(id) {
  if (!SETS.some(s => s.id === id)) return;
  S.setId = id;
  invalidateWorld();
  $$("#setGrid .setcard").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.set === id)));
  const st = setById(id);
  $("#lampSetTxt").textContent = st.name;
  document.title = "SANDTABLE :: " + st.name;
  for (const tk of S.tokens) { const p = findOpen(tk.x, tk.y); tk.x = p[0]; tk.y = p[1]; }
  S.objTool = null; S.encTool = null;
  paintObjGrid(); paintEncGrid();
  paintSetDoc(); markDirty(); updateCartouche();
  Store.set("set", id);
}
function paintSetDoc() {
  const host = $("#setDoc"); host.textContent = "";
  const p = document.createElement("p"); p.className = "hint";
  p.textContent = SETS.length + " sets installed. A set is a data object: palette, floor and wall patterns, a weighted room table, and props written as vector part lists. Adding one needs no new drawing code.";
  host.appendChild(p);
  const tbl = document.createElement("table"); tbl.className = "tt";
  const hr = document.createElement("tr");
  ["Set", "Layout", "Rooms", "Props"].forEach(h => { const th = document.createElement("th"); th.textContent = h; hr.appendChild(th); });
  tbl.appendChild(hr);
  for (const st of SETS) {
    const tr2 = document.createElement("tr");
    [st.name, st.layout, String((st.rooms || []).length), String(Object.keys(st.props || {}).length)]
      .forEach(v => { const td = document.createElement("td"); td.textContent = v; tr2.appendChild(td); });
    tbl.appendChild(tr2);
  }
  host.appendChild(tbl);
}

/* -------------------------------------------------------------- calibration */
function setPPI(v) {
  S.ppi = clamp(Number(v) || 96, 30, 400);
  $("#ppiIn").value = S.ppi.toFixed(1);
  $("#ppiRange").value = clamp(S.ppi, 40, 260);
  drawRule(); updateRuleRead(); updateLamps(); markDirty();
  Store.set("ppi", S.ppi);
}
function updateRuleRead() {
  $("#ruleRead").textContent = "";
  const a = document.createElement("span");
  a.textContent = "tile ";
  const b = document.createElement("b");
  b.textContent = (S.zoom).toFixed(2) + " in";
  const c = document.createElement("span");
  c.textContent = "  \u00b7  " + tilePx().toFixed(1) + " px  \u00b7  " + S.ppi.toFixed(1) + " px/in";
  $("#ruleRead").append(a, b, c);
}
function updateLamps() {
  const trueInch = Math.abs(S.zoom - 1) < 1e-6;
  const l = $("#lampInch");
  l.className = "lamp " + (trueInch ? "ok" : "warn");
  $("#lampInchTxt").textContent = trueInch ? "true inch" : S.zoom.toFixed(2) + " in tiles";
  $("#lampSet").className = "lamp ok";
}

/* ------------------------------------------------------------------ camera */
let pan = null, tokDrag = null, objPress = null;

function screenToTile(cx, cy) {
  const r = cv.getBoundingClientRect();
  const s = tilePx();
  return [(cx - r.left - r.width / 2) / s + S.cam.x, (cy - r.top - r.height / 2) / s + S.cam.y];
}
function hitToken(cx, cy) {
  const [wx, wy] = screenToTile(cx, cy);
  for (let i = S.tokens.length - 1; i >= 0; i--) {
    const t = S.tokens[i];
    if (Math.hypot(wx - (t.x + .5), wy - (t.y + .5)) < t.scale * .5) return i;
  }
  return -1;
}
cv.addEventListener("pointerdown", (e) => {
  cv.focus();
  if (S.objTool || S.encTool) {
    // Placing takes the click, but a drag still pans: the press only commits
    // if the pointer has not travelled by the time it comes up.
    const [wx, wy] = screenToTile(e.clientX, e.clientY);
    objPress = { x: Math.floor(wx), y: Math.floor(wy), sx: e.clientX, sy: e.clientY };
  }
  const hit = hitToken(e.clientX, e.clientY);
  cv.setPointerCapture(e.pointerId);
  if (hit >= 0) {
    S.leadIdx = hit;
    tokDrag = { i: hit };
    paintTokenBar(); markDirty();
  } else {
    pan = { x: e.clientX, y: e.clientY, cx: S.cam.x, cy: S.cam.y };
    cv.classList.add("dragging");
  }
});
cv.addEventListener("pointermove", (e) => {
  if (tokDrag) {
    const [wx, wy] = screenToTile(e.clientX, e.clientY);
    const t = S.tokens[tokDrag.i];
    t.x = Math.round(wx - .5); t.y = Math.round(wy - .5);
    markDirty(); updateCartouche();
  } else if (pan) {
    const s = tilePx();
    S.cam.x = pan.cx - (e.clientX - pan.x) / s;
    S.cam.y = pan.cy - (e.clientY - pan.y) / s;
    markDirty(); updateCartouche();
  }
});
function endPointer(e) {
  if (objPress) {
    const moved = e && (Math.abs(e.clientX - objPress.sx) > 4 || Math.abs(e.clientY - objPress.sy) > 4);
    if (!moved) {
      if (S.encTool === "erase") {
        if (!removeEncounter(objPress.x, objPress.y)) toast("Nothing hidden there");
      } else if (S.encTool) {
        if (placeEncounter(objPress.x, objPress.y, S.encTool.kind, S.encTool.id, S.encRadius)) sweepSightings();
      } else if (S.objTool === "erase") {
        if (!removeObject(objPress.x, objPress.y)) toast("Nothing placed there");
      } else if (S.objTool) {
        placeObject(objPress.x, objPress.y, S.objTool);
      }
      paintObjState(); paintEncState(); markDirty();
    }
    objPress = null;
  }
  if (tokDrag) {
    const t = S.tokens[tokDrag.i];
    if (S.collide && isBlocked(t.x, t.y)) { const p = findOpen(t.x, t.y); t.x = p[0]; t.y = p[1]; }
    tokDrag = null; markDirty();
  }
  pan = null; cv.classList.remove("dragging");
  if (e && e.pointerId !== undefined && cv.hasPointerCapture && cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId);
}
cv.addEventListener("pointerup", endPointer);
cv.addEventListener("pointercancel", endPointer);

const ZOOMS = [0.5, 0.75, 1, 1.5, 2];
cv.addEventListener("wheel", (e) => {
  e.preventDefault();
  const i = ZOOMS.indexOf(S.zoom);
  const j = clamp((i < 0 ? 2 : i) + (e.deltaY > 0 ? -1 : 1), 0, ZOOMS.length - 1);
  if (ZOOMS[j] !== S.zoom) setZoom(ZOOMS[j]);
}, { passive: false });

function setZoom(z) {
  S.zoom = z; $("#zoomSel").value = String(z);
  updateRuleRead(); updateLamps(); markDirty();
}

cv.addEventListener("keydown", (e) => {
  const k = e.key.toLowerCase();
  if (k === "f" && !e.ctrlKey && !e.metaKey && !e.altKey) { toggleNoMenus(); e.preventDefault(); return; }
  if (k === "escape" && document.body.classList.contains("nomenus")) { setNoMenus(false); e.preventDefault(); return; }
  const step = e.shiftKey ? 5 : 1;
  let dx = 0, dy = 0;
  if (k === "arrowup" || k === "w") dy = -1;
  else if (k === "arrowdown" || k === "s") dy = 1;
  else if (k === "arrowleft" || k === "a") dx = -1;
  else if (k === "arrowright" || k === "d") dx = 1;
  else if (k === "tab" && S.tokens.length > 1) { e.preventDefault(); S.leadIdx = (S.leadIdx + 1) % S.tokens.length; paintTokenBar(); markDirty(); return; }
  else return;
  e.preventDefault();
  if (S.tokens.length && !e.altKey) { for (let i = 0; i < step; i++) moveLead(dx, dy); }
  else { S.cam.x += dx * step; S.cam.y += dy * step; markDirty(); updateCartouche(); }
});

/* --------------------------------------------------------------- cartouche */
function updateCartouche() {
  const tk = leadToken();
  const tx = tk ? tk.x : Math.round(S.cam.x), ty = tk ? tk.y : Math.round(S.cam.y);
  $("#placeName").textContent = placeName(tx, ty);
  const cx = floorDiv(tx, CHUNK), cy = floorDiv(ty, CHUNK);
  $("#placeSub").textContent = setById(S.setId).name + "  \u00b7  tile " + tx + ", " + ty + "  \u00b7  block " + cx + ", " + cy;
}

/* ------------------------------------------------------------- token strip */
function paintTokenBar() {
  const host = $("#tokenBar"); host.textContent = "";
  S.tokens.forEach((tk, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "tokchip";
    b.setAttribute("aria-pressed", String(i === S.leadIdx));
    const c = document.createElement("canvas"); c.width = 26; c.height = 26;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    g.drawImage(slotCanvas(tk.slot), 0, 0, 26, 26);
    const s = document.createElement("span");
    s.textContent = (S.slots[tk.slot] && S.slots[tk.slot].name) || ("Slot " + (tk.slot + 1));
    b.style.borderColor = tk.ring;
    b.append(c, s);
    b.addEventListener("click", () => { S.leadIdx = i; paintTokenBar(); markDirty(); updateCartouche(); });
    host.appendChild(b);
  });
}

/* --------------------------------------------------------------- slot strip */
function paintSlotThumbs() {
  const host = $("#slotRow"); host.textContent = "";
  S.slots.forEach((sl, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "slot";
    b.setAttribute("aria-pressed", String(i === S.activeSlot));
    b.title = sl.name;
    const c = document.createElement("canvas"); c.width = 64; c.height = 64;
    const g = c.getContext("2d"); g.imageSmoothingEnabled = false;
    g.drawImage(slotCanvas(i), 0, 0, 64, 64);
    const n = document.createElement("span"); n.className = "n"; n.textContent = sl.name;
    b.append(c, n);
    b.addEventListener("click", () => { S.activeSlot = i; syncSlotControls(); paintSlotThumbs(); drawPx(); });
    host.appendChild(b);
  });
}
function syncSlotControls() {
  const sl = S.slots[S.activeSlot];
  $("#spName").value = sl.name;
  $("#gridSize").value = String(sl.w);
  $("#gridRead").textContent = sl.w + " \u00d7 " + sl.h;
  paintSwatches();
  const tk = S.tokens.find(t => t.slot === S.activeSlot);
  if (tk) { $("#ringCol").value = tk.ring; $("#spScale").value = String(tk.scale); }
}
/* The library select is built from the data rather than typed into the markup,
   so a thirteenth sprite is one object in js/sprite/library.js and nothing else. */
/* The object grid is built from the current set's own prop dictionary, so it is
   themed per set with no separate catalogue to keep in step, and a seventh set
   gets a full object library the moment its props are written. */
/* The menus go away and the surface takes the whole window. Real full screen is
   requested as well, but it is allowed to fail: some browsers refuse it from
   file:// or without a gesture they recognise, and the mode still has to work
   when it does. The class is what hides the chrome; fullscreen is a bonus. */
function setNoMenus(on) {
  document.body.classList.toggle("nomenus", !!on);
  $("#fullExit").hidden = !on;
  $("#fullBtn").setAttribute("aria-pressed", String(!!on));
  if (on) {
    const p = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
    if (p && p.catch) p.catch(() => {});
    toast("Menus hidden. Press F or Escape to bring them back.");
  } else if (document.fullscreenElement && document.exitFullscreen) {
    const p = document.exitFullscreen();
    if (p && p.catch) p.catch(() => {});
  }
  resizeCanvas(); drawRule(); markDirty();
  cv.focus();
}
function toggleNoMenus() { setNoMenus(!document.body.classList.contains("nomenus")); }

/* The picker is built from the bestiary and filtered by the current set, with
   entries that do not suit it kept at the end rather than removed: a mannequin
   in the crypt is a judgement for the person running the table. */
let encKind = "monster";
function paintEncGrid() {
  const wrap = $("#encGrid");
  wrap.textContent = "";
  const set = setById(S.setId);
  for (const it of bestiary(encKind)) {
    const b = document.createElement("button");
    b.className = "objbtn";
    b.type = "button";
    b.dataset.enc = it.id;
    b.setAttribute("aria-pressed", String(S.encTool && S.encTool.id === it.id && S.encTool.kind === encKind));
    b.title = it.name + (it.fits ? "" : ", not typical of this set");
    if (!it.fits) b.style.opacity = ".62";
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const g = c.getContext("2d");
    if (g) {
      try {
        if (encKind === "trap") drawProp(g, 0, 0, 40, bestiaryDef("trap", it.id), set.pal, 0, 0);
        else { const m = monsterCanvas(it.id); if (m) { g.imageSmoothingEnabled = false; g.drawImage(m, 0, 0, 40, 40); } }
      } catch (err) { /* a bad entry must not empty the picker */ }
    }
    b.appendChild(c);
    const lab = document.createElement("span");
    lab.textContent = it.name;
    b.appendChild(lab);
    b.addEventListener("click", () => setEncTool(
      (S.encTool && S.encTool.id === it.id && S.encTool.kind === encKind) ? null : { kind: encKind, id: it.id }));
    wrap.appendChild(b);
  }
  paintEncState();
}
function setEncTool(v) {
  S.encTool = v;
  if (v) S.objTool = null;
  paintEncState(); paintObjState();
  if (v === "erase") toast("Click a placed encounter to take it off");
  else if (v) toast("Click the surface to hide it there");
}
function paintEncState() {
  $$("#encGrid .objbtn").forEach(b => b.setAttribute("aria-pressed",
    String(!!S.encTool && S.encTool !== "erase" && S.encTool.id === b.dataset.enc && S.encTool.kind === encKind)));
  $("#encMon").setAttribute("aria-pressed", String(encKind === "monster"));
  $("#encTrap").setAttribute("aria-pressed", String(encKind === "trap"));
  $("#encErase").setAttribute("aria-pressed", String(S.encTool === "erase"));
  $("#encOff").setAttribute("aria-pressed", String(!S.encTool));
  $("#encCount").textContent = String(encounterCount());
  $("#encHidden").textContent = String(hiddenCount());
  $("#dmView").checked = S.dmView;
  $("#dmbadge").hidden = !S.dmView;
  const sel = (S.encTool && S.encTool !== "erase") ? bestiary(S.encTool.kind).find(e => e.id === S.encTool.id) : null;
  $("#encNote").textContent = sel ? sel.note : "";
  if (S.encTool || S.objTool) cv.style.cursor = "crosshair"; else cv.style.cursor = "";
}

/* Called after anything that can move a token. Noticing is permanent, so this
   only ever turns sightings on. */
function sweepSightings() {
  const n = updateSightings();
  if (n) onSighting(n);
  return n;
}
/* The renderer calls this when a frame turns something up, so a token moved by
   any route at all announces what it walked into. */
function onSighting(n) {
  paintEncState();
  toast(n === 1 ? "Something has been noticed" : n + " things have been noticed");
}

function paintObjGrid() {
  const wrap = $("#objGrid");
  wrap.textContent = "";
  const set = setById(S.setId);
  for (const it of objCatalogue()) {
    const b = document.createElement("button");
    b.className = "objbtn";
    b.type = "button";
    b.dataset.obj = it.id;
    b.setAttribute("aria-pressed", String(S.objTool === it.id));
    b.title = it.name + (it.solid ? ", solid" : "");
    const c = document.createElement("canvas");
    c.width = c.height = 40;
    const g = c.getContext("2d");
    if (g) { try { drawProp(g, 0, 0, 40, set.props[it.id], set.pal, 0, 0); } catch (err) { /* a bad prop must not empty the grid */ } }
    b.appendChild(c);
    const lab = document.createElement("span");
    lab.textContent = it.name;
    b.appendChild(lab);
    if (it.solid) { const s2 = document.createElement("span"); s2.className = "on"; s2.textContent = "SOLID"; b.appendChild(s2); }
    b.addEventListener("click", () => setObjTool(S.objTool === it.id ? null : it.id));
    wrap.appendChild(b);
  }
  paintObjState();
}
function setObjTool(v) {
  S.objTool = v;
  paintObjState();
  if (v === "erase") toast("Click a placed object to take it off");
  else if (v) toast("Click the surface to put it down. Drag still pans.");
}
function paintObjState() {
  $$("#objGrid .objbtn").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.obj === S.objTool)));
  $("#objErase").setAttribute("aria-pressed", String(S.objTool === "erase"));
  $("#objOff").setAttribute("aria-pressed", String(!S.objTool));
  $("#objCount").textContent = String(objectCount());
  cv.style.cursor = S.objTool ? "crosshair" : "";
}

function paintSpriteLibrary() {
  const sel = $("#spriteSel");
  sel.textContent = "";
  const groups = [];
  for (const sp of SPRITES) if (groups.indexOf(sp.group) < 0) groups.push(sp.group);
  for (const g of groups) {
    const og = document.createElement("optgroup");
    og.label = g;
    for (const sp of SPRITES.filter(s => s.group === g)) {
      const o = document.createElement("option");
      o.value = sp.id; o.textContent = sp.name;
      og.appendChild(o);
    }
    sel.appendChild(og);
  }
  showSpriteNote();
}
function showSpriteNote() {
  const sp = spriteById($("#spriteSel").value);
  $("#spriteNote").textContent = sp ? sp.note : "";
}

function paintSwatches() {
  const host = $("#swatches"); host.textContent = "";
  const sl = S.slots[S.activeSlot];
  const list = ["transparent"].concat(sl.pal);
  list.forEach((c) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "sw";
    b.setAttribute("aria-pressed", String(c === PEN.ink || (c === "transparent" && PEN.ink === null)));
    b.setAttribute("aria-label", c === "transparent" ? "Transparent" : c);
    if (c === "transparent") { b.style.background = "repeating-conic-gradient(#333 0 25%, #555 0 50%) 0 0/8px 8px"; }
    else b.style.background = c;
    b.addEventListener("click", () => { PEN.ink = c === "transparent" ? null : c; paintSwatches(); });
    host.appendChild(b);
  });
}

/* ----------------------------------------------------------- editor events */
pxCv.addEventListener("pointerdown", (e) => {
  e.preventDefault(); pxCv.setPointerCapture(e.pointerId);
  const sl = S.slots[S.activeSlot];
  const [x, y] = pxCell(e);
  pushUndo(S.activeSlot);
  PEN.drawing = true; PEN.dragStart = [x, y];
  if (PEN.tool === "pen") setPixel(sl.data, sl, x, y, PEN.ink);
  else if (PEN.tool === "erase") setPixel(sl.data, sl, x, y, null);
  else if (PEN.tool === "fill") floodFill(sl.data, sl, x, y, PEN.ink);
  else PEN.preview = sl.data.slice();
  slotChanged(S.activeSlot);
});
pxCv.addEventListener("pointermove", (e) => {
  if (!PEN.drawing) return;
  const sl = S.slots[S.activeSlot];
  const [x, y] = pxCell(e);
  if (PEN.tool === "pen") { setPixel(sl.data, sl, x, y, PEN.ink); slotChanged(S.activeSlot); }
  else if (PEN.tool === "erase") { setPixel(sl.data, sl, x, y, null); slotChanged(S.activeSlot); }
  else if (PEN.tool === "line" || PEN.tool === "rect") {
    PEN.preview = sl.data.slice();
    if (PEN.tool === "line") lineInto(PEN.preview, sl, PEN.dragStart[0], PEN.dragStart[1], x, y, PEN.ink);
    else rectInto(PEN.preview, sl, PEN.dragStart[0], PEN.dragStart[1], x, y, PEN.ink);
    drawPx();
  }
});
pxCv.addEventListener("pointerup", (e) => {
  if (!PEN.drawing) return;
  const sl = S.slots[S.activeSlot];
  const [x, y] = pxCell(e);
  if (PEN.tool === "line") lineInto(sl.data, sl, PEN.dragStart[0], PEN.dragStart[1], x, y, PEN.ink);
  else if (PEN.tool === "rect") rectInto(sl.data, sl, PEN.dragStart[0], PEN.dragStart[1], x, y, PEN.ink);
  PEN.drawing = false; PEN.preview = null;
  slotChanged(S.activeSlot);
});

/* ------------------------------------------------------------------- files */
function tableToJSON() {
  return {
    app: APP, version: VERSION, schema: 3,
    set: S.setId, seed: S.seed, ppi: S.ppi, zoom: S.zoom,
    cam: { x: S.cam.x, y: S.cam.y },
    view: { grid: S.grid, atmo: S.atmo, labels: S.labels, follow: S.follow, collide: S.collide, footing: S.footing, theme: S.theme },
    objects: S.objects,
    encounters: S.encounters,
    leadIdx: S.leadIdx,
    tokens: S.tokens.map(t => ({ slot: t.slot, x: t.x, y: t.y, ring: t.ring, scale: t.scale })),
    slots: S.slots.map(s => ({ name: s.name, w: s.w, h: s.h, pal: s.pal.slice(), data: s.data.slice() }))
  };
}
const HEX = /^#[0-9a-fA-F]{6}$/;
function safeHex(v, d) { return (typeof v === "string" && HEX.test(v)) ? v : d; }
function safeNum(v, d, lo, hi) { const n = Number(v); return Number.isFinite(n) ? clamp(n, lo, hi) : d; }
function safeStr(v, d, max) { return typeof v === "string" ? v.slice(0, max || 40) : d; }

function loadTable(obj) {
  if (!obj || obj.app !== APP) throw new Error("Not a SANDTABLE table file");
  // Schema 1 predates placed objects and the footing outline. It still loads:
  // an older file simply has no objects, which is exactly what it meant.
  const schema = Number(obj.schema);
  if (!(schema >= 1 && schema <= 3)) throw new Error("Unknown schema " + obj.schema);
  const setOk = SETS.some(s => s.id === obj.set);
  S.setId = setOk ? obj.set : SETS[0].id;
  setSeed(safeStr(obj.seed, "OAKUM-1848", 40), true);
  setPPI(safeNum(obj.ppi, 96, 30, 400));
  setZoom(ZOOMS.includes(Number(obj.zoom)) ? Number(obj.zoom) : 1);
  S.cam.x = safeNum(obj.cam && obj.cam.x, 0.5, -1e6, 1e6);
  S.cam.y = safeNum(obj.cam && obj.cam.y, 0.5, -1e6, 1e6);
  const v = obj.view || {};
  S.grid = v.grid !== false; S.atmo = v.atmo !== false; S.labels = v.labels !== false;
  S.follow = v.follow !== false; S.collide = v.collide !== false;
  S.footing = v.footing !== false;
  S.objects = sanitizeObjects(obj.objects);
  S.objTool = null;
  S.encounters = sanitizeEncounters(obj.encounters);
  S.encTool = null;
  /* The referee view is deliberately NOT restored from the file. A table file
     is the thing you hand to somebody, and it must not arrive with every hidden
     monster on display because of how the person who saved it had their screen
     set up. */
  S.dmView = false;
  applyTheme(["night", "day", "hc"].includes(v.theme) ? v.theme : "night");

  if (Array.isArray(obj.slots)) {
    obj.slots.slice(0, 4).forEach((sd, i) => {
      const w = safeNum(sd.w, 24, 4, 64) | 0;
      const sl = { name: safeStr(sd.name, "Figure " + (i + 1), 18), w, h: w, pal: [], data: new Array(w * w).fill(null), _cv: null, _dirty: true };
      const pal = Array.isArray(sd.pal) ? sd.pal : DEFAULT_PAL;
      sl.pal = pal.slice(0, 32).map(c => safeHex(c, "#000000"));
      if (!sl.pal.length) sl.pal = DEFAULT_PAL.slice();
      const d = Array.isArray(sd.data) ? sd.data : [];
      for (let k = 0; k < w * w; k++) sl.data[k] = safeHex(d[k], null);
      S.slots[i] = sl;
    });
  }
  S.tokens = [];
  if (Array.isArray(obj.tokens)) {
    obj.tokens.slice(0, MAXTOK).forEach(t => {
      const slot = safeNum(t.slot, 0, 0, 3) | 0;
      S.tokens.push({ slot, x: safeNum(t.x, 0, -1e6, 1e6) | 0, y: safeNum(t.y, 0, -1e6, 1e6) | 0, ring: safeHex(t.ring, "#c9974b"), scale: safeNum(t.scale, 1, .25, 4) });
    });
  }
  S.leadIdx = clamp(safeNum(obj.leadIdx, 0, 0, 3) | 0, 0, Math.max(0, S.tokens.length - 1));

  invalidateWorld();
  paintSetGrid(); paintSetDoc(); paintObjGrid(); paintEncGrid(); paintSlotThumbs(); paintTokenBar(); syncSlotControls(); drawPx();
  $("#gridOn").checked = S.grid; $("#atmoOn").checked = S.atmo; $("#labelOn").checked = S.labels;
  $("#followOn").checked = S.follow; $("#collideOn").checked = S.collide;
  $("#footingOn").checked = S.footing;
  $("#lampSetTxt").textContent = setById(S.setId).name;
  markDirty(); updateCartouche(); updateLamps();
}
function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}
function setSeed(str, quiet) {
  S.seed = str || "OAKUM";
  S.seedN = strHash(S.seed);
  $("#seedIn").value = S.seed;
  invalidateWorld();
  if (!quiet) { markDirty(); updateCartouche(); Store.set("seed", S.seed); }
}
function applyTheme(t) {
  S.theme = t;
  document.documentElement.setAttribute("data-theme", t);
  $("#themeSel").value = t;
  drawRule(); markDirty();
  Store.set("theme", t);
}

/* ----------------------------------------------------------------- binding */
function bindUI() {
  $("#seedIn").addEventListener("change", e => setSeed(e.target.value.trim().slice(0, 40)));
  $("#seedRoll").addEventListener("click", () => {
    const words = ["OAKUM", "GRIST", "MARROW", "VESPER", "CINDER", "HOLLOW", "BRINE", "TALLOW", "QUARRY", "LANTERN", "SABLE", "FLINT"];
    const w = words[Math.floor(Math.random() * words.length)];
    setSeed(w + "-" + (1000 + Math.floor(Math.random() * 9000)));
  });

  $("#ppiIn").addEventListener("change", e => setPPI(e.target.value));
  $("#ppiRange").addEventListener("input", e => setPPI(e.target.value));
  $("#ppiReset").addEventListener("click", () => setPPI(96));
  $("#calRef").addEventListener("change", e => { S.calRef = parseFloat(e.target.value); drawRule(); });
  $("#calcPpi").addEventListener("click", () => {
    const d = parseFloat($("#diagIn").value), w = parseFloat($("#resW").value), h = parseFloat($("#resH").value);
    if (!(d > 0 && w > 0 && h > 0)) return toast("Fill in diagonal, width and height first");
    const devicePPI = Math.hypot(w, h) / d;
    setPPI(devicePPI / (window.devicePixelRatio || 1));
    toast("Panel is " + devicePPI.toFixed(1) + " physical px/in");
  });

  $("#zoomSel").addEventListener("change", e => setZoom(parseFloat(e.target.value)));
  const chk = (id, key, after) => $(id).addEventListener("change", e => { S[key] = e.target.checked; markDirty(); if (after) after(); });
  chk("#gridOn", "grid"); chk("#atmoOn", "atmo"); chk("#labelOn", "labels");
  chk("#followOn", "follow"); chk("#collideOn", "collide"); chk("#footingOn", "footing");
  $("#goOrigin").addEventListener("click", () => { S.cam.x = .5; S.cam.y = .5; markDirty(); updateCartouche(); });
  $("#goToken").addEventListener("click", () => { const t = leadToken(); if (!t) return toast("No token on the table"); S.cam.x = t.x + .5; S.cam.y = t.y + .5; markDirty(); });
  $("#fullBtn").addEventListener("click", toggleNoMenus);
  $("#fullExit").addEventListener("click", () => setNoMenus(false));
  document.addEventListener("fullscreenchange", () => {
    // Leaving by Escape does not go through the button, so the class follows
    // the browser rather than the other way round.
    if (!document.fullscreenElement && document.body.classList.contains("nomenus")) setNoMenus(false);
  });
  $("#pngBtn").addEventListener("click", exportPNG);

  $$("[data-tool]").forEach(b => b.addEventListener("click", () => {
    PEN.tool = b.dataset.tool;
    $$("[data-tool]").forEach(o => o.setAttribute("aria-pressed", String(o === b)));
  }));
  $("#undoBtn").addEventListener("click", () => doUndo(S.activeSlot));
  $("#redoBtn").addEventListener("click", () => doRedo(S.activeSlot));
  $("#clearBtn").addEventListener("click", () => { pushUndo(S.activeSlot); S.slots[S.activeSlot].data.fill(null); slotChanged(S.activeSlot); });
  $("#stampBtn").addEventListener("click", () => stampFigure(S.activeSlot));
  paintEncGrid();
  $("#encMon").addEventListener("click", () => { encKind = "monster"; S.encTool = null; paintEncGrid(); });
  $("#encTrap").addEventListener("click", () => { encKind = "trap"; S.encTool = null; paintEncGrid(); });
  $("#encErase").addEventListener("click", () => setEncTool(S.encTool === "erase" ? null : "erase"));
  $("#encOff").addEventListener("click", () => setEncTool(null));
  $("#encR").addEventListener("change", e => {
    S.encRadius = clamp(Math.round(Number(e.target.value) || 2), 0, 12);
    e.target.value = String(S.encRadius);
  });
  $("#dmView").addEventListener("change", e => {
    S.dmView = !!e.target.checked;
    paintEncState(); markDirty();
    toast(S.dmView ? "Referee view on. The badge says so while it is." : "Referee view off");
  });
  $("#encForget").addEventListener("click", () => {
    const n = forgetSightings();
    sweepSightings(); paintEncState(); markDirty();
    toast(n ? "Forgot " + n + " sighting" + (n === 1 ? "" : "s") + ". Anything still in range is noticed again at once." : "Nothing had been noticed yet");
  });
  $("#encClear").addEventListener("click", () => {
    const n = clearEncounters();
    paintEncState(); markDirty();
    toast(n ? "Took away " + n + " encounter" + (n === 1 ? "" : "s") : "Nothing was hidden here");
  });
  paintObjGrid();
  $("#objErase").addEventListener("click", () => setObjTool(S.objTool === "erase" ? null : "erase"));
  $("#objOff").addEventListener("click", () => setObjTool(null));
  $("#objClear").addEventListener("click", () => {
    const n = clearObjects();
    paintObjState(); markDirty();
    toast(n ? "Took off " + n + " object" + (n === 1 ? "" : "s") : "Nothing was placed");
  });
  paintSpriteLibrary();
  $("#spriteSel").addEventListener("change", showSpriteNote);
  $("#spriteLoad").addEventListener("click", () => {
    const id = $("#spriteSel").value;
    if (loadSprite(id, S.activeSlot)) {
      syncSlotControls();
      toast(spriteById(id).name + " loaded into slot " + (S.activeSlot + 1) + ". Every pixel is yours.");
    }
  });
  $("#addSwatch").addEventListener("click", () => {
    const c = $("#inkCol").value.toLowerCase();
    const sl = S.slots[S.activeSlot];
    if (!sl.pal.includes(c)) sl.pal.push(c);
    PEN.ink = c; paintSwatches();
  });
  $("#inkCol").addEventListener("input", e => { PEN.ink = e.target.value.toLowerCase(); paintSwatches(); });
  $("#gridSize").addEventListener("change", e => {
    const n = parseInt(e.target.value, 10);
    const sl = S.slots[S.activeSlot];
    pushUndo(S.activeSlot);
    const old = sl.data, ow = sl.w;
    sl.w = sl.h = n; sl.data = new Array(n * n).fill(null);
    for (let y = 0; y < Math.min(n, ow); y++) for (let x = 0; x < Math.min(n, ow); x++) sl.data[y * n + x] = old[y * ow + x];
    $("#gridRead").textContent = n + " \u00d7 " + n;
    slotChanged(S.activeSlot);
  });
  $("#spName").addEventListener("change", e => {
    S.slots[S.activeSlot].name = e.target.value.slice(0, 18) || ("Figure " + (S.activeSlot + 1));
    paintSlotThumbs(); paintTokenBar(); markDirty();
  });
  $("#ringCol").addEventListener("input", e => { const tk = S.tokens.find(t => t.slot === S.activeSlot); if (tk) { tk.ring = e.target.value; paintTokenBar(); markDirty(); } });
  $("#spScale").addEventListener("change", e => { const tk = S.tokens.find(t => t.slot === S.activeSlot); if (tk) { tk.scale = parseFloat(e.target.value); markDirty(); } });
  $("#slotPlace").addEventListener("click", placeActive);
  $("#slotLift").addEventListener("click", liftActive);

  $("#saveBtn").addEventListener("click", () => {
    download("sandtable-" + S.setId + "-" + S.seed.toLowerCase().replace(/[^a-z0-9]+/g, "-") + ".json",
      new Blob([JSON.stringify(tableToJSON())], { type: "application/json" }));
    toast("Table saved");
  });
  $("#loadBtn").addEventListener("click", () => $("#fileIn").click());
  $("#fileIn").addEventListener("change", async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    try { loadTable(JSON.parse(await f.text())); toast("Table opened"); }
    catch (err) { toast("Could not open that file: " + err.message); dlog(err); }
    e.target.value = "";
  });
  $("#themeSel").addEventListener("change", e => applyTheme(e.target.value));
  $("#debugOn").addEventListener("change", e => { S.debug = e.target.checked; toast(S.debug ? "Debug logging on, see the console" : "Debug logging off"); });
  $("#testBtn").addEventListener("click", ST.runSelfTest);
  $("#aboutBtn").addEventListener("click", ST.showAbout);
  $("#dlgClose").addEventListener("click", () => $("#dlg").close());

  $("#railToggle").addEventListener("click", () => {
    const r = $("#rail"), open = r.classList.toggle("open");
    $("#railToggle").setAttribute("aria-expanded", String(open));
  });

  ruleCv.addEventListener("pointerdown", e => { S.ruleDragging = true; ruleCv.setPointerCapture(e.pointerId); ruleSet(e.clientX); });
  ruleCv.addEventListener("pointermove", e => { if (S.ruleDragging) ruleSet(e.clientX); });
  ruleCv.addEventListener("pointerup", () => { S.ruleDragging = false; });
  ruleCv.addEventListener("pointercancel", () => { S.ruleDragging = false; });
  ruleCv.setAttribute("tabindex", "0");
  ruleCv.addEventListener("keydown", e => {
    if (e.key === "ArrowLeft") { setPPI(S.ppi - (e.shiftKey ? 5 : 0.5)); e.preventDefault(); }
    if (e.key === "ArrowRight") { setPPI(S.ppi + (e.shiftKey ? 5 : 0.5)); e.preventDefault(); }
  });

  window.addEventListener("resize", () => { resizeCanvas(); drawRule(); });
}

function exportPNG() {
  const out = document.createElement("canvas");
  out.width = cv.width; out.height = cv.height;
  const g = out.getContext("2d");
  g.drawImage(cv, 0, 0);
  g.setTransform(DPR, 0, 0, DPR, 0, 0);
  const set = setById(S.setId);
  const txt = APP + " " + set.name + "  \u00b7  seed " + S.seed + "  \u00b7  " + S.zoom.toFixed(2) + " in per tile";
  g.font = "11px ui-monospace, Menlo, monospace"; g.textBaseline = "bottom";
  const w = g.measureText(txt).width;
  g.fillStyle = "rgba(0,0,0,.62)"; g.fillRect(6, VH - 24, w + 14, 18);
  g.fillStyle = "#e9e7e2"; g.fillText(txt, 13, VH - 9);
  out.toBlob(b => { download("sandtable-view-" + Date.now() + ".png", b); toast("View saved as PNG"); });
}

Object.assign(ST, { onSighting, paintEncGrid, paintEncState, sweepSightings, HEX, ZOOMS, applyTheme, bindUI, download, endPointer, exportPNG, hitToken, loadTable, paintSetDoc, paintSetGrid, paintSlotThumbs, paintSwatches, paintTokenBar, pan, safeHex, safeNum, safeStr, screenToTile, selectSet, setPPI, setSeed, setZoom, syncSlotControls, tableToJSON, tokDrag, updateCartouche, updateLamps, updateRuleRead });
})(window.SANDTABLE = window.SANDTABLE || {});
