#!/usr/bin/env python3
"""
Topografie op artgames.nl: dezelfde kaarten, plaatsen en etappes als de app ArtGames Topografie.

  python3 tools/build_topografie.py [pad naar de app-map]     # standaard ~/ArtGamesTopografie

Leest App/Resources/*.json uit de app en schrijft:
  topografie/data/kaart-<naam>.json   de kaarten (nederland, caribisch, europa, wereld, vs)
  topografie/data/<groep>.json        plaatsen en etappes per groep
  topografie/<pagina>/index.html      een speelpagina per groep (de spellen zelf staan in assets/topo.js)
Draai daarna tools/meta.py en tools/sitemap.py.
"""
import json, os, sys, html

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
APPDIR = sys.argv[1] if len(sys.argv) > 1 else os.path.expanduser("~/ArtGamesTopografie")
RES = os.path.join(APPDIR, "App", "Resources")
OUT = os.path.join(ROOT, "topografie")
V = "10"

# groep-id in de app → (map op de site, titel, niveaus op de homepage, korte uitleg)
GROEPEN = {
    "groep34": ("groep3-4", "Groep 3–4", ["groep3", "groep4"], "Kaartlezen: Nederland en de buren, links en rechts, de windroos en kaarttekens."),
    "groep5": ("groep5", "Groep 5", ["groep5"], "De provincies en hun hoofdsteden, de grote rivieren en de Waddeneilanden."),
    "groep6": ("groep6", "Groep 6", ["groep6"], "Steden, gebieden en wateren van Nederland, en Caribisch Nederland."),
    "groep7": ("groep7", "Groep 7", ["groep7"], "Europa: landen, hoofdsteden, zeeën, rivieren en bergen."),
    "groep8": ("groep8", "Groep 8", ["groep8"], "De wereld: werelddelen, oceanen, de evenaar, landen en steden."),
    "bonus": ("alle-landen", "Bonus", ["groep8", "brugklas"], "Alle landen van de wereld met hun hoofdstad, per werelddeel."),
    "vlaggen": ("vlaggen", "Vlaggen", ["groep7", "groep8", "brugklas"], "Alle 197 vlaggen van de wereld: leer ze herkennen en plak ze op de kaart."),
    "vs": ("amerika", "Amerika", ["groep8", "brugklas"], "De 50 staten van de Verenigde Staten en hun hoofdsteden, van New England tot Alaska en Hawaii."),
}

def e(s): return html.escape(str(s), quote=True)

def r1(x):
    """Coördinaten op één decimaal (scheelt veel bytes)."""
    if isinstance(x, float): return round(x, 1)
    if isinstance(x, list): return [r1(v) for v in x]
    if isinstance(x, dict): return {k: r1(v) for k, v in x.items()}
    return x

def schrijf(pad, data):
    os.makedirs(os.path.dirname(pad), exist_ok=True)
    with open(pad, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    return os.path.getsize(pad) // 1024

APPLE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.37 12.6c-.02-2.2 1.8-3.26 1.88-3.31-1.03-1.5-2.62-1.7-3.18-1.73-1.35-.14-2.64.8-3.32.8-.69 0-1.74-.78-2.86-.76-1.47.02-2.83.86-3.59 2.17-1.53 2.66-.39 6.6 1.1 8.75.73 1.05 1.6 2.24 2.73 2.2 1.1-.05 1.51-.71 2.84-.71 1.32 0 1.7.71 2.86.69 1.18-.02 1.93-1.07 2.65-2.13.84-1.22 1.18-2.4 1.2-2.46-.03-.01-2.3-.88-2.31-3.51zM14.2 6.13c.6-.73 1.01-1.75.9-2.76-.87.04-1.92.58-2.54 1.3-.56.64-1.05 1.67-.92 2.66.97.08 1.96-.49 2.56-1.2z"/></svg>'

def pagina(gid, map_, naam, titel, uitleg, n_plaatsen, n_etappes):
    kop = f"Topografie {naam.lower() if naam.startswith('Groep') else naam}"
    if gid == "bonus": kop = "Alle landen van de wereld"
    if gid == "vlaggen": kop = "Vlaggen van de wereld"
    if gid == "vs": kop = "De staten van Amerika"
    beschrijving = f"Gratis topografie oefenen voor {naam.lower() if naam.startswith('Groep') else 'iedereen'}: {uitleg} Op een kaart die vanzelf kleur krijgt, zonder account."
    return f"""<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="apple-itunes-app" content="app-id=6843003888">
<title>{e(kop)}: topo oefenen op de kaart | ArtGames</title>
<meta name="description" content="{e(beschrijving)}">
<link rel="canonical" href="https://artgames.nl/topografie/{map_}/">
<link rel="icon" href="/topografie/img/icon.png">
<link rel="stylesheet" href="/assets/site.css?v=3">
<link rel="stylesheet" href="/assets/topo.css?v={V}">
</head>
<body>
<div class="top topo-top">
  <nav class="nav on-brand"><div class="wrap">
    <a class="logo" href="/"><img src="/app/img/icon.png" alt="">ArtGames</a>
    <div class="nav-links"><a class="pill" href="/topografie/">📱 De app</a></div>
  </div></nav>
  <header class="wrap kop">
    <div class="crumbs"><a href="/">ArtGames</a> › <a href="/topografie/">Topografie</a></div>
    <h1>{e(kop)}</h1>
    <p class="lead">{e(uitleg)}</p>
    <ul class="feiten"><li>{n_plaatsen} plaatsen</li><li>{n_etappes} etappes</li><li>Gratis</li></ul>
  </header>
</div>
<main class="wrap topo-main" id="topo" data-groep="{gid}" data-titel="{e(kop)}">
  <noscript><p class="topo-laden">Zet JavaScript aan om de kaart te zien.</p></noscript>
  <p class="topo-laden" id="topo-laden">De kaart wordt geladen…</p>
</main>
<div class="wrap">
  <div class="app-tip topo-tip">
    <div><b>Ook als app voor iPhone en iPad</b><p>Met puzzels, plakspellen, rivieren natrekken en een paspoort vol stempels. Werkt ook zonder internet.</p></div>
    <a class="store" href="https://apps.apple.com/app/artgames-topografie/id6843003888">{APPLE}<span><small>Download in de</small>App Store</span></a>
  </div>
</div>
<footer class="site"><div class="wrap">
  <span>© 2026 Wychert Oskam · ArtGames</span>
  <span><a href="/">Alle spellen</a> · <a href="/topografie/">Topografie-app</a> · <a href="/topografie/privacy.html">Privacy</a></span>
</div></footer>
<script src="/assets/progress.js?v=2"></script>
<script src="/assets/topo.js?v={V}"></script>
</body>
</html>
"""

def main():
    groepen = json.load(open(os.path.join(RES, "groepen.json"), encoding="utf-8"))["groepen"]
    for naam in ("nederland", "caribisch", "europa", "wereld", "vs"):
        k = json.load(open(os.path.join(RES, naam + ".json"), encoding="utf-8"))
        kb = schrijf(os.path.join(OUT, "data", f"kaart-{naam}.json"), r1(k))
        print(f"kaart {naam}: {kb} kB")
    w = json.load(open(os.path.join(RES, "woonplaatsen.json"), encoding="utf-8"))
    print(f"woonplaatsen: {schrijf(os.path.join(OUT, 'data', 'woonplaatsen.json'), r1(w))} kB")
    for g in groepen:
        if g["id"] not in GROEPEN: continue
        map_, naam, _, uitleg = GROEPEN[g["id"]]
        kb = schrijf(os.path.join(OUT, "data", g["id"] + ".json"), r1({"id": g["id"], "titel": g["titel"], "plaatsen": g["plaatsen"], "etappes": g.get("etappes", [])}))
        os.makedirs(os.path.join(OUT, map_), exist_ok=True)
        with open(os.path.join(OUT, map_, "index.html"), "w", encoding="utf-8") as f:
            f.write(pagina(g["id"], map_, naam, g["titel"], uitleg, len(g["plaatsen"]), len(g.get("etappes", []))))
        print(f"{g['id']}: {len(g['plaatsen'])} plaatsen, {kb} kB → /topografie/{map_}/")

if __name__ == "__main__":
    main()
