// Pause im Training einstellen (17.12., sein Wort: „Klick auf die Pausenzahl und man kann die einstellen, bei großen / kleinen Übungen wie lange“; seine Wahl C).
// Nur erfundene Daten, feste Uhr: Freitag, 20.11.2026, 12 Uhr. Die iPhone-Hülle ist nachgestellt (Nachrichten landen in window.__post).
/* Von Hand festgelegt:
   Übungen: Kniebeuge (Katalog, Grundübung → groß), Seitheben Kurzhantel (Katalog, Isolation → klein), Mein Gerät (ohne Katalog → groß).
   Stand von früher: E.pz 90, sonst nichts → beide Gruppen 1:30 (wie bisher eine Zeit für alle), gespeichert bleibt nur pz, bis er etwas ändert.
   Groß zweimal „+“ (je 15 s): 1:30 → 2:00, gespeichert pz 120 und pzk 90 (klein bleibt, wo es war).
   Klein viermal „−“: 1:15, 1:00, 0:45, 0:30; das fünfte Mal: Aus (pzk 0), „−“ gesperrt; „+“ aus „Aus“: 1:30; zweimal „−“: 1:00 (pzk 60).
   Nur Kniebeuge: „wie groß“; „+“ → 2:15 (K.ex.a.pz 135); „−“ → 2:00 = Gruppe → wieder „wie groß“, pz gelöscht; „−“ → 1:45 (105).
   Im Training: Satz Kniebeuge abgehakt → Mitteilung in 105 s; Seitheben → 60 s; Mein Gerät → 120 s. Kniebeuge: nach 103 s nicht grün, nach 107 s grün.
   „Melden“ aus: E.pzm 0, die geplante Mitteilung wird gestrichen (sek 0), die Zahl wird weiter grün; wieder an: pzm fehlt.
   Einstellungen → Gym: dieselben Zeilen ohne „Nur …“; „+“ bei klein: 1:15 (pzk 75). */
const fs = require('fs'), os = require('os'), path = require('path');
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, blaetterZu, zahlWahl, einstellungen, einstSeite } = require('./lib');

const UHR = new Date(2026, 10, 20, 12);
const hStub = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const daten = (E, live) => ({ S: { routines: [], running: null }, LY: {}, E: E || { pz: 90 }, K: {
  ex: { a: { n: 'Kniebeuge' }, b: { n: 'Seitheben Kurzhantel' }, c: { n: 'Mein Gerät' } }, live: live || null, log: {}, meta: {},
  plans: { p: { n: 'Ganzkörper', o: 1, items: [{ id: 'a', sets: 2 }, { id: 'b', sets: 2 }, { id: 'c', sets: 1 }] } } } });
const gym = async p => { await bereich(p, 'training'); await p.waitForTimeout(150); if (await p.$('#v-training .subtabs [data-v="kraft"]')) { await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(100); } };
const start = async p => { await gym(p); await blaetterZu(p); await p.click('#v-training [data-k="start"]'); await p.waitForTimeout(250); };
const werte = (p, wo) => p.evaluate(w => [...document.querySelectorAll(w + ' .pz-st>b')].map(b => b.textContent).join(' | '), wo || '#pz-body');
const namen = (p, wo) => p.evaluate(w => [...document.querySelectorAll(w + ' .pz-z .l b')].map(b => b.textContent).join(' | '), wo || '#pz-body');
const tipp = async (p, was, v, n, wo) => { for (let i = 0; i < (n || 1); i++) { await p.click((wo || '#pz-body') + ' [data-pz="' + was + '"]' + (v ? '[data-v="' + v + '"]' : '')); await p.waitForTimeout(50); } };
const pausen = p => p.evaluate(() => window.__post.filter(m => m.art === 'pause'));
const gruen = p => p.evaluate(() => document.querySelector('#l-rest').classList.contains('um'));
const satz = async (p, w, r) => { await zahlWahl(p, '#l-w', w); await zahlWahl(p, '#l-r', r); await p.click('#l-items .chk'); await p.waitForTimeout(500); };

lauf(async () => {
  const P = pruefer('Pause einstellen'), fehler = [];
  const o = await oeffnen({ daten: daten(), uhr: UHR, skript: hStub }), p = o.page;
  const vor = async ms => { await p.clock.fastForward(ms); await p.waitForTimeout(60); };

  /* 1. Die Pausenzahl ist ein Knopf und öffnet das Blatt; ein Stand von früher zeigt beide Gruppen mit der alten Zeit */
  await start(p);
  const knopf = await p.evaluate(() => { const k = document.querySelector('#l-rest'), r = k.getBoundingClientRect(); return { tag: k.tagName, typ: k.type, hoch: Math.round(r.height), breit: Math.round(r.width), frei: document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2).closest('button') === k, name: k.getAttribute('aria-label') }; });
  P.ok('Pausenzahl: ein Knopf (kein Absenden), mindestens 44 × 44 px, liegt frei', knopf.tag === 'BUTTON' && knopf.typ === 'button' && knopf.hoch >= 44 && knopf.breit >= 44 && knopf.frei && knopf.name === 'Pause, einstellen', JSON.stringify(knopf));
  await p.click('#l-rest'); await p.waitForTimeout(300);
  P.ok('Tipp öffnet das Blatt „Pause“ über dem Training', await p.evaluate(() => document.querySelector('#pzsheet').open && document.querySelector('#lsheet').open && document.querySelector('#pz-title').textContent === 'Pause'));
  P.ok('Zeilen: große, kleine, nur diese Übung, Melden (iPhone-App)', (await namen(p)) === 'Große Übungen | Kleine Übungen | Nur Kniebeuge | Melden', await namen(p));
  const unter = await p.evaluate(() => [...document.querySelectorAll('#pz-body .pz-z .l small')].map(b => b.textContent).join(' | '));
  P.ok('darunter seine Übungen je Gruppe: Katalog-Grundübung und Übung ohne Katalog groß, Isolation klein', unter === 'Kniebeuge, Mein Gerät | Seitheben Kurzhantel | eigene Zeit für diese Übung | Mitteilung, wenn die Pause um ist', unter);
  P.ok('Stand von früher (nur pz 90): beide Gruppen 1:30, die Übung „wie groß“; gespeichert bleibt nur pz', (await werte(p)) === '1:30 | 1:30 | wie groß' && (e => e.pz === 90 && !('pzk' in e) && !('pzm' in e))((await gespeichert(p)).E), (await werte(p)) + ' ' + JSON.stringify((await gespeichert(p)).E));

  /* 2. Große Übungen */
  await tipp(p, 'g', 1, 2);
  let s = await gespeichert(p);
  P.ok('groß zweimal „+“: 2:00, gespeichert pz 120 und pzk 90 (klein bleibt bei 1:30)', (await werte(p)) === '2:00 | 1:30 | wie groß' && s.E.pz === 120 && s.E.pzk === 90, (await werte(p)) + ' ' + JSON.stringify(s.E));
  const fokus = await p.evaluate(() => { const a = document.activeElement; return a ? (a.dataset.pz || '') + (a.dataset.v || '') : ''; });
  P.ok('nach dem Tipp bleibt der Fokus auf dem Knopf', fokus === 'g1', fokus);

  /* 3. Kleine Übungen bis „Aus“ und zurück */
  await tipp(p, 'k', -1, 4); const k30 = await werte(p), s30 = (await gespeichert(p)).E.pzk;
  await tipp(p, 'k', -1); const kAus = await werte(p); s = await gespeichert(p);
  const gesperrt = await p.evaluate(() => document.querySelector('#pz-body [data-pz="k"][data-v="-1"]').disabled && !document.querySelector('#pz-body [data-pz="k"][data-v="1"]').disabled);
  P.ok('klein viermal „−“: 0:30 (pzk 30); noch einmal: Aus (pzk 0), „−“ gesperrt, groß unverändert', k30 === '2:00 | 0:30 | wie groß' && s30 === 30 && kAus === '2:00 | Aus | wie groß' && s.E.pzk === 0 && s.E.pz === 120 && gesperrt, [k30, s30, kAus, JSON.stringify(s.E), gesperrt].join(' · '));
  await tipp(p, 'k', 1); const kStd = await werte(p); await tipp(p, 'k', -1, 2);
  P.ok('„+“ aus „Aus“: 1:30; zweimal „−“: 1:00 (pzk 60)', kStd === '2:00 | 1:30 | wie groß' && (await werte(p)) === '2:00 | 1:00 | wie groß' && (await gespeichert(p)).E.pzk === 60, kStd + ' → ' + await werte(p));

  /* 4. Eigene Zeit der Übung */
  await tipp(p, 'x', 1); const x1 = await werte(p), sx1 = (await gespeichert(p)).K.ex.a.pz;
  await tipp(p, 'x', -1); const x2 = await werte(p), sx2 = (await gespeichert(p)).K.ex.a.pz;
  await tipp(p, 'x', -1); s = await gespeichert(p);
  P.ok('nur Kniebeuge: „+“ 2:15 (135); „−“ = Gruppe → wieder „wie groß“, nichts gespeichert; „−“ 1:45 (105)', x1 === '2:00 | 1:00 | 2:15' && sx1 === 135 && x2 === '2:00 | 1:00 | wie groß' && sx2 == null && (await werte(p)) === '2:00 | 1:00 | 1:45' && s.K.ex.a.pz === 105,
    [x1, sx1, x2, sx2, await werte(p), s.K.ex.a.pz].join(' · '));
  P.ok('die anderen Übungen und die Gruppen bleiben, wie sie sind', s.K.ex.b.pz == null && s.K.ex.c.pz == null && s.E.pz === 120 && s.E.pzk === 60 && s.K.ex.a.n === 'Kniebeuge', JSON.stringify([s.K.ex, s.E]));
  P.ok('noch keine Mitteilung geplant (kein Satz abgehakt)', (await pausen(p)).filter(m => m.sek > 0).length === 0, JSON.stringify(await pausen(p)));
  await p.click('#pz-zu'); await p.waitForTimeout(250);
  P.ok('Kreuz schließt das Blatt, das Training bleibt offen', await p.evaluate(() => !document.querySelector('#pzsheet').open && document.querySelector('#lsheet').open));

  /* 5. Im Training gilt die Zeit der Übung des abgehakten Satzes */
  await satz(p, '60', '8');
  const m1 = (await pausen(p)).pop(); s = await gespeichert(p);
  P.ok('Kniebeuge abgehakt: Mitteilung in 105 s (eigene Zeit), die Übung steht im laufenden Training', m1 && m1.sek === 105 && m1.text === 'Kniebeuge · Satz 2 von 2' && s.K.live.lx === 'a', JSON.stringify(m1) + ' ' + s.K.live.lx);
  await vor(102000); const g1 = await gruen(p); await vor(5000); const g2 = await gruen(p);
  P.ok('nach gut 1:42 noch nicht grün, nach gut 1:47 grün', !g1 && g2, [g1, g2, await text(p, '#l-rest-t')].join(' '));
  await p.click('#l-tabs .lx-tab:nth-child(2)'); await p.waitForTimeout(150);
  await satz(p, '10', '12');
  const m2 = (await pausen(p)).pop();
  P.ok('Seitheben (klein) abgehakt: Mitteilung in 60 s, nicht mehr grün', m2 && m2.sek === 60 && !(await gruen(p)) && (await gespeichert(p)).K.live.lx === 'b', JSON.stringify(m2));
  await vor(58000); const g3 = await gruen(p); await vor(4000); const g4 = await gruen(p);
  P.ok('klein: nach 0:58 nicht grün, nach 1:02 grün', !g3 && g4, [g3, g4].join(' '));
  await p.click('#l-tabs .lx-tab:nth-child(3)'); await p.waitForTimeout(150);
  await satz(p, '20', '10');
  const m3 = (await pausen(p)).pop();
  P.ok('Mein Gerät (ohne Katalog → groß) abgehakt: Mitteilung in 120 s', m3 && m3.sek === 120, JSON.stringify(m3));

  /* 6. Melden aus und wieder an */
  await p.click('#l-rest'); await p.waitForTimeout(300);
  P.ok('Blatt aus dieser Übung: „Nur Mein Gerät“, wie groß', (await namen(p)) === 'Große Übungen | Kleine Übungen | Nur Mein Gerät | Melden' && (await werte(p)) === '2:00 | 1:00 | wie groß', (await namen(p)) + ' # ' + await werte(p));
  await tipp(p, 'm');
  const m4 = (await pausen(p)).pop(); s = await gespeichert(p);
  P.ok('„Melden“ aus: gespeichert pzm 0, die geplante Mitteilung ist gestrichen (sek 0), der Schalter steht auf aus', s.E.pzm === 0 && m4 && m4.sek === 0 && (await p.getAttribute('#pz-body [data-pz="m"]', 'aria-checked')) === 'false', JSON.stringify(m4) + ' ' + JSON.stringify(s.E));
  await p.click('#pz-zu'); await p.waitForTimeout(250);
  await vor(122000);
  P.ok('ohne Melden wird die Zahl trotzdem grün (2:00 um)', await gruen(p), await text(p, '#l-rest-t'));
  const nVor = (await pausen(p)).length;
  await p.click('#l-tabs .lx-tab:nth-child(2)'); await p.waitForTimeout(150); await satz(p, '10', '12');
  P.ok('ohne Melden: der nächste Satz plant keine Mitteilung', (await pausen(p)).length === nVor, JSON.stringify((await pausen(p)).slice(nVor)));
  await p.click('#l-rest'); await p.waitForTimeout(300); await tipp(p, 'm'); await p.waitForTimeout(400);
  const m5 = (await pausen(p)).pop(); s = await gespeichert(p);
  P.ok('„Melden“ wieder an: pzm fehlt, die laufende Pause (Seitheben, 60 s) wird wieder gemeldet', s.E.pzm == null && m5 && m5.sek > 50 && m5.sek <= 60, JSON.stringify(m5) + ' ' + JSON.stringify(s.E));
  await p.click('#pz-zu'); await p.waitForTimeout(250);
  await p.click('#l-save'); await p.waitForTimeout(300); await p.click('#rs-ok'); await p.waitForTimeout(500);
  const m6 = (await pausen(p)).pop(); s = await gespeichert(p);
  P.ok('Training beendet: Mitteilung gestrichen; die Sätze sind gespeichert, die Pause steht nicht bei der Einheit', m6 && m6.sek === 0 && JSON.stringify(s.K.log['2026-11-20']) === '{"a":[[60,8]],"b":[[10,12],[10,12]],"c":[[20,10]]}' && !s.K.live, JSON.stringify(m6) + ' ' + JSON.stringify(s.K.log['2026-11-20']));

  /* 7. Einstellungen → Gym: dieselben Zeilen, ohne die Zeile der Übung; die alten festen Zeiten sind weg */
  await einstSeite(p, 'gym');
  P.ok('Einstellungen → Gym: große, kleine, Melden; keine Chips mehr', (await namen(p, '#es-pz')) === 'Große Übungen | Kleine Übungen | Melden' && (await werte(p, '#es-pz')) === '2:00 | 1:00' && (await p.$$('#es-body [data-h="pz"]')).length === 0, (await namen(p, '#es-pz')) + ' # ' + await werte(p, '#es-pz'));
  await tipp(p, 'k', 1, 1, '#es-pz');
  P.ok('dort „+“ bei klein: 1:15, gespeichert pzk 75', (await werte(p, '#es-pz')) === '2:00 | 1:15' && (await gespeichert(p)).E.pzk === 75, await werte(p, '#es-pz'));
  const flaeche = await p.evaluate(() => [...document.querySelectorAll('#es-pz .pz-st button')].map(b => { const r = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return [[-21, 0], [21, 0], [0, -21], [0, 21]].every(d => document.elementFromPoint(x + d[0], y + d[1]) === b); }).join());
  P.ok('Tippflächen: jeder Knopf − und + reicht 44 × 44 px weit, keiner überdeckt den anderen', flaeche === 'true,true,true,true', flaeche);

  /* 8. Neu laden, Sicherung speichern, getrennt einlesen */
  await p.reload(); await p.waitForTimeout(300);
  s = await gespeichert(p);
  await einstSeite(p, 'gym');
  P.ok('nach dem Neuladen: 2:00, 1:15, Kniebeuge 1:45', (await werte(p, '#es-pz')) === '2:00 | 1:15' && s.E.pz === 120 && s.E.pzk === 75 && s.K.ex.a.pz === 105, (await werte(p, '#es-pz')) + ' ' + JSON.stringify(s.E));
  /* In der iPhone-App geht die Sicherung als Nachricht an die Hülle; die Datei entsteht deshalb in einem Browser ohne Hülle mit demselben gespeicherten Stand */
  const oB = await oeffnen({ daten: s, uhr: UHR }); await einstellungen(oB.page);
  const laden = oB.page.waitForEvent('download'); await oB.page.click('#esheet .act[data-h="export"]');
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-')), 'sicherung.json'); await (await laden).saveAs(datei);
  const oC = await oeffnen({ uhr: UHR }); await oC.page.setInputFiles('#bk-file', datei); await oC.page.waitForTimeout(400);
  const sC = await gespeichert(oC.page);
  P.ok('Sicherung getrennt eingelesen: pz 120, pzk 75, Kniebeuge 105, die anderen ohne eigene Zeit', sC.E.pz === 120 && sC.E.pzk === 75 && sC.E.pzm == null && sC.K.ex.a.pz === 105 && sC.K.ex.b.pz == null && sC.K.ex.a.n === 'Kniebeuge', JSON.stringify([sC.E, sC.K.ex]));
  fehler.push(...oC.fehler); await oC.browser.close();
  fehler.push(...oB.fehler); await oB.browser.close();
  fehler.push(...o.fehler); await o.browser.close();

  /* 9. Gegenfall: Stand von früher, nichts eingestellt → wie bisher eine Zeit für alle Übungen, gespeichert unverändert */
  {
    const a = await oeffnen({ daten: daten(), uhr: UHR, skript: hStub }), q = a.page;
    await start(q); await q.click('#l-tabs .lx-tab:nth-child(2)'); await q.waitForTimeout(150); await satz(q, '10', '12');
    const m = (await pausen(q)).pop(), e = (await gespeichert(q)).E;
    P.ok('Stand von früher, nichts eingestellt: auch die kleine Übung meldet nach 90 s, E bleibt {"pz":90}', m && m.sek === 90 && e.pz === 90 && !('pzk' in e), JSON.stringify(m) + ' ' + JSON.stringify(e));
    fehler.push(...a.fehler); await a.browser.close();
  }

  /* 10. Unbrauchbare Werte werden beim Laden verworfen; ohne iPhone-App gibt es „Melden“ nicht */
  {
    const d = daten({ pz: 77, pzk: 50, pzm: 1 }); d.K.ex.a.pz = 7;
    const a = await oeffnen({ daten: d, uhr: UHR }), q = a.page;
    await start(q); await q.click('#l-rest'); await q.waitForTimeout(300);
    P.ok('77 s, 50 s und 7 s gibt es nicht: Aus, Aus, wie groß; ohne iPhone-App keine Zeile „Melden“', (await werte(q)) === 'Aus | Aus | wie groß' && (await namen(q)) === 'Große Übungen | Kleine Übungen | Nur Kniebeuge', (await werte(q)) + ' # ' + await namen(q));
    await tipp(q, 'g', 1); await tipp(q, 'x', 1);
    const e = await gespeichert(q);
    P.ok('„+“ aus „Aus“ bei groß: 3:00, klein bleibt Aus; „+“ bei der Übung: 3:15', (await werte(q)) === '3:00 | Aus | 3:15' && e.E.pz === 180 && e.E.pzk === 0 && e.K.ex.a.pz === 195, (await werte(q)) + ' ' + JSON.stringify(e.E));
    fehler.push(...a.fehler); await a.browser.close();
  }

  /* 11. Laufendes Training von früher ohne lx: Es gilt die Übung, die ansteht (Seitheben, klein, 60 s; groß wären 120 s) */
  {
    const jetzt = UHR.getTime(), live = { plan: 'p', start: jetzt - 600000, last: jetzt - 10000, date: '2026-11-20', items: [{ id: 'a', sets: [{ w: '60', r: '8', done: true }, { w: '60', r: '8', done: true }] }, { id: 'b', sets: [{ w: '10', r: '12', done: false }, { w: '', r: '', done: false }] }, { id: 'c', sets: [{ w: '', r: '', done: false }] }] };
    const a = await oeffnen({ daten: daten({ pz: 120, pzk: 60 }, live), uhr: UHR, skript: hStub }), q = a.page;
    await q.waitForTimeout(700);   // das laufende Training öffnet sich beim Start von selbst
    const m = (await pausen(q)).pop();
    P.ok('Training von früher ohne lx: Mitteilung nach den restlichen rund 50 s der kleinen Übung', m && m.sek >= 46 && m.sek <= 50, JSON.stringify(m));
    fehler.push(...a.fehler); await a.browser.close();
  }

  /* 12a. Zeit gesenkt, während die Pause läuft (Fund des Prüfers 17.12. nachts): Ist das neue Ende schon vorbei, wird die geplante Mitteilung gestrichen (sek 0),
     sonst meldet das iPhone später noch einmal „Pause vorbei“. Gegenfall: Liegt das neue Ende noch vorn, wird neu geplant, nicht gestrichen. */
  {
    const a = await oeffnen({ daten: daten({ pz: 180, pzk: 90 }), uhr: UHR, skript: hStub }), q = a.page;
    await start(q); await satz(q, 100, 8);
    await q.clock.fastForward(30000); await q.waitForTimeout(60);
    await q.click('#l-rest'); await q.waitForTimeout(300);
    await tipp(q, 'g', '-1', 1); await q.waitForTimeout(100);
    const vorn = (await pausen(q)).pop();
    P.ok('Gegenfall: nach 0:30 auf 2:45 gesenkt: neu geplant in rund 135 s, nicht gestrichen', vorn && vorn.sek >= 133 && vorn.sek <= 136, JSON.stringify(vorn));
    await q.clock.fastForward(90000); await q.waitForTimeout(60);
    await tipp(q, 'g', '-1', 5); await q.waitForTimeout(100);
    const ms = (await pausen(q)).map(m => m.sek), wert = await q.evaluate(() => document.querySelector('#pz-body .pz-st>b').textContent);
    P.ok('nach 2:00 auf 1:30 gesenkt: zuletzt sek 0 (geplante Mitteilung gestrichen), danach kein neuer Termin, nur weiter Streichen', wert === '1:30' && ms[ms.length - 1] === 0 && ms.slice(ms.indexOf(0)).every(s => s === 0), wert + ' ' + JSON.stringify(ms));
    fehler.push(...a.fehler); await a.browser.close();
  }

  /* 12. Schmal und hell: nichts ragt aus dem Blatt, Knöpfe liegen frei */
  for (const [B, opt] of [[' (320 px, hell)', { breite: 320, hell: true }], [' (320 px)', { breite: 320 }]]) {
    const d = daten({ pz: 600, pzk: 90 }); d.K.ex.a.n = 'Kniebeuge mit der Sicherheitsstange im Rack';
    const a = await oeffnen(Object.assign({ daten: d, uhr: UHR, skript: hStub }, opt)), q = a.page;
    await start(q); await q.click('#l-rest'); await q.waitForTimeout(600);
    const r = await q.evaluate(() => { const dl = document.querySelector('#pzsheet'), b = dl.getBoundingClientRect();
      return { quer: dl.scrollWidth - dl.clientWidth, raus: [...dl.querySelectorAll('.pz-z, .pz-st, .pz-st button, .pz-st>b, .sw, .x, .l b')].filter(e => { const x = e.getBoundingClientRect(); return x.left < b.left - 0.5 || x.right > b.right + 0.5; }).length,
        frei: [...dl.querySelectorAll('.pz-st button, #pz-zu, [data-pz="m"]')].every(k => { const x = k.getBoundingClientRect(); return document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2).closest('button') === k; }),
        max: dl.querySelector('[data-pz="g"][data-v="1"]').disabled, werte: [...dl.querySelectorAll('.pz-st>b')].map(e => e.textContent).join(' | ') }; });
    P.ok('Blatt „Pause“: nichts ragt hinaus, alle Knöpfe liegen frei, bei 10:00 ist „+“ gesperrt' + B, r.quer <= 0 && r.raus === 0 && r.frei && r.max && r.werte === '10:00 | 1:30 | wie groß', JSON.stringify(r));
    fehler.push(...a.fehler); await a.browser.close();
  }
  await P.ende(null, fehler);
});
