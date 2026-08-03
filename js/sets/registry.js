/* SANDTABLE :: js/sets/registry.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/registry.js"] = "1.3.1";
const { LAYOUTS } = ST;

/* ============================================================================
   SETS
   A set is DATA, not code. Floors, walls, voids and doors are named patterns
   the shared renderer knows how to draw; every prop is a short list of vector
   parts in tile units (0..1 across one tile). Adding a seventh set therefore
   means adding one object to this array and nothing else. That is the whole
   point of the registry: no new drawing code per set.

   Part vocabulary:
     {k:'r', x,y,w,h, f,s,sw, rot}   rectangle
     {k:'c', x,y,r,   f,s,sw}        circle
     {k:'l', x1,y1,x2,y2, s,sw}      line
     {k:'p', pts:[[x,y]..], f,s,sw}  polygon
     {k:'a', x,y,r,a0,a1, s,sw}      arc
     {k:'g', x,y,r, c}               radial glow
   Colours may be a hex string or a palette key in the form '@accent'.
   ========================================================================== */

const SETS = [];
function registerSet(def) {
  if (!def || !def.id) throw new Error("set needs an id");
  if (SETS.some(s => s.id === def.id)) throw new Error("duplicate set id: " + def.id);
  if (!LAYOUTS[def.layout]) throw new Error("unknown layout: " + def.layout);
  SETS.push(def);
  return def;
}
const setById = (id) => SETS.find(s => s.id === id) || SETS[0];

/* ------------------------------------------------------------- 1. CRYPT */

Object.assign(ST, { SETS, registerSet, setById });
})(window.SANDTABLE = window.SANDTABLE || {});
