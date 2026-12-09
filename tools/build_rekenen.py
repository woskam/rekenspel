#!/usr/bin/env python3
"""
Rekenen op artgames.nl: een pagina per groep. De sommen zelf maakt assets/reken.js.

  python3 tools/build_rekenen.py

Schrijft rekenen/index.html (overzicht) en rekenen/<groep>/index.html.
Draai daarna tools/meta.py en tools/sitemap.py.
"""
import html, os

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
V = "3"

# groep → (titel, korte uitleg, onderwerpen, klaar?)
GROEPEN = {
    "groep3": ("Groep 3", "Tellen, splitsen en plus en min tot 20, hele en halve uren, geld, meten en vormen.",
               ["Tellen tot 20 en 100", "Splitsen", "Plus en min tot 20", "Klokkijken", "Geld", "Vormen"], True),
    "groep4": ("Groep 4", "Getallen tot 100, plus en min, de eerste tafels, klokkijken, geld en meten.",
               ["Getallen tot 100", "Plus en min tot 100", "Tafels 1 t/m 5 en 10", "Klokkijken", "Geld", "Meten"], True),
    "groep5": ("Groep 5", "Getallen tot 1000, alle tafels, delen, de klok op de minuut, rekenen met geld en grafieken.",
               ["Getallen tot 1000", "Optellen en aftrekken", "Alle tafels en delen", "Klok op de minuut", "Geld met komma", "Grafieken"], True),
    "groep6": ("Groep 6", "Getallen tot 100.000, keer en delen, breuken, kommagetallen, oppervlakte, tijd en verhoudingen.",
               ["Getallen tot 100.000", "Vermenigvuldigen en delen", "Breuken", "Kommagetallen", "Omtrek en oppervlakte", "Verhoudingen"], True),
    "groep7": ("Groep 7", "Getallen tot 10 miljoen, kommagetallen, breuken, procenten, schaal, inhoud, snelheid en het gemiddelde.",
               ["Grote getallen", "Kommagetallen", "Breuken en procenten", "Schaal en verhoudingen", "Inhoud en snelheid", "Gemiddelde"], True),
    "groep8": ("Groep 8", "Alles op een rij richting 1S: negatieve getallen, breuken, procenten, schaal, inhoud, kans en de rekenvolgorde.",
               ["Negatieve getallen", "Breuken en procenten", "Verhoudingen en schaal", "Oppervlakte en inhoud", "Kans en diagrammen", "Alles op een rij"], True),
}
BRON = ('Gebaseerd op de <a href="https://www.slo.nl/thema/meer/actualisatie-kerndoelen-examenprogramma/actualisatie-kerndoelen/definitieve-conceptkerndoelen-rekenen/">kerndoelen rekenen en wiskunde</a> (SLO, 2026) '
        'en de <a href="https://www.slo.nl/publish/pages/3176/tussendoelen-rekenen-wiskunde-po-2017_1.pdf">tussendoelen rekenen-wiskunde</a> (SLO, 2017).')

def e(s): return html.escape(str(s), quote=True)

def kop(title, desc, canon):
    return f"""<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="https://artgames.nl{canon}">
<link rel="icon" href="/app/img/icon.png">
<link rel="stylesheet" href="/assets/site.css?v=3">
<link rel="stylesheet" href="/assets/reken.css?v={V}">
</head>
<body>
"""

NAV = """  <nav class="nav on-brand"><div class="wrap">
    <a class="logo" href="/"><img src="/app/img/icon.png" alt="">ArtGames</a>
    <div class="nav-links"><a href="/leerkrachten/">Voor leerkrachten</a></div>
  </div></nav>"""

def voet():
    return """<footer class="site"><div class="wrap">
  <span>© 2026 Wychert Oskam · ArtGames</span>
  <span><a href="/">Alle spellen</a> · <a href="/rekenen/">Rekenen</a> · <a href="/app/privacy.html#website">Privacy</a></span>
</div></footer>
"""

def groepspagina(gid, naam, uitleg, onderwerpen):
    titel = f"Rekenen {naam.lower()}"
    out = kop(f"{titel}: oefenen met uitleg | ArtGames",
              f"Gratis rekenen oefenen voor {naam.lower()}: {uitleg} Met uitleg, oefenen, een meesterproef en elke dag vlot rekenen. Zonder account.",
              f"/rekenen/{gid}/")
    out += f"""<div class="top reken-top">
{NAV}
  <header class="wrap kop">
    <div class="crumbs"><a href="/">ArtGames</a> › <a href="/rekenen/">Rekenen</a></div>
    <h1>{e(titel)}</h1>
    <p class="lead">{e(uitleg)}</p>
    <ul class="feiten"><li>Snap het</li><li>Oefen</li><li>Meesterproef</li><li>Gratis</li></ul>
  </header>
</div>
<main class="wrap reken-main" id="reken" data-groep="{gid}" data-titel="{e(titel)}">
  <noscript><p class="reken-laden">Zet JavaScript aan om te kunnen rekenen.</p></noscript>
  <p class="reken-laden">Even laden…</p>
</main>
<div class="wrap" style="max-width:760px"><p class="reken-bron">{BRON} Je voortgang blijft alleen in deze browser.</p></div>
{voet()}<script src="/assets/progress.js?v=2"></script>
<script src="/assets/reken.js?v={V}"></script>
</body>
</html>
"""
    return out

def overzicht():
    out = kop("Rekenen oefenen per groep: met uitleg en vlot rekenen | ArtGames",
              "Gratis rekenen oefenen voor groep 3 tot en met 8. Met uitleg, oefenen, een meesterproef en elke dag vlot rekenen. Zonder account.",
              "/rekenen/")
    kaarten = ""
    for gid, (naam, uitleg, onderwerpen, klaar) in GROEPEN.items():
        if klaar:
            kaarten += f'<a class="card" href="/rekenen/{gid}/"><span class="icon" style="background:#fff1df">🔢</span><h3>{e(naam)}</h3><p>{e(uitleg)}</p><span class="meta"><span class="tag">12 etappes · vlot rekenen</span><span class="go">Oefen →</span></span></a>'
        else:
            kaarten += f'<div class="card soon"><span class="icon">⏳</span><h3>{e(naam)}</h3><p>{e(uitleg)}</p><span class="meta"><span class="tag">Binnenkort</span></span></div>'
    out += f"""<div class="top reken-top">
{NAV}
  <header class="wrap kop">
    <div class="crumbs"><a href="/">ArtGames</a> › Rekenen</div>
    <h1>Rekenen</h1>
    <p class="lead">Per groep een reis langs alles wat je dat jaar leert. Eerst snap je het, dan oefen je, en met de meesterproef verdien je een stempel.</p>
    <ul class="feiten"><li>Uitleg bij elke som</li><li>Vlot rekenen</li><li>Gratis</li></ul>
  </header>
</div>
<main class="wrap" style="position:relative;z-index:2;margin-top:-60px">
  <div class="grid">{kaarten}</div>
  <p class="reken-bron">{BRON}</p>
  <p class="reken-bron">Liever alleen tafels boven de 10? Probeer <a href="/rekenspel/spel-tafels.html">tafels oefenen tot 25</a>.</p>
</main>
{voet()}<script src="/assets/progress.js?v=2"></script>
</body>
</html>
"""
    return out

def main():
    os.makedirs(os.path.join(ROOT, "rekenen"), exist_ok=True)
    with open(os.path.join(ROOT, "rekenen", "index.html"), "w", encoding="utf-8") as f: f.write(overzicht())
    for gid, (naam, uitleg, onderwerpen, klaar) in GROEPEN.items():
        if not klaar: continue
        os.makedirs(os.path.join(ROOT, "rekenen", gid), exist_ok=True)
        with open(os.path.join(ROOT, "rekenen", gid, "index.html"), "w", encoding="utf-8") as f: f.write(groepspagina(gid, naam, uitleg, onderwerpen))
        print(f"/rekenen/{gid}/")
    print("/rekenen/")

if __name__ == "__main__":
    main()
