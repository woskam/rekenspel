/*
 * ArtGames: overzicht van alle vakken, niveaus en spellen.
 * De homepage bouwt de keuzes en kaarten uit dit bestand.
 *
 * Nieuw vak?    Voeg een regel toe aan VAKKEN.
 * Nieuw spel?   Voeg een object toe aan SPELLEN met het vak, de niveaus en de link.
 *               Het id is hetzelfde als in AG.spel({ id }) op de spelpagina, zodat de
 *               homepage kan laten zien wat al gespeeld is.
 */
window.ARTGAMES = {
  NIVEAUS: [
    { id: "groep3", naam: "Groep 3" },
    { id: "groep4", naam: "Groep 4" },
    { id: "groep5", naam: "Groep 5" },
    { id: "groep6", naam: "Groep 6" },
    { id: "groep7", naam: "Groep 7" },
    { id: "groep8", naam: "Groep 8" },
    { id: "brugklas", naam: "Brugklas" }
  ],

  // status: "open" of "binnenkort"
  VAKKEN: [
    { id: "rekenen",    naam: "Rekenen",    emoji: "🔢", kleur: "#fff1df", status: "open" },
    { id: "engels",     naam: "Engels",     emoji: "🇬🇧", kleur: "#e5f0ff", status: "open" },
    { id: "topografie", naam: "Topografie", emoji: "🗺️", kleur: "#e3f5ee", status: "open" }
  ],

  // type: "spel", "les" of "app"
  SPELLEN: [
    { vak: "engels", type: "app", niveaus: ["groep4", "groep5", "groep6", "groep7", "groep8", "brugklas"],
      emoji: "📱", titel: "ArtGames-app", tekst: "Luisteren, nazeggen en lezen in korte lessen op je eigen niveau. Gratis voor iPhone en iPad.",
      href: "app/", label: "Bekijk de app" },

    { vak: "engels", type: "les", niveaus: ["groep4"],
      emoji: "👋", titel: "Engels groep 4", tekst: "10 thema's met 170 woorden, zoals hallo & gedag, mijn familie, ik, jij, hij, zij. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-g4", href: "engels/groep4/", label: "Oefen" },
    { vak: "engels", type: "les", niveaus: ["groep5"],
      emoji: "👋", titel: "Engels groep 5", tekst: "12 thema's met 216 woorden, zoals hallo! begroetingen & jezelf, familie & vrienden, dieren & eten. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-g5", href: "engels/groep5/", label: "Oefen" },
    { vak: "engels", type: "les", niveaus: ["groep6"],
      emoji: "👨‍👩‍👧", titel: "Engels groep 6", tekst: "15 thema's met 255 woorden, zoals ik en mijn familie, kleuren en getallen, dieren. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-g6", href: "engels/groep6/", label: "Oefen" },
    { vak: "engels", type: "les", niveaus: ["groep7"],
      emoji: "⚽", titel: "Engels groep 7", tekst: "12 thema's met 196 woorden, zoals hobby's en sport, huis, kamer & de klok, weer, seizoenen & winkelen. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-g7", href: "engels/groep7/", label: "Oefen" },
    { vak: "engels", type: "les", niveaus: ["groep8"],
      emoji: "📱", titel: "Engels groep 8", tekst: "15 thema's met 242 woorden, zoals vriendschap & social media, eten & recepten, reizen & vakantie. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-g8", href: "engels/groep8/", label: "Oefen" },
    { vak: "engels", type: "les", niveaus: ["brugklas"],
      emoji: "🏫", titel: "Engels brugklas", tekst: "15 thema's met 251 woorden, zoals nieuwe school & rooster, vrije tijd & media, eten & gezondheid. Flashcards, memory, quiz en verhaaltjes.",
      id: "engels-brugklas", href: "engels/brugklas/", label: "Oefen" },

    { vak: "engels", type: "les", niveaus: ["brugklas"],
      emoji: "🎧", titel: "Brugklas les 1: Introductie (podcast)", tekst: "Podcast, woordenlijst, flashcards, multiple choice en memory.",
      id: "engels-bk-les1", href: "engels/brugklas/les1/index.html", label: "Start" },
    { vak: "engels", type: "les", niveaus: ["brugklas"],
      emoji: "⚽", titel: "Brugklas les 2: Hobbies (podcast)", tekst: "Podcast over hobby's en vrije tijd.",
      id: "engels-bk-les2", href: "engels/brugklas/les2/index.html", label: "Start" },

    { vak: "topografie", type: "spel", niveaus: ["groep3", "groep4"],
      emoji: "🇳🇱", titel: "Topografie groep 3–4", tekst: "Nederland en de buren: Amsterdam, Den Haag, de Noordzee, België en Duitsland.",
      id: "topo-groep34", href: "topografie/groep3-4/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep5"],
      emoji: "🐄", titel: "Topografie groep 5", tekst: "De 12 provincies en hun hoofdsteden, de grote rivieren en de Waddeneilanden.",
      id: "topo-groep5", href: "topografie/groep5/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep6"],
      emoji: "🚢", titel: "Topografie groep 6", tekst: "Steden, gebieden, de Delta en Caribisch Nederland.",
      id: "topo-groep6", href: "topografie/groep6/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep7"],
      emoji: "🚲", titel: "Topografie groep 7", tekst: "Europa: landen, hoofdsteden, zeeën, rivieren en bergen.",
      id: "topo-groep7", href: "topografie/groep7/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep8"],
      emoji: "🌍", titel: "Topografie groep 8", tekst: "De wereld: werelddelen, oceanen, de evenaar, landen en steden.",
      id: "topo-groep8", href: "topografie/groep8/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep8", "brugklas"],
      emoji: "🦒", titel: "Alle landen van de wereld", tekst: "155 landen met hun hoofdstad, per werelddeel.",
      id: "topo-bonus", href: "topografie/alle-landen/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep8", "brugklas"],
      emoji: "🗽", titel: "De staten van Amerika", tekst: "Alle 50 staten van de VS en hun hoofdsteden, van New England tot Alaska en Hawaii.",
      id: "topo-vs", href: "topografie/amerika/", label: "Speel" },
    { vak: "topografie", type: "spel", niveaus: ["groep7", "groep8", "brugklas"],
      emoji: "🏳️", titel: "Vlaggen van de wereld", tekst: "Alle 197 vlaggen: leer ze herkennen en plak ze op de kaart.",
      id: "topo-vlaggen", href: "topografie/vlaggen/", label: "Speel" },
    { vak: "topografie", type: "app", niveaus: ["groep3", "groep4", "groep5", "groep6", "groep7", "groep8"],
      emoji: "📱", titel: "Topografie-app", tekst: "Met puzzels, plakspellen, vlaggen en een paspoort vol stempels. Gratis voor iPhone en iPad.",
      href: "topografie/", label: "Bekijk de app" },

    { vak: "rekenen", type: "les", niveaus: ["groep3"],
      emoji: "🔢", titel: "Rekenen groep 3", tekst: "Tellen, splitsen, plus en min tot 20, hele en halve uren, geld, meten en vormen. Met uitleg en vlot rekenen.",
      id: "reken-groep3", href: "rekenen/groep3/", label: "Oefen" },
    { vak: "rekenen", type: "les", niveaus: ["groep4"],
      emoji: "🔢", titel: "Rekenen groep 4", tekst: "Getallen tot 100, plus en min, de tafels van 1 t/m 5 en 10, klokkijken, geld en meten. Met uitleg en vlot rekenen.",
      id: "reken-groep4", href: "rekenen/groep4/", label: "Oefen" },
    { vak: "rekenen", type: "les", niveaus: ["groep5"],
      emoji: "🔢", titel: "Rekenen groep 5", tekst: "Getallen tot 1000, alle tafels, delen, de klok op de minuut, geld met komma en grafieken. Met uitleg en vlot rekenen.",
      id: "reken-groep5", href: "rekenen/groep5/", label: "Oefen" },
    { vak: "rekenen", type: "les", niveaus: ["groep6"],
      emoji: "🔢", titel: "Rekenen groep 6", tekst: "Getallen tot 100.000, keer en delen, breuken, kommagetallen, oppervlakte, tijd en verhoudingen. Met uitleg en vlot rekenen.",
      id: "reken-groep6", href: "rekenen/groep6/", label: "Oefen" },
    { vak: "rekenen", type: "les", niveaus: ["groep7"],
      emoji: "🔢", titel: "Rekenen groep 7", tekst: "Grote getallen, kommagetallen, breuken, procenten, schaal, inhoud, snelheid en het gemiddelde. Met uitleg en vlot rekenen.",
      id: "reken-groep7", href: "rekenen/groep7/", label: "Oefen" },
    { vak: "rekenen", type: "les", niveaus: ["groep8"],
      emoji: "🔢", titel: "Rekenen groep 8", tekst: "Negatieve getallen, breuken, procenten, schaal, inhoud, kans en de rekenvolgorde. Met een eindtoets-mix en vlot rekenen.",
      id: "reken-groep8", href: "rekenen/groep8/", label: "Oefen" },

    { vak: "rekenen", type: "spel", niveaus: ["groep7", "groep8", "brugklas"],
      emoji: "✏️", titel: "Tafels oefenen", tekst: "Grote tafels van 11 tot 25 met uitleg over slimme rekenstrategieën.",
      id: "rekenen-tafels", href: "rekenspel/spel-tafels.html", label: "Speel" },
    { vak: "rekenen", type: "spel", niveaus: ["groep4", "groep5", "groep6", "groep7", "groep8", "brugklas"],
      emoji: "🎯", titel: "Multiple choice", tekst: "Kies een tafel van 1 tot 20 en kies het juiste antwoord uit vier mogelijkheden.",
      id: "rekenen-mc", href: "rekenspel/spel-multiple-choice.html", label: "Speel" },
    { vak: "rekenen", type: "spel", niveaus: ["groep4", "groep5", "groep6", "groep7", "groep8", "brugklas"],
      emoji: "🧠", titel: "Memory", tekst: "Kies een tafel van 1 tot 20 en zoek bij elke som het juiste antwoord.",
      id: "rekenen-memory", href: "rekenspel/spel-memory.html", label: "Speel" },
    { vak: "rekenen", type: "spel", niveaus: ["groep4", "groep5", "groep6", "groep7", "groep8", "brugklas"],
      emoji: "⚡", titel: "Speed challenge", tekst: "Kies een tafel van 1 tot 20: zoveel mogelijk goed in 60 seconden.",
      id: "rekenen-speed", href: "rekenspel/spel-speed.html", label: "Speel" }
  ]
};
