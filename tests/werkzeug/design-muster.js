// Musterblatt (17.12., Grundlage für DESIGN.md): je Art von Teil ein Foto aus der echten App mit Beispieldaten und die gemessenen Werte.
// node tests/werkzeug/design-muster.js <ordner für die Bilder> [hell]     schreibt <name>.png und muster.json. Kein Test, ändert nichts.
const fs = require('fs'); const { oeffnen, bereich } = require('../lib'); const { beispiel } = require('../daten');
const AUS = (process.argv[2] || '.').replace(/\/?$/, '/'), HELL = process.argv.includes('hell'); fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const o = await oeffnen({ daten: beispiel(), schaerfe: 2, echt: true, hell: HELL }), p = o.page, liste = [];
  const kurz = ms => p.waitForTimeout(ms || 400);
  /* ein Teil messen und fotografieren; sel darf mehrere treffen, genommen wird das erste sichtbare (oder das n-te) */
  const teil = async (name, titel, sel, opt) => {
    opt = opt || {};
    const m = await p.evaluate(([sel, n, fest]) => {
      const top = [...document.querySelectorAll('dialog[open]')].pop(), alle = (top && top.matches(sel) ? [top] : [...(top || document).querySelectorAll(sel)]).filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed');
      const e = alle[n || 0]; if (!e) return null; if (!fest) e.scrollIntoView({ block: 'center' });
      const c = getComputedStyle(e), r = e.getBoundingClientRect(), t = e.querySelector('b,span,small') && !e.childNodes[0].nodeValue ? getComputedStyle(e.querySelector('b,span,small')) : c;
      const rund = x => Math.round(parseFloat(x) * 10) / 10;
      return { x: r.left, y: r.top, w: r.width, h: r.height, flaeche: c.backgroundImage !== 'none' ? 'Verlauf' : c.backgroundColor, kante: c.boxShadow === 'none' ? (c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) ? 'Umriss' : 'keine') : 'ja',
        rundung: c.borderTopLeftRadius, glas: (c.backdropFilter || c.webkitBackdropFilter || 'none'), schrift: rund(c.fontSize) + '/' + c.fontWeight + '/' + (/mono/i.test(c.fontFamily) ? 'Mono' : /Outfit/.test(c.fontFamily) ? 'Titel' : 'Text'),
        farbe: c.color, innen: [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(rund).join(' ') };
    }, [sel, opt.n, opt.fest]);
    if (!m) { console.error('fehlt:', name, sel); return; }
    await kurz(300);
    const q = await p.evaluate(([sel, n]) => { const top = [...document.querySelectorAll('dialog[open]')].pop(); const e = (top && top.matches(sel) ? [top] : [...(top || document).querySelectorAll(sel)]).filter(e => e.offsetParent || getComputedStyle(e).position === 'fixed')[n || 0]; const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }, [sel, opt.n]);
    const pad = opt.pad == null ? 10 : opt.pad, hoch = Math.min(q.h, opt.hoch || 9999);
    const clip = { x: Math.max(0, q.x - pad), y: Math.max(0, q.y - pad), width: Math.min(390 - Math.max(0, q.x - pad), q.w + 2 * pad), height: Math.min(844 - Math.max(0, q.y - pad), hoch + 2 * pad) };
    await p.screenshot({ path: AUS + name + '.png', clip });
    liste.push(Object.assign({ name, titel, b: Math.round(q.w), h: Math.round(q.h) }, { flaeche: m.flaeche, kante: m.kante, rundung: m.rundung, glas: m.glas, schrift: m.schrift, farbe: m.farbe, innen: m.innen }));
  };
  const zu = async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await kurz(300); };
  const sub = async (b, v) => { await bereich(p, b); await kurz(); if (v) { await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(() => 0); await kurz(); } };

  /* Seite Heute */
  await sub('heute');
  await teil('kopf', 'Titel der Seite', 'header.top .title, header.top h1, header.top', { fest: true, hoch: 58 });
  await teil('wochenleiste', 'Wochenleiste', '.wk', { fest: true });
  await teil('karte-heute', 'Karte auf Heute', '#v-heute .ov', { fest: true });
  await teil('leiste', 'Leiste unten', '.tabs-in', { fest: true, pad: 14 });
  await teil('rund', 'Runder Knopf', '#gear', { fest: true, pad: 12 });
  /* Gesundheit: große Zahl, Chips, Graph, Karte, Klappzeile, Nebenknopf */
  await sub('gewicht');
  await teil('zahl', 'Große Zahl', '#v-gewicht .hero', { pad: 6 });
  await teil('chips', 'Chips', '#v-gewicht .a-range', { pad: 8 });
  await teil('karte', 'Karte', '#v-gewicht .card', { pad: 8, hoch: 118 });
  await teil('klapp', 'Klappzeile', '#v-gewicht .folds', { pad: 8 });
  await teil('neben', 'Nebenknopf', '#v-gewicht .ghost', { pad: 10 });
  /* Training: Kachel, Schalter, Überschrift, Zeilen */
  await sub('training', 'kraft');
  await teil('reiter', 'Reiter', '.subtabs', { pad: 10 });
  await teil('kachel', 'Kachel', '#v-training .fig', { pad: 8 });
  await teil('abschnitt', 'Abschnittstitel', '#v-training .sec', { pad: 6 });
  await teil('zeilen', 'Liste mit Zeilen', '#v-training .rows.one, #v-training .rows', { pad: 8, hoch: 160 });
  await sub('training', 'cardio');
  await teil('schalter', 'Schalter', '#v-training .seg2', { pad: 10 });
  await teil('graph', 'Karte mit Graph', '#v-training .card.chart', { pad: 8, hoch: 190 });
  /* Finanzen: Hauptknopf */
  await sub('haushalt');
  await teil('haupt', 'Hauptknopf', '#v-haushalt .primary', { pad: 10 });
  /* Planer: Liste */
  await sub('routinen');
  await teil('liste', 'Liste', '#v-routinen .entries', { pad: 8, hoch: 170 });
  /* Blätter */
  await sub('gewicht'); await p.click('#v-gewicht [data-w="add"]').catch(() => 0); await kurz(500);
  await teil('blatt', 'Blatt', 'dialog[open]', { fest: true, pad: 8, hoch: 142 });
  await teil('feld', 'Eingabefeld', 'dialog[open] input:not([type="hidden"])', { fest: true, pad: 10 });
  await teil('kreuz', 'Schließen', 'dialog[open] .x', { fest: true, pad: 12 });
  await zu();
  await sub('heute'); await p.click('#gear'); await kurz(500);
  await teil('einst', 'Liste im Blatt', 'dialog[open] .entries', { pad: 8, hoch: 170 });
  await teil('rot', 'Roter Nebenknopf', 'dialog[open] .ghost.danger', { pad: 10 });
  await zu();
  await sub('routinen'); await p.click('#v-routinen [data-n="newnote"]').catch(() => 0); await kurz(500);
  await teil('textfeld', 'Textfeld', 'dialog[open] textarea', { fest: true, pad: 10 });
  await zu();
  /* laufendes Training: Reiter der Übung, Satzfelder, Menü, Hinweis */
  await sub('training', 'kraft'); await p.click('#v-training .rows.one .row, #v-training [data-k="start"]').catch(() => 0); await kurz(600);
  await teil('uebreiter', 'Reiter der Übung', '#lsheet .lx-tabs', { fest: true, pad: 8 });
  await teil('satz', 'Satzzeile', '#lsheet .lt-r', { fest: true, pad: 6 });
  await p.click('#l-items [data-la="menu"]').catch(() => 0); await kurz(500);
  await teil('menue', 'Menü', '.lx-pm', { fest: true, pad: 14 });
  await zu(); await sub('heute');
  await p.evaluate(() => { const t = document.querySelector('#toast'); t.querySelector('span').textContent = 'Eintrag gelöscht'; t.hidden = false; }); await kurz(900);
  await teil('hinweis', 'Hinweis', '#toast', { fest: true, pad: 14 });
  fs.writeFileSync(AUS + 'muster.json', JSON.stringify(liste, null, 1));
  console.log(liste.length, 'Teile', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
