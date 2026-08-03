/* SANDTABLE :: js/core/ns.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/core/ns.js"] = "1.4.0";

/* ============================================================================
   SANDTABLE :: FI-178
   Infinite procedural top-down terrain surface with swappable sets,
   true one-inch tiles, and a sprite bench.

   (c) 2026 M.B. Parks / Green Shoe Garage. Licensed GPL-3.0.
   No libraries. No network. No build step. Runs from file://.

   Embedded assets: none shipped. Every mark on the surface is drawn at
   runtime from the vector part lists in the set definitions below, so the
   asset budget for this file is zero bytes of binary. Provenance: original.
   ========================================================================== */
"use strict";
const VERSION = "1.4.0";
const APP = "SANDTABLE";

/* ---------------------------------------------------------------- helpers */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const floorDiv = (a, b) => Math.floor(a / b);
const mod = (a, b) => ((a % b) + b) % b;


function dlog() { if (S.debug) console.log("[SANDTABLE]", ...arguments); }

let toastTimer = null;
function toast(msg) {
  const t = $("#toast"); if (!t) return;
  t.textContent = msg; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2400);
}

/* Storage is a convenience, never load bearing. file:// origins refuse it
   in some browsers, so every call is guarded and the app runs without it. */
const Store = {
  get(k, d) { try { const v = localStorage.getItem(APP + ":" + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(APP + ":" + k, JSON.stringify(v)); return true; } catch (e) { return false; } }
};

/* ------------------------------------------------------- hashing and rng */
/* 32 bit integer hash. Pure function of its arguments, so any tile in the
   infinite plane can be regenerated identically without visiting its
   neighbours first. This is the whole basis of the infinite world. */
function hash32(a, b, c, d) {
  let h = 0x811c9dc5 ^ (a | 0);
  h = Math.imul(h ^ (b | 0), 0x01000193); h ^= h >>> 15;
  h = Math.imul(h ^ (c | 0), 0x85ebca6b); h ^= h >>> 13;
  h = Math.imul(h ^ (d | 0), 0xc2b2ae35); h ^= h >>> 16;
  h = Math.imul(h, 0x27d4eb2f); h ^= h >>> 15;
  return h >>> 0;
}
function strHash(s) {
  let h = 0x811c9dc5 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
/* mulberry32, small and fast, used for per chunk streams */
function rngFrom(seed) {
  let a = seed >>> 0;
  const f = function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), 1 | t);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.int = (n) => Math.floor(f() * n);
  f.range = (a2, b2) => a2 + Math.floor(f() * (b2 - a2 + 1));
  f.pick = (arr) => arr[Math.floor(f() * arr.length)];
  f.chance = (p) => f() < p;
  f.weighted = function (arr) {
    let tot = 0;
    for (const it of arr) { const w = it.w === undefined ? 1 : it.w; if (w > 0) tot += w; }
    if (tot <= 0) return arr[0];
    const r = f() * tot;
    let acc = 0, last = arr[0];
    for (const it of arr) {
      const w = it.w === undefined ? 1 : it.w;
      if (w <= 0) continue;
      acc += w; last = it;
      if (r < acc) return it;
    }
    return last;
  };
  return f;
}

/* --------------------------------------------------------------- geometry */
/* Declared here rather than in the generator so the set registry can validate
   a layout name without depending on the module that implements it. */
const LAYOUTS = {};

const CHUNK = 16;              // tiles per chunk edge
const T = {                    // tile kinds
  VOID: 0, FLOOR: 1, WALL: 2, DOOR: 3, WINDOW: 4, THRESHOLD: 5,
  ROUGH: 6, LIQUID: 7, PIT: 8, RAISED: 9
};
const SOLID = new Set([T.VOID, T.WALL, T.WINDOW, T.PIT]);
const KIND_NAME = ["void", "floor", "wall", "door", "window", "threshold", "rough", "liquid", "pit", "raised"];

/* ------------------------------------------------------------------ state */
const S = {
  debug: false,
  footing: true,
  objects: {},
  objTool: null,
  encounters: {},
  encTool: null,
  encRadius: 2,
  dmView: false,
  needsDraw: null,
  ruleDragging: null,
  setId: "crypt",
  seed: "OAKUM-1848",
  seedN: 0,
  ppi: 96,               // CSS pixels per real inch, calibrated
  zoom: 1,               // inches per tile
  cam: { x: 0.5, y: 0.5 },  // world tile coords at viewport centre
  grid: true, atmo: true, labels: true, follow: true, collide: true,
  tokens: [],            // up to 4 placed tokens
  slots: [],             // 4 sprite slots
  activeSlot: 0,
  leadIdx: 0,
  theme: "night",
  calRef: 3.370,
  calSpanPx: 0           // pixels the rule currently draws for calRef inches
};

const MAXTOK = 4;

Object.assign(ST, { $, $$, APP, CHUNK, KIND_NAME, LAYOUTS, MAXTOK, S, SOLID, Store, T, VERSION, clamp, dlog, floorDiv, hash32, lerp, mod, rngFrom, strHash, toast, toastTimer });
})(window.SANDTABLE = window.SANDTABLE || {});
