// Anleitung im Blatt der Übung (G4, 16.12.): Texte je Katalogübung, Figur mit Muskeln, Umschalter „Verlauf | Anleitung“. Nur erfundene Daten.
const fs = require('fs'), path = require('path');
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, blaetterZu } = require('./lib');

const daten = () => {
  const K = { ex: { b: { n: 'Bankdrücken', c: 'bankdruecken', st: 2.5 }, q: { n: 'Kniebeuge', c: 'kniebeuge', st: 2.5 }, x: { n: 'Eigene Übung', st: 2.5 }, y: { n: 'Noch eine eigene', st: 2.5 } }, log: {}, meta: {}, live: null,
    plans: { p1: { n: 'Probe', o: 1, items: [{ id: 'b', sets: 2 }, { id: 'q', sets: 2 }, { id: 'x', sets: 2 }, { id: 'y', sets: 2 }] } } };
  [[9, 60, 10], [5, 60, 11], [2, 60, 12]].forEach(([n, w, r]) => { const d = tag(n); K.log[d] = { b: [[w, r], [w, r - 1]], x: [[20, r], [20, r - 1]] }; K.meta[d] = { dur: 3000, plan: 'p1' }; });
  return { S: { routines: [], running: null }, LY: {}, K };
};

lauf(async () => {
  const P = pruefer('Anleitung');

  /* 1. Die Texte und die Figur, gelesen aus der Datei: jede Katalogübung hat genau eine Zeile; ein bis zwei Sätze Vorbereitung, zwei bis vier Ausführung; kurze, ganze Sätze ohne HTML.
        Jeder Muskel, den der Katalog nennt, hat in der Figur mindestens eine Fläche, und die Figur kennt keinen Muskel, den der Katalog nicht kennt. */
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const block = id => { const a = html.indexOf('id="' + id + '"'), b = html.indexOf('</script>', a); return html.slice(html.indexOf('>', a) + 1, b).split('\n').map(z => z.trim()).filter(z => z && z[0] !== '#'); };
  const kat = block('katalog').map(z => z.split('|')), txt = block('katalog-text').map(z => z.split('|'));
  const ids = kat.map(f => f[0]), tids = txt.map(f => f[0]);
  P.ok('Texte: je Katalogübung genau eine Zeile (' + ids.length + ')', ids.length > 500 && tids.length === ids.length && new Set(tids).size === tids.length && ids.every(i => tids.indexOf(i) >= 0), ids.length + ' / ' + tids.length);
  const schlecht = txt.filter(f => { if (f.length !== 3) return true; const v = f[1].split(';'), a = f[2].split(';');
    return v.length < 1 || v.length > 2 || a.length < 2 || a.length > 4 || v.concat(a).some(s => s.length < 15 || s.length > 110 || !/[.!]$/.test(s) || /[<>&]/.test(s) || s !== s.trim()); });
  P.ok('Texte: 1–2 Sätze Vorbereitung, 2–4 Ausführung, jeder 15–110 Zeichen mit Punkt, ohne HTML', !schlecht.length, schlecht.slice(0, 3).map(f => f[0]).join());
  const fa = html.indexOf('const FIG = {'), fig = html.slice(fa, html.indexOf('\n};', fa)), seite = n => { const a = fig.indexOf('\n  ' + n + ': ['), b = fig.indexOf('\n  ]', a); return [...fig.slice(a, b).matchAll(/\['([a-z_]*)', '[ep]'/g)].map(m => m[1]).filter(Boolean); };
  const vorn = seite('v'), hinten = seite('h'), inFig = new Set(vorn.concat(hinten)), imKat = new Set(); kat.forEach(f => f[3].split(',').concat(f[4].split(',')).filter(Boolean).forEach(m => imKat.add(m)));
  P.ok('Figur: jeder Muskel des Katalogs hat eine Fläche (' + imKat.size + '), keine Fläche ohne Muskel im Katalog', imKat.size >= 15 && [...imKat].every(m => inFig.has(m)) && [...inFig].every(m => imKat.has(m)), [...imKat].filter(m => !inFig.has(m)).join() + ' | ' + [...inFig].filter(m => !imKat.has(m)).join());
  P.ok('Figur: vorn Brust, Bauch, Quadrizeps; hinten Latissimus, Gesäß, Beinbeuger', ['brust', 'bauch', 'quadrizeps', 'bizeps'].every(m => vorn.indexOf(m) >= 0) && ['lat', 'gesaess', 'beinbeuger', 'trizeps'].every(m => hinten.indexOf(m) >= 0), vorn.join() + ' | ' + hinten.join());

  /* 2. Das Blatt der Übung */
  for (const breite of [390, 320]) {
    const o = await oeffnen({ daten: daten(), breite, hell: breite === 320 }), p = o.page, B = ' (' + breite + ' px' + (breite === 320 ? ', hell' : '') + ')';
    const auf = async id => { await blaetterZu(p); await bereich(p, 'training'); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60);
      await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(220); };
    const tabs = () => p.$$eval('#x-stats .x-tab [data-x="tab"]', l => l.map(b => b.textContent + ':' + b.getAttribute('aria-pressed')).join(' '));
    const stand = () => p.evaluate(() => localStorage.getItem('takt.v1'));
    await auf('b'); const s0 = await stand();
    P.ok('mit Katalog und Verlauf: „Verlauf | Anleitung“, zuerst der Verlauf' + B, (await tabs()) === 'Verlauf:true Anleitung:false' && !!(await p.$('#x-stats .figs')) && !(await p.$('#x-kat svg.mf')), await tabs());
    await p.click('#x-stats [data-x="tab"][data-v="a"]'); await p.waitForTimeout(120);
    const an = await p.evaluate(() => { const d = document.querySelector('#xsheet'), k = document.querySelector('#x-kat'), f = [...k.querySelectorAll('svg.mf')].map(s => s.getBoundingClientRect()), c = k.querySelector('.xk').getBoundingClientRect();
      return { figs: f.length, drin: f.every(r => r.left >= c.left && r.right <= c.right && r.width > 40 && r.height > 100), quer: d.scrollWidth <= d.clientWidth + 1, oben: d.scrollTop, v: k.querySelectorAll('ul.xa-l li').length, a: k.querySelectorAll('ol.xa-l li').length,
        titel: [...k.querySelectorAll('h2.sec')].map(h => h.textContent).join(), schrift: parseFloat(getComputedStyle(k.querySelector('.xa-l li')).fontSize), rand: [...k.querySelectorAll('.xa-l li')].every(l => l.getBoundingClientRect().right <= c.right + 1) }; });
    P.ok('Anleitung: zwei Figuren in der Karte, Vorbereitung (2) und Ausführung (3), nichts ragt seitlich hinaus, Blatt steht oben' + B, an.figs === 2 && an.drin && an.quer && an.oben === 0 && an.v === 2 && an.a === 3 && an.titel === 'Vorbereitung,Ausführung' && an.schrift >= 15 && an.rand, JSON.stringify(an));
    P.ok('… die Kennzahlen und Einheiten sind in der Anleitung weg, gespeichert wird nichts' + B, !(await p.$('#x-stats .figs')) && !(await p.$('#x-recap .lastx')) && (await stand()) === s0);
    await auf('b');
    P.ok('neu geöffnet: wieder der Verlauf' + B, (await tabs()) === 'Verlauf:true Anleitung:false', await tabs());
    await auf('q');
    const q = await p.$$eval('#x-kat svg.mf', l => l.map(f => f.querySelectorAll('.m1').length).join('/'));
    P.ok('mit Katalog, ohne Einheit: gleich die Anleitung, kein Umschalter; Kniebeuge färbt vorn (Quadrizeps) und hinten (Gesäß)' + B, (await tabs()) === '' && /^[1-9]\d*\/[1-9]\d*$/.test(q) && (await p.$$('#x-kat ol.xa-l li')).length >= 2 && await p.isVisible('#xs-mehr'), q);
    await auf('x');
    P.ok('eigene Übung ohne Katalog: nur der Verlauf wie bisher, kein Umschalter, keine Figur' + B, (await tabs()) === '' && !!(await p.$('#x-stats .figs')) && !(await p.$('#xsheet svg.mf')) && !!(await p.$('#x-recap .lastx')));
    await auf('y');
    P.ok('eigene Übung ohne Katalog und ohne Einheit: „Noch keine Einheit.“' + B, (await tabs()) === '' && (await text(p, '#x-kat')) === 'Noch keine Einheit.' && !(await p.$('#xsheet svg.mf')), await text(p, '#x-kat'));
    /* Im laufenden Training: Tipp auf „Letztes Mal“ öffnet dasselbe Blatt zum Ansehen, mit Umschalter */
    await blaetterZu(p); await bereich(p, 'training'); await p.click('#v-training [data-k="start"]'); await p.waitForTimeout(300);
    const lm = await p.$('#l-items [data-la="hist"], #l-items .lastx, #l-items [data-la="x"]');
    if (lm) { await lm.click(); await p.waitForTimeout(250); }
    const offen = await p.evaluate(() => document.querySelector('#xsheet').open);
    if (offen) { await p.click('#x-stats [data-x="tab"][data-v="a"]'); await p.waitForTimeout(100);
      P.ok('im laufenden Training (Letztes Mal): Anleitung lässt sich ansehen, ohne „…“' + B, (await p.$$('#x-kat svg.mf')).length === 2 && !(await p.isVisible('#xs-mehr'))); }
    P.ok('keine Seitenfehler' + B, !o.fehler.length, o.fehler.join(' | '));
    await o.browser.close();
  }
  await P.ende(null, []);
});
