/*
 * ArtGames Rekenen op de website.
 * Per groep een reis van etappes (Snap het → Oefen → Meesterproef → stempel) en "Vlot rekenen"
 * om splitsingen en tafels te onthouden. De sommen worden hier gemaakt, er zijn geen databestanden.
 * Gebaseerd op de kerndoelen rekenen en wiskunde (SLO, 2026) en de SLO-tussendoelen (2017).
 * Voortgang blijft in deze browser (localStorage), net als bij de andere spellen.
 */
(function () {
  "use strict";

  // ================================================================ hulpjes
  function rnd(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
  function kies(a) { return a[Math.floor(Math.random() * a.length)]; }
  function schud(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /** Getal op z'n Nederlands: 12.500 en 3,5 */
  function g(x) {
    var neg = x < 0; x = Math.abs(x);
    var r = Math.round(x * 1000) / 1000, heel = Math.floor(r), rest = Math.round((r - heel) * 1000);
    var s = heel >= 10000 ? String(heel).replace(/\B(?=(\d{3})+(?!\d))/g, ".") : String(heel);
    if (rest) s += "," + ("00" + rest).slice(-3).replace(/0+$/, "");
    return (neg ? "−" : "") + s;
  }
  /** Bedrag in centen → "€ 7,05" of "€ 7" */
  function euro(c) { return "€ " + (c % 100 ? Math.floor(c / 100) + "," + ("0" + (c % 100)).slice(-2) : String(c / 100)); }
  function uniek(lijst, n, maak) { var uit = lijst.slice(), p = 0; while (uit.length < n && p++ < 200) { var x = maak(); if (uit.indexOf(x) < 0) uit.push(x); } return uit; }
  /** Keuzes: eerste is goed. */
  function keuzes(goed, fout) { return schud([{ h: goed, g: true }].concat(fout.map(function (f) { return { h: f, g: false }; }))); }

  // ================================================================ modellen (SVG)
  var ROOD = "#e0565b", BLAUW = "#3f7fe0", GROEN = "#3fae6b", ORANJE = "#f39a2b", INKT = "#173349";
  function svg(w, h, inner, cls, zoom) { return '<svg class="rm ' + (cls || "") + '" viewBox="0 0 ' + w + " " + h + '" width="' + Math.round(w * (zoom || 1)) + '" style="max-width:100%;height:auto" aria-hidden="true">' + inner + "</svg>"; }

  /** Rekenrek: bovenste rij a kralen naar links, onderste rij b. */
  function rekenrek(a, b) {
    var s = "", w = 320;
    [a, b].forEach(function (n, r) {
      var y = 26 + r * 40;
      s += '<line x1="8" y1="' + y + '" x2="' + (w - 8) + '" y2="' + y + '" stroke="#9aa5ab" stroke-width="3"/>';
      for (var i = 0; i < 10; i++) {
        var aan = i < n, x = aan ? 22 + i * 25 : w - 22 - (9 - i) * 25;
        s += '<circle cx="' + x + '" cy="' + y + '" r="11.5" fill="' + (i < 5 ? ROOD : "#fff") + '" stroke="' + ROOD + '" stroke-width="2.5" opacity="' + (aan ? 1 : 0.28) + '"/>';
      }
    });
    return svg(w, 92, '<rect x="2" y="4" width="' + (w - 4) + '" height="84" rx="12" fill="#fbf3e6" stroke="#d9c7a8" stroke-width="3"/>' + s, "", 1.3);
  }
  /** Blokjes: honderdtallen (platen), tientallen (staven) en losse. */
  function mab(n) {
    var h = Math.floor(n / 100), t = Math.floor(n % 100 / 10), e = n % 10, s = "", x = 6, c = 6;
    for (var i = 0; i < h; i++) {
      s += '<rect x="' + x + '" y="6" width="' + 10 * c + '" height="' + 10 * c + '" fill="' + BLAUW + '" rx="2"/>';
      for (var k = 1; k < 10; k++) s += '<line x1="' + (x + k * c) + '" y1="6" x2="' + (x + k * c) + '" y2="' + (6 + 10 * c) + '" stroke="#fff" stroke-opacity=".45"/><line x1="' + x + '" y1="' + (6 + k * c) + '" x2="' + (x + 10 * c) + '" y2="' + (6 + k * c) + '" stroke="#fff" stroke-opacity=".45"/>';
      x += 10 * c + 8;
    }
    for (i = 0; i < t; i++) {
      s += '<rect x="' + x + '" y="6" width="' + c + '" height="' + 10 * c + '" fill="' + GROEN + '" rx="1.5"/>';
      for (k = 1; k < 10; k++) s += '<line x1="' + x + '" y1="' + (6 + k * c) + '" x2="' + (x + c) + '" y2="' + (6 + k * c) + '" stroke="#fff" stroke-opacity=".55"/>';
      x += c + 5;
    }
    if (t) x += 4;
    for (i = 0; i < e; i++) s += '<rect x="' + (x + Math.floor(i / 5) * (c + 4)) + '" y="' + (6 + 10 * c - (i % 5 + 1) * (c + 2) + 2) + '" width="' + c + '" height="' + c + '" fill="' + ORANJE + '" rx="1"/>';
    if (e) x += Math.ceil(e / 5) * (c + 4);
    return svg(Math.max(x + 4, 40), 10 * c + 12, s, "", 2.2);
  }
  /** a groepjes van b stippen. */
  function groepjes(a, b) {
    var s = "", kol = b <= 4 ? 2 : b <= 6 ? 3 : b <= 9 ? 3 : 5, rij = Math.ceil(b / kol), d = 14, bw = kol * d + 12, bh = rij * d + 12;
    var perRij = a <= 5 ? a : Math.ceil(a / 2), w = perRij * (bw + 8) + 4, h = Math.ceil(a / perRij) * (bh + 8) + 4;
    for (var i = 0; i < a; i++) {
      var x0 = 4 + (i % perRij) * (bw + 8), y0 = 4 + Math.floor(i / perRij) * (bh + 8);
      s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + bw + '" height="' + bh + '" rx="10" fill="#fff" stroke="#f2c38b" stroke-width="2"/>';
      for (var j = 0; j < b; j++) s += '<circle cx="' + (x0 + 6 + d / 2 + (j % kol) * d) + '" cy="' + (y0 + 6 + d / 2 + Math.floor(j / kol) * d) + '" r="5.2" fill="' + ORANJE + '"/>';
    }
    return svg(w, h, s, "", a * b > 40 ? 1.3 : 1.7);
  }
  /** n stippen in rijen van 10 (met een vijfstructuur), of in twee groepjes (splitsOp) in rijen van 5. */
  function stippen(n, splitsOp) {
    var s = "", d = 22;
    if (splitsOp) {
      var groepen = [splitsOp, n - splitsOp], x0 = 6, hoogte = 0;
      groepen.forEach(function (m, gi) {
        for (var i = 0; i < m; i++) s += '<circle cx="' + (x0 + 11 + (i % 5) * d) + '" cy="' + (14 + Math.floor(i / 5) * d) + '" r="8" fill="' + (gi ? BLAUW : ORANJE) + '"/>';
        hoogte = Math.max(hoogte, Math.ceil(m / 5)); x0 += Math.min(m, 5) * d + 30;
      });
      return svg(x0 - 24, hoogte * d + 8, s, "", 1.4);
    }
    for (var i = 0; i < n; i++) {
      var r = Math.floor(i / 10), k = i % 10, x = 14 + k * d + (k >= 5 ? 8 : 0), y = 14 + r * d;
      s += '<circle cx="' + x + '" cy="' + y + '" r="8" fill="' + ORANJE + '"/>';
    }
    return svg(10 * d + 20, Math.ceil(n / 10) * d + 8, s, "", 1.4);
  }
  /** Getallenlijn. o: { pijl, labels:[...], streep (afstand kleine streepjes), sprongen:[[van,naar],...] } */
  function lijnSVG(min, max, o) {
    o = o || {}; var w = 600, x0 = 26, x1 = w - 26, y = o.sprongen ? 78 : 48, s = "";
    function X(v) { return x0 + (v - min) / (max - min) * (x1 - x0); }
    s += '<line x1="' + x0 + '" y1="' + y + '" x2="' + x1 + '" y2="' + y + '" stroke="' + INKT + '" stroke-width="3" stroke-linecap="round"/>';
    var st = o.streep || (max - min) / 10, gs = o.groot || (max - min) / 10, nst = Math.round((max - min) / st);
    for (var k = 0; k <= nst; k++) { var v = min + k * st, q = (v - min) / gs, groot = Math.abs(q - Math.round(q)) < 1e-6 || k === nst; s += '<line x1="' + X(v) + '" y1="' + (y - (groot ? 10 : 6)) + '" x2="' + X(v) + '" y2="' + (y + (groot ? 10 : 6)) + '" stroke="' + INKT + '" stroke-width="' + (groot ? 2.5 : 1.5) + '"/>'; }
    (o.labels || [min, max]).forEach(function (v) { s += '<text x="' + X(v) + '" y="' + (y + 32) + '" text-anchor="middle" font-size="19" font-weight="800" fill="' + INKT + '">' + g(v) + "</text>"; });
    (o.sprongen || []).forEach(function (sp) {
      var a = X(sp[0]), b = X(sp[1]), m = (a + b) / 2, hgt = Math.min(46, 18 + Math.abs(b - a) / 6);
      s += '<path d="M' + a + " " + (y - 4) + " Q" + m + " " + (y - 4 - hgt * 2) + " " + b + " " + (y - 4) + '" fill="none" stroke="' + ORANJE + '" stroke-width="3"/>' +
        '<text x="' + m + '" y="' + (y - 8 - hgt) + '" text-anchor="middle" font-size="16" font-weight="800" fill="' + ORANJE + '">' + (sp[1] > sp[0] ? "+" : "−") + g(Math.abs(sp[1] - sp[0])) + "</text>";
    });
    if (o.pijl != null) s += '<path d="M' + X(o.pijl) + " " + (y - 12) + " l-9 -16 h18 z" + '" fill="' + ROOD + '"/>';
    return svg(w, y + 44, s, "rm-lijn");
  }
  function klokSVG(h, m, grootte) {
    var s = '<circle cx="100" cy="100" r="92" fill="#fff" stroke="' + INKT + '" stroke-width="6"/>';
    for (var i = 0; i < 60; i++) { var a = i * Math.PI / 30, l = i % 5 ? 6 : 12; s += '<line x1="' + (100 + 86 * Math.sin(a)) + '" y1="' + (100 - 86 * Math.cos(a)) + '" x2="' + (100 + (86 - l) * Math.sin(a)) + '" y2="' + (100 - (86 - l) * Math.cos(a)) + '" stroke="' + INKT + '" stroke-width="' + (i % 5 ? 1.5 : 3) + '"/>'; }
    for (i = 1; i <= 12; i++) { a = i * Math.PI / 6; s += '<text x="' + (100 + 62 * Math.sin(a)) + '" y="' + (100 - 62 * Math.cos(a) + 7) + '" text-anchor="middle" font-size="20" font-weight="800" fill="' + INKT + '">' + i + "</text>"; }
    var ah = ((h % 12) + m / 60) * Math.PI / 6, am = m * Math.PI / 30;
    s += '<line x1="100" y1="100" x2="' + (100 + 44 * Math.sin(ah)) + '" y2="' + (100 - 44 * Math.cos(ah)) + '" stroke="' + INKT + '" stroke-width="9" stroke-linecap="round"/>';
    s += '<line x1="100" y1="100" x2="' + (100 + 72 * Math.sin(am)) + '" y2="' + (100 - 72 * Math.cos(am)) + '" stroke="' + ROOD + '" stroke-width="5" stroke-linecap="round"/>';
    s += '<circle cx="100" cy="100" r="7" fill="' + INKT + '"/>';
    return '<svg class="rm rm-klok" viewBox="0 0 200 200" width="' + (grootte || 190) + '" aria-hidden="true">' + s + "</svg>";
  }
  var GELD = { 5: "5 cent", 10: "10 cent", 20: "20 cent", 50: "50 cent", 100: "1 euro", 200: "2 euro", 500: "5 euro", 1000: "10 euro", 2000: "20 euro", 5000: "50 euro" };
  function geldSVG(c) {
    if (c >= 500) {
      var kl = { 500: "#9aa3ad", 1000: "#e2675c", 2000: "#4d8ad6", 5000: "#ef9b38" }[c];
      return '<svg class="rm-geld briefje" viewBox="0 0 96 52" aria-hidden="true"><rect x="2" y="2" width="92" height="48" rx="6" fill="' + kl + '"/><rect x="8" y="8" width="80" height="36" rx="4" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="2"/><text x="48" y="34" text-anchor="middle" font-size="20" font-weight="900" fill="#fff">€' + c / 100 + "</text></svg>";
    }
    var r = { 5: 17, 10: 16, 20: 18, 50: 20, 100: 19, 200: 21 }[c], koper = c === 5, euroM = c >= 100;
    var buiten = euroM ? (c === 100 ? "#e7c25a" : "#cfd5da") : koper ? "#c8793e" : "#e7c25a", binnen = euroM ? (c === 100 ? "#cfd5da" : "#e7c25a") : buiten;
    return '<svg class="rm-geld munt" viewBox="0 0 46 46" style="width:' + Math.round((2 * r + 6) * 1.4) + 'px" aria-hidden="true"><circle cx="23" cy="23" r="' + r + '" fill="' + buiten + '" stroke="rgba(0,0,0,.25)" stroke-width="1.5"/>' +
      (euroM ? '<circle cx="23" cy="23" r="' + (r - 5) + '" fill="' + binnen + '"/>' : "") +
      '<text x="23" y="' + (euroM ? 28 : 27) + '" text-anchor="middle" font-size="' + (euroM ? 13 : 12) + '" font-weight="900" fill="#4a3a17">' + (euroM ? "€" + c / 100 : c + "c") + "</text></svg>";
  }
  function geldRij(lijst) { return '<div class="rm-geldrij">' + lijst.map(geldSVG).join("") + "</div>"; }
  /** Liniaal met een potlood van `start` tot `start + lengte` cm. */
  function liniaal(lengte, start) {
    var cm = 34, w = 15 * cm + 30, s = "", x0 = 15;
    s += '<rect x="' + (x0 + start * cm) + '" y="10" width="' + (lengte * cm - 22) + '" height="22" rx="4" fill="#ffd447" stroke="#c7a537" stroke-width="2"/>' +
      '<path d="M' + (x0 + (start + lengte) * cm - 22) + " 10 l22 11 l-22 11 z" + '" fill="#f6d9a8" stroke="#c7a537" stroke-width="2"/>' +
      '<path d="M' + (x0 + (start + lengte) * cm - 7) + " 17.5 l7 3.5 l-7 3.5 z" + '" fill="' + INKT + '"/>' +
      '<rect x="' + (x0 + start * cm) + '" y="10" width="12" height="22" fill="#e8a0a0"/>';
    s += '<rect x="2" y="40" width="' + (w - 4) + '" height="54" rx="6" fill="#fdf7e3" stroke="#c9b98a" stroke-width="2"/>';
    for (var i = 0; i <= 150; i++) { var x = x0 + i * cm / 10, l = i % 10 ? (i % 5 ? 9 : 14) : 20; s += '<line x1="' + x + '" y1="41" x2="' + x + '" y2="' + (41 + l) + '" stroke="' + INKT + '" stroke-width="' + (i % 10 ? 1 : 1.8) + '"/>'; if (!(i % 10)) s += '<text x="' + x + '" y="84" text-anchor="middle" font-size="15" font-weight="800" fill="' + INKT + '">' + i / 10 + "</text>"; }
    return svg(w, 98, s, "rm-liniaal");
  }
  /** Staafdiagram: data [[naam, waarde], ...] */
  function staafSVG(data, stap, max, titel) {
    var w = 420, h = 250, l = 44, b = 200, t = 20, bw = (w - l - 20) / data.length, s = "";
    for (var v = 0; v <= max; v += stap) { var y = b - v / max * (b - t); s += '<line x1="' + l + '" y1="' + y + '" x2="' + (w - 10) + '" y2="' + y + '" stroke="#d6dde1" stroke-width="1.5"/><text x="' + (l - 8) + '" y="' + (y + 5) + '" text-anchor="end" font-size="14" font-weight="700" fill="' + INKT + '">' + v + "</text>"; }
    var kleuren = ["#f39a2b", "#3f7fe0", "#3fae6b", "#e0565b", "#9b7bf0"];
    data.forEach(function (d, i) {
      var x = l + i * bw + bw * 0.18, hh = d[1] / max * (b - t);
      s += '<rect x="' + x + '" y="' + (b - hh) + '" width="' + bw * 0.64 + '" height="' + hh + '" rx="5" fill="' + kleuren[i % 5] + '"/>' +
        '<text x="' + (x + bw * 0.32) + '" y="' + (b + 24) + '" text-anchor="middle" font-size="22">' + d[0].split(" ")[0] + "</text>" +
        '<text x="' + (x + bw * 0.32) + '" y="' + (b + 44) + '" text-anchor="middle" font-size="13" font-weight="700" fill="' + INKT + '">' + esc(d[0].split(" ").slice(1).join(" ")) + "</text>";
    });
    s += '<line x1="' + l + '" y1="' + b + '" x2="' + (w - 10) + '" y2="' + b + '" stroke="' + INKT + '" stroke-width="2.5"/>';
    return (titel ? '<div class="rm-titel">' + esc(titel) + "</div>" : "") + svg(w, h, s, "rm-staaf");
  }
  /** Verhoudingstabel: rijen [[kop, a, b, ...], [kop, ...]]; "?" wordt een vraagvakje. */
  function vtabel(rijen) {
    return '<table class="rm-vtabel">' + rijen.map(function (r) { return "<tr>" + r.map(function (c, i) { return i ? "<td" + (c === "?" ? ' class="vraag"' : "") + ">" + esc(c) + "</td>" : "<th>" + esc(c) + "</th>"; }).join("") + "</tr>"; }).join("") + "</table>";
  }
  function stappen(regels) { return '<div class="rm-stappen">' + regels.map(function (r) { return "<div>" + r + "</div>"; }).join("") + "</div>"; }

  // ---------------------------------------------------------------- modellen voor groep 3 en 6
  var NOEMER = { 2: "half", 3: "derde", 4: "vierde", 5: "vijfde", 6: "zesde", 7: "zevende", 8: "achtste", 9: "negende", 10: "tiende", 12: "twaalfde", 15: "vijftiende", 16: "zestiende", 20: "twintigste", 100: "honderdste" };
  var GW = ["nul", "een", "twee", "drie", "vier", "vijf", "zes", "zeven", "acht", "negen", "tien", "elf", "twaalf", "dertien", "veertien", "vijftien", "zestien", "zeventien", "achttien", "negentien"];
  var TW = ["", "", "twintig", "dertig", "veertig", "vijftig", "zestig", "zeventig", "tachtig", "negentig"];
  function w100(n) { if (n < 20) return GW[n]; var e = n % 10; return e ? GW[e] + (e === 2 || e === 3 ? "ën" : "en") + TW[Math.floor(n / 10)] : TW[n / 10]; }
  function w1000(n) { var h = Math.floor(n / 100), r = n % 100; return (h ? (h === 1 ? "honderd" : GW[h] + "honderd") : "") + (r ? w100(r) : ""); }
  /** 46389 → "zesenveertigduizend driehonderdnegenentachtig" */
  function getalWoord(n) { if (!n) return "nul"; var d = Math.floor(n / 1000), r = n % 1000; return (d ? (d === 1 ? "duizend" : w1000(d) + "duizend") : "") + (r ? (d ? " " : "") + w1000(r) : ""); }
  function breukWoord(t, n) { if (n === 2) return t === 1 ? "een half" : GW[t] + " halven"; return (t === 1 ? "een" : GW[t] || t) + " " + (NOEMER[n] || n + "ste"); }
  /** Breuk met een liggende streep. Zonder opmaak leest hij als "3/4". */
  function br(t, n) { return '<span class="br"><span>' + t + "</span><i>/</i><span>" + n + "</span></span>"; }
  function breukSVG(t, n, vorm, kleur) {
    var s = "", k = kleur || ORANJE, i;
    if (vorm === "taart") {
      for (i = 0; i < n; i++) {
        var a0 = i / n * 2 * Math.PI - Math.PI / 2, a1 = (i + 1) / n * 2 * Math.PI - Math.PI / 2;
        s += '<path d="M60 60 L' + (60 + 52 * Math.cos(a0)).toFixed(2) + " " + (60 + 52 * Math.sin(a0)).toFixed(2) + " A52 52 0 0 1 " + (60 + 52 * Math.cos(a1)).toFixed(2) + " " + (60 + 52 * Math.sin(a1)).toFixed(2) + ' Z" fill="' + (i < t ? k : "#fff") + '" stroke="' + INKT + '" stroke-width="2.5" stroke-linejoin="round"/>';
      }
      return svg(120, 120, s, "", 1.5);
    }
    var w = 300;
    for (i = 0; i < n; i++) s += '<rect x="' + (4 + i * w / n) + '" y="4" width="' + w / n + '" height="40" fill="' + (i < t ? k : "#fff") + '" stroke="' + INKT + '" stroke-width="2.5"/>';
    return svg(w + 8, 48, s, "rm-strook", 1.2);
  }
  var VORMEN = { cirkel: 0, vierkant: 4, driehoek: 3, rechthoek: 4, vijfhoek: 5, zeshoek: 6 };
  function vormSVG(v, kl) {
    var s;
    if (v === "cirkel") s = '<circle cx="50" cy="50" r="40"/>';
    else if (v === "vierkant") s = '<rect x="14" y="14" width="72" height="72" rx="2"/>';
    else if (v === "rechthoek") s = '<rect x="4" y="27" width="92" height="46" rx="2"/>';
    else if (v === "driehoek") s = '<path d="M50 10 L91 86 L9 86 Z" stroke-linejoin="round"/>';
    else { var n = VORMEN[v], p = []; for (var i = 0; i < n; i++) { var a = i / n * 2 * Math.PI - Math.PI / 2; p.push((50 + 43 * Math.cos(a)).toFixed(1) + " " + (53 + 43 * Math.sin(a)).toFixed(1)); } s = '<path d="M' + p.join(" L") + ' Z" stroke-linejoin="round"/>'; }
    return '<svg class="rm rm-vorm" viewBox="0 0 100 100" width="110" aria-hidden="true"><g fill="' + (kl || BLAUW) + '" stroke="' + INKT + '" stroke-width="3">' + s + "</g></svg>";
  }
  function dobbel(n) {
    var P = { 1: [[2, 2]], 2: [[1, 1], [3, 3]], 3: [[1, 1], [2, 2], [3, 3]], 4: [[1, 1], [3, 1], [1, 3], [3, 3]], 5: [[1, 1], [3, 1], [2, 2], [1, 3], [3, 3]], 6: [[1, 1], [3, 1], [1, 2], [3, 2], [1, 3], [3, 3]] }[n];
    return '<svg class="rm" viewBox="0 0 80 80" width="96" aria-hidden="true"><rect x="3" y="3" width="74" height="74" rx="14" fill="#fff" stroke="' + INKT + '" stroke-width="3"/>' + P.map(function (p) { return '<circle cx="' + p[0] * 20 + '" cy="' + p[1] * 20 + '" r="7" fill="' + INKT + '"/>'; }).join("") + "</svg>";
  }
  /** a stippen in rijen van 5, de laatste b zijn weggestreept. */
  function wegStippen(a, b) {
    var s = "", d = 26;
    for (var i = 0; i < a; i++) {
      var x = 16 + (i % 5) * d, y = 16 + Math.floor(i / 5) * d, weg = i >= a - b;
      s += '<circle cx="' + x + '" cy="' + y + '" r="9" fill="' + ORANJE + '" opacity="' + (weg ? 0.3 : 1) + '"/>' + (weg ? '<path d="M' + (x - 9) + " " + (y - 9) + " l18 18 M" + (x + 9) + " " + (y - 9) + ' l-18 18" stroke="' + ROOD + '" stroke-width="3" stroke-linecap="round"/>' : "");
    }
    return svg(5 * d + 6, Math.ceil(a / 5) * d + 6, s, "", 1.4);
  }
  /** Potloden A, B, C van l[i] cm, links gelijk. */
  function potloden(l) {
    var s = "", cm = 22;
    l.forEach(function (x, i) {
      var y = 8 + i * 38, w = x * cm;
      s += '<text x="6" y="' + (y + 18) + '" font-size="18" font-weight="900" fill="' + INKT + '">' + "ABC"[i] + "</text>" +
        '<rect x="30" y="' + y + '" width="' + (w - 18) + '" height="22" rx="4" fill="' + ["#ffd447", "#7fc4ff", "#ff9f9f"][i] + '" stroke="' + INKT + '" stroke-width="1.5"/>' +
        '<path d="M' + (12 + w) + " " + y + " l18 11 l-18 11 z" + '" fill="#f6d9a8" stroke="' + INKT + '" stroke-width="1.5" stroke-linejoin="round"/>';
    });
    return svg(30 + 14 * cm + 14, l.length * 38 + 8, s, "", 1.2);
  }
  /** Rechthoek van l bij b, met hokjes (raster) of met maten erlangs. */
  function rechthoek(l, b, o) {
    o = o || {}; var c = Math.min(34, Math.floor(300 / Math.max(l, b))), s = "", x0 = 62, y0 = 12, W = l * c, H = b * c, i;
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '" fill="#cfe6ff" stroke="' + INKT + '" stroke-width="3"/>';
    if (o.raster) {
      for (i = 1; i < l; i++) s += '<line x1="' + (x0 + i * c) + '" y1="' + y0 + '" x2="' + (x0 + i * c) + '" y2="' + (y0 + H) + '" stroke="' + BLAUW + '" stroke-opacity=".5"/>';
      for (i = 1; i < b; i++) s += '<line x1="' + x0 + '" y1="' + (y0 + i * c) + '" x2="' + (x0 + W) + '" y2="' + (y0 + i * c) + '" stroke="' + BLAUW + '" stroke-opacity=".5"/>';
    }
    if (o.maten) s += '<text x="' + (x0 + W / 2) + '" y="' + (y0 + H + 26) + '" text-anchor="middle" font-size="18" font-weight="800" fill="' + INKT + '">' + l + " " + o.maten + "</text>" +
      '<text x="' + (x0 - 8) + '" y="' + (y0 + H / 2 + 6) + '" text-anchor="end" font-size="18" font-weight="800" fill="' + INKT + '">' + b + " " + o.maten + "</text>";
    return svg(x0 + W + 12, y0 + H + (o.maten ? 36 : 12), s, "", 1.15);
  }
  /** Lijngrafiek: data [[label, waarde], ...], rasterlijn per stap, getal per labelStap. */
  function lijnGrafiek(data, max, stap, labelStap, titel) {
    var w = 440, b = 206, t = 14, l = 44, dx = (w - l - 30) / (data.length - 1), s = "";
    for (var v = 0; v <= max; v += stap) { var y = b - v / max * (b - t); s += '<line x1="' + l + '" y1="' + y + '" x2="' + (w - 10) + '" y2="' + y + '" stroke="#d6dde1" stroke-width="' + (v % labelStap ? 1 : 1.6) + '"/>' + (v % labelStap ? "" : '<text x="' + (l - 8) + '" y="' + (y + 5) + '" text-anchor="end" font-size="14" font-weight="700" fill="' + INKT + '">' + v + "</text>"); }
    var pt = data.map(function (d, i) { return [l + 14 + i * dx, b - d[1] / max * (b - t)]; });
    s += '<polyline points="' + pt.map(function (p) { return p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(" ") + '" fill="none" stroke="' + ROOD + '" stroke-width="3.5" stroke-linejoin="round"/>';
    pt.forEach(function (p, i) { s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5.5" fill="' + ROOD + '"/><text x="' + p[0] + '" y="' + (b + 22) + '" text-anchor="middle" font-size="14" font-weight="700" fill="' + INKT + '">' + data[i][0] + "</text>"; });
    s += '<line x1="' + l + '" y1="' + b + '" x2="' + (w - 10) + '" y2="' + b + '" stroke="' + INKT + '" stroke-width="2.5"/>';
    return (titel ? '<div class="rm-titel">' + esc(titel) + "</div>" : "") + svg(w, b + 32, s, "rm-staaf");
  }
  var LADDERS = { m: ["km", "hm", "dam", "m", "dm", "cm", "mm"], l: ["l", "dl", "cl", "ml"], g: ["kg", "hg", "dag", "g"] };
  /** Meetladder: elke tree naar beneden is × 10. */
  function ladder(soort, aan) {
    return '<div class="rm-ladder">' + LADDERS[soort].map(function (x, i) { return '<span style="margin-top:' + i * 14 + 'px"' + (aan && aan.indexOf(x) >= 0 ? ' class="aan"' : "") + ">" + x + "</span>"; }).join("") + '<small>elke tree omlaag: × 10</small></div>';
  }
  function rijTel(a, b, terug) { var r = []; for (var i = 1; i <= b; i++) r.push(terug ? a - i : a + i); return r.join(", "); }
  function dag(i) { return ["maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag", "zondag"][(i % 7 + 7) % 7]; }
  function duurWoord(m) { return m < 60 ? m + " minuten" : Math.floor(m / 60) + " uur" + (m % 60 ? " en " + m % 60 + " minuten" : ""); }
  function dig(min) { return digitaal(Math.floor(min / 60), min % 60); }
  /** Willekeurige munten/briefjes die samen precies c zijn (niet altijd de kortste manier). */
  function losGeld(c, munten) { var r = [], p = 0; while (c > 0 && p++ < 50) { var ok = munten.filter(function (m) { return m <= c; }); var m = kies(ok.slice(-2)); r.push(m); c -= m; } return r.sort(function (a, b) { return b - a; }); }
  /** Rijgen met duizendtallen, honderdtallen, tientallen en losse. */
  function rijgAlles(a, b, min) {
    var r = [], x = a;
    [b - b % 1000, b % 1000 - b % 100, b % 100 - b % 10, b % 10].forEach(function (d) { if (d) { var y = min ? x - d : x + d; r.push(x + (min ? " − " : " + ") + d + " = " + y); x = y; } });
    r[r.length - 1] = r[r.length - 1].replace(/= (\d+)$/, "= <b>$1</b>"); return r;
  }
  /** Foute breuk-keuzes zonder dubbele. */
  function breukKeuzes(t, n, kandidaten) {
    var gezien = {}, uit = []; gezien[t + "/" + n] = 1;
    kandidaten.forEach(function (k) { var key = k[0] + "/" + k[1]; if (!gezien[key] && k[0] > 0 && k[1] > 0 && k[0] !== k[1] && k[0] * n !== k[1] * t && uit.length < 3) { gezien[key] = 1; uit.push(br(k[0], k[1])); } });
    return keuzes(br(t, n), uit);
  }
  var VORMUITLEG = { cirkel: "Een <b>cirkel</b> is rond en heeft geen hoeken.", vierkant: "Een <b>vierkant</b> heeft 4 hoeken en 4 even lange zijden.", rechthoek: "Een <b>rechthoek</b> heeft 4 hoeken: twee lange en twee korte zijden.", driehoek: "Een <b>driehoek</b> heeft 3 hoeken en 3 zijden." };

  // ---------------------------------------------------------------- modellen voor groep 7 en 8
  function ggd(a, b) { return b ? ggd(b, a % b) : a; }
  function kgv(a, b) { return a * b / ggd(a, b); }
  function getalWoordGroot(n) { var m = Math.floor(n / 1e6), r = n % 1e6; return (m ? getalWoord(m) + " miljoen" : "") + (r ? (m ? " " : "") + getalWoord(r) : ""); }
  var PLEK = ["eenheden", "tientallen", "honderdtallen", "duizendtallen", "tienduizendtallen", "honderdduizendtallen", "miljoenen"];
  var PLEKAF = { 10: "tientallen", 100: "honderdtallen", 1000: "duizendtallen", 10000: "tienduizendtallen", 100000: "honderdduizendtallen", 1000000: "miljoenen" };
  /** Wat is de waarde van een cijfer (geen 0, komt maar één keer voor). */
  function waardeVraag(maak) {
    var x, s, p;
    do { x = maak(); s = String(x); p = rnd(0, s.length - 1); } while (s[p] === "0" || s.split(s[p]).length > 2);
    var plek = s.length - 1 - p, c = Number(s[p]), w = c * Math.pow(10, plek), fout = [];
    for (var k = 0; k < s.length; k++) if (k !== plek) fout.push(g(c * Math.pow(10, k)));
    return { tekst: "Wat is de waarde van de " + c + " in " + g(x) + "?", keuzes: keuzes(g(w), schud(fout).slice(0, 3)), uitleg: "De " + c + " staat op de plek van de " + PLEK[plek] + ". Dus <b>" + g(w) + "</b>." };
  }
  function honderdveld(p) {
    var s = "";
    for (var i = 0; i < 100; i++) s += '<rect x="' + (4 + (i % 10) * 22) + '" y="' + (4 + Math.floor(i / 10) * 22) + '" width="20" height="20" rx="3" fill="' + (i < p ? ORANJE : "#fff") + '" stroke="#d9c7a8" stroke-width="1.5"/>';
    return svg(228, 228, s, "", 1);
  }
  function hoekSVG(d) {
    var ox = d > 90 ? 110 : 30, r = 100, a = d * Math.PI / 180, x = ox + r * Math.cos(a), y = 120 - r * Math.sin(a);
    var s = '<path d="M' + (ox + 120) + " 120 L" + ox + " 120 L" + x.toFixed(1) + " " + y.toFixed(1) + '" fill="none" stroke="' + INKT + '" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>';
    s += d === 90 ? '<path d="M' + ox + " 100 h20 v20" + '" fill="none" stroke="' + ROOD + '" stroke-width="3"/>'
      : '<path d="M' + (ox + 28) + " 120 A28 28 0 0 0 " + (ox + 28 * Math.cos(a)).toFixed(1) + " " + (120 - 28 * Math.sin(a)).toFixed(1) + '" fill="none" stroke="' + ROOD + '" stroke-width="3"/>';
    return svg(ox + 130, 130, s, "", 1.2);
  }
  var KLEUREN = ["#f39a2b", "#3f7fe0", "#3fae6b", "#e0565b", "#9b7bf0"];
  /** Cirkeldiagram: parts [[naam, deel 0..1], ...] */
  function cirkelDiagram(parts, titel) {
    var s = "", a0 = -Math.PI / 2, leg = "";
    parts.forEach(function (p, i) {
      var a1 = a0 + p[1] * 2 * Math.PI;
      s += '<path d="M80 80 L' + (80 + 72 * Math.cos(a0)).toFixed(2) + " " + (80 + 72 * Math.sin(a0)).toFixed(2) + " A72 72 0 " + (p[1] > 0.5 ? 1 : 0) + " 1 " + (80 + 72 * Math.cos(a1)).toFixed(2) + " " + (80 + 72 * Math.sin(a1)).toFixed(2) + ' Z" fill="' + KLEUREN[i] + '" stroke="#fff" stroke-width="2.5"/>';
      leg += '<span><i style="background:' + KLEUREN[i] + '"></i>' + esc(p[0]) + "</span>";
      a0 = a1;
    });
    return (titel ? '<div class="rm-titel">' + esc(titel) + "</div>" : "") + svg(160, 160, s, "", 1.25) + '<div class="rm-legenda">' + leg + "</div>";
  }
  function poly(p, f) { return '<path d="M' + p.map(function (q) { return q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" L") + ' Z" fill="' + f + '" stroke="' + INKT + '" stroke-width="2.5" stroke-linejoin="round"/>'; }
  function svgLijn(x1, y1, x2, y2, kl) { return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + (kl || INKT) + '" stroke-opacity=".55" stroke-width="1.5"/>'; }
  function svgTekst(x, y, t, anker) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anker || "middle") + '" font-size="17" font-weight="800" fill="' + INKT + '">' + t + "</text>"; }
  /** Balk van l × b × h (schuin getekend), met blokjes (raster) of maten. */
  function balkSVG(l, b, h, o) {
    o = o || {}; var c = Math.min(34, Math.floor(210 / Math.max(l + b * 0.5, h + b * 0.5))), d = b * c * 0.5, x0 = o.maten ? 62 : 12, y0 = 10 + d, W = l * c, H = h * c, s = "", i;
    s += poly([[x0, y0], [x0 + d, y0 - d], [x0 + W + d, y0 - d], [x0 + W, y0]], "#bcd9ff");
    s += poly([[x0 + W, y0], [x0 + W + d, y0 - d], [x0 + W + d, y0 + H - d], [x0 + W, y0 + H]], "#8fbef5");
    s += '<rect x="' + x0 + '" y="' + y0 + '" width="' + W + '" height="' + H + '" fill="#cfe6ff" stroke="' + INKT + '" stroke-width="2.5"/>';
    if (o.raster) {
      for (i = 1; i < l; i++) s += svgLijn(x0 + i * c, y0 + H, x0 + i * c, y0) + svgLijn(x0 + i * c, y0, x0 + i * c + d, y0 - d);
      for (i = 1; i < h; i++) s += svgLijn(x0, y0 + i * c, x0 + W, y0 + i * c) + svgLijn(x0 + W, y0 + i * c, x0 + W + d, y0 + i * c - d);
      for (i = 1; i < b; i++) { var dj = i * c * 0.5; s += svgLijn(x0 + dj, y0 - dj, x0 + W + dj, y0 - dj) + svgLijn(x0 + W + dj, y0 - dj, x0 + W + dj, y0 + H - dj); }
    }
    if (o.maten) s += svgTekst(x0 + W / 2, y0 + H + 24, l + " " + o.maten) + svgTekst(x0 - 8, y0 + H / 2 + 6, h + " " + o.maten, "end") + svgTekst(x0 + W + d / 2 + 8, y0 + H - d / 2 + 22, b + " " + o.maten, "start");
    return svg(x0 + W + d + (o.maten ? 74 : 12), y0 + H + (o.maten ? 34 : 10), s, "", 1.1);
  }
  function driehoekSVG(b, h) {
    var c = Math.min(30, Math.floor(260 / Math.max(b, h))), x0 = 20, y0 = 12 + h * c, W = b * c, top = x0 + W * 0.35, s = "";
    s += poly([[x0, y0], [x0 + W, y0], [top, y0 - h * c]], "#ffe1b3");
    s += '<line x1="' + top + '" y1="' + (y0 - h * c) + '" x2="' + top + '" y2="' + y0 + '" stroke="' + ROOD + '" stroke-width="2.5" stroke-dasharray="6 5"/><path d="M' + top + " " + (y0 - 14) + " h14 v14" + '" fill="none" stroke="' + ROOD + '" stroke-width="2"/>';
    s += svgTekst(x0 + W / 2, y0 + 24, b + " cm") + svgTekst(top + 18, y0 - h * c / 2, h + " cm", "start");
    return svg(x0 + W + 40, y0 + 32, s, "", 1.1);
  }
  /** Stukje dienstregeling: [station, minuten] → tabel. */
  function dienstregeling(rij) { return vtabel([["station", "vertrek"]].concat(rij.map(function (r) { return [r[0], dig(r[1])]; }))); }
  function uu(min) { min = (min % 1440 + 1440) % 1440; return ("0" + Math.floor(min / 60)).slice(-2) + "." + ("0" + min % 60).slice(-2); }
  var BREUKPROCENT = [[1, 2, 50], [1, 4, 25], [3, 4, 75], [1, 5, 20], [2, 5, 40], [3, 5, 60], [4, 5, 80], [1, 10, 10], [3, 10, 30], [7, 10, 70], [9, 10, 90], [1, 20, 5], [1, 8, 12.5], [1, 100, 1]];
  function procentUitleg(pc, y) {
    var t = y / 10;
    if (pc === 50) return "50% is de helft: " + g(y) + " : 2 = <b>" + g(y / 2) + "</b>.";
    if (pc === 25) return "25% is een kwart: " + g(y) + " : 4 = <b>" + g(y / 4) + "</b>.";
    if (pc === 75) return stappen(["25% is een kwart: " + g(y) + " : 4 = " + g(y / 4), "75% is drie kwart: 3 × " + g(y / 4) + " = <b>" + g(y * 3 / 4) + "</b>"]);
    if (pc === 10) return "10% is een tiende: " + g(y) + " : 10 = <b>" + g(t) + "</b>.";
    if (pc === 1) return "1% is een honderdste: " + g(y) + " : 100 = <b>" + g(y / 100) + "</b>.";
    if (pc === 5) return stappen(["10% = " + g(y) + " : 10 = " + g(t), "5% is de helft daarvan: <b>" + g(t / 2) + "</b>"]);
    if (pc % 10 === 0) return stappen(["10% = " + g(y) + " : 10 = " + g(t), pc + "% = " + pc / 10 + " × " + g(t) + " = <b>" + g(t * pc / 10) + "</b>"]);
    if (pc % 5 === 0) return stappen(["10% = " + g(t) + ", dus 5% = " + g(t / 2), pc + "% = " + Math.floor(pc / 10) + " × " + g(t) + " + " + g(t / 2) + " = <b>" + g(y * pc / 100) + "</b>"]);
    return stappen(["1% = " + g(y) + " : 100 = " + g(y / 100), pc + "% = " + pc + " × " + g(y / 100) + " = <b>" + g(y * pc / 100) + "</b>"]);
  }
  var STATIONS = [["Amersfoort", "Utrecht", "Woerden", "Gouda", "Rotterdam"], ["Zwolle", "Deventer", "Apeldoorn", "Arnhem", "Nijmegen"], ["Groningen", "Assen", "Meppel", "Zwolle", "Amersfoort"]];
  function dienstVraag() {
    var st = kies(STATIONS), t = rnd(6, 20) * 60 + rnd(0, 11) * 5, rij = [];
    st.forEach(function (s, i) { rij.push([s, t]); t += rnd(2, 6) * 5 + (i === 1 ? rnd(1, 4) : 0); });
    var a = rnd(0, 2), b = rnd(a + 1, 4), duur = rij[b][1] - rij[a][1];
    return { tekst: "Hoeveel minuten duurt de rit van " + rij[a][0] + " naar " + rij[b][0] + "?", antw: duur, eenheid: "min", model: dienstregeling(rij), toonModel: true, uitleg: "Vertrek " + rij[a][0] + " " + dig(rij[a][1]) + ", " + rij[b][0] + " " + dig(rij[b][1]) + ". Dat is <b>" + duur + " minuten</b>." };
  }
  function gemiddeldeVraag(n, decimaal) {
    var k = n === 1 ? 3 : kies([4, 5]), gem = rnd(5, 30), r = [], i, som_;
    do { r = []; for (i = 0; i < k - 1; i++) r.push(gem + rnd(-6, 6)); som_ = r.reduce(function (a, b) { return a + b; }, 0); r.push(gem * k - som_ + (decimaal ? rnd(1, k - 1) : 0)); } while (r[k - 1] < 1 || r[k - 1] > 60);
    var tot = r.reduce(function (a, b) { return a + b; }, 0), gm = tot / k;
    var ctx = kies([["Wat is het gemiddelde van " + r.join(", ") + "?", ""], ["Lisa scoort bij " + k + " spelletjes " + r.join(", ") + " punten. Hoeveel punten is dat gemiddeld?", ""], ["De temperatuur was " + k + " dagen lang " + r.join(", ") + " graden. Wat was de gemiddelde temperatuur?", "°"]]);
    return { tekst: ctx[0], antw: gm, eenheid: ctx[1], uitleg: stappen(["Tel alles op: " + r.join(" + ") + " = " + tot, "Deel door " + k + ": " + tot + " : " + k + " = <b>" + g(gm) + "</b>"]) };
  }

  // ================================================================ de sommen
  // Elke maker geeft voor niveau n (1, 2 of 3) een vraag:
  // { tekst, antw (getal) | keuzes [{h, g}] | lijn {min,max,doel,tol,labels,streep} | betaal {doel, geld[]},
  //   model (html, hulp), toonModel (meteen tonen), uitleg (html na een fout), eenheid, spreek }
  function tien(n) { return n + (n === 1 ? " tiental" : " tientallen"); }
  function rijg(a, b) {
    var r = [], x = a; [b - b % 100, b % 100 - b % 10, b % 10].forEach(function (d) { if (d) { r.push(x + " + " + d + " = " + (x + d)); x += d; } });
    r[r.length - 1] = r[r.length - 1].replace(/= (\d+)$/, "= <b>$1</b>"); return r;
  }
  function som(a, op, b) { return g(a) + " " + op + " " + g(b) + " = ?"; }
  function tijdWoorden(h, m) {
    var u = function (x) { x = ((x - 1) % 12 + 12) % 12 + 1; return x; };
    var n = u(h + 1);
    switch (m) {
      case 0: return u(h) + " uur"; case 5: return "5 over " + u(h); case 10: return "10 over " + u(h); case 15: return "kwart over " + u(h);
      case 20: return "10 voor half " + n; case 25: return "5 voor half " + n; case 30: return "half " + n; case 35: return "5 over half " + n;
      case 40: return "10 over half " + n; case 45: return "kwart voor " + n; case 50: return "10 voor " + n; case 55: return "5 voor " + n;
    }
    return u(h) + "." + ("0" + m).slice(-2);
  }
  function digitaal(h, m) { return h + "." + ("0" + m).slice(-2); }
  function tafelTip(a, b) {
    var p = a * b;
    if (b === 10) return a + " × 10: zet een 0 achter de " + a + ". Dat is <b>" + p + "</b>.";
    if (b === 1) return "Eén keer " + a + " is gewoon " + a + "."; // a × 1
    if (b === 2) return a + " × 2 is het dubbele van " + a + ": " + a + " + " + a + " = <b>" + p + "</b>.";
    if (b === 5) return a + " × 10 = " + a * 10 + ". " + a + " × 5 is de helft: <b>" + p + "</b>.";
    if (b === 4) return a + " × 2 = " + a * 2 + ". " + a + " × 4 is het dubbele: <b>" + p + "</b>.";
    if (b === 3) return a + " × 2 = " + a * 2 + ", en nog één " + a + " erbij: <b>" + p + "</b>.";
    if (b === 9) return a + " × 10 = " + a * 10 + ", min één " + a + ": <b>" + p + "</b>.";
    if (b === 6) return a + " × 5 = " + a * 5 + ", plus één " + a + ": <b>" + p + "</b>.";
    if (b === 7) return a + " × 5 = " + a * 5 + ", plus " + a + " × 2 = " + a * 2 + ": <b>" + p + "</b>.";
    if (b === 8) return a + " × 4 = " + a * 4 + ". " + a + " × 8 is het dubbele: <b>" + p + "</b>.";
    return a + " × " + b + " = <b>" + p + "</b>.";
  }
  function tafel(set) {
    return function (n) {
      var b = kies(set), a = n === 1 ? rnd(1, 6) : rnd(1, 10);
      if (n === 3 && Math.random() < 0.5) {
        var p = a * b;
        if (Math.random() < 0.5) return { tekst: "? × " + b + " = " + p, antw: a, uitleg: "Welke keer " + b + " is " + p + "? " + a + " × " + b + " = " + p + ", dus het is <b>" + a + "</b>.", model: groepjes(a, b) };
        var dingen = kies([["zakjes", "snoepjes"], ["dozen", "eieren"], ["rijen", "stoelen"], ["teams", "kinderen"], ["vazen", "bloemen"]]);
        return { tekst: a + " " + dingen[0] + " met elk " + b + " " + dingen[1] + ". Hoeveel " + dingen[1] + " zijn dat samen?", antw: p, model: groepjes(a, b), uitleg: tafelTip(a, b) };
      }
      return { tekst: a + " × " + b + " = ?", antw: a * b, model: groepjes(a, b), toonModel: n === 1 && a <= 5, uitleg: tafelTip(a, b), spreek: a + " keer " + b };
    };
  }
  function tienSprongen(a, b) { // rijgen: eerst tientallen, dan losse (met via het tiental)
    var t = Math.floor(b / 10) * 10, e = b % 10, r = [], tussen = a + t;
    if (t) r.push(a + " + " + t + " = " + tussen);
    if (e) { var tot = Math.ceil((tussen + 1) / 10) * 10 - tussen; if (e > tot && tussen % 10) r.push(tussen + " + " + tot + " = " + (tussen + tot), (tussen + tot) + " + " + (e - tot) + " = <b>" + (a + b) + "</b>"); else r.push(tussen + " + " + e + " = <b>" + (a + b) + "</b>"); }
    return r;
  }
  function minSprongen(a, b) {
    var t = Math.floor(b / 10) * 10, e = b % 10, r = [], tussen = a - t;
    if (t) r.push(a + " − " + t + " = " + tussen);
    if (e) { var tot = tussen % 10; if (e > tot && tot) r.push(tussen + " − " + tot + " = " + (tussen - tot), (tussen - tot) + " − " + (e - tot) + " = <b>" + (a - b) + "</b>"); else r.push(tussen + " − " + e + " = <b>" + (a - b) + "</b>"); }
    return r;
  }
  var FRUIT = ["🍎 appel", "🍌 banaan", "🍓 aardbei", "🍐 peer", "🍇 druif", "🍊 sinaasappel"];
  var SPORT = ["⚽ voetbal", "🏊 zwemmen", "🤸 turnen", "🎾 tennis", "🥋 judo", "🏑 hockey"];
  function diagramVraag(n, groot) {
    var cats = schud(kies([FRUIT, SPORT])).slice(0, 4), stap = groot ? kies([5, 10]) : n === 1 ? 1 : 2, max = groot ? stap * 10 : n === 1 ? 10 : 20;
    var data = cats.map(function (c) { return [c, stap * rnd(1, max / stap - 1)]; });
    while (data.some(function (d, i) { return data.some(function (e, j) { return i !== j && e[1] === d[1]; }); })) data = cats.map(function (c) { return [c, stap * rnd(1, max / stap - 1)]; });
    var thema = cats === FRUIT || FRUIT.indexOf(cats[0]) >= 0 ? "Lievelingsfruit van groep " + (groot ? 5 : 4) : "Lievelingssport van de klas";
    var model = staafSVG(data, groot ? stap * 2 : n === 1 ? 1 : 2, max, thema), naam = function (d) { return d[0].split(" ").slice(1).join(" "); };
    var v = n === 1 ? 0 : n === 2 ? kies([0, 1, 2]) : kies([1, 3, 3]);
    var a = data[0], b = data[1], hoog = data.reduce(function (x, y) { return y[1] > x[1] ? y : x; });
    if (v === 0) return { tekst: "Hoeveel kinderen kiezen " + naam(a) + "?", antw: a[1], model: model, toonModel: true, uitleg: "Kijk waar de staaf van " + naam(a) + " ophoudt en lees links het getal af: <b>" + a[1] + "</b>." };
    if (v === 1) { var x = a[1] > b[1] ? a : b, y = x === a ? b : a; return { tekst: "Hoeveel kinderen kiezen er meer " + naam(x) + " dan " + naam(y) + "?", antw: x[1] - y[1], model: model, toonModel: true, uitleg: naam(x) + ": " + x[1] + ", " + naam(y) + ": " + y[1] + ". " + x[1] + " − " + y[1] + " = <b>" + (x[1] - y[1]) + "</b>." }; }
    if (v === 2) return { tekst: "Wat kiezen de meeste kinderen?", keuzes: keuzes(naam(hoog), data.filter(function (d) { return d !== hoog; }).map(naam)), model: model, toonModel: true, uitleg: "De hoogste staaf is " + naam(hoog) + "." };
    var tot = data.reduce(function (s, d) { return s + d[1]; }, 0);
    return { tekst: "Hoeveel kinderen hebben er in totaal gekozen?", antw: tot, model: model, toonModel: true, uitleg: data.map(function (d) { return d[1]; }).join(" + ") + " = <b>" + tot + "</b>." };
  }
  function geldSplits(c, munten) { var r = []; munten.slice().sort(function (a, b) { return b - a; }).forEach(function (m) { while (c >= m) { r.push(m); c -= m; } }); return r; }

  var GEN = {
    // ---------------------------------------------------------- groep 4
    mab100: function (n) {
      var x = n === 1 ? rnd(11, 59) : rnd(11, 99);
      return { tekst: "Welk getal zie je?", antw: x, model: mab(x), toonModel: true, uitleg: tien(Math.floor(x / 10)) + " en " + x % 10 + " losse: <b>" + x + "</b>." };
    },
    splits100: function (n) {
      var x = rnd(21, 99), t = x - x % 10, e = x % 10 || 5; x = t + e;
      var v = n === 1 ? kies([0, 2]) : kies([0, 1, 2]);
      if (v === 0) return { tekst: t + " + " + e + " = ?", antw: x, model: mab(x), uitleg: t + " en " + e + " is <b>" + x + "</b>." };
      if (v === 1) return { tekst: "Hoeveel tientallen zitten er in " + x + "?", antw: t / 10, model: mab(x),  uitleg: x + " is " + tien(t / 10) + " en " + e + " losse. Dus <b>" + t / 10 + "</b>." };
      return { tekst: x + " = " + t + " + ?", antw: e, model: mab(x), uitleg: x + " is " + t + " en <b>" + e + "</b>." };
    },
    buren100: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([2, 3, 4]), x;
      if (v === 0) { x = n === 1 ? rnd(11, 88) : rnd(2, 9) * 10 - 1; return { tekst: "Welk getal komt na " + x + "?", antw: x + 1, uitleg: "Eén verder dan " + x + " is <b>" + (x + 1) + "</b>." }; }
      if (v === 1) { x = n === 1 ? rnd(12, 89) : rnd(2, 9) * 10; return { tekst: "Welk getal komt vóór " + x + "?", antw: x - 1, uitleg: "Eén terug van " + x + " is <b>" + (x - 1) + "</b>." }; }
      if (v === 2) { x = rnd(11, 87); return { tekst: "Welk getal ligt precies tussen " + x + " en " + (x + 2) + "?", antw: x + 1, uitleg: x + ", <b>" + (x + 1) + "</b>, " + (x + 2) + "." }; }
      x = rnd(15, 85);
      if (v === 3) return { tekst: "Wat is 10 meer dan " + x + "?", antw: x + 10, model: mab(x), uitleg: "Er komt één tiental bij: <b>" + (x + 10) + "</b>." };
      return { tekst: "Wat is 10 minder dan " + x + "?", antw: x - 10, model: mab(x), uitleg: "Er gaat één tiental af: <b>" + (x - 10) + "</b>." };
    },
    vergelijk100: function (n) {
      var v = n === 1 ? kies([0, 1]) : kies([0, 1, 2]);
      if (v === 0) { var a = rnd(1, 9), b = rnd(1, 9); while (a === b) b = rnd(1, 9); var x = [a * 10 + b, b * 10 + a, a * 10 + a, b * 10 + b]; var max = Math.max.apply(null, x);
        return { tekst: "Welk getal is het grootst?", keuzes: keuzes(String(max), x.filter(function (y) { return y !== max; }).map(String)), uitleg: "Kijk eerst naar de tientallen. <b>" + max + "</b> heeft de meeste tientallen." }; }
      if (v === 1) { var y = rnd(11, 99), even = y % 2 === 0; return { tekst: "Is " + y + " even of oneven?", keuzes: keuzes(even ? "even" : "oneven", [even ? "oneven" : "even"]), uitleg: y + " eindigt op " + y % 10 + ", dus " + y + " is <b>" + (even ? "even" : "oneven") + "</b>." }; }
      var doel = kies([20, 50, 80]), p = doel - rnd(2, 6), q = doel + rnd(2, 6); var dp = doel - p, dq = q - doel; while (dp === dq) q = doel + rnd(2, 6), dq = q - doel;
      var beste = dp < dq ? p : q;
      return { tekst: "Welk getal ligt dichter bij " + doel + ": " + p + " of " + q + "?", keuzes: keuzes(String(beste), [String(beste === p ? q : p)]), model: lijnSVG(doel - 10, doel + 10, { streep: 1, labels: [doel - 10, doel, doel + 10] }), uitleg: p + " is " + dp + " van " + doel + ", " + q + " is " + dq + " ervan. Dus <b>" + beste + "</b>." };
    },
    lijnPlaats100: function (n) {
      var x = n === 1 ? rnd(1, 9) * 10 : n === 2 ? rnd(1, 19) * 5 : rnd(3, 97);
      return { tekst: "Zet <b>" + x + "</b> op de getallenlijn.", spreek: "Zet " + x + " op de getallenlijn", lijn: { min: 0, max: 100, doel: x, tol: n === 1 ? 2.5 : n === 2 ? 3 : 4, labels: n === 1 ? [0, 50, 100] : [0, 100], streep: 10 },
        uitleg: x % 10 ? x + " ligt tussen " + (x - x % 10) + " en " + (x - x % 10 + 10) + "." : x + " is " + x / 10 + " streepjes van 10 vanaf de 0." };
    },
    lijnLees100: function (n) {
      var x = n === 1 ? rnd(1, 9) * 10 : n === 2 ? rnd(1, 19) * 5 : rnd(3, 97);
      var o = n === 1 ? { labels: [0, 50, 100], streep: 10 } : n === 2 ? { labels: [0, 50, 100], streep: 5 } : { labels: [0, 50, 100], streep: 1 };
      o.pijl = x;
      return { tekst: "Welk getal hoort bij de pijl?", antw: x, model: lijnSVG(0, 100, o), toonModel: true, uitleg: "Tel vanaf het dichtstbijzijnde getal dat erbij staat. De pijl staat bij <b>" + x + "</b>." };
    },
    splits10: function (n) {
      var x = n === 1 ? rnd(5, 10) : rnd(6, 10), a = rnd(1, x - 1);
      return { tekst: x + " = " + a + " + ?", antw: x - a, model: stippen(x, a), uitleg: a + " en <b>" + (x - a) + "</b> is samen " + x + "." };
    },
    plus20: function (n) {
      var a, b;
      if (n === 1) { a = rnd(1, 9); b = rnd(1, 10 - a); }
      else if (n === 2) { a = rnd(11, 18); b = rnd(1, 19 - a); }
      else { a = rnd(5, 9); b = rnd(11 - a, 9); }
      var r = a + b, u = a < 10 && r > 10 ? stappen([a + " + " + (10 - a) + " = 10", "10 + " + (r - 10) + " = <b>" + r + "</b>"]) : a + " + " + b + " = <b>" + r + "</b>";
      return { tekst: som(a, "+", b), antw: r, model: rekenrek(Math.min(a, 10), a > 10 ? a - 10 + b : b), uitleg: (a < 10 && r > 10 ? "Maak eerst de 10 vol:" : "") + u, spreek: a + " plus " + b };
    },
    min20: function (n) {
      var a, b;
      if (n === 1) { a = rnd(3, 10); b = rnd(1, a - 1); }
      else if (n === 2) { a = rnd(12, 19); b = rnd(1, a - 10); }
      else { a = rnd(11, 17); b = rnd(a - 9, 9); }
      var r = a - b, over = a > 10 && r < 10;
      return { tekst: som(a, "−", b), antw: r, model: rekenrek(Math.min(a, 10), Math.max(0, a - 10)), uitleg: over ? stappen(["Eerst terug naar 10: " + a + " − " + (a - 10) + " = 10", "10 − " + (b - (a - 10)) + " = <b>" + r + "</b>"]) : a + " − " + b + " = <b>" + r + "</b>", spreek: a + " min " + b };
    },
    plus100: function (n) {
      var a, b;
      if (n === 1) { if (Math.random() < 0.5) { a = rnd(1, 7) * 10; b = rnd(1, 9 - a / 10) * 10; } else { a = rnd(11, 69); b = rnd(1, 9 - Math.ceil(a / 10)) * 10; } }
      else if (n === 2) { a = rnd(12, 88); a = a - a % 10 + rnd(5, 9); b = rnd(10 - a % 10 + 1, 9); if (a + b > 99) a -= 10; }
      else { a = rnd(12, 59); b = rnd(13, 99 - a); if ((a % 10) + (b % 10) < 10 && Math.random() < 0.6) b = Math.min(99 - a, b - b % 10 + 9 - a % 10 + rnd(1, 3)); }
      var r = a + b, sp = []; var t = b - b % 10; if (t) sp.push([a, a + t]); if (b % 10) sp.push([a + t, r]);
      return { tekst: som(a, "+", b), antw: r, model: lijnSVG(Math.floor(a / 10) * 10, Math.ceil(r / 10) * 10 + (r % 10 ? 0 : 0), { sprongen: sp, labels: [a, r].filter(function (v, i, l) { return l.indexOf(v) === i; }), streep: 10 }), uitleg: stappen(tienSprongen(a, b)), spreek: a + " plus " + b };
    },
    min100: function (n) {
      var a, b;
      if (n === 1) { a = rnd(4, 9) * 10 + (Math.random() < 0.5 ? 0 : rnd(1, 9)); b = rnd(1, Math.floor(a / 10) - 1) * 10; }
      else if (n === 2) { a = rnd(2, 9) * 10 + rnd(0, 5); b = rnd(a % 10 + 1, 9); }
      else {
        if (Math.random() < 0.35) { a = rnd(3, 9) * 10 + rnd(0, 4); b = a - rnd(2, 6); var vr = a - b;
          return { tekst: som(a, "−", b), antw: vr, model: lijnSVG(b - b % 10, a - a % 10 + 10, { sprongen: [[b, a]], labels: [b, a], streep: 1 }), uitleg: "De getallen liggen dicht bij elkaar. Tel op van " + b + " naar " + a + ": dat is <b>" + vr + "</b>.", spreek: a + " min " + b }; }
        a = rnd(41, 98); b = rnd(13, a - 11); if (b % 10 <= a % 10 && Math.random() < 0.6) b = Math.min(a - 11, b - b % 10 + a % 10 + rnd(1, 9 - a % 10 || 1));
      }
      var r = a - b, t = b - b % 10, sp = []; if (t) sp.push([a, a - t]); if (b % 10) sp.push([a - t, r]);
      return { tekst: som(a, "−", b), antw: r, model: lijnSVG(Math.floor(r / 10) * 10, Math.ceil(a / 10) * 10, { sprongen: sp, labels: [r, a], streep: 10 }), uitleg: stappen(minSprongen(a, b)), spreek: a + " min " + b };
    },
    tafel1_2_5_10: tafel([1, 2, 5, 10, 2, 5, 10]),
    tafel3_4: tafel([3, 4]),
    klok4: function (n, heelHalf) {
      var h = rnd(1, 12), m = n === 1 || heelHalf ? kies([0, 30]) : kies([0, 15, 30, 45]), goed = tijdWoorden(h, m), fout = [];
      if (m === 30) fout = ["half " + h, h + " uur", "half " + (h % 12 + 2 > 12 ? h % 12 + 2 - 12 : h % 12 + 2)];
      else if (m === 0) fout = ["half " + h, ((h + 5) % 12 + 1) + " uur", "12 uur"].concat(h === 12 ? ["6 uur"] : []);
      else if (m === 15) fout = [tijdWoorden(h, 45), "kwart voor " + h, "kwart over " + (h % 12 + 1)];
      else fout = [tijdWoorden(h, 15), "kwart over " + (h % 12 + 1), "kwart voor " + h];
      fout = fout.filter(function (f, i, l) { return f !== goed && l.indexOf(f) === i; }).slice(0, 3);
      if (n === 3 && Math.random() < 0.5) {
        var klokken = [[h, m]], extra = [[h === 12 ? 1 : h + 1, m], [h, (m + 30) % 60], [(h + 5) % 12 + 1, m]];
        if (m === 30) extra[0] = [h === 1 ? 12 : h - 1, 30];
        return { tekst: "Welke klok zegt <b>" + goed + "</b>?", spreek: "Welke klok zegt " + goed, keuzes: schud([{ h: klokSVG(h, m, 120), g: true }].concat(extra.map(function (k) { return { h: klokSVG(k[0], k[1], 120), g: false }; }))), raster: true, uitleg: uitlegKlok(h, m) };
      }
      return { tekst: "Hoe laat is het?", keuzes: keuzes(goed, fout), model: klokSVG(h, m), toonModel: true, uitleg: uitlegKlok(h, m) };
    },
    geld4: function (n) {
      var munten = n === 1 ? [100, 200, 500, 1000] : n === 2 ? [100, 200, 500, 1000, 2000] : [100, 200, 500, 1000, 2000, 5000];
      var doel = 100 * (n === 1 ? rnd(3, 20) : n === 2 ? rnd(11, 50) : rnd(21, 99));
      if (Math.random() < 0.35) { var set = schud(geldSplits(doel, munten)); return { tekst: "Hoeveel geld is dit samen?", antw: doel / 100, eenheid: "€", model: geldRij(set.sort(function (a, b) { return b - a; })), toonModel: true, uitleg: set.map(function (c) { return c / 100; }).join(" + ") + " = <b>€ " + doel / 100 + "</b>." }; }
      return { tekst: "Betaal precies <b>" + euro(doel) + "</b>.", spreek: "Betaal precies " + doel / 100 + " euro", betaal: { doel: doel, geld: munten }, uitleg: "Bijvoorbeeld zo: " + geldSplits(doel, munten).map(function (c) { return c / 100; }).join(" + ") + " = € " + doel / 100 + ". Begin met het grootste briefje dat past." };
    },
    helft4: function (n) {
      var v = n === 1 ? 0 : n === 2 ? kies([0, 1, 2]) : kies([1, 2, 3, 3]), x;
      if (v === 0) { x = 2 * rnd(2, n === 1 ? 10 : 15); return { tekst: "Wat is de helft van " + x + "?", antw: x / 2, model: stippen(x, x / 2), toonModel: n === 1, uitleg: "Verdeel " + x + " eerlijk in twee groepjes: allebei <b>" + x / 2 + "</b>." }; }
      if (v === 1) { x = n === 2 ? rnd(6, 25) : rnd(15, 45); return { tekst: "Wat is het dubbele van " + x + "?", antw: 2 * x, uitleg: x + " + " + x + " = <b>" + 2 * x + "</b>." }; }
      if (v === 2) { x = 2 * rnd(10, 45); if (x % 20 === 0 || Math.random() < 0.5) x = rnd(2, 9) * 20; var t = x - x % 20; return { tekst: "Wat is de helft van " + x + "?", antw: x / 2, uitleg: x % 20 ? "De helft van " + t + " is " + t / 2 + ", de helft van " + (x - t) + " is " + (x - t) / 2 + ". Samen <b>" + x / 2 + "</b>." : "De helft van " + x / 10 + " is " + x / 20 + ", dus de helft van " + x + " is <b>" + x / 2 + "</b>." }; }
      var ding = kies([["ijsje", "ijsjes"], ["zakje chips", "zakjes chips"], ["kaartje", "kaartjes"], ["boek", "boeken"]]), prijs = rnd(2, 5), aantal = rnd(2, 5);
      if (Math.random() < 0.5) return { tekst: "1 " + ding[0] + " kost € " + prijs + ". Hoeveel kosten " + aantal + " " + ding[1] + "?", antw: prijs * aantal, eenheid: "€", model: vtabel([["aantal", "1", String(aantal)], ["prijs (€)", String(prijs), "?"]]), toonModel: true, uitleg: aantal + " keer zoveel: " + aantal + " × " + prijs + " = <b>€ " + prijs * aantal + "</b>." };
      return { tekst: aantal + " " + ding[1] + " kosten samen € " + prijs * aantal + ". Hoeveel kost 1 " + ding[0] + "?", antw: prijs, eenheid: "€", model: vtabel([["aantal", String(aantal), "1"], ["prijs (€)", String(prijs * aantal), "?"]]), toonModel: true, uitleg: "€ " + prijs * aantal + " verdelen over " + aantal + ": " + prijs * aantal + " : " + aantal + " = <b>€ " + prijs + "</b>." };
    },
    meten4: function (n) {
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([3, 3, 2, 4]);
      if (v === 0) { var l = rnd(3, 13); return { tekst: "Hoe lang is het potlood?", antw: l, eenheid: "cm", model: liniaal(l, 0), toonModel: true, uitleg: "Het potlood begint bij de 0 en houdt op bij de " + l + ". Dus <b>" + l + " cm</b>." }; }
      if (v === 1) { var m = rnd(1, 5); return { tekst: m + " meter = ? centimeter", antw: m * 100, eenheid: "cm", uitleg: "1 meter is 100 centimeter, dus " + m + " meter is <b>" + m * 100 + " cm</b>." }; }
      if (v === 2) { var cm = rnd(1, 3) * 100 + rnd(1, 9) * 10; return { tekst: cm + " cm = " + Math.floor(cm / 100) + " meter en ? cm", antw: cm % 100, eenheid: "cm", uitleg: Math.floor(cm / 100) * 100 + " cm is " + Math.floor(cm / 100) + " meter. Er blijft <b>" + cm % 100 + " cm</b> over." }; }
      if (v === 3) { var s = rnd(1, 4), L = rnd(3, 9); return { tekst: "Hoe lang is het potlood? Let op waar het begint!", antw: L, eenheid: "cm", model: liniaal(L, s), toonModel: true, uitleg: "Het begint bij de " + s + " en houdt op bij de " + (s + L) + ". " + (s + L) + " − " + s + " = <b>" + L + " cm</b>." }; }
      var vr = kies([["Hoe lang is een deur ongeveer?", "2 meter", ["2 centimeter", "20 meter"]], ["Hoe breed is je duim ongeveer?", "1 centimeter", ["1 meter", "10 meter"]], ["Wat weegt ongeveer 1 kilo?", "een pak suiker", ["een appel", "een fiets"]], ["Hoe lang is een bus ongeveer?", "12 meter", ["12 centimeter", "120 meter"]], ["Wat weegt ongeveer 10 kilo?", "een emmer water", ["een potlood", "een auto"]]]);
      return { tekst: vr[0], keuzes: keuzes(vr[1], vr[2]), uitleg: "<b>" + vr[1] + "</b>. Een grote stap is ongeveer 1 meter, je duim ongeveer 1 centimeter breed." };
    },
    diagram4: function (n) { return diagramVraag(n, false); },

    // ---------------------------------------------------------- groep 5
    getallen1000: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([1, 2, 3]) : kies([2, 3, 4]), x = rnd(101, 999);
      if (v === 0) { x = rnd(1, 4) * 100 + rnd(0, 9) * 10 + rnd(0, 9); return { tekst: "Welk getal zie je?", antw: x, model: mab(x), toonModel: true, uitleg: Math.floor(x / 100) + (Math.floor(x / 100) === 1 ? " honderdtal, " : " honderdtallen, ") + tien(Math.floor(x % 100 / 10)) + " en " + x % 10 + " losse: <b>" + x + "</b>." }; }
      if (v === 1) { var hh = x - x % 100, tt = x % 100 - x % 10; return { tekst: x + " = " + hh + " + " + tt + " + ?", antw: x % 10, uitleg: x + " = " + hh + " + " + tt + " + <b>" + x % 10 + "</b>." }; }
      if (v === 2) { var p = kies([0, 1, 2]), dig = String(x)[p]; while (dig === "0" || String(x).split(dig).length > 2) { x = rnd(101, 999); dig = String(x)[p]; } var waarde = Number(dig) * [100, 10, 1][p];
        return { tekst: "Wat is de waarde van de " + dig + " in " + x + "?", keuzes: keuzes(String(waarde), [Number(dig), Number(dig) * 10, Number(dig) * 100].filter(function (w) { return w !== waarde; }).map(String)), uitleg: "De " + dig + " staat op de plek van de " + ["honderdtallen", "tientallen", "eenheden"][p] + ". Dus <b>" + waarde + "</b>." }; }
      if (v === 3) { x = rnd(110, 890); var stap = kies([10, 100]), meer = Math.random() < 0.5; return { tekst: "Wat is " + stap + (meer ? " meer" : " minder") + " dan " + x + "?", antw: meer ? x + stap : x - stap, uitleg: (meer ? "Er komt " : "Er gaat ") + "één " + (stap === 10 ? "tiental" : "honderdtal") + (meer ? " bij" : " af") + ": <b>" + (meer ? x + stap : x - stap) + "</b>." }; }
      x = rnd(1, 9) * 100 - rnd(1, 3); return { tekst: "Welk getal komt na " + x + "?", antw: x + 1, uitleg: "Eén verder: <b>" + (x + 1) + "</b>." };
    },
    afronden: function (n) {
      var x = n === 1 ? rnd(12, 98) : rnd(105, 995); while (x % (n === 1 ? 10 : 100) === 50 || x % 10 === 0) x = n === 1 ? rnd(12, 98) : rnd(105, 995);
      var e = n === 1 ? 10 : 100, r = Math.round(x / e) * e, lo = Math.floor(x / e) * e;
      return { tekst: "Rond " + x + " af op " + (e === 10 ? "tientallen" : "honderdtallen") + ".", antw: r, model: lijnSVG(lo, lo + e, { pijl: x, labels: [lo, lo + e / 2, lo + e], streep: e / 10 }), uitleg: x + " ligt tussen " + lo + " en " + (lo + e) + ", en dichter bij <b>" + r + "</b>." };
    },
    lijnPlaats1000: function (n) {
      var x = n === 1 ? rnd(1, 9) * 100 : n === 2 ? rnd(1, 19) * 50 : rnd(3, 97) * 10;
      return { tekst: "Zet <b>" + x + "</b> op de getallenlijn.", spreek: "Zet " + x + " op de getallenlijn", lijn: { min: 0, max: 1000, doel: x, tol: n === 1 ? 25 : n === 2 ? 30 : 35, labels: n === 1 ? [0, 500, 1000] : [0, 1000], streep: 100 },
        uitleg: x % 100 ? x + " ligt tussen " + (x - x % 100) + " en " + (x - x % 100 + 100) + "." : x + " is " + x / 100 + " stappen van 100." };
    },
    lijnLees1000: function (n) {
      var x = n === 1 ? rnd(1, 9) * 100 : n === 2 ? rnd(1, 19) * 50 : rnd(3, 97) * 10;
      return { tekst: "Welk getal hoort bij de pijl?", antw: x, model: lijnSVG(0, 1000, { pijl: x, labels: [0, 500, 1000], streep: n === 1 ? 100 : n === 2 ? 50 : 10 }), toonModel: true, uitleg: "Elk groot streepje is 100 verder. De pijl staat bij <b>" + x + "</b>." };
    },
    plus1000: function (n) {
      var a, b;
      if (n === 1) { a = rnd(1, 7) * 100 + kies([0, 50, rnd(1, 9) * 10]); b = rnd(1, 9 - Math.ceil(a / 100)) * 100; if (Math.random() < 0.5) { a = rnd(11, 70) * 10; b = rnd(1, Math.min(9, 99 - a / 10)) * 10; } }
      else if (n === 2) { a = rnd(110, 880); b = rnd(12, 99); if (a + b > 999) a -= 100; }
      else { a = rnd(120, 560); b = rnd(115, 999 - a); }
      var r = a + b, H = [a - a % 100, b - b % 100], T = [a % 100 - a % 10, b % 100 - b % 10], E = [a % 10, b % 10];
      var u = n === 1 ? (a % 10 === 0 && b % 10 === 0 ? "Reken eerst " + a / 10 + " + " + b / 10 + " = " + r / 10 + ". Dus " + a + " + " + b + " = <b>" + r + "</b>." : a + " + " + b + " = <b>" + r + "</b>.")
        : n === 2 ? stappen(rijg(a, b)) : stappen(["Splits: " + H[0] + " + " + H[1] + " = " + (H[0] + H[1]), T[0] + " + " + T[1] + " = " + (T[0] + T[1]), E[0] + " + " + E[1] + " = " + (E[0] + E[1]), (H[0] + H[1]) + " + " + (T[0] + T[1]) + " + " + (E[0] + E[1]) + " = <b>" + r + "</b>"]);
      return { tekst: som(a, "+", b), antw: r, uitleg: u, model: n > 1 ? mab(a) + '<div class="rm-plus">+</div>' + mab(b) : "", spreek: a + " plus " + b };
    },
    min1000: function (n) {
      var a, b;
      if (n === 1) { a = rnd(3, 9) * 100 + kies([0, 50]); b = rnd(1, Math.floor(a / 100) - 1) * 100; if (Math.random() < 0.5) { a = rnd(20, 99) * 10; b = rnd(1, Math.min(9, a / 10 - 1)) * 10; } }
      else if (n === 2) { a = rnd(150, 990); b = rnd(12, 99); }
      else { a = rnd(400, 990); b = rnd(110, a - 101); }
      var r = a - b, h = b - b % 100, t = b % 100 - b % 10, e = b % 10, regels = [], x = a;
      if (h) { regels.push(x + " − " + h + " = " + (x - h)); x -= h; }
      if (t) { regels.push(x + " − " + t + " = " + (x - t)); x -= t; }
      if (e) { regels.push(x + " − " + e + " = " + (x - e)); x -= e; }
      regels[regels.length - 1] = regels[regels.length - 1].replace(/= (\d+)$/, "= <b>$1</b>");
      return { tekst: som(a, "−", b), antw: r, uitleg: stappen(regels), spreek: a + " min " + b };
    },
    schatten: function (n) {
      var a = rnd(1, 6) * 100 + kies([-2, -1, 1, 2, 3, -3]) * (n === 3 ? 10 : 1), b = rnd(1, 9 - Math.ceil(a / 100)) * 100 + kies([-2, 2, 4, -4, 7]) * (n === 3 ? 10 : 1), plus = Math.random() < 0.6;
      if (!plus && a < b) { var t = a; a = b; b = t; }
      var ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100, r = plus ? ra + rb : ra - rb;
      var opties = uniek([r], 4, function () { return Math.max(100, r + kies([-200, -100, 100, 200])); });
      return { tekst: "Ongeveer hoeveel is " + a + (plus ? " + " : " − ") + b + "?", spreek: "Ongeveer hoeveel is " + a + (plus ? " plus " : " min ") + b, keuzes: keuzes(String(r), opties.slice(1).map(String)), uitleg: a + " is ongeveer " + ra + " en " + b + " is ongeveer " + rb + ". " + ra + (plus ? " + " : " − ") + rb + " = <b>" + r + "</b>." };
    },
    tafel6_9: tafel([6, 7, 8, 9]),
    tafelAlle: tafel([2, 3, 4, 5, 6, 7, 8, 9]),
    deeltafel: function (n) {
      var b = n === 1 ? kies([2, 5, 10, 3, 4]) : rnd(2, 9), a = rnd(2, 10), p = a * b;
      if (n === 3 && Math.random() < 0.5) {
        var c = kies([["kinderen", "groepjes van " + b, "Hoeveel groepjes zijn dat?"], ["koekjes", "zakjes met elk " + b + " koekjes", "Hoeveel zakjes heb je nodig?"]]);
        return { tekst: p + " " + c[0] + " in " + c[1] + ". " + c[2], antw: a, model: groepjes(a, b), uitleg: p + " : " + b + " = ? Denk aan de tafel: " + a + " × " + b + " = " + p + ". Dus <b>" + a + "</b>." };
      }
      return { tekst: p + " : " + b + " = ?", antw: a, model: groepjes(a, b), toonModel: n === 1 && a <= 5, uitleg: "Welke keer " + b + " is " + p + "? " + a + " × " + b + " = " + p + ", dus " + p + " : " + b + " = <b>" + a + "</b>.", spreek: p + " gedeeld door " + b };
    },
    keerGroot: function (n) {
      var a, b, r;
      if (n === 1) { if (Math.random() < 0.5) { a = rnd(2, 99); b = 10; } else { a = rnd(2, 9); b = 100; } r = a * b; return { tekst: som(a, "×", b), antw: r, uitleg: a + " × " + b + ": zet " + (b === 10 ? "een 0" : "twee nullen") + " achter de " + a + ". <b>" + r + "</b>.", spreek: a + " keer " + b }; }
      if (n === 2) { a = rnd(2, 9) * 10; b = rnd(2, 9); r = a * b; return { tekst: som(a, "×", b), antw: r, uitleg: stappen([a / 10 + " × " + b + " = " + a / 10 * b, "Dus " + a + " × " + b + " = <b>" + r + "</b> (tien keer zo veel)"]), spreek: a + " keer " + b }; }
      a = rnd(3, 9); b = rnd(12, 39); while (b % 10 === 0) b = rnd(12, 39); r = a * b; var t = b - b % 10;
      return { tekst: som(a, "×", b), antw: r, model: vtabel([["", String(t), String(b % 10), "samen"], [a + " ×", String(a * t), String(a * (b % 10)), "?"]]), uitleg: stappen([a + " × " + t + " = " + a * t, a + " × " + b % 10 + " = " + a * (b % 10), a * t + " + " + a * (b % 10) + " = <b>" + r + "</b>"]), spreek: a + " keer " + b };
    },
    klok5: function (n) {
      var h = rnd(1, 12);
      if (n === 1) {
        var m = rnd(0, 11) * 5, goed = tijdWoorden(h, m), opties = uniek([goed], 4, function () { return tijdWoorden(kies([h, h, h % 12 + 1]), (m + kies([5, 10, 25, 30, 35, 50, 55])) % 60); });
        return { tekst: "Hoe laat is het?", keuzes: keuzes(goed, opties.slice(1)), model: klokSVG(h, m), toonModel: true, uitleg: uitlegKlok(h, m) };
      }
      if (n === 2) {
        var mm = rnd(1, 58); while (mm % 5 === 0) mm = rnd(1, 58);
        var goedD = digitaal(h, mm), fout = uniek([goedD], 4, function () { return kies([digitaal(h % 12 + 1, mm), digitaal(h, 60 - mm), digitaal(h, (mm + 10) % 60), digitaal(h === 1 ? 12 : h - 1, mm)]); });
        return { tekst: "Hoe laat is het op een digitale klok?", keuzes: keuzes(goedD, fout.slice(1)), model: klokSVG(h, mm), toonModel: true, uitleg: "De kleine wijzer is net voorbij de " + h + ". De grote wijzer staat op " + mm + " minuten. Dus <b>" + goedD + "</b>." };
      }
      if (Math.random() < 0.5) {
        var u = rnd(1, 11), m3 = kies([0, 15, 30, 45]), d24 = digitaal(u + 12, m3), woorden = tijdWoorden(u, m3);
        var f = uniek([d24], 4, function () { return kies([digitaal(u, m3), digitaal(u + 12, (m3 + 30) % 60), digitaal(u + 11, m3), digitaal(u + 13 > 23 ? u + 1 : u + 13, m3)]); });
        return { tekst: "Het is 's middags " + woorden + ". Hoe schrijf je dat met een 24-uursklok?", keuzes: keuzes(d24, f.slice(1)), uitleg: "Na 12 uur 's middags tel je door: " + u + " uur 's middags is " + (u + 12) + " uur. Dus <b>" + d24 + "</b>." };
      }
      var s = rnd(7, 16), sm = rnd(0, 11) * 5, duur = kies([15, 20, 25, 30, 35, 40, 45, 50]), e = s * 60 + sm + duur;
      return { tekst: "De les begint om " + digitaal(s, sm) + " en is om " + digitaal(Math.floor(e / 60), e % 60) + " afgelopen. Hoeveel minuten duurt de les?", antw: duur, eenheid: "min", uitleg: "Tel door van " + digitaal(s, sm) + ": " + (60 - sm < duur ? (60 - sm) + " minuten tot " + digitaal(s + 1, 0) + ", en nog " + (duur - (60 - sm)) + " minuten. Samen " : "") + "<b>" + duur + " minuten</b>." };
    },
    geld5: function (n) {
      if (n === 1) {
        var a = rnd(3, 9) * 100 + kies([5, 10, 20, 50, 95, 90]), b = a - 100 + kies([10, 20, 50, 90, 95]); if (a === b) b += 5;
        var hoog = Math.max(a, b);
        return { tekst: "Wat is meer?", keuzes: keuzes(euro(hoog), [euro(Math.min(a, b))]), uitleg: "Kijk eerst naar de hele euro's. <b>" + euro(hoog) + "</b> is meer." };
      }
      if (n === 2) {
        if (Math.random() < 0.4) { var doel = rnd(3, 15) * 100 + rnd(1, 19) * 5; return { tekst: "Betaal precies <b>" + euro(doel) + "</b>.", spreek: "Betaal precies " + euro(doel).replace("€ ", "") + " euro", betaal: { doel: doel, geld: [5, 10, 20, 50, 100, 200, 500, 1000] }, uitleg: "Bijvoorbeeld: " + geldSplits(doel, [5, 10, 20, 50, 100, 200, 500, 1000]).map(function (c) { return euro(c); }).join(" + ") + "." }; }
        var p = rnd(1, 6) * 100 + kies([25, 50, 75, 40, 60]), q = rnd(1, 4) * 100 + kies([25, 50, 75, 30]);
        return { tekst: "Een boek kost " + euro(p) + " en een pen " + euro(q) + ". Hoeveel is dat samen?", antw: (p + q) / 100, eenheid: "€", uitleg: stappen([Math.floor(p / 100) + " + " + Math.floor(q / 100) + " = " + (Math.floor(p / 100) + Math.floor(q / 100)) + " euro", p % 100 + " + " + q % 100 + " = " + (p % 100 + q % 100) + " cent", "Samen <b>" + euro(p + q) + "</b>"]) };
      }
      var betaald = kies([500, 1000, 2000]), prijs = rnd(Math.max(1, betaald / 100 - 9), betaald / 100 - 1) * 100 + kies([10, 25, 35, 50, 65, 75, 90]); if (prijs >= betaald) prijs = betaald - 115;
      var terug = betaald - prijs, rond = Math.ceil(prijs / 100) * 100;
      return { tekst: "Je koopt iets van " + euro(prijs) + " en betaalt met " + euro(betaald) + ". Hoeveel krijg je terug?", antw: terug / 100, eenheid: "€", uitleg: stappen(["Tel op van " + euro(prijs) + ":", "+ " + euro(rond - prijs) + " = " + euro(rond), "+ " + euro(betaald - rond) + " = " + euro(betaald), "Terug: <b>" + euro(terug) + "</b>"]) };
    },
    meten5: function (n) {
      var v = n === 1 ? kies([0, 1, 2]) : n === 2 ? kies([1, 2, 3, 4]) : kies([3, 4, 5, 5]);
      if (v === 0) { var m = rnd(2, 9); return { tekst: m + " meter = ? cm", antw: m * 100, eenheid: "cm", uitleg: "1 meter = 100 cm, dus " + m + " meter = <b>" + m * 100 + " cm</b>." }; }
      if (v === 1) { var kg = rnd(2, 5); return { tekst: kg + " kilo = ? gram", antw: kg * 1000, eenheid: "g", uitleg: "1 kilo = 1000 gram, dus " + kg + " kilo = <b>" + kg * 1000 + " gram</b>." }; }
      if (v === 2) { var km = rnd(1, 9); return { tekst: km + " kilometer = ? meter", antw: km * 1000, eenheid: "m", uitleg: "1 kilometer = 1000 meter, dus <b>" + km * 1000 + " m</b>." }; }
      if (v === 3) { var gr = rnd(1, 3) * 1000 + kies([250, 500, 750]); return { tekst: gr + " gram = " + Math.floor(gr / 1000) + " kilo en ? gram", antw: gr % 1000, eenheid: "g", uitleg: Math.floor(gr / 1000) * 1000 + " gram is " + Math.floor(gr / 1000) + " kilo. Er blijft <b>" + gr % 1000 + " gram</b> over." }; }
      if (v === 4) { var half = kies([["een halve kilo", 500, "gram"], ["een halve meter", 50, "cm"], ["een halve kilometer", 500, "meter"], ["een kwart kilo", 250, "gram"]]); return { tekst: "Hoeveel " + half[2] + " is " + half[0] + "?", antw: half[1], eenheid: half[2] === "gram" ? "g" : half[2] === "cm" ? "cm" : "m", uitleg: "<b>" + half[1] + " " + half[2] + "</b>." }; }
      var vr = kies([["Hoe zwaar is een appel ongeveer?", "150 gram", ["150 kilo", "15 kilo"]], ["Hoe ver fiets je ongeveer in een kwartier?", "4 kilometer", ["4 meter", "40 kilometer"]], ["Hoe zwaar is een kind uit groep 5 ongeveer?", "30 kilo", ["3 kilo", "300 kilo"]], ["Hoe hoog is een klaslokaal ongeveer?", "3 meter", ["30 meter", "30 centimeter"]], ["Hoe zwaar is een pak melk ongeveer?", "1 kilo", ["1 gram", "10 kilo"]]]);
      return { tekst: vr[0], keuzes: keuzes(vr[1], vr[2]), uitleg: "<b>" + vr[1] + "</b>. Denk aan iets wat je kent: een pak suiker weegt 1 kilo." };
    },
    diagram5: function (n) { return diagramVraag(n, true); },
    verhaal5: function (n) {
      var v = kies([0, 1, 2, 3]);
      if (v === 0) { var a = rnd(25, 48), uit = rnd(5, 15), in_ = rnd(3, 12), r = a - uit + in_; return { tekst: "In de bus zitten " + a + " mensen. Bij de halte stappen er " + uit + " uit en " + in_ + " in. Hoeveel mensen zitten er nu in de bus?", antw: r, uitleg: stappen([a + " − " + uit + " = " + (a - uit), (a - uit) + " + " + in_ + " = <b>" + r + "</b>"]) }; }
      if (v === 1) { var dozen = rnd(3, 8), per = kies([6, 8, 10, 12]), op = rnd(2, per * 2); return { tekst: "Juf koopt " + dozen + " dozen met elk " + per + " krijtjes. Er gaan er " + op + " kapot. Hoeveel krijtjes zijn er nog heel?", antw: dozen * per - op, uitleg: stappen([dozen + " × " + per + " = " + dozen * per, dozen * per + " − " + op + " = <b>" + (dozen * per - op) + "</b>"]) }; }
      if (v === 2) { var kids = kies([24, 28, 30, 32, 36]), groep = kies([4, 6]); while (kids % groep) groep = kies([3, 4, 6]); return { tekst: "Er zijn " + kids + " kinderen. Ze gaan in groepjes van " + groep + ". Elk groepje krijgt 2 ballen. Hoeveel ballen zijn er nodig?", antw: kids / groep * 2, uitleg: stappen([kids + " : " + groep + " = " + kids / groep + " groepjes", kids / groep + " × 2 = <b>" + kids / groep * 2 + "</b>"]) }; }
      var spaar = rnd(3, 8), week = rnd(4, 8), wil = spaar * week + rnd(1, 3) * spaar; return { tekst: "Sam spaart elke week € " + spaar + ". Na " + week + " weken wil hij iets kopen van € " + wil + ". Hoeveel moet hij nog sparen?", antw: wil - spaar * week, eenheid: "€", uitleg: stappen([week + " × " + spaar + " = " + spaar * week + " euro gespaard", wil + " − " + spaar * week + " = <b>€ " + (wil - spaar * week) + "</b>"]) };
    },
    foutZoeken: function (n) {
      var sommen = [];
      function goed() { var t = kies([0, 1, 2]), a, b; if (t === 0) { a = rnd(120, 560); b = rnd(110, 400); return [a + " + " + b + " = " + (a + b), true]; } if (t === 1) { a = rnd(300, 900); b = rnd(110, a - 100); return [a + " − " + b + " = " + (a - b), true]; } a = rnd(3, 9); b = rnd(3, 9); return [a + " × " + b + " = " + a * b, true]; }
      var t = kies([0, 1, 2]), a, b, fout, waarom;
      if (t === 0) { a = rnd(126, 468); a = a - a % 10 + rnd(5, 9); b = rnd(115, 399); b = b - b % 10 + rnd(10 - a % 10 + 1, 9); if (a + b > 999) b -= 100; fout = [a + " + " + b + " = " + (a + b - 10), false]; waarom = "Bij " + a + " + " + b + " is de 10 van " + a % 10 + " + " + b % 10 + " vergeten. Het is " + (a + b) + "."; }
      else if (t === 1) { a = rnd(4, 9) * 100 + rnd(1, 4) * 10 + rnd(0, 3); b = rnd(1, 3) * 100 + rnd(5, 8) * 10 + rnd(5, 9); var wrong = Math.abs(Math.floor(a / 100) - Math.floor(b / 100)) * 100 + Math.abs(Math.floor(a % 100 / 10) - Math.floor(b % 100 / 10)) * 10 + Math.abs(a % 10 - b % 10); if (wrong === a - b) wrong += 20; fout = [a + " − " + b + " = " + wrong, false]; waarom = "Bij " + a + " − " + b + " is steeds het kleinste cijfer van het grootste afgehaald. Dat mag niet: het is " + (a - b) + "."; }
      else { a = rnd(6, 9); b = rnd(6, 9); fout = [a + " × " + b + " = " + (a * b + kies([-b, b, -a, a])), false]; waarom = a + " × " + b + " = " + a * b + "."; }
      var links = function (x) { return x[0].split(" = ")[0]; }, g1 = goed(), g2 = goed();
      while (links(g1) === links(fout)) g1 = goed();
      while (links(g2) === links(g1) || links(g2) === links(fout)) g2 = goed();
      sommen = schud([fout, g1, g2]);
      return { tekst: "Eén som is fout. Welke?", keuzes: sommen.map(function (s) { return { h: s[0], g: !s[1] }; }), uitleg: waarom };
    }
  };

  // ---------------------------------------------------------------- groep 3 en groep 6
  Object.assign(GEN, {
    tellen20: function (n) {
      var v = n === 1 ? kies([0, 0, 1, 2]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 3, 4, 4]), x;
      if (v === 0) { x = n === 1 ? rnd(3, 10) : rnd(11, 20); return { tekst: "Hoeveel stippen zie je?", antw: x, model: stippen(x), toonModel: true, uitleg: x > 10 ? "Een volle rij is 10. Daaronder nog " + (x - 10) + ". 10 en " + (x - 10) + " is <b>" + x + "</b>." : x > 5 ? "Eerst 5, dan nog " + (x - 5) + ": <b>" + x + "</b>." : "Tel ze een voor een: <b>" + x + "</b>." }; }
      if (v === 1) { var a = rnd(1, 6), b = rnd(1, 6); return { tekst: "Hoeveel ogen zijn het samen?", antw: a + b, model: '<div class="rm-geldrij">' + dobbel(a) + dobbel(b) + "</div>", toonModel: true, uitleg: a + " en " + b + " is samen <b>" + (a + b) + "</b>." }; }
      if (v === 2) { x = n === 1 ? rnd(1, 9) : rnd(9, 19); return { tekst: "Welk getal komt na " + x + "?", antw: x + 1, model: lijnSVG(0, 20, { streep: 1, labels: [0, 5, 10, 15, 20], pijl: x }), uitleg: "Tel verder: " + x + ", <b>" + (x + 1) + "</b>." }; }
      if (v === 3) { x = rnd(2, 20); return { tekst: "Welk getal komt vóór " + x + "?", antw: x - 1, model: lijnSVG(0, 20, { streep: 1, labels: [0, 5, 10, 15, 20], pijl: x }), uitleg: "Tel terug: " + x + ", <b>" + (x - 1) + "</b>." }; }
      var r = uniek([], 3, function () { return rnd(2, 20); }), max = Math.max.apply(null, r);
      return { tekst: "Welk getal is het grootst?", keuzes: keuzes(String(max), r.filter(function (y) { return y !== max; }).map(String)), uitleg: "Op de getallenlijn staat <b>" + max + "</b> het verst naar rechts." };
    },
    splits3: function (n) {
      var x = n === 1 ? rnd(3, 6) : n === 2 ? rnd(5, 10) : rnd(6, 10), a = rnd(1, x - 1);
      if (n === 3 && Math.random() < 0.5) return { tekst: "? + " + a + " = " + x, antw: x - a, model: stippen(x, x - a), uitleg: "<b>" + (x - a) + "</b> en " + a + " is samen " + x + ".", spreek: "Hoeveel plus " + a + " is " + x + "?" };
      if (n >= 2 && Math.random() < 0.3) {
        if (a === 1) a = 2; var d = kies([["vogels", "in de boom", "Hoeveel zitten er op het gras?"], ["knikkers", "in je ene hand", "Hoeveel zitten er in je andere hand?"], ["vissen", "links in de bak", "Hoeveel zwemmen er rechts?"]]);
        return { tekst: "Er zijn " + x + " " + d[0] + ". Er zitten er " + a + " " + d[1] + ". " + d[2], antw: x - a, model: stippen(x, a), uitleg: x + " = " + a + " + <b>" + (x - a) + "</b>." };
      }
      return { tekst: x + " = " + a + " + ?", antw: x - a, model: stippen(x, a), toonModel: n === 1, uitleg: a + " en <b>" + (x - a) + "</b> is samen " + x + ".", spreek: x + " is " + a + " en hoeveel?" };
    },
    plus10: function (n) {
      var a, b;
      if (n === 1) { a = rnd(1, 4); b = rnd(1, 6 - a); } else { a = rnd(2, 8); b = rnd(1, 10 - a); }
      if (n === 3 && Math.random() < 0.6) {
        if (Math.random() < 0.5) return { tekst: a + " + ? = " + (a + b), antw: b, model: stippen(a + b, a), uitleg: "Tel verder vanaf " + a + " tot " + (a + b) + ": " + rijTel(a, b) + ". Dat zijn er <b>" + b + "</b>.", spreek: a + " plus hoeveel is " + (a + b) + "?" };
        var t = kies([a + " vogels zitten op het dak. Er komen er " + b + " bij. Hoeveel vogels zijn er nu?", "Op de schaal liggen " + a + " appels. Mama legt er " + b + " bij. Hoeveel appels liggen er nu?", a + " kinderen spelen buiten. Er komen er " + b + " bij. Hoeveel kinderen spelen er nu?"]);
        return { tekst: t, antw: a + b, model: stippen(a + b, a), uitleg: a + " + " + b + " = <b>" + (a + b) + "</b>." };
      }
      return { tekst: som(a, "+", b), antw: a + b, model: stippen(a + b, a), toonModel: n === 1, uitleg: "Tel verder vanaf " + a + ": " + rijTel(a, b) + ". Dus <b>" + (a + b) + "</b>.", spreek: a + " plus " + b };
    },
    min10: function (n) {
      var a = n === 1 ? rnd(3, 6) : rnd(5, 10), b = rnd(1, a - 1);
      if (n === 3 && Math.random() < 0.6) {
        if (Math.random() < 0.5) return { tekst: a + " − ? = " + (a - b), antw: b, model: wegStippen(a, b), uitleg: "Van " + a + " terug naar " + (a - b) + ": er gaan er <b>" + b + "</b> af.", spreek: a + " min hoeveel is " + (a - b) + "?" };
        var t = kies(["Er liggen " + a + " koekjes op een bord. Jij eet er " + b + " op. Hoeveel koekjes liggen er nog?", "In de bus zitten " + a + " mensen. Er stappen er " + b + " uit. Hoeveel mensen zitten er nog in de bus?", "Je hebt " + a + " ballonnen. Er knappen er " + b + ". Hoeveel ballonnen heb je nog?"]);
        return { tekst: t, antw: a - b, model: wegStippen(a, b), uitleg: a + " − " + b + " = <b>" + (a - b) + "</b>." };
      }
      return { tekst: som(a, "−", b), antw: a - b, model: wegStippen(a, b), toonModel: n === 1, uitleg: "Tel terug vanaf " + a + ": " + rijTel(a, b, true) + ". Dus <b>" + (a - b) + "</b>.", spreek: a + " min " + b };
    },
    tien20: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([1, 2, 3]) : kies([2, 3, 4]), e = rnd(1, 9), a, b;
      if (v === 0) { var om = Math.random() < 0.5; return { tekst: om ? som(e, "+", 10) : som(10, "+", e), antw: 10 + e, model: rekenrek(10, e), toonModel: true, uitleg: "10 en " + e + " is <b>" + (10 + e) + "</b>.", spreek: om ? e + " plus 10" : "10 plus " + e }; }
      if (v === 1) return { tekst: som(10 + e, "−", e), antw: 10, model: rekenrek(10, e), uitleg: "Haal de " + e + " losse weg. Dan blijft de 10 over: <b>10</b>.", spreek: (10 + e) + " min " + e };
      if (v === 2) { a = rnd(1, 8); b = rnd(1, 9 - a); return { tekst: som(10 + a, "+", b), antw: 10 + a + b, model: rekenrek(10, a + b), uitleg: stappen([a + " + " + b + " = " + (a + b), "Dus " + (10 + a) + " + " + b + " = <b>" + (10 + a + b) + "</b>"]), spreek: (10 + a) + " plus " + b }; }
      if (v === 3) { a = rnd(2, 9); b = rnd(1, a - 1); return { tekst: som(10 + a, "−", b), antw: 10 + a - b, model: rekenrek(10, a - b), uitleg: stappen([a + " − " + b + " = " + (a - b), "Dus " + (10 + a) + " − " + b + " = <b>" + (10 + a - b) + "</b>"]), spreek: (10 + a) + " min " + b }; }
      a = rnd(1, 8); b = rnd(1, 9 - a);
      return { tekst: (10 + a) + " + ? = " + (10 + a + b), antw: b, model: rekenrek(10, a + b), uitleg: "Van " + (10 + a) + " naar " + (10 + a + b) + " is <b>" + b + "</b> verder.", spreek: (10 + a) + " plus hoeveel is " + (10 + a + b) + "?" };
    },
    dubbel3: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([1, 2, 3]), x;
      if (v === 0) { x = n === 1 ? rnd(1, 5) : rnd(3, 10); return { tekst: "Wat is het dubbele van " + x + "?", antw: 2 * x, model: stippen(2 * x, x), toonModel: n === 1, uitleg: x + " + " + x + " = <b>" + 2 * x + "</b>." }; }
      if (v === 1) { x = n === 1 ? rnd(1, 5) : rnd(3, 10); return { tekst: "Wat is de helft van " + 2 * x + "?", antw: x, model: stippen(2 * x, x), toonModel: n === 1, uitleg: "Verdeel " + 2 * x + " eerlijk in twee groepjes: allebei <b>" + x + "</b>." }; }
      if (v === 2) { x = rnd(2, 9); return { tekst: som(x, "+", x), antw: 2 * x, model: stippen(2 * x, x), uitleg: "Het dubbele van " + x + " is <b>" + 2 * x + "</b>.", spreek: x + " plus " + x }; }
      x = rnd(2, 8); var eerst = Math.random() < 0.5;
      return { tekst: eerst ? som(x, "+", x + 1) : som(x + 1, "+", x), antw: 2 * x + 1, model: stippen(2 * x + 1, eerst ? x : x + 1), uitleg: stappen([x + " + " + x + " = " + 2 * x, "Er is er nog één meer: <b>" + (2 * x + 1) + "</b>"]), spreek: eerst ? x + " plus " + (x + 1) : (x + 1) + " plus " + x };
    },
    tel100: function (n) {
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([2, 3, 3, 4]);
      if (v === 0) {
        var st = n === 1 ? 10 : kies([2, 5, 10]), s0 = n === 1 ? 10 * rnd(0, 5) : st * rnd(1, 6), rij = [s0, s0 + st, s0 + 2 * st, s0 + 3 * st];
        return { tekst: "Tel verder: " + rij.join(", ") + ", ?", antw: s0 + 4 * st, uitleg: "Je springt steeds " + st + " verder. " + rij[3] + " + " + st + " = <b>" + (s0 + 4 * st) + "</b>.", spreek: "Tel verder: " + rij.join(", ") };
      }
      if (v === 1) return GEN.mab100(1);
      if (v === 2) return GEN.buren100(1);
      if (v === 3) { var s1 = rnd(11, 59), r2 = [s1, s1 + 10, s1 + 20]; return { tekst: "Tel verder: " + r2.join(", ") + ", ?", antw: s1 + 30, uitleg: "Steeds 10 verder: alleen het tiental verandert. <b>" + (s1 + 30) + "</b>.", spreek: "Tel verder: " + r2.join(", ") }; }
      var t = rnd(4, 9), terug = [t * 10, t * 10 - 10, t * 10 - 20];
      return { tekst: "Tel terug: " + terug.join(", ") + ", ?", antw: t * 10 - 30, uitleg: "Steeds 10 terug. " + (t * 10 - 20) + " − 10 = <b>" + (t * 10 - 30) + "</b>.", spreek: "Tel terug: " + terug.join(", ") };
    },
    klok3: function (n) { return GEN.klok4(n, true); },
    geld3: function (n) {
      var munten = n === 1 ? [100, 200] : [100, 200, 500, 1000], doel = 100 * (n === 1 ? rnd(2, 6) : n === 2 ? rnd(4, 15) : rnd(8, 20)), v = n === 3 ? kies([0, 1, 2]) : kies([0, 1]);
      if (v === 0) { var set = losGeld(doel, munten); return { tekst: "Hoeveel geld is dit samen?", antw: doel / 100, eenheid: "€", model: geldRij(set), toonModel: true, uitleg: set.map(function (c) { return c / 100; }).join(" + ") + " = <b>€ " + doel / 100 + "</b>." }; }
      if (v === 1) return { tekst: "Betaal precies <b>" + euro(doel) + "</b>.", spreek: "Betaal precies " + doel / 100 + " euro", betaal: { doel: doel, geld: munten }, uitleg: "Bijvoorbeeld zo: " + geldSplits(doel, munten).map(function (c) { return c / 100; }).join(" + ") + " = € " + doel / 100 + ". Begin met het grootste dat past." };
      var heb = kies([10, 20]), p = rnd(2, 9), ding = kies(["boekje", "bal", "ijsje", "pen", "puzzel"]);
      return { tekst: "Je hebt € " + heb + ". Je koopt een " + ding + " van € " + p + ". Hoeveel geld heb je nog?", antw: heb - p, eenheid: "€", uitleg: heb + " − " + p + " = <b>€ " + (heb - p) + "</b>." };
    },
    meten3: function (n) {
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 2, 3, 4]);
      if (v === 0) {
        var L = schud([4, 6, 8, 10, 12, 14]).slice(0, 3), lang = Math.random() < 0.5, doel = lang ? Math.max.apply(null, L) : Math.min.apply(null, L), letter = "ABC"[L.indexOf(doel)];
        return { tekst: "Welk potlood is het " + (lang ? "langst" : "kortst") + "?", keuzes: ["A", "B", "C"].map(function (x) { return { h: x, g: x === letter }; }), model: potloden(L), toonModel: true, uitleg: "Ze beginnen allemaal op dezelfde plek. Kijk naar de punten: potlood <b>" + letter + "</b> is het " + (lang ? "langst" : "kortst") + "." };
      }
      if (v === 1) { var l = n === 1 ? rnd(2, 8) : rnd(3, 12); return { tekst: "Hoe lang is het potlood?", antw: l, eenheid: "cm", model: liniaal(l, 0), toonModel: true, uitleg: "Het begint bij de 0 en houdt op bij de " + l + ". Dus <b>" + l + " cm</b>." }; }
      if (v === 2) {
        var vr = kies([["Wat is het zwaarst?", "🐘 olifant", ["🐭 muis", "🐈 kat"]], ["Wat is het lichtst?", "🍃 blaadje", ["📚 boek", "🍉 meloen"]], ["Wat is het langst?", "🚌 bus", ["🚲 fiets", "🛴 step"]], ["Wat is het kleinst?", "🐜 mier", ["🐕 hond", "🦒 giraf"]], ["Waar past het meeste water in?", "🛁 bad", ["🥤 beker", "🥛 glas"]]]);
        return { tekst: vr[0], keuzes: keuzes(vr[1], vr[2]), uitleg: "Dat is <b>" + vr[1] + "</b>." };
      }
      if (v === 3) { var a = rnd(7, 14), b = rnd(3, a - 3); return { tekst: "Potlood A is " + a + " cm. Potlood B is " + b + " cm. Hoeveel cm is A langer?", antw: a - b, eenheid: "cm", model: potloden([a, b]), uitleg: a + " − " + b + " = <b>" + (a - b) + " cm</b>." }; }
      var st = rnd(5, 9);
      return { tekst: "Tim meet de klas met kleine stapjes: " + st + " stapjes. Juf meet met grote stappen. Heeft juf meer of minder stappen nodig?", keuzes: keuzes("minder", ["meer", "evenveel"]), uitleg: "Grote stappen zijn langer, dus je hebt er <b>minder</b> nodig." };
    },
    vormen3: function (n) {
      var namen = ["cirkel", "vierkant", "driehoek", "rechthoek"], kl = kies([BLAUW, ROOD, GROEN, ORANJE]);
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([2, 3, 4, 4]);
      if (v === 0) { var x = kies(namen); return { tekst: "Welke vorm is dit?", keuzes: keuzes("een " + x, namen.filter(function (y) { return y !== x; }).map(function (y) { return "een " + y; })), model: vormSVG(x, kl), toonModel: true, uitleg: VORMUITLEG[x] }; }
      if (v === 1) { var y = kies(namen); return { tekst: "Welke vorm is een <b>" + y + "</b>?", spreek: "Welke vorm is een " + y + "?", keuzes: schud(namen.map(function (z) { return { h: vormSVG(z, kl), g: z === y }; })), raster: true, uitleg: VORMUITLEG[y] }; }
      if (v === 2) { var z = kies(["vierkant", "driehoek", "rechthoek", "vijfhoek", "zeshoek"]); return { tekst: "Hoeveel hoeken heeft deze vorm?", antw: VORMEN[z], model: vormSVG(z, kl), toonModel: true, uitleg: "Tel de punten: een " + z + " heeft <b>" + VORMEN[z] + "</b> hoeken." }; }
      if (v === 3) {
        var r = kies([["Welk ding heeft de vorm van een bol?", "⚽", ["🎲", "📦", "📕"], "Een bal is een <b>bol</b>: overal rond."], ["Welk ding heeft de vorm van een kubus?", "🎲", ["⚽", "🥫", "🍦"], "Een dobbelsteen is een <b>kubus</b>: zes vierkante kanten."], ["Welk ding kan het best rollen?", "⚽", ["🎲", "📦", "📕"], "Een bal is helemaal rond, dus die <b>rolt</b> het best."]]);
        return { tekst: r[0], keuzes: keuzes(r[1], r[2]), uitleg: r[3] };
      }
      var P = kies([["🔴", "🔵"], ["⭐", "🌙"], ["🍎", "🍌", "🍌"], ["🟩", "🟨", "🟥"], ["🐱", "🐶", "🐶"]]), lengte = n === 3 ? kies([6, 7]) : 5, rij = [];
      for (var i = 0; i < lengte; i++) rij.push(P[i % P.length]);
      var goed = P[lengte % P.length], anders = P.filter(function (p, j) { return p !== goed && P.indexOf(p) === j; });
      return { tekst: "Wat komt hierna? " + rij.join(" ") + " …", spreek: "Wat komt hierna?", keuzes: keuzes(goed, anders.concat(["🟣"]).slice(0, 3)), uitleg: "Het patroon is " + P.join(" ") + " en dan weer opnieuw. Dus <b>" + goed + "</b>." };
    },

    // ---------------------------------------------------------- groep 6
    getallen6: function (n) {
      var v = n === 1 ? kies([0, 1, 2]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([2, 3, 4, 5]), groot = n > 1, x = groot ? rnd(10001, 99999) : rnd(1001, 9999), s, p;
      if (v === 0) {
        do { x = groot ? rnd(10001, 99999) : rnd(1001, 9999); s = String(x); p = rnd(0, s.length - 1); } while (s[p] === "0" || s.split(s[p]).length > 2);
        var plek = s.length - 1 - p, cijfer = Number(s[p]), waarde = cijfer * Math.pow(10, plek), fout = [];
        for (var k = 0; k < s.length; k++) if (k !== plek) fout.push(g(cijfer * Math.pow(10, k)));
        return { tekst: "Wat is de waarde van de " + cijfer + " in " + g(x) + "?", keuzes: keuzes(g(waarde), schud(fout).slice(0, 3)), uitleg: "De " + cijfer + " staat op de plek van de " + ["eenheden", "tientallen", "honderdtallen", "duizendtallen", "tienduizendtallen"][plek] + ". Dus <b>" + g(waarde) + "</b>." };
      }
      if (v === 1) { var st = kies(groot ? [100, 1000, 10000] : [10, 100, 1000]), meer = Math.random() < 0.5; if (!meer && x - st < 0) meer = true; if (meer && x + st > 99999) meer = false; var r = meer ? x + st : x - st; return { tekst: "Wat is " + g(st) + (meer ? " meer" : " minder") + " dan " + g(x) + "?", antw: r, uitleg: g(x) + (meer ? " + " : " − ") + g(st) + " = <b>" + g(r) + "</b>. Alleen het cijfer van de " + { 10: "tientallen", 100: "honderdtallen", 1000: "duizendtallen", 10000: "tienduizendtallen" }[st] + " verandert (of er schuift er één door)." }; }
      if (v === 2) {
        var e = groot ? 1000 : 100; do { x = groot ? rnd(10100, 98900) : rnd(1010, 9890); } while (x % e === e / 2 || x % e === 0);
        var lo = Math.floor(x / e) * e, rr = Math.round(x / e) * e;
        return { tekst: "Rond " + g(x) + " af op " + (e === 100 ? "honderdtallen" : "duizendtallen") + ".", antw: rr, model: lijnSVG(lo, lo + e, { pijl: x, labels: [lo, lo + e / 2, lo + e], streep: e / 10 }), uitleg: g(x) + " ligt tussen " + g(lo) + " en " + g(lo + e) + ", en dichter bij <b>" + g(rr) + "</b>." };
      }
      if (v === 3) {
        var opties = uniek([x], 4, function () { return x + kies([-10000, 10000, -1000, 1000, 900, -900, 100, -100, 9000]); }).filter(function (y) { return y > 999 && y < 100000; });
        while (opties.length < 4) opties = uniek(opties, 4, function () { return x + kies([-10, 10, 90, -90, 1]); });
        var max = Math.max.apply(null, opties);
        return { tekst: "Welk getal is het grootst?", keuzes: keuzes(g(max), opties.filter(function (y) { return y !== max; }).map(g)), uitleg: "Kijk eerst naar het aantal cijfers, dan naar het eerste cijfer dat verschilt. <b>" + g(max) + "</b> is het grootst." };
      }
      if (v === 4) return { tekst: "Schrijf in cijfers: <b>" + getalWoord(x) + "</b>", spreek: getalWoord(x), antw: x, uitleg: getalWoord(x) + " = <b>" + g(x) + "</b>." };
      var b0 = rnd(5, 9) * 10000 + rnd(1, 9) * 100, sp = kies([1000, 10000]); if (sp === 10000) b0 = rnd(5, 9) * 10000 + rnd(1, 9) * 1000;
      var rij = [b0, b0 - sp, b0 - 2 * sp];
      return { tekst: "Tel terug: " + rij.map(g).join(", ") + ", ?", antw: b0 - 3 * sp, uitleg: "Steeds " + g(sp) + " terug: <b>" + g(b0 - 3 * sp) + "</b>." };
    },
    lijnPlaats10000: function (n) {
      var x = n === 1 ? rnd(1, 9) * 1000 : n === 2 ? rnd(1, 19) * 500 : rnd(3, 97) * 100;
      return { tekst: "Zet <b>" + g(x) + "</b> op de getallenlijn.", spreek: "Zet " + x + " op de getallenlijn", lijn: { min: 0, max: 10000, doel: x, tol: n === 1 ? 250 : n === 2 ? 300 : 350, labels: n === 1 ? [0, 5000, 10000] : [0, 10000], streep: 1000 },
        uitleg: x % 1000 ? g(x) + " ligt tussen " + g(x - x % 1000) + " en " + g(x - x % 1000 + 1000) + "." : g(x) + " is " + x / 1000 + " stappen van 1000." };
    },
    lijnLees10000: function (n) {
      if (n === 3 && Math.random() < 0.5) { var y = rnd(1, 19) * 5000; return { tekst: "Welk getal hoort bij de pijl?", antw: y, model: lijnSVG(0, 100000, { pijl: y, labels: [0, 50000, 100000], streep: 5000 }), toonModel: true, uitleg: "Elk groot streepje is 10.000 verder, elk klein streepje 5000. De pijl staat bij <b>" + g(y) + "</b>." }; }
      var x = n === 1 ? rnd(1, 9) * 1000 : rnd(1, 19) * 500;
      return { tekst: "Welk getal hoort bij de pijl?", antw: x, model: lijnSVG(0, 10000, { pijl: x, labels: [0, 5000, 10000], streep: n === 1 ? 1000 : 500 }), toonModel: true, uitleg: "Elk groot streepje is 1000 verder. De pijl staat bij <b>" + g(x) + "</b>." };
    },
    plusmin6: function (n) {
      var plus = Math.random() < 0.5, a, b, r;
      if (plus) {
        if (n === 1) { a = rnd(11, 79) * 100; b = rnd(1, 99 - a / 100) * 100; }
        else if (n === 2) { a = rnd(1200, 8500); b = rnd(120, 999); }
        else { a = rnd(1500, 6000); b = rnd(1200, 9999 - a); }
        r = a + b;
      } else {
        if (n === 1) { a = rnd(20, 99) * 100; b = rnd(1, a / 100 - 1) * 100; }
        else if (n === 2) { a = rnd(1500, 9900); b = rnd(120, 999); }
        else { a = rnd(4000, 9999); b = rnd(1200, a - 500); }
        r = a - b;
      }
      var u = n === 1 ? "Reken met honderdtallen: " + a / 100 + (plus ? " + " : " − ") + b / 100 + " = " + r / 100 + ". Dus <b>" + r + "</b>." : stappen(rijgAlles(a, b, !plus));
      return { tekst: som(a, plus ? "+" : "−", b), antw: r, uitleg: u, spreek: a + (plus ? " plus " : " min ") + b };
    },
    keer6: function (n) {
      var a, b, r, v;
      if (n === 1) {
        v = kies([0, 1, 2]);
        if (v === 0) { b = kies([10, 100, 1000]); a = b === 1000 ? rnd(2, 50) : rnd(2, 99); r = a * b; return { tekst: som(a, "×", b), antw: r, uitleg: a + " × " + b + ": zet " + { 10: "een 0", 100: "twee nullen", 1000: "drie nullen" }[b] + " achter de " + a + ". <b>" + g(r) + "</b>.", spreek: a + " keer " + b }; }
        if (v === 1) { a = rnd(2, 9) * 10; b = rnd(2, 9) * 10; r = a * b; return { tekst: som(a, "×", b), antw: r, uitleg: a / 10 + " × " + b / 10 + " = " + a * b / 100 + ". Er komen twee nullen bij: <b>" + r + "</b>.", spreek: a + " keer " + b }; }
        a = rnd(2, 9) * 100; b = rnd(2, 9); r = a * b; return { tekst: som(a, "×", b), antw: r, uitleg: a / 100 + " × " + b + " = " + a / 100 * b + ". Honderd keer zo veel: <b>" + r + "</b>.", spreek: a + " keer " + b };
      }
      if (n === 2) {
        a = rnd(3, 9); b = rnd(12, 98); while (b % 10 === 0) b = rnd(12, 98); r = a * b; var t = b - b % 10;
        return { tekst: som(a, "×", b), antw: r, model: vtabel([["", String(t), String(b % 10), "samen"], [a + " ×", String(a * t), String(a * (b % 10)), "?"]]), uitleg: stappen([a + " × " + t + " = " + a * t, a + " × " + b % 10 + " = " + a * (b % 10), a * t + " + " + a * (b % 10) + " = <b>" + r + "</b>"]), spreek: a + " keer " + b };
      }
      a = rnd(12, 29); b = rnd(12, 19); while (a % 10 === 0) a = rnd(12, 29); r = a * b; var e = b - 10;
      if (Math.random() < 0.35) { var d = kies([["In elke doos zitten " + a + " pakjes.", "Hoeveel pakjes zitten er in " + b + " dozen?"], ["In elke rij staan " + a + " stoelen.", "Hoeveel stoelen staan er in " + b + " rijen?"], ["Op elk vel zitten " + a + " stickers.", "Hoeveel stickers zitten er op " + b + " vellen?"]]); return { tekst: d[0] + " " + d[1], antw: r, model: vtabel([["", "10", String(e), "samen"], [a + " ×", String(a * 10), String(a * e), "?"]]), uitleg: stappen([b + " × " + a + ": " + a + " × 10 = " + a * 10, a + " × " + e + " = " + a * e, a * 10 + " + " + a * e + " = <b>" + r + "</b>"]) }; }
      return { tekst: som(a, "×", b), antw: r, model: vtabel([["", "10", String(e), "samen"], [a + " ×", String(a * 10), String(a * e), "?"]]), uitleg: stappen([a + " × 10 = " + a * 10, a + " × " + e + " = " + a * e, a * 10 + " + " + a * e + " = <b>" + r + "</b>"]), spreek: a + " keer " + b };
    },
    delen6: function (n) {
      var d, q, p;
      if (n === 1) { d = rnd(2, 9); q = rnd(2, 9); var m = kies([10, 100]); p = d * q * m; return { tekst: som(p, ":", d), antw: q * m, uitleg: d * q + " : " + d + " = " + q + ". Dus " + p + " : " + d + " = <b>" + q * m + "</b>.", spreek: p + " gedeeld door " + d }; }
      if (n === 2) {
        d = rnd(2, 6); q = rnd(12, 29); while (q % 10 === 0) q = rnd(12, 29); p = d * q; var k = q - q % 10;
        return { tekst: som(p, ":", d), antw: q, uitleg: stappen(["Splits " + p + " in " + d * k + " en " + d * (q - k), d * k + " : " + d + " = " + k, d * (q - k) + " : " + d + " = " + (q - k), k + " + " + (q - k) + " = <b>" + q + "</b>"]), spreek: p + " gedeeld door " + d };
      }
      d = rnd(3, 9); q = rnd(3, 12); var rest = rnd(1, d - 1); p = d * q + rest;
      if (Math.random() < 0.5) return { tekst: p + " : " + d + " = " + q + " rest ?", spreek: p + " gedeeld door " + d + " is " + q + ", en hoeveel blijft er over?", antw: rest, model: q <= 10 ? groepjes(q, d) : "", uitleg: stappen([q + " × " + d + " = " + q * d, p + " − " + q * d + " = <b>" + rest + "</b> over"]) };
      var plek = kies([4, 6, 8]), kids = plek * rnd(3, 7) + rnd(1, plek - 1), nodig = Math.ceil(kids / plek);
      return { tekst: kids + " kinderen gaan op schoolreis. In elk busje passen " + plek + " kinderen. Hoeveel busjes zijn er nodig?", antw: nodig, uitleg: stappen([kids + " : " + plek + " = " + Math.floor(kids / plek) + " rest " + kids % plek, "Voor die laatste " + kids % plek + " kinderen is ook een busje nodig: <b>" + nodig + "</b>"]) };
    },
    breuk6: function (n) {
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([1, 2, 3, 3]), nm, t;
      if (v === 0) {
        nm = n === 1 ? kies([2, 3, 4]) : kies([3, 4, 5, 6, 8]); t = rnd(1, nm - 1);
        return { tekst: "Welk deel is gekleurd?", keuzes: breukKeuzes(t, nm, schud([[nm - t, nm], [t, nm + 1], [t, nm - t], [nm, t], [t + 1, nm], [t, nm * 2]])), model: breukSVG(t, nm, kies(["taart", "strook"])), toonModel: true,
          uitleg: "Het geheel is in <b>" + nm + "</b> gelijke stukken verdeeld: dat is de noemer (onder). Er zijn er <b>" + t + "</b> gekleurd: de teller (boven). Dus " + br(t, nm) + "." };
      }
      if (v === 1) {
        var a, b, c, d;
        if (Math.random() < 0.5) { b = d = kies([5, 6, 8, 10]); a = rnd(1, b - 1); c = rnd(1, b - 1); while (c === a) c = rnd(1, b - 1); }
        else { a = c = 1; b = kies([2, 3, 4, 5, 6, 8, 10]); d = kies([2, 3, 4, 5, 6, 8, 10]); while (d === b) d = kies([2, 3, 4, 5, 6, 8, 10]); }
        var groter = a / b > c / d ? [a, b] : [c, d], kleiner = groter[0] === a && groter[1] === b ? [c, d] : [a, b];
        return { tekst: "Welke breuk is groter?", keuzes: keuzes(br(groter[0], groter[1]), [br(kleiner[0], kleiner[1])]), model: breukSVG(a, b, "strook") + breukSVG(c, d, "strook", BLAUW),
          uitleg: b === d ? "Dezelfde noemer, dus even grote stukken. Meer stukken is meer: " + br(groter[0], groter[1]) + " is groter." : "Allebei 1 stuk. Hoe kleiner de noemer, hoe groter de stukken. Dus " + br(groter[0], groter[1]) + " is groter." };
      }
      if (v === 2) {
        nm = kies([3, 4, 5, 6, 8, 10]); t = rnd(1, nm - 1);
        return { tekst: br(t, nm) + " + " + br("?", nm) + " = 1 hele", spreek: breukWoord(t, nm) + " plus hoeveel " + NOEMER[nm] + " is een hele?", antw: nm - t, model: breukSVG(t, nm, "strook"), uitleg: "Een hele is " + br(nm, nm) + ". " + nm + " − " + t + " = " + (nm - t) + ", dus <b>" + br(nm - t, nm) + "</b>." };
      }
      nm = kies([4, 6, 8]); var eet = rnd(1, nm - 2);
      return { tekst: "Een pizza is in " + nm + " gelijke stukken gesneden. Jij eet er " + eet + " op. Welk deel van de pizza is er nog over?", keuzes: breukKeuzes(nm - eet, nm, schud([[eet, nm], [nm - eet, eet], [1, nm - eet], [nm - eet, nm + 1]])), model: breukSVG(nm - eet, nm, "taart"),
        uitleg: nm + " − " + eet + " = " + (nm - eet) + " stukken over, van de " + nm + ". Dus " + br(nm - eet, nm) + "." };
    },
    breukRekenen6: function (n) {
      var v = n === 1 ? kies([0, 0, 2]) : n === 2 ? kies([0, 1, 2, 4]) : kies([1, 2, 3, 4]), nm, x, t;
      if (v === 0) { nm = n === 1 ? kies([2, 3, 4, 5]) : kies([3, 4, 5, 6, 8, 10]); x = nm * rnd(2, n === 1 ? 6 : 10); return { tekst: br(1, nm) + " van " + x + " = ?", spreek: breukWoord(1, nm) + " van " + x, antw: x / nm, model: x / nm <= 10 ? groepjes(nm, x / nm) : "", uitleg: "Verdeel " + x + " in " + nm + " gelijke groepjes: " + x + " : " + nm + " = <b>" + x / nm + "</b>." }; }
      if (v === 1) { nm = kies([3, 4, 5, 8, 10]); t = rnd(2, nm - 1); x = nm * rnd(2, 10); return { tekst: br(t, nm) + " van " + x + " = ?", spreek: breukWoord(t, nm) + " van " + x, antw: t * x / nm, model: x / nm <= 10 ? groepjes(nm, x / nm) : "", uitleg: stappen([br(1, nm) + " van " + x + " = " + x + " : " + nm + " = " + x / nm, br(t, nm) + " is " + t + " keer zo veel: " + t + " × " + x / nm + " = <b>" + t * x / nm + "</b>"]) }; }
      if (v === 2) {
        var b0 = kies([2, 3, 4, 5]), t0 = rnd(1, b0 - 1), k = kies([2, 3, 4]), boven = Math.random() < 0.5;
        return { tekst: br(t0, b0) + " = " + (boven ? br("?", b0 * k) : br(t0 * k, "?")), spreek: boven ? breukWoord(t0, b0) + " is hoeveel " + (NOEMER[b0 * k] || b0 * k + "ste") + "?" : breukWoord(t0, b0) + " is " + t0 * k + " gedeeld door hoeveel?", antw: boven ? t0 * k : b0 * k,
          model: breukSVG(t0, b0, "strook") + breukSVG(t0 * k, b0 * k, "strook", BLAUW), uitleg: "Verdeel elk stuk in " + k + ": teller en noemer allebei × " + k + ". " + br(t0, b0) + " = <b>" + br(t0 * k, b0 * k) + "</b>." };
      }
      if (v === 3) {
        nm = kies([4, 5, 6, 8, 10]);
        if (Math.random() < 0.5) { var p = rnd(1, nm - 2), q = rnd(1, nm - 1 - p); return { tekst: br(p, nm) + " + " + br(q, nm) + " = " + br("?", nm), spreek: breukWoord(p, nm) + " plus " + breukWoord(q, nm), antw: p + q, model: breukSVG(p + q, nm, "strook"), uitleg: "Dezelfde noemer: tel de tellers op. " + p + " + " + q + " = " + (p + q) + ", dus <b>" + br(p + q, nm) + "</b>." }; }
        t = rnd(1, nm - 1); return { tekst: "1 − " + br(t, nm) + " = " + br("?", nm), spreek: "1 min " + breukWoord(t, nm), antw: nm - t, model: breukSVG(nm - t, nm, "strook"), uitleg: "1 hele = " + br(nm, nm) + ". " + nm + " − " + t + " = " + (nm - t) + ", dus <b>" + br(nm - t, nm) + "</b>." };
      }
      var vr = kies([[br(1, 2) + " uur", 30, "minuten", "min", "1 uur = 60 minuten"], [br(1, 4) + " uur", 15, "minuten", "min", "1 uur = 60 minuten"], [br(3, 4) + " uur", 45, "minuten", "min", "1 uur = 60 minuten"], [br(1, 2) + " kilo", 500, "gram", "g", "1 kilo = 1000 gram"], [br(1, 4) + " kilo", 250, "gram", "g", "1 kilo = 1000 gram"], [br(1, 2) + " liter", 500, "milliliter", "ml", "1 liter = 1000 milliliter"], [br(3, 4) + " liter", 750, "milliliter", "ml", "1 liter = 1000 milliliter"], [br(1, 10) + " meter", 10, "centimeter", "cm", "1 meter = 100 centimeter"]]);
      return { tekst: "Hoeveel " + vr[2] + " is " + vr[0] + "?", antw: vr[1], eenheid: vr[3], uitleg: vr[4] + ". Dus " + vr[0] + " = <b>" + vr[1] + " " + vr[3] + "</b>." };
    },
    komma6: function (n) {
      var v = n === 1 ? kies([0, 1, 4]) : n === 2 ? kies([0, 1, 2, 3, 4, 5]) : kies([2, 3, 3, 5, 5, 4]), t, a, b;
      if (v === 0) {
        var max = n === 1 ? 1 : 2; t = max === 1 ? rnd(1, 9) : rnd(11, 19); if (t === 10) t = 13;
        return { tekst: "Welk getal hoort bij de pijl?", antw: t / 10, model: lijnSVG(0, max, { pijl: t / 10, labels: max === 1 ? [0, 0.5, 1] : [0, 1, 2], streep: 0.1, groot: max === 1 ? 0.5 : 1 }), toonModel: true,
          uitleg: "Tussen twee hele getallen zitten 10 stapjes van 0,1. De pijl staat " + t % 10 + " stapjes na de " + Math.floor(t / 10) + ": <b>" + g(t / 10) + "</b>." };
      }
      if (v === 1) {
        var d = rnd(1, 9), h = n === 1 ? 0 : rnd(1, 5), goed = g(h + d / 10), f = uniek([goed], 4, function () { return kies([g(h + d / 100), String(h * 10 + d), g(d + h / 10), g(h + 1 + d / 10), g(h + (d * 10 + 1) / 100)]); });
        return { tekst: "Welk getal is " + (h ? h + " hele en " : "") + d + " tiende" + (d > 1 ? "n" : "") + "?", keuzes: keuzes(goed, f.slice(1)), uitleg: "Het eerste cijfer achter de komma zijn de tienden. Dus <b>" + goed + "</b>." };
      }
      if (v === 2) {
        var i = rnd(0, 4), x = rnd(1, 9), y = rnd(11, 99); while (y === x * 10 || y % 10 === 0) y = rnd(11, 99);
        a = i + x / 10; b = i + y / 100; var hoog = Math.max(a, b), laag = Math.min(a, b), twee = function (z) { return z.toFixed(2).replace(".", ","); };
        return { tekst: "Welk getal is groter?", keuzes: keuzes(g(hoog), [g(laag)]), uitleg: "Maak ze even lang: " + twee(a) + " en " + twee(b) + ". " + Math.round(hoog * 100 % 100) + " honderdsten is meer dan " + Math.round(laag * 100 % 100) + ". Dus <b>" + g(hoog) + "</b>." };
      }
      if (v === 3) {
        a = rnd(5, 49); b = rnd(3, 29); var plus = Math.random() < 0.5; if (!plus && a < b) { var tmp = a; a = b; b = tmp; } if (a === b) a += 4;
        var r = plus ? a + b : a - b;
        return { tekst: som(a / 10, plus ? "+" : "−", b / 10), antw: r / 10, uitleg: stappen(["Reken in tienden: " + a + (plus ? " + " : " − ") + b + " = " + r + " tienden", "Dus <b>" + g(r / 10) + "</b>"]), spreek: g(a / 10) + (plus ? " plus " : " min ") + g(b / 10) };
      }
      if (v === 4) {
        var stap = n === 1 ? 50 : 5, p = rnd(1, 9) * 100 + rnd(1, 100 / stap - 1) * stap, q = rnd(1, 5) * 100 + rnd(1, 100 / stap - 1) * stap;
        return { tekst: "Een schrift kost " + euro(p) + " en een pen " + euro(q) + ". Hoeveel is dat samen?", antw: (p + q) / 100, eenheid: "€", uitleg: stappen([Math.floor(p / 100) + " + " + Math.floor(q / 100) + " = " + (Math.floor(p / 100) + Math.floor(q / 100)) + " euro", p % 100 + " + " + q % 100 + " = " + (p % 100 + q % 100) + " cent", "Samen <b>" + euro(p + q) + "</b>"]) };
      }
      var w = kies([0, 1, 2]);
      if (w === 0) { t = rnd(11, 99); while (t % 10 === 0) t = rnd(11, 99); return { tekst: g(t / 10) + " × 10 = ?", antw: t, uitleg: "Bij × 10 schuift elk cijfer één plek naar links: <b>" + t + "</b>.", spreek: g(t / 10) + " keer 10" }; }
      if (w === 1) { t = rnd(11, 99); while (t % 10 === 0) t = rnd(11, 99); return { tekst: t + " : 10 = ?", antw: t / 10, uitleg: "Bij : 10 schuift elk cijfer één plek naar rechts: <b>" + g(t / 10) + "</b>.", spreek: t + " gedeeld door 10" }; }
      t = rnd(11, 99); while (t % 10 === 0) t = rnd(11, 99); return { tekst: g(t / 100) + " × 100 = ?", antw: t, uitleg: "Bij × 100 schuift elk cijfer twee plekken naar links: <b>" + t + "</b>.", spreek: g(t / 100) + " keer 100" };
    },
    metriek6: function (n) {
      var C = [["km", "m", 1000, "m"], ["m", "dm", 10, "m"], ["m", "cm", 100, "m"], ["dm", "cm", 10, "m"], ["cm", "mm", 10, "m"], ["kg", "g", 1000, "g"], ["l", "dl", 10, "l"], ["l", "cl", 100, "l"], ["l", "ml", 1000, "l"], ["dl", "ml", 100, "l"]];
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([2, 3, 4, 4]), c = kies(C), x, t;
      var hulp = ladder(c[3], [c[0], c[1]]), regel = "1 " + c[0] + " = " + c[2] + " " + c[1];
      if (v === 0) { x = rnd(2, 9); return { tekst: x + " " + c[0] + " = ? " + c[1], antw: x * c[2], eenheid: c[1], model: hulp, uitleg: regel + ", dus " + x + " " + c[0] + " = <b>" + x * c[2] + " " + c[1] + "</b>." }; }
      if (v === 1) { x = rnd(2, 9); return { tekst: x * c[2] + " " + c[1] + " = ? " + c[0], antw: x, eenheid: c[0], model: hulp, uitleg: regel + ". " + x * c[2] + " : " + c[2] + " = <b>" + x + " " + c[0] + "</b>." }; }
      t = rnd(11, 49); while (t % 10 === 0) t = rnd(11, 49);
      if (v === 2) return { tekst: g(t / 10) + " " + c[0] + " = ? " + c[1], antw: t * c[2] / 10, eenheid: c[1], model: hulp, uitleg: regel + ". " + g(t / 10) + " × " + c[2] + " = <b>" + g(t * c[2] / 10) + " " + c[1] + "</b>." };
      if (v === 3) return { tekst: g(t * c[2] / 10) + " " + c[1] + " = ? " + c[0], antw: t / 10, eenheid: c[0], model: hulp, uitleg: regel + ". " + g(t * c[2] / 10) + " : " + c[2] + " = <b>" + g(t / 10) + " " + c[0] + "</b>." };
      var k = kies([0, 1, 2, 3]);
      if (k === 0) { var fles = kies([[1500, "1,5"], [2000, "2"], [1000, "1"]]), glas = kies([250, 200]); if (fles[0] % glas) glas = 250; return { tekst: "Een fles limonade is " + fles[1] + " liter. Hoeveel glazen van " + glas + " ml kun je vullen?", antw: fles[0] / glas, uitleg: stappen([fles[1] + " liter = " + fles[0] + " ml", fles[0] + " : " + glas + " = <b>" + fles[0] / glas + "</b>"]) }; }
      if (k === 1) { var rond = kies([200, 250, 400, 500]), keer = rnd(2, 6); return { tekst: "Je loopt " + keer + " rondjes van " + rond + " meter. Hoeveel kilometer is dat?", antw: rond * keer / 1000, eenheid: "km", uitleg: stappen([keer + " × " + rond + " = " + rond * keer + " meter", "1000 meter = 1 km, dus <b>" + g(rond * keer / 1000) + " km</b>"]) }; }
      if (k === 2) { var pak = rnd(2, 3), gebr = kies([250, 500, 750, 400, 600]); return { tekst: "Een zak rijst weegt " + pak + " kilo. Je gebruikt " + gebr + " gram. Hoeveel gram is er nog?", antw: pak * 1000 - gebr, eenheid: "g", uitleg: stappen([pak + " kilo = " + pak * 1000 + " gram", pak * 1000 + " − " + gebr + " = <b>" + (pak * 1000 - gebr) + " gram</b>"]) }; }
      var plank = rnd(2, 4), stuk = kies([25, 50, 20]); return { tekst: "Een plank is " + plank + " meter lang. Je zaagt er stukken van " + stuk + " cm van. Hoeveel stukken krijg je?", antw: plank * 100 / stuk, uitleg: stappen([plank + " meter = " + plank * 100 + " cm", plank * 100 + " : " + stuk + " = <b>" + plank * 100 / stuk + "</b>"]) };
    },
    opp6: function (n) {
      var v = n === 1 ? kies([0, 0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([1, 2, 3, 4]), l = rnd(3, n === 1 ? 6 : 9), b = rnd(2, n === 1 ? 4 : 7);
      if (l === b) l++;
      if (v === 0) return { tekst: "Elk hokje is 1 cm². Wat is de oppervlakte?", antw: l * b, eenheid: "cm²", model: rechthoek(l, b, { raster: true }), toonModel: true, uitleg: b + " rijen van " + l + " hokjes: " + b + " × " + l + " = <b>" + l * b + " cm²</b>." };
      if (v === 1) return { tekst: "Wat is de omtrek van deze rechthoek?", antw: 2 * (l + b), eenheid: "cm", model: rechthoek(l, b, { maten: "cm" }), toonModel: true, uitleg: "De omtrek is de rand helemaal rond: " + l + " + " + b + " + " + l + " + " + b + " = <b>" + 2 * (l + b) + " cm</b>." };
      if (v === 2) { var e = kies(["cm", "m"]); return { tekst: "Wat is de oppervlakte van deze rechthoek?", antw: l * b, eenheid: e + "²", model: rechthoek(l, b, { maten: e }), toonModel: true, uitleg: "Oppervlakte = lengte × breedte: " + l + " × " + b + " = <b>" + l * b + " " + e + "²</b>." }; }
      if (v === 3) { var z = rnd(3, 12); return { tekst: "Een vierkant heeft een omtrek van " + 4 * z + " cm. Hoe lang is één zijde?", antw: z, eenheid: "cm", uitleg: "Een vierkant heeft 4 even lange zijden: " + 4 * z + " : 4 = <b>" + z + " cm</b>." }; }
      var vr = kies([["In welke maat meet je de oppervlakte van een voetbalveld?", "m²", ["cm²", "m", "km"]], ["In welke maat meet je de oppervlakte van een postzegel?", "cm²", ["m²", "km²", "cm"]], ["Je zet een hek om de tuin. Wat moet je dan weten?", "de omtrek", ["de oppervlakte", "het gewicht"]], ["Je legt tegels op de vloer. Wat moet je dan weten?", "de oppervlakte", ["de omtrek", "de inhoud"]]]);
      return { tekst: vr[0], keuzes: keuzes(vr[1], vr[2]), uitleg: "<b>" + vr[1] + "</b>. De omtrek is de rand eromheen, de oppervlakte is hoeveel ruimte het vlak inneemt." };
    },
    tijd6: function (n) {
      var v = n === 1 ? kies([0, 1, 2]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 3, 4, 4]), k;
      if (v === 0) {
        var u = rnd(13, 23), m = kies([0, 15, 30, 45]), goed = tijdWoorden(u - 12, m), f = uniek([goed], 4, function () { return kies([tijdWoorden(u - 10, m), tijdWoorden(u - 12, (m + 30) % 60), tijdWoorden(u - 11, m), tijdWoorden(u % 10 || 10, m)]); });
        return { tekst: "Hoe zeg je " + digitaal(u, m) + " op een gewone klok?", keuzes: keuzes(goed, f.slice(1)), model: klokSVG(u - 12, m), uitleg: u + " − 12 = " + (u - 12) + ". " + digitaal(u - 12, m) + " is <b>" + goed + "</b>." };
      }
      if (v === 1) {
        k = kies([0, 1, 2, 3]);
        if (k === 0) { var h = rnd(1, 3), mm = kies([10, 15, 20, 30, 45]); return { tekst: h + " uur en " + mm + " minuten = ? minuten", antw: h * 60 + mm, eenheid: "min", uitleg: stappen(["1 uur = 60 minuten, dus " + h + " uur = " + h * 60 + " minuten", h * 60 + " + " + mm + " = <b>" + (h * 60 + mm) + " minuten</b>"]) }; }
        var x = rnd(2, k === 3 ? 8 : 5), R = [null, [60, "minuten", "seconden", "sec"], [24, "dagen", "uur", "uur"], [7, "weken", "dagen", "dagen"]][k];
        return { tekst: x + " " + R[1] + " = ? " + R[2], antw: x * R[0], eenheid: R[3], uitleg: "1 " + { minuten: "minuut", dagen: "dag", weken: "week" }[R[1]] + " = " + R[0] + " " + R[2] + ", dus " + x + " × " + R[0] + " = <b>" + x * R[0] + " " + R[2] + "</b>." };
      }
      if (v === 2) {
        k = kies([0, 1, 2]);
        if (k === 0) { var M = kies([["januari", 31], ["maart", 31], ["april", 30], ["mei", 31], ["juni", 30], ["juli", 31], ["augustus", 31], ["september", 30], ["oktober", 31], ["november", 30], ["december", 31]]); return { tekst: "Hoeveel dagen heeft " + M[0] + "?", keuzes: keuzes(String(M[1]), [String(M[1] === 31 ? 30 : 31), "28"]), uitleg: M[0][0].toUpperCase() + M[0].slice(1) + " heeft <b>" + M[1] + "</b> dagen. Tel op je knokkels: een knokkel is 31, een kuiltje 30 (behalve februari)." }; }
        if (k === 1) { var d0 = rnd(0, 6), na = rnd(8, 20); return { tekst: "Vandaag is het " + dag(d0) + ". Welke dag is het over " + na + " dagen?", keuzes: keuzes(dag(d0 + na), [dag(d0 + na + 1), dag(d0 + na - 1), dag(d0 + na + 3)]), uitleg: "Na 7 dagen is het weer " + dag(d0) + ". " + na + " = " + 7 * Math.floor(na / 7) + " + " + na % 7 + ". Dus nog " + na % 7 + " dagen verder: <b>" + dag(d0 + na) + "</b>." }; }
        return kies([{ tekst: "Hoeveel weken heeft een jaar ongeveer?", keuzes: keuzes("52", ["12", "365", "100"]), uitleg: "Een jaar heeft 365 dagen. 365 : 7 is ongeveer <b>52</b> weken." }, { tekst: "Hoeveel dagen heeft een jaar?", keuzes: keuzes("365", ["52", "300", "12"]), uitleg: "Een jaar heeft <b>365</b> dagen (in een schrikkeljaar 366)." }]);
      }
      if (v === 3) {
        var s = rnd(8, 20) * 60 + rnd(0, 11) * 5, du = n === 2 ? kies([25, 35, 40, 50, 75, 90]) : kies([75, 95, 105, 130, 145]), e = s + du, f2 = uniek([dig(e)], 4, function () { return dig(e + kies([-10, 10, 60, -60, 40])); });
        return { tekst: "De film begint om " + dig(s) + " en duurt " + duurWoord(du) + ". Hoe laat is hij afgelopen?", keuzes: keuzes(dig(e), f2.slice(1)), uitleg: stappen(du >= 60 ? [dig(s) + " + " + Math.floor(du / 60) + " uur = " + dig(s + 60 * Math.floor(du / 60)), (du % 60 ? dig(s + 60 * Math.floor(du / 60)) + " + " + du % 60 + " minuten = " : "") + "<b>" + dig(e) + "</b>"] : [dig(s) + " + " + du + " minuten = <b>" + dig(e) + "</b>"]) };
      }
      var b0 = rnd(8, 15) * 60 + kies([35, 40, 45, 50, 55]), duur = rnd(10, 22) * 5, eind = b0 + duur; if (eind % 60 === 0) { duur += 5; eind += 5; } var tot = Math.ceil(b0 / 60) * 60;
      return { tekst: "De les begint om " + dig(b0) + " en eindigt om " + dig(eind) + ". Hoeveel minuten duurt de les?", antw: duur, eenheid: "min", uitleg: stappen([dig(b0) + " tot " + dig(tot) + ": " + (tot - b0) + " min", dig(tot) + " tot " + dig(eind) + ": " + (eind - tot) + " min", "Samen <b>" + duur + " minuten</b>"]) };
    },
    verhouding6: function (n) {
      var v = n === 1 ? kies([0, 0, 2]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 2, 3, 4]), k;
      if (v === 0) {
        var r = kies([["pannenkoeken", "eieren", 4, 2], ["koekjes", "gram boter", 10, 50], ["kinderen", "flessen water", 4, 2], ["liter limonade", "dl siroop", 2, 3]]);
        k = n === 1 ? rnd(2, 3) : rnd(2, 6);
        return { tekst: "Voor " + r[2] + " " + r[0] + " heb je " + r[3] + " " + r[1] + " nodig. Hoeveel " + r[1] + " heb je nodig voor " + r[2] * k + " " + r[0] + "?", antw: r[3] * k, model: vtabel([[r[0], String(r[2]), String(r[2] * k)], [r[1], String(r[3]), "?"]]), toonModel: n === 1,
          uitleg: r[2] * k + " is " + k + " keer zo veel als " + r[2] + ". Dus ook " + k + " × " + r[3] + " = <b>" + r[3] * k + "</b>." };
      }
      if (v === 1) {
        var p = kies([75, 120, 150, 125, 90, 60]), a = rnd(2, 4), b = rnd(a + 1, 8), ding = kies([["schriften", "schrift"], ["pennen", "pen"], ["broodjes", "broodje"]]);
        return { tekst: a + " " + ding[0] + " kosten samen " + euro(a * p) + ". Hoeveel kosten " + b + " " + ding[0] + "?", antw: b * p / 100, eenheid: "€", model: vtabel([["aantal", String(a), "1", String(b)], ["prijs", euro(a * p), "", "?"]]),
          uitleg: stappen(["1 " + ding[1] + ": " + euro(a * p) + " : " + a + " = " + euro(p), b + " " + ding[0] + ": " + b + " × " + euro(p) + " = <b>" + euro(b * p) + "</b>"]) };
      }
      if (v === 2) {
        var uren = [8, 10, 12, 14, 16, 18], tp = [rnd(4, 7) * 2], i;
        for (i = 1; i < 6; i++) tp.push(i <= 3 ? tp[i - 1] + kies([2, 4, 6]) : tp[i - 1] - kies([2, 4]));
        if (tp[4] >= tp[3]) tp[4] = tp[3] - 2;
        var data = uren.map(function (u, j) { return [u + " u", tp[j]]; }), max = Math.ceil((Math.max.apply(null, tp) + 2) / 4) * 4, model = lijnGrafiek(data, max, 2, 4, "Temperatuur op een lentedag (graden)");
        k = n === 1 ? 0 : kies([0, 1, 2]);
        if (k === 0) { i = rnd(0, 5); return { tekst: "Hoe warm was het om " + uren[i] + " uur?", antw: tp[i], eenheid: "°", model: model, toonModel: true, uitleg: "Zoek " + uren[i] + " u onderaan, ga omhoog naar de stip en kijk links: <b>" + tp[i] + " graden</b>." }; }
        if (k === 1) return { tekst: "Hoe laat was het het warmst?", keuzes: keuzes(uren[3] + " uur", [uren[2] + " uur", uren[4] + " uur", uren[5] + " uur"]), model: model, toonModel: true, uitleg: "De hoogste stip staat bij <b>" + uren[3] + " uur</b>." };
        i = rnd(0, 2); var j2 = rnd(i + 1, 3);
        return { tekst: "Hoeveel graden werd het warmer tussen " + uren[i] + " en " + uren[j2] + " uur?", antw: tp[j2] - tp[i], eenheid: "°", model: model, toonModel: true, uitleg: "Om " + uren[i] + " uur " + tp[i] + " graden, om " + uren[j2] + " uur " + tp[j2] + " graden. " + tp[j2] + " − " + tp[i] + " = <b>" + (tp[j2] - tp[i]) + "</b>." };
      }
      if (v === 3) {
        k = kies([0, 1, 2]);
        if (k === 0) { var sn = kies([60, 80, 90, 100]), u2 = rnd(2, 5); return { tekst: "Een trein rijdt " + sn + " km per uur. Hoe ver komt hij in " + u2 + " uur?", antw: sn * u2, eenheid: "km", model: vtabel([["uur", "1", String(u2)], ["km", String(sn), "?"]]), uitleg: u2 + " × " + sn + " = <b>" + sn * u2 + " km</b>." }; }
        if (k === 1) { var f = kies([12, 15, 20]), uu = rnd(2, 4); return { tekst: "Een fietser fietst " + f + " km per uur. Hoeveel uur doet hij over " + f * uu + " km?", antw: uu, eenheid: "uur", model: vtabel([["uur", "1", "?"], ["km", String(f), String(f * uu)]]), uitleg: f * uu + " : " + f + " = <b>" + uu + " uur</b>." }; }
        var dr = kies([2, 3, 4, 5]), uw = rnd(3, 8); return { tekst: "Een kraan druppelt " + dr + " liter per uur. Hoeveel liter is dat na " + uw + " uur?", antw: dr * uw, eenheid: "l", uitleg: uw + " × " + dr + " = <b>" + dr * uw + " liter</b>." };
      }
      var sc = kies([[100, "meter"], [10, "kilometer"], [50, "meter"]]), cm = rnd(2, 9);
      return { tekst: "Op de kaart is 1 cm in het echt " + sc[0] + " " + sc[1] + ". Hoeveel " + sc[1] + " is " + cm + " cm op de kaart?", antw: cm * sc[0], eenheid: sc[1] === "meter" ? "m" : "km", model: vtabel([["kaart (cm)", "1", String(cm)], ["echt (" + sc[1] + ")", String(sc[0]), "?"]]), uitleg: cm + " × " + sc[0] + " = <b>" + cm * sc[0] + " " + sc[1] + "</b>." };
    }
  });

  // ---------------------------------------------------------------- groep 7
  Object.assign(GEN, {
    groot7: function (n) {
      var v = n === 1 ? kies([0, 1, 3]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([1, 2, 3, 4]), maak = function () { return n === 1 ? rnd(100001, 999999) : rnd(1000001, 9999999); }, x = maak();
      if (v === 0) return waardeVraag(maak);
      if (v === 1) {
        var e = kies(n === 1 ? [1000, 10000] : [10000, 100000]); while (x % e === e / 2 || x % e === 0) x = maak();
        var r = Math.round(x / e) * e, opt = uniek([g(r)], 4, function () { return g(kies([r + e, r - e, Math.round(x / (e * 10)) * e * 10, Math.floor(x / e) * e === r ? r + e : r - e])); });
        return { tekst: "Rond " + g(x) + " af op " + PLEKAF[e] + ".", keuzes: keuzes(g(r), opt.slice(1)), uitleg: g(x) + " ligt tussen " + g(Math.floor(x / e) * e) + " en " + g(Math.floor(x / e) * e + e) + ", en dichter bij <b>" + g(r) + "</b>." };
      }
      if (v === 2) return { tekst: "Schrijf in cijfers: <b>" + getalWoordGroot(x) + "</b>", spreek: getalWoordGroot(x), antw: x, uitleg: getalWoordGroot(x) + " = <b>" + g(x) + "</b>." };
      if (v === 3) {
        var k = kies(n === 1 ? [5000, 10000, 50000] : [50000, 100000, 500000]), a = rnd(1, 8) * k * 4, b = a + 2 * k;
        return { tekst: "Welk getal ligt precies in het midden van " + g(a) + " en " + g(b) + "?", antw: a + k, model: lijnSVG(a, b, { labels: [a, b], streep: k / 5 }), uitleg: "Het verschil is " + g(2 * k) + ". De helft daarvan is " + g(k) + ". " + g(a) + " + " + g(k) + " = <b>" + g(a + k) + "</b>." };
      }
      var opties = uniek([x], 4, function () { return x + kies([-1000000, 1000000, -100000, 100000, 90000, -90000, 10000, -10000]); }).filter(function (y) { return y > 99999; });
      var max = Math.max.apply(null, opties);
      return { tekst: "Welk getal is het grootst?", keuzes: keuzes(g(max), opties.filter(function (y) { return y !== max; }).map(g)), uitleg: "Kijk eerst naar het aantal cijfers, dan naar het eerste cijfer dat verschilt. <b>" + g(max) + "</b> is het grootst." };
    },
    komma7: function (n) {
      var v = n === 1 ? kies([0, 1, 4]) : n === 2 ? kies([0, 1, 2, 3, 4, 5]) : kies([2, 3, 4, 5]), h, a, b;
      if (v === 0) { var t = rnd(0, 9); h = rnd(1, 9); var x = (t * 10 + h) / 100; return { tekst: "Welk getal hoort bij de pijl?", antw: x, model: lijnSVG(t / 10, (t + 1) / 10, { labels: [t / 10, (t * 10 + 5) / 100, (t + 1) / 10], streep: 0.01, groot: 0.05, pijl: x }), toonModel: true, uitleg: "Tussen " + g(t / 10) + " en " + g((t + 1) / 10) + " zitten 10 stapjes van 0,01. De pijl staat bij <b>" + g(x) + "</b>." }; }
      if (v === 1) {
        var e = rnd(1, 9), d1 = rnd(1, 9), d2 = rnd(1, 9); while (d1 === e) d1 = rnd(1, 9); while (d2 === e || d2 === d1) d2 = rnd(1, 9);
        var getal = g(e + d1 / 10 + d2 / 100), p = kies([1, 2]), c = p === 1 ? d1 : d2, nm = p === 1 ? "tienden" : "honderdsten";
        return { tekst: "Wat betekent de " + c + " in " + getal + "?", keuzes: keuzes(c + " " + nm, [c + " " + (p === 1 ? "honderdsten" : "tienden"), c + " eenheden", c + " tientallen"]), uitleg: "Het eerste cijfer achter de komma zijn de tienden, het tweede de honderdsten. Dus <b>" + c + " " + nm + "</b>." };
      }
      if (v === 2) {
        a = rnd(1, 9); b = rnd(1, 9); while (b === a) b = rnd(1, 9);
        var set = [a / 10, a / 100, (10 * a + b) / 100, (10 * b + a) / 100], groot = Math.random() < 0.5, doel = groot ? Math.max.apply(null, set) : Math.min.apply(null, set);
        return { tekst: "Welk getal is het " + (groot ? "grootst" : "kleinst") + "?", keuzes: keuzes(g(doel), set.filter(function (s) { return s !== doel; }).map(g)), uitleg: "Maak ze even lang: " + set.map(function (s) { return s.toFixed(2).replace(".", ","); }).join(", ") + ". Dan zie je dat <b>" + g(doel) + "</b> het " + (groot ? "grootst" : "kleinst") + " is." };
      }
      if (v === 3) {
        h = rnd(101, 999); while (h % 10 === 5 || h % 10 === 0 || h % 100 === 50) h = rnd(101, 999);
        if (n === 3 && Math.random() < 0.5) return { tekst: "Rond " + g(h / 100) + " af op een heel getal.", antw: Math.round(h / 100), uitleg: g(h / 100) + " ligt tussen " + Math.floor(h / 100) + " en " + (Math.floor(h / 100) + 1) + ", en dichter bij <b>" + Math.round(h / 100) + "</b>." };
        return { tekst: "Rond " + g(h / 100) + " af op één cijfer achter de komma.", antw: Math.round(h / 10) / 10, uitleg: "Kijk naar het tweede cijfer achter de komma: " + h % 10 + (h % 10 < 5 ? " is minder dan 5, dus naar beneden" : " is 5 of meer, dus naar boven") + ": <b>" + g(Math.round(h / 10) / 10) + "</b>." };
      }
      if (v === 4) {
        a = rnd(105, 899); b = n === 1 ? rnd(15, 99) : rnd(105, 499); var plus = Math.random() < 0.5; if (!plus && b >= a) { var tm = a; a = b; b = tm; } if (a === b) a += 7;
        var r = plus ? a + b : a - b;
        return { tekst: som(a / 100, plus ? "+" : "−", b / 100), antw: r / 100, uitleg: stappen(["Reken in honderdsten: " + a + (plus ? " + " : " − ") + b + " = " + r, "Dus <b>" + g(r / 100) + "</b>"]), spreek: g(a / 100) + (plus ? " plus " : " min ") + g(b / 100) };
      }
      var w = kies([0, 1, 2, 3]);
      h = rnd(101, 999); while (h % 10 === 0) h = rnd(101, 999);
      if (w === 0) return { tekst: g(h / 100) + " × 10 = ?", antw: h / 10, uitleg: "× 10: elk cijfer schuift één plek naar links. <b>" + g(h / 10) + "</b>.", spreek: g(h / 100) + " keer 10" };
      if (w === 1) return { tekst: g(h / 100) + " × 100 = ?", antw: h, uitleg: "× 100: elk cijfer schuift twee plekken naar links. <b>" + h + "</b>.", spreek: g(h / 100) + " keer 100" };
      if (w === 2) return { tekst: g(h / 100) + " × 1000 = ?", antw: h * 10, uitleg: "× 1000: elk cijfer schuift drie plekken naar links. <b>" + h * 10 + "</b>.", spreek: g(h / 100) + " keer 1000" };
      return { tekst: h + " : 100 = ?", antw: h / 100, uitleg: ": 100: elk cijfer schuift twee plekken naar rechts. <b>" + g(h / 100) + "</b>.", spreek: h + " gedeeld door 100" };
    },
    hoofd7: function (n) {
      var v = n === 1 ? kies([0, 3]) : n === 2 ? kies([0, 1, 3, 4]) : kies([0, 1, 2, 4]), a, b, k;
      if (v === 0) {
        k = kies([0, 1, 2]);
        if (k === 0) { var dd = kies([1, 2]); a = rnd(2, 9) * 100 - dd; b = rnd(120, 680); return { tekst: som(a, "+", b), antw: a + b, uitleg: stappen([a + " is bijna " + (a + dd) + ". " + (a + dd) + " + " + b + " = " + (a + dd + b), "Er is " + dd + " te veel bij gedaan: " + (a + dd + b) + " − " + dd + " = <b>" + (a + b) + "</b>"]), spreek: a + " plus " + b }; }
        if (k === 1) { var de = kies([1, 2, 5]); a = rnd(3, 9) * 1000; b = rnd(1, a / 1000 - 1) * 1000 - de; return { tekst: som(a, "−", b), antw: a - b, uitleg: stappen([b + " is bijna " + (b + de) + ". " + a + " − " + (b + de) + " = " + (a - b - de), "Je hebt " + de + " te veel afgehaald: " + (a - b - de) + " + " + de + " = <b>" + (a - b) + "</b>"]), spreek: a + " min " + b }; }
        a = kies([99, 49, 19, 29]); b = rnd(3, 9); return { tekst: som(a, "×", b), antw: a * b, uitleg: stappen([(a + 1) + " × " + b + " = " + (a + 1) * b, "Eén " + b + " te veel: " + (a + 1) * b + " − " + b + " = <b>" + a * b + "</b>"]), spreek: a + " keer " + b };
      }
      if (v === 1) {
        k = kies([0, 1, 2]);
        if (k === 0) { b = 4 * rnd(2, 9); return { tekst: som(25, "×", b), antw: 25 * b, uitleg: stappen(["25 × 4 = 100", b + " = 4 × " + b / 4 + ", dus 25 × " + b + " = 100 × " + b / 4 + " = <b>" + 25 * b + "</b>"]), spreek: "25 keer " + b }; }
        if (k === 1) { b = 2 * rnd(6, 24); return { tekst: som(50, "×", b), antw: 50 * b, uitleg: "50 is de helft van 100. 100 × " + b + " = " + 100 * b + ", de helft is <b>" + 50 * b + "</b>.", spreek: "50 keer " + b }; }
        b = 2 * rnd(11, 49); return { tekst: som(5, "×", b), antw: 5 * b, uitleg: "5 is de helft van 10. 10 × " + b + " = " + 10 * b + ", de helft is <b>" + 5 * b + "</b>.", spreek: "5 keer " + b };
      }
      if (v === 2) {
        var keer = Math.random() < 0.5, x1 = rnd(2, 9), x2 = rnd(2, 5), est, txt;
        if (keer) { a = x1 * 100 + kies([-3, -2, 2, 3, -1]); b = x2 * 10 + kies([-1, 1, 2, -2]); est = x1 * 100 * x2 * 10; txt = a + " × " + b; }
        else { b = x2 * 10 + kies([-1, 1]); est = x1 * 10; a = est * x2 * 10 + kies([-20, -10, 10, 20]); txt = a + " : " + b; }
        return { tekst: "Ongeveer hoeveel is " + txt + "?", spreek: "Ongeveer hoeveel is " + txt.replace("×", "keer").replace(":", "gedeeld door"), keuzes: keuzes(g(est), [g(est * 10), g(est / 10), g(est * 2)].filter(function (s) { return s !== g(est); })), uitleg: keer ? a + " is ongeveer " + x1 * 100 + " en " + b + " ongeveer " + x2 * 10 + ". " + x1 * 100 + " × " + x2 * 10 + " = <b>" + g(est) + "</b>." : a + " is ongeveer " + g(est * x2 * 10) + " en " + b + " ongeveer " + x2 * 10 + ". " + g(est * x2 * 10) + " : " + x2 * 10 + " = <b>" + g(est) + "</b>." };
      }
      if (v === 3) {
        a = rnd(11, 79) * 50; b = rnd(11, 79) * 50;
        if (Math.random() < 0.5) { var A = a - a % 1000 + b - b % 1000, B = a % 1000 + b % 1000; return { tekst: som(a, "+", b), antw: a + b, uitleg: stappen([(a - a % 1000) + " + " + (b - b % 1000) + " = " + A, a % 1000 + " + " + b % 1000 + " = " + B, A + " + " + B + " = <b>" + (a + b) + "</b>"]), spreek: a + " plus " + b }; }
        a = rnd(5, 9) * 1000; b = rnd(11, a / 50 - 10) * 50; return { tekst: som(a, "−", b), antw: a - b, uitleg: stappen(rijgAlles(a, b, true)), spreek: a + " min " + b };
      }
      var d = rnd(2, 9) * 10, q = rnd(2, 9) * 10, p = d * q;
      return { tekst: som(p, ":", d), antw: q, uitleg: "Haal bij allebei een 0 weg: " + p / 10 + " : " + d / 10 + " = <b>" + q + "</b>.", spreek: p + " gedeeld door " + d };
    },
    keerdeel7: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([0, 2, 3, 4]), a, b, r, d, q, p;
      if (v === 0) {
        a = rnd(12, n === 1 ? 19 : 49); b = rnd(11, n === 1 ? 19 : 39); while (a % 10 === 0) a++; while (b % 10 === 0) b++; r = a * b; var t = b - b % 10, e = b % 10;
        return { tekst: som(a, "×", b), antw: r, model: vtabel([["", String(t), String(e), "samen"], [a + " ×", String(a * t), String(a * e), "?"]]), uitleg: stappen([a + " × " + t + " = " + a * t, a + " × " + e + " = " + a * e, a * t + " + " + a * e + " = <b>" + r + "</b>"]), spreek: a + " keer " + b };
      }
      if (v === 1) {
        a = rnd(112, 489); while (a % 10 === 0 || a % 100 < 10) a = rnd(112, 489); b = rnd(3, 9); r = a * b; var H = a - a % 100, T = a % 100 - a % 10, E = a % 10;
        return { tekst: som(a, "×", b), antw: r, model: vtabel([["", String(H), String(T), String(E), "samen"], [b + " ×", String(b * H), String(b * T), String(b * E), "?"]]), uitleg: stappen([b + " × " + H + " = " + b * H, b + " × " + T + " = " + b * T, b + " × " + E + " = " + b * E, b * H + " + " + b * T + " + " + b * E + " = <b>" + r + "</b>"]), spreek: a + " keer " + b };
      }
      if (v === 2) {
        d = rnd(3, 9); q = rnd(112, 299); while (q % 10 === 0 || q % 100 < 10) q = rnd(112, 299); p = d * q; var qh = q - q % 100, qt = q % 100 - q % 10, qe = q % 10;
        return { tekst: som(p, ":", d), antw: q, uitleg: stappen(["Splits " + p + " in " + d * qh + " + " + d * qt + " + " + d * qe, d * qh + " : " + d + " = " + qh, d * qt + " : " + d + " = " + qt, d * qe + " : " + d + " = " + qe, qh + " + " + qt + " + " + qe + " = <b>" + q + "</b>"]), spreek: p + " gedeeld door " + d };
      }
      if (v === 3) { d = rnd(2, 5) * 10; q = rnd(11, 25); p = d * q; return { tekst: som(p, ":", d), antw: q, uitleg: "Haal bij allebei een 0 weg: " + p / 10 + " : " + d / 10 + " = <b>" + q + "</b>.", spreek: p + " gedeeld door " + d }; }
      var doos = kies([6, 10, 12]), eieren = doos * rnd(10, 40) + rnd(1, doos - 1), vol = Math.floor(eieren / doos), rest = eieren - vol * doos;
      if (Math.random() < 0.5) return { tekst: "Een boer heeft " + eieren + " eieren. Hij doet ze in doosjes van " + doos + ". Hoeveel doosjes kan hij helemaal vullen?", antw: vol, uitleg: stappen([eieren + " : " + doos + " = " + vol + " rest " + rest, "Dus <b>" + vol + "</b> volle doosjes"]) };
      return { tekst: "Een boer heeft " + eieren + " eieren. Hij doet ze in doosjes van " + doos + ". Hoeveel eieren blijven er over?", antw: rest, uitleg: stappen([vol + " × " + doos + " = " + vol * doos, eieren + " − " + vol * doos + " = <b>" + rest + "</b>"]) };
    },
    breuk7: function (n) {
      var v = n === 1 ? kies([0, 3]) : n === 2 ? kies([0, 1, 3, 4]) : kies([1, 2, 4, 5]), n0, t0, k;
      if (v === 0) {
        do { n0 = kies([2, 3, 4, 5, 6, 8, 10]); t0 = rnd(1, n0 - 1); } while (ggd(t0, n0) > 1);
        k = rnd(2, 4);
        return { tekst: "Schrijf zo eenvoudig mogelijk: " + br(t0 * k, n0 * k), spreek: "Schrijf " + breukWoord(t0 * k, n0 * k) + " zo eenvoudig mogelijk", keuzes: breukKeuzes(t0, n0, schud([[t0 + 1, n0], [t0, n0 + 1], [t0 * k, n0], [n0 - t0, n0], [t0, n0 * k]])), model: breukSVG(t0 * k, n0 * k, "strook"),
          uitleg: "Deel teller en noemer allebei door " + k + ": " + t0 * k + " : " + k + " = " + t0 + " en " + n0 * k + " : " + k + " = " + n0 + ". Dus " + br(t0, n0) + "." };
      }
      if (v === 1 || v === 2) {
        var n1 = kies([2, 3, 4, 5]), m = kies([2, 3]), n2 = n1 * m, p = rnd(1, n1 - 1), q;
        if (v === 1) { q = rnd(1, n2 - 1); return { tekst: br(p, n1) + " + " + br(q, n2) + " = " + br("?", n2), spreek: breukWoord(p, n1) + " plus " + breukWoord(q, n2), antw: p * m + q, uitleg: stappen(["Maak gelijknamig: " + br(p, n1) + " = " + br(p * m, n2), p * m + " + " + q + " = " + (p * m + q) + ", dus <b>" + br(p * m + q, n2) + "</b>"]) }; }
        q = rnd(1, p * m - 1); return { tekst: br(p, n1) + " − " + br(q, n2) + " = " + br("?", n2), spreek: breukWoord(p, n1) + " min " + breukWoord(q, n2), antw: p * m - q, uitleg: stappen(["Maak gelijknamig: " + br(p, n1) + " = " + br(p * m, n2), p * m + " − " + q + " = " + (p * m - q) + ", dus <b>" + br(p * m - q, n2) + "</b>"]) };
      }
      if (v === 3) {
        var bk = kies([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [1, 20], [3, 20], [1, 25], [1, 50]]), f = 100 / bk[1];
        return { tekst: br(bk[0], bk[1]) + " als kommagetal = ?", spreek: breukWoord(bk[0], bk[1]) + " als kommagetal", antw: bk[0] / bk[1], uitleg: bk[1] === 10 ? br(bk[0], 10) + " is " + bk[0] + " tienden: <b>" + g(bk[0] / 10) + "</b>." : "Maak de noemer 100: " + br(bk[0], bk[1]) + " = " + br(bk[0] * f, 100) + " = <b>" + g(bk[0] / bk[1]) + "</b>." };
      }
      if (v === 4) {
        n0 = kies([2, 3, 4, 5, 6, 8]); var heel = rnd(1, 3); t0 = rnd(1, n0 - 1); var tot = heel * n0 + t0;
        if (Math.random() < 0.5) return { tekst: br(tot, n0) + " = ? hele en " + br(t0, n0), spreek: breukWoord(tot, n0) + " is hoeveel hele en " + breukWoord(t0, n0) + "?", antw: heel, uitleg: "Een hele is " + br(n0, n0) + ". In " + tot + " passen " + heel + " keer " + n0 + " (" + heel * n0 + "), en er blijft " + t0 + " over. Dus <b>" + heel + "</b> hele en " + br(t0, n0) + "." };
        return { tekst: heel + " " + br(t0, n0) + " = " + br("?", n0), spreek: heel + " en " + breukWoord(t0, n0) + " is hoeveel " + (NOEMER[n0] || "") + "?", antw: tot, uitleg: stappen([heel + " hele = " + br(heel * n0, n0), heel * n0 + " + " + t0 + " = " + tot + ", dus <b>" + br(tot, n0) + "</b>"]) };
      }
      var L = [[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [5, 6], [3, 8], [5, 8], [1, 3], [1, 4]], x = kies(L), y = kies(L);
      while (x[0] * y[1] === y[0] * x[1]) y = kies(L);
      var M = kgv(x[1], y[1]), gx = x[0] / x[1] > y[0] / y[1] ? x : y, kx = gx === x ? y : x;
      return { tekst: "Welke breuk is groter?", keuzes: keuzes(br(gx[0], gx[1]), [br(kx[0], kx[1])]), uitleg: "Maak ze gelijknamig: " + br(x[0], x[1]) + " = " + br(x[0] * M / x[1], M) + " en " + br(y[0], y[1]) + " = " + br(y[0] * M / y[1], M) + ". Dus " + br(gx[0], gx[1]) + " is groter." };
    },
    procent7: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 2, 3, 4]);
      if (v === 0) { var p = n === 1 ? rnd(1, 9) * 10 : rnd(5, 95); return { tekst: "Hoeveel procent is gekleurd?", antw: p, eenheid: "%", model: honderdveld(p), toonModel: true, uitleg: "Er zijn 100 hokjes. " + p + " van de 100 is <b>" + p + "%</b>." }; }
      var STAP = { 1: 100, 5: 20, 10: 10, 20: 5, 25: 4, 50: 2, 75: 4 };
      if (v === 1) {
        var pc = kies(n === 1 ? [50, 10, 25] : [10, 20, 25, 50, 75, 5, 1]), st = STAP[pc], y = st * rnd(Math.ceil(40 / st), Math.floor(400 / st));
        return { tekst: "Hoeveel is " + pc + "% van " + y + "?", antw: y * pc / 100, uitleg: procentUitleg(pc, y) };
      }
      if (v === 2) {
        var kort = kies([10, 20, 25, 50]), prijs = STAP[kort] * rnd(Math.ceil(20 / STAP[kort]), Math.floor(150 / STAP[kort])), ding = kies(["jas", "fiets", "spelcomputer", "tent", "skateboard"]);
        return { tekst: "Een " + ding + " kost € " + prijs + ". Je krijgt " + kort + "% korting. Hoeveel betaal je?", antw: prijs - prijs * kort / 100, eenheid: "€", uitleg: stappen([kort + "% van " + prijs + " = " + prijs * kort / 100, prijs + " − " + prijs * kort / 100 + " = <b>€ " + (prijs - prijs * kort / 100) + "</b>"]) };
      }
      if (v === 3) { var bp = kies(BREUKPROCENT.slice(0, 12)); return { tekst: "Hoeveel procent is " + br(bp[0], bp[1]) + "?", spreek: "Hoeveel procent is " + breukWoord(bp[0], bp[1]) + "?", antw: bp[2], eenheid: "%", uitleg: "Maak de noemer 100: " + br(bp[0], bp[1]) + " = " + br(bp[2], 100) + " = <b>" + bp[2] + "%</b>." }; }
      var tot = kies([10, 20, 25, 50]), deel = rnd(1, tot - 1), pct = deel * 100 / tot;
      var ctx = kies(["Van de " + tot + " kinderen gaan er " + deel + " met de fiets naar school.", "In een zak zitten " + tot + " knikkers. Er zijn " + deel + " rood.", "Bij een toets zijn er " + tot + " vragen. Tim heeft er " + deel + " goed."]);
      return { tekst: ctx + " Hoeveel procent is dat?", antw: pct, eenheid: "%", uitleg: tot === 100 ? deel + " van de 100 = <b>" + pct + "%</b>." : "Maak er 100 van: × " + 100 / tot + ". " + deel + " van de " + tot + " = " + pct + " van de 100 = <b>" + pct + "%</b>." };
    },
    verh7: function (n) {
      var v = n === 1 ? kies([0, 3]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([0, 1, 2, 4]);
      if (v === 0) {
        var S = kies([[100000, "1 cm op de kaart is 1 km in het echt", 1, "km"], [50000, "1 cm op de kaart is 500 m in het echt", 500, "m"], [25000, "1 cm op de kaart is 250 m in het echt", 250, "m"], [10000, "1 cm op de kaart is 100 m in het echt", 100, "m"]]);
        var cm = n === 1 ? rnd(2, 9) : rnd(11, 95) / 10, r = Math.round(cm * S[2] * 10) / 10;
        return { tekst: "Een kaart heeft schaal 1 : " + g(S[0]) + ". " + S[1][0].toUpperCase() + S[1].slice(1) + ". Hoeveel " + (S[3] === "km" ? "km" : "meter") + " is " + g(cm) + " cm op de kaart?", antw: r, eenheid: S[3], model: vtabel([["kaart (cm)", "1", g(cm)], ["echt (" + S[3] + ")", String(S[2]), "?"]]), uitleg: g(cm) + " × " + S[2] + " = <b>" + g(r) + " " + S[3] + "</b>." };
      }
      if (v === 1) {
        var kg = kies([[1.5, "1,5 kilo"], [2, "2 kilo"], [0.5, "een halve kilo"], [2.5, "2,5 kilo"]]), per = rnd(2, 16), tot = kg[0] * per;
        return { tekst: kg[1] + " kaas kost " + euro(Math.round(tot * 100)) + ". Wat kost 1 kilo?", antw: per, eenheid: "€", model: vtabel([["kilo", g(kg[0]), "1"], ["prijs (€)", g(tot), "?"]]), uitleg: euro(Math.round(tot * 100)) + " : " + g(kg[0]) + " = <b>€ " + per + "</b>." + (kg[0] === 0.5 ? " (Een halve kilo kost de helft, dus 1 kilo is het dubbele.)" : "") };
      }
      if (v === 2) {
        var c1 = rnd(8, 19) * 5, c2 = c1 + kies([-15, -10, -5, 5, 10, 15]), a = kies([4, 6, 8]), b = kies([10, 12, 5]), ding = kies(["pakjes drinken", "repen", "potloden", "eieren"]);
        var t1 = euro(a * c1), t2 = euro(b * c2), beste = c1 < c2 ? a + " voor " + t1 : b + " voor " + t2;
        return { tekst: "Welke aanbieding is per stuk het voordeligst? " + ding[0].toUpperCase() + ding.slice(1) + ": " + a + " voor " + t1 + " of " + b + " voor " + t2 + "?", keuzes: keuzes(beste, [c1 < c2 ? b + " voor " + t2 : a + " voor " + t1]),
          uitleg: stappen([t1 + " : " + a + " = " + euro(c1) + " per stuk", t2 + " : " + b + " = " + euro(c2) + " per stuk", "Dus <b>" + beste + "</b> is voordeliger"]) };
      }
      if (v === 3) {
        var R = kies([[2, 3], [3, 4], [1, 2], [3, 5], [2, 5]]), k = rnd(2, n === 1 ? 4 : 8);
        return { tekst: "In een klas zijn er " + R[0] + " jongens op elke " + R[1] + " meisjes. Er zijn " + R[1] * k + " meisjes. Hoeveel jongens zijn er?", antw: R[0] * k, model: vtabel([["meisjes", String(R[1]), String(R[1] * k)], ["jongens", String(R[0]), "?"]]), uitleg: R[1] * k + " is " + k + " keer " + R[1] + ". Dus " + k + " × " + R[0] + " = <b>" + R[0] * k + "</b> jongens." };
      }
      var van = kies([[4, 6], [4, 10], [6, 9], [2, 5]]), basis = van[0] === 6 ? kies([300, 600]) : kies([200, 300, 400, 500, 600]), uit = basis * van[1] / van[0];
      return { tekst: "Voor " + van[0] + " personen heb je " + basis + " gram pasta nodig. Hoeveel gram heb je nodig voor " + van[1] + " personen?", antw: uit, eenheid: "g", model: vtabel([["personen", String(van[0]), "1", String(van[1])], ["gram", String(basis), "", "?"]]), uitleg: stappen(["1 persoon: " + basis + " : " + van[0] + " = " + g(basis / van[0]) + " gram", van[1] + " personen: " + van[1] + " × " + g(basis / van[0]) + " = <b>" + g(uit) + " gram</b>"]) };
    },
    inhoud7: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 3, 4]) : kies([1, 2, 3, 4]), l, b, h;
      if (v === 0) { l = rnd(2, 4); b = rnd(2, 3); h = rnd(1, 3); return { tekst: "Hoeveel blokjes zitten er in deze balk?", antw: l * b * h, model: balkSVG(l, b, h, { raster: true }), toonModel: true, uitleg: stappen(["Onderste laag: " + l + " × " + b + " = " + l * b + " blokjes", "Er zijn " + h + " lagen: " + l * b + " × " + h + " = <b>" + l * b * h + "</b>"]) }; }
      if (v === 1) { l = rnd(2, 10); b = rnd(2, 6); h = rnd(2, 8); var e = kies(["cm", "m"]); return { tekst: "Wat is de inhoud van deze balk?", antw: l * b * h, eenheid: e + "³", model: balkSVG(l, b, h, { maten: e }), toonModel: true, uitleg: "Inhoud = lengte × breedte × hoogte: " + l + " × " + b + " × " + h + " = <b>" + l * b * h + " " + e + "³</b>." }; }
      if (v === 2) { l = rnd(3, 8); b = rnd(2, 5); h = rnd(2, 5); return { tekst: "Een aquarium is " + l * 10 + " cm lang, " + b * 10 + " cm breed en " + h * 10 + " cm hoog. Hoeveel liter water past erin?", antw: l * b * h, eenheid: "l", model: balkSVG(l, b, h, { maten: "dm" }), uitleg: stappen(["Reken in dm: " + l + " dm × " + b + " dm × " + h + " dm = " + l * b * h + " dm³", "1 dm³ = 1 liter, dus <b>" + l * b * h + " liter</b>"]) }; }
      if (v === 3) {
        var C = kies([["m³", "liter", 1000], ["liter", "dl", 10], ["liter", "cl", 100], ["dm³", "liter", 1], ["liter", "ml", 1000]]), t = rnd(11, 49);
        if (C[2] === 1) t = rnd(2, 40) * 10;
        if (Math.random() < 0.5) return { tekst: g(t / 10) + " " + C[0] + " = ? " + C[1], antw: t * C[2] / 10, eenheid: C[1] === "liter" ? "l" : C[1], uitleg: "1 " + C[0] + " = " + C[2] + " " + C[1] + ". " + g(t / 10) + " × " + C[2] + " = <b>" + g(t * C[2] / 10) + " " + C[1] + "</b>." };
        return { tekst: g(t * C[2] / 10) + " " + C[1] + " = ? " + C[0], antw: t / 10, eenheid: C[0] === "liter" ? "l" : C[0], uitleg: "1 " + C[0] + " = " + C[2] + " " + C[1] + ". " + g(t * C[2] / 10) + " : " + C[2] + " = <b>" + g(t / 10) + " " + C[0] + "</b>." };
      }
      l = rnd(2, 6); b = rnd(2, 5);
      if (Math.random() < 0.5) return { tekst: "Een kamer is " + l + " m lang en " + b + " m breed. Hoeveel m² vloerbedekking heb je nodig?", antw: l * b, eenheid: "m²", model: rechthoek(l, b, { maten: "m" }), uitleg: l + " × " + b + " = <b>" + l * b + " m²</b>." };
      return { tekst: "Een terras is " + l + " m bij " + b + " m. Je legt tegels van 50 cm bij 50 cm. Hoeveel tegels heb je nodig?", antw: 4 * l * b, model: rechthoek(l * 2, b * 2, { raster: true }), uitleg: stappen(["In 1 meter passen 2 tegels van 50 cm", "In de lengte " + 2 * l + " tegels, in de breedte " + 2 * b, 2 * l + " × " + 2 * b + " = <b>" + 4 * l * b + "</b> tegels"]) };
    },
    tijd7: function (n) {
      var v = n === 1 ? kies([0, 1, 4]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([1, 2, 3, 4]);
      if (v === 0) { var t = rnd(2, 5), s = kies([60, 70, 80, 90, 100, 120]); return { tekst: "Een auto rijdt in " + t + " uur " + t * s + " km. Hoeveel km per uur is dat gemiddeld?", antw: s, eenheid: "km/u", model: vtabel([["uur", String(t), "1"], ["km", String(t * s), "?"]]), uitleg: t * s + " : " + t + " = <b>" + s + " km per uur</b>." }; }
      if (v === 1) { var sp = kies([12, 16, 20, 24, 60, 80]), deel = kies([["een half uur", 0.5, "de helft"], ["een kwartier", 0.25, "een kwart"], ["drie kwartier", 0.75, "drie kwart"]]); return { tekst: "Je fietst " + sp + " km per uur. Hoe ver kom je in " + deel[0] + "?", antw: sp * deel[1], eenheid: "km", uitleg: deel[0][0].toUpperCase() + deel[0].slice(1) + " is " + deel[2] + " van een uur. " + deel[2][0].toUpperCase() + deel[2].slice(1) + " van " + sp + " = <b>" + g(sp * deel[1]) + " km</b>." }; }
      if (v === 2) { var sn = kies([60, 80, 90, 120]), f = kies([0.5, 1.5, 2, 2.5, 0.25]), dist = sn * f; return { tekst: "Een trein rijdt " + sn + " km per uur. Hoeveel minuten doet hij over " + g(dist) + " km?", antw: f * 60, eenheid: "min", model: vtabel([["km", String(sn), g(dist)], ["minuten", "60", "?"]]), uitleg: g(dist) + " km is " + g(f) + " keer " + sn + " km. " + g(f) + " × 60 = <b>" + f * 60 + " minuten</b>." }; }
      if (v === 3) { var st = rnd(20, 23) * 60 + rnd(0, 11) * 5, du = rnd(10, 40) * 10, eind = st + du; return { tekst: "Een bus vertrekt om " + uu(st) + " en komt de volgende dag om " + uu(eind) + " aan. Hoeveel minuten duurt de reis?", antw: du, eenheid: "min", uitleg: stappen([uu(st) + " tot 24.00: " + (1440 - st) + " minuten", "00.00 tot " + uu(eind) + ": " + (eind - 1440) + " minuten", "Samen <b>" + du + " minuten</b>"]) }; }
      var d = kies([["1,5 uur", 90, "minuten", "min", 1.5, 60], ["2,5 uur", 150, "minuten", "min", 2.5, 60], ["0,25 uur", 15, "minuten", "min", 0.25, 60], ["0,75 uur", 45, "minuten", "min", 0.75, 60], ["1,25 uur", 75, "minuten", "min", 1.25, 60], ["1,2 uur", 72, "minuten", "min", 1.2, 60], ["2,5 minuut", 150, "seconden", "sec", 2.5, 60], ["0,5 minuut", 30, "seconden", "sec", 0.5, 60]]);
      return { tekst: "Hoeveel " + d[2] + " is " + d[0] + "?", antw: d[1], eenheid: d[3], uitleg: "1 " + (d[2] === "minuten" ? "uur" : "minuut") + " = 60 " + d[2] + ". " + g(d[4]) + " × 60 = <b>" + d[1] + " " + d[2] + "</b>." };
    },
    data7: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2]) : kies([0, 1, 2, 3]);
      if (v === 0) return gemiddeldeVraag(n, false);
      if (v === 1) {
        var namen = schud(["fiets", "lopend", "auto", "bus"]), parts = [[namen[0], 0.5], [namen[1], 0.25], [namen[2], 0.125], [namen[3], 0.125]], tot = kies([40, 80, 120, 160, 200]), i = rnd(0, 2), woord = ["de helft", "een kwart", "een achtste"][i];
        return { tekst: "Er zijn " + tot + " kinderen. Hoeveel kinderen komen " + (namen[i] === "lopend" ? "lopend" : "met de " + namen[i]) + " naar school?", antw: tot * parts[i][1], model: cirkelDiagram(parts, "Hoe kom je naar school?"), toonModel: true, uitleg: (namen[i][0].toUpperCase() + namen[i].slice(1)) + " is " + woord + " van de cirkel. " + woord[0].toUpperCase() + woord.slice(1) + " van " + tot + " = <b>" + tot * parts[i][1] + "</b>." };
      }
      if (v === 2) return dienstVraag();
      var k = 3, gem = rnd(10, 20), a = gem + rnd(-4, 4), b = gem + rnd(-4, 4), c = gem * k - a - b;
      return { tekst: "Het gemiddelde van drie getallen is " + gem + ". Twee getallen zijn " + a + " en " + b + ". Wat is het derde getal?", antw: c, uitleg: stappen(["Samen moeten ze 3 × " + gem + " = " + gem * 3 + " zijn", a + " + " + b + " = " + (a + b), gem * 3 + " − " + (a + b) + " = <b>" + c + "</b>"]) };
    },
    meetkunde7: function (n) {
      var v = n === 1 ? kies([0, 4]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 2, 3, 5]);
      if (v === 0) { var d = kies([30, 45, 60, 75, 90, 90, 110, 130, 150]), soort = d < 90 ? "een scherpe hoek" : d === 90 ? "een rechte hoek" : "een stompe hoek"; return { tekst: "Wat voor hoek is dit?", keuzes: keuzes(soort, ["een scherpe hoek", "een rechte hoek", "een stompe hoek"].filter(function (x) { return x !== soort; })), model: hoekSVG(d), toonModel: true, uitleg: "Een rechte hoek is 90° (zoals de hoek van een blad papier). Kleiner is scherp, groter is stomp. Dit is <b>" + soort + "</b>." }; }
      if (v === 1) { var goed = kies(["A", "H", "M", "T", "U", "V", "W"]); return { tekst: "Welke letter heeft een spiegelas?", keuzes: keuzes(goed, schud(["F", "G", "J", "L", "N", "P", "R", "S", "Z"]).slice(0, 3)), uitleg: "Als je <b>" + goed + "</b> in het midden dubbelvouwt, vallen de twee helften precies op elkaar." }; }
      if (v === 2) { var V = kies([["driehoek", 3], ["vierkant", 4], ["vijfhoek", 5], ["zeshoek", 6]]), z = rnd(3, 12); return { tekst: "Een regelmatige " + V[0] + " heeft zijden van " + z + " cm. Wat is de omtrek?", antw: V[1] * z, eenheid: "cm", model: vormSVG(V[0], GROEN), toonModel: true, uitleg: "Alle " + V[1] + " zijden zijn even lang: " + V[1] + " × " + z + " = <b>" + V[1] * z + " cm</b>." }; }
      if (v === 3) { var F = kies([["Hoeveel vlakken heeft een kubus?", 6], ["Hoeveel ribben heeft een kubus?", 12], ["Hoeveel hoekpunten heeft een kubus?", 8], ["Hoeveel vlakken heeft een piramide met een vierkante bodem?", 5], ["Hoeveel hoekpunten heeft een piramide met een vierkante bodem?", 5], ["Hoeveel ribben heeft een piramide met een vierkante bodem?", 8]]); return { tekst: F[0], antw: F[1], uitleg: "Het antwoord is <b>" + F[1] + "</b>. Stel je een dobbelsteen of een piramide voor en tel rustig." }; }
      if (v === 4) { var G = kies([["Hoeveel graden is een rechte hoek?", 90], ["Hoeveel graden is een halve draai?", 180], ["Hoeveel graden is een hele draai?", 360], ["Hoeveel graden is een kwartslag?", 90]]); return { tekst: G[0], antw: G[1], eenheid: "°", uitleg: "Een hele draai is 360°, een halve 180°, een kwartslag (rechte hoek) 90°. Dus <b>" + G[1] + "°</b>." }; }
      var h1 = rnd(3, 8) * 10, h2 = rnd(3, 8) * 10; if (h1 + h2 >= 170) h2 = 40;
      return { tekst: "In een driehoek zijn twee hoeken " + h1 + "° en " + h2 + "°. Hoe groot is de derde hoek?", antw: 180 - h1 - h2, eenheid: "°", uitleg: "De drie hoeken van een driehoek zijn samen 180°. 180 − " + h1 + " − " + h2 + " = <b>" + (180 - h1 - h2) + "°</b>." };
    },
    geld7: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([0, 2, 3, 4]);
      if (v === 0) { var bet = kies([2000, 5000, 10000]), prijs = rnd(Math.floor(bet / 300), bet / 100 - 2) * 100 + rnd(1, 19) * 5, rond = Math.ceil(prijs / 100) * 100;
        return { tekst: "Je koopt iets van " + euro(prijs) + " en betaalt met " + euro(bet) + ". Hoeveel krijg je terug?", antw: (bet - prijs) / 100, eenheid: "€", uitleg: stappen(["Tel op van " + euro(prijs) + " naar " + euro(rond) + ": " + euro(rond - prijs), "Van " + euro(rond) + " naar " + euro(bet) + ": " + euro(bet - rond), "Samen <b>" + euro(bet - prijs) + "</b>"]) }; }
      if (v === 1) { var p = rnd(21, 99) * 5, k = rnd(2, 6), ding = kies(["kilo appels", "zak chips", "kaartje", "pak melk"]); return { tekst: "Eén " + ding + " kost " + euro(p) + ". Hoeveel kosten er " + k + "?", antw: k * p / 100, eenheid: "€", uitleg: stappen([k + " × " + Math.floor(p / 100) + " euro = " + k * Math.floor(p / 100) + " euro", k + " × " + p % 100 + " cent = " + k * (p % 100) + " cent", "Samen <b>" + euro(k * p) + "</b>"]) }; }
      if (v === 2) { var c = rnd(100, 2000); while (c % 5 === 0) c = rnd(100, 2000); var r = Math.round(c / 5) * 5; return { tekst: "Je moet " + euro(c) + " betalen. Contant rond je af op 5 cent. Hoeveel betaal je?", antw: r / 100, eenheid: "€", uitleg: "Eindigt het op 1 of 2: omlaag naar 0. Op 3 of 4: omhoog naar 5. Op 6 of 7: omlaag naar 5. Op 8 of 9: omhoog naar 10. Dus <b>" + euro(r) + "</b>." }; }
      if (v === 3) { var w = kies([150, 250, 350, 400, 500]), wk = rnd(6, 20); return { tekst: "Je spaart elke week " + euro(w) + ". Hoeveel weken duurt het tot je " + euro(w * wk) + " hebt?", antw: wk, uitleg: euro(w * wk) + " : " + euro(w) + " = <b>" + wk + " weken</b>." }; }
      var pp = rnd(11, 49) * 10, aant = kies([4, 6, 8]);
      return { tekst: "Actie: twee halen, één betalen. Eén pot pindakaas kost " + euro(pp) + ". Wat betaal je voor " + aant + " potten?", antw: aant / 2 * pp / 100, eenheid: "€", uitleg: stappen(["Je betaalt maar voor de helft: " + aant / 2 + " potten", aant / 2 + " × " + euro(pp) + " = <b>" + euro(aant / 2 * pp) + "</b>"]) };
    },

    // ---------------------------------------------------------- groep 8
    getallen8: function (n) {
      var v = n === 1 ? kies([0, 1, 2]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([1, 3, 4, 5]);
      if (v === 0) {
        var m = rnd(11, 99) / 10, eenh = kies(["miljoen", "miljoen", "miljard"]), f = eenh === "miljoen" ? 1e6 : 1e9, w = Math.round(m * 10) * f / 10;
        return { tekst: "Hoe schrijf je " + g(m) + " " + eenh + " in cijfers?", keuzes: keuzes(g(w), uniek([g(w)], 4, function () { return g(kies([w / 10, w * 10, Math.floor(m) * f + (Math.round(m * 10) % 10) * f / 1000, Math.floor(m) * f + (Math.round(m * 10) % 10) * 1000])); }).slice(1)),
          uitleg: "1 " + eenh + " = " + g(f) + ". " + g(m) + " " + eenh + " = <b>" + g(w) + "</b>." };
      }
      if (v === 1) { var a = -rnd(2, 12), b = rnd(1, 15); return { tekst: "'s Nachts was het " + g(a) + " °C. 's Middags was het " + b + " °C. Hoeveel graden is het warmer geworden?", antw: b - a, eenheid: "°", model: lijnSVG(-15, 15, { labels: [-15, -10, -5, 0, 5, 10, 15], streep: 1, groot: 5, sprongen: [[a, 0], [0, b]] }), uitleg: "Van " + g(a) + " naar 0 is " + -a + " graden, van 0 naar " + b + " is " + b + ". Samen <b>" + (b - a) + " graden</b>." }; }
      if (v === 2) { var r = uniek([], 4, function () { return rnd(-15, 10); }), kl = Math.min.apply(null, r); return { tekst: "Welk getal is het kleinst?", keuzes: keuzes(g(kl), r.filter(function (x) { return x !== kl; }).map(g)), uitleg: "Onder nul: hoe verder van 0, hoe kleiner. <b>" + g(kl) + "</b> staat het meest links op de getallenlijn." }; }
      if (v === 3) { var x = rnd(-9, -1); return { tekst: "Welk getal hoort bij de pijl?", keuzes: keuzes(g(x), uniek([g(x)], 4, function () { return g(kies([-x, x + 1, x - 1, x + 2])); }).slice(1)), model: lijnSVG(-10, 10, { labels: [-10, -5, 0, 5, 10], streep: 1, groot: 5, pijl: x }), toonModel: true, uitleg: "Links van 0 staan de negatieve getallen. De pijl staat " + -x + " stapjes links van 0: <b>" + g(x) + "</b>." }; }
      if (v === 4) {
        var y = rnd(1200000, 39800000); while (y % 1e6 >= 450000 && y % 1e6 <= 550000) y = rnd(1200000, 39800000);
        var mm = Math.round(y / 1e6), ander = Math.floor(y / 1e6) === mm ? mm + 1 : mm - 1, tiende = Math.round(y / 1e5) / 10;
        var opt = [mm + " miljoen", ander + " miljoen"]; if (tiende !== mm) opt.push(g(tiende) + " miljoen"); if (Math.round(y / 1e7) * 10 !== mm) opt.push(Math.round(y / 1e7) * 10 + " miljoen");
        opt = opt.filter(function (o, i) { return opt.indexOf(o) === i; }); return { tekst: "Rond " + g(y) + " af op miljoenen.", keuzes: keuzes(opt[0], opt.slice(1)), uitleg: "Kijk naar het cijfer na de miljoenen: " + String(y)[String(y).length - 6] + ". " + (y % 1e6 < 5e5 ? "Minder dan 5, dus naar beneden" : "5 of meer, dus naar boven") + ": <b>" + mm + " miljoen</b>." };
      }
      var t = rnd(2, 8), dl = rnd(t + 2, t + 12), res = t - dl;
      return { tekst: "Het is " + t + " °C. De temperatuur daalt " + dl + " graden. Hoeveel graden is het dan?", keuzes: keuzes(g(res) + " °C", uniek([g(res) + " °C"], 4, function () { return g(kies([-res, res + 2, res - 2, dl])) + " °C"; }).slice(1)), model: lijnSVG(-15, 15, { labels: [-15, -10, -5, 0, 5, 10, 15], streep: 1, groot: 5, sprongen: [[t, res]] }), uitleg: "Eerst " + t + " omlaag naar 0, dan nog " + (dl - t) + " onder nul: <b>" + g(res) + " °C</b>." };
    },
    komma8: function (n) {
      var v = n === 1 ? kies([0, 1, 5]) : n === 2 ? kies([0, 1, 2, 3, 5]) : kies([1, 2, 3, 4]), t, k;
      if (v === 0) {
        var A = rnd(11, 99), B = A * 10 + kies([-15, -6, 4, 9, -2, 12, 23, -27]); while (B % 10 === 0 || B < 101 || B > 999) B = A * 10 + kies([-15, -6, 4, 9, -2, 12]);
        var a = A / 100, b = B / 1000, hoog = a > b ? a : b;
        return { tekst: "Welk getal is groter?", keuzes: keuzes(g(hoog), [g(hoog === a ? b : a)]), uitleg: "Maak ze even lang: " + (A * 10 / 1000).toFixed(3).replace(".", ",") + " en " + b.toFixed(3).replace(".", ",") + ". Dus <b>" + g(hoog) + "</b> is groter." };
      }
      if (v === 1) {
        if (n === 3 && Math.random() < 0.5) { var h = kies([25, 75, 125, 15, 35, 45]); k = rnd(2, 8); return { tekst: som(h / 100, "×", k), antw: h * k / 100, uitleg: stappen([h + " × " + k + " = " + h * k + " honderdsten", "Dus <b>" + g(h * k / 100) + "</b>"]), spreek: g(h / 100) + " keer " + k }; }
        t = rnd(2, 19); while (t % 10 === 0) t = rnd(2, 19); k = rnd(2, 9); return { tekst: som(t / 10, "×", k), antw: t * k / 10, uitleg: stappen([t + " × " + k + " = " + t * k + " tienden", "Dus <b>" + g(t * k / 10) + "</b>"]), spreek: g(t / 10) + " keer " + k };
      }
      if (v === 2) { k = rnd(2, 9); var q = rnd(2, 19); while (q % 10 === 0) q = rnd(2, 19); var p = q * k; return { tekst: som(p / 10, ":", k), antw: q / 10, uitleg: stappen([g(p / 10) + " is " + p + " tienden", p + " tienden : " + k + " = " + q + " tienden = <b>" + g(q / 10) + "</b>"]), spreek: g(p / 10) + " gedeeld door " + k }; }
      if (v === 3) {
        var x = rnd(1001, 9999); while (x % 10 === 5 || x % 10 === 0 || x % 100 === 50) x = rnd(1001, 9999);
        if (Math.random() < 0.5) return { tekst: "Rond " + g(x / 1000) + " af op twee cijfers achter de komma.", antw: Math.round(x / 10) / 100, uitleg: "Kijk naar het derde cijfer achter de komma: " + x % 10 + (x % 10 < 5 ? " is minder dan 5, dus naar beneden" : " is 5 of meer, dus naar boven") + ": <b>" + g(Math.round(x / 10) / 100) + "</b>." };
        var c = Math.round(x / 10); return { tekst: "Rond " + euro(c) + " af op hele euro's.", antw: Math.round(c / 100), eenheid: "€", uitleg: euro(c) + " ligt tussen € " + Math.floor(c / 100) + " en € " + (Math.floor(c / 100) + 1) + ", en dichter bij <b>€ " + Math.round(c / 100) + "</b>." };
      }
      if (v === 4) {
        var w = kies([0, 1, 2]), y = rnd(11, 99); while (y % 10 === 0) y = rnd(11, 99);
        if (w === 0) return { tekst: g(y / 100) + " × 1000 = ?", antw: y * 10, uitleg: "× 1000: elk cijfer schuift drie plekken naar links. <b>" + y * 10 + "</b>.", spreek: g(y / 100) + " keer 1000" };
        if (w === 1) return { tekst: y + " : 1000 = ?", antw: y / 1000, uitleg: ": 1000: elk cijfer schuift drie plekken naar rechts. <b>" + g(y / 1000) + "</b>.", spreek: y + " gedeeld door 1000" };
        return { tekst: g(y / 10) + " : 100 = ?", antw: y / 1000, uitleg: ": 100: elk cijfer schuift twee plekken naar rechts. <b>" + g(y / 1000) + "</b>.", spreek: g(y / 10) + " gedeeld door 100" };
      }
      var F = kies([[0.5, 2, "0,5 × is de helft"], [0.25, 4, "0,25 × is een kwart"], [0.1, 10, "0,1 × is een tiende"]]), z = F[1] * rnd(6, 40);
      return { tekst: som(F[0], "×", z), antw: z / F[1], uitleg: F[2] + ": " + z + " : " + F[1] + " = <b>" + z / F[1] + "</b>.", spreek: g(F[0]) + " keer " + z };
    },
    breuk8: function (n) {
      var v = n === 1 ? kies([0, 4]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([1, 2, 3, 5]), n0, t;
      if (v === 0) { n0 = kies([3, 4, 5, 6, 8]); t = rnd(1, n0 - 1); var y = n0 * rnd(2, 12); return { tekst: br(t, n0) + " × " + y + " = ?", spreek: breukWoord(t, n0) + " keer " + y, antw: t * y / n0, uitleg: stappen([br(1, n0) + " van " + y + " = " + y + " : " + n0 + " = " + y / n0, br(t, n0) + " = " + t + " × " + y / n0 + " = <b>" + t * y / n0 + "</b>"]) }; }
      if (v === 1) {
        var P = kies([[2, 3], [3, 4], [2, 5], [3, 5], [4, 5], [4, 6], [2, 7]]), b = P[0], d = P[1], L = kgv(b, d), a = rnd(1, b - 1), c = rnd(1, d - 1), plus = Math.random() < 0.5 || a / b === c / d;
        if (!plus && a / b < c / d) { var tb = a, tbb = b; a = c; b = d; c = tb; d = tbb; }
        var A = a * L / b, C = c * L / d, r = plus ? A + C : A - C;
        return { tekst: br(a, b) + (plus ? " + " : " − ") + br(c, d) + " = " + br("?", L), spreek: breukWoord(a, b) + (plus ? " plus " : " min ") + breukWoord(c, d), antw: r, uitleg: stappen(["Maak gelijknamig (noemer " + L + "): " + br(a, b) + " = " + br(A, L) + " en " + br(c, d) + " = " + br(C, L), A + (plus ? " + " : " − ") + C + " = " + r + ", dus <b>" + br(r, L) + "</b>"]) };
      }
      if (v === 2) {
        var Lb = [[2, 3], [3, 4], [3, 5], [2, 5], [4, 5], [5, 6], [3, 8], [5, 8], [7, 10], [5, 12], [7, 12]], x = kies(Lb), z = kies(Lb);
        while (x[0] * z[1] === z[0] * x[1]) z = kies(Lb);
        var M = kgv(x[1], z[1]), gx = x[0] / x[1] > z[0] / z[1] ? x : z, kx = gx === x ? z : x;
        return { tekst: "Welke breuk is groter?", keuzes: keuzes(br(gx[0], gx[1]), [br(kx[0], kx[1])]), uitleg: "Maak ze gelijknamig: " + br(x[0], x[1]) + " = " + br(x[0] * M / x[1], M) + " en " + br(z[0], z[1]) + " = " + br(z[0] * M / z[1], M) + ". Dus " + br(gx[0], gx[1]) + " is groter." };
      }
      if (v === 3) {
        var bp = kies(BREUKPROCENT.slice(0, 12)), proc = Math.random() < 0.5, goed = proc ? bp[2] + "%" : g(bp[0] / bp[1]);
        var fout = uniek([goed], 4, function () { var o = kies(BREUKPROCENT.slice(0, 12)); return proc ? kies([o[2] + "%", bp[0] + bp[1] + "%", bp[0] * 10 + "%"]) : kies([g(o[0] / o[1]), g(bp[0] / 10 + bp[1] / 100), g(bp[1] / 100 + bp[0] / 1000)]); }).slice(1);
        return { tekst: "Wat is evenveel als " + br(bp[0], bp[1]) + "?", spreek: "Wat is evenveel als " + breukWoord(bp[0], bp[1]) + "?", keuzes: keuzes(goed, fout), uitleg: br(bp[0], bp[1]) + " = " + br(bp[2], 100) + " = " + g(bp[2] / 100) + " = " + bp[2] + "%. Dus <b>" + goed + "</b>." };
      }
      if (v === 4) { n0 = kies([3, 4, 5, 6, 8]); t = rnd(1, n0 - 1); var tot = n0 * rnd(3, 10); return { tekst: "Van de " + tot + " leerlingen heeft " + br(t, n0) + " een huisdier. Hoeveel leerlingen zijn dat?", spreek: "Van de " + tot + " leerlingen heeft " + breukWoord(t, n0) + " een huisdier. Hoeveel leerlingen zijn dat?", antw: t * tot / n0, uitleg: stappen([br(1, n0) + " van " + tot + " = " + tot / n0, br(t, n0) + " = " + t + " × " + tot / n0 + " = <b>" + t * tot / n0 + "</b>"]) }; }
      var hh = rnd(1, 3), k = 2 * rnd(2, 6);
      return { tekst: hh + " " + br(1, 2) + " × " + k + " = ?", spreek: hh + " en een half keer " + k, antw: (hh + 0.5) * k, uitleg: stappen([hh + " × " + k + " = " + hh * k, br(1, 2) + " × " + k + " = " + k / 2, hh * k + " + " + k / 2 + " = <b>" + (hh + 0.5) * k + "</b>"]) };
    },
    procent8: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([1, 2, 3, 4]);
      if (v === 0) { var pc = kies([15, 35, 12, 30, 40, 60, 5, 2, 45]), st = 100 / ggd(pc, 100), y = st * rnd(Math.ceil(40 / st), Math.floor(600 / st)); return { tekst: "Hoeveel is " + pc + "% van " + g(y) + "?", antw: y * pc / 100, uitleg: procentUitleg(pc, y) }; }
      if (v === 1) {
        var kort = kies([10, 20, 30, 25]), prijs = kort === 25 ? 4 * rnd(5, 40) * 100 : rnd(15, 99) * 100 + kies([0, 50]), korting = prijs * kort / 100, ding = kies(["schoenen", "een koptelefoon", "een fiets", "een jas"]);
        return { tekst: "Je koopt " + ding + " van " + euro(prijs) + " met " + kort + "% korting. Hoeveel betaal je?", antw: (prijs - korting) / 100, eenheid: "€", uitleg: stappen([kort + "% van " + euro(prijs) + " = " + euro(korting), euro(prijs) + " − " + euro(korting) + " = <b>" + euro(prijs - korting) + "</b>"]) };
      }
      if (v === 2) {
        var tot = kies([24, 40, 80, 120, 200, 60, 30]), stap = tot / ggd(tot, 100), deel = stap * rnd(1, Math.floor((tot - 1) / stap)), pct = deel * 100 / tot;
        return { tekst: "Van de " + tot + " leerlingen hebben er " + deel + " een broer of zus. Hoeveel procent is dat?", antw: pct, eenheid: "%", uitleg: stappen([deel + " van de " + tot + " = " + br(deel, tot), "Dat is " + g(deel / tot) + " = <b>" + g(pct) + "%</b>"]) };
      }
      if (v === 3) {
        if (Math.random() < 0.5) { var p2 = kies([10, 15, 20, 50]), y2 = 20 * rnd(2, 15); return { tekst: "Een kaartje kost € " + y2 + ". De prijs gaat " + p2 + "% omhoog. Wat kost het kaartje nu?", antw: y2 * (100 + p2) / 100, eenheid: "€", uitleg: stappen([p2 + "% van " + y2 + " = " + y2 * p2 / 100, y2 + " + " + y2 * p2 / 100 + " = <b>€ " + y2 * (100 + p2) / 100 + "</b>"]) }; }
        var oud = kies([20, 25, 40, 50, 80, 200]), pp = kies([10, 20, 25, 50]), nieuw = oud * (100 + pp) / 100; if (nieuw % 1) { oud = 40; pp = 25; nieuw = 50; }
        return { tekst: "Een klas had " + oud + " boeken. Nu zijn het er " + nieuw + ". Met hoeveel procent is het aantal gegroeid?", antw: pp, eenheid: "%", uitleg: stappen(["Erbij: " + nieuw + " − " + oud + " = " + (nieuw - oud), (nieuw - oud) + " van de " + oud + " = " + br(nieuw - oud, oud) + " = <b>" + pp + "%</b>"]) };
      }
      var o = 4 * rnd(5, 30), nw = o * 3 / 4;
      if (Math.random() < 0.5) return { tekst: "Na 25% korting betaal je € " + nw + ". Wat was de oude prijs?", antw: o, eenheid: "€", uitleg: stappen(["Je betaalt 75%: dat is drie kwart", "Eén kwart = " + nw + " : 3 = " + nw / 3, "Vier kwart = 4 × " + nw / 3 + " = <b>€ " + o + "</b>"]) };
      var o2 = 10 * rnd(3, 30), n2 = o2 * 0.8;
      return { tekst: "Na 20% korting betaal je € " + n2 + ". Wat was de oude prijs?", antw: o2, eenheid: "€", uitleg: stappen(["Je betaalt 80%", "10% = " + n2 + " : 8 = " + n2 / 8, "100% = 10 × " + n2 / 8 + " = <b>€ " + o2 + "</b>"]) };
    },
    verh8: function (n) {
      var v = n === 1 ? kies([0, 4]) : n === 2 ? kies([0, 1, 2, 4]) : kies([1, 2, 3, 4]);
      var S = kies([[25000, 0.25, "250 m"], [50000, 0.5, "500 m"], [100000, 1, "1 km"], [200000, 2, "2 km"]]);
      if (v === 0) { var cm = rnd(2, 12); return { tekst: "Een kaart heeft schaal 1 : " + g(S[0]) + ". Hoeveel km is " + cm + " cm op de kaart?", antw: cm * S[1], eenheid: "km", model: vtabel([["kaart (cm)", "1", String(cm)], ["echt (km)", g(S[1]), "?"]]), uitleg: stappen(["1 : " + g(S[0]) + " betekent: 1 cm is " + g(S[0]) + " cm in het echt = " + S[2], cm + " × " + g(S[1]) + " = <b>" + g(cm * S[1]) + " km</b>"]) }; }
      if (v === 1) { var km = S[1] * rnd(2, 12); return { tekst: "Op een kaart met schaal 1 : " + g(S[0]) + " meet je een afstand die in het echt " + g(km) + " km is. Hoeveel cm is dat op de kaart?", antw: km / S[1], eenheid: "cm", model: vtabel([["kaart (cm)", "1", "?"], ["echt (km)", g(S[1]), g(km)]]), uitleg: stappen(["1 cm op de kaart = " + S[2], g(km) + " : " + g(S[1]) + " = <b>" + km / S[1] + " cm</b>"]) }; }
      if (v === 2) { var k = kies([4, 5, 7, 9]), L = (k + 1) * rnd(1, 4) * 100; return { tekst: "Limonade maak je met 1 deel siroop op " + k + " delen water. Hoeveel ml siroop heb je nodig voor " + g(L) + " ml limonade?", antw: L / (k + 1), eenheid: "ml", uitleg: stappen(["1 + " + k + " = " + (k + 1) + " delen", g(L) + " : " + (k + 1) + " = <b>" + L / (k + 1) + " ml</b> siroop"]) }; }
      if (v === 3) { var koers = kies([1.1, 1.2, 1.25, 1.5]), eu = rnd(2, 20) * 10, dol = Math.round(eu * koers * 100) / 100; return { tekst: "1 euro is " + g(koers) + " dollar. Hoeveel dollar krijg je voor € " + eu + "?", antw: dol, eenheid: "dollar", model: vtabel([["euro", "1", String(eu)], ["dollar", g(koers), "?"]]), uitleg: eu + " × " + g(koers) + " = <b>" + g(dol) + " dollar</b>." }; }
      var R = kies([[1, 2], [2, 3], [1, 3], [3, 5], [1, 4]]), tot = (R[0] + R[1]) * rnd(5, 30);
      return { tekst: "Anna en Bram verdelen € " + tot + " in de verhouding " + R[0] + " : " + R[1] + ". Hoeveel krijgt Bram?", antw: R[1] * tot / (R[0] + R[1]), eenheid: "€", uitleg: stappen([R[0] + " + " + R[1] + " = " + (R[0] + R[1]) + " delen", "1 deel = " + tot + " : " + (R[0] + R[1]) + " = " + tot / (R[0] + R[1]), "Bram krijgt " + R[1] + " delen: <b>€ " + R[1] * tot / (R[0] + R[1]) + "</b>"]) };
    },
    meten8: function (n) {
      var v = n === 1 ? kies([0, 1, 3]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([1, 2, 3, 4]), t;
      if (v === 0 || v === 1) {
        var C = v === 0 ? kies([["m²", "dm²", 100], ["m²", "cm²", 10000], ["ha", "m²", 10000], ["are", "m²", 100], ["km²", "ha", 100]]) : kies([["m³", "liter", 1000], ["dm³", "liter", 1], ["liter", "cm³", 1000], ["m³", "dm³", 1000], ["dl", "ml", 100]]);
        t = rnd(11, 49); while (t % 10 === 0) t = rnd(11, 49); if (C[2] === 1) t = rnd(2, 40) * 10;
        var e1 = C[0] === "liter" ? "l" : C[0], e2 = C[1] === "liter" ? "l" : C[1];
        if (Math.random() < 0.5) return { tekst: g(t / 10) + " " + C[0] + " = ? " + C[1], antw: t * C[2] / 10, eenheid: e2, uitleg: "1 " + C[0] + " = " + g(C[2]) + " " + C[1] + ". " + g(t / 10) + " × " + g(C[2]) + " = <b>" + g(t * C[2] / 10) + " " + C[1] + "</b>." };
        return { tekst: g(t * C[2] / 10) + " " + C[1] + " = ? " + C[0], antw: t / 10, eenheid: e1, uitleg: "1 " + C[0] + " = " + g(C[2]) + " " + C[1] + ". " + g(t * C[2] / 10) + " : " + g(C[2]) + " = <b>" + g(t / 10) + " " + C[0] + "</b>." };
      }
      if (v === 2) { var l = rnd(4, 9), b = rnd(3, 6), h = rnd(4, 9) / 2, lit = l * b * h; return { tekst: "Een bak is " + l * 10 + " cm lang, " + b * 10 + " cm breed en " + h * 10 + " cm hoog. Hoeveel liter past erin?", antw: lit, eenheid: "l", uitleg: stappen(["In dm: " + l + " × " + b + " × " + g(h) + " = " + g(lit) + " dm³", "1 dm³ = 1 liter: <b>" + g(lit) + " liter</b>"]) }; }
      if (v === 3) { var bs = rnd(3, 12), hg = rnd(2, 9); if (bs * hg % 2) bs++; return { tekst: "Wat is de oppervlakte van deze driehoek?", antw: bs * hg / 2, eenheid: "cm²", model: driehoekSVG(bs, hg), toonModel: true, uitleg: "Oppervlakte driehoek = basis × hoogte : 2. " + bs + " × " + hg + " : 2 = <b>" + bs * hg / 2 + " cm²</b>." }; }
      var d = rnd(2, 20), om = Math.round(314 * d) / 100;
      return { tekst: "De omtrek van een cirkel is ongeveer 3,14 × de middellijn. De middellijn is " + d + " cm. Wat is de omtrek?", antw: om, eenheid: "cm", uitleg: "3,14 × " + d + " = <b>" + g(om) + " cm</b>." };
    },
    snelheid8: function (n) {
      var v = n === 1 ? kies([0, 4]) : n === 2 ? kies([0, 1, 2, 3, 4]) : kies([0, 1, 2, 3]);
      if (v === 0) { var s = kies([60, 90, 120, 30]), m = kies([10, 20, 30, 40]), d = s * m / 60; return { tekst: "Een auto rijdt " + s + " km per uur. Hoeveel km rijdt hij in " + m + " minuten?", antw: d, eenheid: "km", model: vtabel([["minuten", "60", String(m)], ["km", String(s), "?"]]), uitleg: stappen([s + " km per 60 minuten = " + g(s / 60) + " km per minuut", m + " × " + g(s / 60) + " = <b>" + g(d) + " km</b>"]) }; }
      if (v === 1) { var w = kies([4, 5, 6]), af = w * kies([0.5, 1.5, 0.25, 2]); return { tekst: "Je wandelt " + w + " km per uur. Hoeveel minuten doe je over " + g(af) + " km?", antw: af / w * 60, eenheid: "min", uitleg: stappen([g(af) + " : " + w + " = " + g(af / w) + " uur", g(af / w) + " × 60 = <b>" + af / w * 60 + " minuten</b>"]) }; }
      if (v === 2) { if (Math.random() < 0.5) { var vl = 800, uur = rnd(2, 6); return { tekst: "Een vliegtuig vliegt " + vl + " km per uur. Hoeveel uur duurt een vlucht van " + g(vl * uur) + " km?", antw: uur, eenheid: "uur", uitleg: g(vl * uur) + " : " + vl + " = <b>" + uur + " uur</b>." }; } var u2 = kies([1.5, 2.5, 3.5, 4.5]), sn = kies([80, 60, 100]); return { tekst: "Je rijdt " + g(u2) + " uur met " + sn + " km per uur. Hoeveel km is dat?", antw: u2 * sn, eenheid: "km", uitleg: g(u2) + " × " + sn + " = <b>" + g(u2 * sn) + " km</b>." }; }
      if (v === 3) { var Z = kies([["New York", -6], ["Londen", -1], ["Tokio", 8], ["Dubai", 3]]), nu = rnd(8, 15), daar = nu + Z[1]; return { tekst: "In " + Z[0] + " is het " + Math.abs(Z[1]) + " uur " + (Z[1] < 0 ? "vroeger" : "later") + " dan hier. Hier is het " + nu + ".00 uur. Hoe laat is het in " + Z[0] + "?", keuzes: keuzes(uu(daar * 60), uniek([uu(daar * 60)], 4, function () { return uu((nu - Z[1] + kies([0, 1, -1])) * 60); }).slice(1)), uitleg: nu + (Z[1] < 0 ? " − " : " + ") + Math.abs(Z[1]) + " = <b>" + uu(daar * 60) + "</b>." }; }
      var mm = kies([75, 90, 105, 135, 150, 45]); return { tekst: mm + " minuten = ? uur", antw: mm / 60, eenheid: "uur", uitleg: mm + " : 60 = <b>" + g(mm / 60) + " uur</b>. (" + Math.floor(mm / 60) + " uur en " + mm % 60 + " minuten)" };
    },
    data8: function (n) {
      var v = n === 1 ? kies([0, 1]) : n === 2 ? kies([0, 1, 2, 3]) : kies([0, 1, 2, 4]);
      if (v === 0) return gemiddeldeVraag(Math.max(n, 2), true);
      if (v === 1) {
        var P = kies([[40, 25, 20, 15], [50, 20, 20, 10], [35, 30, 25, 10], [45, 25, 15, 15]]), nm = schud(["voetbal", "hockey", "tennis", "zwemmen"]), parts = nm.map(function (x, i) { return [x + " " + P[i] + "%", P[i] / 100]; }), N = 20 * rnd(2, 20), i = rnd(0, 3);
        return { tekst: "Er doen " + N + " kinderen mee. Hoeveel kinderen kiezen " + nm[i] + "?", antw: N * P[i] / 100, model: cirkelDiagram(parts, "Lievelingssport"), toonModel: true, uitleg: procentUitleg(P[i], N) };
      }
      if (v === 2) { var r = rnd(1, 6), b = rnd(1, 6); while (b === r) b = rnd(1, 6); return { tekst: "In een zak zitten " + r + " rode en " + b + " blauwe knikkers. Je pakt er zonder te kijken één. Hoe groot is de kans op rood?", keuzes: breukKeuzes(r, r + b, schud([[r, b], [b, r + b], [1, r + b], [1, r], [r, r + b + 1]])), uitleg: "Er zijn " + (r + b) + " knikkers, waarvan " + r + " rood. De kans is " + br(r, r + b) + "." }; }
      if (v === 3) return dienstVraag();
      var gem = rnd(13, 20), aa = gem + rnd(-4, 4), bb = gem + rnd(-4, 4), cc = gem + rnd(-4, 4), dd = gem * 4 - aa - bb - cc;
      return { tekst: "Het gemiddelde van vier getallen is " + gem + ". Drie getallen zijn " + aa + ", " + bb + " en " + cc + ". Wat is het vierde getal?", antw: dd, uitleg: stappen(["Samen: 4 × " + gem + " = " + gem * 4, aa + " + " + bb + " + " + cc + " = " + (aa + bb + cc), gem * 4 + " − " + (aa + bb + cc) + " = <b>" + dd + "</b>"]) };
    },
    hoofd8: function (n) {
      var v = n === 1 ? kies([0, 3]) : n === 2 ? kies([0, 1, 2, 3]) : kies([0, 1, 2]), a, b, c, k;
      if (v === 0) {
        k = kies([0, 1, 2, 3]); a = rnd(2, 9); b = rnd(2, 9); c = rnd(2, 9);
        if (k === 0) return { tekst: a + " + " + b + " × " + c + " = ?", antw: a + b * c, uitleg: stappen(["Eerst keer: " + b + " × " + c + " = " + b * c, "Dan plus: " + a + " + " + b * c + " = <b>" + (a + b * c) + "</b>"]), spreek: a + " plus " + b + " keer " + c };
        if (k === 1) return { tekst: "(" + a + " + " + b + ") × " + c + " = ?", antw: (a + b) * c, uitleg: stappen(["Eerst tussen haakjes: " + a + " + " + b + " = " + (a + b), (a + b) + " × " + c + " = <b>" + (a + b) * c + "</b>"]), spreek: "haakje " + a + " plus " + b + " haakje sluiten, keer " + c };
        if (k === 2) { var q = b * c, top = q + rnd(1, 30); return { tekst: top + " − " + q + " : " + c + " = ?", antw: top - b, uitleg: stappen(["Eerst delen: " + q + " : " + c + " = " + b, "Dan min: " + top + " − " + b + " = <b>" + (top - b) + "</b>"]), spreek: top + " min " + q + " gedeeld door " + c }; }
        var d = rnd(2, 9); if (a * b < c * d) { var tt = a; a = c; c = tt; tt = b; b = d; d = tt; }
        return { tekst: a + " × " + b + " − " + c + " × " + d + " = ?", antw: a * b - c * d, uitleg: stappen(["Eerst keer: " + a + " × " + b + " = " + a * b + " en " + c + " × " + d + " = " + c * d, a * b + " − " + c * d + " = <b>" + (a * b - c * d) + "</b>"]), spreek: a + " keer " + b + " min " + c + " keer " + d };
      }
      if (v === 1) {
        if (Math.random() < 0.5) { a = rnd(2, 9) * 1000 - 1; b = rnd(1200, 4800); return { tekst: som(a, "+", b), antw: a + b, uitleg: stappen([(a + 1) + " + " + b + " = " + (a + 1 + b), "1 te veel: <b>" + (a + b) + "</b>"]), spreek: a + " plus " + b }; }
        var p = rnd(2, 9) * 100 - 1; k = rnd(2, 6); return { tekst: "Eén boek kost " + euro(p) + ". Wat kosten er " + k + "?", antw: p * k / 100, eenheid: "€", uitleg: stappen([k + " × " + euro(p + 1) + " = " + euro((p + 1) * k), "Per boek 1 cent te veel: " + euro((p + 1) * k) + " − " + euro(k) + " = <b>" + euro(p * k) + "</b>"]) };
      }
      if (v === 2) { var x = rnd(2, 9), y = rnd(2, 9) * 100, est = x * y, ax = g(x - 0.05), ay = y - kies([1, 2, 3]); return { tekst: "Ongeveer hoeveel is " + ax + " × " + ay + "?", spreek: "Ongeveer hoeveel is " + ax + " keer " + ay, keuzes: keuzes(g(est), [g(est * 10), g(est / 10), g(est * 2)]), uitleg: ax + " is ongeveer " + x + " en " + ay + " ongeveer " + y + ". " + x + " × " + y + " = <b>" + g(est) + "</b>." }; }
      k = kies([0, 1, 2]);
      if (k === 0) { b = 8 * rnd(2, 9); return { tekst: som(125, "×", b), antw: 125 * b, uitleg: stappen(["125 × 8 = 1000", b + " = 8 × " + b / 8 + ", dus 1000 × " + b / 8 + " = <b>" + 125 * b + "</b>"]), spreek: "125 keer " + b }; }
      if (k === 1) { b = 4 * rnd(3, 25); return { tekst: som(0.25, "×", b), antw: b / 4, uitleg: "0,25 × is een kwart: " + b + " : 4 = <b>" + b / 4 + "</b>.", spreek: "0,25 keer " + b }; }
      b = 2 * rnd(6, 24); return { tekst: som(15, "×", b), antw: 15 * b, uitleg: stappen(["15 × 2 = 30", "30 × " + b / 2 + " = <b>" + 15 * b + "</b>"]), spreek: "15 keer " + b };
    },
    geld8: function (n) {
      var v = n === 1 ? kies([1, 3]) : n === 2 ? kies([0, 1, 2, 3]) : kies([0, 2, 3, 4]);
      if (v === 0) {
        var vast = kies([10, 15, 20, 25]), perA = kies([1, 2, 3]), perB = perA + kies([2, 3, 4]), keer = rnd(3, 12), A = vast + perA * keer, B = perB * keer; if (A === B) keer++, A = vast + perA * keer, B = perB * keer;
        return { tekst: "Zwembad A: € " + vast + " per maand plus € " + perA + " per keer. Zwembad B: € " + perB + " per keer. Je gaat " + keer + " keer per maand. Welk zwembad is goedkoper?", keuzes: keuzes(A < B ? "zwembad A" : "zwembad B", [A < B ? "zwembad B" : "zwembad A"]), uitleg: stappen(["A: " + vast + " + " + keer + " × " + perA + " = € " + A, "B: " + keer + " × " + perB + " = € " + B, "Dus <b>zwembad " + (A < B ? "A" : "B") + "</b> is goedkoper"]) };
      }
      if (v === 1) { var inst = kies([3, 4, 5]), pkm = kies([2, 2.5, 3]), km = rnd(3, 15); return { tekst: "Een taxi kost € " + inst + " om in te stappen en " + euro(pkm * 100) + " per km. Wat kost een rit van " + km + " km?", antw: inst + pkm * km, eenheid: "€", uitleg: stappen([km + " × " + g(pkm) + " = " + g(pkm * km), g(pkm * km) + " + " + inst + " = <b>" + euro(Math.round((inst + pkm * km) * 100)) + "</b>"]) }; }
      if (v === 2) { var i2 = kies([3, 4, 5]), p2 = kies([2, 2.5, 3]), k2 = rnd(3, 14), tot = i2 + p2 * k2; return { tekst: "Een taxi kost € " + i2 + " om in te stappen en " + euro(p2 * 100) + " per km. Een rit kost " + euro(Math.round(tot * 100)) + ". Hoeveel km was de rit?", antw: k2, eenheid: "km", uitleg: stappen(["Zonder instappen: " + g(tot) + " − " + i2 + " = " + g(tot - i2), g(tot - i2) + " : " + g(p2) + " = <b>" + k2 + " km</b>"]) }; }
      if (v === 3) { var bedrag = kies([100, 200, 250, 400, 500, 1000]), rente = kies([1, 2, 3, 4]); return { tekst: "Je zet € " + bedrag + " op de bank. Je krijgt " + rente + "% rente per jaar. Hoeveel rente krijg je na 1 jaar?", antw: bedrag * rente / 100, eenheid: "€", uitleg: procentUitleg(rente, bedrag) }; }
      var stuk = rnd(11, 39) * 10, aant = kies([3, 6, 9]);
      return { tekst: "Actie: 3 halen, 2 betalen. Eén schrift kost " + euro(stuk) + ". Wat betaal je voor " + aant + " schriften?", antw: aant / 3 * 2 * stuk / 100, eenheid: "€", uitleg: stappen(["Van elke 3 betaal je er 2: je betaalt voor " + aant / 3 * 2 + " schriften", aant / 3 * 2 + " × " + euro(stuk) + " = <b>" + euro(aant / 3 * 2 * stuk) + "</b>"]) };
    },
    meetkunde8: function (n) {
      var v = n === 1 ? kies([0, 4]) : n === 2 ? kies([0, 1, 2, 4]) : kies([1, 2, 3, 4]);
      if (v === 0) { var h1 = rnd(3, 9) * 10, h2 = rnd(2, 8) * 10 + kies([0, 5]); if (h1 + h2 >= 170) h2 = 35; return { tekst: "In een driehoek zijn twee hoeken " + h1 + "° en " + h2 + "°. Hoe groot is de derde hoek?", antw: 180 - h1 - h2, eenheid: "°", uitleg: "Samen zijn de hoeken van een driehoek 180°. 180 − " + h1 + " − " + h2 + " = <b>" + (180 - h1 - h2) + "°</b>." }; }
      if (v === 1) { var m = kies([5, 10, 15, 20, 30, 45]); return { tekst: "Hoeveel graden draait de grote wijzer in " + m + " minuten?", antw: m * 6, eenheid: "°", uitleg: "In 60 minuten draait hij 360°, dus 6° per minuut. " + m + " × 6 = <b>" + m * 6 + "°</b>." }; }
      if (v === 2) { var a = rnd(7, 11) * 10, b = rnd(7, 11) * 10, c = rnd(6, 11) * 10, d = 360 - a - b - c; return { tekst: "Een vierhoek heeft hoeken van " + a + "°, " + b + "° en " + c + "°. Hoe groot is de vierde hoek?", antw: d, eenheid: "°", uitleg: "De hoeken van een vierhoek zijn samen 360°. 360 − " + a + " − " + b + " − " + c + " = <b>" + d + "°</b>." }; }
      if (v === 3) { var r = rnd(2, 5); return { tekst: "Je bouwt een kubus van " + r + " bij " + r + " bij " + r + " blokjes. Hoeveel blokjes heb je nodig?", antw: r * r * r, model: balkSVG(r, r, r, { raster: true }), uitleg: r + " × " + r + " × " + r + " = <b>" + r * r * r + "</b>." }; }
      var F = kies([["vierkant", "4"], ["rechthoek", "2"], ["gelijkzijdige driehoek", "3"], ["regelmatige zeshoek", "6"]]);
      return { tekst: "Hoeveel symmetrieassen heeft een " + F[0] + "?", keuzes: keuzes(F[1], ["1", "2", "3", "4", "6"].filter(function (x) { return x !== F[1]; }).slice(0, 3)), uitleg: "Een " + F[0] + " kun je op <b>" + F[1] + "</b> manieren zo vouwen dat de helften precies op elkaar passen." };
    },
    mix8: function (n) { return GEN[kies(["getallen8", "komma8", "breuk8", "procent8", "verh8", "meten8", "snelheid8", "data8", "hoofd8", "geld8", "meetkunde8"])](n); }
  });
  function uitlegKlok(h, m) {
    var w = tijdWoorden(h, m);
    if (m === 0) return "De grote wijzer staat op de 12, de kleine op de " + h + ": <b>" + w + "</b>.";
    if (m === 30) return "De grote wijzer staat op de 6: het is half. De kleine wijzer is al voorbij de " + h + ", op weg naar de " + (h % 12 + 1) + ". Dus <b>" + w + "</b>.";
    if (m === 15) return "De grote wijzer staat op de 3: kwart over. <b>" + w + "</b>.";
    if (m === 45) return "De grote wijzer staat op de 9: kwart voor. De kleine wijzer is bijna bij de " + (h % 12 + 1) + ". <b>" + w + "</b>.";
    return "De grote wijzer staat op " + m + " minuten. Dat is <b>" + w + "</b>.";
  }

  // ================================================================ de reis per groep
  var GROEPEN = {
    groep4: {
      etappes: [
        { id: "tot100", titel: "Getallen tot 100", icoon: "🔢", gen: ["mab100", "splits100", "buren100", "vergelijk100"], snap: [
          ["Een getal zoals 34 bestaat uit <b>tientallen</b> en <b>losse</b>. Een staaf is een tiental: 10 blokjes.", function () { return mab(34); }],
          ["Tel eerst de staven: 10, 20, 30. Dan de losse: 31, 32, 33, 34. Dus 34 = 30 + 4.", function () { return mab(34); }],
          ["<b>Even</b> getallen eindigen op 0, 2, 4, 6 of 8. Die kun je eerlijk in tweeën delen.", function () { return stippen(8, 4); }]] },
        { id: "lijn100", titel: "De getallenlijn", icoon: "📏", gen: ["lijnPlaats100", "lijnLees100"], snap: [
          ["Op de getallenlijn staan de getallen op volgorde. Precies in het midden tussen 0 en 100 staat <b>50</b>.", function () { return lijnSVG(0, 100, { labels: [0, 50, 100], streep: 10 }); }],
          ["Zoek eerst het tiental. 73 ligt tussen 70 en 80, net iets voorbij het midden.", function () { return lijnSVG(0, 100, { labels: [0, 50, 100], streep: 10, pijl: 73 }); }]] },
        { id: "tot20", titel: "Plus en min tot 20", icoon: "🧮", gen: ["splits10", "plus20", "min20"], snap: [
          ["Op het rekenrek heeft elke rij 5 rode en 5 witte kralen. Zo zie je snel hoeveel het er zijn.", function () { return rekenrek(8, 5); }],
          ["8 + 5: maak eerst de 10 vol. 8 + 2 = 10. Dan nog 3 erbij: <b>13</b>.", function () { return rekenrek(10, 3); }],
          ["Min gaat ook via de 10: 13 − 5 = 13 − 3 − 2 = <b>8</b>.", function () { return rekenrek(8, 0); }]] },
        { id: "plus100", titel: "Plus tot 100", icoon: "🚂", gen: ["plus100"], snap: [
          ["Bij 34 + 27 spring je eerst met de tientallen: 34 + 20 = 54. Daarna de losse: 54 + 7 = <b>61</b>.", function () { return lijnSVG(30, 70, { sprongen: [[34, 54], [54, 61]], labels: [34, 54, 61], streep: 10 }); }],
          ["Kom je over het tiental? Maak het eerst vol: 37 + 8 = 37 + 3 + 5 = <b>45</b>.", function () { return lijnSVG(30, 50, { sprongen: [[37, 40], [40, 45]], labels: [37, 40, 45], streep: 1 }); }]] },
        { id: "min100", titel: "Min tot 100", icoon: "🎢", gen: ["min100"], snap: [
          ["64 − 27: haal eerst de tientallen eraf: 64 − 20 = 44. Dan de losse: 44 − 7 = <b>37</b>.", function () { return lijnSVG(30, 70, { sprongen: [[64, 44], [44, 37]], labels: [37, 44, 64], streep: 10 }); }],
          ["Liggen de getallen dicht bij elkaar? Tel dan op! 52 − 48: van 48 naar 52 is <b>4</b>.", function () { return lijnSVG(45, 55, { sprongen: [[48, 52]], labels: [48, 52], streep: 1 }); }]] },
        { id: "tafels1", titel: "Tafels van 1, 2, 5 en 10", icoon: "✖️", gen: ["tafel1_2_5_10"], snap: [
          ["3 × 5 betekent: <b>3 groepjes van 5</b>. Samen 15.", function () { return groepjes(3, 5); }],
          ["× 10 is makkelijk: 4 × 10 = 40. En × 5 is de helft daarvan: 4 × 5 = <b>20</b>.", function () { return groepjes(4, 5); }],
          ["× 2 is het dubbele: 6 × 2 = 6 + 6 = <b>12</b>.", function () { return groepjes(6, 2); }]] },
        { id: "tafels2", titel: "Tafels van 3 en 4", icoon: "🍀", gen: ["tafel3_4"], snap: [
          ["× 4 is het dubbele van × 2. 6 × 2 = 12, dus 6 × 4 = <b>24</b>.", function () { return groepjes(6, 4); }],
          ["× 3 is × 2 en nog één keer erbij. 7 × 2 = 14, plus 7 = <b>21</b>.", function () { return groepjes(7, 3); }]] },
        { id: "klok", titel: "Klokkijken", icoon: "🕐", gen: ["klok4"], snap: [
          ["De <b>kleine wijzer</b> wijst het uur. De <b>grote wijzer</b> (rood) wijst de minuten. Staat de grote op de 12? Dan is het precies 3 uur.", function () { return klokSVG(3, 0); }],
          ["Staat de grote wijzer op de 6? Dan is het <b>half</b>. Let op: half 4 is een half uur vóór 4 uur. De kleine wijzer staat tussen de 3 en de 4.", function () { return klokSVG(3, 30); }],
          ["Grote wijzer op de 3: <b>kwart over</b>. Op de 9: <b>kwart voor</b>. Hier is het kwart over 3.", function () { return klokSVG(3, 15); }]] },
        { id: "geld", titel: "Geld tot 100 euro", icoon: "💶", gen: ["geld4"], snap: [
          ["Dit zijn munten van 1 en 2 euro, en briefjes van 5, 10, 20 en 50 euro.", function () { return geldRij([100, 200, 500, 1000, 2000, 5000]); }],
          ["Betaal je € 37? Begin met het grootste briefje dat past: 20 + 10 + 5 + 2 = <b>37</b>.", function () { return geldRij([2000, 1000, 500, 200]); }]] },
        { id: "helft", titel: "Helft en dubbel", icoon: "🍕", gen: ["helft4"], snap: [
          ["De helft van 12: verdeel eerlijk in twee groepjes. Allebei <b>6</b>.", function () { return stippen(12, 6); }],
          ["Het dubbele van 35 is 35 + 35 = <b>70</b>.", function () { return mab(35) + '<div class="rm-plus">+</div>' + mab(35); }],
          ["1 ijsje kost € 2. Dan kosten 3 ijsjes 3 keer zoveel: <b>€ 6</b>. Zo'n tabel heet een verhoudingstabel.", function () { return vtabel([["ijsjes", "1", "3"], ["prijs (€)", "2", "6"]]); }]] },
        { id: "meten", titel: "Meten", icoon: "📐", gen: ["meten4"], snap: [
          ["Met een liniaal meet je in <b>centimeters</b>. Begin altijd bij de 0! Dit potlood is 7 cm.", function () { return liniaal(7, 0); }],
          ["<b>1 meter = 100 centimeter.</b> Een grote stap is ongeveer 1 meter. Je duim is ongeveer 1 centimeter breed.", null],
          ["Gewicht meet je in <b>kilo</b>. Een pak suiker weegt 1 kilo.", null]] },
        { id: "diagram", titel: "Tabellen en diagrammen", icoon: "📊", gen: ["diagram4"], snap: [
          ["In een staafdiagram zie je hoeveel kinderen iets kiezen. Hoe hoger de staaf, hoe meer. Lees links af hoe hoog een staaf komt.", function () { return staafSVG([["🍎 appel", 6], ["🍌 banaan", 4], ["🍓 aardbei", 8], ["🍐 peer", 2]], 2, 10, "Lievelingsfruit"); }]] }
      ],
      vlot: [{ id: "tot20", titel: "Splitsen en plus/min tot 20", icoon: "🧮" }, { id: "tafels4", titel: "Tafels 1, 2, 3, 4, 5 en 10", icoon: "✖️" }]
    },
    groep5: {
      etappes: [
        { id: "tot1000", titel: "Getallen tot 1000", icoon: "🔢", gen: ["getallen1000", "afronden"], snap: [
          ["Een plaat is een <b>honderdtal</b>: 100 blokjes. 235 is 2 honderdtallen, 3 tientallen en 5 losse.", function () { return mab(235); }],
          ["In 472 is de 4 <b>vierhonderd</b>, de 7 <b>zeventig</b> en de 2 gewoon <b>twee</b>.", null],
          ["Afronden op honderdtallen: 879 ligt dichter bij 900 dan bij 800. Dus 879 wordt <b>900</b>.", function () { return lijnSVG(800, 900, { pijl: 879, labels: [800, 850, 900], streep: 10 }); }]] },
        { id: "lijn1000", titel: "De getallenlijn tot 1000", icoon: "📏", gen: ["lijnPlaats1000", "lijnLees1000"], snap: [
          ["Op deze getallenlijn is elk groot streepje <b>100</b> verder. In het midden staat 500.", function () { return lijnSVG(0, 1000, { labels: [0, 500, 1000], streep: 100 }); }],
          ["Waar staat 650? Tussen 600 en 700, precies in het midden.", function () { return lijnSVG(0, 1000, { labels: [0, 500, 1000], streep: 50, pijl: 650 }); }]] },
        { id: "plus1000", titel: "Optellen tot 1000", icoon: "➕", gen: ["plus1000", "schatten"], snap: [
          ["350 + 200: reken eerst 35 + 20 = 55. Dus 350 + 200 = <b>550</b>.", null],
          ["456 + 238: splits! 400 + 200 = 600, 50 + 30 = 80, 6 + 8 = 14. Samen <b>694</b>.", function () { return mab(456) + '<div class="rm-plus">+</div>' + mab(238); }],
          ["Schatten: 398 + 207 is ongeveer 400 + 200 = <b>600</b>. Zo weet je snel of je antwoord kan kloppen.", null]] },
        { id: "min1000", titel: "Aftrekken tot 1000", icoon: "➖", gen: ["min1000"], snap: [
          ["724 − 368: haal er stap voor stap af. 724 − 300 = 424. 424 − 60 = 364. 364 − 8 = <b>356</b>.", function () { return lijnSVG(300, 800, { sprongen: [[724, 424], [424, 364], [364, 356]], labels: [356, 424, 724], streep: 100 }); }]] },
        { id: "tafels", titel: "Alle tafels", icoon: "✖️", gen: ["tafel6_9", "tafelAlle"], snap: [
          ["× 9: doe eerst × 10 en haal er één keer af. 6 × 9 = 60 − 6 = <b>54</b>.", function () { return groepjes(6, 9); }],
          ["× 6: doe × 5 en nog één keer erbij. 7 × 6 = 35 + 7 = <b>42</b>.", null],
          ["× 8 is het dubbele van × 4. 7 × 4 = 28, dus 7 × 8 = <b>56</b>.", null]] },
        { id: "delen", titel: "Delen", icoon: "➗", gen: ["deeltafel"], snap: [
          ["Delen is <b>eerlijk verdelen</b>. 24 : 6: 24 koekjes verdelen over 6 kinderen. Ieder krijgt <b>4</b>.", function () { return groepjes(6, 4); }],
          ["Gebruik de tafel! 8 × 7 = 56, dus 56 : 8 = <b>7</b>.", null]] },
        { id: "keer", titel: "Grotere keersommen", icoon: "🚀", gen: ["keerGroot"], snap: [
          ["× 10: zet een 0 erachter. 23 × 10 = <b>230</b>. × 100: twee nullen. 4 × 100 = <b>400</b>.", null],
          ["30 × 4: reken 3 × 4 = 12. Tien keer zo veel: <b>120</b>.", null],
          ["6 × 23: splits de 23 in 20 en 3. 6 × 20 = 120 en 6 × 3 = 18. Samen <b>138</b>.", function () { return vtabel([["", "20", "3", "samen"], ["6 ×", "120", "18", "138"]]); }]] },
        { id: "klok", titel: "Klokkijken op de minuut", icoon: "🕐", gen: ["klok5"], snap: [
          ["Elk cijfer op de klok is 5 minuten verder. Staat de grote wijzer op de 4? Dan is het 20 minuten over. Dat zeg je als <b>10 voor half 4</b>.", function () { return klokSVG(3, 20); }],
          ["Na 12 uur 's middags tel je door op een digitale klok: 1 uur 's middags is <b>13.00</b>, 4 uur is <b>16.00</b>.", null]] },
        { id: "geld", titel: "Rekenen met geld", icoon: "💶", gen: ["geld5"], snap: [
          ["€ 7,05 is 7 euro en 5 cent. Achter de komma staan de <b>centen</b>.", function () { return geldRij([500, 200, 5]); }],
          ["Wisselgeld: je betaalt € 10 en het kost € 6,50. Tel op tot 10: 6,50 + 0,50 = 7, en + 3 = 10. Je krijgt <b>€ 3,50</b> terug.", null]] },
        { id: "meten", titel: "Meten en wegen", icoon: "⚖️", gen: ["meten5"], snap: [
          ["<b>1 kilo = 1000 gram.</b> Een pak suiker weegt 1 kilo, een appel ongeveer 150 gram.", null],
          ["<b>1 kilometer = 1000 meter.</b> In een kwartier fiets je ongeveer 4 kilometer.", null],
          ["<b>1 meter = 100 centimeter.</b>", function () { return liniaal(10, 0); }]] },
        { id: "diagram", titel: "Grafieken lezen", icoon: "📊", gen: ["diagram5"], snap: [
          ["Kijk eerst naar de getallen langs de kant. Gaan ze per 10? Dan staat een staaf halverwege twee lijnen op 5.", function () { return staafSVG([["⚽ voetbal", 35], ["🏊 zwemmen", 20], ["🤸 turnen", 45], ["🎾 tennis", 10]], 10, 50, "Lievelingssport"); }]] },
        { id: "denken", titel: "Denken en redeneren", icoon: "🧠", gen: ["verhaal5", "foutZoeken"], snap: [
          ["Bij een verhaaltjessom: lees goed wat er gebeurt en reken <b>stap voor stap</b>. Schrijf de tussenantwoorden op.", null],
          ["Klopt een som wel? <b>Schat</b> eerst. 47 + 38 is ongeveer 50 + 40 = 90. Staat er 75? Dan klopt het niet!", null]] }
      ],
      vlot: [{ id: "tafelsAlle", titel: "Alle tafels tot 10", icoon: "✖️" }, { id: "deeltafels", titel: "Deeltafels", icoon: "➗" }]
    }
  };


  GROEPEN.groep3 = {
    etappes: [
      { id: "tellen", titel: "Tellen tot 20", icoon: "🔢", gen: ["tellen20"], snap: [
        ["Veel stippen? Kijk naar groepjes van <b>5</b> en <b>10</b>. Dit is een volle rij van 10 en nog 3: <b>13</b>.", function () { return stippen(13); }],
        ["Op een dobbelsteen zie je in één keer hoeveel ogen het zijn. Je hoeft niet te tellen! 5 en 3 is <b>8</b>.", function () { return '<div class="rm-geldrij">' + dobbel(5) + dobbel(3) + "</div>"; }],
        ["Op de getallenlijn staan de getallen op volgorde. Na 12 komt <b>13</b>, vóór 12 komt <b>11</b>.", function () { return lijnSVG(0, 20, { streep: 1, labels: [0, 5, 10, 15, 20], pijl: 12 }); }]] },
      { id: "splits", titel: "Splitsen tot 10", icoon: "🖐️", gen: ["splits3"], snap: [
        ["7 kun je splitsen in 4 en 3. Samen is het weer <b>7</b>.", function () { return stippen(7, 4); }],
        ["10 kun je op veel manieren splitsen: 9 en 1, 8 en 2, 7 en 3, 6 en 4, 5 en 5. Ken je ze uit je hoofd? Dan reken je supersnel.", function () { return stippen(10, 6); }]] },
      { id: "plus10", titel: "Plus tot 10", icoon: "➕", gen: ["plus10"], snap: [
        ["4 + 3: je hebt er 4 en er komen er 3 bij. Tel verder vanaf 4: 5, 6, 7. Dus <b>7</b>.", function () { return stippen(7, 4); }],
        ["Begin bij het grootste getal. 2 + 6 is net zoveel als 6 + 2: vanaf 6 nog 2 verder is <b>8</b>.", function () { return stippen(8, 6); }]] },
      { id: "min10", titel: "Min tot 10", icoon: "➖", gen: ["min10"], snap: [
        ["8 − 3: je hebt er 8 en er gaan er 3 weg. Er blijven er <b>5</b> over.", function () { return wegStippen(8, 3); }],
        ["Je kunt ook terugtellen: vanaf 8 terug 7, 6, 5. Dus 8 − 3 = <b>5</b>.", function () { return lijnSVG(0, 10, { streep: 1, labels: [0, 5, 8, 10], sprongen: [[8, 5]] }); }]] },
      { id: "tien", titel: "Tien en nog wat", icoon: "🔟", gen: ["tien20"], snap: [
        ["13 is 10 en nog 3. Op het rekenrek: een volle rij van 10 en eronder 3 kralen.", function () { return rekenrek(10, 3); }],
        ["Weet je 3 + 4 = 7? Dan weet je ook 13 + 4 = <b>17</b>. De 10 blijft gewoon staan.", function () { return rekenrek(10, 7); }]] },
      { id: "dubbel", titel: "Dubbel en helft", icoon: "👯", gen: ["dubbel3"], snap: [
        ["Het dubbele van 4 is 4 + 4 = <b>8</b>.", function () { return stippen(8, 4); }],
        ["De helft van 8: verdeel eerlijk in twee groepjes. Allebei <b>4</b>.", function () { return stippen(8, 4); }],
        ["6 + 7 is bijna dubbel: 6 + 6 = 12, en nog 1 erbij is <b>13</b>.", function () { return stippen(13, 6); }]] },
      { id: "over10", titel: "Over de tien", icoon: "🚀", gen: ["plus20", "min20"], snap: [
        ["8 + 5: maak eerst de 10 vol. 8 + 2 = 10. Dan nog 3 erbij: <b>13</b>.", function () { return rekenrek(10, 3); }],
        ["Min gaat ook via de 10: 13 − 5 = 13 − 3 − 2 = <b>8</b>.", function () { return rekenrek(8, 0); }]] },
      { id: "tot100", titel: "Tellen tot 100", icoon: "💯", gen: ["tel100"], snap: [
        ["Met sprongen van 10 tel je snel: 10, 20, 30, 40, 50.", function () { return lijnSVG(0, 100, { labels: [0, 50, 100], streep: 10, sprongen: [[0, 10], [10, 20], [20, 30], [30, 40], [40, 50]] }); }],
        ["Een staaf is een tiental: 10 blokjes. 3 staven en 4 losse is <b>34</b>.", function () { return mab(34); }]] },
      { id: "klok", titel: "Hele en halve uren", icoon: "🕐", gen: ["klok3"], snap: [
        ["De <b>kleine wijzer</b> wijst het uur. De <b>grote wijzer</b> (rood) staat op de 12: het is precies <b>3 uur</b>.", function () { return klokSVG(3, 0); }],
        ["Staat de grote wijzer op de 6? Dan is het <b>half</b>. Half 4 is een half uur vóór 4 uur. De kleine wijzer staat tussen de 3 en de 4.", function () { return klokSVG(3, 30); }]] },
      { id: "geld", titel: "Geld tot 20 euro", icoon: "💶", gen: ["geld3"], snap: [
        ["Dit zijn munten van 1 en 2 euro, en briefjes van 5 en 10 euro.", function () { return geldRij([100, 200, 500, 1000]); }],
        ["€ 8 betalen: een briefje van 5, een munt van 2 en een munt van 1. 5 + 2 + 1 = <b>8</b>.", function () { return geldRij([500, 200, 100]); }]] },
      { id: "meten", titel: "Meten en vergelijken", icoon: "📏", gen: ["meten3"], snap: [
        ["Welk potlood is het langst? Leg ze aan één kant gelijk. Dan zie je het meteen: <b>B</b>.", function () { return potloden([8, 12, 6]); }],
        ["Met een liniaal meet je in <b>centimeters</b>. Begin altijd bij de 0. Dit potlood is 6 cm.", function () { return liniaal(6, 0); }]] },
      { id: "vormen", titel: "Vormen en patronen", icoon: "🔺", gen: ["vormen3"], snap: [
        ["Een <b>cirkel</b> is rond. Een <b>driehoek</b> heeft 3 hoeken. Een <b>vierkant</b> heeft 4 hoeken en 4 even lange zijden.", function () { return '<div class="rm-geldrij">' + vormSVG("cirkel", ROOD) + vormSVG("driehoek", GROEN) + vormSVG("vierkant", BLAUW) + "</div>"; }],
        ["Een <b>patroon</b> herhaalt zich steeds: 🔴 🔵 🔴 🔵 🔴 … Wat komt er hierna? Een blauwe!", null]] }
    ],
    vlot: [{ id: "tot10", titel: "Splitsen en plus/min tot 10", icoon: "🖐️" }, { id: "tot20", titel: "Plus en min tot 20", icoon: "🧮" }]
  };
  GROEPEN.groep6 = {
    etappes: [
      { id: "getallen", titel: "Getallen tot 100.000", icoon: "🔢", gen: ["getallen6"], snap: [
        ["In 46.389 betekent de 4 <b>40.000</b>, de 6 <b>6000</b>, de 3 <b>300</b>, de 8 <b>80</b> en de 9 gewoon <b>9</b>.", function () { return vtabel([["", "TD", "D", "H", "T", "E"], ["46.389", "4", "6", "3", "8", "9"]]); }],
        ["Grote getallen schrijf je met een punt of een spatie: 46.389 of 46 389. Zo lees je ze makkelijker.", null],
        ["Afronden op duizendtallen: 7640 ligt dichter bij 8000 dan bij 7000. Dus wordt het <b>8000</b>.", function () { return lijnSVG(7000, 8000, { pijl: 7640, labels: [7000, 7500, 8000], streep: 100 }); }]] },
      { id: "lijn", titel: "De getallenlijn", icoon: "📏", gen: ["lijnPlaats10000", "lijnLees10000"], snap: [
        ["Van 0 tot 10.000: elk groot streepje is <b>1000</b> verder. In het midden staat 5000.", function () { return lijnSVG(0, 10000, { labels: [0, 5000, 10000], streep: 1000 }); }],
        ["Waar staat 7500? Tussen 7000 en 8000, precies in het midden.", function () { return lijnSVG(0, 10000, { labels: [0, 5000, 10000], streep: 500, pijl: 7500 }); }]] },
      { id: "plusmin", titel: "Plus en min tot 10.000", icoon: "➕", gen: ["plusmin6"], snap: [
        ["3400 + 2500: reken met honderdtallen. 34 + 25 = 59, dus <b>5900</b>.", null],
        ["4675 + 1248: rijg in stappen. 4675 + 1000 = 5675, + 200 = 5875, + 40 = 5915, + 8 = <b>5923</b>.", null],
        ["Aftrekken gaat net zo: 8320 − 2150 = 8320 − 2000 − 100 − 50 = <b>6170</b>.", null]] },
      { id: "keer", titel: "Vermenigvuldigen", icoon: "✖️", gen: ["keer6"], snap: [
        ["40 × 30: reken eerst 4 × 3 = 12. Er komen twee nullen bij: <b>1200</b>.", null],
        ["6 × 47: splits de 47. 6 × 40 = 240 en 6 × 7 = 42. Samen <b>282</b>.", function () { return vtabel([["", "40", "7", "samen"], ["6 ×", "240", "42", "282"]]); }],
        ["23 × 14: eerst 23 × 10 = 230, dan 23 × 4 = 92. Samen <b>322</b>.", function () { return vtabel([["", "10", "4", "samen"], ["23 ×", "230", "92", "322"]]); }]] },
      { id: "delen", titel: "Delen", icoon: "➗", gen: ["delen6"], snap: [
        ["240 : 6: denk aan 24 : 6 = 4. Dan is 240 : 6 = <b>40</b>.", null],
        ["96 : 4: splits 96 in 80 en 16. 80 : 4 = 20 en 16 : 4 = 4. Samen <b>24</b>.", null],
        ["Soms houd je iets over. 23 : 5 = 4, en er blijven <b>3</b> over. Dat heet de <b>rest</b>.", function () { return groepjes(4, 5); }]] },
      { id: "breuken", titel: "Breuken", icoon: "🍕", gen: ["breuk6"], snap: [
        ["Een breuk is een deel van een geheel. Deze pizza is in <b>4</b> gelijke stukken verdeeld en <b>3</b> stukken zijn gekleurd: " + br(3, 4) + ".", function () { return breukSVG(3, 4, "taart"); }],
        ["Onder de streep staat de <b>noemer</b>: in hoeveel stukken het geheel is verdeeld. Boven staat de <b>teller</b>: hoeveel stukken je hebt. Hier " + br(2, 5) + ".", function () { return breukSVG(2, 5, "strook"); }],
        ["Hoe groter de noemer, hoe kleiner de stukken. " + br(1, 8) + " is dus kleiner dan " + br(1, 4) + ".", function () { return breukSVG(1, 4, "strook") + breukSVG(1, 8, "strook", BLAUW); }]] },
      { id: "breukreken", titel: "Rekenen met breuken", icoon: "🧩", gen: ["breukRekenen6"], snap: [
        [br(1, 4) + " van 20: verdeel 20 in 4 gelijke groepjes. Elk groepje is <b>5</b>.", function () { return groepjes(4, 5); }],
        [br(3, 4) + " van 20 is 3 van die groepjes: 3 × 5 = <b>15</b>.", null],
        [br(1, 2) + " is evenveel als " + br(2, 4) + " en " + br(4, 8) + ". Dat heten <b>gelijkwaardige</b> breuken.", function () { return breukSVG(1, 2, "strook") + breukSVG(2, 4, "strook", BLAUW) + breukSVG(4, 8, "strook", GROEN); }]] },
      { id: "komma", titel: "Kommagetallen", icoon: "🔟", gen: ["komma6"], snap: [
        ["Tussen 0 en 1 zitten <b>tienden</b>: 0,1 0,2 0,3 en zo verder. De pijl staat bij <b>0,7</b>.", function () { return lijnSVG(0, 1, { labels: [0, 0.5, 1], streep: 0.1, groot: 0.5, pijl: 0.7 }); }],
        ["Bij geld zie je overal kommagetallen: € 2,35 is 2 euro en 35 cent.", function () { return geldRij([200, 20, 10, 5]); }],
        ["Vergelijken? Maak de getallen even lang. 0,8 = 0,80, en dat is meer dan 0,75.", null]] },
      { id: "meten", titel: "Meten en wegen", icoon: "⚖️", gen: ["metriek6"], snap: [
        ["Op de meetladder is elke tree omlaag <b>× 10</b>: 1 m = 10 dm = 100 cm = 1000 mm.", function () { return ladder("m", ["m", "dm", "cm", "mm"]); }],
        ["1 kilometer = <b>1000 meter</b>. 1 kilo = <b>1000 gram</b>. 1 liter = <b>1000 milliliter</b>.", null],
        ["Met een komma: 2,5 m is 2 meter en een halve meter. Dat is <b>250 cm</b>.", null]] },
      { id: "opp", titel: "Omtrek en oppervlakte", icoon: "🟩", gen: ["opp6"], snap: [
        ["De <b>omtrek</b> is de rand helemaal rond. Deze rechthoek: 5 + 3 + 5 + 3 = <b>16 cm</b>.", function () { return rechthoek(5, 3, { maten: "cm" }); }],
        ["De <b>oppervlakte</b> is hoeveel hokjes erin passen. 3 rijen van 5 = <b>15 cm²</b>.", function () { return rechthoek(5, 3, { raster: true }); }],
        ["Handig: oppervlakte = lengte × breedte.", null]] },
      { id: "tijd", titel: "Tijd en kalender", icoon: "📅", gen: ["tijd6"], snap: [
        ["1 uur = <b>60 minuten</b>. 1 minuut = <b>60 seconden</b>. 1 dag = <b>24 uur</b>. 1 week = <b>7 dagen</b>.", null],
        ["Van 9.45 tot 11.20? Spring via hele uren: 15 minuten tot 10.00, 60 tot 11.00 en nog 20. Samen <b>95 minuten</b>.", null],
        ["19.45 op een gewone klok: haal 12 van de uren af. 19 − 12 = 7, dus het is <b>kwart voor 8</b> 's avonds.", function () { return klokSVG(7, 45); }]] },
      { id: "verhouding", titel: "Verhoudingen en grafieken", icoon: "📈", gen: ["verhouding6"], snap: [
        ["Voor 4 pannenkoeken heb je 2 eieren nodig. Voor 12 pannenkoeken (3 keer zo veel) heb je 3 × 2 = <b>6</b> eieren nodig.", function () { return vtabel([["pannenkoeken", "4", "12"], ["eieren", "2", "6"]]); }],
        ["In een lijngrafiek zie je hoe iets verandert. Hier zie je hoe warm het was. Om 14 uur was het het warmst: 18 graden.", function () { return lijnGrafiek([["8 u", 8], ["10 u", 12], ["12 u", 16], ["14 u", 18], ["16 u", 14], ["18 u", 10]], 20, 2, 4, "Temperatuur (graden)"); }]] }
    ],
    vlot: [{ id: "tafelsAlle", titel: "Alle tafels tot 10", icoon: "✖️" }, { id: "deeltafels", titel: "Deeltafels", icoon: "➗" }, { id: "tienvoud", titel: "Rekenen met nullen", icoon: "🚀" }]
  };

  GROEPEN.groep7 = {
    etappes: [
      { id: "groot", titel: "Getallen tot 10 miljoen", icoon: "🔢", gen: ["groot7"], snap: [
        ["Grote getallen lees je in groepjes van drie: 4.<b>725</b>.<b>300</b> is vier miljoen zevenhonderdvijfentwintigduizend driehonderd.", null],
        ["Afronden op tienduizendtallen: 386.200 ligt dichter bij 390.000 dan bij 380.000. Dus <b>390.000</b>.", function () { return lijnSVG(380000, 390000, { pijl: 386200, labels: [380000, 385000, 390000], streep: 1000 }); }]] },
      { id: "komma", titel: "Kommagetallen", icoon: "🔟", gen: ["komma7"], snap: [
        ["Het eerste cijfer achter de komma zijn de <b>tienden</b>, het tweede de <b>honderdsten</b>. In 3,47 is de 4 vier tienden en de 7 zeven honderdsten.", null],
        ["Tussen 0,3 en 0,4 zitten nog 10 stapjes van 0,01. De pijl staat bij <b>0,37</b>.", function () { return lijnSVG(0.3, 0.4, { labels: [0.3, 0.35, 0.4], streep: 0.01, groot: 0.05, pijl: 0.37 }); }],
        ["Vergelijken? Maak ze even lang: 0,5 = 0,50 en dat is meer dan 0,45.", null]] },
      { id: "hoofd", titel: "Handig rekenen", icoon: "🧠", gen: ["hoofd7"], snap: [
        ["399 + 250: reken 400 + 250 = 650. Je deed er 1 te veel bij, dus <b>649</b>.", null],
        ["25 × 16: 25 × 4 = 100 en 16 = 4 × 4. Dus 100 × 4 = <b>400</b>.", null],
        ["Schatten: 498 × 21 is ongeveer 500 × 20 = <b>10.000</b>.", null]] },
      { id: "keerdeel", titel: "Vermenigvuldigen en delen", icoon: "✖️", gen: ["keerdeel7"], snap: [
        ["34 × 26: splits de 26. 34 × 20 = 680 en 34 × 6 = 204. Samen <b>884</b>.", function () { return vtabel([["", "20", "6", "samen"], ["34 ×", "680", "204", "884"]]); }],
        ["852 : 6: splits 852 in 600 + 240 + 12. Dat is 100 + 40 + 2 = <b>142</b>.", null],
        ["Delen met rest: 130 eieren in doosjes van 12. 10 doosjes is 120, er blijven <b>10</b> over.", null]] },
      { id: "breuken", titel: "Breuken", icoon: "🍕", gen: ["breuk7"], snap: [
        ["Vereenvoudigen: deel teller en noemer door hetzelfde getal. " + br(6, 8) + " = " + br(3, 4) + " (allebei : 2).", function () { return breukSVG(6, 8, "strook") + breukSVG(3, 4, "strook", BLAUW); }],
        ["Optellen met verschillende noemers? Maak ze eerst <b>gelijknamig</b>: " + br(1, 2) + " + " + br(1, 4) + " = " + br(2, 4) + " + " + br(1, 4) + " = " + br(3, 4) + ".", null],
        [br(7, 4) + " is meer dan een hele: " + br(4, 4) + " + " + br(3, 4) + " = 1 " + br(3, 4) + ".", null]] },
      { id: "procent", titel: "Procenten", icoon: "💯", gen: ["procent7"], snap: [
        ["Procent betekent <b>per honderd</b>. 35% is 35 van de 100 hokjes.", function () { return honderdveld(35); }],
        ["50% is de helft, 25% een kwart, 10% een tiende. 10% van 80 is 80 : 10 = <b>8</b>.", null],
        ["20% korting op € 40: 10% is 4, dus 20% is 8. Je betaalt 40 − 8 = <b>€ 32</b>.", null]] },
      { id: "verhouding", titel: "Verhoudingen en schaal", icoon: "🗺️", gen: ["verh7"], snap: [
        ["Schaal 1 : 100.000 betekent: 1 cm op de kaart is 100.000 cm in het echt. Dat is <b>1 km</b>.", function () { return vtabel([["kaart (cm)", "1", "5"], ["echt (km)", "1", "5"]]); }],
        ["Welke is voordeliger? Reken de prijs per stuk uit. 6 voor € 4,20 is € 0,70 per stuk.", null]] },
      { id: "inhoud", titel: "Oppervlakte en inhoud", icoon: "📦", gen: ["inhoud7"], snap: [
        ["Inhoud van een balk = lengte × breedte × hoogte. 4 × 3 × 2 = <b>24</b> blokjes.", function () { return balkSVG(4, 3, 2, { raster: true }); }],
        ["1 dm³ is een kubus van 10 bij 10 bij 10 cm. Daar past precies <b>1 liter</b> in. 1 m³ = 1000 liter.", null]] },
      { id: "tijd", titel: "Snelheid en tijd", icoon: "🚆", gen: ["tijd7"], snap: [
        ["Snelheid: 80 km per uur betekent dat je in 1 uur 80 km rijdt. In 3 uur is dat 3 × 80 = <b>240 km</b>.", function () { return vtabel([["uur", "1", "3"], ["km", "80", "240"]]); }],
        ["1,5 uur is 1 uur en een half uur: 60 + 30 = <b>90 minuten</b>.", null]] },
      { id: "data", titel: "Gemiddelde en diagrammen", icoon: "📊", gen: ["data7"], snap: [
        ["Het <b>gemiddelde</b>: tel alles op en deel door het aantal. 6, 8 en 10: 24 : 3 = <b>8</b>.", null],
        ["In een cirkeldiagram is de hele cirkel alles samen. Hier komt de helft met de fiets.", function () { return cirkelDiagram([["fiets", 0.5], ["lopend", 0.25], ["auto", 0.125], ["bus", 0.125]], "Hoe kom je naar school?"); }]] },
      { id: "meetkunde", titel: "Hoeken en vormen", icoon: "📐", gen: ["meetkunde7"], snap: [
        ["Een <b>rechte hoek</b> is 90°. Een kleinere hoek is <b>scherp</b>, een grotere is <b>stomp</b>.", function () { return '<div class="rm-geldrij">' + hoekSVG(45) + hoekSVG(90) + hoekSVG(130) + "</div>"; }],
        ["Een figuur is <b>symmetrisch</b> als je hem zo kunt vouwen dat de twee helften precies op elkaar passen.", null]] },
      { id: "geld", titel: "Rekenen met geld", icoon: "💶", gen: ["geld7"], snap: [
        ["Wisselgeld: je betaalt € 50 voor € 23,65. Tel op: + € 0,35 = € 24, + € 26 = € 50. Terug: <b>€ 26,35</b>.", null],
        ["Contant betalen? Dan rond je af op 5 cent. € 4,97 wordt <b>€ 4,95</b>, € 4,98 wordt <b>€ 5,00</b>.", null]] }
    ],
    vlot: [{ id: "breukProcent", titel: "Breuken, kommagetallen en procenten", icoon: "💯" }, { id: "tafelsAlle", titel: "Alle tafels tot 10", icoon: "✖️" }, { id: "tienvoud", titel: "Rekenen met nullen", icoon: "🚀" }]
  };
  GROEPEN.groep8 = {
    etappes: [
      { id: "getallen", titel: "Grote en negatieve getallen", icoon: "🌡️", gen: ["getallen8"], snap: [
        ["1 miljoen = 1.000.000 (6 nullen). 1 miljard = 1.000.000.000 (9 nullen). 2,5 miljoen = <b>2.500.000</b>.", null],
        ["Onder nul staan de <b>negatieve getallen</b>: −1, −2, −3 … Van −4 naar 3 is 4 + 3 = <b>7</b> graden warmer.", function () { return lijnSVG(-10, 10, { labels: [-10, -5, 0, 5, 10], streep: 1, groot: 5, sprongen: [[-4, 0], [0, 3]] }); }]] },
      { id: "komma", titel: "Rekenen met kommagetallen", icoon: "🔟", gen: ["komma8"], snap: [
        ["0,4 × 6: reken 4 × 6 = 24 tienden. Dat is <b>2,4</b>.", null],
        ["7,5 : 3: 75 tienden : 3 = 25 tienden = <b>2,5</b>.", null],
        ["0,5 × 36 is de helft van 36: <b>18</b>. 0,25 × is een kwart.", null]] },
      { id: "breuken", titel: "Breuken", icoon: "🍕", gen: ["breuk8"], snap: [
        [br(2, 3) + " × 15: eerst " + br(1, 3) + " van 15 = 5, dan 2 × 5 = <b>10</b>.", null],
        [br(1, 3) + " + " + br(1, 4) + ": maak de noemers gelijk (12). " + br(4, 12) + " + " + br(3, 12) + " = " + br(7, 12) + ".", null],
        [br(3, 4) + " = 0,75 = 75%. Breuken, kommagetallen en procenten kun je in elkaar omzetten.", function () { return honderdveld(75); }]] },
      { id: "procent", titel: "Procenten", icoon: "💯", gen: ["procent8"], snap: [
        ["35% van 60: 10% = 6, dus 30% = 18 en 5% = 3. Samen <b>21</b>.", null],
        ["18 van de 24 in procenten: " + br(18, 24) + " = " + br(3, 4) + " = <b>75%</b>.", null],
        ["Na 25% korting betaal je € 30. Dat is 75% (drie kwart). Eén kwart is € 10, dus de oude prijs was <b>€ 40</b>.", null]] },
      { id: "verhouding", titel: "Verhoudingen en schaal", icoon: "🗺️", gen: ["verh8"], snap: [
        ["Schaal 1 : 50.000: 1 cm is 50.000 cm = 500 m = 0,5 km. 6 cm is dus <b>3 km</b>.", function () { return vtabel([["kaart (cm)", "1", "6"], ["echt (km)", "0,5", "3"]]); }],
        ["Verdelen in de verhouding 1 : 2 betekent 3 delen. Van € 60 is 1 deel € 20. De ene krijgt € 20, de ander <b>€ 40</b>.", null]] },
      { id: "meten", titel: "Oppervlakte en inhoud", icoon: "📦", gen: ["meten8"], snap: [
        ["Bij oppervlakte is elke stap <b>× 100</b>: 1 m² = 100 dm² = 10.000 cm². 1 hectare = 10.000 m².", null],
        ["Bij inhoud is elke stap <b>× 1000</b>: 1 m³ = 1000 dm³ = 1000 liter. 1 liter = 1000 cm³.", null],
        ["Oppervlakte driehoek = basis × hoogte : 2. Hier 8 × 5 : 2 = <b>20 cm²</b>.", function () { return driehoekSVG(8, 5); }]] },
      { id: "snelheid", titel: "Snelheid en tijd", icoon: "🚆", gen: ["snelheid8"], snap: [
        ["90 km per uur in 20 minuten: 20 minuten is " + br(1, 3) + " uur. 90 : 3 = <b>30 km</b>.", function () { return vtabel([["minuten", "60", "20"], ["km", "90", "30"]]); }],
        ["Tijdzones: in New York is het 6 uur vroeger. Is het hier 15.00, dan is het daar <b>09.00</b>.", null]] },
      { id: "data", titel: "Gemiddelde, diagrammen en kans", icoon: "📊", gen: ["data8"], snap: [
        ["Een cirkeldiagram met procenten: van 200 kinderen kiest 40% voetbal. 10% is 20, dus 40% is <b>80</b>.", function () { return cirkelDiagram([["voetbal 40%", 0.4], ["hockey 25%", 0.25], ["tennis 20%", 0.2], ["zwemmen 15%", 0.15]], "Lievelingssport"); }],
        ["<b>Kans</b>: 3 rode en 5 blauwe knikkers. De kans op rood is " + br(3, 8) + ": 3 van de 8.", null]] },
      { id: "hoofd", titel: "Handig rekenen en volgorde", icoon: "🧠", gen: ["hoofd8"], snap: [
        ["Volgorde: eerst wat tussen <b>haakjes</b> staat, dan <b>keer en delen</b>, dan <b>plus en min</b>. 3 + 4 × 5 = 3 + 20 = <b>23</b>.", null],
        ["Handig: 7,99 × 3 = 8 × 3 − 0,03 = <b>23,97</b>. 125 × 8 = <b>1000</b>.", null]] },
      { id: "geld", titel: "Geld en verbanden", icoon: "💶", gen: ["geld8"], snap: [
        ["Taxi: € 4 instappen en € 2 per km. 6 km kost 4 + 6 × 2 = <b>€ 16</b>.", null],
        ["Welk abonnement is goedkoper? Reken ze allebei uit voor hetzelfde aantal keer.", null]] },
      { id: "meetkunde", titel: "Meetkunde", icoon: "📐", gen: ["meetkunde8"], snap: [
        ["De hoeken van een driehoek zijn samen <b>180°</b>. Van een vierhoek samen <b>360°</b>.", null],
        ["De grote wijzer draait in 60 minuten rond: 360°. Dat is <b>6° per minuut</b>.", function () { return klokSVG(12, 15); }]] },
      { id: "mix", titel: "Alles op een rij", icoon: "🎓", gen: ["mix8"], snap: [
        ["Hier komt alles van groep 8 door elkaar, zoals op de eindtoets. Lees elke vraag goed en reken stap voor stap.", null],
        ["Tip: <b>schat</b> eerst wat ongeveer het antwoord moet zijn. Dan zie je snel of je uitkomst kan kloppen.", null]] }
    ],
    vlot: [{ id: "breukProcent", titel: "Breuken, kommagetallen en procenten", icoon: "💯" }, { id: "aanvul", titel: "Aanvullen tot 100, 1000 en 1", icoon: "🎯" }, { id: "tienvoud", titel: "Rekenen met nullen", icoon: "🚀" }]
  };

  // Vlot rekenen: de feiten die je moet onthouden (kerndoel 10A: memoriseren)
  function feiten(id) {
    var f = [], a, b;
    if (id === "tot20") {
      for (var x = 3; x <= 10; x++) for (a = 1; a < x; a++) f.push({ k: "s" + x + "_" + a, t: x + " = " + a + " + ?", a: x - a });
      for (a = 2; a <= 10; a++) for (b = 2; b <= 10; b++) if (a + b > 10 || (a * 7 + b) % 3 === 0) f.push({ k: a + "+" + b, t: a + " + " + b, a: a + b });
      for (a = 11; a <= 20; a++) for (b = 2; b <= 9; b++) if (a - b < 10) f.push({ k: a + "-" + b, t: a + " − " + b, a: a - b });
    }
    if (id === "tafels4" || id === "tafelsAlle") {
      var set = id === "tafels4" ? [1, 2, 3, 4, 5, 10] : [2, 3, 4, 5, 6, 7, 8, 9, 10];
      set.forEach(function (t) { for (a = 1; a <= 10; a++) f.push({ k: a + "x" + t, t: a + " × " + t, a: a * t }); });
    }
    if (id === "tot10") {
      for (var y = 2; y <= 10; y++) for (a = 1; a < y; a++) f.push({ k: "s" + y + "_" + a, t: y + " = " + a + " + ?", a: y - a });
      for (a = 1; a <= 9; a++) for (b = 1; a + b <= 10; b++) f.push({ k: a + "+" + b, t: a + " + " + b, a: a + b });
      for (a = 2; a <= 10; a++) for (b = 1; b < a; b++) f.push({ k: a + "-" + b, t: a + " − " + b, a: a - b });
    }
    if (id === "tienvoud") for (a = 2; a <= 9; a++) for (b = 2; b <= 9; b++) {
      if ((a * 7 + b) % 2) f.push({ k: a * b * 10 + ":" + a, t: a * b * 10 + " : " + a, a: b * 10 });
      else f.push({ k: a + "x" + b * 10, t: a + " × " + b * 10, a: a * b * 10 });
    }
    if (id === "breukProcent") {
      BREUKPROCENT.forEach(function (x) {
        f.push({ k: "p" + x[0] + "_" + x[1], t: br(x[0], x[1]) + " = ?%", a: x[2] });
        f.push({ k: "k" + x[0] + "_" + x[1], t: br(x[0], x[1]) + " als kommagetal", a: x[0] / x[1] });
      });
      [[10, [30, 40, 60, 80, 120, 250]], [25, [20, 40, 80, 100, 200]], [50, [30, 70, 90, 150, 500]], [20, [50, 40, 150]], [75, [40, 80, 100]]].forEach(function (x) {
        x[1].forEach(function (y) { f.push({ k: "v" + x[0] + "_" + y, t: x[0] + "% van " + y, a: x[0] * y / 100 }); });
      });
    }
    if (id === "aanvul") {
      for (a = 7; a < 100; a += 6) f.push({ k: "h" + a, t: a + " + ? = 100", a: 100 - a });
      for (a = 50; a < 1000; a += 75) f.push({ k: "d" + a, t: a + " + ? = 1000", a: 1000 - a });
      for (a = 5; a < 100; a += 10) f.push({ k: "e" + a, t: g(a / 100) + " + ? = 1", a: (100 - a) / 100 });
    }
    if (id === "deeltafels") for (b = 2; b <= 10; b++) for (a = 1; a <= 10; a++) f.push({ k: a * b + ":" + b, t: a * b + " : " + b, a: a });
    return f;
  }

  // Zonder pagina (tests) alleen de makers teruggeven
  var root = typeof document !== "undefined" && document.getElementById("reken");
  if (!root) { if (typeof window !== "undefined") window.__REKEN = { GEN: GEN, GROEPEN: GROEPEN, feiten: feiten }; return; }

  // ================================================================ opslag
  var GID = root.getAttribute("data-groep"), TITEL = root.getAttribute("data-titel") || "Rekenen", G = GROEPEN[GID], KEY = "artgames.reken";
  var ALLES = {}; try { ALLES = JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) {}
  function spelerId() { try { var s = window.AG && AG.spelers().filter(function (x) { return x.actief; })[0]; return s ? s.id : "gast"; } catch (e) { return "gast"; } }
  function S() { var id = spelerId(), s = ALLES[id] || (ALLES[id] = {}); s.st = s.st || []; s.et = s.et || {}; s.f = s.f || {}; s.laatste = s.laatste || {}; return s; }
  function bewaar() { try { localStorage.setItem(KEY, JSON.stringify(ALLES)); } catch (e) {} }
  function E(e) { var s = S(), k = GID + "/" + e.id; return s.et[k] || (s.et[k] = {}); }
  function heeftStempel(e) { return S().st.indexOf(GID + "/" + e.id) >= 0; }
  function geefStempel(e) { if (!heeftStempel(e)) { S().st.push(GID + "/" + e.id); bewaar(); } }
  function etappeStap(e) { var x = E(e); return heeftStempel(e) || x.o ? "proef" : x.u ? "oefen" : "snap"; }
  var STAPNR = { snap: 1, oefen: 2, proef: 3 }, STAPNAAM = { snap: "Snap het", oefen: "Oefen", proef: "Meesterproef" };
  function volgende() { var l = S().laatste[GID], e = G.etappes.filter(function (x) { return x.id === l && !heeftStempel(x); })[0]; return e || G.etappes.filter(function (x) { return !heeftStempel(x); })[0]; }
  function voortgang(e) { if (heeftStempel(e)) return 1; var x = E(e); return x.o ? 0.66 : x.u ? 0.33 : 0; }
  function resultaatAG(deel, goed, totaal) { if (window.AG && AG.resultaat) AG.resultaat({ deel: deel, procent: Math.round(100 * goed / Math.max(totaal, 1)), tekst: goed + " van de " + totaal + " goed" }); }

  // ================================================================ voorlezen (stem op het apparaat zelf)
  var stem = null;
  function zoekStem() { if (!("speechSynthesis" in window)) return; var vs = speechSynthesis.getVoices().filter(function (v) { return /^nl/i.test(v.lang); }); stem = vs.filter(function (v) { return v.localService; })[0] || vs[0] || null; }
  if ("speechSynthesis" in window) { zoekStem(); speechSynthesis.onvoiceschanged = zoekStem; }
  function plat(t) { return String(t).replace(/<[^>]+>/g, "").replace(/(\d+)\/(\d+)/g, function (x, a, b) { return breukWoord(+a, +b); }).replace(/ × /g, " keer ").replace(/ : /g, " gedeeld door ").replace(/ − /g, " min ").replace(/ \+ /g, " plus ").replace(/ = \?/g, " is").replace(/ = /g, " is ").replace(/€ ?/g, "").replace(/\?/g, "?"); }
  function zeg(t) { if (!stem) return; try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(plat(t)); u.voice = stem; u.lang = stem.lang; u.rate = 0.92; speechSynthesis.speak(u); } catch (e) {} }

  // ================================================================ het spelscherm
  var scherm = null;
  function open() {
    sluit(true);
    scherm = document.createElement("div"); scherm.className = "rs"; scherm.setAttribute("role", "dialog"); scherm.setAttribute("aria-modal", "true");
    document.body.appendChild(scherm); document.body.classList.add("rs-open");
    return scherm;
  }
  function sluit(stil) {
    if (!scherm) return;
    if (scherm._toets) document.removeEventListener("keydown", scherm._toets);
    scherm.remove(); scherm = null; document.body.classList.remove("rs-open");
    try { speechSynthesis.cancel(); } catch (e) {}
    if (!stil) thuis();
  }
  function balk(i, n, rechts) { return '<div class="rs-balk"><button type="button" class="rs-x" data-a="sluit" aria-label="Stoppen">✕</button><div class="rs-bar"><span style="width:' + Math.max(4, 100 * i / Math.max(n, 1)) + '%"></span></div><b>' + rechts + "</b></div>"; }
  function stempelHTML(e) { return '<div class="stempel"><span>' + e.icoon + "</span><b>" + esc(e.titel) + "</b></div>"; }

  /**
   * Een reeks vragen. o: { titel, vragen: [] of maak(i) → vraag, aantal, hulp, herhaal (foute vraag nog eens),
   *   vlot (snel door bij goed), naGoed(v, ms), naFout(v), klaar(goed, totaal) → html }
   */
  function sessie(o) {
    var s = open(), i = 0, goed = 0, lijst = [], extra = [], v = null, antw = "", beantwoord = false, hulpAan = false, t0 = 0, keuzeHtml = null;
    var lijnWaarde = null, mandje = [];
    function vraag(k) { if (!lijst[k]) lijst[k] = o.vragen ? o.vragen[k] : o.maak(k); return lijst[k]; }
    function totaal() { return o.vragen ? o.vragen.length : o.aantal; }
    function teken() {
      if (i >= totaal() + extra.length) return einde();
      v = i < totaal() ? vraag(i) : extra[i - totaal()];
      antw = ""; beantwoord = false; hulpAan = !!v.toonModel; lijnWaarde = null; mandje = []; t0 = Date.now();
      s.innerHTML = balk(i, totaal() + extra.length, o.titel) +
        '<div class="rs-vraag"><div class="rs-tekst">' + v.tekst + '</div><button type="button" class="rs-spk" data-a="spreek" aria-label="Lees voor">🔊</button></div>' +
        '<div class="rs-model"' + (hulpAan && v.model ? "" : " hidden") + ">" + (v.model || "") + "</div>" +
        '<div class="rs-invoer"></div><div class="rs-onder"></div>';
      tekenInvoer(); onder();
    }
    function tekenInvoer() {
      var b = s.querySelector(".rs-invoer");
      if (v.keuzes) {
        b.innerHTML = '<div class="rs-keuzes' + (v.raster ? " raster" : "") + '">' + v.keuzes.map(function (k, j) { return '<button type="button" class="rs-keuze" data-k="' + j + '">' + k.h + "</button>"; }).join("") + "</div>";
      } else if (v.lijn) {
        b.innerHTML = '<div class="rs-lijnbak">' + lijnSVG(v.lijn.min, v.lijn.max, { labels: v.lijn.labels, streep: v.lijn.streep }) + '<div class="rs-lijnwaarde">Tik op de lijn</div></div>' +
          '<div class="rs-acties"><button type="button" class="rs-klaar" data-a="klaar" disabled>Klaar ✓</button></div>';
        lijnInteractie(b.querySelector(".rs-lijnbak"));
      } else if (v.betaal) {
        b.innerHTML = '<div class="rs-mandje" aria-live="polite"><span class="leeg">Tik op het geld om te betalen</span></div><div class="rs-portemonnee">' +
          v.betaal.geld.map(function (c) { return '<button type="button" class="rs-geldknop" data-c="' + c + '" aria-label="' + GELD[c] + '">' + geldSVG(c) + "</button>"; }).join("") + "</div>" +
          '<div class="rs-acties"><button type="button" class="rs-klaar" data-a="klaar" disabled>Betalen ✓</button></div>';
      } else {
        b.innerHTML = '<div class="rs-scherm"><span class="rs-pre">' + (v.eenheid === "€" ? "€" : "") + '</span><span class="rs-getal"></span><span class="rs-cursor"></span><span class="rs-post">' + (v.eenheid && v.eenheid !== "€" ? v.eenheid : "") + "</span></div>" +
          '<div class="rs-pad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map(function (d) { return '<button type="button" data-d="' + d + '">' + d + "</button>"; }).join("") +
          (v.eenheid === "€" || (typeof v.antw === "number" && v.antw % 1) ? '<button type="button" data-d=",">,</button>' : '<button type="button" data-a="wis" aria-label="Wissen">⌫</button>') +
          '<button type="button" data-d="0">0</button>' +
          (v.eenheid === "€" || (typeof v.antw === "number" && v.antw % 1) ? '<button type="button" data-a="wis" aria-label="Wissen">⌫</button>' : '<button type="button" data-a="klaar" class="ok">✓</button>') + "</div>" +
          (v.eenheid === "€" || (typeof v.antw === "number" && v.antw % 1) ? '<div class="rs-acties"><button type="button" class="rs-klaar" data-a="klaar">Klaar ✓</button></div>' : "");
      }
    }
    function onder(html) {
      var b = s.querySelector(".rs-onder");
      if (html != null) { b.innerHTML = html; return; }
      b.innerHTML = o.hulp && v.model && !hulpAan ? '<button type="button" class="rs-hulp" data-a="hulp">💡 Hulp</button>' : "";
    }
    function lijnInteractie(bak) {
      var sv = bak.querySelector("svg"), mark = null;
      function zet(ev) {
        if (beantwoord) return;
        var r = sv.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * 600, w = v.lijn;
        var val = w.min + (x - 26) / (600 - 52) * (w.max - w.min); val = Math.max(w.min, Math.min(w.max, val));
        var stap = (w.max - w.min) >= 10000 ? 100 : (w.max - w.min) >= 1000 ? 10 : 1; lijnWaarde = Math.round(val / stap) * stap;
        if (!mark) { mark = document.createElementNS("http://www.w3.org/2000/svg", "path"); mark.setAttribute("fill", BLAUW); sv.appendChild(mark); }
        var X = 26 + (lijnWaarde - w.min) / (w.max - w.min) * 548; mark.setAttribute("d", "M" + X + " 36 l-10 -18 h20 z");
        bak.querySelector(".rs-lijnwaarde").textContent = "Jouw plek";
        s.querySelector('[data-a="klaar"]').disabled = false;
      }
      var slepen = false;
      sv.addEventListener("pointerdown", function (ev) { slepen = true; try { sv.setPointerCapture(ev.pointerId); } catch (e) {} zet(ev); });
      sv.addEventListener("pointermove", function (ev) { if (slepen) zet(ev); });
      sv.addEventListener("pointerup", function () { slepen = false; });
    }
    function tekenMandje() {
      var m = s.querySelector(".rs-mandje"), som_ = mandje.reduce(function (a, b) { return a + b; }, 0);
      m.innerHTML = mandje.length ? mandje.map(function (c, j) { return '<button type="button" class="rs-geldknop in" data-uit="' + j + '" aria-label="Haal ' + GELD[c] + ' terug">' + geldSVG(c) + "</button>"; }).join("") +
        '<span class="rs-totaal">' + euro(som_) + "</span>" : '<span class="leeg">Tik op het geld om te betalen</span>';
      s.querySelector('[data-a="klaar"]').disabled = !mandje.length;
    }
    function controleer(keuze) {
      if (beantwoord) return;
      var ok, ms = Date.now() - t0;
      if (v.keuzes) ok = v.keuzes[keuze].g;
      else if (v.lijn) { if (lijnWaarde == null) return; ok = Math.abs(lijnWaarde - v.lijn.doel) <= v.lijn.tol; }
      else if (v.betaal) ok = mandje.reduce(function (a, b) { return a + b; }, 0) === v.betaal.doel;
      else { if (antw === "" || antw === ",") return; ok = Math.abs(Number(antw.replace(",", ".")) - v.antw) < 1e-6; }
      beantwoord = true;
      s.querySelectorAll(".rs-klaar, .rs-pad button, .rs-portemonnee button").forEach(function (b) { b.disabled = true; });
      var eerste = i < totaal();
      if (ok && eerste && !v._herhaling) goed++;
      if (!ok && o.herhaal && !v._herhaling) { var kopie = Object.assign({}, v, { _herhaling: true }); extra.push(kopie); }
      if (ok && o.naGoed) o.naGoed(v, ms);
      if (!ok && o.naFout) o.naFout(v);
      // laten zien
      if (v.keuzes) s.querySelectorAll(".rs-keuze").forEach(function (b, j) { b.disabled = true; if (v.keuzes[j].g) b.classList.add("goed"); else if (j === keuze) b.classList.add("fout"); else b.classList.add("grijs"); });
      if (v.lijn) { var sv = s.querySelector(".rs-lijnbak svg"), X = 26 + (v.lijn.doel - v.lijn.min) / (v.lijn.max - v.lijn.min) * 548, p = document.createElementNS("http://www.w3.org/2000/svg", "g");
        p.innerHTML = '<path d="M' + X + ' 36 l-10 -18 h20 z" fill="' + GROEN + '"/><text x="' + X + '" y="14" text-anchor="middle" font-size="17" font-weight="900" fill="' + GROEN + '">' + g(v.lijn.doel) + "</text>"; sv.appendChild(p);
        s.querySelector(".rs-lijnwaarde").textContent = ok ? "Goed geplaatst!" : "Jij zat op " + g(lijnWaarde); }
      var scr = s.querySelector(".rs-scherm"); if (scr) scr.classList.add(ok ? "goed" : "fout");
      if (v.model && !ok) { var md = s.querySelector(".rs-model"); md.hidden = false; }
      var snel = o.vlot && ok;
      onder('<div class="rs-paneel ' + (ok ? "goed" : "fout") + '"><div><b>' + (ok ? kies(o.vlot ? ["Goed!", "Ja!", "Top!"] : ["Goed zo!", "Super!", "Helemaal goed!", "Knap!"]) + (o.vlot && ok && ms < VLOT_MS ? " ⚡" : "") :
        (v.antw != null ? "Het is " + (v.eenheid === "€" ? "€ " : "") + g(v.antw) + (v.eenheid && v.eenheid !== "€" ? " " + v.eenheid : "") : "Net niet")) + "</b>" +
        (!ok && v.uitleg ? '<div class="rs-uitleg">' + v.uitleg + "</div>" : "") + "</div>" + (snel ? "" : '<button type="button" data-a="verder">Verder →</button>') + "</div>");
      if (snel) setTimeout(function () { if (scherm === s && beantwoord) { i++; teken(); } }, 650);
      else setTimeout(function () { var vb = s.querySelector('[data-a="verder"]'); if (vb) vb.focus({ preventScroll: true }); }, 250);
      if (!ok && v.uitleg) zeg(v.uitleg);
    }
    function einde() {
      var n = totaal(); s.innerHTML = '<div class="rs-eind">' + o.klaar(goed, n) + "</div>";
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (a === "sluit") return sluit();
      if (a === "spreek") return zeg(v ? (v.spreek || v.tekst) : "");
      if (a === "hulp") { hulpAan = true; s.querySelector(".rs-model").hidden = false; onder(); return; }
      if (a === "verder") { i++; return teken(); }
      if (a === "opnieuw") { sluit(true); return o.opnieuw(); }
      if (a === "volgende") { sluit(true); return o.volgende(); }
      if (beantwoord) return;
      if (t.hasAttribute("data-k")) return controleer(Number(t.getAttribute("data-k")));
      if (t.hasAttribute("data-d")) { var d = t.getAttribute("data-d"); if (d === "," && antw.indexOf(",") >= 0) return; if (antw.replace(",", "").length >= 9) return; antw += d; return toonAntw(); }
      if (a === "wis") { antw = antw.slice(0, -1); return toonAntw(); }
      if (t.hasAttribute("data-c")) { mandje.push(Number(t.getAttribute("data-c"))); mandje.sort(function (x, y) { return y - x; }); return tekenMandje(); }
      if (t.hasAttribute("data-uit")) { mandje.splice(Number(t.getAttribute("data-uit")), 1); return tekenMandje(); }
      if (a === "klaar") return controleer();
    });
    function toonAntw() { var e = s.querySelector(".rs-getal"); if (e) e.textContent = antw; }
    s._toets = function (ev) {
      if (!scherm || scherm !== s) return;
      if (ev.key === "Escape") return sluit();
      if (beantwoord) { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); var vb = s.querySelector('[data-a="verder"]'); if (vb) vb.click(); } return; }
      if (!v || v.keuzes || v.lijn || v.betaal) return;
      if (/^[0-9]$/.test(ev.key)) { if (antw.replace(",", "").length < 9) antw += ev.key; toonAntw(); }
      else if ((ev.key === "," || ev.key === ".") && antw.indexOf(",") < 0) { antw += ","; toonAntw(); }
      else if (ev.key === "Backspace") { antw = antw.slice(0, -1); toonAntw(); }
      else if (ev.key === "Enter") { ev.preventDefault(); controleer(); }
    };
    document.addEventListener("keydown", s._toets);
    teken();
    return s;
  }
  var VLOT_MS = { groep3: 7000, groep4: 6000 }[GID] || 5000;

  // ---------------------------------------------------------------- drie stappen per etappe
  function maakVragen(e, n, aantal) {
    var uit = [], gezien = {};
    for (var i = 0; i < aantal; i++) {
      var q, p = 0;
      do { q = GEN[e.gen[(i + p) % e.gen.length]](typeof n === "function" ? n(i) : n); p++; } while (gezien[q.tekst + (q.model || "").length] && p < 12);
      gezien[q.tekst + (q.model || "").length] = 1; uit.push(q);
    }
    return uit;
  }
  function snapHet(e) {
    var s = open(), j = 0;
    function teken() {
      if (j >= e.snap.length) { sluit(true); return voorbeelden(e); }
      var sl = e.snap[j];
      s.innerHTML = balk(j, e.snap.length + 1, "Snap het") +
        '<div class="rs-snap"><div class="rs-snapico">' + e.icoon + '</div><div class="rs-snaptekst">' + sl[0] + '</div><button type="button" class="rs-spk" data-a="spreek" aria-label="Lees voor">🔊</button>' +
        (sl[1] ? '<div class="rs-model">' + sl[1]() + "</div>" : "") + '</div><div class="rs-onder"><button type="button" class="rs-volg" data-a="volg">' + (j < e.snap.length - 1 ? "Verder →" : "Probeer het zelf →") + "</button></div>";
      zeg(sl[0]);
    }
    s.addEventListener("click", function (ev) {
      var t = ev.target.closest("button"); if (!t) return;
      var a = t.getAttribute("data-a");
      if (a === "sluit") return sluit();
      if (a === "spreek") return zeg(e.snap[j][0]);
      if (a === "volg") { j++; teken(); }
    });
    s._toets = function (ev) { if (ev.key === "Escape") sluit(); if (ev.key === "Enter" || ev.key === "ArrowRight") { j++; teken(); } };
    document.addEventListener("keydown", s._toets);
    teken();
  }
  function voorbeelden(e) {
    var vr = maakVragen(e, 1, 4).map(function (q) { q.toonModel = !!q.model; return q; });
    sessie({ titel: "Probeer maar", vragen: vr, hulp: true, herhaal: true,
      klaar: function () { E(e).u = 1; bewaar(); if (window.AG && AG.resultaat) AG.resultaat({ deel: e.titel, tekst: "Snap het gedaan" });
        return '<div class="rs-groot">' + e.icoon + "</div><h2>Je snapt het!</h2><p>Nu ga je oefenen. Gebruik 💡 Hulp als je even vastzit.</p>" +
          '<button type="button" class="rs-knop geel" data-a="volgende">Oefenen →</button><button type="button" class="rs-link" data-a="sluit">Terug</button>'; },
      volgende: function () { oefen(e); } });
  }
  function oefen(e) {
    var niv = 1, reeks = 0, fout = 0, N = 10;
    sessie({ titel: "Oefen", aantal: N, hulp: true, herhaal: true,
      maak: function (i) { var q, p = 0; do { q = GEN[e.gen[Math.floor(Math.random() * e.gen.length)]](niv); p++; } while (p < 8 && this._laatste === q.tekst); this._laatste = q.tekst; return q; },
      naGoed: function () { reeks++; fout = 0; if (reeks >= 2 && niv < 3) { niv++; reeks = 0; } },
      naFout: function () { reeks = 0; fout++; if (fout >= 2 && niv > 1) { niv--; fout = 0; } },
      klaar: function (goed, n) {
        var ok = goed >= 7; if (ok) { E(e).o = 1; bewaar(); }
        resultaatAG(e.titel + " · oefenen", goed, n);
        return '<div class="rs-groot">' + (ok ? "🌟" : "💪") + "</div><h2>" + goed + " van de " + n + " goed</h2><p>" + (ok ? "Klaar voor de meesterproef!" : "Nog een rondje oefenen? Dan word je er steeds beter in.") + "</p>" +
          (ok ? '<button type="button" class="rs-knop geel" data-a="volgende">🏅 Meesterproef</button><button type="button" class="rs-link" data-a="opnieuw">Nog een keer oefenen</button>'
            : '<button type="button" class="rs-knop geel" data-a="opnieuw">Nog een keer</button><button type="button" class="rs-link" data-a="sluit">Terug</button>');
      },
      opnieuw: function () { oefen(e); }, volgende: function () { proef(e); } });
    S().laatste[GID] = e.id; bewaar();
  }
  function proef(e) {
    var N = 10, vr = maakVragen(e, function (i) { return i < 4 ? 2 : 3; }, N);
    sessie({ titel: "Meesterproef", vragen: schud(vr), hulp: false, herhaal: false,
      klaar: function (goed, n) {
        var ok = goed >= 8; if (ok) geefStempel(e);
        resultaatAG(e.titel, goed, n);
        var vol = ok ? volgende() : null;
        return (ok ? stempelHTML(e) + "<h2>Meesterproef gehaald!</h2><p>" + goed + " van de " + n + " goed. Je hebt een stempel verdiend.</p>" : '<div class="rs-groot">💪</div><h2>Bijna!</h2><p>' + goed + " van de " + n + " goed. Je hebt er 8 nodig voor de stempel.</p>") +
          (ok ? (vol ? '<button type="button" class="rs-knop geel" data-a="volgende">Verder: ' + esc(vol.titel) + " →</button>" : "") + '<button type="button" class="rs-link" data-a="sluit">Naar je reis</button>'
            : '<button type="button" class="rs-knop geel" data-a="opnieuw">Nog een keer</button><button type="button" class="rs-link" data-a="volg-oefen">Eerst oefenen</button><button type="button" class="rs-link" data-a="sluit">Terug</button>');
      },
      opnieuw: function () { proef(e); }, volgende: function () { var v = volgende(); if (v) start(v); else thuis(); } });
    scherm.addEventListener("click", function (ev) { var t = ev.target.closest('[data-a="volg-oefen"]'); if (t) { sluit(true); oefen(e); } });
    S().laatste[GID] = e.id; bewaar();
  }
  function start(e, stap) {
    S().laatste[GID] = e.id; bewaar();
    stap = stap || etappeStap(e);
    if (stap === "snap") return snapHet(e);
    if (stap === "oefen") return oefen(e);
    return proef(e);
  }

  // ---------------------------------------------------------------- vlot rekenen (slim herhalen)
  var DAG = 864e5, INTERVAL = [0, DAG, 2 * DAG, 4 * DAG, 8 * DAG, 16 * DAG];
  function F(set, k) { var s = S(), key = set + "|" + k; return s.f[key]; }
  function zetF(set, k, r) { S().f[set + "|" + k] = r; bewaar(); }
  function vlotStand(set) { var f = feiten(set), vlot = 0; f.forEach(function (x) { var r = F(set, x.k); if (r && r.b >= 3) vlot++; }); return { vlot: vlot, totaal: f.length }; }
  function vlotRonde(set, titel) {
    var f = feiten(set), nu = Date.now(), te = [], nieuw = [], rest = [];
    f.forEach(function (x) { var r = F(set, x.k); if (!r) nieuw.push(x); else if (r.d <= nu) te.push([x, r]); else rest.push([x, r]); });
    te.sort(function (a, b) { return a[1].b - b[1].b || a[1].d - b[1].d; });
    var kies_ = te.slice(0, 9).map(function (x) { return x[0]; });
    kies_ = kies_.concat(schud(nieuw).slice(0, Math.max(3, 12 - kies_.length - 2)));
    if (kies_.length < 12) kies_ = kies_.concat(schud(rest).slice(0, 12 - kies_.length).map(function (x) { return x[0]; }));
    kies_ = schud(kies_.slice(0, 12));
    var vr = kies_.map(function (x) { return { tekst: x.t.indexOf("?") >= 0 ? x.t : x.t + " = ?", antw: x.a, _f: x }; });
    var snel = 0;
    sessie({ titel: "Vlot rekenen", vragen: vr, hulp: false, herhaal: true, vlot: true,
      naGoed: function (v, ms) { if (v._herhaling) return; var r = F(set, v._f.k) || { b: 0 }; var b = ms < VLOT_MS ? Math.min(5, r.b + 1) : Math.max(1, r.b); if (ms < VLOT_MS) snel++; zetF(set, v._f.k, { b: b, d: Date.now() + INTERVAL[b] }); },
      naFout: function (v) { if (v._herhaling) return; zetF(set, v._f.k, { b: 0, d: Date.now() }); },
      klaar: function (goed, n) {
        var st = vlotStand(set);
        if (window.AG && AG.resultaat) AG.resultaat({ deel: "Vlot: " + titel, procent: Math.round(100 * goed / n), tekst: goed + " van de " + n + " goed" });
        return '<div class="rs-groot">⚡</div><h2>' + goed + " van de " + n + " goed</h2><p>" + snel + " keer bliksemsnel. Je kent nu <b>" + st.vlot + " van de " + st.totaal + "</b> sommen vlot.</p>" +
          '<button type="button" class="rs-knop geel" data-a="opnieuw">Nog een rondje</button><button type="button" class="rs-link" data-a="sluit">Klaar</button>';
      },
      opnieuw: function () { vlotRonde(set, titel); } });
  }

  // ================================================================ de groepspagina
  function thuis() {
    var vol = volgende(), stempels = G.etappes.filter(heeftStempel).length;
    var html = '<div class="rh-teller"><div><span>Stempels: <b>' + stempels + "</b> van " + G.etappes.length + '</span></div><div class="rh-bar"><b style="width:' + (stempels ? Math.max(3, 100 * stempels / G.etappes.length) : 0) + '%"></b></div></div>' +
      (vol ? '<button type="button" class="rh-verder" data-e="' + vol.id + '"><span class="ico">' + vol.icoon + "</span><span><b>" + (S().et[GID + "/" + vol.id] ? "Verder: " : "Begin: ") + esc(vol.titel) + "</b><small>Stap " + STAPNR[etappeStap(vol)] + " van 3 · " + STAPNAAM[etappeStap(vol)] + "</small></span><span>▶</span></button>"
        : '<div class="rh-klaar">🏆 <b>Alle stempels gehaald!</b> Blijf vlot rekenen, dan vergeet je niets.</div>') +
      '<h2 class="rh-kop">⚡ Vlot rekenen</h2><p class="rh-sub">Elke dag een paar minuten. Sommen die je nog niet vlot kent, komen vaker terug.</p><div class="rh-vlot">' +
      G.vlot.map(function (v) { var st = vlotStand(v.id); return '<button type="button" class="rh-vlotknop" data-v="' + v.id + '"><span class="ico">' + v.icoon + "</span><span><b>" + esc(v.titel) + "</b><small>" + st.vlot + " van " + st.totaal + ' vlot</small><span class="rh-bar klein"><b style="width:' + Math.max(2, 100 * st.vlot / st.totaal) + '%"></b></span></span><span>▶</span></button>'; }).join("") +
      '</div><h2 class="rh-kop">🧭 Jouw reis</h2><div class="rh-reis">' +
      G.etappes.map(function (e) {
        var klaar = heeftStempel(e);
        return '<button type="button" class="rh-blok' + (vol && vol.id === e.id ? " huidig" : "") + '" data-kies="' + e.id + '"><span class="ico">' + e.icoon + (klaar ? '<i class="seal">✓</i>' : "") + "</span><b>" + esc(e.titel) +
          "</b><small>" + (klaar ? "Stempel ✓" : "Stap " + STAPNR[etappeStap(e)] + " van 3") + '</small><span class="rh-bar klein"><b style="width:' + Math.max(4, 100 * voortgang(e)) + "%" + (klaar ? ";background:#7BD389" : "") + '"></b></span></button>';
      }).join("") + "</div>";
    root.innerHTML = html;
  }
  function menu(e) {
    var s = open(); s.classList.add("rs-menu");
    s.innerHTML = '<div class="rs-menukaart"><div class="rs-groot">' + e.icoon + "</div><h2>" + esc(e.titel) + "</h2>" +
      '<button type="button" class="rs-knop wit" data-st="snap">💡 Snap het</button><button type="button" class="rs-knop wit" data-st="oefen">✏️ Oefen</button>' +
      '<button type="button" class="rs-knop geel" data-st="proef">' + (heeftStempel(e) ? "🏅 Meesterproef nog een keer" : "🏅 Meesterproef") + '</button><button type="button" class="rs-link" data-a="sluit">Annuleren</button></div>';
    s.addEventListener("click", function (ev) {
      if (ev.target === s) return sluit();
      var t = ev.target.closest("button"); if (!t) return;
      if (t.getAttribute("data-a") === "sluit") return sluit();
      var st = t.getAttribute("data-st"); if (st) { sluit(true); start(e, st); }
    });
    s._toets = function (ev) { if (ev.key === "Escape") sluit(); }; document.addEventListener("keydown", s._toets);
  }
  root.addEventListener("click", function (ev) {
    var t = ev.target.closest("button"); if (!t) return;
    var id = t.getAttribute("data-e"); if (id) return start(G.etappes.filter(function (e) { return e.id === id; })[0]);
    id = t.getAttribute("data-kies"); if (id) return menu(G.etappes.filter(function (e) { return e.id === id; })[0]);
    id = t.getAttribute("data-v"); if (id) return vlotRonde(id, G.vlot.filter(function (v) { return v.id === id; })[0].titel);
  });
  if (window.AG && AG.spel) AG.spel({ id: "reken-" + GID, titel: TITEL, vak: "rekenen" });
  thuis();
})();
