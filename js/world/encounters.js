/* SANDTABLE :: js/world/encounters.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/world/encounters.js"] = "1.4.0";
const { S, bestiaryDef, owns, toast } = ST;

/* ============================================================================
   HIDDEN ENCOUNTERS

   Monsters and traps the person running the table puts down in advance, which
   the table does not show until a token gets close enough to have noticed them.

   Three rules do the real work here, and two of them are about what NOT to do.

   ONE. An encounter never affects collision. A hidden monster that blocked
   movement would announce itself the moment a token failed to walk through the
   tile it is standing on, and the footing outline would draw a bright line
   around it, which is the opposite of hidden. Encounters are drawn and nothing
   else. If you want a monster to be an obstacle, put an object there too and
   accept that the players can see it.

   TWO. Noticing is permanent. A monster that reappears and vanishes as a token
   steps back and forth is a bug wearing a feature's clothes. Once an encounter
   has been seen it stays seen, and there is a Forget sightings control for
   running the same scene again rather than an automatic re-hide.

   THREE. The reveal is proximity, not line of sight. There is no fog of war in
   this instrument and pretending otherwise would be worse than not trying: a
   notice radius you set per encounter is honest about what it is, and the
   person running the table can override it by eye, which they were going to do
   anyway.
   ========================================================================== */

const KEY = (tx, ty) => tx + "," + ty;
const MAXR = 12;

function encMap(setId) {
  const id = setId || S.setId;
  if (!S.encounters[id]) S.encounters[id] = {};
  return S.encounters[id];
}

function encAt(tx, ty) {
  const m = S.encounters[S.setId];
  if (!m) return null;
  return m[KEY(tx, ty)] || null;
}

function placeEncounter(tx, ty, kind, id, radius, setId) {
  if (kind !== "monster" && kind !== "trap") return false;
  if (!bestiaryDef(kind, id)) { toast("No such " + kind); return false; }
  const t = ST.tileAt(tx, ty);
  if (ST.SOLID.has(t.kind)) { toast("Nothing lurks inside a wall"); return false; }
  const r = Math.max(0, Math.min(MAXR, Math.round(Number(radius) || 2)));
  encMap(setId)[KEY(tx, ty)] = { kind: kind, id: id, r: r, seen: false };
  return true;
}

function removeEncounter(tx, ty, setId) {
  const m = encMap(setId), k = KEY(tx, ty);
  if (!owns(m, k)) return false;
  delete m[k];
  return true;
}

function clearEncounters(setId) {
  const n = encounterCount(setId);
  S.encounters[setId || S.setId] = {};
  return n;
}

function encounterCount(setId) { return Object.keys(encMap(setId)).length; }
function hiddenCount(setId) {
  const m = encMap(setId);
  return Object.keys(m).filter(k => !m[k].seen).length;
}

/* Forgetting is deliberate and manual: it is how you run the same room for a
   second group, not something the app decides on your behalf. */
function forgetSightings(setId) {
  const m = encMap(setId);
  let n = 0;
  for (const k of Object.keys(m)) if (m[k].seen) { m[k].seen = false; n++; }
  return n;
}

/* Chebyshev distance, because the tiles are square and a token one tile
   diagonally away is one tile away on this table. Returns how many encounters
   were newly noticed, so the caller can say so out loud. */
function updateSightings() {
  const m = S.encounters[S.setId];
  if (!m) return 0;
  let found = 0;
  for (const k of Object.keys(m)) {
    const e = m[k];
    if (e.seen) continue;
    const c = k.split(",");
    const ex = parseInt(c[0], 10), ey = parseInt(c[1], 10);
    for (const t of S.tokens) {
      if (Math.max(Math.abs(t.x - ex), Math.abs(t.y - ey)) <= e.r) { e.seen = true; found++; break; }
    }
  }
  return found;
}

/* What the players are allowed to see. The DM view is a separate question and
   is asked by the renderer, not here, so this stays the single answer to "has
   this been noticed". */
function encRevealed(e) { return !!(e && e.seen); }

function sanitizeEncounters(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const setId of Object.keys(raw)) {
    if (!ST.SETS.some(s => s.id === setId)) continue;
    const src = raw[setId];
    if (!src || typeof src !== "object") continue;
    const m = {};
    let n = 0;
    for (const k of Object.keys(src)) {
      if (n >= 2000) break;
      if (!/^-?\d+,-?\d+$/.test(k)) continue;
      const e = src[k];
      if (!e || typeof e !== "object") continue;
      if (e.kind !== "monster" && e.kind !== "trap") continue;
      if (typeof e.id !== "string" || !bestiaryDef(e.kind, e.id)) continue;
      m[k] = { kind: e.kind, id: e.id, r: Math.max(0, Math.min(MAXR, Math.round(Number(e.r) || 2))), seen: e.seen === true };
      n++;
    }
    out[setId] = m;
  }
  return out;
}

Object.assign(ST, {
  MAXNOTICE: MAXR, clearEncounters, encAt, encMap, encRevealed, encounterCount,
  forgetSightings, hiddenCount, placeEncounter, removeEncounter, sanitizeEncounters, updateSightings
});
})(window.SANDTABLE = window.SANDTABLE || {});
