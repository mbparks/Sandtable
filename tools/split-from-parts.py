#!/usr/bin/env python3
"""Split the concatenated SANDTABLE parts into a namespaced multi-file project.

Every module becomes an IIFE that pulls what it needs off the shared ST
namespace and publishes what it owns back onto it. Nothing leaks to the global
scope except ST itself, which is what makes a duplicate name across two files a
loud error instead of a silent last-one-wins.
"""
import os, re, json, shutil

SRC = "/home/claude/st"
OUT = "/home/claude/sandtable"
VER = "1.1.0"

# module id -> (source part, output path)
PLAN = [
    ("core",     "p3.js", "js/core/ns.js"),
    ("world",    "p5.js", "js/world/generate.js"),
    ("sets",     "p4.js", None),                      # split six ways below
    ("render",   "p6.js", "js/render/surface.js"),
    ("sprite",   "p7.js", "js/sprite/bench.js"),
    ("ui",       "p8.js", "js/ui/wire.js"),
    ("selftest", "p9.js", "js/test/selftest.js"),
]

DECL_FN = re.compile(r'^function\s+([A-Za-z_$][\w$]*)', re.M)
DECL_VAR = re.compile(r'^(?:const|let|var)\s+(.*?)(?=\n(?:function |const |let |var |/\*|\S)|\Z)', re.M | re.S)
DECLARATOR = re.compile(r'(?:^|,)\s*([A-Za-z_$][\w$]*)\s*(?==|,|;|$)', re.M)
IDENT = re.compile(r'(?<![\w$.])([A-Za-z_$][\w$]*)(?![\w$])')

def strip_strings(s):
    """Crude but adequate: blank out string and template literals and comments so
    identifier scanning does not pick words out of prose."""
    s = re.sub(r'/\*.*?\*/', ' ', s, flags=re.S)
    s = re.sub(r'^\s*//.*$', ' ', s, flags=re.M)
    s = re.sub(r'"(?:[^"\\\n]|\\.)*"', '""', s)
    s = re.sub(r"'(?:[^'\\\n]|\\.)*'", "''", s)
    s = re.sub(r'`(?:[^`\\]|\\.)*`', '``', s, flags=re.S)
    return s

def decls(src):
    """Every name a top level statement introduces, including the second and
    later declarators of `let a = 1, b = 2`, which is exactly the class of name
    that a naive scanner drops on the floor and a wrapped module then cannot
    resolve."""
    out = list(DECL_FN.findall(src))
    for m in DECL_VAR.finditer(src):
        stmt = strip_strings(m.group(1))
        depth = 0
        buf = []
        for ch in stmt:
            if ch in "([{":
                depth += 1
            elif ch in ")]}":
                depth -= 1
            buf.append(ch if depth == 0 else " ")
        out += [n for n in DECLARATOR.findall("".join(buf)) if n]
    return out

# ---------------------------------------------------------------- read parts
parts = {}
for _mid, part, _p in PLAN:
    src = open(os.path.join(SRC, part)).read()
    src = re.sub(r'\s*</script>\s*</body>\s*</html>\s*$', '\n', src)
    src = re.sub(r'^\s*<script>\s*\n', '', src)
    parts[part] = src

# p4 exports SETS/registerSet/setById from its head; the six registerSet calls move out
p4 = parts["p4.js"]
head_end = p4.index("\nregisterSet({")
p4_head = p4[:head_end]
p4_body = p4[head_end:]
blocks = re.split(r'\n(?=registerSet\(\{)', p4_body)
blocks = [b for b in blocks if b.strip().startswith("registerSet(")]
set_ids = [re.search(r'id:\s*"([a-z]+)"', b).group(1) for b in blocks]
assert len(blocks) == 6, len(blocks)

# ownership map: identifier -> module id
owner, exports = {}, {}
def own(mid, src):
    names = [n for n in decls(src) if n]
    exports[mid] = names
    for n in names:
        if n in owner:
            raise SystemExit("duplicate top level name %r in %s and %s" % (n, owner[n], mid))
        owner[n] = mid

own("core", parts["p3.js"])
own("world", parts["p5.js"])
own("registry", p4_head)
own("render", parts["p6.js"])
own("sprite", parts["p7.js"])
own("ui", parts["p8.js"])
own("selftest", parts["p9.js"])

ORDER = ["core", "registry", "world", "render", "sprite", "ui", "selftest"]

def imports_for(mid, src):
    body = strip_strings(src)
    mine = set(exports[mid])
    used = set(IDENT.findall(body))
    early, late = [], []
    for n in sorted(used):
        if n not in owner or n in mine:
            continue
        (late if ORDER.index(owner[n]) > ORDER.index(mid) else early).append(n)
    for n in early:
        if re.search(r'(?<![\w$.])' + re.escape(n) + r'\s*(?:=(?!=)|\+\+|--)', body):
            raise SystemExit("%s assigns to %s, which %s owns. Shared mutable state has to live in an object, not a binding." % (mid, n, owner[n]))
    return early, late

def module(mid, path, src, extra_exports=None, publish=True):
    imp, late = imports_for(mid, src)
    for n in late:
        # A local of the same name shadows the global, so there is nothing to bind.
        if re.search(r'(?:const|let|var)\s+(?:[\w$]+\s*,\s*)*' + re.escape(n) + r'\b', src) or \
           re.search(r'(?<![\w$.])' + re.escape(n) + r'\s*=(?!=)', src):
            continue
        # A genuine forward reference. Resolve it through the namespace at use
        # time rather than at load time, so a real cycle costs one property read
        # instead of an undefined.
        pat = re.compile(r'(?<![\w$.])' + re.escape(n) + r'(?![\w$])')
        src, k = pat.subn("ST." + n, src)
        print("  late bind: %-28s %-20s %d site%s" % (path, "ST." + n, k, "" if k == 1 else "s"))
    ex = sorted(set(exports.get(mid, [])) | set(extra_exports or []))
    head = "/* SANDTABLE :: %s :: v%s */\n(function (ST) {\n\"use strict\";\n" % (path, VER)
    if imp:
        head += "const { " + ", ".join(imp) + " } = ST;\n"
    tail = "\n"
    if publish and ex:
        tail += "Object.assign(ST, { " + ", ".join(ex) + " });\n"
    tail += "})(window.SANDTABLE = window.SANDTABLE || {});\n"
    return head + "\n" + src.strip() + "\n" + tail

# ---------------------------------------------------------------- write tree
if os.path.isdir(OUT):
    shutil.rmtree(OUT)
for d in ["js/core", "js/world", "js/sets", "js/render", "js/sprite", "js/ui", "js/test", "css"]:
    os.makedirs(os.path.join(OUT, d))

files = []
def emit(path, text):
    open(os.path.join(OUT, path), "w").write(text)
    files.append(path)

emit("js/core/ns.js", module("core", "js/core/ns.js", parts["p3.js"]))
emit("js/sets/registry.js", module("registry", "js/sets/registry.js", p4_head))

emit("js/world/generate.js", module("world", "js/world/generate.js", parts["p5.js"]))

# each set is its own file, which is the whole point of going multi-file
set_imports = "const { registerSet } = ST;\n"
for sid, blk in zip(set_ids, blocks):
    p = "js/sets/%s.js" % sid
    body = re.sub(r'\n/\* -+ \d+\. [A-Z]+ \*/\s*$', '', blk.strip())
    emit(p, "/* SANDTABLE :: %s :: v%s */\n(function (ST) {\n\"use strict\";\n%s\n%s\n})(window.SANDTABLE = window.SANDTABLE || {});\n"
         % (p, VER, set_imports, body.strip()))

emit("js/render/surface.js", module("render", "js/render/surface.js", parts["p6.js"]))
emit("js/sprite/bench.js", module("sprite", "js/sprite/bench.js", parts["p7.js"]))
emit("js/ui/wire.js", module("ui", "js/ui/wire.js", parts["p8.js"]))
emit("js/test/selftest.js", module("selftest", "js/test/selftest.js", parts["p9.js"]))

print(json.dumps({"files": files, "sets": set_ids,
                  "exports": {k: len(v) for k, v in exports.items()}}, indent=1))


# ---------------------------------------------------------------- shell
p1 = open(os.path.join(SRC, "p1.html")).read()
p2 = open(os.path.join(SRC, "p2.html")).read()
m = re.search(r"<style>(.*?)</style>", p1, re.S)
emit("css/sandtable.css", "/* SANDTABLE :: css/sandtable.css :: v%s */\n\n" % VER + m.group(1).strip() + "\n")
head = p1[:m.start()] + '<link rel="stylesheet" href="css/sandtable.css">\n' + p1[m.end():]
head = head.replace("<!-- SANDTABLE :: sandtable.html :: v1.0.0 -->", "<!-- SANDTABLE :: index.html :: v%s -->" % VER)
head = re.sub(r"\n<script>\s*$", "\n", head)
SCRIPTS = ["js/core/ns.js", "js/sets/registry.js", "js/world/generate.js"] + \
          ["js/sets/%s.js" % s for s in set_ids] + \
          ["js/render/surface.js", "js/sprite/bench.js", "js/ui/wire.js", "js/test/selftest.js"]
tags = ("\n<!-- Classic scripts in dependency order, deliberately NOT ES modules:\n"
        "     under file:// the origin is null and every import is a blocked\n"
        "     cross origin fetch. Load order IS the dependency graph. -->\n"
        + "\n".join('<script src="%s"></script>' % s for s in SCRIPTS) + "\n")
emit("index.html", head.rstrip() + "\n" + p2.rstrip() + "\n" + tags + "</body>\n</html>\n")
print("wrote %d files" % len(files))
