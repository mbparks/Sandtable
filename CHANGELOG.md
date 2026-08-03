# Changelog

All notable changes to SANDTABLE. Versions are the ones stamped in every file's
`SANDTABLE :: path :: vX.Y.Z` marker and shown in the About panel.

---

## 1.4.0

### Added

- **Monsters and traps, hidden until noticed.** A new **Encounters** panel
  places eight monsters and six traps in advance. Nothing appears on the surface
  until a token comes within the notice radius set for it.
- **Referee view: show what the players cannot.** Reveals everything, drawing
  the not-yet-noticed ones dimmed and ringed with a dashed box so a glance
  separates what is still secret from what is out. A badge sits across the top
  the whole time it is on, because leaving it on while the players are looking
  gives away the floor. It is not saved into a table file: a file is the thing
  you hand to somebody and must not open with every secret on display.
- Every entry declares which sets it suits. Ones that fit the current set come
  first in the picker and the rest stay available, since a mannequin in the
  crypt is a judgement for the referee.
- `tools/render-bestiary.js` draws a contact sheet of all fourteen.

### Design notes worth keeping

- **An encounter never affects collision.** A hidden monster that blocked
  movement would announce itself the moment a token failed to walk through its
  tile, and the footing outline added in 1.3.0 would draw a bright box around
  the secret. There is an assertion comparing the entire walkable map of a
  region with and without something hidden in it.
- **Noticing is permanent**, because a monster that blinks as a token steps back
  and forth is a bug wearing a feature's clothes. Forgetting is a button.
- **The sweep runs in the renderer**, not in each thing that can move a token.
  There are five of those already and a sixth will be added one day by somebody
  who does not know they had to call it. A frame is drawn after every one.
- **Nothing new was drawn.** A monster is a character grid like a sprite and a
  trap is a vector part list like a prop, so both went through decoders that
  already existed. A third format would be a third thing to get wrong.

### Changed

- **Table files are schema 3**, carrying encounters. Schemas 1 and 2 still load.

### Added, testing

Sixteen new assertions, including that a hidden encounter changes nothing a
player can see, that nothing is noticed from outside its radius and everything
inside it is, that noticing survives walking away, that encounters belong to
their set, that every set has at least one monster and one trap suited to it,
that a crafted encounter file cannot name a monster nobody wrote or set a radius
of 9999, and that a frame notices what a token walked into even when the token
was moved by writing state directly.

**170 assertions, zero failures.**

### Caught by the check added in 1.3.1

The two new files were written at 1.4.0 while the rest of the tree was still at
1.3.2, and the version agreement assertion failed on exactly those two by name
before anything else ran. That is the check doing its job on its author.

---

## 1.3.2

The stale file check from 1.3.1 raised a false alarm on a hosted copy, naming a
Cloudflare analytics beacon as a stale SANDTABLE module. That cost somebody a
cache clear on both the browser and the CDN, for nothing.

### Fixed

- **The check now only inspects scripts the project put in the markup.** They
  carry a `data-fi` attribute and nothing else is looked at. A page can acquire
  script tags without being asked: a host can inject a beacon at the edge, an
  extension can inject one in the browser, a bookmarklet can inject one on
  purpose. None of those is a SANDTABLE module and none of them may raise the
  banner.
- Anything else on the page is now reported to the debug log and nowhere else,
  so the information is still available without being an alarm.

### Added, testing

- A script the project did not put there is not mistaken for a stale module:
  the harness injects a foreign script tag and checks the banner stays down and
  the beacon shows up under `foreign` instead.

**154 assertions, zero failures.**

The 1.3.1 note about a detector that never fires being indistinguishable from no
detector has a matching half, learned here: a detector that fires on things it
does not understand is worse than no detector, because it sends people to fix
something that was never broken.

---

## 1.3.1

Reported: the Objects panel was empty in the browser. It was not empty in the
harness, and it is not empty on a clean load. Both of those turned out to be
true at the same time, and the gap between them is the whole entry.

### Added

- **Every module now stamps its own version as it loads**, and boot reads the
  script manifest out of the markup, confirms each one registered, and confirms
  they all agree. A disagreement puts a red banner across the top naming the
  files, rather than leaving somebody staring at a panel that looks like a
  feature nobody finished.

  This is a multi-file problem that a single file could not have. A single file
  cannot be half stale. Fifteen files can: a browser opening them from disk
  caches each separately, so an old copy of one module alongside fresh copies of
  the rest is an ordinary thing to end up with, and the app does not crash when
  it happens. It runs the old code, quietly missing whatever the new code added.

### Fixed

- **The version registry collided with an exported name.** The first draft
  called it `ST.mod`. Core publishes a modulo helper called `mod`, so core
  stamped itself into the registry and then its own export list overwrote the
  registry with the function a few lines later. Every later module hung its
  stamp on the function, because a function is an object, so fourteen of fifteen
  modules registered fine and only core went missing. One shared namespace is
  the price of running from `file://`, and this is what that price looks like.
- **The boot module was re-exporting thirty names other modules already owned.**
  Harmless in itself, since the values were identical, but it meant a real
  collision between two modules would have been buried in twenty-nine innocent
  ones. The documented public API is now a checked list of names that publishes
  nothing, and there is an assertion that no two modules publish the same name.

### Added, testing

- No two modules publish the same name onto the namespace.
- No module stamps its version onto a name the namespace already exports.
- Every name in the documented public API is actually present.
- Every script in the manifest registered itself, and reports the same version.
- **The stale banner fires when a module disagrees, and names it.** A detector
  that never fires is indistinguishable from no detector, so the harness fakes
  a stale module and checks the banner comes up with the file named in it.

**153 assertions, zero failures.**

---

## 1.3.0

### Added

- **An object library per set.** A new **Objects** panel places any of the
  set's own props onto any tile by hand. The art already existed, 104 pieces
  across the six sets, so the library is themed per set with nothing new drawn
  and a seventh set gets one the moment its props are written.
  - Objects are keyed by **set**, so a crypt sarcophagus does not turn up in
    the mall at the same coordinate.
  - Objects live **outside the chunk**, because a chunk is thrown away and
    regenerated freely and anything the cache can lose is the wrong home for
    something a person put there on purpose.
  - A solid placed object blocks movement exactly as a generated one does.
  - A drag still pans while the tool is armed, so a smear across the map does
    not scatter furniture behind it.
- **A footing outline.** One bright line along every boundary between a tile
  you can stand on and one you cannot, on by default, in the View panel. It
  reads the collision check rather than the tile kind, so solid furniture in a
  doorway shows up as the wall it functionally is.
- **Full screen with no menus**, on the **F** key or a button in View. The rail
  and the calibration strip both go. **F** or **Escape** brings them back and a
  corner Exit control means the mode is never a trap. Real full screen is
  requested too but allowed to fail, since some browsers refuse it from
  `file://`, and the mode has to work when it does.
- Eight self test assertions over placed objects and eleven harness assertions
  driving the new controls, including that footing has a boundary to draw in
  every set and that placed objects survive a chunk cache flush.

### Changed

- **Table files are schema 2**, carrying `objects` and the footing setting.
  Schema 1 still loads: an older file simply has no objects, which is what it
  meant.

### Fixed

- **A prototype hole in object import.** The check for "does this set contain
  this prop" was a truthiness test, and `__proto__`, `constructor` and
  `toString` are all truthy on any plain object, so a crafted file could name a
  prop nobody wrote. Lookups now use `hasOwnProperty`, and the self test feeds
  exactly that string through the importer.

**145 assertions, zero failures.**

### The measurement behind the footing outline

Floor against wall, every set, before any of this was built:

| Set | floor vs wall | floor vs wall face |
|---|---|---|
| BONEYARD | 1.21:1 | 1.09:1 |
| GALLERIA | 1.25:1 | 1.01:1 |
| HOLLOWAY | 1.30:1 | 1.72:1 |
| BLACKSITE | 1.22:1 | 1.70:1 |
| HULL | 1.35:1 | 1.92:1 |
| CRYPT | 1.46:1 | 2.02:1 |

HOLLOWAY was the one reported, and it is not the worst number. It is the worst
*experience*, because BONEYARD and GALLERIA carry geometric cues (buildings on
open ground, storefronts on a bright concourse) and HOLLOWAY is rooms and
corridors in uniform brown. Repainting one set would have answered the report
and left the other five flat.

---

## 1.2.0

### Added

- **Twelve default sprites** in `js/sprite/library.js`, with a **Start from a
  figure** picker in the sprite bench. Four for a party, one for the mood of
  each set, and two that are not people. Loading one resizes the slot to the
  sprite's grid, puts the sprite's own colours at the front of the palette, and
  is a normal undo step, so it can be taken back like any other edit.
- Sprites are character grids with a colour key rather than packed pixel data,
  so one is readable in a diff and editable in a text editor with nothing
  running. Adding a thirteenth is one object; the picker builds itself from the
  data.
- Eight self test assertions over the library: every sprite decodes, ids are
  unique, every grid is rectangular and square and on an offered grid size,
  every key is actually used, no figure fills both its top and bottom rows, a
  load is undoable, the sprite's colours reach the front of the palette, and an
  unknown id is refused rather than clearing the slot.
- `tools/render-sprites.js` draws a contact sheet of all twelve into
  `docs/plates/sprites.png`.
- **The in-page self test now returns its failing lines**, not just counts, so
  the harness can name what broke instead of reporting "1 failed of 59" and
  sending you back into the app to find out which one.

### Changed

- **Sprite grid characters are case sensitive.** The first draft fell back to
  the lowercase key when a character was not found, which meant a stray capital
  silently drew a colour nobody chose. Two sprites had exactly that. An alias is
  a way for a typo to never report itself.
- Two unused palette keys were removed after the "every key is actually used"
  assertion caught them. They were leftovers from an edit, and the honest fix
  was to delete them rather than invent pixels to justify them.

**126 assertions, zero failures.**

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
