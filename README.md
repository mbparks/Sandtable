# SANDTABLE

**Field Instrument FI-178**
Version 1.1.1

An infinitely procedural top-down terrain surface with swappable theme sets, true one-inch tiles, and a four-slot sprite bench.

PORTOLAN (FI-167) runs the referee's side of the table, and its README says outright that it never tries to be the surface the miniatures stand on. SANDTABLE is that surface.

---

## Running it

Clone or download, then open `index.html`. That is the whole procedure.

No libraries, no build step, no server, no network calls, no embedded binary assets. It runs from `file://` and keeps running with the network cable pulled.

**This one is deliberately multi-file**, a departure from the usual single-file Field Instrument convention and for the same reason FIRMAMENT (FI-088) is: the modularity is the point of the tool, and hiding it inside one file was working against the brief.

---

## Layout

```
index.html                 markup and the script manifest
css/sandtable.css          themes, tokens, drawn controls
js/core/ns.js              constants, hashing, RNG, shared state, guarded storage
js/sets/registry.js        registerSet, the set list, lookup
js/world/generate.js       layout families, chunks, gates, connectivity, repair
js/sets/crypt.js           dungeon
js/sets/hull.js            starship
js/sets/holloway.js        Victorian haunted mansion
js/sets/boneyard.js        old west ghost town
js/sets/galleria.js        1990s mall
js/sets/blacksite.js       post-apocalyptic military science laboratory
js/render/surface.js       patterns, props, tokens, atmosphere, the brass rule
js/sprite/bench.js         slots, pixel editor, figure stamps, placement
js/ui/wire.js              controls, pointer and keyboard input, files, export
js/test/selftest.js        the in-page suite, the About panel, boot
tools/harness.js           headless suite (jsdom), not shipped to the browser
tools/render-plates.js     node-canvas review renderer, writes docs/plates/
tools/split-from-parts.py  the generator that produced this tree, kept for record
docs/plates/               one rendered plate per set, reviewed by eye
.github/workflows/         CI: the harness plus three runs-from-disk greps
wrangler.toml              Cloudflare Pages, repo root is the asset directory
```

Nothing in `tools/`, `docs/` or `.github/` is needed to run the app.

### Why classic scripts and not ES modules

Multi-file plus the no-server rule forces `<script src>` tags and one global namespace, exactly as it does in FIRMAMENT. Under `file://` the origin is null, so every `import` is a blocked cross-origin fetch, and so is any `fetch()` of a sibling file. There is no runtime config load and no HTML partials. All external data arrives through the file picker.

Each module is an IIFE that destructures what it needs off the shared `ST` namespace and publishes what it owns back onto it. Nothing but `ST` reaches global scope. **Load order is the dependency graph**, and `index.html` is the manifest.

Where two modules genuinely need each other, the later name is resolved through the namespace at use time rather than at load time. There are seven of these and they are all listed by the generator when it runs.

If SANDTABLE is ever served rather than opened, ES modules become a change to the manifest and nothing else. Until then they are not an option, and pretending otherwise produces a project that works on the developer's machine and nowhere else.

---

## What it does

- **An infinite world.** Walk in any direction forever. Nothing is stored and nothing drifts, because every chunk is a pure function of seed, set, and chunk coordinate. Walk a mile east and come back and the same rooms are in the same places. Two people on the same seed are standing in the same world.
- **Six sets, one engine.** Each in its own file.
- **True one-inch tiles.** Calibrated against a real object, not assumed.
- **A sprite bench.** Four slots, a pixel editor with pen, eraser, fill, line, rectangle, mirror, undo and redo, per-slot palettes, and grids from 12 to 48 pixels square.
- **Four tokens on the table.** Drag them, drive the lead one with the keyboard, let the camera follow it, let walls stop it.

---

## The standard inch

A browser pixel is not an inch. The 96 CSS pixel inch is a convention from the 1990s, and on a 27 inch 1440p panel a nominal inch is about 12 percent short.

The brass rule under the surface is the calibration. Three ways to set it:

1. **Against an object.** Pick a credit card, a dollar bill or a ruler from the list, hold it against the rule, and drag until they agree.
2. **From the panel.** Type the screen diagonal and the native resolution and press Compute. A 27 inch 2560 by 1440 panel works out at about 109 physical pixels per inch.
3. **By hand.** Type the number, or arrow the rule left and right with the keyboard.

The TRUE INCH lamp goes amber the moment a scale preset takes the tile off one inch, and the readout says what the tile actually measures. A battlemap that quietly lies about scale is worse than one that admits it.

---

## How the world holds together

Four properties, each one enforced rather than hoped for.

**Determinism.** `hash32(seed, x, y, salt)` is a pure function, so any tile in the infinite plane regenerates identically without ever visiting its neighbours. The chunk cache is a speed optimisation and nothing else.

**Agreement at the seams.** Two chunks have to arrive at the same doorway in the same tile without consulting each other. They do it by hashing the *edge* rather than either chunk, so both sides land on the same answer.

**Connectivity.** Each chunk has one deterministic parent edge stepping it toward block 0,0, and that edge is always open. The union of those parent edges is a spanning tree of the entire infinite plane, so no region can be walled off. Every other edge is opened at random on top of the tree.

**Furniture cannot take connectivity away.** A solid prop dropped in a one-tile passage can seal a whole block off the world. After dressing, every chunk goes through a nought-one breadth first search where stepping onto a solid prop costs one and open floor costs nothing, and the parent chain is walked back from every tile that cost anything, clearing exactly the props that were in the way and nothing else.

---

## Adding a set

Write `js/sets/yourset.js` and add one line to the manifest in `index.html`. That is the whole procedure, and it is the reason this project is not a single file.

```js
/* SANDTABLE :: js/sets/boneyard.js :: v1.1.0 */
(function (ST) {
"use strict";
const { registerSet } = ST;

registerSet({
  id: "boneyard", name: "BONEYARD", kicker: "Old west ghost town.",
  layout: "blocks", lp: { minB: 4, maxB: 8, laneW: 3 },
  floorPat: "dirt", wallPat: "clapboard", voidPat: "scrub",
  pal: { void: "#6f6552", floor: "#8a7a5f", wall: "#7d6c56", accent: "#b4552e", /* 13 keys */ },
  atmo: { tint: "#c9a45a", a: 0.12, vig: 0.2 },
  halls: { name: "Main Street", scatter: [{ p: "tumbleweed", c: 0.03 }] },
  rooms: [ { id: "saloon", name: "Saloon", w: 3, floorPat: "plank",
             props: [{ p: "bar", n: [1, 1] }, { p: "roundtable", n: [2, 4] }] } ],
  props: { bar: { name: "Bar", solid: 1, parts: [
    { k: "r", x: .02, y: .3, w: .96, h: .4, f: "#6a4d2c", s: "#33230f", sw: .05 },
    { k: "c", x: .3, y: .56, r: .05, f: "#c8b47a" } ] } }
});

})(window.SANDTABLE = window.SANDTABLE || {});
```

Nine floor and wall patterns and four layout families are already in the renderer. Props are short vector part lists in tile units, six primitives (`r` rectangle, `c` circle, `l` line, `p` polygon, `a` arc, `g` radial glow), and a colour may be a hex string or a palette key written `@accent`. A seventh set needs no new drawing code, and the self test will check its palette keys, its prop references, its part primitives and its colour references the moment it is registered.

The **Sets on file** panel lists what is installed, with layout, room count and prop count.

---

## Layout families

| Family | Used by | Shape |
|---|---|---|
| `rooms` | CRYPT, HOLLOWAY, BLACKSITE | Binary space partition, one room per leaf, corridors chaining them, doors where a corridor crosses a room boundary |
| `spine` | HULL | One axial corridor with compartments hung off both sides behind a wall course, each with a pressure door |
| `concourse` | GALLERIA | A wide open axis with storefront units on both sides, opening through a threshold rather than a door |
| `blocks` | BONEYARD | Open ground with a street cross, buildings placed in the quadrants, each with a door facing the nearest lane |

---

## Keyboard

| Key | Does |
|---|---|
| `W` `A` `S` `D` or arrows | Move the lead token |
| Shift with a move | Five tiles at once |
| Alt with a move | Pan the camera instead of moving |
| Tab | Hand the lead to the next token |
| Mouse wheel | Step through the scale presets |
| Arrows on the brass rule | Nudge the calibration |

Drag a token to reposition it. Drag anywhere else to pan.

---

## The table file

Save and open write plain JSON with a declared schema. Import is validated field by field: an unknown set falls back, a colour that is not a colour is dropped to null, a token list longer than four is trimmed, a scale outside the allowed band is clamped, and nothing from a file is ever put into the DOM as markup. There is no `eval`, no `innerHTML`, no `fetch`, and no `XMLHttpRequest` anywhere in the tree.

Calibration, seed, set and theme are also mirrored into `localStorage` as a convenience. Every call is guarded, so the app runs identically where storage is refused.

---

## Verification

Press **Self test** in the Table panel: 50 assertions run in the page against the live app, covering hashing, the random number generator, every set definition, chunk determinism across all six sets, gate agreement from both sides, the spanning tree property, on-foot reachability of every block in a five by five region in every set, the furniture repair pass, movement, the sprite tools, calibration arithmetic, file round trip, hostile import, and colour contrast in all three themes.

`cd tools && npm install && npm test` adds 67 more. It loads `index.html` from a real `file://` URL with jsdom's resource loader, the way a browser does, and drives the actual controls: every set card, every toggle, the seed field, the calibration calculator, the scale select, all four slot buttons, stamp, clear, undo, redo, resize, rename, the palette, placement, lift, keyboard movement, collision, and a save and reload round trip.

Six of its checks exist only because this is a multi-file project:

- no script threw while loading
- every script is wrapped so nothing but ST reaches global scope
- no ES module syntax, which `file://` refuses to load
- every script the markup asks for exists on disk, and every script on disk is asked for by the markup
- nothing a module publishes is missing from the namespace at boot
- every file carries its own version marker

**117 assertions, zero failures at v1.1.1.**

Worst contrast pair across all three themes and all four surface tokens is 4.53:1 against a 4.5:1 floor.

---

## Known limitations

1. **No line of sight and no fog of war.** This is a visualization surface, so the whole floor is drawn. Torchlight is an atmosphere tint, not an occlusion model.
2. **No stairs and no levels.** One infinite plane per seed.
3. **Tokens snap to whole tiles.** No half-tile placement, no diagonal facing, no per-token rotation.
4. **Sprites are single frame.** No animation, no directional sprite sets.
5. **Nothing is populated.** The generator furnishes rooms; it does not place treasure, monsters or encounters. That is deliberately PORTOLAN's job.
6. **No printing path.** PNG export of the current view is the only way off the screen. A tiled 1:1 PDF in the TEMPLET and GRATICULE shape is the obvious next thing and is not built.
7. **Room names repeat.** They come from the set's own weighted table and are not unique across the plane.
8. **The four token limit is hard.** It is in the brief, so it is in the code, and the fifth placement is refused with a message rather than silently ignored.
9. **The chunk is 16 tiles square and not configurable.**
10. **The spanning tree is rooted at block 0,0.** At very large coordinates the tree edges bias faintly toward the origin. Invisible at play scale, but it is there.
11. **The sprite bench has no import.** No path from an existing PNG into a slot.
12. **Atmosphere uses the `overlay` composite mode**, fine everywhere current but the first thing to check if a set looks washed out in an older browser.
13. **No PWA layer yet.** It would be additive and hosted-only, and it is not built.
14. **The seven cross-module cycles are real cycles.** Late binding resolves them but does not remove them. Straightening the render, sprite and UI boundary is the obvious refactor and is not done.
15. **`tools-split.py` is a one-way generator, not a build step.** It produced this tree from the earlier concatenated parts. The tree is now the source of truth and the script is kept for the record.
16. **Not reviewed by a human yet.** Everything above was found by test suites and by rendering plates. That is not the same as somebody moving a token around a table.

---

## Repository

`github.com/mbparks/sandtable`

## Licence

GPL-3.0

## Credits

All artwork, palettes, patterns and set definitions are original work. No vendored libraries. No embedded binary assets: every mark on the surface is drawn at runtime from the vector part lists in the set definitions, so the asset budget for the shipped tree is zero bytes.
