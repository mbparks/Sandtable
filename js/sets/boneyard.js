/* SANDTABLE :: js/sets/boneyard.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/boneyard.js"] = "1.3.1";
const { registerSet } = ST;

registerSet({
  id: "boneyard", name: "BONEYARD", kicker: "Old west ghost town. Sun bleached clapboard, dust, an empty street.",
  layout: "blocks", lp: { minB: 4, maxB: 8, laneW: 3, doorChance: 1 },
  floorPat: "dirt", wallPat: "clapboard", voidPat: "scrub",
  pal: {
    void: "#6f6552", voidAlt: "#7c7260", floor: "#8a7a5f", floorAlt: "#95866c", grout: "#6d5f48",
    wall: "#7d6c56", wallFace: "#93805f", wallEdge: "#4a3f31", door: "#5b4a38", doorAcc: "#33291e",
    ink: "#332a1e", accent: "#b4552e", glow: "#ffe1a1"
  },
  atmo: { tint: "#c9a45a", a: 0.12, vig: 0.2 },
  halls: { name: "Main Street", scatter: [{ p: "tumbleweed", c: 0.03 }, { p: "rut", c: 0.12 }, { p: "sage", c: 0.03 }] },
  rooms: [
    { id: "saloon", name: "Saloon", w: 3, floorPat: "plank", props: [{ p: "bar", n: [1, 1] }, { p: "roundtable", n: [2, 4] }, { p: "stool", n: [3, 6] }, { p: "piano", n: [0, 1] }] },
    { id: "mercantile", name: "Mercantile", w: 2, floorPat: "plank", props: [{ p: "counter", n: [1, 2] }, { p: "barrel", n: [2, 5] }, { p: "sackpile", n: [1, 3] }] },
    { id: "jail", name: "Jail", w: 2, floorPat: "plank", props: [{ p: "cellbars", n: [2, 4] }, { p: "deskW", n: [1, 1] }, { p: "stool", n: [1, 2] }] },
    { id: "livery", name: "Livery Stable", w: 2, props: [{ p: "stall", n: [2, 4] }, { p: "hay", n: [2, 5] }, { p: "trough", n: [1, 2] }] },
    { id: "church", name: "Chapel", w: 1, floorPat: "plank", props: [{ p: "pew", n: [4, 7] }, { p: "lectern", n: [1, 1] }] },
    { id: "undertaker", name: "Undertaker", w: 1, floorPat: "plank", props: [{ p: "coffin", n: [2, 4] }, { p: "counter", n: [1, 1] }] },
    { id: "assay", name: "Assay Office", w: 2, floorPat: "plank", props: [{ p: "counter", n: [1, 2] }, { p: "scaleW", n: [1, 1] }, { p: "orecart", n: [0, 1] }] },
    { id: "ruin", name: "Burned Out Shell", w: 2, props: [{ p: "charred", n: [4, 9] }, { p: "sage", n: [1, 3] }] },
    { id: "boot", name: "Boot Hill Plot", w: 1, props: [{ p: "grave", n: [3, 6] }, { p: "sage", n: [1, 2] }] }
  ],
  props: {
    bar: { name: "Bar", solid: 1, parts: [{ k: "r", x: .02, y: .3, w: .96, h: .4, f: "#6a4d2c", s: "#33230f", sw: .05 }, { k: "r", x: .02, y: .3, w: .96, h: .12, f: "#8a6836" }, { k: "c", x: .3, y: .56, r: .05, f: "#c8b47a" }, { k: "c", x: .62, y: .56, r: .05, f: "#c8b47a" }] },
    roundtable: { name: "Card Table", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .3, f: "#3f5a3a", s: "#2a1a0e", sw: .05 }, { k: "r", x: .4, y: .42, w: .12, h: .16, f: "#e3ddc9" }, { k: "c", x: .62, y: .56, r: .05, f: "#c8b47a" }] },
    stool: { name: "Stool", solid: 0, parts: [{ k: "c", x: .5, y: .5, r: .16, f: "#6a4d2c", s: "#33230f", sw: .04 }] },
    piano: { name: "Upright Piano", solid: 1, parts: [{ k: "r", x: .08, y: .24, w: .84, h: .48, f: "#3a2a1a", s: "#1c1208", sw: .05 }, { k: "r", x: .14, y: .56, w: .72, h: .14, f: "#e8e2d0" }, { k: "l", x1: .24, y1: .56, x2: .24, y2: .66, s: "#1c1208", sw: .03 }, { k: "l", x1: .4, y1: .56, x2: .4, y2: .66, s: "#1c1208", sw: .03 }, { k: "l", x1: .58, y1: .56, x2: .58, y2: .66, s: "#1c1208", sw: .03 }] },
    counter: { name: "Counter", solid: 1, parts: [{ k: "r", x: .04, y: .34, w: .92, h: .34, f: "#6a4d2c", s: "#33230f", sw: .05 }, { k: "r", x: .04, y: .34, w: .92, h: .1, f: "#8a6836" }] },
    barrel: { name: "Barrel", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .28, f: "#6a4d2c", s: "#33230f", sw: .05 }, { k: "c", x: .5, y: .5, r: .2, f: "#7d5c33" }, { k: "a", x: .5, y: .5, r: .24, a0: 0, a1: 6.28, s: "#4a3a22", sw: .04 }] },
    sackpile: { name: "Sacks", solid: 0, parts: [{ k: "c", x: .38, y: .56, r: .18, f: "#b4a377", s: "#6d5f48", sw: .03 }, { k: "c", x: .62, y: .5, r: .16, f: "#c2b184", s: "#6d5f48", sw: .03 }] },
    cellbars: { name: "Cell Bars", solid: 1, parts: [{ k: "r", x: 0, y: .4, w: 1, h: .2, f: "#4b4a46" }, { k: "l", x1: .16, y1: .1, x2: .16, y2: .9, s: "#3a3936", sw: .07 }, { k: "l", x1: .38, y1: .1, x2: .38, y2: .9, s: "#3a3936", sw: .07 }, { k: "l", x1: .62, y1: .1, x2: .62, y2: .9, s: "#3a3936", sw: .07 }, { k: "l", x1: .84, y1: .1, x2: .84, y2: .9, s: "#3a3936", sw: .07 }] },
    deskW: { name: "Sheriff's Desk", solid: 1, parts: [{ k: "r", x: .12, y: .3, w: .76, h: .4, f: "#6a4d2c", s: "#33230f", sw: .05 }, { k: "c", x: .68, y: .44, r: .07, f: "#c8a24b", s: "#7a5f1f", sw: .025 }] },
    stall: { name: "Stall", solid: 1, parts: [{ k: "r", x: .04, y: .1, w: .92, h: .8, f: "#7d6c56", s: "#4a3f31", sw: .05 }, { k: "r", x: .12, y: .18, w: .76, h: .64, f: "#8d7a54" }, { k: "c", x: .5, y: .5, r: .1, f: "#a58f5c" }] },
    hay: { name: "Hay", solid: 0, parts: [{ k: "l", x1: .28, y1: .62, x2: .68, y2: .44, s: "#c9ac5e", sw: .08 }, { k: "l", x1: .3, y1: .48, x2: .7, y2: .6, s: "#d8bb6b", sw: .06 }] },
    trough: { name: "Water Trough", solid: 1, parts: [{ k: "r", x: .06, y: .34, w: .88, h: .34, f: "#6a5a3f", s: "#3a2f1e", sw: .05 }, { k: "r", x: .12, y: .4, w: .76, h: .22, f: "#4a6b6d" }] },
    pew: { name: "Pew", solid: 1, parts: [{ k: "r", x: .06, y: .38, w: .88, h: .26, f: "#7a613c", s: "#3a2b16", sw: .045 }, { k: "r", x: .06, y: .32, w: .88, h: .1, f: "#8d7247" }] },
    lectern: { name: "Lectern", solid: 1, parts: [{ k: "p", pts: [[.3, .68], [.7, .68], [.62, .34], [.38, .34]], f: "#6a4d2c", s: "#33230f", sw: .045 }, { k: "r", x: .38, y: .28, w: .24, h: .12, f: "#e3ddc9" }] },
    coffin: { name: "Coffin", solid: 1, parts: [{ k: "p", pts: [[.42, .12], [.58, .12], [.7, .38], [.62, .88], [.38, .88], [.3, .38]], f: "#4a3520", s: "#231708", sw: .045 }, { k: "l", x1: .5, y1: .3, x2: .5, y2: .46, s: "#c8a24b", sw: .04 }, { k: "l", x1: .42, y1: .38, x2: .58, y2: .38, s: "#c8a24b", sw: .04 }] },
    scaleW: { name: "Assay Balance", solid: 0, parts: [{ k: "l", x1: .5, y1: .7, x2: .5, y2: .34, s: "#8a7a52", sw: .05 }, { k: "l", x1: .26, y1: .36, x2: .74, y2: .36, s: "#8a7a52", sw: .04 }, { k: "c", x: .26, y: .44, r: .08, f: "#c8a24b" }, { k: "c", x: .74, y: .44, r: .08, f: "#c8a24b" }] },
    orecart: { name: "Ore Cart", solid: 1, parts: [{ k: "r", x: .14, y: .28, w: .72, h: .42, f: "#5a5148", s: "#2b251e", sw: .05 }, { k: "c", x: .3, y: .76, r: .1, f: "#3a342c" }, { k: "c", x: .7, y: .76, r: .1, f: "#3a342c" }, { k: "c", x: .5, y: .44, r: .1, f: "#8a7a52" }] },
    charred: { name: "Charred Timber", solid: 0, parts: [{ k: "l", x1: .2, y1: .7, x2: .78, y2: .34, s: "#231c14", sw: .1 }, { k: "l", x1: .3, y1: .32, x2: .58, y2: .74, s: "#332a1e", sw: .07 }] },
    grave: { name: "Grave Marker", solid: 0, parts: [{ k: "r", x: .42, y: .26, w: .1, h: .5, f: "#6d5f48" }, { k: "r", x: .28, y: .36, w: .38, h: .09, f: "#6d5f48" }, { k: "c", x: .5, y: .8, r: .16, f: "#7c7260" }] },
    tumbleweed: { name: "Tumbleweed", solid: 0, parts: [{ k: "c", x: .5, y: .5, r: .24, s: "#9a8a5c", sw: .035 }, { k: "l", x1: .3, y1: .38, x2: .7, y2: .64, s: "#9a8a5c", sw: .03 }, { k: "l", x1: .68, y1: .34, x2: .32, y2: .66, s: "#8d7d51", sw: .03 }] },
    sage: { name: "Sagebrush", solid: 0, parts: [{ k: "c", x: .42, y: .56, r: .13, f: "#6d7a55" }, { k: "c", x: .6, y: .5, r: .11, f: "#7c8a60" }, { k: "c", x: .52, y: .66, r: .09, f: "#5f6b48" }] },
    rut: { name: "Wagon Rut", solid: 0, parts: [{ k: "l", x1: 0, y1: .36, x2: 1, y2: .38, s: "#6d5f48", sw: .05 }, { k: "l", x1: 0, y1: .62, x2: 1, y2: .6, s: "#6d5f48", sw: .05 }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
