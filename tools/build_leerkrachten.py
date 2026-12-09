#!/usr/bin/env python3
"""Maakt leerkrachten/index.html: per groep de directe links om met de klas te delen."""
import json, os, html, subprocess

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
NAMEN = {"groep3": "Groep 3", "groep4": "Groep 4", "groep5": "Groep 5", "groep6": "Groep 6", "groep7": "Groep 7", "groep8": "Groep 8", "brugklas": "Brugklas"}
# Catalogus (topografie, extra rekenspellen) en de rekenetappes komen uit de JavaScript-bestanden zelf.
JS = """
global.window = {}; global.document = { getElementById: () => null };
require(process.argv[1] + "/assets/catalog.js"); require(process.argv[1] + "/assets/reken.js");
const R = window.__REKEN.GROEPEN, out = { spellen: window.ARTGAMES.SPELLEN, reken: {} };
for (const g in R) out.reken[g] = { etappes: R[g].etappes.map(e => e.icoon + " " + e.titel), vlot: R[g].vlot.map(v => v.titel) };
console.log(JSON.stringify(out));
"""
DATA = json.loads(subprocess.run(["node", "-e", JS, ROOT], capture_output=True, text=True, check=True).stdout)
def e(s): return html.escape(str(s), quote=True)
def spellen(vak, lv): return [x for x in DATA["spellen"] if x["vak"] == vak and x["type"] != "app" and lv in x["niveaus"]]

blokken = []
for lv, naam in NAMEN.items():
    regels, samen = [], []
    rk = DATA["reken"].get(lv)
    if rk:
        samen.append(f"Rekenen: {len(rk['etappes'])} etappes")
        regels.append(f"""<div class="vakblok reken"><h3>🔢 Rekenen <a href="/rekenen/{lv}/">artgames.nl/rekenen/{lv}/</a></h3>
      <p class="sub">Elke etappe: <b>Snap het</b> (uitleg) → <b>Oefen</b> (past zich aan) → <b>Meesterproef</b> (stempel). Plus elke dag Vlot rekenen: {e(", ".join(rk["vlot"]).lower())}.</p>
      <ul class="themas">{"".join(f"<li>{e(t)}</li>" for t in rk["etappes"])}</ul></div>""")
    extra = spellen("rekenen", lv)
    extra = [x for x in extra if x["type"] != "les"]
    if extra:
        regels.append('<p class="sub"><b>Extra rekenspellen:</b> ' + " · ".join(f'<a href="/{x["href"]}">{e(x["titel"])}</a>' for x in extra) + "</p>")
    pad = os.path.join(ROOT, "engels", "data", lv + ".json")
    if os.path.exists(pad):
        ch = json.load(open(pad, encoding="utf-8"))["chapters"]
        samen.append(f"Engels: {len(ch)} thema's")
        themas = "".join(f'<li><a href="/engels/{lv}/{c["slug"]}/">{c["emoji"]} {e(c["title"])}</a>{" <small>(seizoen)</small>" if c.get("seasonal") else ""}</li>' for c in ch)
        regels.append(f"""<div class="vakblok en"><h3>🇬🇧 Engels <a href="/engels/{lv}/">artgames.nl/engels/{lv}/</a></h3>
      <p class="sub">Elk thema heeft een woordenlijst met uitspraak, flashcards, memory, een quiz en een kort verhaaltje.</p>
      <ul class="themas">{themas}</ul></div>""")
    topo = spellen("topografie", lv)
    if topo:
        samen.append("Topografie")
        regels.append('<div class="vakblok topo"><h3>🗺️ Topografie</h3><p class="sub">' + " · ".join(f'<a href="/{x["href"]}">{e(x["titel"])}</a>' for x in topo) + "</p></div>")
    blokken.append(f"""<details class="groep"{' open' if lv == 'groep6' else ''}>
  <summary><b>{naam}</b><span>{" · ".join(samen)}</span></summary>
  <div class="links">
    <p><b>Alles voor {naam.lower()} in één link:</b> <a href="/?niveau={lv}">artgames.nl/?niveau={lv}</a></p>
    {"".join(regels)}
  </div>
</details>""")

pagina = f"""<!DOCTYPE html>
<html lang="nl">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>ArtGames voor leerkrachten · gratis oefenen in de klas</title>
<meta name="description" content="Gratis oefenen met rekenen, Engels en topografie, van groep 3 tot de brugklas. Zonder accounts, cookies of tracking. Per groep een directe link voor Klasbord, Teams of het digibord.">
<link rel="canonical" href="https://artgames.nl/leerkrachten/">
<link rel="icon" href="/app/img/icon.png">
<link rel="stylesheet" href="/assets/site.css?v=1">
<style>
.kop {{ position: relative; z-index: 1; padding: 18px 20px 96px; }}
.punten {{ position: relative; z-index: 2; margin-top: -70px; display: grid; grid-template-columns: repeat(auto-fit, minmax(230px, 1fr)); gap: 14px; }}
.punt {{ background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 18px 20px; box-shadow: var(--shadow); }}
.punt b {{ display: block; font-size: 1.05rem; margin-bottom: 4px; }}
.punt span {{ color: var(--muted); font-size: .95rem; }}
.punt .em {{ font-size: 1.6rem; display: block; margin-bottom: 6px; }}
.groep {{ background: var(--card); border: 1px solid var(--line); border-radius: 18px; padding: 16px 20px; }}
.groep + .groep {{ margin-top: 10px; }}
.groep summary {{ cursor: pointer; display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; font-size: 1.1rem; }}
.groep summary span {{ color: var(--muted); font-size: .92rem; }}
.links p {{ margin: 12px 0 0; }}
.themas {{ columns: 3 220px; margin: 14px 0 4px; padding-left: 1.1em; }}
.themas li {{ margin-bottom: 4px; }}
.themas small {{ color: var(--muted); }}
.vakblok {{ border-top: 1px solid var(--line); margin-top: 14px; padding-top: 12px; }}
.vakblok h3 {{ margin: 0; font-size: 1.05rem; display: flex; gap: 10px; flex-wrap: wrap; align-items: baseline; }}
.vakblok h3 a {{ font-size: .92rem; font-weight: 700; }}
.sub {{ color: var(--muted); font-size: .95rem; }}
.tips {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 14px; }}
.tip {{ background: var(--soft); border-radius: 18px; padding: 18px 20px; }}
.tip h3 {{ margin: 0 0 6px; }}
.tip p {{ margin: 0; color: var(--muted); }}
code {{ background: var(--soft); padding: 2px 6px; border-radius: 6px; font-size: .9em; }}
</style>
</head>
<body>
<div class="top">
  <nav class="nav on-brand"><div class="wrap">
    <a class="logo" href="/"><img src="/app/img/icon.png" alt="">ArtGames</a>
    <div class="nav-links"><a href="/rekenen/">Rekenen</a><a class="pill" href="/app/">📱 De app</a></div>
  </div></nav>
  <header class="wrap kop">
    <div class="crumbs"><a href="/">ArtGames</a></div>
    <h1>Voor leerkrachten</h1>
    <p class="lead">Gratis oefenen met rekenen, Engels en topografie, van groep 3 tot de brugklas. Deel een link en je leerlingen kunnen direct beginnen.</p>
  </header>
</div>

<main class="wrap">
  <div class="punten">
    <div class="punt"><span class="em">🔒</span><b>Geen accounts of tracking</b><span>Leerlingen hoeven niet in te loggen. Er worden geen cookies gebruikt en geen gegevens verzameld.</span></div>
    <div class="punt"><span class="em">💻</span><b>Werkt op elk apparaat</b><span>Chromebook, laptop, tablet of digibord: alles draait in de browser. Er is niets te installeren.</span></div>
    <div class="punt"><span class="em">🔗</span><b>Direct naar het juiste niveau</b><span>Elke groep en elk thema heeft een eigen link voor Klasbord, Teams of Google Classroom.</span></div>
    <div class="punt"><span class="em">💸</span><b>Gratis</b><span>Geen advertenties, geen abonnement en geen aankopen.</span></div>
  </div>

  <section>
    <h2>Links per groep</h2>
    <p class="intro">Klik een groep open voor de directe links per vak.</p>
    {''.join(blokken)}
  </section>

  <section style="padding-top:0">
    <h2>Tips voor in de klas</h2>
    <div class="tips">
      <div class="tip"><h3>🔢 Rekenen als weektaak</h3><p>Zet de link van je groep in de weekplanning. Leerlingen werken etappe voor etappe en verdienen per onderwerp een stempel. De sommen sluiten aan bij de SLO-kerndoelen en -tussendoelen.</p></div>
      <div class="tip"><h3>⚡ Elke dag vijf minuten vlot rekenen</h3><p>Splitsingen, tafels en later breuken en procenten. Sommen die een leerling nog niet vlot kent komen vaker terug, de rest steeds minder vaak.</p></div>
      <div class="tip"><h3>🎯 Klassikaal op het digibord</h3><p>Open de quiz van een thema en laat de klas om de beurt antwoorden. Bij elk antwoord hoort iedereen de uitspraak.</p></div>
      <div class="tip"><h3>🎴 Woordjes leren</h3><p>Zet de themalink in je weekplanning. Leerlingen oefenen met flashcards en sluiten af met de quiz.</p></div>
      <div class="tip"><h3>⭐ Voortgang op het eigen apparaat</h3><p>Op een vaste Chromebook onthoudt de site welke spellen en tafels een leerling al gedaan heeft. Met "Neem je voortgang mee" op de homepage gaat de voortgang via een link naar een ander apparaat.</p></div>
      <div class="tip"><h3>📱 Thuis verder met de app</h3><p>Met de gratis ArtGames-app voor iPhone en iPad oefenen leerlingen thuis ook het hardop uitspreken. Woorden die nog lastig zijn komen vanzelf terug.</p></div>
    </div>
  </section>

  <section style="padding-top:0">
    <h2>Privacy</h2>
    <p class="intro">ArtGames verzamelt geen persoonsgegevens. Voortgang en een eventuele voornaam blijven in de browser van de leerling en worden nooit naar ons gestuurd. Lees het <a href="/app/privacy.html#website">privacybeleid</a>. Vragen of ideeën voor nieuwe lessen? Mail <a href="mailto:wychert@gmail.com">wychert@gmail.com</a>.</p>
  </section>
</main>

<footer class="site"><div class="wrap">
  <span>© 2026 Wychert Oskam · ArtGames</span>
  <span><a href="/">Alle spellen</a> · <a href="/rekenen/">Rekenen</a> · <a href="/app/">ArtGames-app</a> · <a href="/app/privacy.html#website">Privacy</a></span>
</div></footer>
</body>
</html>
"""
os.makedirs(os.path.join(ROOT, "leerkrachten"), exist_ok=True)
open(os.path.join(ROOT, "leerkrachten", "index.html"), "w", encoding="utf-8").write(pagina)
print("leerkrachten/index.html gemaakt")
