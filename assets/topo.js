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
  function padVan(rings) { return rings.map(function (r) { return "M" + r.map(function (q) { return q[0] + " " + q[1]; }).join("L") + "Z"; }).join(""); }
  function lijnPad(lijnen) { return (lijnen || []).map(function (l) { return "M" + l.map(function (q) { return q[0] + " " + q[1]; }).join("L"); }).join(""); }
  function cirkelPad(c) { var x = c[0], y = c[1], r = c[2]; return "M" + (x - r) + " " + y + "a" + r + " " + r + " 0 1 0 " + 2 * r + " 0a" + r + " " + r + " 0 1 0 " + -2 * r + " 0Z"; }

  // ---------------------------------------------------------------- kaarten
  var KAARTEN = {};
  function maakKaart(naam, d) {
    var k = { naam: naam, w: d.breedte, h: d.hoogte, groot: naam === "europa" || naam === "wereld", fijn: naam === "wereld", byId: {} };
    function vlakken(laag) {
      return (d.lagen[laag] || []).map(function (it) {
        var rings = [], buiten = [];
        (it.vorm || []).forEach(function (poly) { poly.forEach(function (r, i) { rings.push(r); if (i === 0) buiten.push(r); }); });
        var v = { id: it.id, naam: it.naam, kleur: it.kleur, rings: rings, buiten: buiten, d: padVan(rings), bbox: vak(rings) };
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
    else { var b = vak([].concat.apply([], k.provincies.map(function (v) { return v.rings; }))); k.kader = [b[0] - b[2] * 0.04, b[1] - b[3] * 0.03, b[2] * 1.08, b[3] * 1.06]; }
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
    schiereiland: "het schiereiland", werelddeel: "het werelddeel", woestijn: "de woestijn", lijn: "de" };
  var WELKE = { provincie: "Welke provincie is dit?", provinciehoofdstad: "Welke hoofdstad is dit?", hoofdstad: "Welke hoofdstad is dit?",
    regeringsstad: "Welke stad is dit?", stad: "Welke stad is dit?", rivier: "Welke rivier is dit?", meer: "Welk meer is dit?", zee: "Welke zee is dit?",
    eiland: "Welk eiland is dit?", kanaal: "Welk kanaal is dit?", zeearm: "Welke zeearm is dit?", gebied: "Welk gebied is dit?", natuurgebied: "Welk gebied is dit?",
    polder: "Welke polder is dit?", dijk: "Welke dijk is dit?", deltawerk: "Welk deltawerk is dit?", berg: "Welke berg is dit?", buurland: "Welk land is dit?",
    land: "Welk land is dit?", "land in het Koninkrijk": "Welk eiland is dit?", "bijzondere gemeente": "Welk eiland is dit?", gebergte: "Welk gebergte is dit?",
    oceaan: "Welke oceaan is dit?", schiereiland: "Welk schiereiland is dit?", werelddeel: "Welk werelddeel is dit?", lijn: "Welke lijn is dit?", woestijn: "Welke woestijn is dit?" };

  function vormRingen(vorm) {
    var uit = (vorm.vlakken || []).slice();
    return uit;
  }
  function vormAfstand(vorm, q) {
    if ((vorm.uitsluiten || []).some(function (r) { return inRing(q, r); })) return 1;
    var best = Infinity, vl = vorm.vlakken || [];
    for (var i = 0; i < vl.length; i++) {
      if (inRing(q, vl[i])) return 0;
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
  function speelbaar(e) { return !e.spel; }
  function etappeStap(e) {
    if (heeftStempel(e)) return "klaar";
    if (e.herhaling) return "proef";
    var ps = plaatsenIn(e);
    if (ps.some(function (p) { return !B(p.id); })) return "leren";
    if (ps.some(function (p) { return (B(p.id).r || 0) < 1; })) return "oefenen";
    return "proef";
  }
  var STAPNR = { leren: 1, oefenen: 2, proef: 3, klaar: 3 }, STAPNAAM = { leren: "Leren", oefenen: "Oefenen", proef: "Meesterproef", klaar: "Klaar" };
  function voortgang(e) {
    if (heeftStempel(e)) return 1;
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
      self.svg.setPointerCapture(ev.pointerId);
      wijzers[ev.pointerId] = [ev.clientX, ev.clientY];
      var ids = Object.keys(wijzers);
      if (ids.length === 1) { start = { x: ev.clientX, y: ev.clientY, pan: self.pan.slice() }; bewogen = false; }
      if (ids.length === 2) { var a = wijzers[ids[0]], b = wijzers[ids[1]]; knijp = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), zoom: self.zoom }; bewogen = true; }
    });
    this.svg.addEventListener("pointermove", function (ev) {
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
    k.provincies.forEach(function (v) { s.push('<path data-id="' + v.id + '" d="' + v.d + '" fill-rule="evenodd"/>'); });
    s.push('</g><g class="tk-boven">');
    k.provincies.forEach(function (v) { s.push('<path data-id="' + v.id + '" d="' + v.d + '" fill-rule="evenodd" stroke="#fff" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>'); });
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
    this.svg.querySelectorAll(".tk-boven path").forEach(function (p) { self.boven[p.getAttribute("data-id")] = p; });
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
        '<text x="' + (p[0] + p[2] / 2) + '" y="' + (p[1] - 10 * u) + '" text-anchor="middle" font-size="' + 12 * u + '" font-weight="800" fill="' + K.inkt + '" fill-opacity=".55">' + esc(p[4]) + "</text>";
    }).join("");
    this.q(".tk-namen").innerHTML = o.namen && k.naam === "nederland" ?
      '<text x="748" y="1075" font-size="' + 12 * u + '" font-weight="900" letter-spacing="' + 1.5 * u + '" fill="' + K.inkt + '" fill-opacity=".28">DUITSLAND</text>' +
      '<text x="390" y="1050" text-anchor="middle" font-size="' + 12 * u + '" font-weight="900" letter-spacing="' + 1.5 * u + '" fill="' + K.inkt + '" fill-opacity=".28">BELGIË</text>' +
      '<text x="150" y="330" text-anchor="middle" font-size="' + 17 * u + '" font-style="italic" font-family="Georgia,serif" fill="#fff" fill-opacity=".9">Noordzee</text>' : "";
    this.q(".tk-surf").setAttribute("stroke-width", k.fijn ? Math.min(6, Math.max(3, 6 * b[4])) : Math.max(8, 12 * b[4]));
    this.q(".tk-zij").setAttribute("transform", "translate(0 " + diepte + ")");
    // Alleen kleuren aanpassen die veranderd zijn
    k.provincies.forEach(function (v) {
      var c = kleurVan(v), vlak = sets.gekend[v.id] ? c : sets.bezig[v.id] ? pastel(c) : K.mist;
      if (self.kleuren[v.id] !== vlak) {
        self.kleuren[v.id] = vlak;
        self.boven[v.id].setAttribute("fill", vlak);
        self.zij[v.id].setAttribute("fill", donker(vlak, sets.gekend[v.id] ? 0.72 : 0.84));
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
      var vlak = (p.vorm.vlakken || []).map(function (r) { return padVan([r]); }).join("") + (p.vorm.cirkels || []).map(cirkelPad).join(""), lijn = lijnPad(p.vorm.lijnen);
      return (vlak ? '<path d="' + vlak + '" fill="' + kleur + '" fill-opacity=".6" stroke="#fff" stroke-width="2.5" vector-effect="non-scaling-stroke"/>' : "") +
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
  function waarLigt(vragen, o) {
    o = o || {};
    if (!vragen.length) return;
    var i = 0, uitkomst = null, tik = null, goedAantal = 0, erbij = 0, nuGekend = 0, opgetild = {};
    var s = openScherm(), view = null;
    function marge(v) { return v.kaart === "wereld" ? 20 : v.kaart === "europa" ? 30 : 55; }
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
      if (!uitkomst && !nieuw) view.heel();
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
      var vinger = v.kaart === "wereld" ? 26 / view.basisSchaal() : 0, goed = false, bijna = false, k = kaartVan(v);
      if (v.vlak) {
        var op = provincieOp(k, q);
        goed = (op && op.id === v.vlak) || (isKlein(v) && vlakAfstand(vlakVan(v), q) <= (v.kaart === "wereld" ? Math.max(3, vinger * 0.5) : 6));
      } else if (v.vorm) {
        var d = vormAfstand(v.vorm, q);
        var dichter = G.plaatsen.some(function (x) { return x.id !== v.id && x.kaart === v.kaart && klasse(x.soort) === klasse(v.soort) && x.vorm && vormAfstand(x.vorm, q) < d; });
        goed = d === 0 || (d <= (v.kaart === "caribisch" ? 45 : v.kaart === "europa" ? 12 : v.kaart === "wereld" ? 6 : 22) && !dichter);
        bijna = !goed && d <= marge(v) * 0.7;
      } else if (punt(v)) {
        var p = punt(v), dd = Math.hypot(p[0] - q[0], p[1] - q[1]);
        var dichterP = G.plaatsen.some(function (x) { return x.id !== v.id && x.kaart === v.kaart && klasse(x.soort) === klasse(v.soort) && !x.vlak && !x.vorm && punt(x) && Math.hypot(x.x - q[0], x.y - q[1]) < dd; });
        goed = (dd <= vinger && (!dichterP || dd <= vinger * 0.5)) || (dd <= marge(v) && !dichterP);
        bijna = !goed && dd <= marge(v) * 2;
      }
      var nooit = !((B(v.id) || {}).g), nu = registreer(v, goed);
      if (goed && nooit) erbij++; if (nu) nuGekend++;
      if (goed) { goedAantal++; if (v.vlak) opgetild[v.vlak] = 1; if (v.provincie && !v.vlak) opgetild[v.provincie] = 1; setTimeout(function () { opgetild = {}; if (view) view.teken(); }, 450); }
      var getikt = null; if (!goed && v.vlak) { var w = provincieOp(k, q); getikt = w ? w.naam : null; }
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

  // ---------------------------------------------------------------- de groepspagina
  var thuisView = null, caribisch = false, verkenLabel = null;
  function groepKaart() {
    var p = G.plaatsen.filter(function (x) { return x.kaart !== "caribisch"; })[0];
    return KAARTEN[(p && p.kaart) || "nederland"];
  }
  function startEtappe(e) {
    var st = etappeStap(e);
    if (st === "leren") watIsDit(e);
    else if (st === "oefenen") waarLigt(oefenvragen(e), { etappe: e });
    else waarLigt(proefvragen(e), { etappe: e, proef: true });
  }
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
      '<div class="th-reiskop"><h2>Jouw reis</h2><button type="button" class="th-vrij" data-a="vrij">🎮 Vrij spelen</button></div><div class="th-reis">' +
      (G.etappes || []).map(function (e) {
        if (!speelbaar(e)) return '<div class="th-blok soon"><span class="ico">' + e.icoon + "</span><b>" + esc(e.titel) + '</b><small>📱 In de app</small></div>';
        var klaar = heeftStempel(e), pl = plaatsenIn(e), goed = pl.filter(function (p) { return gekend(p.id) || ((B(p.id) || {}).r || 0) >= 1; }).length;
        return '<button type="button" class="th-blok' + (vol && vol.id === e.id ? " huidig" : "") + '" data-kies="' + e.id + '"><span class="ico">' + e.icoon + (klaar ? '<i class="seal">✓</i>' : "") + "</span><b>" + esc(e.titel) +
          "</b><small>" + (klaar ? "Stempel ✓" : goed + "/" + pl.length + " goed") + '</small><span class="th-bar klein"><b style="width:' + Math.max(4, 100 * voortgang(e)) + "%;" + (klaar ? "background:#7BD389" : "") + '"></b></span></button>';
      }).join("") + "</div>";
    root.innerHTML = html;
    var heeftCarib = ps.some(function (p) { return p.kaart === "caribisch"; });
    var k = caribisch ? KAARTEN.caribisch : groepKaart();
    var houder = root.querySelector(".th-kaart");
    if (thuisView) thuisView.ro.disconnect();
    thuisView = new KaartView(houder, {
      kaart: k, namen: true, sets: kaartSets,
      opTik: function (q) { verken(k, q); },
      overlay: function (vw) {
        var u = vw.eenheid();
        return ps.filter(function (p) { return !p.vlak && !p.provincie && kaartVan(p) === k && punt(p) && stapVan(p.id); }).map(function (p) {
          var g = stapVan(p.id) === 2; return '<circle cx="' + p.x + '" cy="' + p.y + '" r="' + (g ? 4.5 : 3.5) * u + '" fill="' + (g ? K.geel : "#fff") + '" stroke="' + (g ? "#fff" : "rgba(23,51,73,.35)") + '" stroke-width="' + (g ? 2 : 1.2) + '" vector-effect="non-scaling-stroke"/>';
        }).join("");
      },
      html: function (vw) { return verkenLabel && verkenLabel.k === k ? label(vw, verkenLabel.q, verkenLabel.t, -26) : ""; }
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
    if (t.getAttribute("data-a") === "vrij") return waarLigt(vrijVragen(), {});
    var id = t.getAttribute("data-e"); if (id) return startEtappe(G.etappes.filter(function (e) { return e.id === id; })[0]);
    id = t.getAttribute("data-kies"); if (id) return kiesMenu(G.etappes.filter(function (e) { return e.id === id; })[0]);
  });
  function kiesMenu(e) {
    var s = openScherm(); s.classList.add("ts-menu");
    s.innerHTML = '<div class="ts-menukaart"><div class="ts-groot">' + e.icoon + "</div><h2>" + esc(e.titel) + "</h2>" +
      (e.herhaling ? "" : '<button type="button" class="ts-knop wit" data-a="leren">📖 Leren: wat is dit?</button><button type="button" class="ts-knop wit" data-a="oefenen">📍 Oefenen: waar ligt…?</button>') +
      '<button type="button" class="ts-knop geel" data-a="proef">' + (heeftStempel(e) ? "🏅 Meesterproef nog een keer" : "🏅 Meesterproef") + '</button><button type="button" class="ts-link" data-a="sluit">Annuleren</button></div>';
    s.addEventListener("click", function (ev) {
      if (ev.target === s) return sluitScherm();
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a"); if (a === "sluit") return sluitScherm();
      kies(e); sluitScherm();
      if (a === "leren") watIsDit(e); else if (a === "oefenen") waarLigt(oefenvragen(e), { etappe: e }); else if (a === "proef") waarLigt(proefvragen(e), { etappe: e, proef: true });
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
  }).catch(function () {
    var l = document.getElementById("topo-laden"); if (l) l.textContent = "De kaart kon niet worden geladen. Probeer de pagina opnieuw te laden.";
  });
})();
