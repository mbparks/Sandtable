/* SANDTABLE :: js/sets/crypt.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/crypt.js"] = "1.3.1";
const { registerSet } = ST;

registerSet({
  id: "crypt", name: "CRYPT", kicker: "The traditional dungeon. Mortared stone, iron doors, torchlight.",
  layout: "rooms", lp: { minLeaf: 6, roomPad: 1, corridorW: 1, doorChance: 0.7 },
  floorPat: "flagstone", wallPat: "block", voidPat: "rock",
  pal: {
    void: "#0b0d0f", voidAlt: "#141719", floor: "#3b3a36", floorAlt: "#464540", grout: "#22221f",
    wall: "#55524a", wallFace: "#6b675c", wallEdge: "#2a2925", door: "#4a3a28", doorAcc: "#8c6b3a",
    ink: "#0c0c0b", accent: "#c9974b", glow: "#ff9d3c"
  },
  atmo: { tint: "#2a1a06", a: 0.16, vig: 0.34 },
  halls: { name: "Passage", scatter: [{ p: "rubble", c: 0.05 }, { p: "bones", c: 0.02 }, { p: "puddle", c: 0.02 }] },
  rooms: [
    { id: "hall", name: "Pillared Hall", w: 3, props: [{ p: "pillar", n: [2, 4] }, { p: "brazier", n: [1, 2] }], scatter: [{ p: "rubble", c: 0.03 }] },
    { id: "crypt", name: "Crypt", w: 3, props: [{ p: "sarcophagus", n: [1, 3] }, { p: "bones", n: [1, 3] }] },
    { id: "cistern", name: "Cistern", w: 2, floorPat: "flagstone", props: [{ p: "puddle", n: [3, 7] }, { p: "well", n: [0, 1] }] },
    { id: "shrine", name: "Shrine", w: 2, props: [{ p: "altar", n: [1, 1] }, { p: "brazier", n: [2, 2] }, { p: "candle", n: [1, 3] }] },
    { id: "vault", name: "Vault", w: 2, props: [{ p: "chest", n: [1, 2] }, { p: "crate", n: [1, 3] }] },
    { id: "cell", name: "Cell Block", w: 2, props: [{ p: "cot", n: [1, 3] }, { p: "bones", n: [0, 2] }] },
    { id: "myco", name: "Mycelium Grotto", w: 1, props: [{ p: "mushroom", n: [4, 9] }, { p: "rubble", n: [1, 3] }] },
    { id: "collapse", name: "Collapsed Gallery", w: 2, props: [{ p: "rubble", n: [5, 11] }, { p: "pillarBroke", n: [1, 3] }] }
  ],
  props: {
    pillar: { name: "Pillar", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .3, f: "@wall", s: "@wallEdge", sw: .04 }, { k: "c", x: .5, y: .5, r: .21, f: "@wallFace" }, { k: "a", x: .5, y: .5, r: .26, a0: 2.5, a1: 4.2, s: "@wallEdge", sw: .05 }] },
    pillarBroke: { name: "Broken Pillar", solid: 1, parts: [{ k: "p", pts: [[.22, .74], [.3, .3], [.6, .24], [.74, .5], [.68, .78]], f: "@wall", s: "@wallEdge", sw: .04 }, { k: "c", x: .48, y: .5, r: .12, f: "@wallFace" }] },
    brazier: { name: "Brazier", solid: 1, parts: [{ k: "g", x: .5, y: .48, r: .62, c: "@glow" }, { k: "c", x: .5, y: .58, r: .26, f: "#2c2822", s: "@wallEdge", sw: .04 }, { k: "c", x: .5, y: .5, r: .17, f: "#ff7b22" }, { k: "c", x: .5, y: .47, r: .09, f: "#ffe08a" }] },
    candle: { name: "Candle", solid: 0, parts: [{ k: "g", x: .5, y: .46, r: .34, c: "@glow" }, { k: "r", x: .44, y: .46, w: .12, h: .26, f: "#e8ddc0" }, { k: "c", x: .5, y: .44, r: .05, f: "#ffd88a" }] },
    sarcophagus: { name: "Sarcophagus", solid: 1, parts: [{ k: "r", x: .14, y: .2, w: .72, h: .6, f: "@wall", s: "@wallEdge", sw: .045 }, { k: "r", x: .22, y: .28, w: .56, h: .44, f: "@wallFace" }, { k: "p", pts: [[.5, .34], [.58, .5], [.5, .66], [.42, .5]], f: "@wallEdge" }] },
    altar: { name: "Altar", solid: 1, parts: [{ k: "r", x: .12, y: .28, w: .76, h: .44, f: "@wallFace", s: "@wallEdge", sw: .05 }, { k: "r", x: .2, y: .36, w: .6, h: .28, f: "#6f5b3d" }, { k: "c", x: .5, y: .5, r: .09, f: "@accent" }] },
    chest: { name: "Chest", solid: 1, parts: [{ k: "r", x: .2, y: .3, w: .6, h: .42, f: "#5a3f22", s: "#2b1c0d", sw: .05 }, { k: "r", x: .2, y: .3, w: .6, h: .12, f: "#7a5a30" }, { k: "r", x: .44, y: .42, w: .12, h: .14, f: "@accent" }] },
    crate: { name: "Crate", solid: 1, parts: [{ k: "r", x: .18, y: .18, w: .64, h: .64, f: "#6a4f2c", s: "#33230f", sw: .05 }, { k: "l", x1: .18, y1: .18, x2: .82, y2: .82, s: "#33230f", sw: .045 }, { k: "l", x1: .82, y1: .18, x2: .18, y2: .82, s: "#33230f", sw: .045 }] },
    cot: { name: "Cot", solid: 0, parts: [{ k: "r", x: .16, y: .26, w: .68, h: .48, f: "#4a4038", s: "#241f19", sw: .04 }, { k: "r", x: .2, y: .3, w: .26, h: .4, f: "#8a8272" }] },
    well: { name: "Well", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .38, f: "@wall", s: "@wallEdge", sw: .05 }, { k: "c", x: .5, y: .5, r: .26, f: "#0a1417" }, { k: "c", x: .5, y: .5, r: .2, f: "#132a30" }] },
    puddle: { name: "Standing Water", solid: 0, parts: [{ k: "p", pts: [[.2, .56], [.36, .4], [.62, .38], [.8, .52], [.66, .7], [.36, .72]], f: "#1c3238" }, { k: "p", pts: [[.32, .55], [.44, .48], [.56, .52]], f: "#2f5560" }] },
    rubble: { name: "Rubble", solid: 0, parts: [{ k: "p", pts: [[.3, .6], [.4, .44], [.54, .5], [.5, .66]], f: "@wall" }, { k: "p", pts: [[.56, .62], [.66, .52], [.74, .64]], f: "@wallEdge" }, { k: "c", x: .35, y: .7, r: .05, f: "@wallFace" }] },
    bones: { name: "Bones", solid: 0, parts: [{ k: "l", x1: .32, y1: .62, x2: .66, y2: .48, s: "#cfc6ad", sw: .07 }, { k: "c", x: .3, y: .63, r: .05, f: "#cfc6ad" }, { k: "c", x: .68, y: .47, r: .05, f: "#cfc6ad" }, { k: "c", x: .58, y: .66, r: .09, f: "#ded5bc", s: "#8d8672", sw: .02 }] },
    mushroom: { name: "Cave Fungus", solid: 0, parts: [{ k: "g", x: .5, y: .5, r: .4, c: "#4fd6c0" }, { k: "r", x: .46, y: .5, w: .08, h: .2, f: "#cfd6c4" }, { k: "a", x: .5, y: .5, r: .17, a0: 3.14, a1: 6.28, s: "#67e0c6", sw: .12 }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
