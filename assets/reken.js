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
    var r = Math.round(x * 100) / 100, heel = Math.floor(r), rest = Math.round((r - heel) * 100);
    var s = heel >= 10000 ? String(heel).replace(/\B(?=(\d{3})+(?!\d))/g, ".") : String(heel);
    if (rest) s += "," + (rest % 10 ? ("0" + rest).slice(-2) : String(rest / 10));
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
    var st = o.streep || (max - min) / 10;
    for (var v = min; v <= max + 1e-9; v += st) { var groot = Math.abs((v - min) % ((max - min) / 10)) < 1e-9 || v === min || v === max; s += '<line x1="' + X(v) + '" y1="' + (y - (groot ? 10 : 6)) + '" x2="' + X(v) + '" y2="' + (y + (groot ? 10 : 6)) + '" stroke="' + INKT + '" stroke-width="' + (groot ? 2.5 : 1.5) + '"/>'; }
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
    klok4: function (n) {
      var h = rnd(1, 12), m = n === 1 ? kies([0, 30]) : kies([0, 15, 30, 45]), goed = tijdWoorden(h, m), fout = [];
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
  function plat(t) { return String(t).replace(/<[^>]+>/g, "").replace(/ × /g, " keer ").replace(/ : /g, " gedeeld door ").replace(/ − /g, " min ").replace(/ \+ /g, " plus ").replace(/ = \?/g, " is").replace(/ = /g, " is ").replace(/€ ?/g, "").replace(/\?/g, "?"); }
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
        var stap = (w.max - w.min) >= 1000 ? 10 : 1; lijnWaarde = Math.round(val / stap) * stap;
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
      if (t.hasAttribute("data-d")) { var d = t.getAttribute("data-d"); if (d === "," && antw.indexOf(",") >= 0) return; if (antw.replace(",", "").length >= 6) return; antw += d; return toonAntw(); }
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
      if (/^[0-9]$/.test(ev.key)) { if (antw.replace(",", "").length < 6) antw += ev.key; toonAntw(); }
      else if ((ev.key === "," || ev.key === ".") && antw.indexOf(",") < 0) { antw += ","; toonAntw(); }
      else if (ev.key === "Backspace") { antw = antw.slice(0, -1); toonAntw(); }
      else if (ev.key === "Enter") { ev.preventDefault(); controleer(); }
    };
    document.addEventListener("keydown", s._toets);
    teken();
    return s;
  }
  var VLOT_MS = GID === "groep4" ? 6000 : 5000;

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
