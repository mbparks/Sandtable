/* SANDTABLE :: js/sprite/library.js :: v1.3.2 */
(function (ST) {
"use strict";
ST.moduleVersions = ST.moduleVersions || {}; ST.moduleVersions["js/sprite/library.js"] = "1.3.2";
const { DEFAULT_PAL, S, pushUndo, slotChanged, toast } = ST;

/* ============================================================================
   THE SPRITE LIBRARY

   Twelve starting figures. They are here to be taken apart, not admired: load
   one into a slot and every pixel is yours, on the same grid and with the same
   tools as anything you draw from scratch. Nothing here is locked and nothing
   is referenced again once it is loaded, so a modified figure never fights the
   original.

   Each sprite is a character grid and a key. A dot is transparent and every
   other character is a palette entry. That format was chosen over packed pixel
   data for one reason: you can read a sprite in a diff and edit one in a text
   editor without running anything, which is the same argument that made the
   terrain sets data rather than code.

   Grid characters are case sensitive. A capital is a different character, not
   a variant of the lowercase one, because an alias is a way for a typo to draw
   the wrong colour and never report itself.

   The house convention, matching what the Stamp button draws, is a front
   facing figure standing on the bottom of the grid, roughly four pixels of
   head, with the feet on the last two rows. Keeping to it means a library
   figure and a stamped one look like they belong on the same table.

   All twelve are original work drawn for this project.
   ========================================================================== */

const SPRITES = [

  /* ------------------------------------------------------------- the party */
  {
    id: "adventurer", name: "Adventurer", group: "Party",
    note: "The default. Plain enough to become anything.",
    pal: { h: "#4a2f1a", s: "#d8b48c", c: "#7a4a2b", l: "#4f6f4a", b: "#33281c", g: "#c9974b" },
    rows: [
      "................",
      ".....hhhhhh.....",
      "....hhsssshh....",
      "....hssssssh....",
      ".....ssssss.....",
      "......ssss......",
      "...cccccccccc...",
      "...scccccccs..g.",
      "...scccccccs..g.",
      "...scccccccs..g.",
      "....cccccccc..g.",
      "....llllllll..g.",
      "....lll..lll..g.",
      "....lll..lll....",
      "....bbb..bbb....",
      "...bbbb..bbbb..."
    ]
  },
  {
    id: "knight", name: "Knight", group: "Party",
    note: "Helmed, shield on the left arm.",
    pal: { m: "#8d94a0", d: "#5b6270", s: "#d8b48c", c: "#4a5a7a", r: "#b03a3a", b: "#33281c" },
    rows: [
      "................",
      ".....mmmmmm.....",
      "....mmmmmmmm....",
      "....mdssssdm....",
      "....mmssssmm....",
      ".....mmmmmm.....",
      "...cccccccccc...",
      "..dmcccccccm....",
      "..drcccccccm....",
      "..drcccccccm....",
      "..dr.cccccc.....",
      "..dd.mmmmmm.....",
      "....mmm..mmm....",
      "....mmm..mmm....",
      "....bbb..bbb....",
      "...bbbb..bbbb..."
    ]
  },
  {
    id: "mage", name: "Mage", group: "Party",
    note: "Pointed hat, staff with a lit head.",
    pal: { p: "#4a3d7a", q: "#33285c", s: "#d8b48c", w: "#e3d6b8", g: "#d8c531", b: "#2a2a2a" },
    rows: [
      ".......pp.......",
      "......pppp......",
      ".....pppppp.....",
      "....pppppppp....",
      "....q.ssss.q....",
      "......ssss....g.",
      "......wwww...ggg",
      "...ppppppppp..g.",
      "..spppppppps..g.",
      "..spppppppps..g.",
      "...ppppppppp..g.",
      "...qqqqqqqqq..g.",
      "...qqqqqqqqq..g.",
      "....qqqqqqq.....",
      "....bbb..bbb....",
      "...bbbb..bbbb..."
    ]
  },
  {
    id: "ranger", name: "Ranger", group: "Party",
    note: "Hood and a drawn bow.",
    pal: { h: "#3f5a3a", g: "#2c3f2a", s: "#d8b48c", c: "#6b5334", w: "#a8875a", b: "#33281c" },
    rows: [
      "................",
      ".....hhhhhh.....",
      "....hhhhhhhh....",
      "....hhssssgh....",
      "....hhssssgh....",
      ".....hhhhhh...w.",
      "...gggggggg..w..",
      "...shhhhhhs..w..",
      "...shhhhhhs.w...",
      "...shhhhhhs.w...",
      "....hhhhhhh.w...",
      "....cccccccc.w..",
      "....ccc..ccc.w..",
      "....ccc..ccc..w.",
      "....bbb..bbb....",
      "...bbbb..bbbb..."
    ]
  },

  /* --------------------------------------------------- one for each set */
  {
    id: "skeleton", name: "Skeleton", group: "CRYPT",
    note: "Ribs and a hollow skull.",
    pal: { w: "#e3ddc9", d: "#8f8874", k: "#1c1712", r: "#6a6252" },
    rows: [
      "................",
      ".....wwwwww.....",
      "....wwwwwwww....",
      "....wkkwwkkw....",
      "....wwwwwwww....",
      ".....wkwkww.....",
      "......wwww......",
      "...ww.wwww.ww...",
      "...dw.wwww.wd...",
      "...dw.wwww.wd...",
      "...dw.wwww.wd...",
      "....d.wwww.d....",
      "....rrr..rrr....",
      "....www..www....",
      "....www..www....",
      "...wwww..wwww..."
    ]
  },
  {
    id: "crew", name: "Crew", group: "HULL",
    note: "Ship suit with a lit collar strip.",
    pal: { v: "#2f4a5c", t: "#57c8dd", s: "#c9a583", g: "#8d94a0", k: "#1a2028", o: "#e08a3a" },
    rows: [
      "................",
      ".....gggggg.....",
      "....gkkkkkkg....",
      "....gksssskg....",
      "....gkssssgg....",
      ".....gggggg.....",
      "...tttttttttt...",
      "...gvvvvvvvvg...",
      "...gvvoooovvg...",
      "...gvvvvvvvvg...",
      "....vvvvvvvv....",
      "....tttttttt....",
      "....vvv..vvv....",
      "....vvv..vvv....",
      "....kkk..kkk....",
      "...kkkk..kkkk..."
    ]
  },
  {
    id: "ghost", name: "Ghost", group: "HOLLOWAY",
    note: "No feet. Deliberately.",
    pal: { w: "#cfd6dd", p: "#9aa6b2", k: "#3a4550", f: "#7d8894" },
    rows: [
      "................",
      ".....wwwwww.....",
      "....wwwwwwww....",
      "....wwkwwkww....",
      "....wwwwwwww....",
      "...wwwwkkwwww...",
      "...wwwwwwwwww...",
      "..wwwwwwwwwwww..",
      "..wpwwwwwwwwpw..",
      "..wpwwwwwwwwpw..",
      "..wppwwwwwwppw..",
      "...ppwwwwwwpp...",
      "...pffwwwwffp...",
      "....ff.ff.ff....",
      ".....f..f..f....",
      "................"
    ]
  },
  {
    id: "gunslinger", name: "Gunslinger", group: "BONEYARD",
    note: "Wide brim, duster, one iron drawn.",
    pal: { h: "#6b5334", d: "#8a6f45", s: "#c9a06a", k: "#2a2118", g: "#8d94a0", r: "#a03a2a" },
    rows: [
      "................",
      "...hhhhhhhhhh...",
      "...hhhhhhhhhh...",
      "......hhhh......",
      "....kksssskk....",
      ".....ssssss.....",
      "......rrrr......",
      "...dddddddddd...",
      "..sddddddddds...",
      "..gddddddddds...",
      "..gg.dddddd.....",
      "..g..dddddd.....",
      "....ddd..ddd....",
      "....ddd..ddd....",
      "....kkk..kkk....",
      "...kkkk..kkkk..."
    ]
  },
  {
    id: "shopper", name: "Shopper", group: "GALLERIA",
    note: "Windbreaker, headphones, one bag.",
    pal: { j: "#e5487f", y: "#d8c531", s: "#d8b48c", h: "#2a2a2a", w: "#ffffff", t: "#57c8dd" },
    rows: [
      "................",
      ".....hhhhhh.....",
      "....hhhhhhhh....",
      "...thsssssht....",
      "...thssssssh....",
      "...tt.ssss..tt..",
      "...jjjjjjjjjj...",
      "...sjjjjjjjjs...",
      "...sjjwwwwjjs...",
      "...sjjjjjjjjs...",
      "....jjjjjjjj.yy.",
      "....tttttttt.yy.",
      "....ttt..ttt.yy.",
      "....ttt..ttt....",
      "....www..www....",
      "...wwww..wwww..."
    ]
  },
  {
    id: "hazmat", name: "Hazmat", group: "BLACKSITE",
    note: "Sealed suit, faceplate, air line.",
    pal: { y: "#c9b53a", g: "#8a7d28", v: "#57c8dd", k: "#2a2a2a", o: "#e08a3a", d: "#5b5a3a" },
    rows: [
      "................",
      ".....yyyyyy.....",
      "....yyyyyyyy....",
      "....yvvvvvvy....",
      "....yvvvvvvy....",
      "....yyyyyyyy....",
      "...oyyyyyyyyo...",
      "...yyyyyyyyyy...",
      "...yyggggggyy...",
      "...yyyyyyyyyy...",
      "....yyyyyyyy....",
      "....dddddddd....",
      "....yyy..yyy....",
      "....yyy..yyy....",
      "....kkk..kkk....",
      "...kkkk..kkkk..."
    ]
  },

  /* ------------------------------------------------- not people */
  {
    id: "hound", name: "Hound", group: "Other",
    note: "Four legged, seen from the side. Useful as anything on all fours.",
    pal: { f: "#6b5334", d: "#4a3a24", k: "#1c1712" },
    rows: [
      "................",
      "................",
      "................",
      "..dd............",
      ".dffd......dd...",
      ".dffdddddddffd..",
      ".dfkfffffffffd..",
      "..dffffffffffd..",
      "..dffffffffffd..",
      "...dffffffffd...",
      "...df.d..d.fd...",
      "...df.d..d.fd...",
      "...df.d..d.fd...",
      "...kk.k..k.kk...",
      "................",
      "................"
    ]
  },
  {
    id: "marker", name: "Blank marker", group: "Other",
    note: "A plain disc. The one to start from when a figure would say too much.",
    pal: { r: "#c9974b", f: "#e3d6b8" },
    rows: [
      "................",
      "................",
      ".....rrrrrr.....",
      "...rrffffffrr...",
      "..rffffffffffr..",
      "..rffffffffffr..",
      ".rffffffffffffr.",
      ".rffffffffffffr.",
      ".rffffffffffffr.",
      ".rffffffffffffr.",
      "..rffffffffffr..",
      "..rffffffffffr..",
      "...rrffffffrr...",
      ".....rrrrrr.....",
      "................",
      "................"
    ]
  }
];

/* --------------------------------------------------------------- decoding */

/* Returns { w, h, data, colours } or throws with the reason. The self test
   runs this over every sprite, so a typo in a grid is a failed assertion at
   boot rather than a hole in a figure somebody notices three sessions later. */
function decodeSprite(def) {
  const rows = def.rows;
  if (!Array.isArray(rows) || !rows.length) throw new Error(def.id + ": no rows");
  const w = rows[0].length, h = rows.length;
  if (w < 4 || w > 64) throw new Error(def.id + ": width " + w + " out of range");
  const data = new Array(w * h).fill(null);
  const colours = [];
  for (let y = 0; y < h; y++) {
    if (rows[y].length !== w) throw new Error(def.id + ": row " + y + " is " + rows[y].length + ", expected " + w);
    for (let x = 0; x < w; x++) {
      const ch = rows[y][x];
      if (ch === ".") continue;
      const c = def.pal[ch];
      if (!c) throw new Error(def.id + ": row " + y + " uses '" + ch + "', which is not in the key");
      if (!/^#[0-9a-f]{6}$/i.test(c)) throw new Error(def.id + ": '" + ch + "' is not a six digit hex colour");
      data[y * w + x] = c;
      if (colours.indexOf(c) < 0) colours.push(c);
    }
  }
  if (!colours.length) throw new Error(def.id + ": every pixel is transparent");
  return { w: w, h: h, data: data, colours: colours };
}

function spriteById(id) { return SPRITES.find(s => s.id === id) || null; }

/* Loading resizes the slot to the sprite's own grid and puts the sprite's own
   colours at the front of the palette, so the first thing you reach for is a
   colour already in the figure. Undo is pushed first: loading a sprite is an
   edit like any other and must be reversible. */
function loadSprite(id, slotIndex) {
  const def = spriteById(id);
  if (!def) { toast("No such sprite"); return false; }
  let img;
  try { img = decodeSprite(def); }
  catch (e) { toast("That sprite is malformed"); return false; }
  const i = slotIndex == null ? S.activeSlot : slotIndex;
  const sl = S.slots[i];
  if (!sl) return false;
  pushUndo(i);
  sl.w = img.w; sl.h = img.h;
  sl.data = img.data.slice();
  sl.name = def.name;
  const pal = img.colours.slice();
  for (const c of DEFAULT_PAL) if (pal.indexOf(c) < 0) pal.push(c);
  sl.pal = pal;
  slotChanged(i);
  return true;
}

Object.assign(ST, { SPRITES, decodeSprite, loadSprite, spriteById });
})(window.SANDTABLE = window.SANDTABLE || {});
