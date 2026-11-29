# 🧮 Tafelspel - Tafels Boven de 10

Een interactief rekenspelletje om vermenigvuldigingstafels (11-25) te oefenen.

## 📁 Projectstructuur

```
rekenspel/
├── index.html          # Hoofdpagina
├── css/
│   └── styles.css      # Stylesheets
├── src/
│   └── game.js         # Game logica
├── assets/             # Afbeeldingen en andere media
└── README.md           # Dit bestand
```

## 🎮 Hoe te spelen

1. Open `index.html` in je browser
2. Type het antwoord in op de vermenigvuldigingsvraag
3. Druk Enter of klik "Controleer"
4. Krijg direct feedback en punten
5. Klik "Nieuw spel" om opnieuw te beginnen

## 🎯 Features

- ✅ Willekeurige vragen (tafels 11-25)
- ✅ Score tracking (10 punten per goed antwoord)
- ✅ Statistieken (goed/fout)
- ✅ Enter-toets ondersteuning
- ✅ Responsive design (werkt op mobiel en desktop)

## 🚀 Starten

Gewoon `index.html` openen in een webbrowser!

Geen installatie of build process nodig.

## 📝 Notities

- Test deployment pipeline
## Metadata, headers en 404

- Na `tools/build_engels.py` en `tools/build_leerkrachten.py`: draai `python3 tools/meta.py`. Dat vult op elke pagina beschrijving, canonical en Open Graph-tags aan.
- `.htaccess` regelt de beveiligings- en privacyheaders (alleen eigen bestanden toegestaan, geen referrer naar andere sites), caching en de eigen `404.html`.
- Geen cookies, analytics of bestanden van derden toevoegen: de privacypagina belooft dat er niets wordt verzameld, en de Content-Security-Policy blokkeert externe bestanden.
