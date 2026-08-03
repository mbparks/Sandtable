/* SANDTABLE :: js/sets/holloway.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/holloway.js"] = "1.3.1";
const { registerSet } = ST;

registerSet({
  id: "holloway", name: "HOLLOWAY", kicker: "Victorian haunted mansion. Wainscot, papered walls, candles guttering.",
  layout: "rooms", lp: { minLeaf: 5, roomPad: 0, corridorW: 1, doorChance: 0.92 },
  floorPat: "parquet", wallPat: "wainscot", voidPat: "rock",
  pal: {
    void: "#0a0808", voidAlt: "#141010", floor: "#4a3324", floorAlt: "#573a2a", grout: "#2a1c14",
    wall: "#5c4436", wallFace: "#715544", wallEdge: "#2e2118", door: "#3d2a1d", doorAcc: "#a9873f",
    ink: "#0e0a08", accent: "#b0243a", glow: "#ffd08a"
  },
  atmo: { tint: "#2a1208", a: 0.2, vig: 0.42 },
  halls: { name: "Hallway", scatter: [{ p: "runner", c: 0.5 }, { p: "cobweb", c: 0.06 }, { p: "sconce", c: 0.05 }] },
  rooms: [
    { id: "parlour", name: "Parlour", w: 3, props: [{ p: "settee", n: [1, 2] }, { p: "table", n: [1, 2] }, { p: "hearth", n: [1, 1] }, { p: "rug", n: [1, 1] }] },
    { id: "library", name: "Library", w: 3, props: [{ p: "bookcase", n: [3, 6] }, { p: "deskV", n: [1, 1] }, { p: "candelabra", n: [1, 2] }] },
    { id: "dining", name: "Dining Room", w: 2, props: [{ p: "longtable", n: [1, 1] }, { p: "chairV", n: [4, 6] }, { p: "candelabra", n: [1, 1] }] },
    { id: "bed", name: "Bedchamber", w: 3, props: [{ p: "fourposter", n: [1, 1] }, { p: "wardrobe", n: [1, 2] }, { p: "mirror", n: [0, 1] }] },
    { id: "conserv", name: "Conservatory", w: 2, props: [{ p: "fernpot", n: [4, 8] }, { p: "chairV", n: [1, 2] }] },
    { id: "nursery", name: "Nursery", w: 1, props: [{ p: "rocker", n: [1, 1] }, { p: "dollhouse", n: [1, 1] }, { p: "cobweb", n: [2, 4] }] },
    { id: "gallery", name: "Portrait Gallery", w: 2, props: [{ p: "portrait", n: [3, 6] }, { p: "sconce", n: [2, 3] }] },
    { id: "scullery", name: "Scullery", w: 2, props: [{ p: "basin", n: [1, 2] }, { p: "shelfV", n: [2, 3] }] },
    { id: "sealed", name: "Sealed Room", w: 1, props: [{ p: "cobweb", n: [5, 10] }, { p: "crateV", n: [1, 3] }] }
  ],
  props: {
    settee: { name: "Settee", solid: 1, parts: [{ k: "r", x: .1, y: .32, w: .8, h: .38, f: "#6d2233", s: "#2a0d13", sw: .04 }, { k: "r", x: .1, y: .26, w: .8, h: .14, f: "#8a2f42" }, { k: "c", x: .28, y: .5, r: .07, f: "#8a2f42" }, { k: "c", x: .68, y: .5, r: .07, f: "#8a2f42" }] },
    table: { name: "Occasional Table", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .28, f: "#4f3520", s: "#251708", sw: .045 }, { k: "c", x: .5, y: .5, r: .17, f: "#63421f" }] },
    longtable: { name: "Dining Table", solid: 1, parts: [{ k: "r", x: .06, y: .26, w: .88, h: .48, f: "#4f3520", s: "#251708", sw: .05 }, { k: "r", x: .12, y: .32, w: .76, h: .36, f: "#66451f" }] },
    chairV: { name: "Chair", solid: 0, parts: [{ k: "r", x: .32, y: .34, w: .36, h: .36, f: "#4a3320", s: "#241708", sw: .04 }, { k: "r", x: .32, y: .26, w: .36, h: .1, f: "#5e421f" }] },
    hearth: { name: "Fireplace", solid: 1, parts: [{ k: "g", x: .5, y: .58, r: .6, c: "@glow" }, { k: "r", x: .1, y: .12, w: .8, h: .58, f: "#4a4239", s: "#231e19", sw: .05 }, { k: "r", x: .24, y: .3, w: .52, h: .4, f: "#150f0b" }, { k: "c", x: .5, y: .6, r: .13, f: "#ff8b2c" }, { k: "c", x: .5, y: .6, r: .06, f: "#ffe0a2" }] },
    bookcase: { name: "Bookcase", solid: 1, parts: [{ k: "r", x: .06, y: .16, w: .88, h: .68, f: "#3b2718", s: "#1d1108", sw: .05 }, { k: "r", x: .12, y: .22, w: .76, h: .24, f: "#7a3226" }, { k: "r", x: .12, y: .5, w: .76, h: .24, f: "#5d5a2e" }, { k: "l", x1: .3, y1: .22, x2: .3, y2: .74, s: "#2a1a0e", sw: .03 }, { k: "l", x1: .58, y1: .22, x2: .58, y2: .74, s: "#2a1a0e", sw: .03 }] },
    deskV: { name: "Writing Desk", solid: 1, parts: [{ k: "r", x: .1, y: .3, w: .8, h: .4, f: "#4f3520", s: "#251708", sw: .045 }, { k: "r", x: .16, y: .36, w: .3, h: .26, f: "#e5decb" }, { k: "c", x: .72, y: .46, r: .05, f: "#1b1b1b" }] },
    candelabra: { name: "Candelabra", solid: 0, parts: [{ k: "g", x: .5, y: .48, r: .48, c: "@glow" }, { k: "l", x1: .5, y1: .74, x2: .5, y2: .42, s: "@doorAcc", sw: .06 }, { k: "l", x1: .32, y1: .5, x2: .68, y2: .5, s: "@doorAcc", sw: .05 }, { k: "c", x: .32, y: .46, r: .05, f: "#ffd88a" }, { k: "c", x: .5, y: .4, r: .05, f: "#ffd88a" }, { k: "c", x: .68, y: .46, r: .05, f: "#ffd88a" }] },
    fourposter: { name: "Four Poster Bed", solid: 1, parts: [{ k: "r", x: .08, y: .1, w: .84, h: .8, f: "#3b2718", s: "#1d1108", sw: .05 }, { k: "r", x: .16, y: .18, w: .68, h: .64, f: "#7d2436" }, { k: "r", x: .2, y: .2, w: .6, h: .18, f: "#e0d8c4" }, { k: "c", x: .12, y: .14, r: .06, f: "@doorAcc" }, { k: "c", x: .88, y: .14, r: .06, f: "@doorAcc" }] },
    wardrobe: { name: "Wardrobe", solid: 1, parts: [{ k: "r", x: .12, y: .12, w: .76, h: .76, f: "#3b2718", s: "#1a0f07", sw: .05 }, { k: "l", x1: .5, y1: .16, x2: .5, y2: .84, s: "#1a0f07", sw: .04 }, { k: "c", x: .44, y: .5, r: .035, f: "@doorAcc" }, { k: "c", x: .56, y: .5, r: .035, f: "@doorAcc" }] },
    mirror: { name: "Looking Glass", solid: 1, parts: [{ k: "r", x: .24, y: .14, w: .52, h: .72, f: "@doorAcc", s: "#5c471c", sw: .04 }, { k: "r", x: .3, y: .2, w: .4, h: .6, f: "#3a4a4c" }, { k: "l", x1: .34, y1: .72, x2: .64, y2: .26, s: "#63797a", sw: .05 }] },
    fernpot: { name: "Fern", solid: 0, parts: [{ k: "c", x: .5, y: .62, r: .18, f: "#7a4a2c", s: "#3a2110", sw: .035 }, { k: "l", x1: .5, y1: .58, x2: .3, y2: .28, s: "#3f6b34", sw: .06 }, { k: "l", x1: .5, y1: .58, x2: .7, y2: .3, s: "#4a7a3c", sw: .06 }, { k: "l", x1: .5, y1: .58, x2: .5, y2: .22, s: "#548a44", sw: .06 }] },
    rocker: { name: "Rocking Chair", solid: 0, parts: [{ k: "r", x: .3, y: .3, w: .4, h: .34, f: "#4a3320", s: "#241708", sw: .04 }, { k: "a", x: .5, y: .66, r: .28, a0: 3.34, a1: 6.08, s: "#241708", sw: .06 }] },
    dollhouse: { name: "Doll House", solid: 1, parts: [{ k: "r", x: .22, y: .38, w: .56, h: .4, f: "#7d6a4c", s: "#2f2415", sw: .04 }, { k: "p", pts: [[.18, .38], [.5, .18], [.82, .38]], f: "#7a3226" }, { k: "r", x: .44, y: .58, w: .13, h: .2, f: "#2f2415" }] },
    portrait: { name: "Portrait", solid: 1, parts: [{ k: "r", x: .18, y: .18, w: .64, h: .64, f: "@doorAcc", s: "#5c471c", sw: .045 }, { k: "r", x: .24, y: .24, w: .52, h: .52, f: "#2b2418" }, { k: "c", x: .5, y: .42, r: .1, f: "#6d6350" }, { k: "p", pts: [[.34, .74], [.5, .52], [.66, .74]], f: "#4a4132" }] },
    basin: { name: "Basin", solid: 1, parts: [{ k: "r", x: .16, y: .3, w: .68, h: .4, f: "#8e9a9c", s: "#4a5354", sw: .045 }, { k: "r", x: .22, y: .36, w: .56, h: .28, f: "#33484b" }] },
    shelfV: { name: "Shelf", solid: 1, parts: [{ k: "r", x: .08, y: .34, w: .84, h: .32, f: "#3b2718", s: "#1a0f07", sw: .045 }, { k: "c", x: .26, y: .5, r: .07, f: "#8e9a9c" }, { k: "c", x: .48, y: .5, r: .07, f: "#7d6a4c" }, { k: "c", x: .7, y: .5, r: .07, f: "#5d5a2e" }] },
    crateV: { name: "Dust Sheeted Crate", solid: 1, parts: [{ k: "r", x: .18, y: .2, w: .64, h: .6, f: "#b9b2a0", s: "#6d675a", sw: .04 }, { k: "p", pts: [[.18, .3], [.4, .2], [.62, .26], [.82, .2], [.82, .3]], f: "#cdc6b3" }] },
    rug: { name: "Turkey Carpet", solid: 0, parts: [{ k: "r", x: .04, y: .12, w: .92, h: .76, f: "#7a2231", s: "#3d1119", sw: .04 }, { k: "r", x: .14, y: .24, w: .72, h: .52, f: "#9c3a3a" }, { k: "c", x: .5, y: .5, r: .14, f: "#c8a24b" }] },
    runner: { name: "Hall Runner", solid: 0, parts: [{ k: "r", x: .1, y: 0, w: .8, h: 1, f: "#6b2130" }, { k: "l", x1: .18, y1: 0, x2: .18, y2: 1, s: "#c8a24b", sw: .035 }, { k: "l", x1: .82, y1: 0, x2: .82, y2: 1, s: "#c8a24b", sw: .035 }] },
    sconce: { name: "Sconce", solid: 0, parts: [{ k: "g", x: .5, y: .5, r: .5, c: "@glow" }, { k: "c", x: .5, y: .5, r: .09, f: "#ffd88a" }, { k: "a", x: .5, y: .56, r: .16, a0: 3.14, a1: 6.28, s: "@doorAcc", sw: .06 }] },
    cobweb: { name: "Cobweb", solid: 0, parts: [{ k: "a", x: .08, y: .08, r: .3, a0: 0, a1: 1.57, s: "#cfc9bd", sw: .025 }, { k: "a", x: .08, y: .08, r: .5, a0: 0, a1: 1.57, s: "#b9b3a7", sw: .025 }, { k: "l", x1: .08, y1: .08, x2: .62, y2: .5, s: "#cfc9bd", sw: .02 }, { k: "l", x1: .08, y1: .08, x2: .2, y2: .68, s: "#cfc9bd", sw: .02 }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
