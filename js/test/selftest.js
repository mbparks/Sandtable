/* SANDTABLE :: js/test/selftest.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/test/selftest.js"] = "1.4.0";
const { $, APP, CHUNK, SPRITES, MONSTERS, TRAPS, MAXNOTICE, bestiary, clearEncounters, encAt, forgetSightings, placeEncounter, removeEncounter, sanitizeEncounters, updateSightings, objAt, objCatalogue, placeObject, removeObject, clearObjects, sanitizeObjects, drawFooting, decodeSprite, loadSprite, spriteById, doUndo, slotChanged, DIRS4, IX, LAYOUTS, MAXTOK, S, SETS, SOLID, Store, T, VERSION, applyTheme, bindUI, chunkParentEdge, col, cv, dlog, drawPx, drawRule, edgeGate, findOpen, floodFill, generateChunk, getChunk, hash32, inChunk, initSlots, invalidateWorld, isBlocked, lineInto, loadTable, paintSetDoc, paintSetGrid, paintSlotThumbs, paintTokenBar, placeActive, placeName, rectInto, registerSet, render, resizeCanvas, rngFrom, safeHex, setById, setPPI, setSeed, setZoom, stampFigure, strHash, syncSlotControls, tableToJSON, tileAt, tilePx, updateCartouche, updateLamps, updateRuleRead } = ST;

/* ============================================================================
   SELF TEST
   Runs against the live app, in the page, on demand. Nothing here reaches the
   network and nothing here writes to the user's table.
   ========================================================================== */
function runSelfTest() {
  const out = [];
  let pass = 0, fail = 0;
  const ok = (name, cond, detail) => {
    if (cond) { pass++; out.push(["pass", "PASS  " + name]); }
    else { fail++; out.push(["fail", "FAIL  " + name + (detail ? "   (" + detail + ")" : "")]); }
  };
  const group = (n) => out.push(["", "\n--- " + n + " ---"]);
  const snapshot = JSON.parse(JSON.stringify(tableToJSON()));

  try {
    group("hashing and randomness");
    ok("hash32 is a pure function", hash32(1, 2, 3, 4) === hash32(1, 2, 3, 4));
    ok("hash32 separates neighbours", hash32(1, 2, 3, 4) !== hash32(1, 2, 3, 5));
    ok("hash32 stays a uint32", (() => { for (let i = 0; i < 400; i++) { const h = hash32(i, i * 7, i * 13, 3); if (h < 0 || h > 4294967295 || !Number.isInteger(h)) return false; } return true; })());
    ok("strHash is stable", strHash("OAKUM-1848") === strHash("OAKUM-1848") && strHash("a") !== strHash("b"));
    ok("rng replays from a seed", (() => { const a = rngFrom(99), b = rngFrom(99); for (let i = 0; i < 50; i++) if (a() !== b()) return false; return true; })());
    ok("rng stays in [0,1)", (() => { const r = rngFrom(5); for (let i = 0; i < 2000; i++) { const v = r(); if (v < 0 || v >= 1) return false; } return true; })());
    ok("rng.range covers both ends", (() => { const r = rngFrom(7); let lo = false, hi = false; for (let i = 0; i < 400; i++) { const v = r.range(3, 6); if (v < 3 || v > 6) return false; if (v === 3) lo = true; if (v === 6) hi = true; } return lo && hi; })());
    ok("rng.weighted honours weight zero", (() => { const r = rngFrom(11); for (let i = 0; i < 200; i++) if (r.weighted([{ id: "a", w: 0 }, { id: "b", w: 5 }]).id === "a") return false; return true; })());

    group("set definitions");
    ok("at least six sets are installed", SETS.length >= 6, SETS.length + " installed");
    ok("set ids are unique", new Set(SETS.map(s => s.id)).size === SETS.length);
    ok("every set names a layout that exists", SETS.every(s => typeof LAYOUTS[s.layout] === "function"));
    const PALKEYS = ["void", "voidAlt", "floor", "floorAlt", "grout", "wall", "wallFace", "wallEdge", "door", "doorAcc", "ink", "accent", "glow"];
    ok("every palette carries all thirteen keys", SETS.every(s => PALKEYS.every(k => /^#[0-9a-f]{6}$/i.test(s.pal[k] || ""))),
      SETS.filter(s => !PALKEYS.every(k => /^#[0-9a-f]{6}$/i.test(s.pal[k] || ""))).map(s => s.id).join(","));
    const badRef = [];
    for (const s of SETS) {
      for (const rt of (s.rooms || [])) for (const p of (rt.props || []).concat(rt.scatter || [])) if (!s.props[p.p]) badRef.push(s.id + ":" + rt.id + ":" + p.p);
      for (const p of ((s.halls && s.halls.scatter) || [])) if (!s.props[p.p]) badRef.push(s.id + ":hall:" + p.p);
    }
    ok("every prop a room asks for is defined", badRef.length === 0, badRef.join(" "));
    const KINDS = new Set(["r", "c", "l", "p", "a", "g"]);
    const badPart = [];
    for (const s of SETS) for (const [id, d] of Object.entries(s.props)) {
      if (!Array.isArray(d.parts) || !d.parts.length) badPart.push(s.id + ":" + id + ":empty");
      for (const pt of (d.parts || [])) {
        if (!KINDS.has(pt.k)) badPart.push(s.id + ":" + id + ":" + pt.k);
        for (const key of ["f", "s", "c"]) {
          const v = pt[key];
          if (typeof v === "string" && v[0] === "@" && !s.pal[v.slice(1)]) badPart.push(s.id + ":" + id + ":" + v);
        }
      }
    }
    ok("every prop part is a known primitive with a resolvable colour", badPart.length === 0, badPart.slice(0, 6).join(" "));
    ok("every set has at least six room types", SETS.every(s => (s.rooms || []).length >= 6));
    ok("registerSet rejects a duplicate id", (() => { try { registerSet({ id: SETS[0].id, layout: "rooms" }); return false; } catch (e) { return true; } })());
    ok("registerSet rejects an unknown layout", (() => { try { registerSet({ id: "zzz-test", layout: "nope" }); return false; } catch (e) { return true; } })());

    group("the infinite plane");
    const savedSet = S.setId, savedSeed = S.seedN;
    S.seedN = strHash("TEST-SEED");
    let allSame = true, kindOK = true;
    for (const st of SETS) {
      S.setId = st.id; invalidateWorld();
      const a = generateChunk(3, -2), b = generateChunk(3, -2);
      for (let i = 0; i < CHUNK * CHUNK; i++) {
        if (a.kind[i] !== b.kind[i] || a.prop[i] !== b.prop[i] || a.room[i] !== b.room[i]) allSame = false;
        if (a.kind[i] < 0 || a.kind[i] > 9) kindOK = false;
      }
    }
    ok("a chunk regenerates identically in every set", allSame);
    ok("every tile kind is inside the vocabulary", kindOK);

    let gateAgree = true;
    for (const st of SETS) {
      S.setId = st.id; invalidateWorld();
      for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) {
        const g1 = edgeGate("V", cx, cy, S.seedN), g2 = edgeGate("V", cx, cy, S.seedN);
        if (g1.open !== g2.open || g1.pos !== g2.pos) gateAgree = false;
        if (g1.open) {
          const left = getChunk(cx, cy), right = getChunk(cx + 1, cy);
          const a1 = left.kind[IX(CHUNK - 1, g1.pos)], a2 = right.kind[IX(0, g1.pos)];
          if (SOLID.has(a1) || SOLID.has(a2)) gateAgree = false;
        }
      }
    }
    ok("an open gate is walkable from both chunks at the same tile", gateAgree);

    ok("the parent edge always steps toward chunk 0,0", (() => {
      for (let cy = -6; cy <= 6; cy++) for (let cx = -6; cx <= 6; cx++) {
        if (!cx && !cy) { if (chunkParentEdge(0, 0, 1) !== null) return false; continue; }
        const e = chunkParentEdge(cx, cy, 1);
        if (!e) return false;
        const nx = e.k === "V" ? (cx > 0 ? cx - 1 : cx + 1) : cx;
        const ny = e.k === "H" ? (cy > 0 ? cy - 1 : cy + 1) : cy;
        if (Math.abs(nx) + Math.abs(ny) >= Math.abs(cx) + Math.abs(cy)) return false;
      }
      return true;
    })());

    // reachability: flood from the origin across a 5 by 5 block region
    let reachFail = "";
    for (const st of SETS) {
      S.setId = st.id; invalidateWorld();
      const start = findOpen(0, 0, 30);
      const seen = new Set(), q = [start];
      const lo = -2 * CHUNK, hi = 3 * CHUNK - 1;
      seen.add(start[0] + "," + start[1]);
      let guard = 60000;
      while (q.length && guard-- > 0) {
        const [x, y] = q.pop();
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nx = x + dx, ny = y + dy;
          if (nx < lo || ny < lo || nx > hi || ny > hi) continue;
          const k = nx + "," + ny;
          if (seen.has(k) || isBlocked(nx, ny)) continue;
          seen.add(k); q.push([nx, ny]);
        }
      }
      for (let cy = -2; cy <= 2; cy++) for (let cx = -2; cx <= 2; cx++) {
        let hit = false;
        for (let j = 0; j < CHUNK && !hit; j++) for (let i = 0; i < CHUNK && !hit; i++) {
          if (seen.has((cx * CHUNK + i) + "," + (cy * CHUNK + j))) hit = true;
        }
        if (!hit) reachFail += st.id + "@" + cx + "," + cy + " ";
      }
    }
    ok("every block in a five by five region is reachable on foot, in every set", reachFail === "", reachFail.slice(0, 90));

    let roomOK = true, dressOK = true;
    for (const st of SETS) {
      S.setId = st.id; invalidateWorld();
      const c = getChunk(1, 1);
      if (!c.rooms.length) roomOK = false;
      for (const r of c.rooms) { if (!r.name || !r.type) roomOK = false; }
      for (let i = 0; i < CHUNK * CHUNK; i++) if (c.prop[i] && !st.props[c.prop[i]]) dressOK = false;
    }
    ok("every generated chunk carries named rooms", roomOK);
    ok("every prop dropped on the floor exists in its set", dressOK);
    ok("furniture never seals a passage that the layout opened", (() => {
      for (const st of SETS) {
        S.setId = st.id; invalidateWorld();
        for (let cy = -1; cy <= 1; cy++) for (let cx = -1; cx <= 1; cx++) {
          const c = getChunk(cx, cy);
          const N = CHUNK * CHUNK;
          const passable = (i) => !SOLID.has(c.kind[i]);
          const free = (i) => passable(i) && !(c.prop[i] && st.props[c.prop[i]] && st.props[c.prop[i]].solid);
          // the largest component ignoring props must survive once props are on
          let seed = -1; for (let i = 0; i < N; i++) if (passable(i)) { seed = i; break; }
          if (seed < 0) continue;
          const seenA = new Set([seed]), qa = [seed];
          while (qa.length) { const q = qa.pop(); const x = q % CHUNK, y = (q / CHUNK) | 0;
            for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (!inChunk(nx, ny)) continue; const j = IX(nx, ny); if (seenA.has(j) || !passable(j)) continue; seenA.add(j); qa.push(j); } }
          const seenB = new Set([seed]), qb = [seed];
          while (qb.length) { const q = qb.pop(); const x = q % CHUNK, y = (q / CHUNK) | 0;
            for (const [dx, dy] of DIRS4) { const nx = x + dx, ny = y + dy; if (!inChunk(nx, ny)) continue; const j = IX(nx, ny); if (seenB.has(j) || !free(j)) continue; seenB.add(j); qb.push(j); } }
          for (const v of seenA) if (!seenB.has(v)) return false;
        }
      }
      return true;
    })());
    ok("props never land on a wall", (() => {
      for (const st of SETS) {
        S.setId = st.id; invalidateWorld();
        const c = getChunk(-1, 2);
        for (let i = 0; i < CHUNK * CHUNK; i++) if (c.prop[i] && (c.kind[i] === T.WALL || c.kind[i] === T.VOID)) return false;
      }
      return true;
    })());
    S.setId = savedSet; S.seedN = savedSeed; invalidateWorld();

    group("movement and placement");
    ok("findOpen returns walkable ground", (() => { for (let i = 0; i < 30; i++) { const p = findOpen(i * 7, -i * 5); if (isBlocked(p[0], p[1])) return false; } return true; })());
    ok("isBlocked agrees with the tile vocabulary", (() => {
      const t = tileAt(0, 0);
      return isBlocked(0, 0) === (SOLID.has(t.kind) || !!(t.prop && setById(S.setId).props[t.prop] && setById(S.setId).props[t.prop].solid));
    })());
    ok("a place always has a name", typeof placeName(0, 0) === "string" && placeName(0, 0).length > 0);

    group("the sprite bench");
    const probe = { w: 8, h: 8, data: new Array(64).fill(null) };
    lineInto(probe.data, probe, 0, 0, 7, 7, "#ffffff");
    ok("a diagonal line reaches both ends", probe.data[0] === "#ffffff" && probe.data[63] === "#ffffff");
    const probe2 = { w: 6, h: 6, data: new Array(36).fill(null) };
    rectInto(probe2.data, probe2, 1, 1, 4, 4, "#ff0000");
    ok("a rectangle is hollow", probe2.data[1 * 6 + 1] === "#ff0000" && probe2.data[2 * 6 + 2] === null);
    const probe3 = { w: 5, h: 5, data: new Array(25).fill(null) };
    floodFill(probe3.data, probe3, 2, 2, "#00ff00");
    ok("flood fill covers an empty field and terminates", probe3.data.every(v => v === "#00ff00"));
    ok("flood fill on an identical colour is a no operation", (() => { const p = { w: 4, h: 4, data: new Array(16).fill("#111111") }; floodFill(p.data, p, 0, 0, "#111111"); return p.data.every(v => v === "#111111"); })());
    ok("four slots exist and are square", S.slots.length === 4 && S.slots.every(s => s.w === s.h && s.data.length === s.w * s.h));
    ok("the table refuses a fifth token", (() => {
      const keep = S.tokens.slice();
      S.tokens = [0, 1, 2, 3].map(i => ({ slot: i, x: i, y: 0, ring: "#fff", scale: 1 }));
      const before = S.tokens.length; placeActive();
      const held = S.tokens.length === before && before === MAXTOK;
      S.tokens = keep; return held;
    })());

    group("the sprite library");
    ok("every default sprite decodes", (() => {
      for (const sp of SPRITES) { try { decodeSprite(sp); } catch (e) { out.push(["", "      " + e.message]); return false; } }
      return true;
    })());
    ok("sprite ids are unique", new Set(SPRITES.map(s => s.id)).size === SPRITES.length);
    ok("every sprite names a group and carries a note",
      SPRITES.every(s => s.group && s.note && s.name));
    ok("every sprite grid is square and on an offered grid size", (() => {
      const offered = [12, 16, 24, 32, 48];
      return SPRITES.every(s => { const d = decodeSprite(s); return d.w === d.h && offered.indexOf(d.w) >= 0; });
    })());
    ok("every sprite key entry is actually used by its grid", (() => {
      /* An unused key is a leftover from an edit and quietly misleads whoever
         picks the figure up next. */
      for (const sp of SPRITES) {
        const used = new Set();
        for (const r of sp.rows) for (const ch of r) if (ch !== ".") used.add(ch);
        for (const k of Object.keys(sp.pal)) if (!used.has(k)) { out.push(["", "      " + sp.id + " never uses '" + k + "'"]); return false; }
      }
      return true;
    })());
    ok("no sprite touches the outer edge on every side at once", (() => {
      /* A figure with no margin cannot be nudged, and reads as a filled tile
         rather than something standing on one. */
      return SPRITES.every(sp => { const d = decodeSprite(sp);
        let edge = 0;
        for (let x = 0; x < d.w; x++) { if (d.data[x]) edge++; if (d.data[(d.h - 1) * d.w + x]) edge++; }
        return edge < d.w;
      });
    })());
    ok("loading a sprite fills the slot and can be undone", (() => {
      const i = S.activeSlot;
      const before = S.slots[i].data.slice(), bw = S.slots[i].w;
      if (!loadSprite("knight", i)) return false;
      const filled = S.slots[i].data.some(v => v);
      const named = S.slots[i].name === "Knight";
      doUndo(i);
      const restored = S.slots[i].data.length === before.length && S.slots[i].data.every((v, k) => v === before[k]);
      S.slots[i].w = S.slots[i].h = bw; S.slots[i].data = before; slotChanged(i);
      return filled && named && restored;
    })());
    ok("a loaded sprite puts its own colours at the front of the palette", (() => {
      const i = S.activeSlot, before = S.slots[i].data.slice(), bw = S.slots[i].w, bp = S.slots[i].pal.slice();
      loadSprite("hazmat", i);
      const own = decodeSprite(spriteById("hazmat")).colours;
      const head = S.slots[i].pal.slice(0, own.length);
      const okHead = own.every(c => head.indexOf(c) >= 0);
      S.slots[i].w = S.slots[i].h = bw; S.slots[i].data = before; S.slots[i].pal = bp; slotChanged(i);
      return okHead;
    })());
    ok("a sprite that does not exist is refused rather than clearing the slot", (() => {
      const i = S.activeSlot, before = S.slots[i].data.slice();
      const r = loadSprite("no-such-figure", i);
      return r === false && S.slots[i].data.every((v, k) => v === before[k]);
    })());

    group("calibration");
    ok("the rule reads back the inch it was set to", (() => { const keep = S.ppi; setPPI(120); const good = Math.abs(tilePx() - 120 * S.zoom) < 1e-6; setPPI(keep); return good; })());
    ok("pixels per inch is clamped to a sane band", (() => { const keep = S.ppi; setPPI(9999); const hi = S.ppi === 400; setPPI(-4); const lo = S.ppi === 30; setPPI(keep); return hi && lo; })());
    ok("a 27 inch 2560 by 1440 panel computes near 109 ppi", Math.abs(Math.hypot(2560, 1440) / 27 - 108.79) < 0.1);
    ok("one tile at true scale is one inch of rule", (() => { const keep = S.zoom; setZoom(1); const good = Math.abs(tilePx() / S.ppi - 1) < 1e-9; setZoom(keep); return good; })());

    group("the table file");
    const j = tableToJSON();
    ok("the saved file names itself", j.app === APP && j.schema === 3 && j.version === VERSION);
    ok("a saved table survives a round trip", (() => {
      const before = JSON.stringify(tableToJSON());
      loadTable(JSON.parse(before));
      return JSON.stringify(tableToJSON()) === before;
    })());
    ok("a foreign file is refused", (() => { try { loadTable({ app: "SOMETHING", schema: 1 }); return false; } catch (e) { return true; } })());
    ok("a future schema is refused", (() => { try { loadTable({ app: APP, schema: 99 }); return false; } catch (e) { return true; } })());
    ok("an imported colour that is not a colour is dropped", safeHex("javascript:alert(1)", null) === null && safeHex("#aabbcc", null) === "#aabbcc");
    ok("an imported set id that does not exist falls back", (() => {
      const keep = JSON.parse(JSON.stringify(tableToJSON()));
      loadTable(Object.assign({}, keep, { set: "not-a-set" }));
      const good = SETS.some(s => s.id === S.setId);
      loadTable(keep); return good;
    })());

    group("placed objects");
    ok("every set offers an object library drawn for it", (() => {
      const keep = S.setId;
      let okAll = true;
      for (const st of SETS) { S.setId = st.id; if (objCatalogue().length < 8) okAll = false; }
      S.setId = keep;
      return okAll;
    })(), "smallest library");
    ok("an object can be placed, found and taken off", (() => {
      const p = findOpen(0, 0, 60), id = objCatalogue()[0].id;
      const had = objAt(p[0], p[1]);
      if (had) removeObject(p[0], p[1]);
      const put = placeObject(p[0], p[1], id);
      const found = objAt(p[0], p[1]) === id;
      const gone = removeObject(p[0], p[1]) && objAt(p[0], p[1]) === null;
      return put && found && gone;
    })());
    ok("nothing can be placed inside a wall", (() => {
      let wall = null;
      for (let y = -20; y < 20 && !wall; y++) for (let x = -20; x < 20; x++) if (SOLID.has(tileAt(x, y).kind)) { wall = [x, y]; break; }
      if (!wall) return false;
      const r = placeObject(wall[0], wall[1], objCatalogue()[0].id);
      return r === false && objAt(wall[0], wall[1]) === null;
    })());
    ok("objects belong to their set and do not leak across", (() => {
      const keep = S.setId;
      S.setId = "crypt"; const p = findOpen(4, 4, 60);
      placeObject(p[0], p[1], objCatalogue()[0].id);
      S.setId = "galleria";
      const leaked = objAt(p[0], p[1]);
      S.setId = "crypt"; const still = objAt(p[0], p[1]);
      clearObjects("crypt"); S.setId = keep;
      return leaked === null && still !== null;
    })());
    ok("a solid placed object blocks the way and a scatter piece does not", (() => {
      const keep = S.setId; S.setId = "crypt";
      const cat = objCatalogue();
      const solid = cat.find(o => o.solid), loose = cat.find(o => !o.solid);
      if (!solid || !loose) { S.setId = keep; return false; }
      const a = findOpen(9, 9, 60);
      placeObject(a[0], a[1], solid.id);
      const blocked = isBlocked(a[0], a[1]);
      removeObject(a[0], a[1]);
      placeObject(a[0], a[1], loose.id);
      const walkable = !isBlocked(a[0], a[1]);
      clearObjects("crypt"); S.setId = keep;
      return blocked && walkable;
    })());
    ok("a chunk cache flush does not take placed objects with it", (() => {
      const p = findOpen(2, 2, 60), id = objCatalogue()[0].id;
      placeObject(p[0], p[1], id);
      invalidateWorld();
      const survived = objAt(p[0], p[1]) === id;
      removeObject(p[0], p[1]);
      return survived;
    })());
    ok("a hostile object file never survives import", (() => {
      const dirty = { crypt: { "1,1": "pillar", "2,2": "__proto__", "bad key": "pillar", "3,3": 7 }, nosuchset: { "0,0": "pillar" } };
      const clean = sanitizeObjects(dirty);
      return !clean.nosuchset && Object.keys(clean.crypt).length === 1 && clean.crypt["1,1"] === "pillar";
    })());
    ok("an object file cannot flood the table", (() => {
      const big = { crypt: {} };
      for (let i = 0; i < 9000; i++) big.crypt[i + ",0"] = "pillar";
      return Object.keys(sanitizeObjects(big).crypt).length <= 4000;
    })());

    group("hidden encounters");
    ok("a monster and a trap can be hidden, found and taken away", (() => {
      const p = findOpen(30, 30, 60);
      clearEncounters();
      const a = placeEncounter(p[0], p[1], "monster", "crawler", 2);
      const e = encAt(p[0], p[1]);
      const ok1 = a && e && e.kind === "monster" && e.id === "crawler" && e.seen === false;
      const gone = removeEncounter(p[0], p[1]) && encAt(p[0], p[1]) === null;
      return ok1 && gone;
    })());
    ok("A HIDDEN ENCOUNTER CHANGES NOTHING A PLAYER CAN SEE", (() => {
      /* This is the feature. If an encounter touched collision, a token would
         bump into a monster nobody has met and the footing outline would draw a
         bright box around the secret. Compare the entire walkable map of a
         region with and without something hidden in it. */
      clearEncounters();
      const p = findOpen(40, 40, 60);
      const before = [];
      for (let y = p[1] - 6; y <= p[1] + 6; y++) for (let x = p[0] - 6; x <= p[0] + 6; x++) before.push(isBlocked(x, y));
      placeEncounter(p[0], p[1], "monster", "brute", 2);
      let i = 0, same = true;
      for (let y = p[1] - 6; y <= p[1] + 6; y++) for (let x = p[0] - 6; x <= p[0] + 6; x++) { if (isBlocked(x, y) !== before[i++]) same = false; }
      clearEncounters();
      return same;
    })());
    ok("nothing is noticed from outside its radius, and everything is inside it", (() => {
      clearEncounters();
      const p = findOpen(50, 50, 60);
      placeEncounter(p[0], p[1], "trap", "pit", 2);
      const keep = S.tokens.slice();
      S.tokens = [{ slot: 0, x: p[0] + 5, y: p[1], ring: "#fff", scale: 1 }];
      updateSightings();
      const far = encAt(p[0], p[1]).seen === false;
      S.tokens = [{ slot: 0, x: p[0] + 2, y: p[1] - 2, ring: "#fff", scale: 1 }];   // Chebyshev 2
      updateSightings();
      const near = encAt(p[0], p[1]).seen === true;
      S.tokens = keep; clearEncounters();
      return far && near;
    })());
    ok("noticing is permanent, because a monster that blinks is a bug", (() => {
      clearEncounters();
      const p = findOpen(55, 55, 60);
      placeEncounter(p[0], p[1], "monster", "wraith", 1);
      const keep = S.tokens.slice();
      S.tokens = [{ slot: 0, x: p[0], y: p[1] + 1, ring: "#fff", scale: 1 }];
      updateSightings();
      S.tokens = [{ slot: 0, x: p[0] + 40, y: p[1] + 40, ring: "#fff", scale: 1 }];
      updateSightings();
      const stillSeen = encAt(p[0], p[1]).seen === true;
      const forgot = forgetSightings() === 1 && encAt(p[0], p[1]).seen === false;
      S.tokens = keep; clearEncounters();
      return stillSeen && forgot;
    })());
    ok("encounters belong to their set", (() => {
      const keep = S.setId;
      S.setId = "crypt"; clearEncounters();
      const p = findOpen(60, 60, 60);
      placeEncounter(p[0], p[1], "trap", "pit", 2);
      S.setId = "galleria";
      const leaked = encAt(p[0], p[1]);
      S.setId = "crypt"; const still = encAt(p[0], p[1]);
      clearEncounters(); S.setId = keep;
      return leaked === null && still !== null;
    })());
    ok("every bestiary entry decodes or draws", (() => {
      for (const m of MONSTERS) { try { decodeSprite(m); } catch (e) { out.push(["", "      " + e.message]); return false; } }
      return TRAPS.every(t => Array.isArray(t.parts) && t.parts.length
        && t.parts.every(p => ["r", "c", "l", "p", "a", "g"].indexOf(p.k) >= 0));
    })());
    ok("every bestiary entry names the sets it suits, and every named set exists",
      MONSTERS.concat(TRAPS).every(e => e.sets === "*"
        || (Array.isArray(e.sets) && e.sets.length && e.sets.every(id => SETS.some(s => s.id === id)))));
    ok("every set has at least one monster and one trap that suit it",
      SETS.every(st => bestiary("monster", st.id).some(e => e.fits) && bestiary("trap", st.id).some(e => e.fits)));
    ok("a hostile encounter file never survives import", (() => {
      const dirty = { crypt: {
        "1,1": { kind: "monster", id: "crawler", r: 2, seen: true },
        "2,2": { kind: "monster", id: "__proto__", r: 2 },
        "3,3": { kind: "dragon", id: "crawler", r: 2 },
        "4,4": { kind: "trap", id: "pit", r: 9999 },
        "bad": { kind: "trap", id: "pit", r: 1 }
      }, nosuchset: { "0,0": { kind: "trap", id: "pit", r: 1 } } };
      const c = sanitizeEncounters(dirty);
      return !c.nosuchset && Object.keys(c.crypt).length === 2
        && c.crypt["1,1"].seen === true && c.crypt["4,4"].r === MAXNOTICE;
    })());

    group("the files agree with each other");
    ok("every name in the documented public API is actually on the namespace", (() => {
      const missing = PUBLIC_API.filter(n => !(n in ST));
      if (missing.length) out.push(["", "      missing: " + missing.join(",")]);
      return missing.length === 0;
    })());
    ok("every script in the manifest registered itself", checkModuleVersions().missing.length === 0,
      checkModuleVersions().missing.join(","));
    ok("every script reports the same version as the app", checkModuleVersions().stale.length === 0,
      checkModuleVersions().stale.join(","));
    ok("the manifest and the loaded module list are the same length",
      checkModuleVersions().want.length === Object.keys(ST.moduleVersions || {}).length);

    group("the instrument itself");
    ok("no set draws with an unresolved palette key", (() => {
      for (const s of SETS) for (const d of Object.values(s.props)) for (const p of d.parts) {
        for (const key of ["f", "s", "c"]) { const v = p[key]; if (v !== undefined && col(v, s.pal) === "#f0f") return false; }
      }
      return true;
    })());
    ok("a full render completes without throwing", (() => { try { render(); return true; } catch (e) { dlog(e); return false; } })());
    ok("rendering every set completes without throwing", (() => {
      const keep = S.setId;
      try { for (const s of SETS) { S.setId = s.id; invalidateWorld(); render(); } return true; }
      catch (e) { dlog(e); return false; }
      finally { S.setId = keep; invalidateWorld(); }
    })());

    group("contrast, all three themes");
    const pairs = [["--ink", "--panel"], ["--ink", "--bg"], ["--ink", "--panel2"],
    ["--ink2", "--panel"], ["--ink2", "--panel2"], ["--ink2", "--bg"],
    ["--ink3", "--panel"], ["--ink3", "--panel2"], ["--ink3", "--bg"],
    ["--brass", "--panel"], ["--brass", "--panel2"], ["--brass", "--bg"]];
    let worst = 99, worstName = "", tokensFound = true;
    for (const th of ["night", "day", "hc"]) {
      const tok = themeTokens(th);
      if (!tok["--ink"] || !tok["--panel"]) { tokensFound = false; continue; }
      for (const [a, b] of pairs) {
        const r = contrast(tok[a], tok[b]);
        if (!Number.isFinite(r)) { tokensFound = false; worstName = th + " " + a + "/" + b + " unparsed"; continue; }
        if (r < worst) { worst = r; worstName = th + " " + a + " on " + b; }
      }
    }
    ok("every theme token parses as a colour", tokensFound, worstName);
    ok("worst text pair clears 4.5 to 1", tokensFound && worst >= 4.5, worstName + " = " + worst.toFixed(2) + ":1");

    loadTable(snapshot);
  } catch (e) {
    fail++; out.push(["fail", "FAIL  suite threw: " + (e && e.message)]);
    try { loadTable(snapshot); } catch (e2) { /* keep going */ }
  }

  showTestReport(out, pass, fail);
  /* The failing lines travel with the counts, so a harness can name what broke
     instead of reporting "1 failed of 59" and sending you back into the app. */
  return { pass, fail, lines: out.map(o => o[1]), failures: out.filter(o => o[0] === "fail").map(o => o[1]) };
}

function lum(hex) {
  let h = String(hex).trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  if (!/^[0-9a-f]{6}$/i.test(h)) return NaN;
  const n = parseInt(h, 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
/* Read the palette straight out of the stylesheet rather than off a computed
   style, so the check works headlessly and reads the actual source of truth. */
function themeTokens(theme) {
  const out = {};
  const want = theme === "night" ? null : ("html[data-theme=" + theme + "]");
  const take = (rule) => { for (let i = 0; i < rule.style.length; i++) { const p = rule.style[i]; if (p.slice(0, 2) === "--") out[p] = rule.style.getPropertyValue(p).trim(); } };
  for (const sheet of Array.from(document.styleSheets)) {
    let rules = null;
    try { rules = sheet.cssRules; } catch (e) { continue; }
    if (!rules) continue;
    for (const r of Array.from(rules)) {
      if (!r.selectorText) continue;
      const sel = r.selectorText.replace(/["'\s]/g, "");
      if (sel === ":root") take(r);
      else if (want && sel === want) take(r);
    }
  }
  return out;
}
function contrast(a, b) {
  const la = lum(a), lb = lum(b);
  if (!Number.isFinite(la) || !Number.isFinite(lb)) return NaN;
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function showTestReport(lines, pass, fail) {
  const body = $("#dlgBody"); body.textContent = "";
  const h = document.createElement("h3");
  h.textContent = "Result";
  const p = document.createElement("p");
  p.textContent = pass + " passed, " + fail + " failed, " + (pass + fail) + " assertions.";
  p.style.color = fail ? "var(--bad)" : "var(--good)";
  p.style.fontWeight = "700";
  const pre = document.createElement("pre"); pre.className = "log";
  for (const [cls, text] of lines) {
    const span = document.createElement("span");
    if (cls) span.className = cls;
    span.textContent = text + "\n";
    pre.appendChild(span);
  }
  body.append(h, p, pre);
  $("#dlgTitle").textContent = "Self test";
  $("#dlg").showModal();
}

/* ------------------------------------------------------------------ about */
function showAbout() {
  const body = $("#dlgBody"); body.textContent = "";
  const add = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; body.appendChild(e); return e; };
  add("h3", "SANDTABLE");
  add("p", "Field Instrument FI-178, version " + VERSION + ". An infinite procedural top down terrain surface with swappable sets, true one inch tiles, and a four slot sprite bench.");
  add("p", "Portolan runs the referee's side of the table and never tries to be the surface the miniatures stand on. This is that surface.");

  add("h3", "The standard inch");
  add("p", "A browser pixel is not an inch. 96 CSS pixels is only a convention, and on a 27 inch 1440p panel a nominal inch is about 12 percent short. The brass rule under the surface is the calibration: hold a credit card or a real ruler against it, drag until they agree, and every tile above becomes a true inch. The lamp goes amber the moment a zoom preset takes the tile off one inch, because a battlemap that quietly lies about scale is worse than one that admits it.");

  add("h3", "How the world holds together");
  add("p", "Every chunk is a pure function of seed, set and chunk coordinate, so nothing is stored and nothing drifts. Neighbouring chunks agree on their shared doorway because the gate is hashed from the edge itself rather than from either chunk. Connectivity is guaranteed rather than hoped for: each chunk has one deterministic parent edge stepping it toward block 0,0, that edge is always open, and the union of those edges is a spanning tree of the entire infinite plane.");

  add("h3", "Adding a set");
  add("p", "A set is data, not code. Palette, floor and wall pattern names, a weighted room table, and props written as short vector part lists that the shared renderer interprets. Call registerSet with one more object and the seventh set appears in the panel with no new drawing code. The Sets on file panel lists what is installed.");

  add("h3", "Keyboard");
  const kb = document.createElement("p");
  [["W A S D or arrows", "move the lead token"], ["Shift with a move", "five tiles at once"],
  ["Alt with a move", "pan the camera instead"], ["Tab", "hand the lead to the next token"],
  ["Mouse wheel", "step through the scale presets"], ["Drag a token", "reposition it"]].forEach(([k, v], i) => {
    if (i) kb.appendChild(document.createTextNode("  \u00b7  "));
    const s = document.createElement("span"); s.className = "kbd"; s.textContent = k;
    kb.append(s, document.createTextNode(" " + v));
  });
  body.appendChild(kb);

  add("h3", "Known limitations");
  const ul = document.createElement("ul");
  [
    "Line of sight and fog of war are not built. This is a visualization surface, so the whole floor is shown.",
    "There are no stairs or levels. One infinite plane per seed.",
    "Tokens snap to whole tiles. There is no half tile or diagonal facing.",
    "Sprites are single frame. No animation, no per token facing sprite.",
    "The generator does not place treasure, monsters or encounters. Rooms are furnished, not populated.",
    "There is no printing path yet. PNG export is the only way off the screen.",
    "Room names come from the set's own table and are not unique across the plane.",
    "The four token limit is deliberate and hard coded, per the brief."
  ].forEach(t => { const li = document.createElement("li"); li.textContent = t; ul.appendChild(li); });
  body.appendChild(ul);

  add("h3", "Assets and credits");
  add("p", "No vendored libraries. No network calls. No embedded binary assets: every mark on the surface is drawn at runtime from the vector part lists in the set definitions, so the asset budget for this file is zero bytes. All artwork, palettes and set definitions are original work.");

  add("h3", "Licence");
  add("p", "GPL-3.0");

  add("h3", "Feedback");
  const fp = document.createElement("p");
  const a = document.createElement("a");
  a.href = "mailto:mike@greenshoegarage.com?subject=" + encodeURIComponent("SANDTABLE v" + VERSION + " feedback");
  a.textContent = "mike@greenshoegarage.com";
  a.style.color = "var(--brass)";
  fp.append(document.createTextNode("Report a fault or ask for a set: "), a);
  body.appendChild(fp);

  $("#dlgTitle").textContent = "About";
  $("#dlg").showModal();
}

/* ------------------------------------------------------------------- boot */
/* ------------------------------------------------- are these files the same age
   The registry is called moduleVersions and not the obvious short name because
   core already publishes a modulo helper called mod. The first draft used that
   name, core stamped itself, and core's own export list then overwrote the
   registry with the function. Every later module happily hung its stamp on the
   function, since a function is an object, and only core went missing. One
   namespace is the price of running from file://, and this is what that price
   looks like.
   A single file cannot be half stale. Fifteen files can, and a browser opening
   them from disk caches each one separately, so a stale copy of one module and
   fresh copies of the rest is a perfectly ordinary thing to end up with. When
   it happens the app does not crash: it runs the old code, quietly missing
   whatever the new code added, and looks like a feature that was never built.

   That is a bad failure to debug from the outside, so the app checks itself.
   Every module stamps its own version as it loads. Boot reads the manifest out
   of the markup, confirms each script actually registered, and confirms they
   all agree with each other. A disagreement says so on screen rather than
   leaving somebody staring at an empty panel. */
function checkModuleVersions() {
  /* Only scripts this project put in the markup are ours to have an opinion
     about. A page can acquire other script tags without asking: a host can
     inject an analytics beacon at the edge, an extension can add one in the
     browser, a bookmarklet can add one on purpose. The first draft of this
     check queried every script[src] on the page and duly reported a Cloudflare
     beacon as a stale copy of a SANDTABLE module, which is a false alarm that
     costs somebody a cache clear and their afternoon.

     The data-fi attribute in the manifest is what makes a script ours. Nothing
     else is inspected, and nothing else is complained about. */
  const want = Array.from(document.querySelectorAll("script[data-fi][src]")).map(s => s.getAttribute("src"));
  const got = ST.moduleVersions || {};
  const missing = want.filter(p => !(p in got));
  const stale = want.filter(p => (p in got) && got[p] !== VERSION);
  // Anything else on the page is worth a debug line and nothing more.
  const foreign = Array.from(document.querySelectorAll("script[src]"))
    .filter(s => !s.hasAttribute("data-fi")).map(s => s.getAttribute("src"));
  if (foreign.length) dlog("scripts on the page that are not ours:", foreign);
  return { want, missing, stale, foreign, ok: !missing.length && !stale.length };
}

function reportModuleVersions() {
  const r = checkModuleVersions();
  const bar = $("#stalebar");
  if (r.ok) { bar.hidden = true; return r; }
  const bad = r.missing.concat(r.stale);
  bar.textContent = "";
  const h = document.createElement("b");
  h.textContent = bad.length + (bad.length === 1 ? " file is" : " files are") + " not v" + VERSION + ". ";
  bar.appendChild(h);
  const t = document.createElement("span");
  t.textContent = "Your browser is running a cached copy of " + bad.join(", ")
    + ". Reload with Shift held, or empty the cache, to load what is actually on disk.";
  bar.appendChild(t);
  bar.hidden = false;
  return r;
}

function boot() {
  /* The number is fixed, the version is not. Typing the version into the markup
     is how it ends up a release behind the file it sits in. */
  $("#brandFI").textContent = "FI-178 \u00b7 v" + VERSION;
  reportModuleVersions();
  initSlots();
  S.setId = Store.get("set", "crypt");
  if (!SETS.some(s => s.id === S.setId)) S.setId = "crypt";
  S.theme = Store.get("theme", "night");
  applyTheme(["night", "day", "hc"].includes(S.theme) ? S.theme : "night");
  setSeed(Store.get("seed", "OAKUM-1848"), true);
  setPPI(Store.get("ppi", 96));

  paintSetGrid(); paintSetDoc();
  $("#lampSetTxt").textContent = setById(S.setId).name;
  $("#dprHint").textContent = "This display reports a device pixel ratio of " + (window.devicePixelRatio || 1).toFixed(2) +
    ". The nominal inch is 96 CSS pixels, which is almost never a real inch.";

  bindUI();
  resizeCanvas();
  stampFigure(0);
  const start = findOpen(0, 0);
  S.cam.x = start[0] + .5; S.cam.y = start[1] + .5;
  S.tokens.push({ slot: 0, x: start[0], y: start[1], ring: "#c9974b", scale: 1 });
  S.leadIdx = 0;

  paintSlotThumbs(); syncSlotControls(); paintTokenBar(); drawPx();
  drawRule(); updateRuleRead(); updateLamps(); updateCartouche();

  const loop = () => { if (S.needsDraw) { S.needsDraw = false; render(); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  cv.focus();
  dlog("booted", VERSION, S.setId, S.seed);
}

/* Every module publishes what it owns onto ST as it loads, so this list is not
   what makes the surface reachable. This is the documented public API: the
   names a harness, a console session or a future module may lean on and expect
   to keep working.

   It is a list of NAMES and not a re-export. Re-exporting them was the first
   draft, and it published thirty names that other modules already owned, which
   meant a genuine collision between two modules would have been buried in
   twenty-nine harmless ones. The list is checked instead: every name here has
   to be present, and nothing here publishes anything. */
const PUBLIC_API = [
  "VERSION", "S", "SETS", "LAYOUTS", "T", "CHUNK",
  "registerSet", "setById", "hash32", "strHash", "rngFrom",
  "generateChunk", "getChunk", "tileAt", "isBlocked", "findOpen", "placeName",
  "edgeGate", "chunkParentEdge", "invalidateWorld",
  "objAt", "objCatalogue", "placeObject", "removeObject", "clearObjects", "sanitizeObjects",
  "SPRITES", "decodeSprite", "loadSprite", "spriteById",
  "tableToJSON", "loadTable", "contrast", "tilePx", "setPPI", "setZoom", "setSeed",
  "lineInto", "rectInto", "floodFill", "render", "drawFooting",
  "runSelfTest", "checkModuleVersions", "boot"
];

Object.assign(ST, { PUBLIC_API, boot, checkModuleVersions, contrast, lum, reportModuleVersions, runSelfTest, showAbout, showTestReport, themeTokens });

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
else boot();

Object.assign(ST, { checkModuleVersions, reportModuleVersions, boot, contrast, lum, runSelfTest, showAbout, showTestReport, themeTokens });
})(window.SANDTABLE = window.SANDTABLE || {});
