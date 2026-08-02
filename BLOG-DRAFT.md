# The Inch Is a Lie, and Other Things I Learned Building an Infinite Dungeon

**Status: draft**

There is a number buried in every browser on earth that everybody uses and almost nobody checks. It is 96, and it is the number of pixels in an inch.

It is not the number of pixels in an inch.

I ran into this the moment I decided the tiles in SANDTABLE had to be one inch square. Not "about an inch." Not "an inch on my machine." One inch, the way a caliper means it, because a top-down terrain map that you are going to stand miniatures on is a piece of measuring equipment whether it admits that or not. Set a 28 mm figure on a tile that is really seven eighths of an inch and the figure is wrong by an eighth of an inch on every single tile, cumulatively, all the way across the table.

So the first control I built was not the generator. It was a rule.

## The standard inch

At the bottom of the app there is a brass rule with graduations every eighth of an inch and a draggable handle. You hold a credit card against your screen, drag the handle until the brass bar matches the card, and let go. The app now knows what an inch is on your particular panel. If you would rather do it with arithmetic, you can type your screen diagonal and native resolution instead. A 27 inch 2560 by 1440 monitor lands at about 109 pixels per inch. The nominal 96 is out by twelve percent.

There is a lamp next to the map that reads TRUE INCH in green, and the moment you pick a zoom preset that takes the tile off one inch it goes amber and tells you what the tile actually measures. A tool that quietly lies about scale is worse than one that admits it, because the second kind you can work around.

That is about forty lines of code. The rest was harder.

## Infinity is cheap. Agreeing about infinity is expensive.

The easy part of an infinite procedural world is making it infinite. You hash the coordinates, you get a number, you build a room out of the number. Walk east forever and the rooms keep coming and nothing is ever stored.

The hard part is that chunk (3, 1) and chunk (4, 1) have to agree on where the door between them is, without talking to each other, because either one might be generated first, or alone, or never.

The trick, once you see it, is obvious and slightly delightful: **do not hash the chunk, hash the edge.** The doorway between two chunks is computed from the edge's own canonical coordinate, so both sides independently arrive at the same tile. Neither chunk knows the other exists.

That gets you seams. It does not get you a world you can walk across.

## Connectivity has to be proved, not hoped

If every edge is open or closed at random, sooner or later you generate a region that is completely walled off. Not often. Often enough.

The fix is a spanning tree over the entire infinite plane, defined locally. Every chunk computes one parent edge that steps it toward block 0,0, choosing the axis by hash where both coordinates are non-zero. That edge is always open. Because the path from any chunk to the origin strictly shortens at every step, the union of all those parent edges is a tree that touches every chunk in Z squared, and a tree is connected by definition. Every other edge then opens at random on top of it, which hides the skeleton completely.

No global algorithm. No stored state. Six lines per chunk.

I was quite pleased with myself. Then I ran the test.

## The furniture problem

The reachability test walks a five by five block region on foot, in every set, and checks every block was reached. Crypt failed in three blocks. Holloway failed in twenty-four out of twenty-five.

The spanning tree was fine. The gates were fine. A pillar had been placed in a one-tile corridor.

Furniture. The connectivity guarantee was airtight right up until the dressing pass dropped a sarcophagus in a doorway.

The fix is a nought-one breadth-first search: stepping onto a solid prop costs one, open floor costs nothing, and for every tile that cost anything the parent chain is walked back to clear exactly the props in the way. Nothing else is touched.

The lesson is one I keep relearning. I had proved the *layout* was connected. Nobody had proved the *room* was still connected after you put the sofa in it.

## What the pictures found that the tests could not

Every test passed. Then I rendered a plate of each set and looked at them.

The starship had compartments down one side of the corridor and solid nothing down the other. The mall was a slab of wall with a stripe through it. Same cause in both: band arithmetic on the far side of the spine overran the chunk boundary by one tile, so the whole side was silently rejected. Nothing asserted "the ship has cabins on both sides," because it would never have occurred to me to write that assertion. It occurred to me instantly on seeing the picture.

Then it happened a third time, and that one is the best story in the build.

## Breaking the single file on purpose

SANDTABLE started as one file, which is my usual rule for these things. Then I looked at the brief again. It says "modular so future sets can be added," and six theme sets were sitting inside one 163 kilobyte file, which is the exact opposite of what that sentence asks for. So I split it: fifteen files, one per set, one per concern.

The interesting part is not the tidiness. It is what the split *found*.

Concatenating files into one scope hides an enormous amount. When I wrapped each module so that nothing but a single shared namespace reaches global scope, three genuine defects fell out immediately:

**A circular dependency.** The set registry validated layout names against the world generator, and the world generator looked sets up in the registry. Each needed the other first. In one scope this was invisible.

**Seven real cycles between the render, sprite and UI modules.** Concatenation papered over all of them.

**Five variables that two different modules were both writing.** In one scope that works by accident. Across script boundaries a binding cannot be reassigned from another file, and in strict mode it throws.

There was also a scanner bug in my own splitting tool worth mentioning, because it is a shape I have been bitten by before. Given `let tool = "pen", ink = "#c9974b", drawing = false`, a naive top-level scan captures `tool` and silently drops the other three. They then become unresolvable and the module dies on load. A declaration is not one name.

And then the third picture-catches-it moment. With everything green, one module was still assigning a fresh object to the shared namespace instead of extending it, quietly discarding every module that had loaded before it. The test suite passed, both before and after, because the surface that module published happened to include everything the suite touched. What caught it was trying to render a plate and finding that the draw function had vanished.

So there is now an assertion that reads every `Object.assign` in every file and checks that every name it publishes is actually reachable at boot. That check exists because a picture told me to write it. Same as the ship with cabins on one side. Same as the ugly checkbox in PORTOLAN a while back.

## Not ES modules, and why

Multi-file plus my no-server rule forces classic script tags and one global namespace. Under `file://` the origin is null, so every `import` statement is a blocked cross-origin fetch, and so is any attempt to fetch a sibling file at runtime. This is the same corner FIRMAMENT is in.

It is worth being blunt about, because "just use modules" is what everyone says, and it produces a project that works on the developer's machine with a dev server running and nowhere else. My rule is that you double-click the file and it works, on a laptop with no network, off a thumb drive, in ten years. That rule costs me ES modules. I will pay it.

Load order is the dependency graph, and `index.html` is the manifest. There is a test that every script the markup asks for exists on disk, and another that every script on disk is asked for by the markup.

## Where it sits

SANDTABLE is FI-178: six sets, an infinite plane, a sprite bench, and a brass rule that knows what an inch is. It is deliberately the counterpart to PORTOLAN, whose README says it runs the referee's side of the table and never tries to be the surface the miniatures stand on. This is that surface. It generates and it shows. It does not decide what is in the room, it does not roll anything, and it does not know what a monster is.

Sixteen known limitations are in the README, including the honest one at the bottom: nobody has moved a token around on it at a table yet. One hundred and sixteen assertions and six rendered plates are not the same as an evening's play.

That is the next test, and it is the only one that counts.

Make. Hack. Learn. Share. Repeat.
