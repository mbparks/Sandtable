/* SANDTABLE :: js/world/generate.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/world/generate.js"] = "1.3.1";
const { objAt, CHUNK, LAYOUTS, S, SOLID, T, clamp, floorDiv, hash32, mod, rngFrom, setById, strHash } = ST;

/* ============================================================================
   THE GENERATOR
   Every chunk is a pure function of (seed, set, chunk coordinate). Nothing is
   remembered between visits, so walking a mile east and coming back finds the
   same rooms in the same places, and two people on the same seed are standing
   in the same world.

   Chunks must also agree at their shared edges without consulting each other.
   That is done by hashing the EDGE rather than the chunk: the gate between two
   chunks is computed from the edge's own canonical coordinate, so both sides
   independently arrive at the same doorway in the same tile.

   Connectivity is guaranteed, not hoped for. Each chunk has one deterministic
   parent edge stepping it toward chunk 0,0 (the axis chosen by hash where both
   coordinates are non zero), and that edge is always open. The union of those
   parent edges is a spanning tree of the whole infinite plane, so no region can
   ever be walled off. Every other edge is opened at random on top of the tree.
   ========================================================================== */

const EDGE_P = 0.55;   // probability a non tree edge is open

function chunkParentEdge(cx, cy, seedN) {
  if (cx === 0 && cy === 0) return null;
  let axis;
  if (cx === 0) axis = "y";
  else if (cy === 0) axis = "x";
  else axis = (hash32(seedN, cx, cy, 0x5eed) & 1) ? "x" : "y";
  if (axis === "x") return { k: "V", ax: cx > 0 ? cx - 1 : cx, ay: cy };
  return { k: "H", ax: cx, ay: cy > 0 ? cy - 1 : cy };
}
function sameEdge(a, b) { return a && b && a.k === b.k && a.ax === b.ax && a.ay === b.ay; }

/* Is the edge between two chunks open, and at which tile? */
function edgeGate(k, ax, ay, seedN) {
  const e = { k, ax, ay };
  let open = (hash32(seedN, strHash(k), ax, ay) % 1000) < EDGE_P * 1000;
  if (!open) {
    const a = k === "V" ? [ax, ay] : [ax, ay];
    const b = k === "V" ? [ax + 1, ay] : [ax, ay + 1];
    if (sameEdge(chunkParentEdge(a[0], a[1], seedN), e) || sameEdge(chunkParentEdge(b[0], b[1], seedN), e)) open = true;
  }
  const pos = 2 + (hash32(seedN, strHash(k + "pos"), ax, ay) % (CHUNK - 4));
  return { open, pos };
}

/* --------------------------------------------------------------- chunk obj */
function newChunk(cx, cy) {
  return {
    cx, cy,
    kind: new Uint8Array(CHUNK * CHUNK),
    variant: new Uint8Array(CHUNK * CHUNK),
    prop: new Array(CHUNK * CHUNK).fill(null),
    room: new Int16Array(CHUNK * CHUNK).fill(-1),
    rooms: []
  };
}
const IX = (x, y) => y * CHUNK + x;
const inChunk = (x, y) => x >= 0 && y >= 0 && x < CHUNK && y < CHUNK;

function fillRect(c, x, y, w, h, k) {
  for (let j = Math.max(0, y); j < Math.min(CHUNK, y + h); j++)
    for (let i = Math.max(0, x); i < Math.min(CHUNK, x + w); i++) c.kind[IX(i, j)] = k;
}
function frameRect(c, x, y, w, h, k) {
  for (let i = x; i < x + w; i++) { if (inChunk(i, y)) c.kind[IX(i, y)] = k; if (inChunk(i, y + h - 1)) c.kind[IX(i, y + h - 1)] = k; }
  for (let j = y; j < y + h; j++) { if (inChunk(x, j)) c.kind[IX(x, j)] = k; if (inChunk(x + w - 1, j)) c.kind[IX(x + w - 1, j)] = k; }
}
function markRoom(c, r, idx) {
  for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) if (inChunk(i, j)) c.room[IX(i, j)] = idx;
}

/* ------------------------------------------------------------- L corridor */
function carveL(c, x0, y0, x1, y1, rng, rooms, doorChance, w) {
  w = w || 1;
  const horizFirst = rng.chance(0.5);
  const path = [];
  if (horizFirst) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) path.push([x, y0]);
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) path.push([x1, y]);
  } else {
    for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++) path.push([x0, y]);
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) path.push([x, y1]);
  }
  let prevIn = -2;
  for (const [x, y] of path) {
    const inRoom = roomAt(rooms, x, y);
    let k = T.FLOOR;
    if (inRoom !== prevIn && prevIn !== -2 && (inRoom >= 0 || prevIn >= 0)) {
      if (rng.chance(doorChance)) k = T.DOOR;
    }
    prevIn = inRoom;
    for (let d = 0; d < w; d++) {
      const xx = x + (horizFirst ? 0 : d), yy = y + (horizFirst ? d : 0);
      if (!inChunk(xx, yy)) continue;
      if (c.kind[IX(xx, yy)] === T.DOOR) continue;
      c.kind[IX(xx, yy)] = (d === 0) ? k : (k === T.DOOR ? T.FLOOR : k);
    }
  }
}
function roomAt(rooms, x, y) {
  for (let i = 0; i < rooms.length; i++) {
    const r = rooms[i];
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) return i;
  }
  return -1;
}

/* ================================================================ LAYOUTS */

/* --- rooms: binary space partition, one room per leaf, corridors between -- */
LAYOUTS.rooms = function (c, set, rng) {
  const lp = set.lp || {};
  const minLeaf = lp.minLeaf || 6, pad = lp.roomPad === undefined ? 1 : lp.roomPad;
  fillRect(c, 0, 0, CHUNK, CHUNK, T.WALL);
  const leaves = [];
  (function split(x, y, w, h, depth) {
    const canH = h >= minLeaf * 2, canV = w >= minLeaf * 2;
    if (depth > 3 || (!canH && !canV) || (depth > 1 && rng.chance(0.25))) { leaves.push({ x, y, w, h }); return; }
    const vert = canV && (!canH || rng.chance(0.5));
    if (vert) { const cut = rng.range(minLeaf, w - minLeaf); split(x, y, cut, h, depth + 1); split(x + cut, y, w - cut, h, depth + 1); }
    else { const cut = rng.range(minLeaf, h - minLeaf); split(x, y, w, cut, depth + 1); split(x, y + cut, w, h - cut, depth + 1); }
  })(0, 0, CHUNK, CHUNK, 0);

  const rooms = [];
  for (const lf of leaves) {
    const rw = Math.max(3, lf.w - 2 - pad), rh = Math.max(3, lf.h - 2 - pad);
    if (rw < 3 || rh < 3) continue;
    const rx = lf.x + 1 + rng.int(Math.max(1, lf.w - rw - 1));
    const ry = lf.y + 1 + rng.int(Math.max(1, lf.h - rh - 1));
    const r = { x: clamp(rx, 1, CHUNK - rw - 1), y: clamp(ry, 1, CHUNK - rh - 1), w: rw, h: rh };
    fillRect(c, r.x, r.y, r.w, r.h, T.FLOOR);
    rooms.push(r);
  }
  for (let i = 1; i < rooms.length; i++) {
    const a = rooms[i - 1], b = rooms[i];
    carveL(c, a.x + (a.w >> 1), a.y + (a.h >> 1), b.x + (b.w >> 1), b.y + (b.h >> 1), rng, rooms, lp.doorChance || .7, lp.corridorW || 1);
  }
  if (rooms.length > 2 && rng.chance(0.6)) {
    const a = rng.pick(rooms), b = rng.pick(rooms);
    carveL(c, a.x + (a.w >> 1), a.y + (a.h >> 1), b.x + (b.w >> 1), b.y + (b.h >> 1), rng, rooms, lp.doorChance || .7, 1);
  }
  return rooms;
};

/* --- spine: one axial corridor with bays hung off it, used by ships/malls -- */
function spineLayout(c, set, rng, opt) {
  const lp = set.lp || {};
  const W = opt.w, openKind = opt.open, doorChance = opt.doorChance;
  fillRect(c, 0, 0, CHUNK, CHUNK, T.WALL);
  const horiz = rng.chance(0.5);
  const mid = (CHUNK >> 1) - (W >> 1);
  if (horiz) fillRect(c, 0, mid, CHUNK, W, T.FLOOR);
  else fillRect(c, mid, 0, W, CHUNK, T.FLOOR);

  // One wall course is left between the spine and the bays on each side,
  // otherwise every compartment opens straight onto the corridor.
  const rooms = [];
  const bands = [{ s: 0, e: mid - 2 }, { s: mid + W + 1, e: CHUNK - 1 }];
  for (const band of bands) {
    const lo = Math.max(1, band.s), hi = Math.min(CHUNK - 2, band.e);
    const dep = hi - lo + 1;
    if (dep < 3) continue;
    const towardLow = band.s < mid;
    let p = 0;
    while (p < CHUNK - 3) {
      const bw = rng.range(Math.max(3, lp.bayMin || 3), Math.min(8, CHUNK - p));
      if (bw < 3) break;
      const a0 = Math.max(1, p + 1), a1 = Math.min(CHUNK - 2, p + bw - 1);
      const wdt = a1 - a0 + 1;
      if (wdt >= 3) {
        const r = horiz ? { x: a0, y: lo, w: wdt, h: dep } : { x: lo, y: a0, w: dep, h: wdt };
        fillRect(c, r.x, r.y, r.w, r.h, T.FLOOR);
        rooms.push(r);
        const ox = horiz ? r.x + rng.int(r.w) : (towardLow ? r.x + r.w : r.x - 1);
        const oy = horiz ? (towardLow ? r.y + r.h : r.y - 1) : r.y + rng.int(r.h);
        if (inChunk(ox, oy)) c.kind[IX(ox, oy)] = rng.chance(doorChance) ? openKind : T.FLOOR;
        if (opt.wide) {
          const o2x = horiz ? ox + 1 : ox, o2y = horiz ? oy : oy + 1;
          if (inChunk(o2x, o2y) && c.kind[IX(o2x, o2y)] === T.WALL) c.kind[IX(o2x, o2y)] = openKind;
        }
      }
      p += bw;
    }
  }
  return rooms;
}
LAYOUTS.spine = (c, set, rng) => spineLayout(c, set, rng, { w: (set.lp && set.lp.spineW) || 3, open: T.DOOR, doorChance: (set.lp && set.lp.doorChance) || .9 });
LAYOUTS.concourse = (c, set, rng) => spineLayout(c, set, rng, { w: (set.lp && set.lp.concourseW) || 6, open: T.THRESHOLD, doorChance: 1, wide: true });

/* --- blocks: open ground with buildings on it, used by the ghost town ----- */
LAYOUTS.blocks = function (c, set, rng) {
  const lp = set.lp || {};
  const lane = lp.laneW || 3;
  fillRect(c, 0, 0, CHUNK, CHUNK, T.FLOOR);
  const sx = rng.range(4, CHUNK - 4 - lane), sy = rng.range(4, CHUNK - 4 - lane);
  const rooms = [];
  const quads = [
    { x: 0, y: 0, w: sx, h: sy },
    { x: sx + lane, y: 0, w: CHUNK - sx - lane, h: sy },
    { x: 0, y: sy + lane, w: sx, h: CHUNK - sy - lane },
    { x: sx + lane, y: sy + lane, w: CHUNK - sx - lane, h: CHUNK - sy - lane }
  ];
  for (const q of quads) {
    if (q.w < 5 || q.h < 5) continue;
    const n = rng.range(1, 2);
    for (let i = 0; i < n; i++) {
      const bw = rng.range(4, Math.min(lp.maxB || 8, q.w - 1));
      const bh = rng.range(4, Math.min(lp.maxB || 8, q.h - 1));
      const bx = q.x + rng.int(Math.max(1, q.w - bw));
      const by = q.y + rng.int(Math.max(1, q.h - bh));
      let clash = false;
      for (const r of rooms) if (bx < r.x + r.w + 1 && bx + bw + 1 > r.x && by < r.y + r.h + 1 && by + bh + 1 > r.y) clash = true;
      if (clash) continue;
      frameRect(c, bx, by, bw, bh, T.WALL);
      fillRect(c, bx + 1, by + 1, bw - 2, bh - 2, T.FLOOR);
      // door on the side facing the nearest lane
      const cxm = bx + bw / 2, cym = by + bh / 2;
      const dToV = Math.abs(cxm - (sx + lane / 2)), dToH = Math.abs(cym - (sy + lane / 2));
      let dx, dy;
      if (dToV < dToH) { dx = cxm < sx ? bx + bw - 1 : bx; dy = by + 1 + rng.int(bh - 2); }
      else { dy = cym < sy ? by + bh - 1 : by; dx = bx + 1 + rng.int(bw - 2); }
      if (inChunk(dx, dy)) c.kind[IX(dx, dy)] = T.DOOR;
      rooms.push({ x: bx + 1, y: by + 1, w: bw - 2, h: bh - 2 });
    }
  }
  return rooms;
};

/* ------------------------------------------------------------ gate carving */
function carveGate(c, side, pos, rng) {
  const step = { N: [0, 1], S: [0, -1], W: [1, 0], E: [-1, 0] }[side];
  let x = side === "W" ? 0 : side === "E" ? CHUNK - 1 : pos;
  let y = side === "N" ? 0 : side === "S" ? CHUNK - 1 : pos;
  const mid = CHUNK >> 1;
  for (let i = 0; i < CHUNK; i++) {
    if (!inChunk(x, y)) break;
    const k = c.kind[IX(x, y)];
    if (i > 0 && (k === T.FLOOR || k === T.DOOR || k === T.THRESHOLD)) return;
    if (k === T.WALL || k === T.VOID) c.kind[IX(x, y)] = (i > 0 && rng.chance(0.35)) ? T.DOOR : T.FLOOR;
    x += step[0]; y += step[1];
  }
  // never reached open ground, so run to the centre line and stop there
  let cx2 = clamp(x - step[0], 0, CHUNK - 1), cy2 = clamp(y - step[1], 0, CHUNK - 1);
  while (cx2 !== mid || cy2 !== mid) {
    if (cx2 !== mid) cx2 += cx2 < mid ? 1 : -1;
    else if (cy2 !== mid) cy2 += cy2 < mid ? 1 : -1;
    const k = c.kind[IX(cx2, cy2)];
    if (k === T.WALL || k === T.VOID) c.kind[IX(cx2, cy2)] = T.FLOOR;
    else if (k === T.FLOOR || k === T.DOOR) return;
  }
}

/* ------------------------------------------------------------ prop dressing */
function dressChunk(c, set, rng) {
  const roomTable = set.rooms || [];
  c.rooms.forEach((rec, idx) => {
    const r = rec.rect, type = rec.type;
    const free = [];
    for (let j = r.y; j < r.y + r.h; j++) for (let i = r.x; i < r.x + r.w; i++) {
      if (!inChunk(i, j)) continue;
      if (c.kind[IX(i, j)] !== T.FLOOR) continue;
      if (nearKind(c, i, j, T.DOOR) || nearKind(c, i, j, T.THRESHOLD)) continue;
      free.push([i, j]);
    }
    // shuffle deterministically
    for (let i = free.length - 1; i > 0; i--) { const j = rng.int(i + 1); const t = free[i]; free[i] = free[j]; free[j] = t; }
    const budget = Math.max(1, Math.floor(free.length * 0.42));
    let used = 0;
    for (const spec of (type.props || [])) {
      const want = rng.range(spec.n[0], spec.n[1]);
      for (let k = 0; k < want; k++) {
        if (used >= budget || !free.length) break;
        const cell = free.pop();
        c.prop[IX(cell[0], cell[1])] = spec.p;
        used++;
      }
    }
    for (const spec of (type.scatter || [])) {
      for (const cell of free) if (rng.chance(spec.c)) c.prop[IX(cell[0], cell[1])] = spec.p;
    }
  });
  const hall = set.halls || { scatter: [] };
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    const ix = IX(i, j);
    if (c.room[ix] >= 0 || c.kind[ix] !== T.FLOOR || c.prop[ix]) continue;
    for (const spec of (hall.scatter || [])) {
      if (rng.chance(spec.c)) { c.prop[ix] = spec.p; break; }
    }
  }
}
/* A solid prop dropped in the wrong tile can seal a one tile passage and cut a
   whole block off the world. The layout is guaranteed connected; furniture is
   not allowed to take that away. This pass runs a nought-one breadth first
   search over the chunk where stepping onto a solid prop costs one and open
   floor costs nothing, then walks the parent chain back from every tile that
   cost anything and clears exactly the props that were in the way. Nothing
   else is touched, so the dressing stays as authored wherever it is harmless. */
const DIRS4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function repairChunk(c, set) {
  const N = CHUNK * CHUNK;
  const passable = (i) => !SOLID.has(c.kind[i]);
  const solidProp = (i) => { const p = c.prop[i]; return !!(p && set.props[p] && set.props[p].solid); };

  // largest passable component, ignoring props
  const comp = new Int16Array(N).fill(-1);
  let best = -1, bestSize = 0, nc = 0;
  for (let i = 0; i < N; i++) {
    if (comp[i] >= 0 || !passable(i)) continue;
    const id = nc++; let size = 0; const st = [i]; comp[i] = id;
    while (st.length) {
      const q = st.pop(); size++;
      const x = q % CHUNK, y = (q / CHUNK) | 0;
      for (const [dx, dy] of DIRS4) {
        const nx = x + dx, ny = y + dy;
        if (!inChunk(nx, ny)) continue;
        const j = IX(nx, ny);
        if (comp[j] >= 0 || !passable(j)) continue;
        comp[j] = id; st.push(j);
      }
    }
    if (size > bestSize) { bestSize = size; best = id; }
  }
  if (best < 0) return;
  let seed = -1;
  for (let i = 0; i < N; i++) if (comp[i] === best) { seed = i; break; }

  const INF = 0x3fffffff;
  const dist = new Int32Array(N).fill(INF);
  const par = new Int32Array(N).fill(-1);
  const dq = new Array(N * 4); let head = N, tail = N;   // deque with room at both ends
  dist[seed] = solidProp(seed) ? 1 : 0;
  dq[tail++] = seed;
  let guard = N * 8;
  while (head < tail && guard-- > 0) {
    const q = dq[head++];
    const d = dist[q];
    const x = q % CHUNK, y = (q / CHUNK) | 0;
    for (const [dx, dy] of DIRS4) {
      const nx = x + dx, ny = y + dy;
      if (!inChunk(nx, ny)) continue;
      const j = IX(nx, ny);
      if (!passable(j)) continue;
      const nd = d + (solidProp(j) ? 1 : 0);
      if (nd >= dist[j]) continue;
      dist[j] = nd; par[j] = q;
      if (nd === d) { if (head > 0) dq[--head] = j; else dq[tail++] = j; }
      else dq[tail++] = j;
    }
  }
  for (let i = 0; i < N; i++) {
    if (dist[i] === INF || dist[i] === 0) continue;
    let q = i, hop = 0;
    while (q >= 0 && hop++ < N) {
      if (solidProp(q)) c.prop[q] = null;
      if (q === seed) break;
      q = par[q];
    }
  }
}

function nearKind(c, x, y, k) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const xx = x + dx, yy = y + dy;
    if (inChunk(xx, yy) && c.kind[IX(xx, yy)] === k) return true;
  }
  return false;
}

/* ------------------------------------------------------------------ world */
const chunkCache = new Map();
let CACHE_KEY = "";

function worldKey() { return S.setId + "|" + S.seedN; }
function invalidateWorld() { chunkCache.clear(); CACHE_KEY = worldKey(); }

function getChunk(cx, cy) {
  if (CACHE_KEY !== worldKey()) invalidateWorld();
  const key = cx + "," + cy;
  let c = chunkCache.get(key);
  if (c) return c;
  c = generateChunk(cx, cy);
  if (chunkCache.size > 400) { const first = chunkCache.keys().next().value; chunkCache.delete(first); }
  chunkCache.set(key, c);
  return c;
}

function generateChunk(cx, cy) {
  const set = setById(S.setId);
  const seedN = S.seedN;
  const rng = rngFrom(hash32(seedN, cx, cy, strHash(set.id)));
  const c = newChunk(cx, cy);

  const rects = LAYOUTS[set.layout](c, set, rng) || [];

  // gates, computed from the shared edge so both chunks agree
  const gW = edgeGate("V", cx - 1, cy, seedN), gE = edgeGate("V", cx, cy, seedN);
  const gN = edgeGate("H", cx, cy - 1, seedN), gS = edgeGate("H", cx, cy, seedN);
  if (gW.open) carveGate(c, "W", gW.pos, rng);
  if (gE.open) carveGate(c, "E", gE.pos, rng);
  if (gN.open) carveGate(c, "N", gN.pos, rng);
  if (gS.open) carveGate(c, "S", gS.pos, rng);
  c.gates = { W: gW, E: gE, N: gN, S: gS };

  // room records with a type drawn from the set's own table
  const table = set.rooms || [];
  rects.forEach((r, i) => {
    const type = table.length ? rngFrom(hash32(seedN, cx * 131 + i, cy * 977 + i, 7)).weighted(table) : { id: "room", name: "Room" };
    c.rooms.push({ rect: r, type, name: type.name });
    markRoom(c, r, i);
  });

  if (set.deepVoid) {
    // Wall mass with no floor anywhere near it is not structure, it is the gap
    // between compartments. In a set that sits in vacuum, that gap is vacuum.
    const marks = [];
    for (let j = 2; j < CHUNK - 2; j++) for (let i = 2; i < CHUNK - 2; i++) {
      if (c.kind[IX(i, j)] !== T.WALL) continue;
      let near = false;
      for (let b = -1; b <= 1 && !near; b++) for (let a = -1; a <= 1 && !near; a++) {
        if (!SOLID.has(c.kind[IX(i + a, j + b)])) near = true;
      }
      if (!near) marks.push(IX(i, j));
    }
    for (const ix of marks) c.kind[ix] = T.VOID;
  }

  dressChunk(c, set, rng);
  repairChunk(c, set);

  // stable per tile variant for pattern jitter
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    c.variant[IX(i, j)] = hash32(seedN, cx * CHUNK + i, cy * CHUNK + j, 0xa17) & 255;
  }
  return c;
}

/* tile query in world coordinates */
function tileAt(tx, ty) {
  const cx = floorDiv(tx, CHUNK), cy = floorDiv(ty, CHUNK);
  const c = getChunk(cx, cy);
  const ix = IX(mod(tx, CHUNK), mod(ty, CHUNK));
  return { c, ix, kind: c.kind[ix], prop: c.prop[ix], room: c.room[ix], variant: c.variant[ix] };
}
function isBlocked(tx, ty) {
  const t = tileAt(tx, ty);
  if (SOLID.has(t.kind)) return true;
  const set0 = setById(S.setId);
  const placed = objAt(tx, ty);
  // A solid object you put down blocks you exactly as a generated one does,
  // and the footing outline picks it up without knowing it was hand placed.
  if (placed && set0.props[placed] && set0.props[placed].solid) return true;
  if (t.prop) {
    const set = setById(S.setId);
    const p = set.props[t.prop];
    if (p && p.solid) return true;
  }
  return false;
}
function placeName(tx, ty) {
  const t = tileAt(tx, ty);
  const set = setById(S.setId);
  if (t.room >= 0 && t.c.rooms[t.room]) return t.c.rooms[t.room].name;
  if (t.kind === T.DOOR) return "Doorway";
  if (t.kind === T.THRESHOLD) return "Shopfront";
  if (SOLID.has(t.kind)) return set.voidPat === "space" ? "Hull" : "Solid";
  return (set.halls && set.halls.name) || "Open ground";
}

/* find a walkable tile near a wish position, used when dropping tokens */
function findOpen(tx, ty, radius) {
  radius = radius || 12;
  if (!isBlocked(tx, ty)) return [tx, ty];
  for (let r = 1; r <= radius; r++) {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      if (!isBlocked(tx + dx, ty + dy)) return [tx + dx, ty + dy];
    }
  }
  return [tx, ty];
}

Object.assign(ST, { CACHE_KEY, DIRS4, EDGE_P, IX, carveGate, carveL, chunkCache, chunkParentEdge, dressChunk, edgeGate, fillRect, findOpen, frameRect, generateChunk, getChunk, inChunk, invalidateWorld, isBlocked, markRoom, nearKind, newChunk, placeName, repairChunk, roomAt, sameEdge, spineLayout, tileAt, worldKey });
})(window.SANDTABLE = window.SANDTABLE || {});
