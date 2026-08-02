# Changelog

All notable changes to SANDTABLE. Versions are the ones stamped in every file's
`SANDTABLE :: path :: vX.Y.Z` marker and shown in the About panel.

---

## 1.1.1

Name and number confirmed: **SANDTABLE, FI-178**.

### Fixed

- The version in the rail was typed into the markup by hand and had drifted a
  minor release behind the file it sat in. It is now written from the `VERSION`
  constant at boot, and the harness asserts that what is on screen matches what
  is in the code. Same for the banner comment in `js/core/ns.js`, which had the
  old number in it.

**117 assertions, zero failures.**

---

## 1.1.0

The single-file rule was lifted for this project. The no-server rule was not.

### Changed

- **Split into 15 files**, one per set and one per concern. `index.html` is the
  manifest and load order is the dependency graph. Each module is an IIFE that
  destructures what it needs off the shared `ST` namespace and publishes what it
  owns back onto it, so nothing but `ST` reaches global scope.
- **Classic `<script src>` tags, not ES modules.** Under `file://` the origin is
  null, so every `import` is a blocked cross-origin fetch, and so is any attempt
  to fetch a sibling file at runtime. Same constraint FIRMAMENT is under.
- Adding a set is now a new file in `js/sets/` plus one line in the manifest.
  That was always the intent of the brief and the single file was working
  against it.
- Room labels are skipped when they do not fit the room they name, and the
  label plate is lighter.

### Fixed

Four defects that one shared scope had been hiding, and which only became
visible once the modules were separated:

- **A circular dependency.** The set registry validated layout names against the
  world generator, and the world generator looked sets up in the registry.
  `LAYOUTS` is now declared in core so the registry can validate a layout name
  without depending on the module that implements it.
- **Seven forward references** across the render, sprite and UI modules. These
  are genuine cycles. They now resolve through the namespace at use time rather
  than at load time, which costs one property read and is honest about the
  cycle. Straightening the boundary is a real refactor and is not done.
- **Five bindings that two modules were both writing** (`DEBUG`, `tool`, `ink`,
  `ruleDragging`, `needsDraw`). A binding cannot be reassigned across a script
  boundary and strict mode throws on the attempt. They now live in objects.
- **The boot module replaced the namespace instead of extending it**, silently
  discarding every module that had loaded before it. This is the important one:
  115 assertions passed both before and after the bug, because the object it
  assigned happened to contain everything the suite touched. It was found by
  trying to render a review plate and discovering the draw function had
  vanished.

### Added

Six harness checks that exist only because this is now a multi-file project:

- no script threw while loading
- every script is wrapped so nothing but `ST` reaches global scope
- no ES module syntax
- every script the markup asks for exists on disk, and every script on disk is
  asked for by the markup
- nothing a module publishes is missing from the namespace at boot
- every file carries its own version marker

The harness now loads `index.html` from a real `file://` URL with jsdom's
resource loader rather than reading a concatenated blob.

**116 assertions, zero failures.**

---

## 1.0.0

First build. Single file, review stop.

### Added

- **Infinite deterministic world.** Every chunk is a pure function of seed, set
  and chunk coordinate. Nothing is stored and nothing drifts.
- **Agreement at the seams.** The doorway between two chunks is hashed from the
  edge's own canonical coordinate rather than from either chunk, so both sides
  independently land on the same tile without consulting each other.
- **Guaranteed connectivity.** Every chunk computes one parent edge stepping it
  toward block 0,0, always open. The union of those edges is a spanning tree of
  the entire infinite plane. Other edges open at random on top of it.
- **Six sets over four layout families.** CRYPT, HULL, HOLLOWAY, BONEYARD,
  GALLERIA, BLACKSITE.
- **The standard inch.** A brass calibration rule with three paths: drag against
  a real object, type the pixels per inch, or compute from screen diagonal and
  native resolution. A TRUE INCH lamp goes amber the moment a scale preset takes
  the tile off one inch.
- **Sprite bench.** Four slots, pixel editor with pen, eraser, fill, line,
  rectangle, mirror, undo and redo, per-slot palettes, grids from 12 to 48
  pixels square, and a procedural figure stamp.
- **Four tokens**, draggable, keyboard-driven, wall-stopped, camera-followed.
  The fifth placement is refused with a message rather than silently ignored.
- Save and open as schema-validated JSON, PNG export, three themes, in-app self
  test, About panel, debug toggle.

### Fixed during the build

- **Furniture could take connectivity away.** A solid prop dropped in a one-tile
  passage seals a whole block off the world. Reachability failed in 24 of 25
  blocks in HOLLOWAY. Every chunk now runs a nought-one breadth first search
  after dressing, where stepping onto a solid prop costs one and open floor
  costs nothing, and the parent chain is walked back from every tile that cost
  anything to clear exactly the props that were in the way.
- **HULL and GALLERIA had compartments on only one side of their spine.** Band
  arithmetic on the far side overran the chunk boundary by one tile, so the
  whole side was silently rejected. No assertion caught it, because "rooms
  exist" and "everything connects" were both true. A rendered plate caught it in
  a second. A walkable-fraction coverage check was added afterward.
- **Weight zero was treated as weight one** in the weighted picker.
- **The flood fill guard was too tight** for a stack that pushes duplicates.
- **The contrast check could not parse three-digit hex**, which is why the High
  Contrast theme appeared to be white on white. Two muted ink tokens were also
  genuinely below 4.5:1 and were darkened.
