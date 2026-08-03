/* SANDTABLE :: js/world/bestiary.js :: v1.4.0 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/world/bestiary.js"] = "1.4.0";

/* ============================================================================
   MONSTERS AND TRAPS

   Two catalogues, in the two data formats this project already uses, because a
   third format would be a third thing to learn and a third thing to get wrong.

   A monster is a character grid, exactly like a sprite in js/sprite/library.js,
   and goes through the same decoder. A trap is a vector part list, exactly like
   a prop in a set file, and goes through the same renderer. Nothing here needed
   a new drawing path.

   Each entry declares which sets it suits. A rattlesnake belongs in BONEYARD
   and CRYPT and would be silly in GALLERIA, but a pit trap belongs anywhere, so
   `sets: "*"` means all of them. The picker puts the ones that suit the current
   set first and keeps the rest available, because a mannequin that should not
   be in the crypt is a judgement for the person running the table, not for me.
   ========================================================================== */

const MONSTERS = [
  {
    id: "crawler", name: "Crawler", sets: ["crypt", "holloway", "boneyard", "blacksite"],
    note: "Low, fast, and rarely alone.",
    pal: { d: "#4a3a2a", k: "#1c1712", r: "#a03a2a", t: "#c9b08a" },
    rows: [
      "................",
      "................",
      "................",
      "................",
      ".....dd....dd...",
      "....dddd..dddd..",
      "...ddkddddddkd..",
      "..tddddddddddt..",
      "..tddddddddddt..",
      "...dddddddddd...",
      "...d.dd..dd.d...",
      "...d.dd..dd.d...",
      "....rrr..rrr....",
      "................",
      "................",
      "................"
    ]
  },
  {
    id: "bonewalker", name: "Bonewalker", sets: ["crypt", "holloway"],
    note: "It was here before you and is in no hurry.",
    pal: { w: "#ddd6c0", d: "#8a8270", k: "#100c08", r: "#6a3a2a" },
    rows: [
      "................",
      ".....wwwwww.....",
      "....wwwwwwww....",
      "....wkkwwkkw....",
      "....wwwwwwww....",
      ".....wkwkww.....",
      "...rrrwwwwrrr...",
      "...dw.wwww.wd...",
      "...dw.wwww.wd...",
      "...dw.wwww.wd...",
      "....w.wwww.w....",
      "....www..www....",
      "....www..www....",
      "....ddd..ddd....",
      "...wwww..wwww...",
      "................"
    ]
  },
  {
    id: "wraith", name: "Wraith", sets: ["crypt", "holloway", "blacksite"],
    note: "No feet, no sound, no reason to be reasonable.",
    pal: { p: "#6f7fa8", d: "#3d4a6a", k: "#dfe8ff", f: "#2a3348" },
    rows: [
      "................",
      "......pppp......",
      ".....pppppp.....",
      "....ppkppkpp....",
      "....pppppppp....",
      "...pppppppppp...",
      "..dppppppppppd..",
      "..dppppppppppd..",
      "..ddppppppppdd..",
      "...ddpppppppd...",
      "...dffppppffd...",
      "....ff.ff.ff....",
      ".....f..f..f....",
      "................",
      "................",
      "................"
    ]
  },
  {
    id: "drone", name: "Drone", sets: ["hull", "galleria", "blacksite"],
    note: "It has already logged you.",
    pal: { g: "#8d94a0", d: "#4a525c", r: "#e04a3a", t: "#57c8dd", k: "#1a2028" },
    rows: [
      "................",
      "................",
      "...d........d...",
      "..dtd......dtd..",
      "...d..gggg..d...",
      "......gggg......",
      "....gggggggg....",
      "...ggkgrrgkgg...",
      "...gggrrrrggg...",
      "...gggggggggg...",
      "....gggggggg....",
      ".....dggggd.....",
      "......dddd......",
      ".......tt.......",
      "................",
      "................"
    ]
  },
  {
    id: "specimen", name: "Specimen", sets: ["blacksite", "hull"],
    note: "Containment was a reasonable idea at the time.",
    pal: { f: "#7a9a6a", d: "#3f5a3a", r: "#c94a5a", k: "#12180f", y: "#d8e05a" },
    rows: [
      "................",
      "......ffff......",
      ".....ffffff.....",
      "....fykffkyf....",
      "....ffffffff....",
      "....dfrrrrfd....",
      "...ffffffffff...",
      "..dffffffffffd..",
      "..dffffffffffd..",
      "..ddffffffffdd..",
      "....ffffffff....",
      "....dff..ffd....",
      "....dff..ffd....",
      "....ddd..ddd....",
      "...dddd..dddd...",
      "................"
    ]
  },
  {
    id: "mannequin", name: "Mannequin", sets: ["galleria", "holloway"],
    note: "It is exactly where it was. You are sure of that.",
    pal: { p: "#d8cfc0", d: "#9a9184", r: "#8a3a4a" },
    rows: [
      "................",
      ".....pppppp.....",
      "....pppppppp....",
      "....pppppppp....",
      "....dppppppd....",
      ".....pppppp.....",
      "......pppp......",
      "...rrpppppprr...",
      "..dprrpppprrpd..",
      "..dppppppppppd..",
      "...pppppppppp...",
      "....dpppppppd...",
      "....ppp..ppp....",
      "....ppp..ppp....",
      "....ddd..ddd....",
      "...dddd..dddd..."
    ]
  },
  {
    id: "serpent", name: "Serpent", sets: ["boneyard", "crypt", "blacksite"],
    note: "Coiled. Patient. Faster than it looks.",
    pal: { s: "#9a8a4a", d: "#5f5426", k: "#12100a", r: "#b03a2a" },
    rows: [
      "................",
      "................",
      "....dddddddd....",
      "...ddssssssdd...",
      "..dds......sdd..",
      "..ds..dddd..sd..",
      "..ds.ddssdd.sd..",
      "..ds.ds..sd.sd..",
      "..ds.ds..sd.sd..",
      "..ds.dds.sd.sd..",
      "..dss.dddd.ssd..",
      "...dss....ssd...",
      "....dskkkksd....",
      ".....dsrrsd.....",
      "......dddd......",
      "................"
    ]
  },
  {
    id: "brute", name: "Brute", sets: "*",
    note: "Two tiles of bad news. Set its size to two on the token bar.",
    pal: { m: "#6a5a4a", d: "#3a3028", k: "#100c08", r: "#8a2a2a", t: "#c9b08a" },
    rows: [
      "................",
      "................",
      "....mmmmmmmm....",
      "...mmmmmmmmmm...",
      "...mmkmmmmkmm...",
      "...mmmmmmmmmm...",
      "....mmrrrrmm....",
      "..mmmmmmmmmmmm..",
      ".tmmmmmmmmmmmmt.",
      ".tmmmmmmmmmmmmt.",
      ".tdmmmmmmmmmmdt.",
      "..dmmmmmmmmmmd..",
      "...mmmm..mmmm...",
      "...mmmm..mmmm...",
      "...dddd..dddd...",
      "..ddddd..ddddd.."
    ]
  }
];

/* Traps are vector part lists, so they go through drawProp with everything
   else. They are drawn flat and low contrast on purpose: a trap the players
   can read across the table from the wrong side of the screen is not a trap. */
const TRAPS = [
  {
    id: "pit", name: "Pit", sets: "*", note: "The floor was a suggestion.",
    parts: [
      { k: "r", x: .12, y: .12, w: .76, h: .76, f: "#0a0a0c", s: "@wallEdge", sw: .05 },
      { k: "p", pts: [[.12, .12], [.88, .12], [.76, .26], [.24, .26]], f: "#1a1a1e" },
      { k: "p", pts: [[.12, .88], [.88, .88], [.76, .74], [.24, .74]], f: "#141418" }
    ]
  },
  {
    id: "darts", name: "Dart vents", sets: "*", note: "Pressure plate, then a wall you were not watching.",
    parts: [
      { k: "r", x: .18, y: .18, w: .64, h: .64, s: "@wallEdge", sw: .05 },
      { k: "c", x: .34, y: .34, r: .05, f: "@wallEdge" },
      { k: "c", x: .66, y: .34, r: .05, f: "@wallEdge" },
      { k: "c", x: .34, y: .66, r: .05, f: "@wallEdge" },
      { k: "c", x: .66, y: .66, r: .05, f: "@wallEdge" },
      { k: "l", x1: .5, y1: .28, x2: .5, y2: .72, s: "@accent", sw: .03 }
    ]
  },
  {
    id: "tripwire", name: "Tripwire", sets: "*", note: "Ankle height. Runs to something else.",
    parts: [
      { k: "l", x1: .04, y1: .62, x2: .96, y2: .48, s: "@doorAcc", sw: .035 },
      { k: "c", x: .08, y: .62, r: .06, f: "@wallEdge" },
      { k: "c", x: .92, y: .48, r: .06, f: "@wallEdge" }
    ]
  },
  {
    id: "ward", name: "Ward", sets: ["crypt", "holloway", "blacksite"], note: "Chalk, or something like it.",
    parts: [
      { k: "c", x: .5, y: .5, r: .34, s: "@accent", sw: .035 },
      { k: "c", x: .5, y: .5, r: .22, s: "@accent", sw: .025 },
      { k: "p", pts: [[.5, .2], [.75, .62], [.25, .62]], s: "@accent", sw: .03 },
      { k: "g", x: .5, y: .5, r: .4, c: "@glow" }
    ]
  },
  {
    id: "vent", name: "Gas vent", sets: ["hull", "blacksite", "galleria"], note: "You will notice it late.",
    parts: [
      { k: "r", x: .22, y: .22, w: .56, h: .56, s: "@wallEdge", sw: .05 },
      { k: "l", x1: .3, y1: .34, x2: .7, y2: .34, s: "@wallEdge", sw: .04 },
      { k: "l", x1: .3, y1: .5, x2: .7, y2: .5, s: "@wallEdge", sw: .04 },
      { k: "l", x1: .3, y1: .66, x2: .7, y2: .66, s: "@wallEdge", sw: .04 },
      { k: "g", x: .5, y: .5, r: .45, c: "@accent" }
    ]
  },
  {
    id: "snare", name: "Snare", sets: ["boneyard", "crypt", "holloway"], note: "Rope, tension, and a bad day.",
    parts: [
      { k: "a", x: .5, y: .55, r: .3, a0: 0.5, a1: 5.9, s: "@doorAcc", sw: .045 },
      { k: "l", x1: .5, y1: .25, x2: .5, y2: .04, s: "@doorAcc", sw: .03 },
      { k: "c", x: .5, y: .55, r: .08, f: "@wallEdge" }
    ]
  }
];

const suits = (e, setId) => e.sets === "*" || (Array.isArray(e.sets) && e.sets.indexOf(setId) >= 0);

/* Sorted so entries that suit the current set come first, and stably within
   each half, so the picker does not reshuffle under the pointer. */
function bestiary(kind, setId) {
  const id = setId || ST.S.setId;
  const src = kind === "trap" ? TRAPS : MONSTERS;
  const a = src.filter(e => suits(e, id)), b = src.filter(e => !suits(e, id));
  return a.concat(b).map(e => ({ id: e.id, name: e.name, note: e.note, kind: kind, fits: suits(e, id) }));
}

const owns = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
function bestiaryDef(kind, id) {
  const src = kind === "trap" ? TRAPS : MONSTERS;
  return src.find(e => e.id === id) || null;
}

Object.assign(ST, { MONSTERS, TRAPS, bestiary, bestiaryDef, suitsSet: suits, owns });
})(window.SANDTABLE = window.SANDTABLE || {});
