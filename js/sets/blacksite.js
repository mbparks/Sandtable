/* SANDTABLE :: js/sets/blacksite.js :: v1.3.2 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sets/blacksite.js"] = "1.3.2";
const { registerSet } = ST;

registerSet({
  id: "blacksite", name: "BLACKSITE", kicker: "Post apocalyptic military science laboratory. Hazard stripes, breached containment.",
  layout: "rooms", lp: { minLeaf: 6, roomPad: 1, corridorW: 2, doorChance: 0.85 },
  floorPat: "epoxy", wallPat: "concrete", voidPat: "rock",
  pal: {
    void: "#06080a", voidAlt: "#0e1214", floor: "#3c4a44", floorAlt: "#45544d", grout: "#26302b",
    wall: "#4b5652", wallFace: "#5f6c66", wallEdge: "#222a27", door: "#2c3a3f", doorAcc: "#d8c531",
    ink: "#0b0f0e", accent: "#d8c531", glow: "#d64a3a"
  },
  atmo: { tint: "#0f2a1e", a: 0.15, vig: 0.36 },
  halls: { name: "Service Corridor", scatter: [{ p: "hazardStripe", c: 0.08 }, { p: "debris", c: 0.06 }, { p: "vine", c: 0.05 }] },
  rooms: [
    { id: "contain", name: "Containment Cell", w: 3, props: [{ p: "cellglass", n: [1, 3] }, { p: "monitor", n: [1, 2] }, { p: "hazardStripe", n: [2, 4] }] },
    { id: "lab", name: "Wet Laboratory", w: 3, props: [{ p: "benchL", n: [2, 4] }, { p: "centrifuge", n: [1, 2] }, { p: "spill", n: [1, 3] }] },
    { id: "server", name: "Server Room", w: 2, props: [{ p: "rackS", n: [4, 8] }, { p: "monitor", n: [1, 1] }] },
    { id: "armory", name: "Armory", w: 2, props: [{ p: "gunrack", n: [2, 4] }, { p: "crateB", n: [2, 5] }] },
    { id: "decon", name: "Decontamination", w: 2, props: [{ p: "showerD", n: [2, 4] }, { p: "hazardStripe", n: [3, 6] }] },
    { id: "morgue", name: "Specimen Morgue", w: 2, props: [{ p: "drawerM", n: [3, 6] }, { p: "benchL", n: [1, 1] }] },
    { id: "generator", name: "Generator Hall", w: 2, props: [{ p: "genset", n: [1, 2] }, { p: "conduitB", n: [3, 6] }] },
    { id: "breach", name: "Breach Zone", w: 3, props: [{ p: "debris", n: [5, 10] }, { p: "vine", n: [3, 7] }, { p: "spill", n: [1, 3] }] },
    { id: "control", name: "Control Room", w: 2, props: [{ p: "monitor", n: [3, 5] }, { p: "benchL", n: [1, 2] }] }
  ],
  props: {
    cellglass: { name: "Containment Glass", solid: 1, parts: [{ k: "r", x: .06, y: .16, w: .88, h: .68, f: "#2c4a4a", s: "@wallEdge", sw: .05 }, { k: "r", x: .12, y: .22, w: .76, h: .56, f: "#4e8f8a" }, { k: "l", x1: .2, y1: .28, x2: .76, y2: .72, s: "#bfe6e0", sw: .035 }, { k: "l", x1: .5, y1: .16, x2: .5, y2: .84, s: "#1c2c2c", sw: .04 }] },
    monitor: { name: "Monitor Station", solid: 1, parts: [{ k: "r", x: .12, y: .28, w: .76, h: .42, f: "#2b3336", s: "@wallEdge", sw: .045 }, { k: "r", x: .18, y: .33, w: .34, h: .22, f: "#0c2a22" }, { k: "l", x1: .22, y1: .4, x2: .46, y2: .4, s: "#4fd6a0", sw: .04 }, { k: "c", x: .74, y: .48, r: .06, f: "@accent" }] },
    benchL: { name: "Laboratory Bench", solid: 1, parts: [{ k: "r", x: .02, y: .3, w: .96, h: .4, f: "#8d9a96", s: "#3d4643", sw: .05 }, { k: "r", x: .08, y: .36, w: .18, h: .1, f: "#4e8f8a" }, { k: "c", x: .46, y: .48, r: .07, f: "#c8e6df" }, { k: "c", x: .68, y: .44, r: .05, f: "#a8d94f" }] },
    centrifuge: { name: "Centrifuge", solid: 1, parts: [{ k: "c", x: .5, y: .5, r: .28, f: "#c6cfcb", s: "#4a534f", sw: .05 }, { k: "c", x: .5, y: .5, r: .16, f: "#2c3a3f" }, { k: "c", x: .5, y: .38, r: .05, f: "@glow" }] },
    rackS: { name: "Server Rack", solid: 1, parts: [{ k: "r", x: .16, y: .1, w: .68, h: .8, f: "#22282a", s: "#0d1112", sw: .05 }, { k: "r", x: .22, y: .18, w: .56, h: .07, f: "#394346" }, { k: "r", x: .22, y: .3, w: .56, h: .07, f: "#394346" }, { k: "r", x: .22, y: .42, w: .56, h: .07, f: "#394346" }, { k: "c", x: .72, y: .21, r: .026, f: "#4fd6a0" }, { k: "c", x: .72, y: .33, r: .026, f: "@glow" }] },
    gunrack: { name: "Weapon Rack", solid: 1, parts: [{ k: "r", x: .06, y: .22, w: .88, h: .56, f: "#3b4340", s: "#1a201e", sw: .045 }, { k: "l", x1: .2, y1: .28, x2: .2, y2: .72, s: "#8d9a96", sw: .05 }, { k: "l", x1: .4, y1: .28, x2: .4, y2: .72, s: "#8d9a96", sw: .05 }, { k: "l", x1: .6, y1: .28, x2: .6, y2: .72, s: "#8d9a96", sw: .05 }] },
    crateB: { name: "Ammunition Crate", solid: 1, parts: [{ k: "r", x: .14, y: .24, w: .72, h: .52, f: "#4c5a3e", s: "#232b1c", sw: .05 }, { k: "r", x: .2, y: .42, w: .3, h: .07, f: "@accent" }, { k: "l", x1: .14, y1: .36, x2: .86, y2: .36, s: "#333e28", sw: .035 }] },
    showerD: { name: "Decontamination Shower", solid: 0, parts: [{ k: "c", x: .5, y: .5, r: .3, s: "#7fa8b0", sw: .04 }, { k: "c", x: .5, y: .5, r: .16, s: "#a8ccd2", sw: .035 }, { k: "c", x: .5, y: .5, r: .06, f: "#8d9a96" }] },
    drawerM: { name: "Specimen Drawer", solid: 1, parts: [{ k: "r", x: .08, y: .18, w: .84, h: .64, f: "#8d9a96", s: "#3d4643", sw: .045 }, { k: "l", x1: .08, y1: .4, x2: .92, y2: .4, s: "#3d4643", sw: .035 }, { k: "l", x1: .08, y1: .62, x2: .92, y2: .62, s: "#3d4643", sw: .035 }, { k: "c", x: .5, y: .29, r: .04, f: "#2c3a3f" }, { k: "c", x: .5, y: .51, r: .04, f: "#2c3a3f" }] },
    genset: { name: "Generator", solid: 1, parts: [{ k: "r", x: .06, y: .2, w: .88, h: .6, f: "#4c5a3e", s: "#1e261a", sw: .05 }, { k: "c", x: .32, y: .5, r: .14, f: "#2b3326" }, { k: "c", x: .32, y: .5, r: .07, f: "#6a7a58" }, { k: "r", x: .56, y: .3, w: .3, h: .4, f: "#3a4530" }, { k: "c", x: .71, y: .5, r: .06, f: "@glow" }] },
    conduitB: { name: "Cable Tray", solid: 0, parts: [{ k: "l", x1: 0, y1: .3, x2: 1, y2: .3, s: "#48524e", sw: .09 }, { k: "l", x1: 0, y1: .3, x2: 1, y2: .3, s: "@accent", sw: .02 }, { k: "l", x1: 0, y1: .5, x2: 1, y2: .5, s: "#3c4441", sw: .06 }] },
    hazardStripe: { name: "Hazard Marking", solid: 0, parts: [{ k: "r", x: 0, y: .34, w: 1, h: .3, f: "#2b3330" }, { k: "l", x1: .05, y1: .66, x2: .3, y2: .32, s: "@accent", sw: .09 }, { k: "l", x1: .35, y1: .66, x2: .6, y2: .32, s: "@accent", sw: .09 }, { k: "l", x1: .65, y1: .66, x2: .9, y2: .32, s: "@accent", sw: .09 }] },
    spill: { name: "Reagent Spill", solid: 0, parts: [{ k: "p", pts: [[.22, .54], [.36, .36], [.64, .34], [.8, .52], [.62, .72], [.34, .7]], f: "#5b8f3a" }, { k: "p", pts: [[.36, .52], [.5, .44], [.6, .54], [.46, .6]], f: "#8ec24f" }, { k: "g", x: .5, y: .52, r: .4, c: "#8ec24f" }] },
    debris: { name: "Structural Debris", solid: 0, parts: [{ k: "p", pts: [[.24, .68], [.36, .38], [.56, .46], [.5, .72]], f: "@wall" }, { k: "l", x1: .3, y1: .3, x2: .78, y2: .6, s: "#7a8480", sw: .05 }, { k: "c", x: .68, y: .7, r: .06, f: "@wallEdge" }] },
    vine: { name: "Intrusive Growth", solid: 0, parts: [{ k: "l", x1: .1, y1: .1, x2: .5, y2: .5, s: "#4b7a3c", sw: .05 }, { k: "l", x1: .5, y1: .5, x2: .9, y2: .72, s: "#3f6b34", sw: .045 }, { k: "c", x: .38, y: .4, r: .07, f: "#5f9a48" }, { k: "c", x: .66, y: .6, r: .06, f: "#527f3d" }, { k: "c", x: .84, y: .74, r: .05, f: "#6aa851" }] }
  }
});
})(window.SANDTABLE = window.SANDTABLE || {});
