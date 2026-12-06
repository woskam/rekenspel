#!/usr/bin/env python3
"""
Vult op elke pagina de metadata aan: beschrijving, canonical-link en Open Graph-tags
(voor een nette preview als iemand een link deelt in WhatsApp of de schoolapp).

  python3 tools/meta.py

Draai dit na tools/build_engels.py en tools/build_leerkrachten.py. Het script is veilig om
vaker te draaien: het eigen blok tussen <!-- meta --> en <!-- /meta --> wordt steeds vervangen.
Bestaande tags in een pagina blijven staan; het script vult alleen aan wat ontbreekt.
"""
import glob, html, os, re

ROOT = os.path.normpath(os.path.join(os.path.dirname(__file__), ".."))
SITE = "https://artgames.nl"
IMAGE = SITE + "/app/img/icon.png"

# Pagina's zonder eigen beschrijving
BESCHRIJVING = {
    "topografie/privacy.html": "Het privacybeleid van ArtGames Topografie: geen account, geen tracking en geen internet nodig. Voortgang en woonplaats blijven op je eigen apparaat.",
    "app/privacy.html": "Het privacybeleid van ArtGames: geen account, geen cookies, geen analytics en geen tracking. Voortgang blijft op je eigen apparaat.",
    "rekenspel/index.html": "Oefen de tafels boven de 10 met spelletjes: memory, meerkeuze, een snelheidsrace en tafels oefenen. Gratis in de browser.",
    "rekenspel/spel-tafels.html": "Oefen de tafels boven de 10 stap voor stap. Gratis rekenspel in de browser, zonder account.",
    "rekenspel/spel-memory.html": "Memory met sommen: zoek de som en het antwoord bij elkaar. Gratis rekenspel voor de tafels boven de 10.",
    "rekenspel/spel-multiple-choice.html": "Kies het goede antwoord op tafelsommen boven de 10. Gratis meerkeuzespel in de browser.",
    "rekenspel/spel-speed.html": "Hoeveel tafelsommen los jij op tegen de klok? Gratis snelheidsspel voor de tafels boven de 10.",
    "frans/index.html": "Frans oefenen met spelletjes komt binnenkort naar ArtGames. Gratis, zonder account en zonder advertenties.",
    "engels/brugklas/les1/index.html": "Brugklas Engels les 1: basiswoorden zoals voornaamwoorden en vraagwoorden. Oefen ze met flashcards, memory, meerkeuze en een woordenlijst.",
    "engels/brugklas/les1/flashcards.html": "Flashcards voor brugklas Engels les 1: voornaamwoorden en vraagwoorden. Draai de kaart om en leer de woorden.",
    "engels/brugklas/les1/memory.html": "Memory voor brugklas Engels les 1: zoek het Engelse woord en de Nederlandse vertaling bij elkaar.",
    "engels/brugklas/les1/multiple-choice.html": "Meerkeuzevragen voor brugklas Engels les 1: kies de goede vertaling.",
    "engels/brugklas/les1/woordenlijst.html": "De woordenlijst van brugklas Engels les 1: voornaamwoorden en vraagwoorden, Engels en Nederlands naast elkaar.",
    "engels/brugklas/les2/index.html": "Brugklas Engels les 2: hobby's. Leer de Engelse woorden voor wat je in je vrije tijd doet.",
}

def url_van(rel):
    if rel == "index.html":
        return SITE + "/"
    if rel.endswith("/index.html"):
        return f"{SITE}/{rel[:-len('index.html')]}"
    return f"{SITE}/{rel}"

def attr(s):
    return html.escape(html.unescape(s), quote=True)

def verwerk(pad):
    rel = os.path.relpath(pad, ROOT).replace(os.sep, "/")
    s = open(pad, encoding="utf-8").read()
    s = re.sub(r"\n?<!-- meta -->.*?<!-- /meta -->", "", s, flags=re.S)
    if "</head>" not in s:
        return False
    titel = re.search(r"<title>(.*?)</title>", s, re.S)
    titel = titel.group(1).strip() if titel else "ArtGames"
    m = re.search(r'<meta name="description" content="([^"]*)"', s)
    beschrijving = m.group(1) if m else BESCHRIJVING.get(rel, "")
    c = re.search(r'<link rel="canonical" href="([^"]+)"', s)
    url = c.group(1) if c else url_van(rel)

    tags = []
    if not m and beschrijving:
        tags.append(f'<meta name="description" content="{attr(beschrijving)}">')
    if not c:
        tags.append(f'<link rel="canonical" href="{attr(url)}">')
    if 'property="og:title"' not in s:
        tags += [
            '<meta property="og:type" content="website">',
            '<meta property="og:site_name" content="ArtGames">',
            '<meta property="og:locale" content="nl_NL">',
            f'<meta property="og:title" content="{attr(titel)}">',
            f'<meta property="og:url" content="{attr(url)}">',
            f'<meta property="og:image" content="{IMAGE}">',
        ]
        if beschrijving:
            tags.append(f'<meta property="og:description" content="{attr(beschrijving)}">')
    if not tags:
        return False
    blok = "<!-- meta -->\n" + "\n".join(tags) + "\n<!-- /meta -->\n"
    s = s.replace("</head>", blok + "</head>", 1)
    open(pad, "w", encoding="utf-8").write(s)
    return True

if __name__ == "__main__":
    paden = [p for p in glob.glob(os.path.join(ROOT, "**", "*.html"), recursive=True)
             if "/tools/" not in p and "/.git/" not in p and not p.endswith("/404.html")]
    n = sum(verwerk(p) for p in sorted(paden))
    print(f"{n} van {len(paden)} pagina's aangevuld")
