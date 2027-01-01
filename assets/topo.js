/*
 * ArtGames Topografie op de website: dezelfde kaarten, etappes en regels als de app.
 * Data: /topografie/data/<groep>.json en kaart-<naam>.json (gemaakt door tools/build_topografie.py).
 * Voortgang: alleen in deze browser (localStorage "artgames.topo.v1"), per speler van progress.js.
 */
(function () {
  "use strict";
  var root = document.getElementById("topo");
  if (!root) return;
  var GID = root.getAttribute("data-groep"), TITEL = root.getAttribute("data-titel") || "Topografie";
  var NS = "http://www.w3.org/2000/svg";

  // ---------------------------------------------------------------- kleuren
  var K = { water: "#8FD3EA", rivier: "#4FB3DB", buurland: "#F1EBDD", mist: "#E6EEF1", wad: "#B4E3EC",
    inkt: "#173349", geel: "#FFD447", licht: "#FFE3A8", groen: "#7BD389", oranje: "#FFB86B" };
  var PROV = { "noord-holland": "#FF9F7A", "zuid-holland": "#FFD166", utrecht: "#F78FB3", friesland: "#7BD389", groningen: "#9B8CFF",
    zeeland: "#56CFE1", limburg: "#FFB86B", gelderland: "#A3D977", "noord-brabant": "#FF8FA3", drenthe: "#C39BD3", overijssel: "#6FCF97",
    flevoland: "#FFD97A", aruba: "#FFB86B", curacao: "#56CFE1", bonaire: "#F78FB3", "sint-maarten": "#A3D977", "sint-eustatius": "#9B8CFF", saba: "#7BD389" };
  var PALET = ["#FF9F7A", "#FFD166", "#7BD389", "#9B8CFF", "#56CFE1", "#F78FB3"];
  function rgb(h) { h = h.replace("#", ""); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function hex(c) { return "#" + c.map(function (v) { return ("0" + Math.round(Math.max(0, Math.min(255, v))).toString(16)).slice(-2); }).join(""); }
  function pastel(h) { return hex(rgb(h).map(function (v) { return v + (255 - v) * 0.62; })); }
  function donker(h, f) { return hex(rgb(h).map(function (v) { return v * f; })); }
  function kleurVan(v) { return PROV[v.id] || PALET[(v.kleur || 0) % PALET.length]; }

  // ---------------------------------------------------------------- hulp
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  // Vlaggen als plaatje (flag-icons, MIT): vlag-emoji zie je op Windows alleen als twee letters.
  function vlagImg(p) {
    var c = Array.from(p.vlag || "").map(function (ch) { var n = ch.codePointAt(0) - 0x1F1E6; return n >= 0 && n < 26 ? String.fromCharCode(97 + n) : ""; }).join("");
    return c.length === 2 ? '<img src="/topografie/img/vlag/' + c + '.svg" alt="" draggable="false">' : (p.vlag || "🏳️");
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function schud(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function dag(d) { d = d || new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function seg(p, a, b) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
    var t = l2 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
    return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
  }
  function inRing(p, r) {
    var c = false;
    for (var i = 0, j = r.length - 1; i < r.length; j = i++) {
      var a = r[i], b = r[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function inRingen(p, rings) { var n = 0; rings.forEach(function (r) { if (inRing(p, r)) n++; }); return n % 2 === 1; }
  function opp(r) { var s = 0; for (var i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return Math.abs(s) / 2; }
  function vak(rings) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    rings.forEach(function (r) { r.forEach(function (q) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; }); });
    return [x0, y0, x1 - x0, y1 - y0];
  }
  function oppervlak(r) { var a = 0; for (var i = 0; i < r.length; i++) { var p = r[i], q = r[(i + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
  function padVan(rings) { return rings.map(function (r) { return "M" + r.map(function (q) { return q[0] + " " + q[1]; }).join("L") + "Z"; }).join(""); }
  function lijnPad(lijnen) { return (lijnen || []).map(function (l) { return "M" + l.map(function (q) { return q[0] + " " + q[1]; }).join("L"); }).join(""); }
  function cirkelPad(c) { var x = c[0], y = c[1], r = c[2]; return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }

  // ---------------------------------------------------------------- kaarten
  var KAARTEN = {};
  function maakKaart(naam, d) {
    var k = { naam: naam, w: d.breedte, h: d.hoogte, groot: naam === "europa" || naam === "wereld" || naam === "vs", fijn: naam === "wereld", byId: {} };
    function vlakken(laag) {
      return (d.lagen[laag] || []).map(function (it) {
        var rings = [], buiten = [], dik = [], dun = [];
        // Kleine stukjes (de Waddeneilanden) krijgen een dunne zijkant en rand, anders zie je alleen klei.
        (it.vorm || []).forEach(function (poly) {
          var klein = poly[0] && oppervlak(poly[0]) < 2500;
          poly.forEach(function (r, i) { rings.push(r); if (i === 0) buiten.push(r); (klein ? dun : dik).push(r); });
        });
        var v = { id: it.id, naam: it.naam, kleur: it.kleur, rings: rings, buiten: buiten, d: padVan(rings), dikD: padVan(dik), dunD: padVan(dun), bbox: vak(rings) };
        return v;
      });
    }
    k.provincies = vlakken("provincies"); k.buurlanden = vlakken("buurlanden"); k.water = vlakken("water"); k.zee = vlakken("zee");
    k.provincies.forEach(function (v) { k.byId[v.id] = v; });
    k.rivieren = (d.lagen.rivieren || []).map(function (r) { return lijnPad(r.lijn); }).join("");
    k.graden = (d.lagen.graden || []).map(function (r) { return lijnPad(r.lijn); }).join("");
    k.panelen = d.panelen || [];
    k.land = k.provincies.map(function (v) { return v.d; }).join("");
    if (d.beeld) k.kader = d.beeld.slice();
    else { var b = vak([].concat.apply([], k.provincies.map(function (v) { return v.rings; }))); k.kader = [b[0] - b[2] * 0.04, b[1] - b[3] * 0.07, b[2] * 1.08, b[3] * 1.10]; }  // boven extra zee voor de Waddeneilanden
    return k;
  }
  /** Een punt binnen het vlak: zwaartepunt van de grootste ring, of het dichtste punt erbinnen. */
  function midden(v) {
    if (v.m) return v.m;
    var g = v.buiten.reduce(function (a, r) { return !a || opp(r) > opp(a) ? r : a; }, null);
    if (!g) return (v.m = [v.bbox[0] + v.bbox[2] / 2, v.bbox[1] + v.bbox[3] / 2]);
    var cx = 0, cy = 0, a = 0;
    for (var i = 0, j = g.length - 1; i < g.length; j = i++) { var f = g[j][0] * g[i][1] - g[i][0] * g[j][1]; a += f; cx += (g[j][0] + g[i][0]) * f; cy += (g[j][1] + g[i][1]) * f; }
    var c = a ? [cx / (3 * a), cy / (3 * a)] : [v.bbox[0] + v.bbox[2] / 2, v.bbox[1] + v.bbox[3] / 2];
    if (inRingen(c, v.rings)) return (v.m = c);
    var b = v.bbox, best = c, bd = Infinity;
    for (var x = 0; x <= 20; x++) for (var y = 0; y <= 20; y++) {
      var q = [b[0] + b[2] * x / 20, b[1] + b[3] * y / 20];
      if (inRingen(q, v.rings)) { var dd = Math.hypot(q[0] - c[0], q[1] - c[1]); if (dd < bd) { bd = dd; best = q; } }
    }
    return (v.m = best);
  }
  function vlakAfstand(v, q) {
    if (inRingen(q, v.rings)) return 0;
    var best = Infinity;
    v.buiten.forEach(function (r) { for (var i = 0, j = r.length - 1; i < r.length; j = i++) best = Math.min(best, seg(q, r[j], r[i])); });
    return best;
  }
  function provincieOp(k, q) { for (var i = 0; i < k.provincies.length; i++) if (inRingen(q, k.provincies[i].rings)) return k.provincies[i]; return null; }

  // ---------------------------------------------------------------- plaatsen
  var G = null; // de groep
  function kaartVan(p) { return KAARTEN[p.kaart || "nederland"]; }
  function vlakVan(p) { return p.vlak ? kaartVan(p).byId[p.vlak] : null; }
  function punt(p) { return p.x != null ? [p.x, p.y] : null; }
  function anker(p) { var v = vlakVan(p); return v ? midden(v) : punt(p); }
  function isKlein(p) { var v = vlakVan(p); if (!v) return false; return Math.max(v.bbox[2], v.bbox[3]) < (p.kaart === "wereld" ? 12 : 30); }
  function klasse(s) {
    if (/^(provinciehoofdstad|hoofdstad|regeringsstad|stad)$/.test(s)) return "stad";
    if (/^(rivier|meer|zee|kanaal|zeearm|oceaan)$/.test(s)) return "water";
    if (/^(gebied|natuurgebied|polder|eiland|berg|land in het Koninkrijk|bijzondere gemeente|gebergte|schiereiland|woestijn)$/.test(s)) return "gebied";
    if (/^(dijk|deltawerk)$/.test(s)) return "bouwwerk";
    if (/^(buurland|land)$/.test(s)) return "land";
    return s;
  }
  var LIDWOORD = { provincie: "de provincie", provinciehoofdstad: "de hoofdstad", hoofdstad: "de hoofdstad", regeringsstad: "de stad", stad: "de stad",
    rivier: "de rivier", meer: "het meer", zee: "de zee", eiland: "het eiland", kanaal: "het kanaal", zeearm: "de zeearm", gebied: "het gebied",
    natuurgebied: "het gebied", polder: "de polder", dijk: "de dijk", deltawerk: "het deltawerk", berg: "de berg", buurland: "het land", land: "het land",
    "land in het Koninkrijk": "het eiland", "bijzondere gemeente": "het eiland", gebergte: "het gebergte", oceaan: "de oceaan",
    schiereiland: "het schiereiland", werelddeel: "het werelddeel", woestijn: "de woestijn", lijn: "de", staat: "de staat"};
  var WELKE = { provincie: "Welke provincie is dit?", provinciehoofdstad: "Welke hoofdstad is dit?", hoofdstad: "Welke hoofdstad is dit?",
    regeringsstad: "Welke stad is dit?", stad: "Welke stad is dit?", rivier: "Welke rivier is dit?", meer: "Welk meer is dit?", zee: "Welke zee is dit?",
    eiland: "Welk eiland is dit?", kanaal: "Welk kanaal is dit?", zeearm: "Welke zeearm is dit?", gebied: "Welk gebied is dit?", natuurgebied: "Welk gebied is dit?",
    polder: "Welke polder is dit?", dijk: "Welke dijk is dit?", deltawerk: "Welk deltawerk is dit?", berg: "Welke berg is dit?", buurland: "Welk land is dit?",
    land: "Welk land is dit?", "land in het Koninkrijk": "Welk eiland is dit?", "bijzondere gemeente": "Welk eiland is dit?", gebergte: "Welk gebergte is dit?",
    oceaan: "Welke oceaan is dit?", schiereiland: "Welk schiereiland is dit?", werelddeel: "Welk werelddeel is dit?", lijn: "Welke lijn is dit?", woestijn: "Welke woestijn is dit?" , staat: "Welke staat is dit?"};

  function vormRingen(vorm) {
    var uit = (vorm.vlakken || []).slice();
    return uit;
  }
  function vormAfstand(vorm, q) {
    var inUitGat = (vorm.uitsluitenGaten || []).some(function (r) { return inRing(q, r); });
    if (!inUitGat && (vorm.uitsluiten || []).some(function (r) { return inRing(q, r); })) return 1;
    var inGat = (vorm.gaten || []).some(function (r) { return inRing(q, r); });
    var best = Infinity, vl = (vorm.vlakken || []).concat(vorm.gaten || []), nv = (vorm.vlakken || []).length;
    for (var i = 0; i < vl.length; i++) {
      if (i < nv && !inGat && inRing(q, vl[i])) return 0;
      var r = vl[i]; for (var a = 0, b = r.length - 1; a < r.length; b = a++) best = Math.min(best, seg(q, r[b], r[a]));
    }
    (vorm.cirkels || []).forEach(function (c) { best = Math.min(best, Math.max(0, Math.hypot(q[0] - c[0], q[1] - c[1]) - c[2])); });
    var w = vorm.breedte || 20;
    (vorm.lijnen || []).forEach(function (l) { for (var i = 1; i < l.length; i++) best = Math.min(best, Math.max(0, seg(q, l[i - 1], l[i]) - w)); });
    return best;
  }
  function vormVak(vorm) {
    var rings = (vorm.vlakken || []).concat(vorm.lijnen || []);
    (vorm.cirkels || []).forEach(function (c) { rings.push([[c[0] - c[2], c[1] - c[2]], [c[0] + c[2], c[1] + c[2]]]); });
    return rings.length ? vak(rings) : null;
  }
  function plaatsVak(p) { var v = vlakVan(p); if (v) return v.bbox; if (p.vorm) return vormVak(p.vorm); return null; }

  // ---------------------------------------------------------------- voortgang (alleen in deze browser)
  var KEY = "artgames.topo.v1", ALLES = {};
  try { ALLES = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { ALLES = {}; }
  function spelerId() { try { var s = window.AG && AG.spelers().filter(function (x) { return x.actief; })[0]; return s ? s.id : "gast"; } catch (e) { return "gast"; } }
  function S() { var id = spelerId(); return ALLES[id] || (ALLES[id] = { b: {}, st: [], laatste: {}, dag: {} }); }
  function bewaar() { try { localStorage.setItem(KEY, JSON.stringify(ALLES)); } catch (e) {} }
  function B(id) { return S().b[id]; }
  function gekend(id) { var b = B(id); if (!b || b.r < 2) return false; var d = {}; (b.d || []).forEach(function (x) { d[x] = 1; }); return Object.keys(d).length >= 2; }
  function stapVan(id) { var b = B(id); return !b ? 0 : gekend(id) ? 2 : 1; }
  function vervaagd(id) { var b = B(id); return gekend(id) && b.t && Date.now() - b.t > 7 * 864e5; }
  function registreer(p, goed) {
    var s = S(), b = s.b[p.id] || (s.b[p.id] = { r: 0, g: 0, f: 0 }), was = gekend(p.id);
    if (goed) { b.r++; b.g++; var d = dag(); b.d = b.d || []; if (b.d[b.d.length - 1] !== d) b.d.push(d); b.d = b.d.slice(-5); }
    else { b.r = 0; b.f++; }
    b.t = Date.now(); bewaar();
    return !was && gekend(p.id);
  }
  function herkend(p, goed) { var s = S(), b = s.b[p.id] || (s.b[p.id] = { r: 0, g: 0, f: 0 }); if (goed) b.h = 1; b.t = Date.now(); bewaar(); }
  function heeftStempel(e) { return S().st.indexOf(GID + "/" + e.id) >= 0; }
  function geefStempel(e) { var s = S(); if (!heeftStempel(e)) { s.st.push(GID + "/" + e.id); bewaar(); } }
  function plaatsenIn(e) { var m = {}; G.plaatsen.forEach(function (p) { m[p.id] = p; }); return e.plaatsen.map(function (id) { return m[id]; }).filter(Boolean); }
  function speelbaar(e) { return true; }
  function etappeStap(e) {
    if (heeftStempel(e)) return "klaar";
    if (e.spel) { var r = rondes(e); return r === 0 ? "leren" : r === 1 ? "oefenen" : "proef"; }
    if (e.herhaling) return "proef";
    var ps = plaatsenIn(e);
    if (ps.some(function (p) { return !B(p.id); })) return "leren";
    if (ps.some(function (p) { return (B(p.id).r || 0) < 1; })) return "oefenen";
    return "proef";
  }
  var STAPNR = { leren: 1, oefenen: 2, proef: 3, klaar: 3 }, STAPNAAM = { leren: "Leren", oefenen: "Oefenen", proef: "Meesterproef", klaar: "Klaar" };
  function voortgang(e) {
    if (heeftStempel(e)) return 1;
    if (e.spel) return rondes(e) / 3;
    var ps = plaatsenIn(e); if (!ps.length) return 0;
    var som = ps.reduce(function (t, p) { var b = B(p.id); return t + (!b ? 0 : gekend(p.id) ? 1 : b.r >= 1 ? 0.6 : 0.25); }, 0);
    return Math.min(0.95, som / ps.length);
  }
  function reis() { return (G.etappes || []).filter(speelbaar); }
  function volgendeEtappe() {
    var id = S().laatste[GID], e = reis().filter(function (x) { return x.id === id; })[0];
    if (e && !heeftStempel(e)) return e;
    return reis().filter(function (x) { return !heeftStempel(x); })[0] || null;
  }
  function kies(e) { S().laatste[GID] = e.id; bewaar(); }
  function oefenvragen(e) {
    var ps = schud(plaatsenIn(e));
    ps.sort(function (a, b) {
      var A = B(a.id) || {}, Bb = B(b.id) || {};
      if (((A.r || 0) >= 1) !== ((Bb.r || 0) >= 1)) return (A.r || 0) >= 1 ? 1 : -1;
      return (Bb.f || 0) - (A.f || 0);
    });
    return schud(ps.slice(0, 10));
  }
  function proefvragen(e) { var ps = schud(plaatsenIn(e)); return ps.length <= 12 ? ps : ps.slice(0, 15); }
  function vrijVragen() {
    var niet = G.plaatsen.filter(function (p) { return !gekend(p.id); }).sort(function (a, b) { return ((B(b.id) || {}).f || 0) - ((B(a.id) || {}).f || 0); });
    var wel = schud(G.plaatsen.filter(function (p) { return gekend(p.id); }));
    var nieuw = niet.slice(0, 10 - Math.min(2, wel.length));
    return schud(nieuw.concat(wel.slice(0, 10 - nieuw.length)));
  }
  function geoefend() { return G.plaatsen.filter(function (p) { return !!B(p.id); }); }
  function dagelijksKlaar() { return geoefend().length >= 3 && S().dag[GID] !== dag(); }
  function dagelijkseVragen() {
    function t(p) { return (B(p.id) || {}).t || 0; }
    var g = geoefend(), uit = [];
    var lijst = g.filter(function (p) { return vervaagd(p.id); }).sort(function (a, b) { return t(a) - t(b); })
      .concat(g.filter(function (p) { return stapVan(p.id) === 1; }).sort(function (a, b) { return t(a) - t(b); }))
      .concat(g.filter(function (p) { return stapVan(p.id) === 2 && !vervaagd(p.id); }).sort(function (a, b) { return t(a) - t(b); }));
    lijst.forEach(function (p) { if (uit.length < 5 && uit.indexOf(p) < 0) uit.push(p); });
    return schud(uit);
  }
  /** Vlakken in kleur (gekend) en pastel (bezig), voor de kaart. */
  function kaartSets() {
    var gek = {}, bez = {}, licht = {};
    G.plaatsen.forEach(function (p) {
      var s = stapVan(p.id); if (!s) return;
      var id = p.vlak || (p.kaart === "caribisch" ? p.id : null);
      if (id) { if (s === 2) { gek[id] = 1; if (p.vlak) licht[p.vlak] = 1; } else bez[id] = 1; }
    });
    return { gekend: gek, bezig: bez, lichten: licht };
  }

  // ---------------------------------------------------------------- voorlezen (alleen stemmen op het apparaat zelf)
  var stem = null;
  function zoekStem() {
    if (!("speechSynthesis" in window)) return;
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^nl/i.test(v.lang) && v.localService; });
    stem = vs[0] || null;
  }
  if ("speechSynthesis" in window) { zoekStem(); speechSynthesis.onvoiceschanged = zoekStem; }
  function zeg(t) {
    if (!stem) return;
    try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(t); u.voice = stem; u.lang = stem.lang; u.rate = 0.95; speechSynthesis.speak(u); } catch (e) {}
  }

  /** Na de opbouw van de pagina tekenen (ook als de browser het tabblad even niet tekent). */
  function laterTekenen(f) { setTimeout(f, 0); }

  // ---------------------------------------------------------------- de kaart tekenen
  /**
   * Een kaart in kleistijl als SVG, met zoomen (knoppen, scrollwiel, knijpen) en slepen.
   * o: { kaart, kader, sets(), opTik(q), overlay(view) → svg, html(view) → html, namen, stippen }
   */
  function KaartView(houder, o) {
    var self = this;
    this.o = o; this.zoom = 1; this.pan = [0, 0];
    this.box = el("div", "tk");
    this.svg = document.createElementNS(NS, "svg"); this.svg.setAttribute("class", "tk-svg"); this.svg.setAttribute("aria-hidden", "true");
    this.laag = el("div", "tk-laag");
    this.knoppen = el("div", "tk-zoom",
      '<button type="button" data-z="1" aria-label="Inzoomen">+</button><button type="button" data-z="-1" aria-label="Uitzoomen">−</button><button type="button" data-z="0" aria-label="Hele kaart" hidden>⤢</button>');
    this.box.appendChild(this.svg); this.box.appendChild(this.laag); this.box.appendChild(this.knoppen);
    houder.appendChild(this.box);
    this.knoppen.addEventListener("click", function (ev) {
      var z = ev.target.getAttribute("data-z"); if (z == null) return;
      if (z === "0") self.heel(); else self.zetZoom(self.zoom * (z === "1" ? 1.6 : 1 / 1.6));
    });
    // Slepen, knijpen en tikken met pointer events
    var wijzers = {}, start = null, bewogen = false, knijp = null;
    this.svg.addEventListener("pointerdown", function (ev) {
      try { self.svg.setPointerCapture(ev.pointerId); } catch (e) {}
      if (self.o.spoor) { self.trekt = true; self.o.spoor.start(self.naarKaart(ev.clientX, ev.clientY)); return; }
      wijzers[ev.pointerId] = [ev.clientX, ev.clientY];
      var ids = Object.keys(wijzers);
      if (ids.length === 1) { start = { x: ev.clientX, y: ev.clientY, pan: self.pan.slice() }; bewogen = false; }
      if (ids.length === 2) { var a = wijzers[ids[0]], b = wijzers[ids[1]]; knijp = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: self.zoom }; bewogen = true; }
    });
    this.svg.addEventListener("pointermove", function (ev) {
      if (self.trekt) { self.o.spoor.beweeg(self.naarKaart(ev.clientX, ev.clientY)); return; }
      if (!wijzers[ev.pointerId]) return;
      wijzers[ev.pointerId] = [ev.clientX, ev.clientY];
      var ids = Object.keys(wijzers);
      if (ids.length === 2 && knijp) {
        var a = wijzers[ids[0]], b = wijzers[ids[1]];
        self.zetZoom(knijp.zoom * Math.hypot(a[0] - b[0], a[1] - b[1]) / knijp.d); return;
      }
      if (start && (Math.abs(ev.clientX - start.x) > 6 || Math.abs(ev.clientY - start.y) > 6)) bewogen = true;
      if (start && bewogen && self.zoom > 1.01) {
        var u = self.eenheid();
        self.pan = [start.pan[0] - (ev.clientX - start.x) * u, start.pan[1] - (ev.clientY - start.y) * u];
        self.teken();
      }
    });
    function los(ev) {
      if (self.trekt) { self.trekt = false; self.o.spoor.einde(); return; }
      var was = wijzers[ev.pointerId]; delete wijzers[ev.pointerId];
      if (Object.keys(wijzers).length < 2) knijp = null;
      if (!was) return;
      if (!bewogen && start && Object.keys(wijzers).length === 0 && self.o.opTik) self.o.opTik(self.naarKaart(ev.clientX, ev.clientY));
      if (Object.keys(wijzers).length === 0) start = null;
    }
    this.svg.addEventListener("pointerup", los);
    this.svg.addEventListener("pointercancel", function (ev) { delete wijzers[ev.pointerId]; knijp = null; start = null; });
    this.svg.addEventListener("wheel", function (ev) {
      if (!ev.ctrlKey && !ev.metaKey && Math.abs(ev.deltaY) < 4) return;
      ev.preventDefault(); self.zetZoom(self.zoom * (ev.deltaY < 0 ? 1.15 : 1 / 1.15));
    }, { passive: false });
    this.ro = new ResizeObserver(function () { self.teken(); }); this.ro.observe(this.box);
  }
  KaartView.prototype.maxZoom = function () { return this.o.kaart.naam === "wereld" ? 10 : 6; };
  KaartView.prototype.zetZoom = function (z) {
    this.zoom = Math.max(1, Math.min(this.maxZoom(), z));
    if (this.zoom <= 1.01) this.pan = [0, 0];
    this.teken();
  };
  KaartView.prototype.heel = function () { this.zoom = 1; this.pan = [0, 0]; this.teken(); };
  KaartView.prototype.kader = function () { return this.o.kader || this.o.kaart.kader; };
  /** Het zichtbare stuk kaart (viewBox), passend in het vak. */
  KaartView.prototype.beeld = function () {
    var W = this.box.clientWidth || 300, H = this.box.clientHeight || 300, k = this.kader();
    var s = Math.min(W / k[2], H / k[3]) * this.zoom, w = W / s, h = H / s;
    var cx = k[0] + k[2] / 2 + this.pan[0], cy = k[1] + k[3] / 2 + this.pan[1];
    return [cx - w / 2, cy - h / 2, w, h, s];
  };
  /** Kaarteenheden per schermpixel. */
  KaartView.prototype.eenheid = function () { return 1 / this.beeld()[4]; };
  /** Schaal bij zoom 1 (pixels per kaarteenheid). */
  KaartView.prototype.basisSchaal = function () { var W = this.box.clientWidth || 300, H = this.box.clientHeight || 300, k = this.kader(); return Math.min(W / k[2], H / k[3]) * this.zoom; };
  KaartView.prototype.naarKaart = function (cx, cy) {
    var r = this.box.getBoundingClientRect(), b = this.beeld();
    return [b[0] + (cx - r.left) / b[4], b[1] + (cy - r.top) / b[4]];
  };
  KaartView.prototype.naarScherm = function (q) { var b = this.beeld(); return [(q[0] - b[0]) * b[4], (q[1] - b[1]) * b[4]]; };
  KaartView.prototype.focus = function (q, z) {
    this.zoom = Math.max(1, Math.min(this.maxZoom(), z));
    var k = this.kader(); this.pan = [q[0] - (k[0] + k[2] / 2), q[1] - (k[1] + k[3] / 2)];
    this.teken();
  };
  /** De vaste delen van de kaart: één keer opbouwen, daarna alleen kleuren en beeld bijwerken. */
  KaartView.prototype.bouw = function () {
    var k = this.o.kaart, s = [];
    s.push('<defs><filter id="tk-blur" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="3"/></filter>' +
      '<filter id="tk-schaduw" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#0a4a64" flood-opacity=".18"/></filter>' +
      '<clipPath id="tk-land"><path d="' + k.land + '"/></clipPath></defs>');
    s.push('<g class="tk-panelen"></g>');
    k.buurlanden.forEach(function (v) { s.push('<path d="' + v.d + '" fill="' + K.buurland + '" fill-rule="evenodd" stroke="rgba(255,255,255,.7)" stroke-width="' + (k.fijn ? 0.6 : 1.5) + '" vector-effect="non-scaling-stroke"/>'); });
    k.zee.forEach(function (v) { if (v.id === "waddenzee") s.push('<path d="' + v.d + '" fill="' + K.wad + '" fill-rule="evenodd"/>'); });
    s.push('<g class="tk-namen"></g>');
    // Branding langs de kust (op de fijne wereldkaart zonder vervaging: dat is te zwaar)
    s.push('<path class="tk-surf" d="' + k.land + '" fill="none" stroke="rgba(255,255,255,' + (k.fijn ? ".45" : ".55") + ')" stroke-linejoin="round" vector-effect="non-scaling-stroke"' + (k.fijn ? "" : ' filter="url(#tk-blur)"') + "/>");
    // Eerst alle zijkanten, dan alle bovenkanten: één stuk klei
    s.push('<g class="tk-zij"' + (k.fijn ? "" : ' filter="url(#tk-schaduw)"') + ">");
    k.provincies.forEach(function (v) { s.push('<path data-id="' + v.id + '" d="' + v.dikD + '" fill-rule="evenodd"/>'); });
    s.push('</g><g class="tk-zijdun">');
    k.provincies.forEach(function (v) { if (v.dunD) s.push('<path data-id="' + v.id + '" d="' + v.dunD + '" fill-rule="evenodd"/>'); });
    s.push('</g><g class="tk-boven">');
    k.provincies.forEach(function (v) { s.push('<path data-id="' + v.id + '" d="' + v.dikD + '" fill-rule="evenodd" stroke="#fff" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'); });
    k.provincies.forEach(function (v) { if (v.dunD) s.push('<path data-dun="' + v.id + '" d="' + v.dunD + '" fill-rule="evenodd" stroke="#fff" stroke-width="1" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'); });
    s.push('</g><g class="tk-op"></g>');
    k.water.forEach(function (v) { s.push('<path d="' + v.d + '" fill-rule="evenodd" fill="' + K.water + '" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>'); });
    if (k.rivieren) {
      s.push('<path class="tk-riv" d="' + k.rivieren + '" fill="none" stroke="' + K.rivier + '" stroke-opacity=".35" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>');
      s.push('<g clip-path="url(#tk-land)"><path class="tk-riv2" d="' + k.rivieren + '" fill="none" stroke="#fff" stroke-opacity=".9" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' +
        '<path class="tk-riv" d="' + k.rivieren + '" fill="none" stroke="' + K.rivier + '" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>');
    }
    if (k.graden) s.push('<path d="' + k.graden + '" fill="none" stroke="' + K.inkt + '" stroke-opacity=".35" stroke-width="1.5" stroke-dasharray="5 5" vector-effect="non-scaling-stroke"/>');
    s.push('<g class="tk-lampen"></g><g class="tk-overlay"></g>');
    this.svg.innerHTML = s.join("");
    var self = this;
    this.zij = {}; this.boven = {};
    this.svg.querySelectorAll(".tk-zij path").forEach(function (p) { self.zij[p.getAttribute("data-id")] = p; });
    this.zijdun = {}; this.bovendun = {};
    this.svg.querySelectorAll(".tk-boven path[data-id]").forEach(function (p) { self.boven[p.getAttribute("data-id")] = p; });
    this.svg.querySelectorAll(".tk-boven path[data-dun]").forEach(function (p) { self.bovendun[p.getAttribute("data-dun")] = p; });
    this.svg.querySelectorAll(".tk-zijdun path").forEach(function (p) { self.zijdun[p.getAttribute("data-id")] = p; });
    this.q = function (c) { return self.svg.querySelector(c); };
    this.gebouwd = true;
    this.kleuren = {};
  };
  KaartView.prototype.teken = function () {
    if (!this.box.clientWidth) return;
    if (!this.gebouwd) this.bouw();
    var o = this.o, k = o.kaart, b = this.beeld(), u = 1 / b[4], self = this;
    this.svg.setAttribute("viewBox", b.slice(0, 4).join(" "));
    var sets = o.sets ? o.sets() : { gekend: {}, bezig: {}, lichten: {}, opgetild: {} };
    var opgetild = sets.opgetild || {};
    var diepte = (k.fijn ? Math.max(1.2, 2.2 * Math.min(this.zoom, 2.5)) : Math.max(4, 7 * Math.min(this.zoom, 1.6))) * u;
    var rand = k.fijn ? Math.min(2, 0.6 + 0.25 * this.zoom) : 2.5;
    var fs = this.svg.querySelectorAll("filter");
    fs[0].firstChild.setAttribute("stdDeviation", 3 * u);
    fs[1].firstChild.setAttribute("dy", 5 * u); fs[1].firstChild.setAttribute("stdDeviation", 5 * u);
    // Losse vakken (Caribisch Nederland) en namen: klein, dus gewoon opnieuw
    this.q(".tk-panelen").innerHTML = k.panelen.map(function (p) {
      return '<rect x="' + (p[0] + 4) + '" y="' + (p[1] + 4) + '" width="' + (p[2] - 8) + '" height="' + (p[3] - 8) + '" rx="' + 18 * u + '" fill="none" stroke="rgba(255,255,255,.8)" stroke-width="2" stroke-dasharray="8 6" vector-effect="non-scaling-stroke"/>' +
        (k.naam === "vs" ? "" : '<text x="' + (p[0] + p[2] / 2) + '" y="' + (p[1] - 10 * u) + '" text-anchor="middle" font-size="' + 12 * u + '" font-weight="800" fill="' + K.inkt + '" fill-opacity=".55">' + esc(p[4]) + "</text>");  // bij de VS is de naam het antwoord
    }).join("");
    this.q(".tk-namen").innerHTML = o.namen && k.naam === "nederland" ?
      '<text x="748" y="1075" font-size="' + 12 * u + '" font-weight="900" letter-spacing="' + 1.5 * u + '" fill="' + K.inkt + '" fill-opacity=".28">DUITSLAND</text>' +
      '<text x="390" y="1050" text-anchor="middle" font-size="' + 12 * u + '" font-weight="900" letter-spacing="' + 1.5 * u + '" fill="' + K.inkt + '" fill-opacity=".28">BELGIË</text>' +
      '<text x="150" y="330" text-anchor="middle" font-size="' + 17 * u + '" font-style="italic" font-family="Georgia,serif" fill="#fff" fill-opacity=".9">Noordzee</text>' : "";
    this.q(".tk-surf").setAttribute("stroke-width", k.fijn ? Math.min(6, Math.max(3, 6 * b[4])) : Math.max(8, 12 * b[4]));
    this.q(".tk-zij").setAttribute("transform", "translate(0 " + diepte + ")");
    this.q(".tk-zijdun").setAttribute("transform", "translate(0 " + Math.min(diepte, 1.5 * u) + ")");
    // Alleen kleuren aanpassen die veranderd zijn
    k.provincies.forEach(function (v) {
      var c = kleurVan(v), vlak = sets.gekend[v.id] ? c : sets.bezig[v.id] ? pastel(c) : K.mist;
      if (self.kleuren[v.id] !== vlak) {
        self.kleuren[v.id] = vlak;
        self.boven[v.id].setAttribute("fill", vlak);
        self.zij[v.id].setAttribute("fill", donker(vlak, sets.gekend[v.id] ? 0.72 : 0.84));
        if (self.bovendun[v.id]) self.bovendun[v.id].setAttribute("fill", vlak);
        if (self.zijdun[v.id]) self.zijdun[v.id].setAttribute("fill", donker(vlak, sets.gekend[v.id] ? 0.72 : 0.84));
      }
    });
    if (this.rand !== rand) { this.rand = rand; k.provincies.forEach(function (v) { self.boven[v.id].setAttribute("stroke-width", rand); }); }
    this.q(".tk-op").innerHTML = Object.keys(opgetild).filter(function (id) { return k.byId[id]; }).map(function (id) {
      var v = k.byId[id], c = self.kleuren[id] || K.mist;
      return '<g transform="translate(0 ' + -10 * u + ')"><path d="' + v.d + '" fill-rule="evenodd" transform="translate(0 ' + diepte + ')" fill="' + donker(c, 0.75) + '"/><path d="' + v.d + '" fill-rule="evenodd" fill="' + c + '" stroke="#fff" stroke-width="' + rand + '" vector-effect="non-scaling-stroke"/></g>';
    }).join("");
    if (k.rivieren) {
      var dikte = k.fijn ? Math.min(4, Math.max(1.5, 2 * b[4])) : Math.max(2, 3 * b[4]);
      this.svg.querySelectorAll(".tk-riv").forEach(function (p) { p.setAttribute("stroke-width", dikte); });
      this.q(".tk-riv2").setAttribute("stroke-width", dikte + 3);
    }
    // Lampjes van hoofdsteden waarvan je de provincie of het land kent
    this.q(".tk-lampen").innerHTML = G.plaatsen.filter(function (p) { return p.provincie && sets.lichten[p.provincie] && p.x != null && kaartVan(p) === k; }).map(function (p) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + 12 * u + '" fill="' + K.licht + '" fill-opacity=".45"/><circle cx="' + p.x + '" cy="' + p.y + '" r="' + 5.5 * u + '" fill="' + K.licht + '"/><circle cx="' + p.x + '" cy="' + p.y + '" r="' + 2.5 * u + '" fill="#fff"/>';
    }).join("");
    this.q(".tk-overlay").innerHTML = o.overlay ? o.overlay(this) : "";
    this.laag.innerHTML = o.html ? o.html(this) : "";
    this.knoppen.querySelector('[data-z="0"]').hidden = this.zoom <= 1.01;
  };

  /** Laat een plaats oplichten: rand om een vlak, vorm gekleurd, ring om een punt. */
  function aanwijzing(p, view, kleur) {
    kleur = kleur || K.geel; var u = view.eenheid(), v = vlakVan(p);
    if (v) return '<path d="' + v.d + '" transform="translate(0 ' + -10 * u + ')" fill="none" stroke="' + kleur + '" stroke-width="5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
    if (p.vorm) {
      var vlak = (p.vorm.vlakken || []).concat(p.vorm.gaten || []).map(function (r) { return padVan([r]); }).join("") + (p.vorm.cirkels || []).map(cirkelPad).join(""), lijn = lijnPad(p.vorm.lijnen);
      return (vlak ? '<path d="' + vlak + '"' + (p.vorm.gaten ? ' fill-rule="evenodd"' : "") + ' fill="' + kleur + '" fill-opacity=".6" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>' : "") +
        (lijn ? '<path d="' + lijn + '" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/><path d="' + lijn + '" fill="none" stroke="' + kleur + '" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>' : "");
    }
    var q = punt(p); if (!q) return "";
    return ping(q, u, kleur) + '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + 8 * u + '" fill="' + kleur + '" stroke="#fff" stroke-width="3" vector-effect="non-scaling-stroke"/>';
  }
  function ping(q, u, kleur) {
    return '<circle cx="' + q[0] + '" cy="' + q[1] + '" r="' + 9 * u + '" fill="none" stroke="' + (kleur || "#fff") + '" stroke-width="4" vector-effect="non-scaling-stroke">' +
      '<animate attributeName="r" from="' + 9 * u + '" to="' + 36 * u + '" dur="1.3s" repeatCount="indefinite"/><animate attributeName="stroke-opacity" from=".9" to="0" dur="1.3s" repeatCount="indefinite"/></circle>';
  }
  function label(view, q, tekst, dy) { var sch = view.naarScherm(q); return '<span class="tk-label" style="left:' + sch[0] + "px;top:" + (sch[1] + (dy || -34)) + 'px">' + esc(tekst) + "</span>"; }

  /** Op Europa en de wereld inzoomen op een plaats (met genoeg omgeving). */
  function focusVoor(p, view) {
    if (!kaartVan(p).groot) return null;
    var b = plaatsVak(p), q = b ? [b[0] + b[2] / 2, b[1] + b[3] / 2] : anker(p); if (!q) return null;
    var groot = b ? Math.max(b[2], b[3]) : 0;
    if (p.beeld) {
      if (!b) return null;
      var op = groot * view.basisSchaal() / view.zoom; if (op >= 30) return null;
      return [q, Math.min(4, 40 / Math.max(op, 1))];
    }
    var wereld = p.kaart === "wereld";
    var z = groot > 0 ? Math.min(wereld ? 6 : 3, Math.max(1, (wereld ? 220 : 260) / groot)) : (wereld ? 3 : 2.5);
    return z > 1.05 ? [q, z] : null;
  }

  // ---------------------------------------------------------------- spelscherm
  var scherm = null;
  function openScherm() {
    sluitScherm();
    scherm = el("div", "ts"); scherm.setAttribute("role", "dialog"); scherm.setAttribute("aria-modal", "true");
    document.body.appendChild(scherm); document.body.classList.add("ts-open");
    document.addEventListener("keydown", esc_);
    return scherm;
  }
  function esc_(ev) { if (ev.key === "Escape") sluitScherm(); }
  function sluitScherm() {
    if (!scherm) return;
    scherm.remove(); scherm = null; document.body.classList.remove("ts-open"); document.removeEventListener("keydown", esc_);
    try { speechSynthesis.cancel(); } catch (e) {}
    tekenThuis();
  }
  function balk(index, totaal, rechts) {
    return '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-bar"><span style="width:' +
      Math.max(4, 100 * index / Math.max(totaal, 1)) + '%"></span></div><b>' + rechts + "</b></div>";
  }

  /** "Wat is dit?": een plek licht op, kies uit drie namen. */
  function watIsDit(e) {
    var vragen = schud(plaatsenIn(e)), i = 0, gekozen = null, fout = {}, keuzes = [];
    var s = openScherm(), view = null;
    function maakKeuzes(v) {
      var et = plaatsenIn(e), uit = [];
      function neem(pool) { schud(pool).forEach(function (p) { if (uit.length < 2 && p.naam !== v.naam && !uit.some(function (x) { return x.naam === p.naam; })) uit.push(p); }); }
      neem(et.filter(function (p) { return klasse(p.soort) === klasse(v.soort); })); neem(G.plaatsen.filter(function (p) { return klasse(p.soort) === klasse(v.soort); })); neem(et); neem(G.plaatsen);
      return schud(uit.concat([v]));
    }
    function teken() {
      var v = vragen[i];
      if (!v) {
        if (view) view.ro.disconnect();
        s.innerHTML = '<div class="ts-eind"><div class="ts-groot">' + e.icoon + '</div><h2>Je hebt ze allemaal gezien!</h2><p>Nu ga je ze zelf aanwijzen op de kaart.</p>' +
          '<button type="button" class="ts-knop geel" data-a="verder">Verder: oefenen →</button><button type="button" class="ts-link" data-a="sluit">Terug naar de kaart</button></div>';
        if (window.AG && AG.resultaat) AG.resultaat({ deel: e.titel, tekst: "Leren gedaan" });
        return;
      }
      if (!keuzes.length) keuzes = maakKeuzes(v);
      if (!s.querySelector(".ts-kaart")) { s.innerHTML = '<div class="ts-a"></div><div class="ts-kaart"></div><div class="ts-b"></div>'; view = null; }
      s.querySelector(".ts-a").innerHTML = balk(i, vragen.length, e.icoon + " Leren") + '<h2 class="ts-vraag">' + esc(WELKE[v.soort] || "Wat is dit?") + "</h2>";
      s.querySelector(".ts-b").innerHTML = '<div class="ts-keuzes">' +
        keuzes.map(function (k) {
          var c = !gekozen ? "" : k.id === v.id ? " goed" : k.id === gekozen ? " fout" : " grijs";
          return '<button type="button" class="ts-keuze' + c + '" data-id="' + esc(k.id) + '"' + (gekozen ? " disabled" : "") + ">" + esc(k.naam) + (gekozen && k.id === v.id ? " ✓" : "") + "</button>";
        }).join("") + "</div>" + (gekozen ? '<button type="button" class="ts-knop wit" data-a="volgende">' + (i + 1 < vragen.length ? "Volgende" : "Klaar") + "</button>" : "");
      var kd = kaartVan(v), nieuw = !view || view.o.kaart !== kd || String(view.o.kader) !== String(v.beeld);
      if (nieuw) {
        if (view) { view.ro.disconnect(); s.querySelector(".ts-kaart").innerHTML = ""; }
        view = new KaartView(s.querySelector(".ts-kaart"), { kaart: kd, kader: v.beeld,
          sets: function () { var w = vragen[i], x = kaartSets(); x.opgetild = {}; if (w && w.vlak) x.opgetild[w.vlak] = 1; return x; },
          overlay: function (vw) { var w = vragen[i]; return w ? aanwijzing(w, vw, !gekozen ? K.geel : gekozen === w.id ? K.groen : "#fff") : ""; } });
      }
      if (gekozen) view.teken();
      else laterTekenen(function () { var f = focusVoor(v, view); if (f) view.focus(f[0], f[1]); else view.heel(); });
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      if (t.classList.contains("ts-x") || t.getAttribute("data-a") === "sluit") return sluitScherm();
      if (t.getAttribute("data-a") === "verder") { sluitScherm(); return waarLigt(oefenvragen(e), { etappe: e }); }
      if (t.getAttribute("data-a") === "volgende") { gekozen = null; keuzes = []; i++; return teken(); }
      var id = t.getAttribute("data-id"); if (!id || gekozen) return;
      var v = vragen[i], goed = id === v.id; gekozen = id;
      herkend(v, goed);
      if (!goed && !fout[v.id]) { fout[v.id] = 1; vragen.push(v); }
      zeg(v.naam); teken();
    });
    kies(e); teken();
  }

  /**
   * "Waar ligt…?": tik op de kaart. o: { etappe, proef, dagelijks }
   */
  // Gebieden zonder rand op de kaart (de Randstad naast Het Gooi): die zie je niet, dus een tik erin telt niet als "iets anders".
  var ONZICHTBAAR = { gebied: 1, natuurgebied: 1, gebergte: 1, woestijn: 1, schiereiland: 1, werelddeel: 1 };
  function waarLigt(vragen, o) {
    o = o || {};
    if (!vragen.length) return;
    var i = 0, uitkomst = null, tik = null, goedAantal = 0, erbij = 0, nuGekend = 0, opgetild = {};
    var s = openScherm(), view = null;
    // Bij een stad: alle steden van deze groep op dezelfde kaart staan als stip op de kaart,
    // zoals op een topokaart van school. Een tik telt voor de dichtstbijzijnde stip.
    var STIP_RAAK = 30, STIP_RUIMTE = 26;
    function stippen(v) {
      if (v.vlak || v.vorm || !punt(v)) return [];
      var alle = G.plaatsen.filter(function (x) { return x.kaart === v.kaart && klasse(x.soort) === klasse(v.soort) && !x.vlak && !x.vorm && punt(x); });
      return alle.some(function (x) { return x.id === v.id; }) ? alle : alle.concat([v]);
    }
    /** Liggen er steden vlak naast deze stad, dan zoomen we vooraf in op het midden van dat groepje. */
    function richt(v) {
      var ps = stippen(v), p = punt(v);
      if (ps.length < 2 || !p) return view.heel();
      var s1 = view.basisSchaal() / view.zoom, buren = ps.filter(function (x) { return x.id !== v.id; }).map(punt);
      var afst = function (a) { return Math.hypot(a[0] - p[0], a[1] - p[1]); };
      var kleinste = Math.min.apply(null, buren.map(afst));
      if (!(kleinste * s1 < STIP_RUIMTE)) return view.heel();
      var z = Math.min(view.maxZoom(), v.kaart ? 6 : 4, Math.max(1.6, STIP_RUIMTE / Math.max(kleinste * s1, 1)));
      var groepje = [p].concat(buren.filter(function (a) { return afst(a) * s1 * z < 70; }));
      view.focus([groepje.reduce(function (t, a) { return t + a[0]; }, 0) / groepje.length, groepje.reduce(function (t, a) { return t + a[1]; }, 0) / groepje.length], z);
    }
    function aanwijzingTekst(v) {
      if (kaartVan(v).groot) { if (v.soort === "lijn") return "Tik op de stippellijn"; if (v.soort === "werelddeel") return "Tik op het werelddeel"; return v.vlak ? "Tik op het land" : "Tik op de kaart"; }
      if (v.vlak) return "Tik op de provincie";
      return { rivier: "Tik ergens op het water", kanaal: "Tik ergens op het water", meer: "Tik in het water", zee: "Tik in het water", zeearm: "Tik in het water",
        eiland: "Tik op het land", polder: "Tik op het land", gebergte: "Tik op het gebergte", gebied: "Tik in het gebied", natuurgebied: "Tik in het gebied" }[v.soort] || "Tik op de plek op de kaart";
    }
    function teken() {
      var v = vragen[i];
      var rechts = (o.proef ? "🏅 " : o.dagelijks ? "☀️ " : "") + (i + 1) + "/" + vragen.length;
      var onder;
      if (!uitkomst) onder = '<p class="ts-hint">' + aanwijzingTekst(v) + (kaartVan(v).groot ? " · zoom in met + of knijp" : "") + "</p>";
      else {
        var titel, tekst, kl;
        if (uitkomst.goed) { kl = "goed"; titel = uitkomst.nuGekend ? (v.vlak ? "✨ " + v.naam + " komt uit de mist!" : "Goed zo! Deze ken je nu.") : "Goed zo!"; tekst = ""; }
        else if (uitkomst.bijna) { kl = "bijna"; titel = "Bijna!"; tekst = v.vorm || v.vlak ? "Net ernaast. Kijk wat er oplicht." : "Het ligt net iets verderop. Kijk waar de ring knippert."; }
        else { kl = "fout"; titel = uitkomst.getikt ? "Dat is " + uitkomst.getikt : "Net mis"; tekst = v.naam + (v.vorm || v.vlak ? " licht nu op." : " ligt waar de ring knippert."); }
        onder = '<div class="ts-paneel ' + kl + '"><div><b>' + esc(titel) + "</b>" + (tekst ? "<span>" + esc(tekst) + "</span>" : "") + '</div><button type="button" data-a="volgende">' + (i + 1 < vragen.length ? "Volgende" : "Klaar") + "</button></div>";
      }
      if (!s.querySelector(".ts-kaart")) { s.innerHTML = '<div class="ts-a"></div><div class="ts-kaart groot"></div><div class="ts-onder"></div>'; view = null; }
      s.querySelector(".ts-a").innerHTML = balk(i, vragen.length, rechts) +
        '<div class="ts-vraagkaart"><div><small>Waar ligt ' + esc(LIDWOORD[v.soort] || v.soort) + "</small><b>" + esc(v.naam) + "</b></div>" +
        (stem ? '<button type="button" class="ts-spk" data-a="spreek" aria-label="Lees de vraag voor">🔊</button>' : "") + "</div>";
      s.querySelector(".ts-onder").innerHTML = onder;
      var nieuw = !view || view.o.kaart !== kaartVan(v) || String(view.o.kader) !== String(v.beeld);
      if (nieuw) {
        if (view) { view.ro.disconnect(); s.querySelector(".ts-kaart").innerHTML = ""; }
        view = new KaartView(s.querySelector(".ts-kaart"), {
        kaart: kaartVan(v), kader: v.beeld, opTik: function (q) { if (!uitkomst) antwoord(vragen[i], q); },
        sets: function () { var x = kaartSets(); x.opgetild = opgetild; return x; },
        overlay: function (vw) {
          var v = vragen[i], u = vw.eenheid(), m = "";
          stippen(v).forEach(function (x) { var a = punt(x); m += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + 4.3 * u + '" fill="#fff" stroke="' + K.inkt + '" stroke-opacity=".75" stroke-width="' + 2.5 * u + '"/>'; });
          if (tik && uitkomst) m += '<circle cx="' + tik[0] + '" cy="' + tik[1] + '" r="' + 5 * u + '" fill="' + K.inkt + '" fill-opacity=".5"/>';
          if (uitkomst && v.vorm) m += aanwijzing(v, vw, uitkomst.goed ? K.groen : K.geel);
          if (uitkomst && !uitkomst.goed && !v.vorm) { var a = anker(v); if (a) m += v.vlak ? aanwijzing(v, vw, K.geel) : ping(a, u, "#fff"); }
          return m;
        },
        html: function (vw) {
          var v = vragen[i], a = anker(v); if (!uitkomst || !a) return "";
          return uitkomst.goed ? '<span class="tk-ster" style="left:' + vw.naarScherm(a)[0] + "px;top:" + (vw.naarScherm(a)[1] - 30) + 'px">⭐</span>' : label(vw, a, v.naam);
        }
      });
      }
      if (!uitkomst) laterTekenen(function () { richt(vragen[i]); });
      else if (nieuw) laterTekenen(function () { view.teken(); });
      else view.teken();
      if (uitkomst && !uitkomst.goed && kaartVan(v).groot) {
        var f = focusVoor(v, view), a = anker(v);
        if (!f && v.kaart === "europa" && a) f = [a, Math.max(view.zoom, isKlein(v) ? 3.5 : 2.2)];
        if (f) setTimeout(function () { view.focus(f[0], f[1]); }, 350);
      }
    }
    function antwoord(v, q) {
      tik = q;
      var goed = false, bijna = false, k = kaartVan(v), anderStip = null;
      // Alles gemeten op het scherm, zodat een vingertop overal even groot is.
      var sch = view.basisSchaal();
      if (v.vlak) {
        // Net over de grens telt ook; bij Luxemburg, Malta of Kosovo een vingertop ernaast.
        var op = provincieOp(k, q);
        goed = (op && op.id === v.vlak) || vlakAfstand(vlakVan(v), q) * sch <= (isKlein(v) ? 18 : 6);
      } else if (v.vorm) {
        // Binnen een vingertop is goed, als er niets van dezelfde soort dichterbij ligt (Waal of Maas).
        var d = vormAfstand(v.vorm, q) * sch;
        var ander = Math.min.apply(null, [Infinity].concat(G.plaatsen.filter(function (x) { return x.id !== v.id && x.kaart === v.kaart && klasse(x.soort) === klasse(v.soort) && x.vorm && !ONZICHTBAAR[x.soort]; }).map(function (x) { return vormAfstand(x.vorm, q) * sch; })));
        // Eilanden zijn smal: daar telt een hele vingertop ernaast.
        goed = d === 0 || (d <= (v.soort === "eiland" ? 30 : 22) && d < ander);
        bijna = !goed && d <= 50;
      } else if (punt(v)) {
        // Een tik telt voor de dichtstbijzijnde stip, als die binnen een vingertop ligt.
        var af = function (a) { return Math.hypot(a[0] - q[0], a[1] - q[1]) * sch; };
        var dichtste = null; stippen(v).forEach(function (x) { if (!dichtste || af(punt(x)) < af(punt(dichtste))) dichtste = x; });
        if (dichtste && af(punt(dichtste)) <= STIP_RAAK) {
          // Twee stippen bijna op elkaar (Keulen en Düsseldorf): een tik die ook bij deze stad hoort, telt.
          goed = dichtste.id === v.id || af(punt(v)) <= Math.min(STIP_RAAK, af(punt(dichtste)) + 8);
          if (!goed) anderStip = dichtste.naam;
        } else bijna = af(punt(v)) <= STIP_RAAK * 2.5;
      }
      var nooit = !((B(v.id) || {}).g), nu = registreer(v, goed);
      if (goed && nooit) erbij++; if (nu) nuGekend++;
      if (goed) { goedAantal++; if (v.vlak) opgetild[v.vlak] = 1; if (v.provincie && !v.vlak) opgetild[v.provincie] = 1; setTimeout(function () { opgetild = {}; if (view) view.teken(); }, 450); }
      var getikt = anderStip; if (!goed && v.vlak) { var w = provincieOp(k, q); getikt = w ? w.naam : null; }
      uitkomst = { goed: goed, bijna: bijna, getikt: getikt, nuGekend: nu };
      if (navigator.vibrate) try { navigator.vibrate(goed ? 15 : [10, 40, 10]); } catch (e) {}
      teken();
    }
    function einde() {
      var fouten = vragen.length - goedAantal, gehaald = o.proef && fouten <= 2;
      if (gehaald) geefStempel(o.etappe);
      if (o.dagelijks) { S().dag[GID] = dag(); bewaar(); }
      if (window.AG && AG.resultaat) AG.resultaat({ deel: o.etappe ? o.etappe.titel : o.dagelijks ? "Dagelijkse 5" : "Vrij spelen", procent: Math.round(100 * goedAantal / vragen.length), tekst: goedAantal + " van de " + vragen.length + " goed" });
      var emoji = gehaald ? "" : o.proef ? "💪" : goedAantal === vragen.length ? "🏆" : goedAantal * 2 >= vragen.length ? "⭐" : "🧭";
      var tekst = gehaald ? goedAantal + " van de " + vragen.length + " goed. De stempel van " + o.etappe.titel + " is binnen."
        : o.proef ? "Voor de stempel mag je hoogstens 2 foutjes maken. Probeer het nog eens!"
        : goedAantal === vragen.length ? "Alles goed, topograaf!" : goedAantal * 2 >= vragen.length ? "Goed bezig! Wat je nog niet kent komt straks terug." : "Elke ronde ken je meer. Wat lastig was, komt vanzelf terug.";
      if (view) view.ro.disconnect();
      s.innerHTML = '<div class="ts-eind">' + (gehaald ? stempel(o.etappe) + "<h2>Meesterproef gehaald!</h2>" : '<div class="ts-groot">' + emoji + "</div><h2>" + goedAantal + " van de " + vragen.length + " goed</h2>") +
        "<p>" + esc(tekst) + "</p>" +
        (erbij || nuGekend ? '<div class="ts-erbij">' + (erbij ? "⭐ +" + erbij + " " + (erbij === 1 ? "plaats" : "plaatsen") + " erbij vandaag<br>" : "") + (nuGekend ? "💡 " + nuGekend + " ken je nu helemaal" : "") + "</div>" : "") +
        (gehaald ? '<button type="button" class="ts-knop geel" data-a="sluit">Verder →</button>' : '<button type="button" class="ts-knop geel" data-a="opnieuw">' + (o.proef ? "Nog een keer" : "Nog een ronde") + '</button><button type="button" class="ts-link" data-a="sluit">Terug naar de kaart</button>') + "</div>";
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "spreek") return zeg("Waar ligt " + (LIDWOORD[vragen[i].soort] || "") + " " + vragen[i].naam + "?");
      if (a === "volgende") { uitkomst = null; tik = null; opgetild = {}; if (i + 1 < vragen.length) { i++; teken(); } else einde(); return; }
      if (a === "opnieuw") {
        var nieuw = o.dagelijks ? dagelijkseVragen() : o.etappe ? (o.proef ? proefvragen(o.etappe) : oefenvragen(o.etappe)) : vrijVragen();
        sluitScherm(); return waarLigt(nieuw, o);
      }
    });
    if (o.etappe) kies(o.etappe);
    teken();
  }

  function stempel(e) {
    return '<div class="stempel"><span>' + e.icoon + "</span><b>" + esc(e.titel) + "</b></div>";
  }

  // ================================================================ stap 2: meer spellen

  /** Afstand van een tik tot een plaats; 0 = raak. Een punt telt als raak binnen `marge`. */
  function afstandTot(p, q, marge) {
    var v = vlakVan(p); if (v) return vlakAfstand(v, q);
    if (p.vorm) return vormAfstand(p.vorm, q);
    var a = punt(p); return a ? Math.max(0, Math.hypot(a[0] - q[0], a[1] - q[1]) - marge) : Infinity;
  }
  /** Het vak om het grootste stuk van een land (zonder verre eilanden). */
  function hoofdVak(v) {
    var g = v.buiten.reduce(function (a, r) { return !a || opp(r) > opp(a) ? r : a; }, null);
    return g ? vak([g]) : v.bbox;
  }
  function samen(vakken, rand) {
    var x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    vakken.forEach(function (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[0] + b[2]); y1 = Math.max(y1, b[1] + b[3]); });
    rand = rand || 0;
    return [x0 - rand, y0 - rand, x1 - x0 + 2 * rand, y1 - y0 + 2 * rand];
  }
  function stempelKlaar(e, gehaald, regel) { return gehaald ? stempel(e) + "<h2>Meesterproef gehaald!</h2>" : '<div class="ts-groot">💪</div><h2>Bijna!</h2><p>' + esc(regel) + "</p>"; }
  function eindKnoppen(gehaald) {
    return gehaald ? '<button type="button" class="ts-knop geel" data-a="sluit">Verder →</button>'
      : '<button type="button" class="ts-knop geel" data-a="opnieuw">Nog een keer</button><button type="button" class="ts-link" data-a="sluit">Terug naar de kaart</button>';
  }
  function resultaatAG(e, goed, totaal) { if (window.AG && AG.resultaat) AG.resultaat({ deel: e.titel, procent: Math.round(100 * goed / Math.max(totaal, 1)), tekst: goed + " van de " + totaal + " goed" }); }

  /** Een zwevend stuk dat met de vinger of muis mee beweegt. */
  function sleep(ev, maak, los) {
    ev.preventDefault();
    var zweef = maak(); zweef.classList.add("ts-zweef"); document.body.appendChild(zweef);
    function zet(e) { zweef.style.left = e.clientX + "px"; zweef.style.top = (e.clientY - 34) + "px"; }
    zet(ev);
    function beweeg(e) { zet(e); }
    function stop(e) {
      window.removeEventListener("pointermove", beweeg); window.removeEventListener("pointerup", stop); window.removeEventListener("pointercancel", stop);
      zweef.remove(); los(e.type === "pointercancel" ? null : { x: e.clientX, y: e.clientY - 34 });
    }
    window.addEventListener("pointermove", beweeg); window.addEventListener("pointerup", stop); window.addEventListener("pointercancel", stop);
  }

  // ---------------------------------------------------------------- plakken (Lichten aan, Waddeneilanden, vlaggen)
  function plakSpel(e) {
    var ps = plaatsenIn(e), k = kaartVan(ps[0]), nl = k.naam === "nederland";
    var lichten = e.proef === "lichten", vlaggen = e.proef === "vlaggen";
    var geplakt = {}, fouten = 0, foutBij = {}, klaar = false, mis = "", avond = false;
    var stapel = schud(ps);
    var s = openScherm(), view = null;
    // Wat in beeld is: de eilanden van dichtbij, op Europa en de wereld de landen van de etappe.
    var kader = null;
    if (e.proef === "volgorde") { var b = samen(ps.map(plaatsVak).filter(Boolean)); kader = [b[0] - b[2] * 0.08, b[1] - b[3] * 0.4, b[2] * 1.16, b[3] * 2.2]; }
    else if (!nl) {
      var vakken = ps.map(function (p) { var v = vlakVan(p); if (v) { var h = hoofdVak(v); return h[2] > 300 ? null : h; } var a = punt(p); return a ? [a[0], a[1], 0, 0] : null; }).filter(Boolean);
      kader = samen(vakken, 20);
    }
    function etiket(p, groot) {
      if (p.vlag) return '<span class="ts-vlag' + (groot ? " groot" : "") + '" data-id="' + esc(p.id) + '" aria-label="Vlag van ' + esc(p.naam) + '">' + vlagImg(p) + "</span>";
      return '<span class="ts-etiket' + (p.provincie ? " lamp" : "") + '" data-id="' + esc(p.id) + '">' + (p.provincie ? "💡 " : "") + esc(p.naam) + "</span>";
    }
    function teken() {
      if (!s.querySelector(".ts-kaart")) {
        s.innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-titel"><b>' + (lichten ? "Lichten aan" : esc(e.titel)) +
          '</b><small>🏅 Meesterproef</small></div><b class="ts-teller"></b></div><div class="ts-kaart"></div><div class="ts-melding" hidden></div><div class="ts-bak"></div>';
        view = new KaartView(s.querySelector(".ts-kaart"), { kaart: k, kader: kader,
          sets: function () {
            var x = { gekend: {}, bezig: {}, lichten: {}, opgetild: {} };
            ps.forEach(function (p) { if (p.vlak) x.bezig[p.vlak] = 1; else if (p.kaart === "vs" && p.provincie) x.bezig[p.provincie] = 1; if (geplakt[p.id]) { if (p.vlak) x.gekend[p.vlak] = 1; if (p.provincie) x.lichten[p.provincie] = 1; } });
            return x;
          },
          html: function (vw) {
            return ps.filter(function (p) { return geplakt[p.id]; }).map(function (p) {
              var a = anker(p); if (!a) return ""; var sch = vw.naarScherm(a);
              return '<span class="tk-plak" style="left:' + sch[0] + "px;top:" + (sch[1] + (p.provincie ? 18 : 0)) + 'px">' + (p.vlag ? '<span class="ts-vlag">' + vlagImg(p) + "</span>" : esc(p.naam)) + "</span>";
            }).join("");
          } });
        view.knoppen.hidden = true;
      }
      s.querySelector(".ts-teller").textContent = Object.keys(geplakt).length + "/" + ps.length;
      var m = s.querySelector(".ts-melding"); m.hidden = !mis; m.textContent = mis;
      s.querySelector(".ts-kaart").classList.toggle("avond", avond);
      var bak = s.querySelector(".ts-bak");
      if (klaar) {
        var gehaald = fouten <= 2;
        bak.innerHTML = '<div class="ts-plakeind">' + (gehaald ? stempel(e) : "") + "<b>" + (gehaald ? (lichten ? "Alle lichten zijn aan!" : "Meesterproef gehaald!") : "Bijna! Hoogstens 2 keer mis voor de stempel") + "</b>" +
          (e.proef === "volgorde" ? "<p>Van west naar oost: <b>T</b>V <b>T</b>afel <b>O</b>p <b>S</b>choot → Texel, Vlieland, Terschelling, Ameland, Schiermonnikoog</p>" : "") +
          '<div class="ts-rij">' + (gehaald ? "" : '<button type="button" class="ts-knop wit" data-a="opnieuw">Opnieuw</button>') + '<button type="button" class="ts-knop geel" data-a="sluit">' + (gehaald ? "Verder →" : "Stoppen") + "</button></div></div>";
      } else {
        bak.innerHTML = '<p class="ts-hint">' + (lichten ? "Sleep elke naam naar de goede plek. Hoofdsteden worden lampjes!" : vlaggen ? "Sleep elke vlag naar het goede land." : "Sleep elke naam naar het goede eiland.") +
          '</p><div class="ts-etiketten">' + stapel.filter(function (p) { return !geplakt[p.id]; }).map(function (p) { return etiket(p); }).join("") + "</div>";
      }
      laterTekenen(function () { view.teken(); });
    }
    function laatLos(p, pos) {
      if (!pos) return;
      var r = view.box.getBoundingClientRect();
      if (pos.x < r.left || pos.x > r.right || pos.y < r.top || pos.y > r.bottom) return; // terug in het bakje
      var q = view.naarKaart(pos.x, pos.y), sch = view.beeld()[4];
      // Raak = binnen een vingertop (op het scherm), en niet dichter bij een andere plek.
      var marge = 14 / sch, raak = 22 / sch;
      var d = afstandTot(p, q, marge);
      var dichtste = Math.min.apply(null, [Infinity].concat(ps.filter(function (x) { return x.id !== p.id && klasse(x.soort) === klasse(p.soort); }).map(function (x) { return afstandTot(x, q, marge); })));
      // Een heel klein land (Luxemburg) is kleiner dan een vingertop: daar telt alleen de vingertop.
      if (d === 0 || (d <= raak && (isKlein(p) || d <= dichtste))) {
        registreer(p, !foutBij[p.id]); geplakt[p.id] = 1; mis = "";
        if (Object.keys(geplakt).length === ps.length) einde();
      } else {
        fouten++; if (!foutBij[p.id]) { foutBij[p.id] = 1; registreer(p, false); }
        var daar = ps.filter(function (x) { return x.id !== p.id && afstandTot(x, q, marge) === 0; })[0];
        // Zelfde naam (het land en de hoofdstad Luxemburg): zeg wat er ligt.
        mis = daar ? "Daar ligt " + (daar.naam === p.naam ? (LIDWOORD[daar.soort] || "") + " " : "") + daar.naam + ". Probeer nog eens!" : "Net mis. Probeer nog eens!";
        setTimeout(function () { if (mis) { mis = ""; if (s.parentNode) teken(); } }, 2200);
      }
      teken();
    }
    function einde() {
      klaar = true;
      if (fouten <= 2) geefStempel(e);
      resultaatAG(e, ps.length - Object.keys(foutBij).length, ps.length);
      if (lichten) { setTimeout(function () { avond = true; if (s.parentNode) teken(); }, 400); setTimeout(function () { avond = false; if (s.parentNode) teken(); }, 3400); }
    }
    s.addEventListener("pointerdown", function (ev) {
      var t = ev.target.closest(".ts-bak [data-id]"); if (!t || klaar) return;
      var p = ps.filter(function (x) { return x.id === t.getAttribute("data-id"); })[0];
      t.classList.add("weg");
      view.box.classList.add("sleept");  // tijdens het slepen: kijk door de namen heen
      sleep(ev, function () { var d = el("div", "", etiket(p, true)); return d.firstChild; }, function (pos) { view.box.classList.remove("sleept"); t.classList.remove("weg"); laatLos(p, pos); });
    });
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "opnieuw") { sluitScherm(); plakSpel(e); }
    });
    kies(e); teken();
  }

  // ---------------------------------------------------------------- puzzel (Nederland of Europa)
  function puzzel(e) {
    var k = groepKaart(), europa = k.naam === "europa";
    var buiten = { isl: 1, rus: 1, tur: 1, cyp: 1 }, vooraf = {};
    var kader = null;
    if (europa) {
      k.provincies.forEach(function (v) { if (buiten[v.id] || Math.max(v.bbox[2], v.bbox[3]) < 15) vooraf[v.id] = 1; });
      var b = samen(k.provincies.filter(function (v) { return !buiten[v.id]; }).map(hoofdVak));
      kader = [b[0] - b[2] * 0.03, b[1] - b[3] * 0.03, b[2] * 1.06, b[3] * 1.06];
    }
    var maxFout = europa ? 5 : 3;
    var volgorde = schud(k.provincies.filter(function (v) { return !vooraf[v.id]; })), geplaatst = {}, fouten = 0, foutBij = {}, begin = Date.now(), klaarNa = null;
    Object.keys(vooraf).forEach(function (id) { geplaatst[id] = 1; });
    var s = openScherm(), view = null;
    function plaatsVan(v) { return G.plaatsen.filter(function (p) { return p.vlak === v.id; })[0]; }
    function huidig() { return volgorde.filter(function (v) { return !geplaatst[v.id]; })[0]; }
    function stukSvg(v, breed, hoog) {
      var b = v.bbox, sch = Math.min(breed / b[2], hoog / b[3]);
      return '<svg width="' + b[2] * sch + '" height="' + b[3] * sch + '" viewBox="' + b.join(" ") + '" style="overflow:visible"><path d="' + v.d + '" fill-rule="evenodd" fill="' + donker(kleurVan(v), 0.72) + '" transform="translate(0 ' + 6 / sch + ')"/><path d="' + v.d +
        '" fill-rule="evenodd" fill="' + kleurVan(v) + '" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>';
    }
    function teken() {
      var gedaan = volgorde.length - volgorde.filter(function (v) { return !geplaatst[v.id]; }).length;
      if (!s.querySelector(".ts-kaart")) {
        s.innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-titel"><b>' + (europa ? "Puzzel Europa" : "Puzzel Nederland") +
          '</b></div><b class="ts-teller"></b></div><div class="ts-kaart"></div><div class="ts-bak puzzelbak"></div>';
        view = new KaartView(s.querySelector(".ts-kaart"), { kaart: k, kader: kader,
          sets: function () { return { gekend: geplaatst, bezig: {}, lichten: geplaatst, opgetild: {} }; },
          overlay: function () { return k.provincies.filter(function (v) { return !geplaatst[v.id]; }).map(function (v) { return '<path d="' + v.d + '" fill="none" stroke="#fff" stroke-opacity=".9" stroke-width="2" stroke-dasharray="6 5" vector-effect="non-scaling-stroke"/>'; }).join(""); } });
        view.knoppen.hidden = true;
      }
      s.querySelector(".ts-teller").textContent = gedaan + "/" + volgorde.length;
      var bak = s.querySelector(".ts-bak"), v = huidig();
      if (klaarNa != null) {
        var ok = !e || fouten <= maxFout;
        bak.innerHTML = '<div class="ts-plakeind">' + (e && ok ? stempel(e) : "") + "<b>" + (ok ? "Puzzel klaar! 🧩" : "Bijna! Hoogstens " + maxFout + " keer mis voor de stempel") + "</b><p>In " + Math.floor(klaarNa / 60) + ":" + ("0" + (klaarNa % 60)).slice(-2) + " · " +
          (fouten ? fouten + " keer mis" : "zonder foutjes") + '</p><div class="ts-rij"><button type="button" class="ts-knop wit" data-a="opnieuw">Nog een keer</button><button type="button" class="ts-knop geel" data-a="sluit">Terug naar de kaart</button></div></div>';
      } else if (v) {
        bak.innerHTML = '<p class="ts-hint">Sleep ' + esc((plaatsVan(v) || v).naam) + ' naar de goede plek</p><div class="ts-stuk" data-stuk="' + v.id + '">' + stukSvg(v, 260, 100) + "</div>";
      }
      laterTekenen(function () { view.teken(); });
    }
    s.addEventListener("pointerdown", function (ev) {
      var t = ev.target.closest("[data-stuk]"); if (!t) return;
      var v = k.byId[t.getAttribute("data-stuk")], sch = view.beeld()[4];
      var w = v.bbox[2] * sch, h = v.bbox[3] * sch;
      t.style.visibility = "hidden";
      sleep(ev, function () { var d = el("div", "ts-stuk-zweef", stukSvg(v, w, h)); d.style.width = w + "px"; d.style.height = h + "px"; return d; }, function (pos) {
        t.style.visibility = "";
        if (!pos) return;
        var r = view.box.getBoundingClientRect(), doel = view.naarScherm([v.bbox[0] + v.bbox[2] / 2, v.bbox[1] + v.bbox[3] / 2]);
        var dist = Math.hypot(pos.x - (r.left + doel[0]), pos.y - (r.top + doel[1]));
        var p = plaatsVan(v);
        if (dist < 38) {
          geplaatst[v.id] = 1; if (p) registreer(p, !foutBij[v.id]);
          if (!huidig()) {
            klaarNa = Math.round((Date.now() - begin) / 1000);
            if (e && fouten <= maxFout) geefStempel(e);
            if (e) resultaatAG(e, volgorde.length - Object.keys(foutBij).length, volgorde.length);
          }
        } else {
          fouten++; if (!foutBij[v.id]) { foutBij[v.id] = 1; if (p) registreer(p, false); }
          t.classList.remove("schud"); void t.offsetWidth; t.classList.add("schud");
        }
        teken();
      });
    });
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "opnieuw") { sluitScherm(); puzzel(e); }
    });
    if (e) kies(e);
    teken();
  }
  /** Het stuk vasthouden: het centrum van het stuk volgt de vinger. */
  // (de zwevende puzzelstukken worden in topo.css gecentreerd op de vinger)

  // ---------------------------------------------------------------- rivieren natrekken
  function rivierSpel(e) {
    var vragen = schud(plaatsenIn(e)), i = 0, spoor = [], uitkomst = null, fouten = 0;
    var s = openScherm(), view = null, k = KAARTEN.nederland;
    function isRivier() { return vragen[i] && vragen[i].soort === "rivier"; }
    function monsters(vorm) {
      var uit = [], kd = k.kader;
      (vorm.lijnen || []).forEach(function (l) {
        for (var j = 1; j < l.length; j++) {
          var a = l[j - 1], b = l[j], n = Math.max(1, Math.floor(Math.hypot(b[0] - a[0], b[1] - a[1]) / 8));
          for (var t = 0; t < n; t++) {
            var q = [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n];
            if (q[0] >= kd[0] && q[0] <= kd[0] + kd[2] && q[1] >= kd[1] && q[1] <= kd[1] + kd[3] && !k.buurlanden.some(function (v) { return inRingen(q, v.rings); })) uit.push(q);
          }
        }
      });
      return uit;
    }
    function score(vorm) {
      if (spoor.length < 5) return false;
      var m = monsters(vorm); if (!m.length) return false;
      var gedekt = m.filter(function (q) { return spoor.some(function (p) { return Math.hypot(p[0] - q[0], p[1] - q[1]) <= 32; }); }).length;
      var op = spoor.filter(function (p) { return vormAfstand(vorm, p) <= 12; }).length;
      return gedekt / m.length >= 0.5 && op / spoor.length >= 0.7;
    }
    function teken() {
      var v = vragen[i];
      if (!v) {
        if (view) view.ro.disconnect();
        var gehaald = fouten <= 2; if (gehaald) geefStempel(e);
        resultaatAG(e, vragen.length - fouten, vragen.length);
        s.innerHTML = '<div class="ts-eind">' + stempelKlaar(e, gehaald, "Voor de stempel mag je hoogstens 2 foutjes maken. Probeer het nog eens!") + "<p>" + (vragen.length - fouten) + " van de " + vragen.length + " goed</p>" + eindKnoppen(gehaald) + "</div>";
        return;
      }
      if (!s.querySelector(".ts-kaart")) {
        s.innerHTML = '<div class="ts-a"></div><div class="ts-kaart groot"></div><div class="ts-onder"></div>';
        view = new KaartView(s.querySelector(".ts-kaart"), { kaart: k, sets: function () { var x = {}; k.provincies.forEach(function (p) { x[p.id] = 1; }); return { gekend: {}, bezig: x, lichten: {}, opgetild: {} }; },
          spoor: {
            start: function (q) { if (uitkomst) return; spoor = [q]; view.teken(); },
            beweeg: function (q) { if (uitkomst) return; if (isRivier()) spoor.push(q); else spoor = [q]; view.teken(); },
            einde: function () { if (!uitkomst && spoor.length) beoordeel(); }
          },
          overlay: function (vw) {
            var w = vragen[i], m = "";
            if (uitkomst && w) m += aanwijzing(w, vw, uitkomst.goed ? "#3FA7D6" : K.geel);
            if (spoor.length > 1) m += '<path d="M' + spoor.map(function (q) { return q[0] + " " + q[1]; }).join("L") + '" fill="none" stroke="' + K.inkt + '" stroke-opacity=".55" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>';
            return m;
          } });
        view.knoppen.hidden = true;
      }
      s.querySelector(".ts-a").innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-bar"><span style="width:' + Math.max(4, 100 * i / vragen.length) + '%"></span></div><b>🏅 ' + (i + 1) + "/" + vragen.length + "</b></div>" +
        '<div class="ts-vraagkaart"><div><small>' + (v.soort === "rivier" ? "Trek met je vinger de rivier" : "Tik in " + (v.soort === "zee" ? "de zee" : "het meer")) + "</small><b>" + esc(v.naam) + "</b></div><span style=\"font-size:2rem\">" + (v.soort === "rivier" ? "〰️" : "💧") + "</span></div>";
      s.querySelector(".ts-onder").innerHTML = !uitkomst ? '<p class="ts-hint">' + (isRivier() ? "Begin waar de rivier Nederland in komt en volg hem" : "Tik in het water") + "</p>"
        : '<div class="ts-paneel ' + (uitkomst.goed ? "goed" : "fout") + '"><div><b>' + (uitkomst.goed ? (isRivier() ? "Het water stroomt! 🌊" : "Goed zo!") : "Net niet") + "</b><span>" + (uitkomst.goed ? "Dat is " + esc(v.naam) + "." : esc(v.naam) + " licht nu op.") +
          '</span></div><button type="button" data-a="volgende">' + (i + 1 < vragen.length ? "Volgende" : "Klaar") + "</button></div>";
      laterTekenen(function () { view.teken(); });
    }
    function beoordeel() {
      var v = vragen[i], goed;
      if (isRivier()) goed = score(v.vorm);
      else {
        // Een vingertop naast het water telt ook, behalve als je midden in ander water tikte.
        var q = spoor[spoor.length - 1], d = vormAfstand(v.vorm, q) * view.beeld()[4];
        goed = d === 0 || (d <= 14 && !vragen.some(function (x) { return x.id !== v.id && x.vorm && vormAfstand(x.vorm, q) === 0; }));
      }
      if (!goed) fouten++;
      registreer(v, goed); uitkomst = { goed: goed }; teken();
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "volgende") { spoor = []; uitkomst = null; i++; teken(); }
      if (a === "opnieuw") { sluitScherm(); rivierSpel(e); }
    });
    kies(e); teken();
  }

  // ---------------------------------------------------------------- kaartlezen (groep 3/4)
  var DORP = [
    ["huis", "het huis", "🏠", "⌂", "#C98B5B"], ["school", "de school", "🏫", "📖", "#3F7FD6"], ["kerk", "de kerk", "⛪", "🔔", "#8E6CC8"],
    ["ziekenhuis", "het ziekenhuis", "🏥", "✚", "#E0565B"], ["winkel", "de winkel", "🏪", "🛒", "#F08A3C"], ["station", "het station", "🚉", "🚆", "#E8B100"],
    ["bos", "het bos", "🌳", "🌲", "#3E9B4F"], ["speeltuin", "de speeltuin", "🛝", "🤸", "#EC6FA8"], ["vijver", "de vijver", "🦆", "💧", "#2BA8D8"],
    ["brandweer", "de brandweer", "🚒", "🔥", "#D9472B"], ["politie", "de politie", "🚓", "🛡️", "#284B8C"], ["restaurant", "het restaurant", "🍽️", "🍴", "#9C6B3E"],
    ["zwembad", "het zwembad", "🏊", "🏊", "#23B5B5"], ["voetbalveld", "het voetbalveld", "⚽", "⚽", "#4FAF5A"], ["haven", "de haven", "⛵", "⚓", "#1F6FA8"],
    ["parkeren", "de parkeerplaats", "🅿️", "P", "#2E6FD0"]
  ].map(function (d) { return { id: d[0], naam: d[1], emoji: d[2], teken: d[3], kleur: d[4], kaal: d[1].replace(/^(de|het) /, "").replace(/^./, function (c) { return c.toUpperCase(); }) }; });
  var KANT = {
    links: { dx: -1, dy: 0, woord: "links", knop: "Links", pijl: "←" }, rechts: { dx: 1, dy: 0, woord: "rechts", knop: "Rechts", pijl: "→" },
    boven: { dx: 0, dy: -1, woord: "boven", knop: "Boven", pijl: "↑" }, onder: { dx: 0, dy: 1, woord: "onder", knop: "Onder", pijl: "↓" },
    noord: { dx: 0, dy: -1, woord: "noorden", knop: "Noord", pijl: "↑" }, oost: { dx: 1, dy: 0, woord: "oosten", knop: "Oost", pijl: "→" },
    zuid: { dx: 0, dy: 1, woord: "zuiden", knop: "Zuid", pijl: "↓" }, west: { dx: -1, dy: 0, woord: "westen", knop: "West", pijl: "←" }
  };
  var WINDROOS = [KANT.noord, KANT.oost, KANT.zuid, KANT.west];
  function rondes(e) { return (S().rondes || {})[GID + "/" + e.id] || 0; }
  function rondeKlaar(e, stap, goed, totaal) {
    var st = S(); st.rondes = st.rondes || {}; var key = GID + "/" + e.id;
    st.rondes[key] = Math.max(st.rondes[key] || 0, Math.min(stap, 2)); bewaar();
    if (stap === 3 && totaal - goed <= (e.spel === "woonplaats" ? 1 : 2)) geefStempel(e);
    resultaatAG(e, goed, totaal);
  }
  function dorpRonde(spel, stap) {
    var ind = schud(DORP), aantal = stap === 1 ? 6 : stap === 2 ? 8 : 10, vragen = [], n = 0;
    function plek(d) { var i = ind.indexOf(d); return [i % 4, Math.floor(i / 4)]; }
    function op(x, y) { return x >= 0 && x < 4 && y >= 0 && y < 4 ? ind[y * 4 + x] : null; }
    function kies1(a) { return a[Math.floor(Math.random() * a.length)]; }
    while (vragen.length < aantal && n++ < 500) {
      var v = null, van = kies1(ind), p = plek(van);
      if (spel === "links-rechts" || (spel === "windroos" && (stap === 1 || Math.random() < 0.5))) {
        var kanten = spel === "windroos" ? WINDROOS : stap === 1 ? [KANT.links, KANT.rechts] : [KANT.links, KANT.rechts, KANT.links, KANT.rechts, KANT.boven, KANT.onder];
        var kk = kies1(kanten), ant = op(p[0] + kk.dx, p[1] + kk.dy);
        if (ant) v = { type: "naast", van: van, kant: kk, antwoord: ant };
      } else if (spel === "windroos") {
        var kw = kies1(WINDROOS), st = 1 + Math.floor(Math.random() * 3), naar = op(p[0] + kw.dx * st, p[1] + kw.dy * st);
        if (naar) v = { type: "kant", van: van, naar: naar, kant: kw };
      } else {
        var d = kies1(DORP);
        v = Math.random() < 0.5 ? { type: "tik", van: d } : { type: "teken", van: d, keuzes: schud([d].concat(schud(DORP.filter(function (x) { return x !== d; })).slice(0, 2))) };
      }
      if (v && !vragen.some(function (w) { return w.type === v.type && w.van === v.van && w.kant === v.kant; }) && (!vragen.length || vragen[vragen.length - 1].van !== v.van)) vragen.push(v);
    }
    return { indeling: ind, vragen: vragen };
  }
  function vraagTekst(v) {
    if (v.type === "naast") return /^(links|rechts)$/.test(v.kant.woord) ? "Tik op wat " + v.kant.woord + " van " + v.van.naam + " staat." : /^(boven|onder)$/.test(v.kant.woord) ? "Tik op wat " + v.kant.woord + " " + v.van.naam + " staat." : "Tik op wat ten " + v.kant.woord + " van " + v.van.naam + " ligt.";
    if (v.type === "kant") return "Je loopt van " + v.van.naam + " naar " + v.naar.naam + ". Welke kant ga je op?";
    if (v.type === "tik") return "Tik op " + v.van.naam + ".";
    return "Wat betekent dit teken?";
  }
  function juist(v) { return v.type === "naast" ? v.antwoord.id : v.type === "kant" ? v.kant.woord : v.van.id; }
  function tekenVak(d, klein) { return '<span class="dorp-teken' + (klein ? " klein" : "") + '" style="background:' + d.kleur + '">' + d.teken + "</span>"; }
  function windroos(groot) { return '<span class="windroos' + (groot ? " groot" : "") + '" aria-label="Windroos: noord is boven"><i>▲</i><b class="n">N</b><b class="o">O</b><b class="z">Z</b><b class="w">W</b></span>'; }

  function kaartlezen(e, stap) {
    var spel = e.spel, leren = stap === 1, legenda = spel === "legenda";
    var r = dorpRonde(spel, stap), i = 0, gekozen = null, goedAantal = 0;
    var s = openScherm();
    function uitleg(v, goed) {
      if (v.type === "naast") { var w = v.kant.woord; return v.antwoord.kaal + " ligt " + (/^(links|rechts)$/.test(w) ? w + " van " + v.van.naam : /^(boven|onder)$/.test(w) ? w + " " + v.van.naam : "ten " + w + " van " + v.van.naam) + "."; }
      if (v.type === "kant") return "Je gaat naar het " + v.kant.woord + ".";
      if (v.type === "tik") return goed ? "Dit is het teken voor " + v.van.naam + "." : "Dit is " + v.van.naam + ". Kijk in de legenda.";
      return "Dit teken betekent: " + v.van.naam + ".";
    }
    function teken() {
      var v = r.vragen[i];
      if (!v) {
        rondeKlaar(e, stap, goedAantal, r.vragen.length);
        var gehaald = stap === 3 && r.vragen.length - goedAantal <= 2;
        s.innerHTML = '<div class="ts-eind">' + (stap === 3 ? stempelKlaar(e, gehaald, "Voor de stempel mag je hoogstens 2 foutjes maken. Probeer het nog eens!") : '<div class="ts-groot">' + (goedAantal === r.vragen.length ? "🏆" : "⭐") + "</div>") +
          "<p>" + goedAantal + " van de " + r.vragen.length + " goed</p>" + (stap === 3 ? eindKnoppen(gehaald) : '<button type="button" class="ts-knop geel" data-a="sluit">Verder →</button>') + "</div>";
        return;
      }
      var tikbaar = v.type === "naast" || v.type === "tik", j = juist(v);
      var vakjes = r.indeling.map(function (d, n) {
        var c = "";
        if (gekozen) { if (d.id === j) c = " goed"; else if (d.id === gekozen) c = " fout"; }
        else if ((v.type === "naast" && d === v.van) || (v.type === "kant" && (d === v.van || d === v.naar))) c = " doel";
        var pijl = leren && !gekozen && v.type === "naast" && d === v.van ? '<i class="pijl p-' + v.kant.dx + "_" + v.kant.dy + '">' + v.kant.pijl + "</i>" : "";
        return '<button type="button" class="dorp-vak' + c + '" data-id="' + d.id + '"' + (gekozen || !tikbaar ? " disabled" : "") + ">" +
          (legenda ? tekenVak(d) : '<span class="emo">' + d.emoji + "</span>") + (leren && !legenda ? "<small>" + d.kaal + "</small>" : "") + pijl + "</button>";
      }).join("");
      var onder;
      if (gekozen) {
        var goed = gekozen === j;
        onder = '<div class="ts-paneel ' + (goed ? "goed" : "fout") + '"><div><b>' + (goed ? "Goed zo!" : "Net niet") + "</b><span>" + esc(uitleg(v, goed)) + '</span></div><button type="button" data-a="volgende">' + (i + 1 < r.vragen.length ? "Volgende" : "Klaar") + "</button></div>";
      } else if (v.type === "kant") {
        onder = '<div class="ts-knoppen">' + WINDROOS.map(function (k) { return '<button type="button" class="ts-keuze mid" data-kant="' + k.woord + '">' + k.pijl + "<br>" + k.knop + "</button>"; }).join("") + "</div>";
      } else if (v.type === "teken") {
        onder = '<div class="ts-knoppen">' + v.keuzes.map(function (d) { return '<button type="button" class="ts-keuze mid" data-id="' + d.id + '">' + d.kaal + "</button>"; }).join("") + "</div>";
      } else {
        onder = '<p class="ts-hint">' + (spel === "windroos" ? windroos(leren) + " Noord is boven · Nooit Op Zondag Wassen" : spel === "links-rechts" ? (leren ? "Volg de gele pijl" : "Kijk naar het gele vakje") : leren ? "Zoek het teken in de legenda" : "Kijk in de legenda") + "</p>";
      }
      var zoek = legenda && leren && v.type === "tik" ? v.van.id : null;
      s.innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-bar"><span style="width:' + Math.max(4, 100 * i / r.vragen.length) + '%"></span></div><b>' + (stap === 3 ? "🏅 " : e.icoon + " ") + (leren ? "Leren" : (i + 1) + "/" + r.vragen.length) + "</b></div>" +
        '<div class="ts-vraagkaart">' + (v.type === "teken" ? tekenVak(v.van) : "") + "<div><b class=\"klein\">" + esc(vraagTekst(v)) + "</b></div>" + (stem ? '<button type="button" class="ts-spk" data-a="spreek" aria-label="Lees de vraag voor">🔊</button>' : "") + "</div>" +
        '<div class="dorp">' + vakjes + "</div>" +
        (legenda ? '<div class="legenda' + (v.type === "teken" && !gekozen ? " dicht" : "") + '"><b>Legenda</b><div>' + DORP.map(function (d) { return '<span class="' + (zoek === d.id ? "zoek" : "") + '">' + tekenVak(d, true) + d.kaal + "</span>"; }).join("") + "</div></div>" : "") +
        '<div class="ts-onder">' + onder + "</div>";
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a"), v = r.vragen[i];
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "spreek") return zeg(vraagTekst(v));
      if (a === "opnieuw") { sluitScherm(); return kaartlezen(e, stap); }
      if (a === "volgende") { gekozen = null; i++; teken(); if (r.vragen[i]) zeg(vraagTekst(r.vragen[i])); return; }
      var id = t.getAttribute("data-id") || t.getAttribute("data-kant"); if (!id || gekozen) return;
      gekozen = id; var goed = id === juist(v); if (goed) goedAantal++;
      zeg(goed ? "Goed zo!" : uitleg(v, false)); teken();
    });
    kies(e); teken(); setTimeout(function () { if (r.vragen[0]) zeg(vraagTekst(r.vragen[0])); }, 400);
  }

  // ---------------------------------------------------------------- mijn woonplaats (groep 3/4)
  var WOONPLAATSEN = null;
  function woonplaats(e, stap) {
    var s = openScherm(), view = null, vragen = [], i = 0, antwoord = null, tik = null, goedAantal = 0, k = KAARTEN.nederland;
    function plaats() { var id = S().woonplaats; return (WOONPLAATSEN || []).filter(function (w) { return w.id === id; })[0]; }
    function provNaam(id) { return (k.byId[id] || {}).naam || id; }
    function kiezer() {
      if (view) { view.ro.disconnect(); view = null; }
      s.innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Terug">✕</button></div><div class="kiezer"><div class="ts-groot">🏠</div><h2>Waar woon jij?</h2><p>Staat je dorp er niet bij? Kies een plaats in de buurt. Dit blijft alleen in deze browser.</p>' +
        '<input type="search" placeholder="Zoek je woonplaats" aria-label="Zoek je woonplaats" autocomplete="off"><div class="kiezer-lijst"></div></div>';
      var inp = s.querySelector("input"), lijst = s.querySelector(".kiezer-lijst");
      function vul() {
        var z = inp.value.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
        lijst.innerHTML = WOONPLAATSEN.filter(function (w) { return !z || w.naam.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").indexOf(z) >= 0; }).slice(0, 80)
          .map(function (w) { return '<button type="button" data-w="' + w.id + '"><b>' + esc(w.naam) + "</b><small>" + esc(provNaam(w.provincie)) + "</small></button>"; }).join("");
      }
      inp.addEventListener("input", vul); vul(); inp.focus();
    }
    function kant(w) {
      var b = vak([].concat.apply([], k.provincies.map(function (v) { return v.rings; }))), fy = (w.y - b[1]) / b[3], fx = (w.x - b[0]) / b[2];
      if (fy < 0.38) return { keuzes: ["noorden", "zuiden"], goed: "noorden" };
      if (fy > 0.62) return { keuzes: ["noorden", "zuiden"], goed: "zuiden" };
      if (fx < 0.4) return { keuzes: ["westen", "oosten"], goed: "westen" };
      if (fx > 0.6) return { keuzes: ["westen", "oosten"], goed: "oosten" };
      return null;
    }
    function start() {
      var w = plaats(); if (!w) return kiezer();
      function prov() { return { type: "provincie", keuzes: schud([w.provincie].concat(schud(k.provincies.map(function (v) { return v.id; }).filter(function (id) { return id !== w.provincie && PROV[id]; })).slice(0, 2))) }; }
      var kk = kant(w);
      vragen = [{ type: "aanwijzen" }, prov()];
      if (kk) vragen.push({ type: "kant", keuzes: kk.keuzes, goed: kk.goed });
      vragen.push({ type: "aanwijzen" });
      if (stap >= 2) vragen.push(prov());
      if (stap === 3 && kk) vragen.push({ type: "kant", keuzes: kk.keuzes, goed: kk.goed });
      i = 0; antwoord = null; tik = null; goedAantal = 0;
      if (view) { view.ro.disconnect(); view = null; }
      s.innerHTML = '<div class="ts-a"></div><div class="ts-kaart groot"></div><div class="ts-onder"></div>';
      view = new KaartView(s.querySelector(".ts-kaart"), { kaart: k,
        sets: function () { var x = {}; k.provincies.forEach(function (v) { if (PROV[v.id]) x[v.id] = 1; }); var g = {}; if (antwoord) g[w.provincie] = 1; return { gekend: g, bezig: x, lichten: {}, opgetild: g }; },
        opTik: function (q) { if (!antwoord && vragen[i] && vragen[i].type === "aanwijzen") { tik = q; beantwoord(Math.hypot(q[0] - w.x, q[1] - w.y) <= 75); } },
        overlay: function (vw) { var m = ""; if (tik && antwoord) m += '<circle cx="' + tik[0] + '" cy="' + tik[1] + '" r="' + 5 * vw.eenheid() + '" fill="' + K.inkt + '" fill-opacity=".5"/>'; if (antwoord || (stap === 1 && vragen[i] && vragen[i].type === "aanwijzen")) m += ping([w.x, w.y], vw.eenheid(), "#fff"); return m; },
        html: function (vw) { return antwoord || (stap === 1 && vragen[i] && vragen[i].type === "aanwijzen") ? label(vw, [w.x, w.y], "🏠 " + w.naam, -30) : ""; } });
      teken(); zeg(tekst(vragen[0], w));
    }
    function tekst(v, w) { return v.type === "aanwijzen" ? "Waar ligt " + w.naam + "? Tik op de kaart." : v.type === "provincie" ? "In welke provincie ligt " + w.naam + "?" : "Ligt " + w.naam + " in het " + v.keuzes[0] + " of in het " + v.keuzes[1] + " van Nederland?"; }
    function uitleg(v, w) { return v.type === "aanwijzen" ? "Hier ligt " + w.naam + "." : v.type === "provincie" ? w.naam + " ligt in " + provNaam(w.provincie) + "." : w.naam + " ligt in het " + v.goed + " van Nederland."; }
    function teken() {
      var w = plaats(), v = vragen[i];
      if (!v) {
        if (view) view.ro.disconnect();
        rondeKlaar(e, stap, goedAantal, vragen.length);
        var gehaald = stap === 3 && vragen.length - goedAantal <= 1;
        s.innerHTML = '<div class="ts-eind">' + (stap === 3 ? stempelKlaar(e, gehaald, "Voor de stempel mag je hoogstens 1 foutje maken. Probeer het nog eens!") : '<div class="ts-groot">🏠</div>') + "<p>" + goedAantal + " van de " + vragen.length + " goed</p>" +
          (stap === 3 ? eindKnoppen(gehaald) : '<button type="button" class="ts-knop geel" data-a="sluit">Verder →</button>') + "</div>";
        return;
      }
      s.querySelector(".ts-a").innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-bar"><span style="width:' + Math.max(4, 100 * i / vragen.length) + '%"></span></div><button type="button" class="ts-klein" data-a="ander">Andere plaats</button></div>' +
        '<div class="ts-vraagkaart"><span style="font-size:2rem">🏠</span><div><b class="klein">' + esc(tekst(v, w)) + "</b></div>" + (stem ? '<button type="button" class="ts-spk" data-a="spreek" aria-label="Lees de vraag voor">🔊</button>' : "") + "</div>";
      var onder;
      if (antwoord) onder = '<div class="ts-paneel ' + (antwoord.goed ? "goed" : "fout") + '"><div><b>' + (antwoord.goed ? "Goed zo!" : "Net niet") + "</b><span>" + esc(uitleg(v, w)) + '</span></div><button type="button" data-a="volgende">' + (i + 1 < vragen.length ? "Volgende" : "Klaar") + "</button></div>";
      else if (v.type === "aanwijzen") onder = '<p class="ts-hint">' + (stap === 1 ? "Tik op het huisje" : "Tik waar jij woont") + "</p>";
      else if (v.type === "provincie") onder = '<div class="ts-knoppen">' + v.keuzes.map(function (id) { return '<button type="button" class="ts-keuze mid" data-k="' + id + '">' + esc(provNaam(id)) + "</button>"; }).join("") + "</div>";
      else onder = '<div class="ts-knoppen">' + v.keuzes.map(function (kk) { return '<button type="button" class="ts-keuze mid" data-k="' + kk + '">Het ' + kk + "</button>"; }).join("") + "</div>";
      s.querySelector(".ts-onder").innerHTML = onder;
      laterTekenen(function () { view.teken(); });
    }
    function beantwoord(goed) {
      var w = plaats(), v = vragen[i];
      antwoord = { goed: goed }; if (goed) goedAantal++;
      zeg((goed ? "Goed zo! " : "") + uitleg(v, w)); teken();
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (t.getAttribute("data-w")) { S().woonplaats = t.getAttribute("data-w"); bewaar(); return start(); }
      if (a === "ander") return kiezer();
      if (a === "spreek") return zeg(tekst(vragen[i], plaats()));
      if (a === "opnieuw") { sluitScherm(); return woonplaats(e, stap); }
      if (a === "volgende") { antwoord = null; tik = null; i++; teken(); if (vragen[i]) zeg(tekst(vragen[i], plaats())); return; }
      var kz = t.getAttribute("data-k"); if (!kz || antwoord) return;
      var v = vragen[i], w = plaats();
      beantwoord(v.type === "provincie" ? kz === w.provincie : kz === v.goed);
    });
    kies(e);
    if (WOONPLAATSEN) start();
    else json("/topografie/data/woonplaatsen.json?v=1").then(function (d) { WOONPLAATSEN = d; start(); });
  }

  // ---------------------------------------------------------------- vlaggen
  function vlagSpel(e, modus) {
    var leren = modus === "leren";
    var vragen = e ? (leren ? schud(plaatsenIn(e)) : modus === "proef" ? proefvragen(e) : oefenvragen(e)) : vrijVragen();
    var i = 0, gekozen = null, fout = {}, goedAantal = 0, erbij = 0, nuGekend = 0, keuzes = [];
    var s = openScherm(), view = null;
    function maak(v) {
      var pool = (e ? schud(plaatsenIn(e)) : []).concat(schud(G.plaatsen)), uit = [];
      pool.forEach(function (p) { if (uit.length < (leren ? 2 : 3) && p.id !== v.id && p.vlag !== v.vlag && uit.indexOf(p) < 0) uit.push(p); });
      return schud(uit.concat([v]));
    }
    function teken() {
      var v = vragen[i];
      if (!v) {
        if (view) view.ro.disconnect();
        var gehaald = modus === "proef" && vragen.length - goedAantal <= 2;
        if (gehaald) geefStempel(e);
        if (e) resultaatAG(e, goedAantal, vragen.length);
        s.innerHTML = '<div class="ts-eind">' + (modus === "proef" ? stempelKlaar(e, gehaald, "Voor de stempel mag je hoogstens 2 foutjes maken. Probeer het nog eens!") : '<div class="ts-groot">' + (goedAantal === vragen.length ? "🏆" : "⭐") + "</div>") +
          "<p>" + goedAantal + " van de " + vragen.length + " goed</p>" + (erbij || nuGekend ? '<div class="ts-erbij">' + (erbij ? "⭐ +" + erbij + " erbij vandaag<br>" : "") + (nuGekend ? "💡 " + nuGekend + " ken je nu helemaal" : "") + "</div>" : "") +
          (modus === "proef" ? eindKnoppen(gehaald) : '<button type="button" class="ts-knop geel" data-a="opnieuw">Nog een ronde</button><button type="button" class="ts-link" data-a="sluit">Terug naar de kaart</button>') + "</div>";
        return;
      }
      if (!keuzes.length) keuzes = maak(v);
      if (!s.querySelector(".ts-kaart")) { s.innerHTML = '<div class="ts-a"></div><div class="ts-kaart vlagkaart"></div><div class="ts-b"></div>'; view = null; }
      s.querySelector(".ts-a").innerHTML = '<div class="ts-balk"><button type="button" class="ts-x" aria-label="Stoppen">✕</button><div class="ts-bar"><span style="width:' + Math.max(4, 100 * i / vragen.length) + '%"></span></div><b>' + (modus === "proef" ? "🏅 " : "") + (leren ? "Leren" : (i + 1) + "/" + vragen.length) + "</b></div>" +
        (leren ? '<div class="ts-vlagvraag"><span class="ts-vlag reus">' + vlagImg(v) + "</span><b>Van welk land is deze vlag?</b></div>"
          : '<div class="ts-vraagkaart"><div><small>Welke vlag hoort bij</small><b>' + esc(v.naam) + "</b></div>" + (stem ? '<button type="button" class="ts-spk" data-a="spreek" aria-label="Lees de vraag voor">🔊</button>' : "") + "</div>");
      s.querySelector(".ts-b").innerHTML = (leren
        ? '<div class="ts-keuzes">' + keuzes.map(function (k) { var c = !gekozen ? "" : k.id === v.id ? " goed" : k.id === gekozen ? " fout" : " grijs"; return '<button type="button" class="ts-keuze' + c + '" data-id="' + esc(k.id) + '"' + (gekozen ? " disabled" : "") + ">" + esc(k.naam) + "</button>"; }).join("") + "</div>"
        : '<div class="ts-vlagkeuzes">' + keuzes.map(function (k) { var c = !gekozen ? "" : k.id === v.id ? " goed" : k.id === gekozen ? " fout" : " grijs"; return '<button type="button" class="ts-vlagknop' + c + '" data-id="' + esc(k.id) + '"' + (gekozen ? " disabled" : "") + ' aria-label="' + (gekozen ? "Vlag van " + esc(k.naam) : "Vlag") + '"><span class="ts-vlag">' + vlagImg(k) + "</span>" + (gekozen ? "<small>" + esc(k.naam) + "</small>" : "") + "</button>"; }).join("") + "</div>") +
        (gekozen ? '<button type="button" class="ts-knop wit" data-a="volgende">' + (i + 1 < vragen.length ? "Volgende" : "Klaar") + "</button>" : "");
      var nieuw = !view || String(view.o.kader) !== String(v.beeld);
      if (nieuw) {
        if (view) { view.ro.disconnect(); s.querySelector(".ts-kaart").innerHTML = ""; }
        view = new KaartView(s.querySelector(".ts-kaart"), { kaart: kaartVan(v), kader: v.beeld, sets: function () { var x = kaartSets(); x.lichten = {}; x.opgetild = {}; return x; },
          overlay: function (vw) { var w = vragen[i]; return w && (!leren || gekozen) ? aanwijzing(w, vw, gekozen === w.id ? K.groen : K.geel) : ""; } });
      }
      // Een klein land halen we dichterbij (bij leren pas na het antwoord, anders verklapt het niets maar helpt het wel)
      laterTekenen(function () { if (!gekozen) { var f = focusVoor(v, view); if (f) view.focus(f[0], f[1]); else view.heel(); } else view.teken(); });
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (t.classList.contains("ts-x") || a === "sluit") return sluitScherm();
      if (a === "spreek") return zeg("Welke vlag hoort bij " + vragen[i].naam + "?");
      if (a === "opnieuw") { sluitScherm(); return vlagSpel(e, modus); }
      if (a === "volgende") { gekozen = null; keuzes = []; i++; return teken(); }
      var id = t.getAttribute("data-id"); if (!id || gekozen) return;
      var v = vragen[i], goed = id === v.id; gekozen = id;
      if (leren) { herkend(v, goed); if (!goed && !fout[v.id]) { fout[v.id] = 1; vragen.push(v); } if (goed && !fout[v.id]) goedAantal++; }
      else { var nooit = !((B(v.id) || {}).g); if (registreer(v, goed)) nuGekend++; if (goed && nooit) erbij++; if (goed) goedAantal++; }
      zeg(v.naam); teken();
    });
    if (e) kies(e);
    teken();
  }

  // ---------------------------------------------------------------- de groepspagina
  var thuisView = null, caribisch = false, verkenLabel = null;
  function groepKaart() {
    var p = G.plaatsen.filter(function (x) { return x.kaart !== "caribisch"; })[0];
    return KAARTEN[(p && p.kaart) || "nederland"];
  }
  function speel(e, st) {
    kies(e);
    if (e.spel) { var n = st === "leren" ? 1 : st === "oefenen" ? 2 : 3; return e.spel === "woonplaats" ? woonplaats(e, n) : kaartlezen(e, n); }
    if (e.proef === "vlaggen") { if (st === "leren") return vlagSpel(e, "leren"); if (st === "oefenen") return vlagSpel(e, "oefenen"); return e.herhaling ? vlagSpel(e, "proef") : plakSpel(e); }
    if (st === "leren") return watIsDit(e);
    if (st === "oefenen") return waarLigt(oefenvragen(e), { etappe: e });
    if (e.proef === "lichten" || e.proef === "volgorde") return plakSpel(e);
    if (e.proef === "puzzel") return puzzel(e);
    if (e.proef === "rivier") return rivierSpel(e);
    return waarLigt(proefvragen(e), { etappe: e, proef: true });
  }
  function startEtappe(e) { speel(e, etappeStap(e)); }
  function tekenThuis() {
    if (!G) return;
    var ps = G.plaatsen, totaal = ps.length;
    var kent = ps.filter(function (p) { return stapVan(p.id) === 2; }).length, oefent = ps.filter(function (p) { return stapVan(p.id) === 1; }).length;
    var vol = volgendeEtappe();
    var html = '<div class="th-kaart"></div>' +
      '<div class="th-teller"><div><span>Je kent <b>' + kent + '</b> · Je oefent <b>' + oefent + "</b></span><small>van de " + totaal + '</small></div><div class="th-bar"><i style="width:' +
      (kent + oefent ? Math.max(2, 100 * (kent + oefent) / totaal) : 0) + '%"></i><b style="width:' + (kent ? Math.max(2, 100 * kent / totaal) : 0) + '%"></b></div></div>' +
      (dagelijksKlaar() ? '<button type="button" class="th-dag" data-a="dagelijks"><span>☀️</span><span><b>Dagelijkse 5</b><small>Vijf vragen om te onthouden wat je weet</small></span><span>›</span></button>' : "") +
      (vol ? '<button type="button" class="th-verder" data-e="' + vol.id + '"><span class="ico">' + vol.icoon + "</span><span><b>Verder: " + esc(vol.titel) + "</b><small>" +
        (vol.herhaling ? "Meesterproef" : "Stap " + STAPNR[etappeStap(vol)] + " van 3 · " + STAPNAAM[etappeStap(vol)]) + "</small></span><span>▶</span></button>"
        : '<div class="th-klaar">🏆 <b>Alle stempels gehaald!</b> Speel vrij om je kaart te laten branden.</div>') +
      '<div class="th-reiskop"><h2>Jouw reis</h2><span>' + ((G.etappes || []).some(function (e) { return e.proef === "puzzel"; }) ? '<button type="button" class="th-vrij" data-a="puzzel">🧩 Puzzel</button> ' : "") +
      '<button type="button" class="th-vrij" data-a="vrij">' + (GID === "vlaggen" ? "🏳️ Vlaggen oefenen" : "🎮 Vrij spelen") + '</button></span></div><div class="th-reis">' +
      (G.etappes || []).map(function (e) {
        var klaar = heeftStempel(e), pl = plaatsenIn(e);
        if (e.spel) return '<button type="button" class="th-blok' + (vol && vol.id === e.id ? " huidig" : "") + '" data-kies="' + e.id + '"><span class="ico">' + e.icoon + (klaar ? '<i class="seal">✓</i>' : "") + "</span><b>" + esc(e.titel) +
          "</b><small>" + (klaar ? "Stempel ✓" : "Stap " + STAPNR[etappeStap(e)] + " van 3") + '</small><span class="th-bar klein"><b style="width:' + Math.max(4, 100 * voortgang(e)) + "%;" + (klaar ? "background:#7BD389" : "") + '"></b></span></button>';
        var goed = pl.filter(function (p) { return gekend(p.id) || ((B(p.id) || {}).r || 0) >= 1; }).length;
        return '<button type="button" class="th-blok' + (vol && vol.id === e.id ? " huidig" : "") + '" data-kies="' + e.id + '"><span class="ico">' + e.icoon + (klaar ? '<i class="seal">✓</i>' : "") + "</span><b>" + esc(e.titel) +
          "</b><small>" + (klaar ? "Stempel ✓" : goed + "/" + pl.length + " goed") + '</small><span class="th-bar klein"><b style="width:' + Math.max(4, 100 * voortgang(e)) + "%;" + (klaar ? "background:#7BD389" : "") + '"></b></span></button>';
      }).join("") + "</div>";
    root.innerHTML = html;
    var heeftCarib = ps.some(function (p) { return p.kaart === "caribisch"; });
    var k = caribisch ? KAARTEN.caribisch : groepKaart();
    var houder = root.querySelector(".th-kaart");
    if (thuisView) thuisView.ro.disconnect();
    thuisView = new KaartView(houder, {
      kaart: k, namen: true, sets: function () { var x = kaartSets(); if (GID === "vlaggen") x.lichten = {}; return x; },
      opTik: function (q) { verken(k, q); },
      overlay: function (vw) {
        var u = vw.eenheid();
        return ps.filter(function (p) { return !p.vlak && !p.provincie && kaartVan(p) === k && punt(p) && stapVan(p.id); }).map(function (p) {
          var g = stapVan(p.id) === 2; return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (g ? 4.5 : 3.5) * u + '" fill="' + (g ? K.geel : "#fff") + '" stroke="' + (g ? "#fff" : "rgba(23,51,73,.35)") + '" stroke-width="' + (g ? 2 : 1.2) + '" vector-effect="non-scaling-stroke"/>';
        }).join("");
      },
      html: function (vw) {
        var h = "";
        if (GID === "vlaggen") h += ps.filter(function (p) { return stapVan(p.id) && kaartVan(p) === k; }).map(function (p) {
          var a = anker(p); if (!a) return ""; var sch = vw.naarScherm(a);
          return '<span class="tk-vlagje' + (stapVan(p.id) === 2 ? " kent" : "") + '" style="left:' + sch[0] + "px;top:" + sch[1] + 'px">' + vlagImg(p) + "</span>";
        }).join("");
        var w = S().woonplaats && WOONPLAATSEN && k.naam === "nederland" ? WOONPLAATSEN.filter(function (x) { return x.id === S().woonplaats; })[0] : null;
        if (w) { var sw = vw.naarScherm([w.x, w.y]); h += '<span class="tk-huis" style="left:' + sw[0] + "px;top:" + sw[1] + 'px">🏠</span>'; }
        return h + (verkenLabel && verkenLabel.k === k ? label(vw, verkenLabel.q, verkenLabel.t, -26) : "");
      }
    });
    if (heeftCarib) {
      var t = el("button", "th-carib", caribisch ? "🇳🇱 Europees Nederland" : "🏝️ Caribisch Nederland"); t.type = "button";
      t.addEventListener("click", function () { caribisch = !caribisch; verkenLabel = null; tekenThuis(); });
      houder.appendChild(t);
    }
    laterTekenen(function () { thuisView.teken(); });
  }
  /** Tik op de kaart: laat zien hoe het daar heet. */
  function verken(k, q) {
    var beste = null, bd = Infinity, u = thuisView.eenheid();
    G.plaatsen.forEach(function (p) {
      if (kaartVan(p) !== k || p.vlak) return;
      var d = p.vorm ? vormAfstand(p.vorm, q) : punt(p) ? Math.hypot(p.x - q[0], p.y - q[1]) : Infinity;
      if (d < bd) { bd = d; beste = p; }
    });
    if (beste && bd <= 14 * u) verkenLabel = { k: k, q: punt(beste) || q, t: beste.naam };
    else { var v = provincieOp(k, q); verkenLabel = v ? { k: k, q: midden(v), t: v.naam } : null; }
    thuisView.teken();
  }
  root.addEventListener("click", function (ev) {
    var t = ev.target.closest("button"); if (!t || !G) return;
    if (t.getAttribute("data-a") === "dagelijks") return waarLigt(dagelijkseVragen(), { dagelijks: true });
    if (t.getAttribute("data-a") === "vrij") return GID === "vlaggen" ? vlagSpel(null, "oefenen") : waarLigt(vrijVragen(), {});
    if (t.getAttribute("data-a") === "puzzel") return puzzel(null);
    var id = t.getAttribute("data-e"); if (id) return startEtappe(G.etappes.filter(function (e) { return e.id === id; })[0]);
    id = t.getAttribute("data-kies"); if (id) return kiesMenu(G.etappes.filter(function (e) { return e.id === id; })[0]);
  });
  function kiesMenu(e) {
    var s = openScherm(); s.classList.add("ts-menu");
    s.innerHTML = '<div class="ts-menukaart"><div class="ts-groot">' + e.icoon + "</div><h2>" + esc(e.titel) + "</h2>" +
      (e.herhaling ? "" : '<button type="button" class="ts-knop wit" data-a="leren">📖 ' + (e.proef === "vlaggen" ? "Leren: welk land?" : e.spel ? "Leren" : "Leren: wat is dit?") +
        '</button><button type="button" class="ts-knop wit" data-a="oefenen">📍 ' + (e.proef === "vlaggen" ? "Oefenen: welke vlag?" : e.spel ? "Oefenen" : "Oefenen: waar ligt…?") + "</button>") +
      '<button type="button" class="ts-knop geel" data-a="proef">' + (heeftStempel(e) ? "🏅 Meesterproef nog een keer" : "🏅 Meesterproef") + '</button><button type="button" class="ts-link" data-a="sluit">Annuleren</button></div>';
    s.addEventListener("click", function (ev) {
      if (ev.target === s) return sluitScherm();
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a"); if (a === "sluit") return sluitScherm();
      sluitScherm();
      speel(e, a === "leren" ? "leren" : a === "oefenen" ? "oefenen" : "proef");
    });
  }

  // ---------------------------------------------------------------- laden
  function json(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(url); return r.json(); }); }
  json("/topografie/data/" + GID + ".json?v=1").then(function (g) {
    G = g;
    var nodig = {}; g.plaatsen.forEach(function (p) { nodig[p.kaart || "nederland"] = 1; });
    return Promise.all(Object.keys(nodig).map(function (n) { return json("/topografie/data/kaart-" + n + ".json?v=1").then(function (d) { KAARTEN[n] = maakKaart(n, d); }); }));
  }).then(function () {
    if (window.AG && AG.spel) AG.spel({ id: "topo-" + GID, titel: TITEL, vak: "topografie" });
    tekenThuis();
    if (S().woonplaats && !WOONPLAATSEN) json("/topografie/data/woonplaatsen.json?v=1").then(function (d) { WOONPLAATSEN = d; tekenThuis(); });
  }).catch(function () {
    var l = document.getElementById("topo-laden"); if (l) l.textContent = "De kaart kon niet worden geladen. Probeer de pagina opnieuw te laden.";
  });
})();
