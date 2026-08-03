/* SANDTABLE :: js/world/objects.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/world/objects.js"] = "1.4.0";
const { S, setById, toast } = ST;

/* ============================================================================
   PLACED OBJECTS

   Every set already carries a dictionary of props drawn for its own world:
   sarcophagi and braziers in CRYPT, cryopods and consoles in HULL, settees and
   candelabra in HOLLOWAY. The generator uses them to furnish rooms. This layer
   lets you place the same objects by hand, which means the object library is
   themed per set for free and not one new vector had to be drawn for it.

   Two rules shape the data model:

   Objects are keyed by SET, not just by coordinate. A sarcophagus you put down
   in the crypt has no business appearing in the mall at the same spot, and
   switching sets and back must find your work where you left it.

   Objects live OUTSIDE the chunk. A chunk is a pure function of seed, set and
   coordinate and is thrown away and regenerated freely, so anything the chunk
   cache can lose is the wrong place for something a person put there on
   purpose. The renderer and the collision check consult this layer on top of
   whatever the generator produced.
   ========================================================================== */

const KEY = (tx, ty) => tx + "," + ty;

function objMap(setId) {
  const id = setId || S.setId;
  if (!S.objects[id]) S.objects[id] = {};
  return S.objects[id];
}

/* Returns the prop id placed at this tile in the current set, or null. Called
   once per visible tile per frame, so it stays a plain object lookup. */
function objAt(tx, ty) {
  const m = S.objects[S.setId];
  if (!m) return null;
  return m[KEY(tx, ty)] || null;
}

/* hasOwnProperty rather than a truthiness test: "__proto__", "constructor" and
   "toString" are all truthy on any plain object, so a bare lookup will happily
   confirm that a set contains a prop nobody wrote. The self test feeds exactly
   that through the importer. */
const owns = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);

function objDef(propId, setId) {
  const set = setById(setId || S.setId);
  return owns(set.props, propId) ? set.props[propId] : null;
}

/* The catalogue for the current set, sorted so the list does not reshuffle
   when a set is edited. Solid objects are named as such in the UI, because a
   solid object placed in a doorway is a wall you built yourself. */
function objCatalogue(setId) {
  const set = setById(setId || S.setId);
  return Object.keys(set.props || {}).sort().map(id => ({
    id: id,
    name: (set.props[id] && set.props[id].name) || id,
    solid: !!(set.props[id] && set.props[id].solid)
  }));
}

function placeObject(tx, ty, propId, setId) {
  if (!objDef(propId, setId)) { toast("That object is not in this set"); return false; }
  const t = ST.tileAt(tx, ty);
  if (ST.SOLID.has(t.kind)) { toast("Nothing stands in a wall"); return false; }
  objMap(setId)[KEY(tx, ty)] = propId;
  return true;
}

function removeObject(tx, ty, setId) {
  const m = objMap(setId), k = KEY(tx, ty);
  if (!(k in m)) return false;
  delete m[k];
  return true;
}

function clearObjects(setId) {
  const n = objectCount(setId);
  S.objects[setId || S.setId] = {};
  return n;
}

function objectCount(setId) { return Object.keys(objMap(setId)).length; }

/* Import is validated the same way everything else from a file is: an unknown
   set is dropped, an unknown prop is dropped, and a key that is not a pair of
   integers is dropped. Nothing from a file is trusted to name something real. */
function sanitizeObjects(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const setId of Object.keys(raw)) {
    const set = ST.SETS.find(s => s.id === setId);
    if (!set) continue;
    const src = raw[setId];
    if (!src || typeof src !== "object") continue;
    const m = {};
    let n = 0;
    for (const k of Object.keys(src)) {
      if (n >= 4000) break;                       // a file cannot flood the table
      if (!/^-?\d+,-?\d+$/.test(k)) continue;
      const p = src[k];
      if (typeof p !== "string" || !owns(set.props, p)) continue;
      m[k] = p;
      n++;
    }
    out[setId] = m;
  }
  return out;
}

Object.assign(ST, { clearObjects, objAt, objCatalogue, objDef, objMap, objectCount, placeObject, removeObject, sanitizeObjects });
})(window.SANDTABLE = window.SANDTABLE || {});
