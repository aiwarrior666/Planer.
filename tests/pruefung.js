// Funde der Prüfung durch ChatGPT (19.12., sein PDF; am Code nachgeprüft): Speichern, das scheitert, darf nichts bestätigen; Einlesen ganz oder gar nicht;
// Plus/Minus beim Gewicht mit zwei Stellen; Kraft im Fortschritt in Prozent; Satz der Erholung mit derselben Grenze wie der Punkt; Kachel Training öffnet die zuletzt
// gelaufene Art; „mäßig erholt“ hell lesbar. Jeder Teil hat einen Gegenfall, in dem sich nichts ändern darf.
const fs = require('fs'), os = require('os'), path = require('path');
const { APP, oeffnen, text, bereich, gespeichert, pruefer, lauf, tag } = require('./lib');

/* Kopie der App mit window.__ev (eval im Script) wie in tests/ebenen.js */
const KOPIE = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-pruef-')), 'index.html');
{ let s = fs.readFileSync(APP.replace('file://', ''), 'utf8'); const i = s.lastIndexOf('})();'); fs.writeFileSync(KOPIE, s.slice(0, i) + 'window.__ev = s => eval(s);\n' + s.slice(i)); }
/* iPhone-Hülle nachgestellt; window.__voll = true lässt jedes Schreiben von takt.v1 scheitern (wie ein voller Speicher), window.__rest = n erst nach n gelungenen */
const huelle = () => {
  window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } };
  const set = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) {
    if (k === 'takt.v1' && (window.__voll || (typeof window.__rest === 'number' && window.__rest-- <= 0))) throw new Error('QuotaExceededError');
    return set.call(this, k, v);
  };
};
/* Testdaten brauchen alle Gruppen, sonst liest die App den Stand nicht */
const voll = d => Object.assign({ S: { routines: [], running: null }, LY: {}, W: {}, MF: {}, MY: {}, T: {}, K: {}, N: { folders: {}, tasks: {}, notes: {} } }, d);
const notizen = d => Object.values((d.N || {}).notes || {}).filter(Boolean).map(n => n.x);

lauf(async () => {
  const P = pruefer('Prüfung von außen');

  /* 1. Eingang (Widget, Kurzbefehl): Scheitert das Speichern, bestätigt die App nichts; die iPhone-App schickt den Auftrag wieder, dann steht die Notiz genau einmal da */
  { const o = await oeffnen({ skript: huelle, daten: voll({ N: { folders: {}, tasks: {}, notes: { alt: { x: 'Alte Notiz', f: '', c: 1, m: 1 } } } }) }), p = o.page;
    const auftrag = [{ id: 'n-milch', art: 'notiz', x: 'Milch kaufen', t: Date.now() - 1000 }];
    await p.evaluate(() => { window.__voll = true; });
    const ids1 = await p.evaluate(l => window.TrackHuelle.eingang(l), auftrag);
    P.ok('Speicher voll: Eingang bestätigt nichts (iPhone-App behält den Auftrag)', Array.isArray(ids1) && ids1.length === 0, JSON.stringify(ids1));
    await p.evaluate(() => { window.__voll = false; });
    const ids2 = await p.evaluate(l => window.TrackHuelle.eingang(l), auftrag);
    P.ok('… derselbe Auftrag noch einmal: jetzt bestätigt', JSON.stringify(ids2) === '["n-milch"]', JSON.stringify(ids2));
    await p.reload(); await p.waitForTimeout(300);
    const l = notizen(await gespeichert(p));
    P.ok('… nach dem Neustart steht die Notiz genau einmal da, die alte bleibt', l.filter(x => x === 'Milch kaufen').length === 1 && l.includes('Alte Notiz'), JSON.stringify(l));
    const ids3 = await p.evaluate(l => window.TrackHuelle.eingang(l), auftrag);
    P.ok('Gegenfall: ein schon übernommener Auftrag kommt noch einmal: bestätigt, keine Kopie', JSON.stringify(ids3) === '["n-milch"]' && notizen(await gespeichert(p)).filter(x => x === 'Milch kaufen').length === 1);
    /* Gegenfall ohne Fehler: eine Ausgabe wie bisher sofort übernommen und bestätigt */
    const ids4 = await p.evaluate(() => window.TrackHuelle.eingang([{ id: 'a-1', art: 'ausgabe', a: 450, n: 'Bäcker', t: Date.now() - 500 }]));
    const d = await gespeichert(p), tx = Object.values(d.MY || {}).map(y => (y.tx || {})['a-1']).find(Boolean);
    P.ok('Gegenfall: Ausgabe ohne Speicherfehler sofort übernommen und bestätigt', JSON.stringify(ids4) === '["a-1"]' && tx && tx.a === 450, JSON.stringify(ids4));
    P.ok('keine Seitenfehler (Eingang)', !o.fehler.length, o.fehler.join(' | '));
    await o.browser.close(); }

  /* 2. Sicherung einlesen: scheitert ein Speichern mittendrin, bleibt der Stand von vorher (auch nach dem Neustart) und die Meldung sagt es */
  { const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-sich-')), 'sicherung.json');
    fs.writeFileSync(datei, JSON.stringify({ app: 'takt', exported: new Date().toISOString(), W: { entries: { [tag(2)]: 79.5, [tag(1)]: 79.4 } },
      N: { notes: { neu1: { x: 'Aus der Sicherung', f: '', c: 2, m: 2 } } }, K: { ex: { e1: { n: 'Kniebeuge' } }, log: {}, plans: {} } }));
    const o = await oeffnen({ skript: huelle, url: 'file://' + KOPIE, daten: voll({ W: { entries: { [tag(3)]: 81 } }, N: { folders: {}, tasks: {}, notes: { alt: { x: 'Alte Notiz', f: '', c: 1, m: 1 } } } }) }), p = o.page;
    const vorher = JSON.stringify(await gespeichert(p));
    await p.evaluate(() => { window.__voll = true; });   // Speicher voll: bis v305 lag nach dem Neustart ein halber Stand da, wenn ein späteres Speichern scheiterte (jetzt nur ein Speichern)
    await p.setInputFiles('#bk-file', datei); await p.waitForTimeout(500);
    await p.evaluate(() => { window.__voll = false; });
    const msg = await p.evaluate(() => window.__ev('bkMsg'));
    P.ok('Speicher voll beim Einlesen: Meldung sagt es, nicht „eingelesen“', /ging nicht/.test(msg) && !/eingelesen/.test(msg), msg);
    await p.reload(); await p.waitForTimeout(300);
    { const d = await gespeichert(p), v = JSON.parse(vorher);
      P.ok('… nach dem Neustart gilt der Stand von vorher, kein halbes Einlesen (Gewichte, Notizen, Übungen wie vorher)', JSON.stringify(d.W) === JSON.stringify(v.W) && JSON.stringify(d.N.notes) === JSON.stringify(v.N.notes) && JSON.stringify((d.K || {}).ex || {}) === JSON.stringify((v.K || {}).ex || {}), JSON.stringify([d.W, notizen(d)])); }
    /* Gegenfall: ohne Fehler wie bisher eingelesen */
    await p.setInputFiles('#bk-file', datei); await p.waitForTimeout(500);
    const msg2 = await p.evaluate(() => window.__ev('bkMsg')), d2 = await gespeichert(p);
    P.ok('Gegenfall: ohne Fehler eingelesen, Gewichte und Notiz der Datei da, Altes bleibt', /^Sicherung eingelesen/.test(msg2) && d2.W.entries[tag(1)] === 79.4 && d2.W.entries[tag(3)] === 81
      && notizen(d2).includes('Aus der Sicherung') && notizen(d2).includes('Alte Notiz'), msg2);
    P.ok('keine Seitenfehler (Einlesen)', !o.fehler.length, o.fehler.join(' | '));
    await o.browser.close(); }

  /* 3. Plus/Minus im Gewichtsblatt behalten zwei Stellen (Waage: 80,94) */
  { const o = await oeffnen({ daten: voll({ W: { entries: { [tag(0)]: 80.94 } } }) }), p = o.page;
    await bereich(p, 'gewicht'); await p.evaluate(() => { const b = document.querySelector('#v-gewicht .subtabs [data-v="gewicht"]'); if (b) b.click(); });
    await p.waitForTimeout(200); await p.click('#v-gewicht [data-w="add"]'); await p.waitForTimeout(200);
    const v0 = await p.inputValue('#w-val'); await p.click('#w-inc'); const v1 = await p.inputValue('#w-val'); await p.click('#w-dec'); const v2 = await p.inputValue('#w-val');
    P.ok('Gewicht 80,94: Plus 81,04, Minus wieder 80,94 (bis v305: 81,0 und 80,9)', v0 === '80,94' && v1 === '81,04' && v2 === '80,94', [v0, v1, v2].join(' → '));
    await p.fill('#w-val', '80,5'); await p.click('#w-inc'); const v3 = await p.inputValue('#w-val');
    P.ok('Gegenfall: 80,5 und Plus gibt 80,6', v3 === '80,6', v3);
    await o.browser.close(); }

  /* 4.–5. Rechnungen über __ev: Kraft im Fortschritt als Veränderung in Prozent; Satz der Erholung ab derselben Grenze wie Punkt und Farbe (2 Breiten) */
  { const o = await oeffnen({ url: 'file://' + KOPIE }), p = o.page;
    await p.evaluate(() => window.__ev("kKraftReihe = () => [{ d: '2026-12-01', v: 0 }, { d: '2026-12-10', v: 0.1 }]"));   // Kraft braucht sonst Einheiten
    const dv = await p.evaluate(() => window.__ev("fWerte().find(q => q.k === 'gym').dv(105.1, 123.1)"));
    P.ok('Kraft von +5,1 % auf +23,1 %: Veränderung +17,1 % (bis v305: +18,0 % für 18 Prozentpunkte)', dv === '+17,1 %', dv);
    const dv0 = await p.evaluate(() => window.__ev("fWerte().find(q => q.k === 'gym').dv(100, 110)"));
    P.ok('Gegenfall: vom Einstieg (100) auf +10 %: +10,0 %', dv0 === '+10,0 %', dv0);
    const satz = r => p.evaluate(x => window.__ev('erWarum(' + JSON.stringify(x) + ')'), { p: 70, teile: [{ q: { n: 'HRV', r: 1 }, roh: r }, { q: { n: 'Atmung', r: -1 }, roh: 1.5 }] });
    const s15 = await satz(1.5), s25 = await satz(2.5);
    P.ok('Erholung: HRV 1,5 Breiten über dem Schnitt (Punkt noch im Bereich): „Alles wie sonst“', s15 === 'Alles wie sonst · bereit für hartes Training', s15);
    P.ok('Gegenfall: 2,5 Breiten (Punkt außerhalb): „HRV besser als sonst“', s25 === 'HRV besser als sonst · bereit für hartes Training', s25);
    await o.browser.close(); }

  /* 6. Kachel Training auf Heute öffnet die Art, die zuletzt lief */
  for (const [name, daten, soll] of [
    ['nur Gym diese Woche', voll({ K: { ex: { e1: { n: 'Bank' } }, plans: {}, log: { [tag(0)]: { e1: [[80, 8]] } } }, T: { runs: { r1: { d: tag(20), m: 5000, s: 1800, a: 'z2' } } } }), 'kraft'],
    ['Gegenfall: Lauf nach dem Gym', voll({ K: { ex: { e1: { n: 'Bank' } }, plans: {}, log: { [tag(2)]: { e1: [[80, 8]] } } }, T: { runs: { r1: { d: tag(0), m: 5000, s: 1800, a: 'z2' } } } }), 'cardio']]) {
    const o = await oeffnen({ daten }), p = o.page;
    await bereich(p, 'heute'); await p.click('#v-heute .hk-training'); await p.waitForTimeout(300);
    const sub = await p.evaluate(() => { const b = document.querySelector('#v-training .subtabs [aria-pressed="true"]'); return b ? b.dataset.v : ''; });
    P.ok('Kachel Training, ' + name + ': öffnet ' + (soll === 'kraft' ? 'Gym' : 'Cardio'), sub === soll, sub);
    await o.browser.close(); }

  /* 7. „mäßig erholt“: hell mindestens 4,5:1 auf Weiß, dunkel bleibt das helle Orange */
  for (const hell of [true, false]) {
    const o = await oeffnen({ hell }), p = o.page;
    const farbe = await p.evaluate(() => { document.body.insertAdjacentHTML('beforeend', '<div class="er er-s1" id="__er"><span class="er-k"><span>Erholung</span><span>mäßig erholt</span></span></div>');
      const c = getComputedStyle(document.querySelector('#__er .er-k span:last-child')).color; document.querySelector('#__er').remove(); return c; });
    const rgb = (farbe.match(/[\d.]+/g) || []).slice(0, 3).map(Number).map(v => /^color\(/.test(farbe) ? v * 255 : v), lum = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const L = 0.2126 * lum(rgb[0]) + 0.7152 * lum(rgb[1]) + 0.0722 * lum(rgb[2]), kontrast = hell ? 1.05 / (L + 0.05) : (L + 0.05) / 0.05;
    P.ok('„mäßig erholt“ ' + (hell ? 'hell auf Weiß mindestens 4,5:1 (bis v305 rund 2,9:1)' : 'Gegenfall dunkel: unverändert hell (gegen Schwarz über 7:1)'), hell ? kontrast >= 4.5 : kontrast >= 7, farbe + ' · ' + kontrast.toFixed(2) + ':1');
    await o.browser.close(); }
  await P.ende();
});
