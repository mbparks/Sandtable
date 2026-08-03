/* SANDTABLE :: js/sets/galleria.js :: v1.3.2 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/galleria.js"] = "1.3.2";
const { registerSet } = ST;

registerSet({
  id: "galleria", name: "GALLERIA", kicker: "1990s shopping mall. Terrazzo, storefront grilles, a fountain, neon.",
  layout: "concourse", lp: { concourseW: 5, bayMin: 4, doorChance: 1 },
  floorPat: "terrazzo", wallPat: "partition", voidPat: "rock",
  pal: {
    void: "#111418", voidAlt: "#1a1f25", floor: "#cfc7bb", floorAlt: "#ded7cc", grout: "#a89f92",
    wall: "#b9b2a8", wallFace: "#cdc6bc", wallEdge: "#7f786e", door: "#7fb7c9", doorAcc: "#e5487f",
    ink: "#2a2b30", accent: "#e5487f", glow: "#38d0c8"
  },
  atmo: { tint: "#2ad0c8", a: 0.06, vig: 0.14 },
  halls: { name: "Concourse", scatter: [{ p: "planter", c: 0.03 }, { p: "bench", c: 0.02 }, { p: "trash", c: 0.02 }, { p: "memphis", c: 0.05 }] },
  rooms: [
    { id: "anchor", name: "Anchor Store", w: 2, floorPat: "carpet", props: [{ p: "rack", n: [5, 9] }, { p: "register", n: [1, 2] }, { p: "mannequin", n: [1, 3] }] },
    { id: "apparel", name: "Apparel", w: 3, floorPat: "carpet", props: [{ p: "rack", n: [3, 6] }, { p: "mannequin", n: [1, 3] }, { p: "register", n: [1, 1] }] },
    { id: "record", name: "Record Store", w: 2, floorPat: "carpet", props: [{ p: "bin", n: [3, 6] }, { p: "poster", n: [1, 3] }, { p: "register", n: [1, 1] }] },
    { id: "food", name: "Food Court Unit", w: 3, props: [{ p: "counterM", n: [1, 2] }, { p: "tableM", n: [2, 5] }, { p: "menuboard", n: [1, 1] }] },
    { id: "arcade", name: "Arcade", w: 2, floorPat: "carpet", props: [{ p: "cabinet", n: [4, 8] }, { p: "changer", n: [1, 1] }] },
    { id: "salon", name: "Salon", w: 1, props: [{ p: "salonchair", n: [2, 4] }, { p: "mirrorM", n: [2, 3] }] },
    { id: "vacant", name: "Vacant Unit", w: 2, props: [{ p: "papered", n: [1, 2] }, { p: "trash", n: [1, 3] }] },
    { id: "elec", name: "Electronics", w: 2, props: [{ p: "tvwall", n: [2, 4] }, { p: "bin", n: [2, 4] }, { p: "register", n: [1, 1] }] },
    { id: "atrium", name: "Atrium", w: 1, props: [{ p: "fountain", n: [1, 1] }, { p: "planter", n: [3, 6] }, { p: "bench", n: [2, 4] }] }
  ],
  props: {
    rack: { name: "Clothing Rack", solid: 1, parts: [{ k: "r", x: .08, y: .4, w: .84, h: .2, f: "#8f8a84" }, { k: "r", x: .1, y: .3, w: .16, h: .4, f: "#e5487f" }, { k: "r", x: .3, y: .3, w: .16, h: .4, f: "#38c6c0" }, { k: "r", x: .5, y: .3, w: .16, h: .4, f: "#f2b04a" }, { k: "r", x: .7, y: .3, w: .16, h: .4, f: "#7f6bd6" }] },
    register: { name: "Register", solid: 1, parts: [{ k: "r", x: .18, y: .3, w: .64, h: .4, f: "#5d6b73", s: "#2e373d", sw: .045 }, { k: "r", x: .26, y: .36, w: .3, h: .18, f: "#1e3a3a" }, { k: "c", x: .68, y: .5, r: .07, f: "@accent" }] },
    mannequin: { name: "Mannequin", solid: 1, parts: [{ k: "c", x: .5, y: .3, r: .1, f: "#dfd6c8" }, { k: "p", pts: [[.38, .44], [.62, .44], [.68, .78], [.32, .78]], f: "#e5487f" }, { k: "c", x: .5, y: .84, r: .1, f: "#8f8a84" }] },
    bin: { name: "Browsing Bin", solid: 1, parts: [{ k: "r", x: .1, y: .24, w: .8, h: .52, f: "#6b5f52", s: "#33291e", sw: .045 }, { k: "l", x1: .2, y1: .3, x2: .2, y2: .7, s: "#c9c2b6", sw: .05 }, { k: "l", x1: .34, y1: .3, x2: .34, y2: .7, s: "#e5487f", sw: .05 }, { k: "l", x1: .48, y1: .3, x2: .48, y2: .7, s: "#38c6c0", sw: .05 }, { k: "l", x1: .62, y1: .3, x2: .62, y2: .7, s: "#f2b04a", sw: .05 }] },
    poster: { name: "Poster", solid: 0, parts: [{ k: "r", x: .22, y: .16, w: .56, h: .68, f: "#1e2430", s: "#0e1219", sw: .035 }, { k: "c", x: .5, y: .42, r: .16, f: "@accent" }, { k: "r", x: .3, y: .66, w: .4, h: .06, f: "#38c6c0" }] },
    counterM: { name: "Service Counter", solid: 1, parts: [{ k: "r", x: .02, y: .3, w: .96, h: .4, f: "#d9d2c6", s: "#8b8478", sw: .05 }, { k: "r", x: .02, y: .3, w: .96, h: .1, f: "#e5487f" }, { k: "c", x: .74, y: .54, r: .06, f: "#5d6b73" }] },
    tableM: { name: "Food Court Table", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .26, f: "#e8e2d4", s: "#9c9488", sw: .045 }, { k: "c", x: .18, y: .5, r: .1, f: "#38c6c0" }, { k: "c", x: .82, y: .5, r: .1, f: "#f2846b" }] },
    menuboard: { name: "Menu Board", solid: 1, parts: [{ k: "r", x: .06, y: .18, w: .88, h: .46, f: "#22292f", s: "#0e1216", sw: .04 }, { k: "r", x: .12, y: .26, w: .3, h: .06, f: "#f2b04a" }, { k: "r", x: .12, y: .38, w: .5, h: .05, f: "#e8e2d4" }, { k: "r", x: .12, y: .48, w: .42, h: .05, f: "#e8e2d4" }] },
    cabinet: { name: "Arcade Cabinet", solid: 1, parts: [{ k: "g", x: .5, y: .4, r: .4, c: "@glow" }, { k: "r", x: .2, y: .12, w: .6, h: .76, f: "#2b2f3a", s: "#12151c", sw: .05 }, { k: "r", x: .27, y: .2, w: .46, h: .3, f: "#0d1f2a" }, { k: "r", x: .3, y: .24, w: .4, h: .22, f: "#1b4a5c" }, { k: "c", x: .38, y: .64, r: .06, f: "@accent" }, { k: "c", x: .56, y: .64, r: .05, f: "#f2b04a" }] },
    changer: { name: "Token Changer", solid: 1, parts: [{ k: "r", x: .26, y: .14, w: .48, h: .72, f: "#8a6a2c", s: "#3e2f11", sw: .05 }, { k: "r", x: .34, y: .3, w: .32, h: .12, f: "#2b2f3a" }, { k: "c", x: .5, y: .62, r: .08, f: "#e8dcb0" }] },
    salonchair: { name: "Salon Chair", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .26, f: "#3b4148", s: "#1b1f24", sw: .045 }, { k: "c", x: .5, y: .5, r: .16, f: "#7f6bd6" }] },
    mirrorM: { name: "Mirror", solid: 1, parts: [{ k: "r", x: .2, y: .14, w: .6, h: .72, f: "#c9c2b6", s: "#8b8478", sw: .04 }, { k: "r", x: .26, y: .2, w: .48, h: .6, f: "#9fb4bb" }] },
    papered: { name: "Papered Over Window", solid: 1, parts: [{ k: "r", x: .04, y: .2, w: .92, h: .6, f: "#b8ae9c", s: "#7f786e", sw: .04 }, { k: "l", x1: .1, y1: .32, x2: .9, y2: .3, s: "#cfc7b6", sw: .05 }, { k: "l", x1: .1, y1: .58, x2: .9, y2: .62, s: "#cfc7b6", sw: .05 }] },
    tvwall: { name: "Television Wall", solid: 1, parts: [{ k: "r", x: .06, y: .18, w: .88, h: .64, f: "#22262c", s: "#0f1216", sw: .04 }, { k: "r", x: .12, y: .24, w: .34, h: .24, f: "#2f6f7a" }, { k: "r", x: .54, y: .24, w: .34, h: .24, f: "#7f6bd6" }, { k: "r", x: .12, y: .54, w: .34, h: .24, f: "#e5487f" }, { k: "r", x: .54, y: .54, w: .34, h: .24, f: "#f2b04a" }] },
    fountain: { name: "Fountain", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .44, f: "#b9b2a8", s: "#7f786e", sw: .05 }, { k: "c", x: .5, y: .5, r: .34, f: "#3f8fa0" }, { k: "c", x: .5, y: .5, r: .12, f: "#bfe6ec" }, { k: "g", x: .5, y: .5, r: .5, c: "@glow" }] },
    planter: { name: "Planter", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .3, f: "#a6653c", s: "#5c3720", sw: .045 }, { k: "c", x: .44, y: .46, r: .13, f: "#3f7a44" }, { k: "c", x: .6, y: .54, r: .12, f: "#4f8f4f" }, { k: "c", x: .52, y: .6, r: .1, f: "#356339" }] },
    bench: { name: "Bench", solid: 1, parts: [{ k: "r", x: .06, y: .38, w: .88, h: .24, f: "#8a6a44", s: "#4a3722", sw: .04 }, { k: "l", x1: .06, y1: .46, x2: .94, y2: .46, s: "#4a3722", sw: .03 }] },
    trash: { name: "Waste Bin", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .2, f: "#5d6b73", s: "#2e373d", sw: .04 }, { k: "c", x: .5, y: .5, r: .12, f: "#22292f" }] },
    memphis: { name: "Terrazzo Inlay", solid: 0, parts: [{ k: "c", x: .34, y: .38, r: .09, f: "#e5487f" }, { k: "r", x: .52, y: .5, w: .2, h: .07, f: "#38c6c0", rot: .5 }, { k: "l", x1: .24, y1: .7, x2: .6, y2: .66, s: "#f2b04a", sw: .04 }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
