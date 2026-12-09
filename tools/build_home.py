#!/usr/bin/env python3
"""
Bouwt de homepage (index.html) uit tools/home/index.tpl.html.

  python3 tools/build_home.py

Vult de kaart van Nederland in (provincies, IJsselmeer en rivieren, vereenvoudigd uit
topografie/data/kaart-nederland.json) en het Apple-logo. Draai daarna tools/meta.py.
"""
import json, os, re
ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))

def ring(r, step):
    pts = r[::step] if len(r) > 12 * step else r
    out = []
    for x, y in pts:
        p = (round(x), round(y))
        if not out or p != out[-1]: out.append(p)
    return "M" + " ".join(f"{x},{y}" for x, y in out) + "Z" if len(out) >= 4 else ""

def vorm(v, step=2):
    if v and isinstance(v[0][0], (int, float)): return ring(v, step)
    return "".join(vorm(x, step) for x in v)

def lijn(o):
    if o and isinstance(o[0][0], (int, float)):
        q = [(round(x), round(y)) for x, y in o[::2]] + [(round(o[-1][0]), round(o[-1][1]))]
        return "M" + " ".join(f"{x},{y}" for x, y in q)
    return "".join(lijn(x) for x in o)

def main():
    k = json.load(open(os.path.join(ROOT, "topografie", "data", "kaart-nederland.json"), encoding="utf-8"))["lagen"]
    prov = [(p["naam"], vorm(p["vorm"])) for p in k["provincies"]]
    water = "".join(f'<path class="wt" d="{vorm(w["vorm"])}"/>' for w in k["water"])
    water += "".join(f'<path class="rv" d="{lijn(r["lijn"])}"/>' for r in k["rivieren"])
    apple = re.search(r"APPLE = '([^']*)'", open(os.path.join(ROOT, "tools", "build_topografie.py"), encoding="utf-8").read()).group(1)
    tpl = open(os.path.join(ROOT, "tools", "home", "index.tpl.html"), encoding="utf-8").read()
    out = (tpl.replace("{{PROV}}", "\n".join(f'<path class="pv" data-naam="{n}" d="{d}"/>' for n, d in prov))
              .replace("{{CLIP}}", "".join(f'<path d="{d}"/>' for _, d in prov))
              .replace("{{WATER}}", water).replace("{{APPLE}}", apple))
    open(os.path.join(ROOT, "index.html"), "w", encoding="utf-8").write(out)
    print("index.html:", len(out.encode()) // 1024, "kB")

if __name__ == "__main__":
    main()
