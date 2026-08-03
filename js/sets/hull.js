/* SANDTABLE :: js/sets/hull.js :: v1.3.1 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/hull.js"] = "1.3.1";
const { registerSet } = ST;

registerSet({
  id: "hull", name: "HULL", kicker: "Starship decks. Plating, bulkheads, pressure doors, hard vacuum outside.",
  layout: "spine", lp: { spineW: 3, bayMin: 3, doorChance: 0.95 }, deepVoid: true,
  floorPat: "plate", wallPat: "bulkhead", voidPat: "space",
  pal: {
    void: "#04060b", voidAlt: "#0a0f18", floor: "#2b3138", floorAlt: "#333b44", grout: "#191e24",
    wall: "#3c4550", wallFace: "#505c69", wallEdge: "#1f262e", door: "#25525c", doorAcc: "#7fe3f0",
    ink: "#0a0e12", accent: "#57c8dd", glow: "#7fe3f0"
  },
  atmo: { tint: "#04202a", a: 0.13, vig: 0.28 },
  halls: { name: "Main Corridor", scatter: [{ p: "conduit", c: 0.1 }, { p: "hatchPlate", c: 0.04 }] },
  rooms: [
    { id: "bridge", name: "Bridge", w: 2, props: [{ p: "console", n: [3, 5] }, { p: "chairS", n: [2, 3] }] },
    { id: "quarters", name: "Crew Quarters", w: 3, props: [{ p: "bunk", n: [2, 4] }, { p: "locker", n: [1, 3] }] },
    { id: "med", name: "Medical Bay", w: 2, props: [{ p: "medbed", n: [1, 3] }, { p: "console", n: [1, 2] }] },
    { id: "cargo", name: "Cargo Bay", w: 3, props: [{ p: "container", n: [3, 7] }, { p: "hatchPlate", n: [0, 2] }] },
    { id: "eng", name: "Engineering", w: 3, props: [{ p: "reactor", n: [1, 1] }, { p: "conduit", n: [3, 6] }, { p: "console", n: [1, 2] }] },
    { id: "cryo", name: "Cryogenic Bay", w: 2, props: [{ p: "cryopod", n: [3, 6] }] },
    { id: "hydro", name: "Hydroponics", w: 2, props: [{ p: "planterS", n: [4, 8] }] },
    { id: "airlock", name: "Airlock", w: 1, props: [{ p: "suitRack", n: [1, 2] }, { p: "hatchPlate", n: [1, 1] }] }
  ],
  props: {
    console: { name: "Console", solid: 1, parts: [{ k: "r", x: .14, y: .32, w: .72, h: .38, f: "#39424c", s: "@wallEdge", sw: .04 }, { k: "r", x: .2, y: .36, w: .6, h: .18, f: "#0d2a33" }, { k: "l", x1: .24, y1: .42, x2: .5, y2: .42, s: "@glow", sw: .05 }, { k: "l", x1: .24, y1: .48, x2: .64, y2: .48, s: "@accent", sw: .04 }] },
    chairS: { name: "Acceleration Chair", solid: 0, parts: [{ k: "r", x: .3, y: .3, w: .4, h: .4, f: "#414b55", s: "@wallEdge", sw: .04 }, { k: "r", x: .3, y: .24, w: .4, h: .14, f: "#4f5a66" }] },
    bunk: { name: "Bunk", solid: 1, parts: [{ k: "r", x: .1, y: .28, w: .8, h: .44, f: "#39424c", s: "@wallEdge", sw: .04 }, { k: "r", x: .14, y: .32, w: .28, h: .36, f: "#5c6874" }, { k: "r", x: .46, y: .32, w: .4, h: .36, f: "#2c343c" }] },
    locker: { name: "Locker", solid: 1, parts: [{ k: "r", x: .22, y: .18, w: .56, h: .64, f: "#454f5a", s: "@wallEdge", sw: .045 }, { k: "l", x1: .5, y1: .2, x2: .5, y2: .8, s: "@wallEdge", sw: .035 }, { k: "c", x: .56, y: .5, r: .04, f: "@accent" }] },
    medbed: { name: "Medical Bed", solid: 1, parts: [{ k: "r", x: .16, y: .26, w: .68, h: .48, f: "#d8e4e8", s: "#7d8c94", sw: .04 }, { k: "r", x: .2, y: .3, w: .18, h: .4, f: "#9fc6d0" }, { k: "c", x: .74, y: .36, r: .06, f: "@glow" }] },
    container: { name: "Cargo Container", solid: 1, parts: [{ k: "r", x: .1, y: .14, w: .8, h: .72, f: "#4a5560", s: "@wallEdge", sw: .05 }, { k: "l", x1: .3, y1: .14, x2: .3, y2: .86, s: "@wallEdge", sw: .03 }, { k: "l", x1: .5, y1: .14, x2: .5, y2: .86, s: "@wallEdge", sw: .03 }, { k: "l", x1: .7, y1: .14, x2: .7, y2: .86, s: "@wallEdge", sw: .03 }, { k: "r", x: .18, y: .2, w: .2, h: .08, f: "@accent" }] },
    reactor: { name: "Reactor Core", solid: 1, parts: [{ k: "g", x: .5, y: .5, r: .85, c: "@glow" }, { k: "c", x: .5, y: .5, r: .38, f: "#1a2630", s: "@wallEdge", sw: .06 }, { k: "c", x: .5, y: .5, r: .26, f: "#0f4c5c" }, { k: "c", x: .5, y: .5, r: .14, f: "#b6f4ff" }] },
    conduit: { name: "Conduit Run", solid: 0, parts: [{ k: "l", x1: 0, y1: .32, x2: 1, y2: .32, s: "#4d5964", sw: .1 }, { k: "l", x1: 0, y1: .46, x2: 1, y2: .46, s: "#3d4854", sw: .07 }, { k: "c", x: .5, y: .32, r: .06, f: "@accent" }] },
    hatchPlate: { name: "Deck Hatch", solid: 0, parts: [{ k: "c", x: .5, y: .5, r: .34, f: "#333b44", s: "@wallEdge", sw: .05 }, { k: "c", x: .5, y: .5, r: .2, f: "#3d4650" }, { k: "l", x1: .34, y1: .5, x2: .66, y2: .5, s: "@wallEdge", sw: .05 }] },
    cryopod: { name: "Cryogenic Pod", solid: 1, parts: [{ k: "g", x: .5, y: .5, r: .5, c: "#8fd8ff" }, { k: "r", x: .22, y: .16, w: .56, h: .68, f: "#2c3945", s: "@wallEdge", sw: .045 }, { k: "r", x: .3, y: .24, w: .4, h: .52, f: "#59b6cf" }, { k: "c", x: .5, y: .42, r: .1, f: "#cdf1ff" }] },
    planterS: { name: "Hydroponic Tray", solid: 0, parts: [{ k: "r", x: .12, y: .3, w: .76, h: .4, f: "#37424a", s: "@wallEdge", sw: .04 }, { k: "r", x: .16, y: .34, w: .68, h: .32, f: "#2e6b3f" }, { k: "c", x: .32, y: .5, r: .07, f: "#4f9b57" }, { k: "c", x: .58, y: .48, r: .08, f: "#5fb063" }] },
    suitRack: { name: "Suit Rack", solid: 1, parts: [{ k: "r", x: .2, y: .16, w: .6, h: .68, f: "#39424c", s: "@wallEdge", sw: .045 }, { k: "c", x: .5, y: .34, r: .12, f: "#c9d6dc" }, { k: "r", x: .36, y: .44, w: .28, h: .32, f: "#aab8c0" }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
