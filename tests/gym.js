// Gym: Recap für Monat und Jahr, Kraft (seit v272 statt Verbesserung und Niveau) gesamt und je Übung, laufendes Training mit „Letztes Mal“.
// Kleiner, von Hand nachgerechneter Datensatz: eine Übung, fünf Einheiten im Vormonat, eine heute.
const { APP, oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, monat, pad, nachOben, zahlWahl, einstellungen, einstSeite, einstZeilen } = require('./lib');
/* Soll nach seiner Vorgabe vom 4.12. (v214), hier unabhängig von der App gerechnet: e1RM je Satz nach Epley (seit v259, vorher Mittel aus Epley und Brzycki), Einheitswert = Schnitt der Sätze,
   Stand am Tag t = Schnitt der Einheitswerte von t und den 29 Tagen davor. Die Sollwerte hängen deshalb vom Kalendertag ab und werden aus den Daten gerechnet. */
const e1 = (g, w) => g * (1 + w / 30);
const einW = sets => sets.reduce((a, q) => a + e1(q[0], q[1]), 0) / sets.length;
const tagVor = (t, n) => { const q = t.split('-').map(Number), d = new Date(q[0], q[1] - 1, q[2] - n, 12); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const standAm = (log, id, t) => { const v = Object.keys(log).filter(d => d >= tagVor(t, 29) && d <= t && log[d][id]).map(d => einW(log[d][id])); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const de1 = v => v.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/* Seit v152 stehen „Übungen“ und „Einheiten“ im Blatt „Plan“ („Anpassen“ über dem Plan), mit einem Umschalter. Diese Hilfen öffnen das Blatt (wenn nötig) und wählen den Teil. */
const planBlatt = async pg => { if (!(await pg.evaluate(() => document.querySelector('#osheet').open))) { await pg.click('#v-training h2.sec [data-k="ordnen"]'); await pg.waitForTimeout(80); } };
const uebAuf = async pg => { await planBlatt(pg); await pg.click('#osheet [data-o="uebungen"]'); await pg.waitForTimeout(40); };
const ehAuf = async pg => { await planBlatt(pg); await pg.click('#osheet [data-o="einheiten"]'); await pg.waitForTimeout(40); };
/* Einheit aus der Liste im Blatt „Plan“ öffnen und das Blatt „Plan“ darunter schließen: So ist „Einheit ändern“ wie vor v152 das einzige offene Blatt */
const einheitAuf = async (pg, d) => { await ehAuf(pg); await pg.click('#osheet [data-k="day"][data-d="' + d + '"]'); await pg.click('#rs-edit'); await pg.waitForTimeout(250); await pg.evaluate(() => document.querySelector('#osheet').close()); };
/* Text wie text(), der Pokal (Rekord, seit v203 ohne Wort) steht als „🏆“ darin; der eingefügte Text wird danach geleert */
const textP = (pg, sel) => pg.evaluate(q => [...document.querySelectorAll(q)].map(e => { const t = [...e.querySelectorAll('.pokal')].map(p => { const n = document.createTextNode('🏆'); p.before(n); return n; }); const x = e.innerText.replace(/\s+/g, ' ').trim(); t.forEach(n => { n.textContent = ''; }); return x; }).join(' | '), sel);
const blattZu = pg => pg.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));

lauf(async () => {
  const P = pruefer('Gym'), vm = monat(1), heute = tag();
  /* Vormonat: 35×10, 37,5×10, 40×8, 40×10, 40×10 (je drei gleiche Sätze). Einheitswerte (e1RM nach Epley, v259): 46,67; 50; 50,67; 53,33; 53,33 → Monatswert = Stand am Monatsende 50,8
     (das Fenster von 30 Tagen fasst alle fünf). Kraft (v272) = Stand gegen die erste Einheit (46,67): am Ende des Vormonats 50,8 / 46,67.
     Heute 44×10, 44×9, 44×8 → Einheitswert 57,2. Laufender Monat = Stand heute: Schnitt der Einheiten der letzten 30 Tage, je nach Kalendertag mit mehr oder weniger Einheiten
     des Vormonats; Kraft heute = dieser Stand / 46,67. Heute 44 × 10 = 58,7 ist ein Rekord (Pokal). */
  const K = { ex: { a: { n: 'Rudern' } }, log: {}, plans: { p: { n: 'Torso', items: [{ id: 'a', sets: 3 }] } }, meta: {}, live: null };
  /* Dauer und Plan (K.meta), gebraucht für die Prüfungen zum Verschieben: Die Einheit vom 5. ist von Hand eingetragen (keine Angaben), die vom 15. dauerte 25 Minuten,
     die übrigen 30. Am 27. liegen Angaben ohne Einheit, wie sie der Fehler vor dieser Korrektur hinterließ. */
  [['05', 35, 10], ['10', 37.5, 10], ['15', 40, 8], ['20', 40, 10], ['25', 40, 10]].forEach(([t, kg, w]) => { K.log[vm + '-' + t] = { a: [[kg, w], [kg, w], [kg, w]] }; if (t !== '05') K.meta[vm + '-' + t] = { dur: t === '15' ? 1500 : 1800, plan: 'p' }; });
  K.meta[vm + '-27'] = { dur: 999, plan: 'p' };
  K.log[heute] = { a: [[44, 10], [44, 9], [44, 8]] }; K.meta[heute] = { dur: 2400, plan: 'p' };
  const { browser, page, fehler } = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K, E: { kz: ['p', 'bes', 'dur'] } } });   // alte Wahl mit Verbesserung: wird beim Laden Kraft (v272)
  const gym = () => text(page, '#v-training .mnav b, #v-training .hero h1, #v-training .figs .fig');

  await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="kraft"]');
  const vmW = standAm(K.log, 'a', tagVor(heute.slice(0, 8) + '01', 1)), stW = standAm(K.log, 'a', heute), krT = '+' + de1((stW / (35 * 4 / 3) - 1) * 100) + ' %', vmKr = '+' + de1((vmW / (35 * 4 / 3) - 1) * 100) + ' %';
  P.enthaelt('laufender Monat: 1 Einheit, Kraft ' + krT + ' (Stand heute gegen die erste Einheit, v272; die alte Wahl „Verbesserung“ wurde Kraft)', await gym(), ['1 Einheit', krT + ' Kraft']);
  // Sätze besser: heute 44×10, 44×9, 44×8 gegen 40×10 je Satz beim letzten Mal = alle drei mit mehr Gewicht
  P.enthaelt('3 Sätze besser, Zeit 0:40 h', await gym(), ['3 Sätze besser', '0:40 h']);
  P.ok('„bewegt“ gibt es nicht mehr', !(await gym()).includes('bewegt'));
  /* Kachel Kraft öffnet die Ebene (v272): groß die Kraft, Schnitt über 1 Übung, die Übung mit ihrer Kraft; „‹ Gym“ zurück */
  await page.click('#v-training .fig-go[data-k="eb"]'); await page.waitForTimeout(150);
  P.ok('Kachel Kraft öffnet das Blatt Kraft (v278): ' + krT + ', 1 Übung, Rudern', (await text(page, '#an-body .hero')).includes(krT.replace(' %', '')) && (await text(page, '#an-body .hero')).includes('Schnitt über 1 Übung') && (await text(page, '#an-body .entries')) === 'Rücken Rudern seit ' + await page.evaluate(() => document.querySelector('#an-body .entries small').textContent.slice(5)) + ' ' + krT, await text(page, '#an-body .hero') + ' / ' + await text(page, '#an-body .entries'));
  await page.click('#an-close'); await page.waitForTimeout(250);
  await page.click('#v-training [data-t="mode"][data-v="year"]');
  P.ok('Jahr: Kraft am Ende des Zeitraums (heute) wie im Monat, keine Verbesserung mehr', (await gym()).includes(krT + ' Kraft') && !(await gym()).includes('Verbesserung'), await gym());
  await page.click('#v-training [data-t="mode"][data-v="month"]');
  // Pläne: Bei nur einem Plan ist die Runde nach einer Einheit voll. Heute trainiert (also diese Woche): Der Haken bleibt bis Montag stehen (v93), „1 von 1“.
  P.ok('ein einziger Plan, heute trainiert: Haken bis Montag', (await page.$$('#v-training .rows.one .row.is-done')).length === 1 && (await text(page, '#v-training h2.sec')).includes('1 von 1'), await text(page, '#v-training h2.sec'));
  await uebAuf(page);
  /* seit 17.12. (seine Wahl B): Pokal am Namen, darunter das höchste 1RM, rechts nur die Kraft; dazwischen die kleine Kurve (ein Punkt je Einheit, sie endet im Punkt) */
  P.ok('Übungsliste: Pokal am Namen, höchstes 1RM, rechts die Kraft (v272 ohne Niveau)', (await textP(page, '#osheet [data-k="ex"]')) === 'Rudern🏆 1RM max 58,7 kg ' + krT, await textP(page, '#osheet [data-k="ex"]'));
  const kurve = await page.$eval('#osheet [data-k="ex"]', b => { const v = b.querySelector('svg.spark'), l = v && v.querySelector('polyline'), c = v && v.querySelector('circle'), pts = l ? l.getAttribute('points').split(' ') : []; return { n: pts.length, ende: !!c && pts.length > 0 && pts[pts.length - 1] === c.getAttribute('cx') + ',' + c.getAttribute('cy'), vor: !!v && !!(v.compareDocumentPosition(b.querySelector('.r')) & 4) }; });
  P.ok('Übungsliste: kleine Kurve zwischen Name und Kraft, die Linie endet im Punkt', kurve.n >= 2 && kurve.n <= 8 && kurve.ende && kurve.vor, JSON.stringify(kurve));
  await ehAuf(page);
  P.ok('Einheiten klappen auf: eine in diesem Monat', (await page.$$('#osheet [data-k="day"]')).length === 1);
  // Zeile einer Einheit (seit 17.12., seine Wahl B): links der Tag als Kachel, daneben der Name des Plans, darunter Übungen, Sätze und Dauer; die Namen der Übungen stehen weiter nicht da (v100)
  const zeileH = await page.$eval('#osheet [data-k="day"]', b => [b.querySelector('.tagk b').textContent, b.querySelector('.l > span').textContent, b.querySelector('.l small').textContent, b.textContent.includes('Rudern')].join(' | '));
  P.ok('Zeile einer Einheit: Tag als Kachel, Name des Plans, darunter Übungen, Sätze und Dauer', zeileH === new Date().getDate() + ' | Torso | 1 Übung · 3 Sätze · 40 min | false', zeileH);

  await blattZu(page); await nachOben(page); await page.click('#v-training .mnav button:first-child');
  P.ok('Vormonat: 5 Einheiten, Kraft am Monatsende ' + vmKr, (await gym()).includes('5 Einheiten') && (await gym()).includes(vmKr + ' Kraft'), await gym());
  // Sätze besser im Vormonat: 5. erste Einheit (kein Vergleich), 10. mehr Gewicht (3), 15. mehr Gewicht (3), 20. mehr Wiederholungen (3), 25. gleich (0) = 9
  P.enthaelt('Vormonat: 9 Sätze besser', await gym(), ['9 Sätze besser']);
  await ehAuf(page);   // seit v152 im Blatt „Plan“, für den Monat, den Training gerade zeigt
  P.ok('Einheiten des Vormonats: fünf', (await page.$$('#osheet [data-k="day"]')).length === 5);

  // --- Einheit verschieben oder löschen: Dauer und Plan gehen mit ---
  const am = t => vm + '-' + t, zeile = t => text(page, '#osheet [data-k="day"][data-d="' + am(t) + '"]'), meta = async () => (await gespeichert(page)).K.meta;
  const verschieben = async (von, nach) => { await page.click('#osheet [data-k="day"][data-d="' + am(von) + '"]'); await page.click('#rs-edit'); await page.fill('#k-date', am(nach)); await page.click('#k-save'); await page.waitForTimeout(200); };
  // Trainingszeit im Vormonat: 30 + 25 + 30 + 30 = 115 min = 1:55 h (die Einheit vom 5. hat keine Dauer)
  P.enthaelt('Trainingszeit im Vormonat: 1:55 h', await gym(), ['1:55 h']);
  await verschieben('25', '26');
  let m = await meta();
  P.ok('verschoben vom 25. auf den 26.: Dauer und Plan stehen am neuen Tag, am alten nichts mehr', !m[am('25')] && !!m[am('26')] && m[am('26')].dur === 1800 && m[am('26')].plan === 'p', JSON.stringify(m));
  P.enthaelt('Zeile am 26. nennt weiter Plan und Dauer', await zeile('26'), ['Torso', '30 min']);
  P.enthaelt('Trainingszeit bleibt 1:55 h', await gym(), ['5 Einheiten', '1:55 h']);
  // Löschen nimmt die Angaben mit: 115 − 30 = 85 min = 1:25 h. „Rückgängig“ holt beides zurück.
  await page.click('#osheet [data-k="day"][data-d="' + am('26') + '"]'); await page.click('#rs-edit'); await page.click('#k-del'); await page.waitForTimeout(200);
  m = await meta();
  P.ok('gelöscht: keine Angaben mehr am 26.', !m[am('26')] && !((await gespeichert(page)).K.log[am('26')] || {}).a, JSON.stringify(m));
  P.enthaelt('nach dem Löschen: 4 Einheiten, 1:25 h', await gym(), ['4 Einheiten', '1:25 h']);
  await page.click('#toast button'); await page.waitForTimeout(200);
  P.enthaelt('Rückgängig: wieder 5 Einheiten, 1:55 h', await gym(), ['5 Einheiten', '1:55 h']);
  await blattZu(page); await page.click('#v-training [data-t="mode"][data-v="year"]');
  await page.click('#v-training [data-fold="gymMonate"]');
  P.ok('Jahresansicht mit Monaten zum Antippen', (await page.$$('#v-training [data-t="goto"]')).length >= 1);
  await page.click('#v-training [data-t="mode"][data-v="month"]');

  // Blatt der Übung aus der Liste: Recap startet beim gewählten Monat. Seit v148 liegen „Monate“ und „Übungen“ im Jahr in einer Leiste: Das Öffnen der Monate hat die Übungen geschlossen
  await uebAuf(page); await page.click('#osheet [data-k="ex"]'); await page.waitForTimeout(250);
  /* oben der Rekord über alle Einheiten (v223), im Monat das höchste des Monats (v272); N1 Runde 1: oben wieder da */
  P.ok('Blatt der Übung: Höchstgewicht 44, bestes Maximum 58,7, 6 Einheiten', (await text(page, '#x-stats .fig')) === '44kg Höchstgewicht | 58,7kg 1RM max | 6 Einheiten', await text(page, '#x-stats .fig'));
  /* 17.12. (seine Wahl C): alle Einheiten untereinander, neueste oben; „Monat | Jahr“, Pfeile, Kacheln je Monat und Jahresansicht sind weg (bis dahin: Recap im Vormonat mit Kraft, Tempo, 1RM max; blättern; Jahr mit Monaten) */
  const xTage = await page.$$eval('#x-recap .lastx .note span:first-child', l => l.map(e => e.textContent.split(' · ')[0]));
  P.ok('Verlauf der Übung: Überschrift „Einheiten“, alle 6 Einheiten untereinander, die von heute zuerst', (await text(page, '#x-recap h2.sec')) === 'Einheiten' && xTage.length === 6 && xTage[0] === 'Heute', xTage.join(' | '));
  P.ok('… ohne „Monat | Jahr“, Pfeile, Kacheln je Monat, Monatsliste und „Ältere Einheiten“', !(await page.$('#x-recap .seg2, #x-recap .mnav, #x-recap .figs, #x-recap .entries, #x-recap [data-xr]')));
  P.ok('aus der Liste geöffnet: „…“ oben rechts (Übung bearbeiten, P1) sichtbar', await page.isVisible('#xs-mehr'));
  await page.click('#xs-close'); await blattZu(page);   // das Blatt „Plan“ liegt noch darunter

  // Laufendes Training: „Letztes Mal“ zählt auch die Einheit von heute
  await page.click('#v-training .row .go'); await page.waitForTimeout(300);
  P.enthaelt('„Letztes Mal“ zeigt die Einheit von heute', await text(page, '#l-items .lastx .note'), ['Letztes Mal', 'Heute', 'Torso']);
  const lFigs = await textP(page, '#l-items .figs .fig');
  P.ok('unter „Letztes Mal“ die Kacheln des laufenden Monats: ' + krT + ', Tempo, 1RM max 58,7 mit Pokal (v272; bis 17.12. auch im Blatt der Übung)', lFigs.startsWith(krT + ' Kraft | +') && lFigs.endsWith(' % Tempo | 58,7kg 1RM max🏆'), lFigs);
  P.ok('Fokus liegt auf dem Blatt, nicht auf einem Knopf', await page.evaluate(() => document.activeElement.tagName === 'DIALOG'));
  const lKarte = await page.evaluate(() => { const k = document.querySelector('#l-items .lastx'); return [k.querySelector('.note b') ? k.querySelector('.note b').textContent : '', k.querySelector('.lt').innerHTML]; });
  await page.click('#l-items .lastx'); await page.waitForTimeout(250);
  const xKarte = await page.evaluate(() => { const k = document.querySelector('#x-recap .lastx'); return [k.querySelector('.note b') ? k.querySelector('.note b').textContent : '', k.querySelector('.lt').innerHTML]; });
  P.ok('„Letztes Mal“ wie die Karte in der Historie: Prozent oben, 1RM grün/rot, Rekord golden (v225)', !!lKarte[0] && JSON.stringify(lKarte) === JSON.stringify(xKarte) && /rm (up|down|rek)/.test(lKarte[1]), JSON.stringify([lKarte[0], xKarte[0]]));
  P.ok('Tipp auf „Letztes Mal“ öffnet die Übung nur zum Ansehen', (await text(page, '#xs-title')) === 'Rudern' && !(await page.isVisible('#xs-mehr')));
  await page.click('#xs-close');
  P.ok('Training bleibt dahinter offen', await page.evaluate(() => document.querySelector('#lsheet').open));
  await zahlWahl(page, '#l-w', '45'); await page.click('.lt-r .chk'); await page.click('#l-save'); await page.waitForTimeout(200); await page.click('#rs-ok');
  const d = await gespeichert(page);
  /* Seit dem Audit 5.12.: Ein zweites Training am selben Tag hängt seine Sätze an die gespeicherten an (vorher ersetzte es sie) */
  P.ok('Zweites Training heute: Satz 45 kg hängt an die drei von vorhin an', !d.K.live && d.K.log[heute].a.length === 4 && d.K.log[heute].a[3][0] === 45 && d.K.log[heute].a[0][0] === 44 && d.K.meta[heute].dur >= 2400 && d.K.meta[heute].plan === 'p', JSON.stringify(d.K.log[heute]));

  // --- Verschieben auf besondere Tage (zum Schluss, weil sich dabei die Einheiten des Vormonats ändern; der Bereich zeigt noch den Vormonat) ---
  await nachOben(page);
  await ehAuf(page);
  // Die Einheit vom 5. hat keine Angaben. Am 27. liegen alte Angaben ohne Einheit: Sie dürfen sich nicht an die verschobene Einheit hängen.
  await verschieben('05', '27');
  m = await meta();
  P.ok('Einheit ohne Angaben auf einen Tag mit alten Angaben: Die alten sind weg', !m[am('27')] && !m[am('05')], JSON.stringify(m));
  P.ok('ihre Zeile zeigt weder Plan noch Dauer', (await zeile('27')).includes('1 Übung') && !(await zeile('27')).includes('Torso'), await zeile('27'));
  // Auf einen Tag, an dem schon eine Einheit steht (15., 25 min): wie ein zweites Training am selben Tag (N1 Runde 1, wie #lform seit dem Audit 5.12.): Plan bleibt, die Dauer
  // der verschobenen (20., 30 min) zählt dazu, Sätze derselben Übung hängen sich an. Bis dahin entfiel ihre Dauer, und ihre Sätze ersetzten die des Tages.
  const s15 = (await gespeichert(page)).K.log[am('15')].a, s20 = (await gespeichert(page)).K.log[am('20')].a;
  await verschieben('20', '15');
  m = await meta();
  P.ok('auf einen Tag mit Einheit verschoben: Plan bleibt, Dauer 25 + 30 min, Sätze angehängt', !m[am('20')] && !!m[am('15')] && m[am('15')].dur === 3300 && m[am('15')].plan === 'p' &&
    JSON.stringify((await gespeichert(page)).K.log[am('15')].a) === JSON.stringify(s15.concat(s20)), JSON.stringify(m) + ' ' + JSON.stringify((await gespeichert(page)).K.log[am('15')]));
  // Trainingszeit jetzt: 10. (30) + 15. (55) + 26. (30) = 115 min = 1:55 h in 4 Einheiten (10., 15., 26., 27.)
  P.enthaelt('danach: 4 Einheiten, 1:55 h', await gym(), ['4 Einheiten', '1:55 h']);
  const saetze15 = (await gespeichert(page)).K.log[am('15')].a;
  P.ok('Beim Verschieben hängen die drei Sätze vom 20. hinter den drei vom 15.', saetze15.map(s => s[1]).join() === '8,8,8,10,10,10', JSON.stringify(saetze15));
  const vorLimit = (await gespeichert(page)).K.log;
  await page.click('#osheet [data-k="day"][data-d="' + am('10') + '"]'); await page.click('#rs-edit');
  await page.evaluate(() => { for (let i = 0; i < 12; i++) document.querySelector('#k-items [data-ka="addset"]').click(); });
  await page.fill('#k-date', am('15')); await page.click('#k-save');
  P.ok('15 plus 6 Sätze: Hinweis statt Abschneiden, beide Tage unverändert', await page.isVisible('#k-err') && JSON.stringify((await gespeichert(page)).K.log) === JSON.stringify(vorLimit));
  await browser.close();

  // --- Woche auf Heute: Gym wird erst ab der ersten Einheit gezeigt und verglichen ---
  // Einheiten heute, vor 14 und vor 21 Tagen (die erste überhaupt). Wochen von heute zurück: 1, 0, 1, 1 Einheiten, davor gab es kein Gym.
  const K2 = { ex: { a: { n: 'Rudern' } }, log: {}, plans: {}, meta: {}, live: null };
  [0, 14, 21].forEach(n => { K2.log[tag(n)] = { a: [[40, 10]] }; });
  const w = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K2 } });
  const woche = async () => (await text(w.page, '#v-heute .kv')) || (await text(w.page, '#v-heute .note'));
  const zurueck = async () => { await w.page.click('#v-heute .mnav [data-m="prev"]'); await w.page.waitForTimeout(150); };
  await w.page.click('#v-heute [data-h="mode"][data-v="week"]'); await w.page.waitForTimeout(150);
  P.ok('diese Woche: 1 Einheit, +1 (die Woche davor hatte keine)', (await woche()) === 'Gym 1Einheit +1', await woche());
  await zurueck();
  P.ok('Woche davor: 0 Einheiten, −1', (await woche()) === 'Gym 0Einheiten −1', await woche());
  await zurueck();
  P.ok('zwei Wochen zurück: 1 Einheit, gleich', (await woche()) === 'Gym 1Einheit gleich', await woche());
  await zurueck();
  P.ok('Woche der ersten Einheit: 1 Einheit, kein Vergleich', (await woche()) === 'Gym 1Einheit', await woche());
  await zurueck();
  P.ok('vor der ersten Einheit: keine Zeile „Gym“', !(await woche()).includes('Gym') && (await woche()).includes('Für diese Woche gibt es noch keine Einträge.'), await woche());
  await w.browser.close();

  // --- Vorgabe, Rekord und „Zahl wählen“ (v85; der Punkt an der Übung ist seit v216 weg) ---
  /* Sechs Einheiten je Übung, vor 20, 17, 14, 11, 8 und 5 Tagen, je ein Satz mit 10 Wiederholungen. (Die Reihen Steht, Fällt, Steigt prüften bis v215 den Punkt an der Übung.)
     Vorgabe (Bereich 6–10 Wdh, an beiden Übungen als z: 10 gesetzt; ohne Angabe gälte seit v107 8–12): „Voll“ zuletzt 40×10, 40×10, 40×10 → alle am Ziel, Schritt 2,5 kg: 42,5 kg mit (53,33 / 42,5 − 1) × 30 = 7,6 → 7 Wdh; 1RM 42,5 × (1 + 7/30) = 52,4.
     „Stufen“ zuletzt 55×5, 50×7, 50×6 → je eine Wiederholung mehr: 55×6, 50×8, 50×7. */
  const K3 = { ex: { s: { n: 'Steht' }, f: { n: 'Fällt' }, g: { n: 'Steigt' }, n: { n: 'Neu' }, v: { n: 'Voll', z: 10 }, u: { n: 'Stufen', z: 10 } }, log: {},
    plans: { p: { n: 'Probe', items: [{ id: 'v', sets: 3 }, { id: 'u', sets: 3 }] }, q: { n: 'Zweiter', items: [{ id: 's', sets: 1 }] } }, meta: {}, live: null };
  const reihen = { s: [50, 50, 50, 50, 50, 40], f: [60, 60, 60, 55, 55, 60], g: [40, 40, 40, 44, 44, 40] };
  [20, 17, 14, 11, 8, 5].forEach((n, i) => { const d = K3.log[tag(n)] = {}; for (const id in reihen) d[id] = [[reihen[id][i], 10]]; if (i > 2) d.n = [[20, 10]]; });
  K3.log[tag(5)].v = [[40, 10], [40, 10], [40, 10]]; K3.log[tag(5)].u = [[55, 5], [50, 7], [50, 6]];
  // Körpergewicht: am 10. des Vormonats 90,0 kg, heute 91,2 kg (mehr als 6 Tage Abstand, der Schnitt von heute ist also 91,2) → im laufenden Monat +1,2 kg
  const g = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K3, W: { entries: { [vm + '-10']: 90, [heute]: 91.2 } } } }), q = g.page;
  await bereich(q, 'training'); await q.click('#v-training .subtabs [data-v="kraft"]'); await uebAuf(q);
  await q.click('#osheet [data-fold="uebungenAlt"]');   // seit v99 stehen oben nur die Übungen aus den Plänen (Voll, Stufen, Steht), die übrigen hinter „Weitere Übungen“
  P.ok('kein Punkt mehr an den Übungen (v216, sein Wort: „entferne den Punkt“)', !(await q.$('#osheet .td')) && (await q.$$('#osheet [data-k="ex"]')).length === 6);
  await q.click('#osheet [data-k="ex"]:has-text("Steigt")'); await q.waitForTimeout(150);
  P.ok('Blatt der Übung ohne Zeile zum Trend', !(await q.$('#x-stats .trend, #x-stats .td')), await text(q, '#x-stats'));
  await q.click('#xs-close');

  await blattZu(q); await q.click('#v-training [data-k="start"][aria-label^="Probe"]'); await q.waitForTimeout(300);
  const saetze = () => q.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  P.ok('Vorgabe, alle Sätze am Ziel: ein Schritt mehr Gewicht mit 7 Wiederholungen', (await saetze()) === '42,5×7 42,5×7 42,5×7', await saetze());
  P.ok('Spalte 1RM: 52,4 je Satz (42,5 × 7 nach Epley 52,42; v259)', (await text(q, '#l-items .lx > .lt .rm')) === '52,4 | 52,4 | 52,4', await text(q, '#l-items .lx > .lt .rm'));
  P.ok('keine Eingabefelder mehr bei den Sätzen: Die Tastatur des iPhones bleibt zu', await q.evaluate(() => !document.querySelector('#l-items input, #zsheet input')));
  await q.click('#l-tabs .lx-tab:has-text("Stufen")');
  P.ok('Vorgabe unter dem Ziel: je Satz eine Wiederholung mehr bei gleichem Gewicht', (await saetze()) === '55×6 50×8 50×7', await saetze());
  await q.click('#l-tabs .lx-tab:has-text("Voll")');
  // v209 (seine Wahl „B“: „alles in die drei Punkte“, „Ziel kann weg“): unter dem Namen nichts, kein Bereich im Training; Schritt im Menü „…“
  P.ok('unter dem Namen nichts, kein Ziel, kein Schritt ohne Menü (v209)', !(await q.$('#l-items [data-la="ziel"], #l-items [data-la="schritt"], #l-items .lx-pm')));
  await q.click('#l-items [data-la="menu"]');
  P.ok('im Menü „…“ der Schritt, kein Ziel', (await text(q, '#l-items .lx-pm [data-la="schritt"]')) === 'Schritt 2,5 kg ändern' && !(await q.$('#l-items [data-la="ziel"]')), await text(q, '#l-items .lx-pm [data-la="schritt"]'));
  await q.click('#l-items h3');
  P.ok('Tipp daneben schließt das Menü', !(await q.$('#l-items .lx-pm')));
  // Zahl wählen: Liste mit den Werten in der Nähe, der jetzige ist markiert; ein Tipp übernimmt. Das neue Gewicht gilt auch für die offenen Sätze danach mit demselben Gewicht.
  await q.click('#l-w');
  const zs = await q.evaluate(() => ({ offen: document.querySelector('#zsheet').open, wahl: (document.querySelector('#z-list [aria-pressed="true"]') || {}).textContent, komma: !document.querySelector('#z-komma').disabled, aus: document.querySelector('#z-out').textContent }));
  P.ok('Tipp aufs Gewicht öffnet „Zahl wählen“: 42,5 kg markiert, Komma erlaubt', zs.offen && zs.wahl === '42,5 kg' && zs.komma && zs.aus === '42,5', JSON.stringify(zs));
  await q.click('#z-list [data-zv="45"]'); await q.waitForTimeout(80);
  P.ok('Tipp auf „45 kg“ übernimmt sofort, auch für die Sätze danach', (await saetze()) === '45×7 45×7 45×7' && !(await q.evaluate(() => document.querySelector('#zsheet').open)), await saetze());
  await q.click('#l-r');
  const ohneKomma = await q.evaluate(() => document.querySelector('#z-komma').disabled);
  await q.click('#z-x'); await q.click('#l-r'); await q.click('#z-ok');
  P.ok('Wiederholungen ohne Komma; „Abbrechen“ und der Haken ohne Eingabe ändern nichts', ohneKomma && (await saetze()) === '45×7 45×7 45×7', await saetze());
  // Tasten: 1, 2, löschen, 0 → „10“
  await q.click('#l-r'); for (const t of ['1', '2', 'x', '0']) await q.click('#z-pad [data-z="' + t + '"]');
  const getippt = await text(q, '#z-out'); await q.click('#z-ok'); await q.waitForTimeout(80);
  P.ok('eigene Tasten: 1, 2, löschen, 0 ergibt 10; nur dieser Satz ändert sich', getippt === '10' && (await saetze()) === '45×10 45×7 45×7', getippt + ' · ' + await saetze());
  // Rekord: 45 × (1 + 10/30) = 60 liegt über dem bisherigen Besten 40 × 4/3 = 53,33
  await q.click('#l-items .chk'); await q.waitForTimeout(80);
  const rek = async () => [(await q.$$('#l-items .rm.rek .pokal[aria-label="Rekord"]')).length, await text(q, '#l-items .rm.rek')].join('|');
  P.ok('Satz über dem Bestwert: 1RM 60 in Gold mit Pokal, ohne Wort (v203)', (await rek()) === '1|60' && !(await q.$('#l-items .rek-l')), await rek());
  await q.click('#l-items .lt-r[data-s="0"]'); await q.click('#l-items .chk'); await q.waitForTimeout(80);
  P.ok('Satz zurückgenommen: kein Rekord mehr', (await rek()) === '0|', await rek());
  await q.click('#l-items .chk'); await q.waitForTimeout(100);
  // v202: kein Prozent mehr unter dem 1RM; abgehakt 45×10 gegen 40×10 ist besser, als Rekord grün, die offenen Sätze bleiben ohne Farbe
  const rmK = await q.$$eval('#l-items .lt-r .rm', l => l.map(e => e.className).join());
  P.ok('abgehakter Satz: 1RM grün, kein Prozent, offene Sätze ohne Farbe (v202)', rmK === 'rm rek,rm,rm,rm,rm,rm' && !(await q.$('#l-items .sp')), rmK);
  await q.click('#l-save'); await q.waitForTimeout(200);
  // Rückblick: ein Satz gespeichert (45×10), besser als Satz 1 vom letzten Mal (40×10) und ein Rekord; unter einer Minute gibt es keine Kachel „Dauer“
  const rb = [await q.evaluate(() => document.querySelector('#rsheet').open && !document.querySelector('#lsheet').open), await text(q, '#rs-title'), await text(q, '#rs-body .fig'), await text(q, '#rs-body [data-rs]')];
  P.ok('nach dem Speichern: Rückblick mit „Gesamt +12,5 %“ (v272), „1 von 1 Satz besser“, „1 Rekord“ und der Übung', rb[0] === true && rb[1] === 'Probe' && rb[2] === '+12,5 % Gesamt | 1von 1 Satz besser | 1 Rekord' && rb[3] === 'Voll +12,5 %' && (await q.$$('#rs-body .rs-ex .lt-r .rm.rek .pokal[aria-label="Rekord"]')).length === 1, JSON.stringify(rb));
  /* seit 17.12.: je Übung eine Karte wie im Verlauf der Übung, jeder Satz mit kg, Wdh und 1RM (45 × 10 → 60), der Rekord golden mit Pokal */
  const rbK = await textP(q, '#rs-body .rs-ex .lt-r');
  P.ok('Rückblick: Karte der Übung mit dem Satz „1 45 10 60“ und Pokal am Rekord', rbK === '1 45 10 60🏆', rbK);
  await q.click('#rs-body [data-rs]'); await q.waitForTimeout(150);
  P.ok('Tipp auf die Übung im Rückblick zeigt ihren Verlauf', (await text(q, '#xs-title')) === 'Voll' && !(await q.isVisible('#xs-mehr')));
  await q.click('#xs-close'); await q.click('#rs-ok'); await q.waitForTimeout(100);
  P.ok('„Fertig“ schließt den Rückblick', !(await q.evaluate(() => document.querySelector('#rsheet').open)));
  P.ok('Gym steht vor Cardio und ist gewählt (dahinter seit v271 Fortschritt)', (await q.$$eval('#v-training .subtabs button', l => l.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join())) === 'Gym*,Cardio,Fortschritt');
  await ehAuf(q);
  P.ok('Einheit von heute zeigt den Pokal (v203, ohne Wort)', (await text(q, '#osheet [data-k="day"][data-d="' + heute + '"]')).includes('Probe') && (await q.$$('#osheet [data-k="day"][data-d="' + heute + '"] .pokal[aria-label="Rekord"]')).length === 1, await text(q, '#osheet [data-k="day"][data-d="' + heute + '"]'));
  await blattZu(q);
  P.ok('Plan „Probe“ heute trainiert: Haken, „1 von 2“, „Zweiter“ ist offen mit leerem Ring (G2: nichts ist „dran“)', (await q.$$('#v-training .rows.one .row.is-done')).length === 1 && (await text(q, '#v-training h2.sec')).includes('1 von 2') && (await text(q, '#v-training .rows.one .row.is-wait .name')) === 'Zweiter' && (await text(q, '#v-training .rows.one .row.is-wait .glyph')) === '' && !(await q.$('#v-training .is-idle')), await text(q, '#v-training h2.sec'));
  P.ok('seit v141 keine Zeile „Körpergewicht im …“ unter den Kennzahlen (sein Wort: „zu viel“)', !(await q.$('#v-training .kw')) && !(await text(q, '#v-training')).includes('Körpergewicht'));
  // Blatt der Übung: Die Einheit von heute ist der Rekord, Einheitswert 60 − 53,33 = +6,7 kg (v202; bis v201 +12,5 %)
  await uebAuf(q); await q.click('#osheet [data-k="ex"]:has-text("Voll")'); await q.waitForTimeout(150);
  /* v205, sein Wort: „warum steht + kg? will da Prozent“; der Pokal sitzt seitdem wie im laufenden Training am 1RM des Rekord-Satzes (golden), nicht mehr in der Kopfzeile */
  P.enthaelt('Blatt der Übung: „+12,5 %“, klein „1 Satz besser“ an der Einheit von heute (v205)', await textP(q, '#x-recap .lastx:first-child .note'), ['+12,5 %']);
  P.ok('Rekord-Satz im Blatt der Übung: 1RM golden mit Pokal (v205)', (await textP(q, '#x-recap .lastx:first-child .lt-r .rm.rek')) === '60🏆', await textP(q, '#x-recap .lastx:first-child .lt-r .rm.rek'));
  await q.click('#xs-close'); await q.reload(); await q.waitForTimeout(300);
  await g.browser.close();

  // --- Reihenfolge der Pläne und Runde, Einlesen nach Namen (v87), Übernahme aus Alpha Progression (v88) ---
  /* Drei Pläne mit Platz 1 bis 3 (nach Namen stünde „Extremitäten“ vorn). Einheiten: vor 9 Tagen Torso B, vor 6 und vor 4 Tagen Torso A.
     Seit G2 (16.12.) ohne Reihenfolge der Runde: Torso B und Torso A haben ihren Haken (zweimal trainiert bleibt ein Haken), Extremitäten in der Mitte ist offen → „2 von 3“.
     (v93 bis v302: der Reihe nach, mit „dran“ am blauen Ring und Platznummern.) */
  const K4 = { ex: { x: { n: 'Rudern' }, y: { n: 'Uralt' } }, log: { [tag(60)]: { y: [[30, 10]] } }, meta: {}, live: null,
    plans: { e: { n: 'Extremitäten', items: [{ id: 'x', sets: 1 }], o: 2 }, b: { n: 'Torso B', items: [{ id: 'x', sets: 1 }], o: 3 }, a: { n: 'Torso A', items: [{ id: 'x', sets: 1 }], o: 1 } } };
  [[9, 'b'], [6, 'a'], [4, 'a']].forEach(([n, pl]) => { K4.log[tag(n)] = { x: [[50, 10]] }; K4.meta[tag(n)] = { dur: 600, plan: pl }; });
  const r = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K4 } }), s = r.page;
  await bereich(s, 'training');
  const plaene = () => s.$$eval('#v-training .rows.one .row', l => l.map(z => z.querySelector('.name').textContent + ':' + z.className.replace('row ', '') + ':' + z.querySelector('.glyph').textContent).join(' | '));
  /* Seit v126 steht die Liste fest in seiner Reihenfolge (von v106 bis v125 rückte nach oben, was dran ist), und die Überschrift zählt Einheiten eines Plans */
  P.ok('feste Reihenfolge der Liste (v126), Runde ohne Reihenfolge (G2): Torso A und Torso B abgehakt, Extremitäten offen mit leerem Ring; Überschrift „Plan“ mit „2 von 3 Einheiten“', (await plaene()) === 'Torso A:is-done: | Extremitäten:is-wait: | Torso B:is-done:' && /^Plan\s*2 von 3 Einheiten/.test(await text(s, '#v-training h2.sec')), (await plaene()) + ' · ' + (await text(s, '#v-training h2.sec')));
  /* Übungen (v90, v97): „Rudern“ war in den vier Wochen bis zur jüngsten Einheit dran (vor 4 Tagen), „Uralt“ zuletzt vor 60 Tagen → liegt in derselben Liste hinter der letzten Zeile
     „Weitere Übungen“ (bis v96 eine eigene, dritte Klappzeile unter „Einheiten“; seit v99 steht oben, was in einem Plan steht: „Rudern“, und „Uralt“ steht in keinem). Zu sind nur „Übungen“ und „Einheiten“ zu sehen; die Zeilen entstehen erst beim Aufklappen.
     Mit der Liste geht auch ihr älterer Teil wieder zu. Kein Plan trägt mehr ein Play-Zeichen: Jeder Kreis ist ein Ring mit Haken oder Zahl. */
  /* Seit v152 im Blatt „Plan“: oben der Umschalter „Übungen 1 | Einheiten n“, in der Liste die Zeile „Weitere Übungen“; jedes Öffnen des Blatts beginnt mit ihr zu */
  const kl = async () => [await text(s, '#osheet .o-seg button'), await text(s, '#osheet [data-fold]'), await text(s, '#osheet [data-k="ex"] .l > span')].join(' # ');
  /* Einheiten im laufenden Monat: Sie liegen 9, 6 und 4 Tage zurück, am Monatsanfang also zum Teil im Vormonat */
  const nE = [9, 6, 4].filter(n => tag(n).slice(0, 7) === heute.slice(0, 7)).length;
  await uebAuf(s); const offen = await kl();
  P.ok('Blatt „Plan“: Umschalter mit „Übungen 1“ und „Einheiten“, darunter Rudern und als letzte Zeile „Weitere Übungen“', offen === 'Übungen 1 | Einheiten ' + nE + ' # Weitere Übungen 1 # Rudern', offen);
  await s.click('#osheet [data-fold="uebungenAlt"]'); await s.waitForTimeout(60);
  P.ok('„Weitere Übungen“ offen: die Übung ohne Plan steht darunter', (await kl()) === 'Übungen 1 | Einheiten ' + nE + ' # Weitere Übungen 1 # Rudern | Uralt', await kl());
  await blattZu(s); await uebAuf(s);
  P.ok('Blatt zu und wieder auf: der ältere Teil ist wieder zu', (await kl()) === offen, await kl());
  await blattZu(s);
  // Kopfzeile (v97, v102): deckend bis 18 px vor ihrem unteren Rand, erst dort läuft sie aus (seit v102 über eine Maske, weil sie das Licht der Seite mitzeichnet). Bis v96 schien beim Scrollen die Wochenleiste hinter dem Titel durch (sein Bild vom 24.11.).
  P.ok('Kopfzeile deckt den Titel ganz, nur der untere Rand läuft aus', await s.evaluate(() => { const c = getComputedStyle(document.querySelector('.top')); return c.backgroundColor === 'rgb(10, 10, 11)' && /calc\(100% - 18px\)/.test(c.maskImage || c.webkitMaskImage || ''); }));
  P.ok('Pläne ohne Play-Zeichen: Ringe ohne Füllung', await s.evaluate(() => [...document.querySelectorAll('#v-training .rows.one .glyph')].every(g => !g.querySelector('path[d^="M5"]') && getComputedStyle(g).backgroundColor === 'rgba(0, 0, 0, 0)')));
  P.ok('Grund Graphit (seit v181, vorher Nachtblau); Blätter deckend eine Stufe heller ohne Milchglas (seit v277, vorher Glas) und rundum gerundet (v94)', await s.evaluate(() => { const c = getComputedStyle(document.querySelector('#xsheet')); return getComputedStyle(document.body).backgroundColor === 'rgb(10, 10, 11)' && c.backgroundColor === 'rgb(23, 23, 26)' && !/blur/.test(c.backdropFilter || c.webkitBackdropFilter || '') && parseFloat(c.borderBottomLeftRadius) >= 24; }));
  // Extremitäten heute trainiert: Alle drei waren dran → die Runde ist voll und bleibt mit drei Haken stehen (bis zur nächsten Einheit oder bis Montag)
  await blattZu(s); await s.click('#v-training [data-k=\"start\"][aria-label^="Extremitäten"]'); await s.waitForTimeout(250); await s.click('#l-items .chk'); await s.click('#l-save'); await s.waitForTimeout(200); await s.click('#rs-ok');
  P.ok('Runde voll und diese Woche trainiert: drei Haken, „3 von 3“', (await plaene()) === 'Torso A:is-done: | Extremitäten:is-done: | Torso B:is-done:' && (await text(s, '#v-training h2.sec')).includes('3 von 3'), await plaene());
  // Neuer Plan: hängt sich hinten an (Platz 4), obwohl „Arme“ nach Namen vorn stünde. Mit vier Plänen ist die Runde wieder offen: Die drei anderen waren dran, „Arme“ ist offen.
  /* Blatt „Plan“ (v126): „Anpassen“ in der Überschrift öffnet es; es zeigt die Einheiten in ihrer Reihenfolge mit der Zahl ihrer Übungen. „Einheit hinzufügen“ öffnet darüber das Blatt der Einheit. */
  const oListe = () => s.$$eval('#o-items .prow', l => l.map(z => z.querySelector('b').firstChild.textContent + ':' + z.querySelector('small').textContent).join(' | '));
  const oZuletzt = () => s.$$eval('#o-items .prow', l => l.map(z => (z.querySelector('.o-zl') || {}).textContent || '–').join(' | '));
  const platz = async () => Object.values((await gespeichert(s)).K.plans).filter(Boolean).sort((a, b) => a.o - b.o).map(p => p.n + ':' + p.o).join(' ');
  await s.click('#v-training h2.sec [data-k="ordnen"]'); await s.waitForTimeout(100);
  P.ok('„Anpassen“ öffnet das Blatt „Plan“ mit den drei Einheiten in ihrer Reihenfolge', await s.evaluate(() => document.querySelector('#osheet').open && document.querySelector('#os-title').textContent === 'Plan') && (await oListe()) === 'Torso A:1 Übung · 1 Satz · 10 min | Extremitäten:1 Übung · 1 Satz | Torso B:1 Übung · 1 Satz · 10 min', await oListe());
  /* seit 17.12. (seine Wahl A): je Einheit Übungen, Sätze und die übliche Dauer (Torso A zweimal 600 s = 10 min, Extremitäten eben unter einer Minute = keine), rechts wann zuletzt; oben der Name als Titel, darunter die Zahlen des Plans */
  P.ok('Blatt „Plan“: rechts „vor 4 Tagen“, „heute“, „vor 9 Tagen“; unter dem Titel „3 Einheiten · 1 Übung“', (await oZuletzt()) === 'vor 4 Tagen | heute | vor 9 Tagen' && (await text(s, '#o-sub')) === '3 Einheiten · 1 Übung', (await oZuletzt()) + ' # ' + (await text(s, '#o-sub')));
  P.ok('Blatt „Plan“ öffnet ohne Fokus im Namensfeld (am iPhone ginge sonst die Tastatur auf)', await s.evaluate(() => document.activeElement.tagName !== 'INPUT'), await s.evaluate(() => document.activeElement.id || document.activeElement.tagName));
  const oMass = await s.evaluate(() => { const q = x => document.querySelector(x).getBoundingClientRect(), f = q('#o-name'), st = q('.o-titel svg'), z = [...document.querySelectorAll('#o-items .prow')].map(e => e.getBoundingClientRect()), el = document.elementFromPoint(f.left + f.width / 2, f.top + f.height / 2);
    return { stift: Math.round(st.left - f.right), feld: el && el.id, luecke: Math.round(z[1].top - z[0].bottom), hoch: Math.round(Math.min(...z.map(e => e.height))), schrift: parseFloat(getComputedStyle(document.querySelector('#o-name')).fontSize) }; });
  P.ok('Blatt „Plan“: Stift direkt hinter dem Namen, das Feld liegt frei, Schrift ab 16 px; Einheiten in einer Fläche ohne Lücke, Zeilen ab 44 px', oMass.stift >= 4 && oMass.stift <= 12 && oMass.feld === 'o-name' && oMass.schrift >= 16 && oMass.luecke === 0 && oMass.hoch >= 44, JSON.stringify(oMass));
  await s.click('#o-add'); await s.waitForTimeout(100);
  P.ok('„Einheit hinzufügen“ öffnet das Blatt „Neue Einheit im Plan“ über dem Blatt „Plan“', (await text(s, '#ps-title')) === 'Neue Einheit im Plan' && await s.evaluate(() => document.querySelector('#osheet').open && document.querySelector('#psheet').open));
  await s.fill('#p-name', 'Arme'); await s.click('#p-add'); await s.fill('#uw-q', 'Rudern'); await s.press('#uw-q', 'Enter'); await s.waitForTimeout(80); await s.click('#psheet button[type="submit"]'); await s.waitForTimeout(200);   // Übung wählen (P1): Enter nimmt den genauen Namen
  const neuerPlan = Object.values((await gespeichert(s)).K.plans).find(p => p && p.n === 'Arme');
  P.ok('neue Einheit trägt Platz 4, ist offen und steht am Ende (auch im Blatt „Plan“, das offen bleibt)', (await plaene()) === 'Torso A:is-done: | Extremitäten:is-done: | Torso B:is-done: | Arme:is-wait:' && neuerPlan.o === 4 && (await oListe()).endsWith('| Arme:1 Übung · 3 Sätze') && (await oZuletzt()).endsWith('| –') && await s.evaluate(() => document.querySelector('#osheet').open && !document.querySelector('#psheet').open), (await plaene()) + ' · ' + (await oListe()));
  /* Ziehen am Griff: „Arme“ (Platz 4) über die erste Zeile → Arme 1, Torso A 2, Extremitäten 3, Torso B 4. Gespeichert wird sofort, Name und Übungen bleiben.
     Die Runde hängt seit G2 nicht mehr an den Plätzen: drei Haken bleiben, Arme ist offen, wo immer sie steht. */
  const ziehe = async (von, nach) => { const b = await s.evaluate(([a, z]) => { const l = [...document.querySelectorAll('#o-items .prow')], g = l[a].querySelector('.griff').getBoundingClientRect(), t = l[z].getBoundingClientRect(); return { x: g.left + g.width / 2, y: g.top + g.height / 2, zy: t.top + (z < a ? 4 : t.height - 4) }; }, [von, nach]);
    await s.mouse.move(b.x, b.y); await s.mouse.down(); await s.mouse.move(b.x, (b.y + b.zy) / 2, { steps: 4 }); await s.mouse.move(b.x, b.zy, { steps: 4 }); await s.mouse.up(); await s.waitForTimeout(150); };
  await ziehe(3, 0);
  const armeNach = Object.values((await gespeichert(s)).K.plans).find(p => p && p.n === 'Arme');
  P.ok('Arme an den Anfang gezogen: Plätze 1 bis 4 neu gespeichert, Name und Übungen bleiben, Blatt und Gym zeigen die neue Reihenfolge',
    (await platz()) === 'Arme:1 Torso A:2 Extremitäten:3 Torso B:4' && armeNach.items.length === 1 && (await oListe()) === 'Arme:1 Übung · 3 Sätze | Torso A:1 Übung · 1 Satz · 10 min | Extremitäten:1 Übung · 1 Satz | Torso B:1 Übung · 1 Satz · 10 min' && (await plaene()) === 'Arme:is-wait: | Torso A:is-done: | Extremitäten:is-done: | Torso B:is-done:', (await platz()) + ' · ' + (await oListe()) + ' · ' + (await plaene()));
  await ziehe(0, 3);
  P.ok('und wieder ans Ende gezogen: die alte Reihenfolge, Arme bleibt offen', (await platz()) === 'Torso A:1 Extremitäten:2 Torso B:3 Arme:4' && (await plaene()) === 'Torso A:is-done: | Extremitäten:is-done: | Torso B:is-done: | Arme:is-wait:', (await platz()) + ' · ' + (await plaene()));
  await s.click('#o-items .o-go[aria-label^="Torso A"]'); await s.waitForTimeout(100);
  P.ok('Tipp auf eine Zeile öffnet die Einheit: „Einheit im Plan“ mit ihrem Namen, löschen heißt „Aus dem Plan löschen“', (await text(s, '#ps-title')) === 'Einheit im Plan' && (await s.inputValue('#p-name')) === 'Torso A' && (await text(s, '#p-del')) === 'Aus dem Plan löschen');
  await s.click('#ps-close'); await s.click('#os-close'); await s.waitForTimeout(100);
  P.ok('beide Blätter sind zu', await s.evaluate(() => !document.querySelector('dialog[open]')));

  /* Einlesen: Die Datei führt „RUDERN“ unter der Kennung q1 und einen Plan „Torso A“ unter pp. Beides gibt es schon (x, a): Die Einheit hängt sich an x, der Plan ersetzt a, nichts steht doppelt da.
     Ein Name mit 50 Zeichen bleibt ganz (bis v86 wurden Namen nach 40 abgeschnitten). */
  const lang = 'Rudern von unten mit Brustauflage mit Neutralgriff';
  const dateiK = { ex: { q1: { n: 'RUDERN' }, q2: { n: lang, z: 8 } }, log: { [tag(2)]: { q1: [[55, 9]], q2: [[30, 8]] } }, plans: { pp: { n: 'Torso A', items: [{ id: 'q1', sets: 2 }, { id: 'q2', sets: 3 }], o: 1 } }, meta: { [tag(2)]: { dur: 1200, plan: 'pp' } } };
  await bereich(s, 'heute'); await s.setInputFiles('#bk-file', { name: 'datei.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, K: dateiK })) }); await s.waitForTimeout(300);
  const nach = (await gespeichert(s)).K, namen = Object.values(nach.ex).filter(Boolean).map(e => e.n).sort().join(' | ');
  P.ok('gleicher Name ist dieselbe Übung: keine zweite „Rudern“, die Einheit hängt an der vorhandenen', namen === 'RUDERN | ' + lang + ' | Uralt' && !!nach.log[tag(2)].x && !nach.log[tag(2)].q1 && nach.ex.q2.z === 8, namen + ' · ' + JSON.stringify(nach.log[tag(2)]));
  P.ok('gleicher Name ist derselbe Plan: weiter vier Pläne, „Torso A“ hat jetzt zwei Übungen, die Einheit nennt ihn', Object.values(nach.plans).filter(Boolean).length === 4 && !nach.plans.pp && nach.plans.a.items.map(i => i.id).join() === 'x,q2' && nach.meta[tag(2)].plan === 'a', JSON.stringify(nach.plans.a));
  await r.browser.close();

  /* Übernahme aus Alpha Progression (v88): „Sicherung einlesen“ nimmt die Datei „Workouts“ aus dessen Export, hier ein erfundener.
     Zwei Trainings am selben Tag werden eine Einheit (Dauer 0:30 + 1:00 = 90 min), „+15“ ist Zusatzgewicht 15 kg, „+0“ ein Satz ohne Gewicht, „Curls“ gibt es mit zwei Geräten (das Gerät steht hinter dem Namen),
     Sauna und Laufen fehlen, 24 Std. zählt nicht als Dauer, das Ziel 8 Wdh steht an der Übung. Der Plan des jüngsten Trainings ist „Plan X“: Tag 1 und Tag 3 heißen beide „Torso“
     und werden „Torso A“ (Dips, 2 Sätze) und „Torso B“ (Curls, 1 Satz). Die Datei mit den Plänen wird erkannt und abgewiesen. */
  const csv = ['"Torso · Tag 3 · Woche 2 · Plan X";"2026-03-02 18:00 Uhr";"30 Min."', '"1. Curls · Kurzhanteln · 10 Wdh"', '#;KG;WDH', '1;12.5;10', '',
    '"Torso · Tag 1 · Woche 2 · Plan X";"2026-03-02 10:00 Uhr";"1:00 Std."', '"1. Dips · Körpergewicht · 8 Wdh"', '#;KG;WDH', '1;+15;9', '2;+0;7', '"2. Sauna · Körpergewicht · 10 Wdh"', '#;KG;WDH', '1;+16;50',
    '"3. Laufen · Körpergewicht · 5 cm · 30 Min."', '#;KM;MIN.', '1;5.55;32:44', '', '"Alt · Einzelnes Workout";"2026-02-20 9:00 Uhr";"24 Std."', '"1. Curls · Langhantel · 10 Wdh"', '#;KG;WDH', '1;30;8', ''].join('\n');
  const e = await oeffnen(), wahl = (name, inhalt) => e.page.setInputFiles('#bk-file', { name, mimeType: 'text/csv', buffer: Buffer.from(inhalt) });
  await einstellungen(e.page);
  await wahl('Plaene.csv', '"Plan X · 52 Wochen";2026-01-01\n"Tag 1 · Torso"\n"1. Dips · Körpergewicht";"3 Sätze";"8 Wdh"\n'); await e.page.waitForTimeout(200);
  P.ok('Datei mit den Plänen: Hinweis auf die Datei „Workouts“, nichts eingelesen', (await text(e.page, '#bk-msg')).includes('„Workouts“') && !Object.keys(((await gespeichert(e.page)).K || {}).log || {}).length, await text(e.page, '#bk-msg'));
  await wahl('Workouts.csv', csv); await e.page.waitForTimeout(300);
  const aus = (await gespeichert(e.page)).K, an = Object.values(aus.ex).map(x => x.n + (x.z ? ' z' + x.z : '')).sort().join(' | '), dips = Object.keys(aus.ex).find(i => aus.ex[i].n === 'Dips');
  P.ok('Übernahme aus Alpha Progression auf einem leeren Gerät: drAlt 2000-01-01, ihre Einheiten kennen die alte 4.-Satz-Regel nicht (18.12., Prüfer)', aus.drAlt === '2000-01-01', String(aus.drAlt));
  P.ok('Übernahme: Meldung nennt Einheiten und Pläne', (await text(e.page, '#bk-msg')) === '2 Einheiten aus Alpha Progression übernommen, dazu die Pläne Torso A, Torso B. Du findest alles unter Training → Gym.', await text(e.page, '#bk-msg'));
  P.ok('Übernahme: Übungen mit Namen wie selbst eingetippt und Ziel, ohne Sauna und Laufen; Dips mit Körpergewicht, die Einheit trägt ihren Namen', an === 'Curls Kurzhanteln | Curls Langhantel | Dips z8' && aus.ex[dips].bw === 1 && aus.meta['2026-02-20'].n === 'Alt', an + ' · ' + JSON.stringify(aus.meta['2026-02-20']));
  P.ok('Übernahme: ein Tag, eine Einheit mit 90 min; Zusatzgewicht und Satz ohne Gewicht; 24 Std. zählt nicht', Object.keys(aus.log).sort().join() === '2026-02-20,2026-03-02' && aus.meta['2026-03-02'].dur === 5400 && JSON.stringify(aus.log['2026-03-02'][dips]) === '[[15,9],[0,7]]' && aus.meta['2026-02-20'].dur === 0, JSON.stringify(aus.meta));
  P.ok('Übernahme: Pläne „Torso A“ (Platz 1, Dips 2 Sätze) und „Torso B“ (Platz 2, Curls 1 Satz), die Einheit nennt Torso A', Object.values(aus.plans).map(p => p.n + ':' + p.o + ':' + p.items.map(i => aus.ex[i.id].n + ' ' + i.sets).join()).join(' | ') === 'Torso A:1:Dips 2 | Torso B:2:Curls Kurzhanteln 1' && aus.plans[aus.meta['2026-03-02'].plan].n === 'Torso A', JSON.stringify(aus.plans));
  await e.page.click('#es-close'); await bereich(e.page, 'training');
  P.enthaelt('beide Pläne stehen im Gym', await text(e.page, '#v-training .rows.one .name'), ['Torso A', 'Torso B']);
  await e.browser.close();

  // --- Übungen mit dem eigenen Körper, Name der Einheit, fest eingebaute Trainings (v89) ---
  /* Dips und Klimmzüge tragen bw (Übung mit Körpergewicht). Von v214 bis v302 rechneten sie mit Zusatzgewicht plus festen 90 kg; seit G1 (16.12.) mit dem Körpergewicht des Tages
     aus dem gleitenden Schnitt (hier eine Wiegung vor 30 Tagen: 75 kg an jedem Tag; mehr dazu in tests/rechnen.js).
     Dips: vor 10 Tagen +10 kg × 11 (85 × (1 + 11/30) = 116,17), heute +15 kg × 11 (90 × (1 + 11/30) = 123) → 90 / 85 − 1 = +5,9 % und Rekord.
     Klimmzüge: vor 10 Tagen +10 kg × 9 (85 × 1,3 = 110,5), heute ohne Zusatzgewicht × 12 (75 × 1,4 = 105) → 105 / 110,5 − 1 = −5,0 %, vergleichbar.
     Vorgabe Dips (Bereich 6–10 über z: 10, heute 11 geschafft; Schritt 5 kg, weil +10 und +15 vorkamen): +20 kg; Wdh aus der ganzen Last: 123 / 95 = 1,2947 → 8,8 → 8;
     die Spalte 1RM: 95 × (1 + 8/30) = 120,3.
     Die Einheit von heute hat keinen Plan, aber einen Namen („Pull A“): Er steht in der Liste wie sonst der Plan. */
  const K5 = { ex: { d: { n: 'Dips', bw: 1, z: 10 }, k: { n: 'Klimmzüge', bw: 1 } }, log: { [tag(10)]: { d: [[10, 11]], k: [[10, 9]] }, [heute]: { d: [[15, 11]], k: [[0, 12]] } },
    plans: { p: { n: 'Körper', items: [{ id: 'd', sets: 1 }], o: 1 } }, meta: { [heute]: { dur: 0, plan: null, n: 'Pull A' } }, live: null };
  const b5 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K5, W: { entries: { [tag(30)]: 75 } } } }), t = b5.page;
  await bereich(t, 'training'); await ehAuf(t);   // seit v148 in einer Leiste mit „Übungen“: immer nur eines offen
  P.ok('Einheit ohne Plan zeigt ihren Namen und den Pokal', (await text(t, '#osheet [data-k="day"][data-d="' + heute + '"]')).includes('Pull A') && (await t.$$('#osheet [data-k="day"][data-d="' + heute + '"] .pokal[aria-label="Rekord"]')).length === 1, await text(t, '#osheet [data-k="day"][data-d="' + heute + '"]'));
  await uebAuf(t); await t.click('#osheet [data-fold="uebungenAlt"]');   // Klimmzüge stehen in keinem Plan: seit v99 hinter „Weitere Übungen“
  const blattVon = async name => { await t.click('#osheet [data-k="ex"]:has-text("' + name + '")'); await t.waitForTimeout(150); const x = [await text(t, '#x-stats .fig'), await text(t, '#x-recap .lastx:first-child .note'), await text(t, '#x-recap .lastx:first-child .lt-r')].join(' # '); await t.click('#xs-close'); return x; };
  const dipsK = await blattVon('Dips'), klimm = await blattVon('Klimmzüge');
  P.ok('Dips mit 75 kg Körpergewicht: Zusatzgewicht 15 kg, 1RM 123 nach Epley (90 × 11), „+5,9 %“ (seit v217 ohne „1 Satz besser“)', dipsK.includes('15kg Zusatzgewicht') && dipsK.includes('123kg 1RM max') && dipsK.includes('Pull A +5,9 %') && !dipsK.includes('Satz besser') && dipsK.endsWith('1 15 11 123'), dipsK);
  P.ok('Klimmzüge: ohne Zusatzgewicht nach einem Satz mit ist vergleichbar: „−5,0 %“ (75 × 12 = 105 ÷ 85 × 9 = 110,5, Epley) (seit v217 ohne „1 Satz schwächer“)', klimm === '10kg Zusatzgewicht | 110,5kg 1RM max | 2 Einheiten # Heute · Pull A −5,0 % # 1 – 12 105', klimm);
  await blattZu(t); await t.click('#v-training [data-k=\"start\"]'); await t.waitForTimeout(300);
  const v5 = await t.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [...z.children].slice(1, 4).map(c => c.textContent).join('×')).join(' '));
  P.ok('Vorgabe mit der ganzen Last (G1): oben angekommen +5 kg, 123 / 95 → 8 Wdh: 20 × 8; die Spalte 1RM mit 75 kg (95 × 8 = 120,3)', v5 === '20×8×120,3', v5);
  await t.click('#l-del'); await t.click('#l-del'); await b5.browser.close();

  /* Fest eingebaute Pläne (Block start-gym, v89 bis v302) gibt es seit G3 (16.12.) nicht mehr: Auch ein echter erster Start (o.historie: der Browser gibt sich nicht als
     ferngesteuert zu erkennen) beginnt leer, ohne Plan, ohne Übung und ohne den Merker takt.start. Gegenfall sein Gerät: Wer die drei Pläne schon hat (und den Merker), behält sie
     unverändert, auch über das Neuladen. */
  const h6 = await oeffnen({ historie: true }), u = h6.page, K6 = (await gespeichert(u)).K || {};
  const merker6 = await u.evaluate(() => [localStorage.getItem('takt.start'), localStorage.getItem('takt.neu'), localStorage.getItem('takt.gymAlt')].join('|'));
  P.ok('G3: echter erster Start ist leer: kein Plan, keine Übung, keine Einheit, kein Merker; im Dokument steht kein Block start-gym mehr', !Object.keys(K6.plans || {}).length && !Object.keys(K6.ex || {}).length && !Object.keys(K6.log || {}).length && merker6 === '||' && !(await u.$('#start-gym')), JSON.stringify(K6).slice(0, 200) + ' · ' + merker6);
  { const START6 = JSON.parse(require('fs').readFileSync(require('path').resolve(__dirname, 'start-gym.json'), 'utf8'));
    await u.evaluate(k => { localStorage.setItem('takt.v1', JSON.stringify({ S: { routines: [], running: null }, LY: {}, K: Object.assign({ log: {}, meta: {}, live: null }, k) })); localStorage.setItem('takt.start', '2026-11-20'); }, START6);
    await u.reload(); await u.waitForTimeout(300);
    const K6b = (await gespeichert(u)).K;
    P.ok('G3, Gegenfall sein Gerät: die drei Pläne und 15 Übungen bleiben, wie sie sind; Dips und Klimmzüge mit Körpergewicht', Object.values(K6b.plans).filter(Boolean).length === 3 && Object.values(K6b.ex).filter(Boolean).length === 15 && Object.values(K6b.ex).filter(x => x.bw).map(x => x.n).sort().join() === 'Dips,Klimmzüge weit mit Obergriff' && JSON.stringify(K6b.plans) === JSON.stringify(START6.plans), JSON.stringify(K6b.plans).slice(0, 200)); }
  await bereich(u, 'training');
  /* Seine Reihenfolge steht in den Plänen (o); seit G2 sind die Ringe leer, bis die Einheit trainiert ist */
  const reihe6 = Object.values((await gespeichert(u)).K.plans).filter(Boolean).sort((a, b) => a.o - b.o).map(x => x.n).join(' | ');
  const ringe6 = await u.$$eval('#v-training .rows.one .row', l => l.map(r => r.querySelector('.name').textContent + ':' + r.querySelector('.glyph').textContent).join(' | '));
  P.ok('seine drei Pläne in seiner Reihenfolge (Torso A, Extremitäten, Torso B), die Ringe sind leer', reihe6 === 'Torso A | Extremitäten | Torso B' && ringe6 === 'Torso A: | Extremitäten: | Torso B:', reihe6 + ' · ' + ringe6);
  await u.evaluate(() => { const d = JSON.parse(localStorage.getItem('takt.v1')), id = Object.keys(d.K.plans).find(k => d.K.plans[k].n === 'Torso B'); delete d.K.plans[id]; localStorage.setItem('takt.v1', JSON.stringify(d)); });
  await u.reload(); await u.waitForTimeout(300);
  P.ok('ein gelöschter Plan bleibt nach dem Neuladen weg (nichts wird je wieder eingelesen)', Object.values((await gespeichert(u)).K.plans).filter(Boolean).length === 2);
  /* „Neu beginnen“ (v112 bis v165) löschte einmal je Gerät alle Einheiten vor dem 23.11.2026. Seit v166 ausgebaut: Auch ohne den Merker takt.neu bleibt beim Start alles, wie es gespeichert ist. */
  await u.evaluate(() => { const d = JSON.parse(localStorage.getItem('takt.v1'));
    d.K = { ex: { u: { n: 'Uralt' }, b: { n: 'Bank', z: 10, st: 5 } }, log: { '2026-11-20': { u: [[10, 10]], b: [[40, 10]] }, '2026-11-23': { b: [[40, 11]] } }, plans: {}, meta: { '2026-11-20': { dur: 600, plan: null } }, live: null };
    localStorage.setItem('takt.v1', JSON.stringify(d)); localStorage.removeItem('takt.neu'); });
  await u.reload(); await u.waitForTimeout(300);
  const K6n = (await gespeichert(u)).K;
  P.ok('Start ohne Merker takt.neu: Einheiten vor dem 23.11.2026 und ihre Übungen bleiben, nichts wird gelöscht', Object.keys(K6n.log).join() === '2026-11-20,2026-11-23' && Object.keys(K6n.ex).sort().join() === 'b,u' && K6n.meta['2026-11-20'].dur === 600 && (await u.evaluate(() => localStorage.getItem('takt.neu') + '|' + localStorage.getItem('takt.gymAlt'))) === 'null|null', JSON.stringify(K6n.log));
  await h6.browser.close();

  // --- Runde ohne Reihenfolge (G2, 16.12.; v93 bis v302: der Reihe nach, mit „dran“ und Überspringen) ---
  /* Sein Fall (16.12.): „nicht wieder bei Einheit 1 anfangen, wenn 2 übersprungen und 3 gemacht, vielleicht macht man ja dann Einheit 2 später“.
     Torso A (Platz 1) vor 9 Tagen, Torso B (Platz 3) vor 8 Tagen, also sicher vor dem Montag dieser Woche: Beide haben ihren Haken, Extremitäten (Platz 2) ist offen und bleibt es
     über die Woche hinaus. Nichts ist „dran“, es gibt keinen Hauptknopf und keinen Knopf zum Überspringen; ein Tipp auf die Zeile startet. */
  const K7 = () => ({ ex: { x: { n: 'Rudern' } }, log: {}, meta: {}, live: null,
    plans: { a: { n: 'Torso A', items: [{ id: 'x', sets: 1 }], o: 1 }, e: { n: 'Extremitäten', items: [{ id: 'x', sets: 1 }], o: 2 }, b: { n: 'Torso B', items: [{ id: 'x', sets: 1 }], o: 3 } } });
  const mit = (k, liste) => { liste.forEach(([n, pl]) => { k.log[tag(n)] = { x: [[50, 10]] }; k.meta[tag(n)] = { dur: 600, plan: pl }; }); return k; };
  const reiheVon = pg => pg.$$eval('#v-training .rows.one .row', l => l.map(z => z.querySelector('.name').textContent + ':' + z.className.replace('row ', '') + (z.querySelector('.glyph').textContent.trim() ? ':Zahl' : '') + (z.querySelector('[data-k="skip"]') ? ':Knopf' : '')).join(' | '));
  const o7 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: mit(K7(), [[9, 'a'], [8, 'b']]) } }), v = o7.page;
  await bereich(v, 'training');
  const K7vor = (await gespeichert(v)).K;
  P.ok('G2: 1 und 3 gemacht, 2 ausgelassen: Torso A und Torso B abgehakt, Extremitäten offen; kein „dran“, keine Platznummer, kein Knopf zum Überspringen, „2 von 3“', (await reiheVon(v)) === 'Torso A:is-done | Extremitäten:is-wait | Torso B:is-done' && (await text(v, '#v-training h2.sec')).includes('2 von 3 Einheiten'), await reiheVon(v) + ' · ' + await text(v, '#v-training h2.sec'));
  P.ok('G2: kein Hauptknopf „… starten“, nur die Zeile „Zuletzt“ in ihrer Hülle', !(await v.$('#v-training .k-los')) && !(await v.$('#v-training .primary[data-k="start"]')) && (await text(v, '#v-training [data-blk="k-start"] .k-zul')).startsWith('Zuletzt Torso B'), await text(v, '#v-training [data-blk="k-start"]'));
  P.ok('G2: die Zeile nennt sich „Extremitäten starten“, die abgehakte „…, in dieser Runde schon trainiert“', (await v.getAttribute('#v-training [data-k="start"][data-id="e"]', 'aria-label')) === 'Extremitäten starten' && (await v.getAttribute('#v-training [data-k="start"][data-id="a"]', 'aria-label')) === 'Torso A starten, in dieser Runde schon trainiert');
  P.ok('G2: Ansehen ändert nichts am Gespeicherten', JSON.stringify((await gespeichert(v)).K) === JSON.stringify(K7vor));
  // Tipp auf die offene Zeile startet sie; gespeichert ist die Runde voll: drei Haken, „3 von 3“
  await v.click('#v-training [data-k="start"][data-id="e"]'); await v.waitForTimeout(250);
  P.ok('G2: Tipp auf die Zeile startet das Training dieser Einheit', await v.evaluate(() => document.querySelector('#lsheet').open) && (await gespeichert(v)).K.live.plan === 'e');
  await v.click('#l-items .chk'); await v.click('#l-save'); await v.waitForTimeout(200); await v.click('#rs-ok'); await v.waitForTimeout(100);
  P.ok('G2: die ausgelassene Einheit später gemacht: Runde voll, drei Haken, „3 von 3“', (await reiheVon(v)) === 'Torso A:is-done | Extremitäten:is-done | Torso B:is-done' && (await text(v, '#v-training h2.sec')).includes('3 von 3'), await reiheVon(v));
  await v.reload(); await v.waitForTimeout(300); await bereich(v, 'training');
  P.ok('G2: nach dem Neuladen gleich', (await reiheVon(v)) === 'Torso A:is-done | Extremitäten:is-done | Torso B:is-done', await reiheVon(v));
  await o7.browser.close();
  /* Alte Daten: Einträge „übersprungen“ (K.aus, v93 bis v302) bleiben gespeichert und zählen nicht mehr. Torso A heute, Extremitäten und Torso B früher heute „übersprungen“:
     ein Haken, zwei offen, „1 von 3“ (bis v302: Runde voll). */
  const rf = [];
  { const k8 = mit(K7(), [[0, 'a']]); k8.aus = { [heute]: { e: 1, b: 1 } };
    const r8 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: k8 } }), y8 = r8.page; await bereich(y8, 'training');
    P.ok('G2: alte Einträge „übersprungen“ zählen nicht: ein Haken, zwei offen, „1 von 3“; gespeichert bleiben sie', (await reiheVon(y8)) === 'Torso A:is-done | Extremitäten:is-wait | Torso B:is-wait' && (await text(y8, '#v-training h2.sec')).includes('1 von 3') && JSON.stringify((await gespeichert(y8)).K.aus) === JSON.stringify({ [heute]: { e: 1, b: 1 } }), await reiheVon(y8) + ' · ' + JSON.stringify((await gespeichert(y8)).K.aus));
    rf.push(...r8.fehler); await r8.browser.close(); }
  /* Volle Runde aus der Vorwoche (vor 10, 9 und 8 Tagen): Seine Regel vom 24.11. bleibt, montags beginnt die neue → nichts abgehakt, keine Zahl in der Überschrift. */
  { const r9 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: mit(K7(), [[10, 'a'], [9, 'e'], [8, 'b']]) } }); await bereich(r9.page, 'training');
    P.ok('G2: volle Runde aus der Vorwoche: neue Runde, nichts abgehakt', (await reiheVon(r9.page)) === 'Torso A:is-wait | Extremitäten:is-wait | Torso B:is-wait' && !(await text(r9.page, '#v-training h2.sec')).includes(' von '), await reiheVon(r9.page));
    rf.push(...r9.fehler); await r9.browser.close(); }
  /* Nach einer vollen Runde (vor 12, 11, 10 Tagen) beginnt die nächste Einheit die neue: Extremitäten heute → nur sie ist abgehakt, „1 von 3“.
     Gegenfall doppelt: Torso A vor 9 und vor 8 Tagen, Torso B vor 7 → zwei Haken, Extremitäten offen (die zweite Einheit Torso A beginnt keine neue Runde). */
  { const r10 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: mit(K7(), [[12, 'a'], [11, 'e'], [10, 'b'], [0, 'e']]) } }); await bereich(r10.page, 'training');
    P.ok('G2: nach voller Runde beginnt die nächste Einheit die neue: nur Extremitäten abgehakt, „1 von 3“', (await reiheVon(r10.page)) === 'Torso A:is-wait | Extremitäten:is-done | Torso B:is-wait' && (await text(r10.page, '#v-training h2.sec')).includes('1 von 3'), await reiheVon(r10.page));
    rf.push(...r10.fehler); await r10.browser.close();
    const r11 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: mit(K7(), [[9, 'a'], [8, 'a'], [7, 'b']]) } }); await bereich(r11.page, 'training');
    P.ok('G2, Gegenfall: dieselbe Einheit zweimal beginnt keine neue Runde: Torso A und Torso B abgehakt, Extremitäten offen', (await reiheVon(r11.page)) === 'Torso A:is-done | Extremitäten:is-wait | Torso B:is-done', await reiheVon(r11.page));
    rf.push(...r11.fehler); await r11.browser.close(); }
  /* Laufendes Training im Vollbild (v96, sein Wunsch: „ganzer Bildschirm … will Fokus darauf“). Ein Plan mit einer Übung und drei Sätzen, ohne frühere Einheit:
     Das Blatt deckt den ganzen Bildschirm (390 × 844), seit v277 deckend #17171A wie jedes Blatt (v101 bis v276 Glas auf ::backdrop, v98 bis v100 deckend #1C1C1E), ohne Rundung und ohne Milchglas; die Knöpfe zum Beenden stehen unten am Bildschirm.
     „+ Satz“, „− Satz“ und „Übung entfernen“ stehen erst nach einem Tipp auf „…“ da. Schließen lässt das Training weiterlaufen; nach einem Neuladen steht es von selbst wieder im Vollbild da,
     außer die Adresse verlangt eine Schnelleingabe (?neu=notiz). */
  const o10 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Rudern' } }, log: {}, meta: {}, live: null, plans: { p: { n: 'Torso', items: [{ id: 'a', sets: 3 }], o: 1 } } } } }), f = o10.page;
  await bereich(f, 'training'); await blattZu(f); await f.click('#v-training [data-k=\"start\"]'); await f.waitForTimeout(250);
  const voll = () => f.evaluate(() => { const d = document.querySelector('#lsheet'), r = d.getBoundingClientRect(), c = getComputedStyle(d);
    return [d.open, Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height), c.backgroundColor, parseFloat(c.borderTopLeftRadius), /blur/.test(c.backdropFilter || '')].join(' ') + ' # ' + (b => b.backgroundColor + ' ' + /blur/.test(b.backdropFilter || ''))(getComputedStyle(d, '::backdrop')); });
  P.ok('Training starten öffnet das Vollbild: ganzer Bildschirm ohne Rundung, deckend in der Farbe der Blätter (v277), dahinter dieselbe Farbe', (await voll()) === 'true 0 0 390 844 rgb(23, 23, 26) 0 false # rgb(23, 23, 26) false', await voll());
  const unten = await f.evaluate(() => Math.round(document.querySelector('#l-del').getBoundingClientRect().bottom));
  P.ok('„Beenden“ und „Verwerfen“ stehen unten am Bildschirm', unten > 844 - 40 && unten <= 844 && await f.isVisible('#l-save'), String(unten));
  P.ok('die Seite dahinter bleibt Graphit; Flächen im Vollbild durchscheinend (Weiß mit 12 % Deckkraft im Blatt)', (await f.evaluate(() => getComputedStyle(document.body).backgroundColor + ' ' + getComputedStyle(document.querySelector('#l-w')).backgroundColor)) === 'rgb(10, 10, 11) rgba(255, 255, 255, 0.12)');
  const saetzeF = () => f.$$eval('#l-items .lx > .lt > .lt-r', l => l.length);
  P.ok('ohne Tipp auf „…“: unter dem Namen und unter den Sätzen nichts (v209)', !(await f.$('#l-items [data-la="addset"], #l-items [data-la="schritt"], #l-items [data-la="ziel"], #l-items .lx-pm')) && (await saetzeF()) === 3);
  await f.click('#l-items [data-la="menu"]');
  P.ok('Tipp auf „…“: Sätze − 3 +, Schritt, Überspringen, Austauschen, Übung entfernen (v209)', (await f.$$eval('#l-items .lx-pm > *', l => l.map(e => e.tagName === 'I' ? '|' : e.textContent).join(' '))) === 'Sätze−3+ Schritt 2,5 kgändern Dropsatzaus | Überspringen Austauschen | Übung entfernen', await f.$$eval('#l-items .lx-pm > *', l => l.map(e => e.tagName === 'I' ? '|' : e.textContent).join(' ')));
  await f.click('#l-items [data-la="addset"]');
  P.ok('„+“: vier Sätze, das Menü bleibt offen und zeigt 4', (await saetzeF()) === 4 && (await text(f, '#l-items .lx-pz b')) === '4');
  await f.click('#l-items [data-la="rmset"]'); await f.click('#l-items [data-la="rm"]');
  P.ok('„−“: wieder drei; „Übung entfernen“ fragt erst nach', (await saetzeF()) === 3 && (await text(f, '#l-items [data-la="rm"]')) === 'Wirklich entfernen?');
  await f.click('#l-items [data-la="menu"]');
  P.ok('zweiter Tipp auf „…“ schließt das Menü, die Übung bleibt', !(await f.$('#l-items .lx-pm')) && (await saetzeF()) === 3);
  await f.click('#l-items [data-la="menu"]'); await f.click('#l-items [data-la="rmset"]'); await f.click('#l-items [data-la="rmset"]');
  P.ok('bei einem Satz ist „−“ aus', (await saetzeF()) === 1 && await f.isDisabled('#l-items [data-la="rmset"]'));
  await f.click('#l-items [data-la="addset"]'); await f.click('#l-items [data-la="addset"]'); await f.click('#lform .lx-k');
  P.ok('Tipp daneben schließt das Menü, drei Sätze', !(await f.$('#l-items .lx-pm')) && (await saetzeF()) === 3);
  const breit = await f.evaluate(() => { const d = document.querySelector('#lsheet'); return d.scrollWidth <= d.clientWidth; });
  await f.setViewportSize({ width: 320, height: 568 });
  P.ok('nichts ragt seitlich hinaus (390 und 320 px)', breit && await f.evaluate(() => { const d = document.querySelector('#lsheet'); return d.scrollWidth <= d.clientWidth && d.getBoundingClientRect().width === 320; }));
  await f.setViewportSize({ width: 390, height: 844 });
  await f.click('#ls-close'); await f.waitForTimeout(100);
  P.ok('Schließen: Das Training läuft weiter, die Karte steht im Bereich', !(await f.evaluate(() => document.querySelector('#lsheet').open)) && !!(await gespeichert(f)).K.live && !!(await f.$('#v-training [data-k="live"]')));
  await f.goto(f.url().split('#')[0]); await f.waitForTimeout(300);
  P.ok('App neu geladen, während ein Training läuft: Sie öffnet von selbst im Vollbild auf dem Training', (await voll()) === 'true 0 0 390 844 rgb(23, 23, 26) 0 false # rgb(23, 23, 26) false' && await f.isVisible('#l-w'), await voll());
  await f.goto(f.url().split('#')[0].split('?')[0] + '?neu=notiz'); await f.waitForTimeout(300);
  P.ok('mit Schnelleingabe in der Adresse bleibt das Vollbild zu, das Training läuft weiter', !(await f.evaluate(() => document.querySelector('#lsheet').open)) && !!(await gespeichert(f)).K.live);
  await o10.browser.close();
  /* Übungen nach Muskelgruppe (v99, sein Wunsch: „nur die Übungen aktuell aus meinem Plan und unterteilt in Rücken, Brust, Arme, Beine“).
     Plan 1: Bankdrücken, Latzug, Seitheben, Beinpresse. Plan 2: Curls, Rudern mit Brustauflage, Dips, Latzug (steht nur einmal). „Kniebeuge“ steht in keinem Plan.
     Platz in den Plänen: Bankdrücken 0, Latzug 1, Seitheben 2, Beinpresse 3, Curls 4, Rudern 5, Dips 6. Gruppen aus dem Namen: Latzug und Rudern → Rücken („Brustauflage“ macht
     daraus keine Brust), Bankdrücken → Brust, Curls → Arme, Beinpresse → Beine, Seitheben → keine der vier (Sonstige). Dips wären Arme, tragen aber gespeichert „brust“: Das Gespeicherte gilt.
     Also: Rücken: Latzug, Rudern · Brust: Bankdrücken, Dips · Arme: Curls · Beine: Beinpresse · Sonstige: Seitheben; rechts steht 7, dahinter „Weitere Übungen 1“.
     Curls im Blatt auf „Brust“ gestellt: Brust wird Bankdrücken (0), Curls (4), Dips (6), die Überschrift „Arme“ entfällt. Eine unbekannte Gruppe in den Daten („quatsch“) wird beim Laden verworfen. */
  const o11 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: { log: { [tag(3)]: { a: [[60, 10]] } }, meta: {}, live: null,
    ex: { a: { n: 'Latzug' }, b: { n: 'Bankdrücken' }, c: { n: 'Curls' }, d: { n: 'Beinpresse' }, e: { n: 'Rudern mit Brustauflage' }, f: { n: 'Seitheben' }, g: { n: 'Dips', g: 'brust' }, h: { n: 'Kniebeuge', g: 'quatsch' } },
    plans: { p: { n: 'Eins', o: 1, items: [{ id: 'b', sets: 3 }, { id: 'a', sets: 3 }, { id: 'f', sets: 3 }, { id: 'd', sets: 3 }] }, q: { n: 'Zwei', o: 2, items: [{ id: 'c', sets: 3 }, { id: 'e', sets: 3 }, { id: 'g', sets: 3 }, { id: 'a', sets: 3 }] } } } } }), gp = o11.page;
  await bereich(gp, 'training'); await uebAuf(gp); await gp.waitForTimeout(100);
  const gListe = () => gp.evaluate(() => [...document.querySelector('#o-mehr ul').children].map(li => li.classList.contains('grp') ? '[' + li.textContent + ']' : li.querySelector('[data-fold]') ? li.textContent.trim() : li.querySelector('.l > span').textContent).join(' '));
  P.ok('Übungen: nur die aus den Plänen, in der Reihenfolge der Pläne, unterteilt nach Gruppe; der Rest hinter „Weitere Übungen“', (await gListe()) === '[Rücken] Latzug Rudern mit Brustauflage [Brust] Bankdrücken Dips [Arme] Curls [Beine] Beinpresse [Sonstige] Seitheben Weitere Übungen1' && (await text(gp, '#osheet [data-o="uebungen"]')) === 'Übungen 7', await gListe());
  await uebAuf(gp); await gp.click('#osheet [data-k="ex"]:has-text("Curls")'); await gp.waitForTimeout(150);
  /* seit P1 im Blatt „Übung bearbeiten“ (über „…“ oben rechts im Blatt der Übung), mit „Sonstige“ als fünfter Wahl */
  await gp.click('#xs-mehr'); await gp.waitForTimeout(100);
  P.ok('Übung bearbeiten: Gruppe aus dem Namen vorgewählt (Arme)', (await text(gp, '#ub-grp [aria-pressed="true"]')) === 'Arme' && (await text(gp, '#ub-grp .chip')) === 'Rücken | Brust | Arme | Beine | Sonstige', await text(gp, '#ub-grp .chip'));
  await gp.click('#ub-grp [data-v="brust"]'); await gp.click('#ub-save'); await gp.waitForTimeout(150);
  const gex = (await gespeichert(gp)).K.ex;
  P.ok('Gruppe gewählt und gespeichert: Curls stehen unter Brust, „Arme“ entfällt', gex.c.g === 'brust' && (await gListe()) === '[Rücken] Latzug Rudern mit Brustauflage [Brust] Bankdrücken Curls Dips [Beine] Beinpresse [Sonstige] Seitheben Weitere Übungen1', await gListe());
  P.ok('gespeicherte Gruppe bleibt beim Laden, eine unbekannte wird verworfen', gex.g.g === 'brust' && !gex.h.g, JSON.stringify(gex));
  await o11.browser.close();
  /* Pausen-Uhr (seit v106 nur ein laufender Timer, sein Wunsch: „nur als laufender Timer ohne Grenze oder Signal“). Die Uhr der Seite steht auf dem 15. des laufenden Monats, 12 Uhr,
     und läuft nur, wenn der Test sie vorstellt; die iPhone-Hülle ist nachgestellt und sammelt, was hinausgeht. Plan mit einer Übung „Rudern“ und drei Sätzen.
     Vor dem ersten Satz steht „Pause“. Erster Satz abgehakt, 5 s später „0:05“, 90 s später „1:35“, nach 10 Minuten „10:35“ (keine Grenze). Zweiter Satz abgehakt: wieder „0:00“.
     Die Kapsel ist kein Knopf, oben neben der Gesamtzeit steht keine Pause (die Angabe steht nur einmal); ohne Pausen-Timer (aus, v241) geht an die iPhone-App keine Nachricht „pause“, und es gibt keinen Impuls „erfolg“. */
  const hStub = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
  const mitte = new Date(+heute.slice(0, 4), +heute.slice(5, 7) - 1, 15, 12);
  const o12 = await oeffnen({ uhr: mitte, skript: hStub, daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Rudern' } }, log: {}, meta: {}, live: null, plans: { p: { n: 'Torso', items: [{ id: 'a', sets: 3 }], o: 1 } } } } }), z = o12.page;
  const vor = async ms => { await z.clock.fastForward(ms); await z.waitForTimeout(60); };
  const kapsel = () => z.evaluate(() => document.querySelector('#l-rest-t').textContent + ' | ' + document.querySelector('.ls-t').textContent.replace(/[\d:]/g, '').trim());
  await bereich(z, 'training'); await blattZu(z); await z.click('#v-training [data-k=\"start\"]'); await z.waitForTimeout(200);
  await zahlWahl(z, '#l-w', '40'); await zahlWahl(z, '#l-r', '10');
  const vor1 = await kapsel(); await z.click('#l-items .chk'); await vor(5000); const fuenf = await kapsel();
  await vor(90000); const p95 = await kapsel(); await vor(540000); const zehn = await kapsel();
  P.ok('Pause zählt nach dem Satz hoch, ohne Grenze: „Pause“, dann 0:05, 1:35, 10:35; oben steht nur die Gesamtzeit', vor1 === 'Pause | ' && fuenf === '0:05 | ' && p95 === '1:35 | ' && zehn === '10:35 | ', [vor1, fuenf, p95, zehn].join(' · '));
  await z.click('#l-items .chk'); await z.waitForTimeout(80);
  P.ok('nächster Satz abgehakt: die Pause beginnt wieder bei 0:00', (await kapsel()) === '0:00 | ', await kapsel());
  const art = await z.evaluate(() => ({ knopf: document.querySelector('#l-rest').tagName, pause: window.__post.filter(m => m.art === 'pause').length, erfolg: window.__post.filter(m => m.art === 'haptik' && m.w === 'erfolg').length }));
  P.ok('ohne eingestellte Pause kein Signal: keine Nachricht „pause“ an die iPhone-App, kein Impuls; die Zahl ist seit 17.12. ein Knopf (öffnet „Pause“, tests/pause.js)', art.knopf === 'BUTTON' && art.pause === 0 && art.erfolg === 0, JSON.stringify(art));
  await z.click('#l-save'); await z.waitForTimeout(200); await z.click('#rs-ok');
  /* Training von der Apple Watch (v103): Die iPhone-App übergibt es wie einen Lauf über den Eingang. Heute (15., 18 Uhr) 3720 s mit Puls 120, 130, 140 → 62 min, Ø Puls 130.
     Dieselbe Kennung noch einmal mit Puls 140 und 150 bessert nach (145). Ein zweites, kürzeres Training am selben Tag (600 s) verdrängt das erste nicht.
     Im Blatt der Einheit von heute steht „Apple Watch · 62 min · Ø Puls 145“. Meldet die iPhone-App für einen anderen Tag (den 14.) nur ein Training ohne Puls (45 min),
     steht dort „Puls fehlt noch“; ohne Training auf der Uhr gibt es die Zeile nicht. */
  const t18 = new Date(mitte.getFullYear(), mitte.getMonth(), 15, 18).getTime(), tag15 = heute.slice(0, 8) + '15', tag14 = heute.slice(0, 8) + '14', tag13 = heute.slice(0, 8) + '13';
  const ein = (id, gym) => z.evaluate(a => window.TrackHuelle.eingang([{ id: a[0], art: 'gym', t: Date.now(), gym: a[1] }]), [id, gym]);
  await ein('a1', { id: 'g1', t: t18, s: 3720, pu: [120, 130, 140] });
  const erst = JSON.stringify((await gespeichert(z)).K.uhr[tag15]);
  await ein('a2', { id: 'g1', t: t18, s: 3720, pu: [140, 150] }); await ein('a3', { id: 'g2', t: t18 + 5 * 3600000, s: 600, pu: [100] });
  P.ok('Training von der Uhr: 3720 s, Puls 130; nachgeliefert 145; ein kürzeres zweites verdrängt es nicht', erst === '{"s":3720,"hr":130,"h":"g1"}' && JSON.stringify((await gespeichert(z)).K.uhr[tag15]) === '{"s":3720,"hr":145,"h":"g1"}', erst + ' → ' + JSON.stringify((await gespeichert(z)).K.uhr));
  /* Einheiten am 14. und 13. dazulegen (das Training von eben liegt auf dem 15.), dann die Auskunft der iPhone-App für den 14. */
  await z.evaluate(a => { const d = JSON.parse(localStorage.getItem('takt.v1')); d.K.log[a[0]] = { a: [[40, 10]] }; d.K.log[a[1]] = { a: [[40, 10]] }; localStorage.setItem('takt.v1', JSON.stringify(d)); }, [tag14, tag13]);
  await z.reload(); await z.waitForTimeout(300);
  await z.evaluate(a => window.TrackHuelle.info({ app: '1.0', gym: { letzte: [{ von: a, bis: a + 45 * 60000, puls: 0 }] } }), new Date(mitte.getFullYear(), mitte.getMonth(), 14, 17).getTime());
  await bereich(z, 'training'); await ehAuf(z); await z.waitForTimeout(100);
  const zeileUhr = async d => { await einheitAuf(z, d); const t = await z.evaluate(() => { const e = document.querySelector('#k-uhr'); return e.hidden ? '(keine)' : e.textContent; }); await z.click('#ks-close'); await z.waitForTimeout(80); return t; };
  const uhr3 = [await zeileUhr(tag15), await zeileUhr(tag14), await zeileUhr(tag13)].join(' # ');
  P.ok('Blatt der Einheit nennt Dauer und Puls von der Uhr; ohne Puls „fehlt noch“; ohne Training auf der Uhr keine Zeile', uhr3 === 'Apple Watch · 62 min · Ø Puls 145 # Apple Watch · 45 min · Puls fehlt noch # (keine)', uhr3);
  await o12.browser.close();
  /* Pausen-Timer (v241, sein Wunsch 9.12.: „in Einstellungen, wie lange der Timer geht, und dann Mitteilung, wenn die Zeit erreicht ist“). Uhr und Hülle wie eben.
     Einstellungen → Gym → Pause: „1:30“. Erster Satz abgehakt: an die iPhone-App geht { art: 'pause', sek: 90, text: 'Rudern · Satz 2 von 3' }. Nach 89 s ist die Zahl noch nicht grün,
     nach 91 s grün mit genau einem Impuls „erfolg“ (zählt weiter hoch). Nächster Satz: wieder 90 s, nicht mehr grün. Training beendet: sek 0 streicht die Mitteilung.
     Gespeichert ist E.pz 90; „Aus“ löscht es, eine unbekannte Zahl wird beim Laden verworfen. */
  {
    const o13 = await oeffnen({ uhr: mitte, skript: hStub, daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Rudern' } }, log: {}, meta: {}, live: null, plans: { p: { n: 'Torso', items: [{ id: 'a', sets: 3 }], o: 1 } } } } }), y = o13.page;
    const vorY = async ms => { await y.clock.fastForward(ms); await y.waitForTimeout(60); };
    const pausen = () => y.evaluate(() => window.__post.filter(m => m.art === 'pause'));
    const zustand = () => y.evaluate(() => document.querySelector('#l-rest-t').textContent + (document.querySelector('#l-rest').classList.contains('um') ? ' grün' : '') + ' · ' + window.__post.filter(m => m.art === 'haptik' && m.w === 'erfolg').length);
    await einstSeite(y, 'gym');
    /* Seit 17.12. zwei Zeilen mit − und + statt sieben fester Zeiten (Einzelheiten: tests/pause.js). „+“ aus „Aus“ = 3:00, sechsmal „−“ = 1:30. */
    const pzW = () => y.evaluate(() => [...document.querySelectorAll('#es-pz .pz-st>b')].map(b => b.textContent).join(' | '));
    P.ok('Einstellungen → Gym: Pause für große und kleine Übungen, beide Aus', (await pzW()) === 'Aus | Aus', await pzW());
    await y.click('#es-pz [data-pz="g"][data-v="1"]'); for (let i = 0; i < 6; i++) await y.click('#es-pz [data-pz="g"][data-v="-1"]'); await y.waitForTimeout(60);
    P.ok('groß auf 1:30 gestellt und gespeichert, noch keine Nachricht ohne Training', (await gespeichert(y)).E.pz === 90 && (await pzW()) === '1:30 | Aus' && (await pausen()).filter(m => m.sek > 0).length === 0, await pzW());
    await blattZu(y); await bereich(y, 'training'); await blattZu(y); await y.click('#v-training [data-k="start"]'); await y.waitForTimeout(200);
    await zahlWahl(y, '#l-w', '40'); await zahlWahl(y, '#l-r', '10');
    await y.click('#l-items .chk'); await y.waitForTimeout(500);
    const p1 = (await pausen()).pop();
    P.ok('Satz abgehakt: Mitteilung in 90 s mit Übung und nächstem Satz', p1 && p1.sek === 90 && p1.text === 'Rudern · Satz 2 von 3', JSON.stringify(p1));
    await vorY(87000); const z89 = await zustand(); await vorY(4000); const z91 = await zustand(); await vorY(30000); const z121 = await zustand();   // die Seite läuft zwischendurch in Echtzeit weiter
    P.ok('kurz vor 1:30 noch nicht grün, kurz danach grün mit einem Impuls, zählt weiter', /^1:2\d · 0$/.test(z89) && /^1:3[1-4] grün · 1$/.test(z91) && /^2:0\d grün · 1$/.test(z121), [z89, z91, z121].join(' / '));
    await y.click('#l-items .chk'); await y.waitForTimeout(500);
    const p2 = (await pausen()).pop();
    P.ok('nächster Satz: neue Mitteilung, Pause nicht mehr grün', p2 && p2.sek === 90 && p2.text === 'Rudern · Satz 3 von 3' && (await zustand()) === '0:00 · 1', JSON.stringify(p2) + ' ' + await zustand());
    await y.click('#l-save'); await y.waitForTimeout(200); await y.click('#rs-ok'); await y.waitForTimeout(500);
    const p3 = (await pausen()).pop();
    P.ok('Training beendet: Mitteilung gestrichen (sek 0)', p3 && p3.sek === 0, JSON.stringify(p3));
    await y.evaluate(() => { const d = JSON.parse(localStorage.getItem('takt.v1')); d.E.pz = 77; localStorage.setItem('takt.v1', JSON.stringify(d)); });
    await y.reload(); await y.waitForTimeout(300);
    await einstSeite(y, 'gym');
    P.ok('unbekannte Zeit wird verworfen: Aus', (await pzW()) === 'Aus | Aus', await pzW());
    await o13.browser.close();
  }
  /* v106: stärkste und schwächste Übung, Umsortieren im Plan per Ziehen, großer Titel, Zahlen für das Widget, Tippflächen.
     Uhr: 15. des laufenden Monats, 12 Uhr. Pläne: Torso (Rudern, Curls, Platz 1), Beine (Curls, Platz 2). Torso am 10. trainiert → Beine ist noch offen (G2: ohne Reihenfolge, die eine offene Einheit steht mit Namen im Widget), heute noch nichts.
     Rudern: Vormonat 40 × 10 (1RM 40 · (1 + 10/30) = 53,33), am 10. 44 × 10 (58,67) → +10,0 %. Curls: 10 × 10 (13,33), dann 10 × 8 (12,67) → −5,0 %. */
  const ym13 = heute.slice(0, 7), mitte13 = new Date(+heute.slice(0, 4), +heute.slice(5, 7) - 1, 15, 12);
  const hStub13 = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
  const K13 = { ex: { a: { n: 'Rudern' }, b: { n: 'Curls' } }, live: null, log: { [vm + '-10']: { a: [[40, 10]], b: [[10, 10]] }, [ym13 + '-10']: { a: [[44, 10]], b: [[10, 8]] } },
    meta: { [vm + '-10']: { dur: 1800, plan: 'p1' }, [ym13 + '-10']: { dur: 1800, plan: 'p1' } }, plans: { p1: { n: 'Torso', items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 3 }], o: 1 }, p2: { n: 'Beine', items: [{ id: 'b', sets: 3 }], o: 2 } } };
  const o13 = await oeffnen({ uhr: mitte13, skript: hStub13, daten: { S: { routines: [], running: null }, LY: {}, K: K13 } }), wp = o13.page;
  await wp.waitForTimeout(500);
  // v109 (sein Bildschirmfoto vom 25.11.: „ich will auf heute das nicht sehen mit gym“): Auf Heute steht kein Plan mehr, auch wenn einer dran ist
  P.ok('auf Heute steht kein Plan und kein Knopf zum Starten', await wp.evaluate(() => !document.querySelector('#v-heute .dran, #v-heute [data-k="start"]') && !document.querySelector('#v-heute').textContent.includes('Heute dran')));
  const zahlen = await wp.evaluate(() => { const st = window.__post.filter(m => m.art === 'stand').pop(); return st ? st.zahlen.map(z => z.b + ':' + z.t + ':' + z.w + ':' + z.s).join(' | ') : 'kein Stand'; });
  P.ok('Widget „Überblick“: Gym mit der Einheit, die in der Runde noch offen ist (keine Läufe, kein Gewicht, keine Finanzen → nur diese Kachel)', zahlen === 'training:Gym:Beine:noch offen', zahlen);
  await bereich(wp, 'training');
  P.ok('seit v141 keine Karte „Stärkste / Schwächste Übung“ (sein Wort: „unten zu viel“)', !(await wp.$('#v-training .best')) && !(await text(wp, '#v-training')).includes('Stärkste Übung'));
  await blattZu(wp); await wp.click('#v-training [data-k=\"plan\"][data-id="p1"]'); await wp.waitForTimeout(200);
  const g0 = await wp.$('#p-items .prow:first-child .griff'), b0 = await g0.boundingBox(), b1 = await (await wp.$('#p-items .prow:nth-child(2)')).boundingBox();
  await wp.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2); await wp.mouse.down();
  for (let k = 1; k <= 6; k++) await wp.mouse.move(b0.x + b0.width / 2, b0.y + b0.height / 2 + (b1.y + b1.height / 2 + 6 - b0.y - b0.height / 2) * k / 6);
  await wp.mouse.up(); await wp.waitForTimeout(100);
  const nachZug = await text(wp, '#p-items .prow b');
  await wp.click('#p-save'); await wp.waitForTimeout(150);
  P.ok('Übungen im Plan per Ziehen am Griff umsortiert: Curls vor Rudern, gespeichert', nachZug === 'Curls | Rudern' && (await gespeichert(wp)).K.plans.p1.items.map(x => x.id).join() === 'b,a', nachZug);
  /* Großer Titel: bei kleinem Fenster lässt sich scrollen; ab 24 px wird er klein und gleitet in die Mitte (scale .62), oben wieder groß */
  await wp.setViewportSize({ width: 390, height: 420 });
  const titel = async y => { await wp.evaluate(v => { const sc = document.querySelector('#scroll'); sc.scrollTop = v; sc.dispatchEvent(new Event('scroll')); }, y); await wp.waitForTimeout(50);
    return wp.evaluate(() => { const t = document.querySelector('.top'), m = document.querySelector('.mark'), r = m.getBoundingClientRect(), tr = t.getBoundingClientRect();
      return t.classList.contains('klein') + ' ' + new DOMMatrixReadOnly(getComputedStyle(m).transform).a.toFixed(2) + ' ' + (Math.abs(r.left + r.width / 2 - (tr.left + tr.width / 2)) < 2); }); };
  const t100 = await titel(100), t0 = await titel(0);
  P.ok('großer Titel: gescrollt klein (62 %) und mittig in der Kopfzeile, oben wieder groß und links', t100 === 'true 0.62 true' && t0.startsWith('false 1.00'), t100 + ' · ' + t0);
  /* Tippflächen (v106): Umschalter, Teile oben und Chips nehmen den Finger größer an, als sie aussehen */
  const tf = await wp.evaluate(() => { const h = (q, pseudo) => { const e = document.querySelector(q); if (!e) return 0; const a = getComputedStyle(e, pseudo); return e.getBoundingClientRect().height - parseFloat(a.top) - parseFloat(a.bottom); };
    return { seg: Math.round(h('#v-training .seg2:not(.mini) button, #v-heute .seg2 button', '::after')), sub: Math.round(h('#v-training .subtabs button', '::after')) }; });
  P.ok('Tippflächen: Teile oben (Gym/Cardio) mindestens 44 px hoch', tf.sub >= 42, JSON.stringify(tf));
  await o13.browser.close();

  // --- Empfehlung je Satz (v107): Bereich 8–12 ohne Angabe, Vorgabe nach doppelter Progression, Anpassung nach jedem abgehakten Satz, Schalter in den Einstellungen ---
  /* Schritt beim Gewicht ist überall 2,5 kg (kein kleinerer Abstand in den Daten). Vorgabe aus dem letzten Mal (vor 3 Tagen), Bereich 8–12:
     Latzug: 90×12, 90×10, 90×8, 65×6; davor (vor 6 Tagen) 90×11, 90×10, 90×8, 65×6.
       Seit v114 führt der erste Satz den Block mit demselben Gewicht: Er war oben (12) → alle drei auf 92,5 kg, je Satz so viele Wiederholungen, dass sein Maximum bleibt:
       126 → (126 / 92,5 − 1) × 30 = 10,9 → 10; 90 × (1 + 10/30) = 120 → 8,9 → 8; 90 × (1 + 8/30) = 114 → 6,97 → 6.
       65 kg: derselbe Satz zweimal in Folge unter 8 → 62,5 kg; 1RM 65 × (1 + 6/30) = 78 → (78 / 62,5 − 1) × 30 = 7,4 → 7, mindestens 8 → 62,5×8.
     Bank: 40×10, 40×10, 40×10 (nur eine Einheit) → 40×11 je Satz.
     Curls: 20×12, 20×12 → der erste oben: 22,5 kg; 1RM 20 × 1,4 = 28 → (28 / 22,5 − 1) × 30 = 7,3 → 7; der führende Satz mindestens 8 → 22,5×8, der zweite 22,5×7. */
  const K14 = { ex: { l: { n: 'Latzug' }, b: { n: 'Bank' }, c: { n: 'Curls' } }, log: { [tag(6)]: { l: [[90, 11], [90, 10], [90, 8], [65, 6]] }, [tag(3)]: { l: [[90, 12], [90, 10], [90, 8], [65, 6]], b: [[40, 10], [40, 10], [40, 10]], c: [[20, 12], [20, 12]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'l', sets: 4 }, { id: 'b', sets: 3 }, { id: 'c', sets: 2 }], o: 1 } }, meta: {}, live: null };
  const o14 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K14 } }), em = o14.page;
  await bereich(em, 'training'); await blattZu(em); await em.click('#v-training [data-k=\"start\"]'); await em.waitForTimeout(300);
  const reihen14 = () => em.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  const emp = async () => (await em.$('#l-emp')) ? text(em, '#l-emp') : '';
  P.ok('Vorgabe Latzug: erster Satz oben → der Block steigt auf 92,5 kg (10, 8, 6); 65 kg lag zweimal unter 8 → 62,5×8', (await reihen14()) === '92,5×10 92,5×8 92,5×6 62,5×8', await reihen14());
  P.ok('Zeile „Empfehlung“ nennt Satz 1, nur Zahlen (v158)', (await emp()) === 'Empfehlung 92,5 kg × 10', await emp());
  /* Satz 1 wie empfohlen (10): Erwartung Satz 2 = 10 − (12 − 10) = 8, Satz 3 = 10 − (12 − 8) = 6: Die Empfehlungen bleiben. */
  await em.click('.lt-r.act .chk'); await em.waitForTimeout(60);
  P.ok('Satz 1 wie empfohlen: Die Empfehlungen danach bleiben', (await reihen14()) === '92,5×10 92,5×8 92,5×6 62,5×8' && (await emp()) === 'Empfehlung 92,5 kg × 8', (await reihen14()) + ' # ' + (await emp()));
  /* Satz 2 nur 7 statt 8 (dahinter): Erwartung Satz 3 = 7 − (10 − 8) = 5, höchstens die alte Empfehlung 6 → 92,5×5. Spätere Sätze dürfen unter 8 liegen; der Satz mit 62,5 kg gehört nicht dazu. */
  await zahlWahl(em, '#l-r', '7'); await em.click('.lt-r.act .chk'); await em.waitForTimeout(60);
  P.ok('Satz 2 hinter der Empfehlung: Satz 3 wird auf 92,5×5 angepasst, der leichtere Satz bleibt', (await reihen14()) === '92,5×10 92,5×7 92,5×5 62,5×8' && (await emp()) === 'Empfehlung 92,5 kg × 5', (await reihen14()) + ' # ' + (await emp()));
  const lv14 = (await gespeichert(em)).K.live.items[0].sets[2];
  P.ok('die Empfehlung steht am Satz und ist gespeichert (ew, er, eg)', lv14.ew === '92,5' && lv14.er === '5' && lv14.eg === 'nach Satz 2 angepasst' && lv14.w === '92,5' && lv14.r === '5', JSON.stringify(lv14));
  /* Bank: Vorgabe 40×11 je Satz. Satz 1 nur 6 (unter dem Bereich): 1RM 40 × 1,2 = 48; Ermüdung letztes Mal 0 → 37,5 kg: (48 / 37,5 − 1) × 30 = 8,4 → 8 → 37,5×8 für beide Sätze danach. */
  await em.click('#l-tabs .lx-tab:has-text("Bank")');
  P.ok('Vorgabe Bank: je Satz eine Wiederholung mehr', (await reihen14()) === '40×11 40×11 40×11', await reihen14());
  await zahlWahl(em, '#l-r', '6'); await em.click('.lt-r.act .chk'); await em.waitForTimeout(60);
  P.ok('unter dem Bereich geblieben: weniger Gewicht für die Sätze danach (37,5×8)', (await reihen14()) === '40×6 37,5×8 37,5×8' && (await emp()) === 'Empfehlung 37,5 kg × 8', (await reihen14()) + ' # ' + (await emp()));
  /* Satz 3 von Hand auf 5 gestellt, dann Satz 2 mit 14 (zwei über dem oberen Ende): 1RM 37,5 × (1 + 14/30) = 55 → 40 kg: (55 / 40 − 1) × 30 = 11,25 → 11.
     Der von Hand geänderte Satz bleibt stehen (37,5×5), die Zeile nennt trotzdem die Empfehlung 40 kg × 11. */
  await em.click('.lt-r[data-s="2"]'); await zahlWahl(em, '#l-r', '5');
  await em.click('.lt-r[data-s="1"]'); await zahlWahl(em, '#l-r', '14'); await em.click('.lt-r.act .chk'); await em.waitForTimeout(60);
  P.ok('deutlich über dem Bereich: Empfehlung mit mehr Gewicht (40 kg × 11); der von Hand geänderte Satz bleibt, wie er ist', (await reihen14()) === '40×6 37,5×14 37,5×5' && (await emp()) === 'Empfehlung 40 kg × 11', (await reihen14()) + ' # ' + (await emp()));
  await em.click('#l-tabs .lx-tab:has-text("Curls")');
  P.ok('Vorgabe Curls, erster Satz oben: ein Schritt mehr Gewicht, der führende Satz mindestens das untere Ende (22,5×8), der zweite 22,5×7', (await reihen14()) === '22,5×8 22,5×7' && (await emp()) === 'Empfehlung 22,5 kg × 8', (await reihen14()) + ' # ' + (await emp()));
  /* Schalter in den Einstellungen: aus → K.emp = 0; ein neu gestartetes Training zeigt die Werte vom letzten Mal, ohne Zeile „Empfehlung“ und ohne Bereich. Wieder an → der Merker ist weg. */
  await em.click('#l-del'); await em.click('#l-del'); await em.waitForTimeout(150);
  await einstSeite(em, 'gym');   // seit v149 liegen die Schalter des Trainings auf der Seite „Gym“
  const sch = () => em.evaluate(() => { const b = document.querySelector('#esheet [data-h="emp"]'); return b.getAttribute('role') + ' ' + b.getAttribute('aria-checked') + ' ' + Math.round(b.getBoundingClientRect().height >= 40); });
  P.ok('Einstellungen: Schalter „Empfehlung je Satz“ steht auf an und ist mindestens 40 px hoch', (await sch()) === 'switch true 1' && (await text(em, '#esheet [data-h="emp"]')) === 'Empfehlung je Satz', await sch());
  await em.click('#esheet [data-h="emp"]');
  P.ok('ausgeschaltet: Schalter aus, gespeichert als K.emp = 0', (await sch()) === 'switch false 1' && (await gespeichert(em)).K.emp === 0, await sch());
  await em.click('#es-close'); await bereich(em, 'training'); await blattZu(em); await em.click('#v-training [data-k=\"start\"]'); await em.waitForTimeout(300);
  const aus14 = await em.evaluate(() => ({ zeile: !!document.querySelector('#l-emp'), ziel: !!document.querySelector('#l-items [data-la="ziel"]') }));
  P.ok('ohne Empfehlung: die Werte vom letzten Mal, keine Zeile „Empfehlung“, kein Bereich', (await reihen14()) === '90×12 90×10 90×8 65×6' && !aus14.zeile && !aus14.ziel, (await reihen14()) + ' ' + JSON.stringify(aus14));
  await em.click('.lt-r.act .chk'); await em.waitForTimeout(60);
  P.ok('ohne Empfehlung passt sich nach dem Abhaken nichts an', (await reihen14()) === '90×12 90×10 90×8 65×6', await reihen14());
  await em.click('#l-del'); await em.click('#l-del'); await em.waitForTimeout(150);
  await einstSeite(em, 'gym'); await em.click('#esheet [data-h="emp"]');
  P.ok('wieder eingeschaltet: Schalter an, der Merker ist weg', (await sch()) === 'switch true 1' && (await gespeichert(em)).K.emp == null, await sch());
  await o14.browser.close();

  // --- Reserve je Satz (v108): „Wie viele wären noch gegangen?“ nach dem Abhaken; 0 und 1 ändern nichts, ab 2 zählt jede weitere wie eine geschaffte Wiederholung ---
  /* Letztes Mal (vor 3 Tagen), Bereich 8–12, Schritt 2,5 kg:
     Presse: 40×9 mit 3 in Reserve, 40×9, 40×8 → Satz 1 zählt wie 9 + (3 − 1) = 11: Ziel 11 („2 Wdh mehr“), Satz 2 und 3 je eine mehr (10, 9).
     Curls:  20×10 mit 3 in Reserve, 20×11 mit 2 → beide zählen wie 12 → der erste ist oben: 22,5 kg; 1RM 20 × (1 + 12/30) = 28 → (28 / 22,5 − 1) × 30 = 7,3 → 7; der führende mindestens 8 → 22,5×8, der zweite 22,5×7. */
  const K15 = { ex: { p: { n: 'Presse' }, c: { n: 'Curls' } }, log: { [tag(3)]: { p: [[40, 9, 3], [40, 9], [40, 8]], c: [[20, 10, 3], [20, 11, 2]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'p', sets: 3 }, { id: 'c', sets: 2 }], o: 1 } }, meta: {}, live: null };
  const o15 = await oeffnen({ reserve: true, daten: { S: { routines: [], running: null }, LY: {}, K: K15 } }), rs = o15.page;
  P.ok('die Reserve bleibt beim Laden am Satz stehen (drittes Feld)', JSON.stringify((await gespeichert(rs)).K.log[tag(3)].p) === '[[40,9,3],[40,9],[40,8]]', JSON.stringify((await gespeichert(rs)).K.log[tag(3)].p));
  await bereich(rs, 'training'); await blattZu(rs); await rs.click('#v-training [data-k=\"start\"]'); await rs.waitForTimeout(300);
  const reihen15 = () => rs.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  const emp15 = async () => (await rs.$('#l-emp')) ? text(rs, '#l-emp') : '';
  /* Seit v140 ist die Frage eine Ebene über dem ganzen Training (#l-resv, Milchglas): Kopfzeile mit dem Satz, Frage, fünf runde Knöpfe, „Überspringen“. Ein Tipp wählt und schließt. */
  const frage = () => rs.evaluate(() => { const b = document.querySelector('#l-resv'); return !b ? '' : b.querySelector('.l-resv-k').textContent + ' # ' + b.querySelector('h3').textContent + ' # ' + [...b.querySelectorAll('.rv-b')].map(c => c.textContent).join(' '); });
  P.ok('Vorgabe mit Reserve vom letzten Mal: 40×11 (zwei mehr), 40×10, 40×9', (await reihen15()) === '40×11 40×10 40×9' && (await emp15()) === 'Empfehlung 40 kg × 11', (await reihen15()) + ' # ' + (await emp15()));
  P.ok('vor dem ersten Satz gibt es keine Frage nach der Reserve', (await frage()) === '', await frage());
  /* Satz 1 wie empfohlen (11), ohne Angabe: Ermüdung letztes Mal 9 − 9 = 0 → Satz 2: 11; Satz 3: 11 − (9 − 8) = 10. */
  await rs.click('.lt-r.act .chk'); await rs.waitForTimeout(60);
  P.ok('nach dem Abhaken: Die Frage liegt über dem ganzen Bildschirm, mit dem Satz darüber und fünf Knöpfen; die Sätze darunter sind schon angepasst', (await frage()) === 'Satz 1 · 40 kg × 11 Wdh # RIR # 0 1 2 3' && (await reihen15()) === '40×11 40×11 40×10', (await frage()) + ' # ' + (await reihen15()));
  const deckt = await rs.evaluate(() => { const r = document.querySelector('#l-resv').getBoundingClientRect(), st = getComputedStyle(document.querySelector('#l-resv')); return r.top === 0 && r.left === 0 && r.width === innerWidth && r.height === innerHeight && st.position === 'fixed' && /blur/.test(st.backdropFilter || st.webkitBackdropFilter); });
  P.ok('… sie deckt den ganzen Bildschirm, der Hintergrund ist unscharf', deckt);
  /* RIR 3 (seit v141 das Höchste, sein „mache nie weniger“): Satz 1 zählt wie 11 + 2 = 13 → Satz 2: 13 − 0 = 13, höchstens 12; Satz 3: 13 − (9 − 8) = 12.
     Gerechnet wird vom Stand vor dem Abhaken, nicht auf der ersten Anpassung. */
  await rs.click('#l-resv [data-v="3"]'); await rs.waitForTimeout(60);
  P.ok('RIR 3 gewählt: Die Ebene ist weg, die Sätze danach steigen auf 12', (await frage()) === '' && (await reihen15()) === '40×11 40×12 40×12' && (await emp15()) === 'Empfehlung 40 kg × 12' && (await gespeichert(rs)).K.live.items[0].sets[0].x === 3, (await reihen15()) + ' # ' + (await emp15()));
  /* Tipp neben die Knöpfe: schließt ohne Angabe, die Sätze bleiben */
  await rs.click('.lt-r.act .chk'); await rs.waitForTimeout(60);
  P.ok('Satz 2 abgehakt: Frage zu Satz 2 mit seinem Gewicht', (await frage()).startsWith('Satz 2 · 40 kg × 12 Wdh'), await frage());
  await rs.click('#l-resv', { position: { x: 12, y: 12 } }); await rs.waitForTimeout(60);
  P.ok('Tipp daneben: Die Ebene ist weg, ohne Angabe am Satz', (await frage()) === '' && (await gespeichert(rs)).K.live.items[0].sets[1].x == null && (await reihen15()) === '40×11 40×12 40×12', (await reihen15()));
  /* Curls: Vorgabe 22,5×8. Satz 1 nur 7: unter dem Bereich → 20 kg; 1RM 22,5 × (1 + 7/30) = 27,75 → (27,75 / 20 − 1) × 30 = 11,6 → 11.
     Mit 2 in Reserve hätte es für 8 gereicht (7 + 2 = 9): Das Gewicht bleibt; Satz 1 zählt wie 8, Satz 2 steigt von 7 auf 8 (Ermüdung letztes Mal 0). */
  await rs.click('#l-tabs .lx-tab:has-text("Curls")');
  P.ok('andere Übung: keine Frage, Vorgabe 22,5×8, 22,5×7', (await frage()) === '' && (await reihen15()) === '22,5×8 22,5×7', (await frage()) + ' # ' + (await reihen15()));
  await zahlWahl(rs, '#l-r', '7'); await rs.click('.lt-r.act .chk'); await rs.waitForTimeout(60);
  /* G1b (Prüfer G1, 16.12.): Die Rechnung für 22,5 kg war 7 (28 / 22,5 → 7,3), gezeigt wird das untere Ende 8. Genau 7 geschafft ist darum kein „unter dem Bereich“ mehr:
     Das Gewicht bleibt, Satz 2 bleibt bei 7 (bis v302: zurück auf 20 × 11, obwohl die Empfehlung den Schritt eben freigegeben hatte). Den Fall darunter prüft tests/rechnen.js (Curls mit 5). */
  P.ok('eine unter dem Bereich, aber wie gerechnet: Gewicht bleibt (22,5×7), die Frage kommt', (await reihen15()) === '22,5×7 22,5×7' && (await frage()).startsWith('Satz 1 · '), (await reihen15()) + ' # ' + (await frage()));
  await rs.click('#l-resv [data-v="2"]'); await rs.waitForTimeout(60);
  P.ok('mit 2 in Reserve hätte es gereicht: Das Gewicht bleibt (22,5×8)', (await reihen15()) === '22,5×7 22,5×8' && (await emp15()) === 'Empfehlung 22,5 kg × 8', (await reihen15()) + ' # ' + (await emp15()));
  /* Haken zurücknehmen: Die Angabe ist weg; beim neuen Haken kommt die Frage wieder */
  await rs.click('.lt-r[data-s="0"]'); await rs.click('.lt-r.act .chk'); await rs.waitForTimeout(60);
  P.ok('Haken zurückgenommen: keine Frage, die Reserve ist vom Satz weg', (await frage()) === '' && (await gespeichert(rs)).K.live.items[1].sets[0].x == null, await frage());
  await rs.click('.lt-r.act .chk'); await rs.click('#l-resv [data-v="2"]'); await rs.waitForTimeout(60);
  /* Letzter Satz der Übung (v111): Die Ansicht bleibt bei Curls, bis die Frage beantwortet ist; erst dann geht es zur nächsten offenen Übung (Presse), dort ohne Frage. */
  const offen15 = () => rs.evaluate(() => document.querySelector('#l-tabs .lx-tab[aria-pressed="true"]').textContent);
  await rs.click('.lt-r.act .chk'); await rs.waitForTimeout(60);
  P.ok('letzter Satz abgehakt: Die Ansicht bleibt bei der Übung und fragt nach Satz 2', (await offen15()) === 'Curls' && (await frage()).startsWith('Satz 2 · '), (await offen15()) + ' # ' + (await frage()));
  await rs.click('#l-resv [data-v="1"]'); await rs.waitForTimeout(60);
  P.ok('nach der Antwort: weiter zur nächsten offenen Übung, dort keine Frage', (await offen15()) === 'Presse' && (await frage()) === '', (await offen15()) + ' # ' + (await frage()));
  /* Speichern: Nur Sätze mit Angabe tragen das dritte Feld */
  await rs.click('#l-save'); await rs.waitForTimeout(250); await rs.click('#rs-ok');
  const log15 = (await gespeichert(rs)).K.log[heute];
  P.ok('gespeichert: Presse 40×11 mit RIR 3 und 40×12 ohne, Curls 22,5×7 mit RIR 2 und 22,5×8 mit RIR 1', JSON.stringify(log15) === '{"p":[[40,11,3],[40,12]],"c":[[22.5,7,2],[22.5,8,1]]}', JSON.stringify(log15));
  await o15.browser.close();

  // --- Einstellungen (v110): Schritt je Übung, Frage nach der Reserve abschaltbar, Übersicht auf Heute, Start-Bereich ---
  /* Rudern: vor 6 Tagen 45×5, vor 3 Tagen 40×12 dreimal. Geraten wird der Schritt aus den bisherigen Gewichten: 45 − 40 = 5 kg.
     Erster Satz oben (12) → 45 kg; 1RM 40 × 1,4 = 56 → (56 / 45 − 1) × 30 = 7,3 → 7; der führende Satz mindestens 8 → 45×8, die anderen 45×7.
     Mit festem Schritt 2,5 kg: 42,5 kg → (56 / 42,5 − 1) × 30 = 9,5 → 9 → 42,5×9. */
  const K16 = { ex: { r: { n: 'Rudern' } }, log: { [tag(6)]: { r: [[45, 5]] }, [tag(3)]: { r: [[40, 12], [40, 12], [40, 12]] } }, plans: { p: { n: 'Probe', items: [{ id: 'r', sets: 3 }], o: 1 } }, meta: {}, live: null };
  const o16 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K16, W: { entries: { [heute]: 80 } } } }), ei = o16.page;
  const reihen16 = () => ei.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  const sw = h => ei.evaluate(q => { const b = document.querySelector('#esheet ' + q); return b ? b.getAttribute('aria-checked') : 'fehlt'; }, h);
  P.ok('Heute zeigt die Zeile Gewicht', (await text(ei, '#v-heute .hk-c')).includes('Gewicht'), await text(ei, '#v-heute .hk-c'));
  /* Seit v149 wie iOS: erste Seite mit Zeilen je Thema, „Auf Heute zeigen“ auf „Heute“, Start auf „Bereiche“, das Training auf „Gym“ */
  await einstellungen(ei);
  const es16 = { titel: await einstZeilen(ei) };
  await einstSeite(ei, 'heute'); es16.ov = await ei.evaluate(() => [...document.querySelectorAll('#es-body [data-h="ov"]')].map(b => b.textContent + ':' + b.getAttribute('aria-checked')).join(' | '));
  await einstSeite(ei, 'ber'); es16.start = await ei.evaluate(() => [...document.querySelectorAll('#es-body [data-h="start"]')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '));
  await einstSeite(ei, 'gym'); es16.res = await ei.evaluate(() => !document.querySelector('#es-res').hidden);
  P.ok('Einstellungen: Seiten Darstellung, Bereiche, Heute (Bereiche hinter ihrem Zahnrad); alle vier Kacheln an (seit 18.12.), Start ist Heute, „Nach der Reserve fragen“ ist da',
    es16.titel === 'Darstellung | Bereiche | Heute' && es16.ov === 'Erholung:true | Belastung:true | Schlaf:true | Gewicht:true | Training:true' && es16.start === 'Heute* Planer Gesundheit Finanzen Training' && es16.res, JSON.stringify(es16));
  await einstSeite(ei, 'heute');
  await ei.click('#esheet [data-h="ov"][data-v="gewicht"]');
  P.ok('Gewicht abgewählt: Schalter aus, gespeichert (E.aus.gewicht), die Zeile fehlt auf Heute', (await sw('[data-h="ov"][data-v="gewicht"]')) === 'false' && (await gespeichert(ei)).E.aus.gewicht === 1 && await ei.evaluate(() => !(document.querySelector('#v-heute .hk-c') || { textContent: '' }).textContent.includes('Gewicht')));
  await ei.click('#esheet [data-h="ov"][data-v="gewicht"]');
  P.ok('wieder angewählt: Die Zeile ist zurück, der Merker ist weg', (await text(ei, '#v-heute .hk-c')).includes('Gewicht') && !(await gespeichert(ei)).E.aus.gewicht);
  await einstSeite(ei, 'gym'); await ei.click('#esheet [data-h="emp"]');
  P.ok('Empfehlung aus: „Nach der Reserve fragen“ verschwindet', (await ei.evaluate(() => { const l = document.querySelector('#es-res'); return l.hidden && l.getBoundingClientRect().height === 0; })));
  await ei.click('#esheet [data-h="emp"]');
  await einstSeite(ei, 'ber'); await ei.click('#esheet [data-h="start"][data-v="training"]');
  P.ok('Start-Bereich Training: gewählt und gespeichert (E.start)', (await gespeichert(ei)).E.start === 'training' && await ei.evaluate(() => document.querySelector('#esheet [data-h="start"][data-v="training"]').getAttribute('aria-pressed') === 'true' && document.querySelector('#esheet [data-h="start"][data-v="heute"]').getAttribute('aria-pressed') === 'false'));
  await ei.goto(APP); await ei.waitForTimeout(400);
  P.ok('ohne Zusatz in der Adresse öffnet die App jetzt mit Training', await ei.evaluate(() => document.body.dataset.v === 'training' && !document.querySelector('#v-training').hidden));
  await einstSeite(ei, 'ber'); await ei.click('#esheet [data-h="start"][data-v="heute"]');
  P.ok('zurück auf Heute: Der Merker ist weg', (await gespeichert(ei)).E.start == null);
  await ei.click('#es-close'); await bereich(ei, 'training'); await blattZu(ei); await ei.click('#v-training [data-k=\"start\"]'); await ei.waitForTimeout(300);
  /* Seit v139 mit gelernter Kurve: 45×5, dann 40×12 → k = (40·12 − 45·5) / (45 − 40) = 51, zur 30 gezogen (60 + 51) / 3 = 37.
     40 × (1 + 12/37) = 52,97 → (52,97 / 45 − 1) × 37 = 6,6 → 6; der führende mindestens 8 (bis v138 mit 30: 45×8, 45×7, 45×7). */
  await ei.click('#l-items [data-la="menu"]');
  P.ok('Schritt geraten aus den Gewichten (5 kg): erster Satz oben → 45×8, 45×6, 45×6', (await reihen16()) === '45×8 45×6 45×6' && (await text(ei, '#l-items [data-la="schritt"]')) === 'Schritt 5 kg ändern', (await reihen16()) + ' ' + (await text(ei, '#l-items [data-la="schritt"]')));
  await ei.click('#l-items [data-la="schritt"]'); await ei.waitForTimeout(80);
  const sl = await ei.evaluate(() => ({ liste: [...document.querySelectorAll('#z-list button')].map(b => b.textContent).join(' | '), wahl: (document.querySelector('#z-list [aria-pressed="true"]') || {}).textContent }));
  P.ok('Schritt wählen: sieben Schritte, 5 kg markiert', sl.liste === '0,5 kg | 1 kg | 1,25 kg | 2 kg | 2,5 kg | 5 kg | 10 kg' && sl.wahl === '5 kg', JSON.stringify(sl));
  await ei.click('#z-list [data-zv="2.5"]'); await ei.waitForTimeout(80);
  const zuNach = !(await ei.$('#l-items .lx-pm')); await ei.click('#l-items [data-la="menu"]');
  P.ok('fester Schritt 2,5 kg: gespeichert an der Übung (st), die offenen Sätze heißen 42,5×9, das Menü war zu', zuNach && (await gespeichert(ei)).K.ex.r.st === 2.5 && (await reihen16()) === '42,5×9 42,5×9 42,5×9' && (await text(ei, '#l-items [data-la="schritt"]')) === 'Schritt 2,5 kg ändern', await reihen16());
  await ei.click('#l-items [data-la="menu"]');
  await ei.click('#l-w'); await ei.waitForTimeout(80);
  const wl = await ei.evaluate(() => [...document.querySelectorAll('#z-list button')].slice(0, 3).map(b => b.textContent).join(' | '));
  P.ok('„Zahl wählen“ beim Gewicht zählt in diesem Schritt: 22,5, 25, 27,5 …', wl === '22,5 kg | 25 kg | 27,5 kg', wl);
  await ei.click('#z-x'); await ei.waitForTimeout(80);
  /* Frage nach der Reserve: an → nach dem Abhaken da; in den Einstellungen aus (K.res = 0) → nach dem nächsten Abhaken keine Frage; die Empfehlung bleibt */
  await ei.click('.lt-r.act .chk'); await ei.waitForTimeout(60);
  P.ok('Reserve an: Frage nach dem ersten Satz', !!(await ei.$('#l-resv')));
  await ei.click('#ls-close'); await ei.waitForTimeout(200); await einstSeite(ei, 'gym'); await ei.click('#esheet [data-h="res"]');
  P.ok('„Nach der Reserve fragen“ aus: gespeichert als K.res = 0', (await sw('[data-h="res"]')) === 'false' && (await gespeichert(ei)).K.res === 0);
  await ei.click('#es-close'); await bereich(ei, 'heute'); await ei.click('#v-heute [data-k="live"]'); await ei.waitForTimeout(300);
  await ei.click('.lt-r.act .chk'); await ei.waitForTimeout(60);
  P.ok('Reserve aus: nach dem Abhaken keine Frage, die Zeile „Empfehlung“ bleibt', !(await ei.$('#l-resv')) && !!(await ei.$('#l-emp')));
  await ei.click('#l-del'); await ei.click('#l-del'); await ei.waitForTimeout(150);
  await o16.browser.close();

  // --- v111, Fall 40×12, 40×10, 40×8 (nah an der Grenze, von Satz zu Satz werden es weniger) ---
  /* Bereich 8–12, Schritt 2,5 kg (nur ein Gewicht in den Daten). Seit v114 so, wie er es macht („12 10 8 gemacht und dann erhöht“): Der erste Satz war oben → alle Sätze auf 42,5 kg,
     je Satz so viele Wiederholungen, dass sein Maximum bleibt: 56 → (56 / 42,5 − 1) × 30 = 9,5 → 9; 40 × (1 + 10/30) = 53,33 → 7,6 → 7; 40 × (1 + 8/30) = 50,67 → 5,8 → 5.
     Bis v110 hieß es „40 × 12 halten, bis alle Sätze 12 schaffen“, von v111 bis v113 „42,5×9, 40×11, 40×9“.
     Zweiter Fall „Hinten“: 30×11, 30×12 → der führende Satz bekommt eine mehr (12); der zweite bleibt bei 12 („wie letztes Mal“): Erwartung 12 − 0 (sein Abfall hier: 0), höchstens das obere Ende.
     Dritter Fall „Lernen“: zwei Einheiten 40×11, 40×9, 40×7 (vor 6 Tagen 40×10, 40×8, 40×6): Sein Abfall ist 2 je Satz. Führender Satz 12; danach 12 − 2 = 10 und 12 − 4 = 8,
     jeweils höchstens eine mehr als letztes Mal → 40×12, 40×10, 40×8. (Mit „je Satz eine mehr“ wäre es dasselbe; der Unterschied zeigt sich bei „Halten“:)
     Vierter Fall „Halten“: vor 3 Tagen 40×11, 40×10, 40×8, vor 6 Tagen 40×12, 40×10, 40×8 → Abfall: Unterschiede 2, 2, 1, 2 → 2. Führender Satz 12; Satz 2: 12 − 2 = 10 = wie letztes Mal (nicht 11);
     Satz 3: 12 − 4 = 8 = wie letztes Mal. Das ist sein Satz vom 25.11.: „meistens schaffe ich nach 12 Wdh 10, nicht 11“. */
  const K17 = { ex: { b: { n: 'Brustpresse' }, h: { n: 'Hinten' }, l: { n: 'Lernen' }, t: { n: 'Halten' } }, log: { [tag(6)]: { l: [[40, 10], [40, 8], [40, 6]], t: [[40, 12], [40, 10], [40, 8]] }, [tag(3)]: { b: [[40, 12], [40, 10], [40, 8]], h: [[30, 11], [30, 12]], l: [[40, 11], [40, 9], [40, 7]], t: [[40, 11], [40, 10], [40, 8]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'b', sets: 3 }, { id: 'h', sets: 2 }, { id: 'l', sets: 3 }, { id: 't', sets: 3 }], o: 1 } }, meta: {}, live: null };
  const o17 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K17 } }), sf = o17.page;
  await bereich(sf, 'training'); await blattZu(sf); await sf.click('#v-training [data-k=\"start\"]'); await sf.waitForTimeout(300);
  const reihen17 = () => sf.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  P.ok('12, 10, 8: erhöhen, alle Sätze auf 42,5 kg (9, 7, 5)', (await reihen17()) === '42,5×9 42,5×7 42,5×5' && (await text(sf, '#l-emp')) === 'Empfehlung 42,5 kg × 9', (await reihen17()) + ' # ' + (await text(sf, '#l-emp')));
  await sf.click('#l-tabs .lx-tab:has-text("Hinten")');
  P.ok('nur der hintere Satz oben: Der führende bekommt eine mehr, der hintere bleibt', (await reihen17()) === '30×12 30×12', await reihen17());
  await sf.click('.lt-r[data-s="1"]'); await sf.waitForTimeout(60);
  P.ok('… Zeile „Empfehlung“ nur mit Zahlen', (await text(sf, '#l-emp')) === 'Empfehlung 30 kg × 12', await text(sf, '#l-emp'));
  await sf.click('#l-tabs .lx-tab:has-text("Lernen")');
  P.ok('gelernter Abfall 2: 11, 9, 7 → 12, 10, 8', (await reihen17()) === '40×12 40×10 40×8', await reihen17());
  await sf.click('#l-tabs .lx-tab:has-text("Halten")');
  P.ok('Fall 11, 10, 8 → 12, 10, 8 (nach 12 kommen 10, nicht 11)', (await reihen17()) === '40×12 40×10 40×8', await reihen17());
  await sf.click('.lt-r[data-s="1"]'); await sf.waitForTimeout(60);
  P.ok('… der zweite Satz heißt „wie letztes Mal“', (await text(sf, '#l-emp')) === 'Empfehlung 40 kg × 10', await text(sf, '#l-emp'));
  /* Im Training: erster Satz nur 11 statt 12 → Erwartung Satz 2 = 11 − (11 − 10) = 10 (so war es letztes Mal zwischen diesen Sätzen), Satz 3 = 11 − 3 = 8: Es bleibt bei 10 und 8. */
  await sf.click('.lt-r[data-s="0"]'); await zahlWahl(sf, '#l-r', '11'); await sf.click('.lt-r.act .chk'); await sf.waitForTimeout(60);
  P.ok('im Training nur 11 im ersten Satz: Die Sätze danach bleiben bei 10 und 8', (await reihen17()) === '40×11 40×10 40×8', await reihen17());
  await sf.click('#l-del'); await sf.click('#l-del'); await sf.waitForTimeout(150);
  await o17.browser.close();

  // --- v139: Kurve je Übung, aus seinen Einheiten gelernt (exKurve) statt immer Epley mit 30 ---
  /* „Kurve“: vor 12, 9, 6, 3 Tagen 100×12, 105×8, 100×12, 105×12 (Schritt 5 kg aus den Gewichten).
     Wechsel 1: (105·8 − 100·12) / (100 − 105) = (840 − 1200) / −5 = 72; Wechsel 2: (100·12 − 105·8) / (105 − 100) = 360 / 5 = 72; Wechsel 3: (105·12 − 100·12) / −5 = −12 → zählt nicht.
     Median 72, zur 30 gezogen: (2·30 + 2·72) / 4 = 51 → höchstens 50. Letztes Mal 105×12 = oben → 110 kg: 105 × (1 + 12/50) = 130,2 → (130,2 / 110 − 1) × 50 = 9,2 → 9.
     Mit der festen Formel wären es 105 × 1,4 = 147 → (147 / 110 − 1) × 30 = 10,1 → 10. „Fest“: nur ein Gewicht, kein Wechsel → bleibt bei 30: 40×12 → 42,5×9 wie oben. */
  const KKu = { ex: { c: { n: 'Kurve' }, f: { n: 'Fest' } }, log: { [tag(12)]: { c: [[100, 12]] }, [tag(9)]: { c: [[105, 8]] }, [tag(6)]: { c: [[100, 12]] }, [tag(3)]: { c: [[105, 12]], f: [[40, 12]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'c', sets: 1 }, { id: 'f', sets: 1 }], o: 1 } }, meta: {}, live: null };
  const oKu = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KKu } }), kv = oKu.page;
  await bereich(kv, 'training'); await blattZu(kv); await kv.click('#v-training [data-k=\"start\"]'); await kv.waitForTimeout(300);
  const reihenKu = () => kv.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  P.ok('gelernte Kurve: nach mehr Gewicht fallen bei ihm die Wdh stärker → 110×9 statt 110×10', (await reihenKu()) === '110×9', await reihenKu());
  await kv.click('#l-tabs .lx-tab:has-text("Fest")');
  P.ok('… ohne Wechsel des Gewichts bleibt die feste Formel: 42,5×9', (await reihenKu()) === '42,5×9', await reihenKu());
  await oKu.browser.close();

  // --- v143: Übergang der Ebene RIR (sein Wort: „der Übergang beim Rein- und Rauskommen ist noch etwas unsmooth“) ---
  /* Die Unschärfe selbst wächst (blur 0 → 24 px in 0,34 s), statt dass die Ebene mit fertiger Unschärfe einblendet; der Inhalt kommt 0,04 s später und setzt sich von 1,06 auf 1.
     Beim Wählen steht darunter sofort das Neue (RIR am Satz, Sätze angepasst); die Ebene blendet 0,26 s aus und ist danach aus dem Aufbau. Sie steht in #l-ov, nicht in #l-items. */
  const KUe = { ex: { c: { n: 'Latzug' } }, log: { [tag(7)]: { c: [[90, 12], [90, 10], [90, 8]] } }, plans: { p: { n: 'Probe', items: [{ id: 'c', sets: 3 }], o: 1 } }, meta: {}, live: null };
  const oUe = await oeffnen({ reserve: true, bewegung: true, daten: { S: { routines: [], running: null }, LY: {}, K: KUe } }), ue = oUe.page;
  await bereich(ue, 'training'); await blattZu(ue); await ue.click('#v-training [data-k=\"start\"]'); await ue.waitForTimeout(600);
  await ue.click('.lt-r.act .chk');
  const halb = await ue.evaluate(() => { const e = document.querySelector('#l-ov > #l-resv'); if (!e) return 'nicht in #l-ov';
    const as = document.getAnimations().filter(a => a.effect.target.closest && a.effect.target.closest('#l-resv')); as.forEach(a => { a.pause(); a.currentTime = 120; });
    const b = parseFloat(/blur\(([\d.]+)px\)/.exec(getComputedStyle(e).backdropFilter)[1]), o = +getComputedStyle(e.querySelector('.l-resv-in')).opacity;
    as.forEach(a => a.finish()); return as.map(a => a.animationName).sort().join(',') + ' · ' + (b > 5 && b < 24) + ' · ' + (o > 0 && o < 1) + ' · ' + !document.querySelector('#l-items #l-resv'); });
  P.ok('rein: Unschärfe und Inhalt wachsen (nach 0,12 s Unschärfe zwischen 5 und 24 px, Inhalt halb da), Ebene in #l-ov', halb === 'glasAn,rvInhalt · true · true · true', halb);
  await ue.click('#l-resv [data-v="2"]');
  const sofort = await ue.evaluate(() => { const e = document.querySelector('#l-resv'); return (e && e.classList.contains('weg')) + ' · ' + JSON.parse(localStorage.getItem('takt.v1')).K.live.items[0].sets[0].x; });
  await ue.waitForTimeout(450);
  P.ok('raus: Die Ebene blendet aus, der RIR steht schon am Satz; nach 0,45 s ist sie weg', sofort === 'true · 2' && !(await ue.$('#l-resv')), sofort);
  await oUe.browser.close();

  // --- v140: Übung im Training überspringen („…“ → „Überspringen“; „Doch machen“ nimmt es zurück) ---
  /* Plan mit A, B, C zu je 2 Sätzen. A überspringen → weiter zu B; A ist im Reiter durchgestrichen und zählt nicht mehr als offen.
     Auf der Karte des laufenden Trainings: Sätze gesamt 2 + 2 = 4 (A zählt nur mit Abgehaktem, also 0). Gespeichert wird nur, was abgehakt ist: B und C, A nicht. */
  const KSk = { ex: { a: { n: 'Aa' }, b: { n: 'Bb' }, c: { n: 'Cc' } }, log: {}, plans: { p: { n: 'Probe', items: [{ id: 'a', sets: 2 }, { id: 'b', sets: 2 }, { id: 'c', sets: 2 }], o: 1 } }, meta: {}, live: null };
  const oSk = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KSk } }), sk = oSk.page;
  await bereich(sk, 'training'); await blattZu(sk); await sk.click('#v-training [data-k=\"start\"]'); await sk.waitForTimeout(300);
  const reiter = () => sk.$$eval('#l-tabs .lx-tab:not(.addx)', l => l.map(b => b.textContent + (b.classList.contains('sk') ? '~' : '') + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '));
  await sk.click('#l-items [data-la="menu"]'); await sk.click('#l-items .lx-pm [data-la="skip"]'); await sk.waitForTimeout(60);
  P.ok('Überspringen: weiter zur nächsten Übung, die übersprungene ist durchgestrichen', (await reiter()) === 'Aa~ Bb* Cc' && (await gespeichert(sk)).K.live.items[0].sk === 1, await reiter());
  await sk.click('#l-tabs .lx-tab:has-text("Aa")');
  P.ok('… in der übersprungenen Übung steht „Übersprungen · Doch machen“', (await text(sk, '#l-items .lx-skz')) === 'Übersprungen · Doch machen');
  await sk.click('#l-items .lx-skz [data-la="skip"]'); await sk.waitForTimeout(60);
  P.ok('„Doch machen“: wieder offen, die Ansicht bleibt bei der Übung', (await reiter()) === 'Aa* Bb Cc' && !(await sk.$('#l-items .lx-skz')) && (await gespeichert(sk)).K.live.items[0].sk == null, await reiter());
  await sk.click('#l-items [data-la="menu"]'); await sk.click('#l-items .lx-pm [data-la="skip"]'); await sk.waitForTimeout(60);
  const satz = async () => { await zahlWahl(sk, '#l-r', '10'); await sk.click('.lt-r.act .chk'); await sk.waitForTimeout(60); };
  await satz(); await satz(); await sk.click('#l-tabs .lx-tab:has-text("Cc")'); await satz();
  const karte = await sk.evaluate(() => [...document.querySelectorAll('.is-run .meta')].map(m => m.textContent).join(' | '));
  P.ok('Karte des laufenden Trainings zählt 4 Sätze, nicht 6 (die übersprungene Übung zählt nicht mit)', /^\d von 4 Sätzen/.test(karte), karte);
  await satz();
  await sk.click('#l-save'); await sk.waitForTimeout(250); await sk.click('#rs-ok');
  const logSk = (await gespeichert(sk)).K.log[heute];
  P.ok('gespeichert: nur B und C, die übersprungene Übung nicht', JSON.stringify(Object.keys(logSk).sort()) === '["b","c"]', JSON.stringify(logSk));
  await oSk.browser.close();

  // --- Drop- und Supersätze (v113): einmal im Plan eingestellt, im Training läuft es von selbst ---
  /* Letztes Mal (vor 3 Tagen), Bereich 8–12, Schritt 2,5 kg. Plan: Latzug 4 Sätze, Bank 2, Curls 2, Rudern 3 (Dropsatz schon in den Daten).
     Latzug 90×10, 90×9, 90×8 → 90×11, 90×10, 90×9; der vierte Satz hat keine eigenen Werte und wird als Dropsatz ein Viertel leichter: 90 × 0,75 = 67,5 kg mit den 9 des Satzes davor.
     Rudern 50×10, 50×9, 35×9: Der Dropsatz hat eigene Werte und steigt wie jeder Satz für sich → 50×11, 50×10, 35×10. */
  const K18 = { ex: { a: { n: 'Latzug' }, b: { n: 'Bank' }, c: { n: 'Curls' }, d: { n: 'Rudern' } }, log: { [tag(3)]: { a: [[90, 10], [90, 9], [90, 8]], b: [[40, 10], [40, 10]], c: [[20, 10], [20, 10]], d: [[50, 10], [50, 9], [35, 9]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'a', sets: 4 }, { id: 'b', sets: 2 }, { id: 'c', sets: 2 }, { id: 'd', sets: 3, dr: 1 }], o: 1 } }, meta: {}, live: null };
  const o18 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K18 } }), ds = o18.page;
  await bereich(ds, 'training'); await ds.click('#v-training [data-k="plan"][data-id="p"]'); await ds.waitForTimeout(200);
  const zeilen18 = () => ds.$$eval('#p-items .prow', l => l.map(r => r.querySelector('b').firstChild.textContent + (r.querySelector('b small') ? ' [' + r.querySelector('b small').textContent + ']' : '')).join(' | '));
  const akt18 = () => ds.$$eval('#p-items .p-akt button', l => l.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' | '));
  P.ok('Plan-Blatt: Rudern trägt schon „Dropsatz“ unter dem Namen', (await zeilen18()) === 'Latzug | Bank | Curls | Rudern [Dropsatz]', await zeilen18());
  await ds.click('#p-items .prow[data-i="0"] [data-pa="menu"]');
  P.ok('„…“ an der Übung: Dropsatz, Supersatz (mit der nächsten), Austauschen (P3), Entfernen', (await akt18()) === 'Dropsatz | Supersatz | Austauschen | Entfernen', await akt18());
  await ds.click('#p-items [data-pa="dr"]');
  await ds.click('#p-items .prow[data-i="1"] [data-pa="menu"]'); await ds.click('#p-items [data-pa="su"]');
  P.ok('eingestellt: Latzug mit Dropsatz, Bank im Supersatz mit Curls', (await zeilen18()) === 'Latzug [Dropsatz] | Bank [Supersatz mit Curls] | Curls | Rudern [Dropsatz]' && (await akt18()) === 'Dropsatz | Supersatz* | Austauschen | Entfernen', (await zeilen18()) + ' # ' + (await akt18()));
  await ds.click('#p-items .prow[data-i="3"] [data-pa="menu"]');
  P.ok('letzte Übung: kein Supersatz zur Wahl; „Entfernen“ liegt hier', (await akt18()) === 'Dropsatz* | Austauschen | Entfernen', await akt18());
  await ds.click('#p-save'); await ds.waitForTimeout(150);
  const plan18 = JSON.stringify((await gespeichert(ds)).K.plans.p.items);
  P.ok('gespeichert am Plan: dr und su', plan18 === '[{"id":"a","sets":4,"dr":1},{"id":"b","sets":2,"su":1},{"id":"c","sets":2},{"id":"d","sets":3,"dr":1}]', plan18);
  await blattZu(ds); await ds.click('#v-training [data-k=\"start\"]'); await ds.waitForTimeout(300);
  const reihen18 = () => ds.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  const nummern18 = () => ds.$$eval('#l-items .lx > .lt .lt-r .n', l => l.map(n => n.textContent + (n.querySelector('.dz') ? '°' : '')).join(' '));   // ° = rote Zahl im roten Ring (Dropsatz, v114; bis v113 ein „D“)
  const offen18 = () => ds.evaluate(() => document.querySelector('#l-tabs .lx-tab[aria-pressed="true"]').textContent);
  const frage18 = async () => !!(await ds.$('#l-resv'));
  P.ok('Dropsatz ohne eigene Werte: ein Viertel leichter als der Satz davor (67,5×9), seine Nummer steht rot im Ring', (await reihen18()) === '90×11 90×10 90×9 67,5×9' && (await nummern18()) === '1 2 3 4°', (await reihen18()) + ' # ' + (await nummern18()));
  await ds.click('.lt-r[data-s="3"]');
  P.ok('… Zeile „Empfehlung“ nur mit Zahlen', (await text(ds, '#l-emp')) === 'Empfehlung 67,5 kg × 9', await text(ds, '#l-emp'));
  await ds.click('.lt-r[data-s="0"]'); await ds.click('.lt-r.act .chk'); await ds.waitForTimeout(60);
  P.ok('normaler Satz: Die Frage nach der Reserve kommt', await frage18());
  /* Satz 2 mit 80 statt 90 kg (das neue Gewicht gilt auch für Satz 3): Der Dropsatz richtet sich seit v157 nach dem Satz direkt davor: Satz 3 steht jetzt bei 80×9 → 80 × 0,75 = 60 kg mit 9 (bis v156 nach Satz 2: 60×10). */
  await zahlWahl(ds, '#l-w', '80'); await ds.click('.lt-r.act .chk'); await ds.waitForTimeout(60);
  P.ok('anderes Gewicht im Satz davor: Der Dropsatz zieht mit (60×9)', (await reihen18()) === '90×11 80×10 80×9 60×9', await reihen18());
  await ds.click('.lt-r.act .chk'); await ds.waitForTimeout(60);
  P.ok('… und nach dem dritten Satz 60×9', (await reihen18()) === '90×11 80×10 80×9 60×9', await reihen18());
  await ds.click('.lt-r.act .chk'); await ds.waitForTimeout(60);
  P.ok('Dropsatz abgehakt: keine Frage nach der Reserve, gleich weiter zur nächsten Übung', (await offen18()) === 'Bank' && !(await frage18()), await offen18());
  /* Supersatz Bank + Curls: Nach jedem Satz wechselt die Ansicht zur anderen Übung, ohne Frage; sind beide fertig, geht es zur nächsten offenen Übung (Rudern). */
  const su18 = await ds.evaluate(() => ({ hinweis: (document.querySelector('#l-items .lx-su') || {}).textContent, plus: document.querySelectorAll('#l-tabs .lx-plus .kette').length, nach: (document.querySelector('#l-tabs .lx-plus').previousElementSibling || {}).textContent }));
  P.ok('Supersatz: Hinweis unter dem Namen, eine Kette zwischen den beiden Reitern', su18.hinweis === 'Supersatz mit Curls' && su18.plus === 1 && su18.nach === 'Bank', JSON.stringify(su18));
  const folge = [];
  for (let k = 0; k < 4; k++) { await ds.click('.lt-r.act .chk'); await ds.waitForTimeout(60); folge.push((await offen18()) + ((await frage18()) ? '?' : '')); }
  P.ok('Supersatz: Bank 1 → Curls 1 → Bank 2 → Curls 2 → Rudern, ohne Frage dazwischen', folge.join(' ') === 'Curls Bank Curls Rudern', folge.join(' '));
  /* Rudern letztes Mal 50×10, 50×9, Drop 35×9. Seit v157 (dropEmp): Satz davor heute 50×10, gleich schwer und mehr Wdh als letztes Mal → Drop bleibt 35 kg, eine Wdh mehr (35×10).
     Gegenrechnung über das Maximum: 35×9 ist 70 % von 50×9; 50×10 = 66,67 × 0,7 = 46,67 → bei 35 kg (46,67/35 − 1) × 30 = 10. */
  P.ok('Dropsatz mit eigenen Werten: gleiches Gewicht, eine Wdh mehr (35×10)', (await reihen18()) === '50×11 50×10 35×10' && (await nummern18()) === '1 2 3°', (await reihen18()) + ' # ' + (await nummern18()));
  await ds.click('.lt-r[data-s="2"]');
  P.ok('… Empfehlung 35 kg × 10', (await text(ds, '#l-emp')) === 'Empfehlung 35 kg × 10', await text(ds, '#l-emp'));
  await ds.click('#l-save'); await ds.waitForTimeout(250); await ds.click('#rs-ok');
  const log18 = (await gespeichert(ds)).K.log[heute];
  P.ok('gespeichert: Latzug mit vier Sätzen samt Dropsatz, Bank und Curls je zwei', JSON.stringify(log18.a) === '[[90,11],[80,10],[80,9],[60,9]]' && log18.b.length === 2 && log18.c.length === 2 && !log18.d, JSON.stringify(log18));
  await o18.browser.close();

  // --- Dropsatz mit Vorbild (v157, sein Bild vom 29.11.: Der Dropsatz bekam „−5 kg, zurück in 8–12“, „verstehe die Empfehlung beim Dropsatz nicht“) ---
  /* Letztes Mal 90×12, 90×10, 90×8, Drop 65×6, Schritt 5, Bereich 8–12. Hauptsätze wie bisher: 90×12 oben → 95 kg: 126/95 → 9; 120/95 → 7; 114/95 → 6.
     Dropsatz: Anteil 65/90 = 72,2 % → 95 × 0,722 = 68,6 → abgerundet 65 kg. Übrig war 78 von 114 (Maximum 65×6 zu 90×8); heute 95×6 = 114 → 78 → bei 65 kg 6 Wdh → „wie letztes Mal“.
     Bis v156: 65×6 unter 8–12 → 60×9 „−5 kg, zurück in 8–12“.
     Satz 3 mit 95×9 statt 6 abgehakt: 95×9 = 123,5 × 78/114 = 84,5 → bei 65 kg (84,5/65 − 1) × 30 = 9 → 65×9, „3 Wdh mehr“.
     Satz 3 mit 100×9: 100 × 0,722 = 72,2 → 70 kg; 130 × 78/114 = 88,95 → (88,95/70 − 1) × 30 = 8,1 → 70×8, „+5 kg mit dem Satz davor“. */
  const KD = { ex: { a: { n: 'Latzug', st: 5 } }, log: { [tag(3)]: { a: [[90, 12], [90, 10], [90, 8], [65, 6]] } }, plans: { p: { n: 'Probe', items: [{ id: 'a', sets: 4, dr: 1 }], o: 1 } }, meta: {}, live: null };
  const oD = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KD } }), dp = oD.page;
  await bereich(dp, 'training');
  P.ok('Gym (G2; v168 bis v302 ein Hauptknopf „Probe starten“): kein Hauptknopf mehr, die Zeile der Einheit startet', !(await dp.$('#v-training .k-los')) && (await dp.getAttribute('#v-training .rows.one [data-k="start"]', 'aria-label')) === 'Probe starten');
  P.ok('Zuletzt-Zeile (v261): ohne Einheit mit Plan keine Zeile und keine leere Hülle', !(await dp.$('#v-training .k-zul')) && !(await dp.$('#v-training [data-blk="k-start"]')));
  await dp.click('#v-training .rows.one [data-k="start"]'); await dp.waitForTimeout(300);
  const reihenD = () => dp.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  P.ok('Dropsatz folgt dem Anteil vom letzten Mal (65×6), nicht 8–12', (await reihenD()) === '95×9 95×7 95×6 65×6', await reihenD());
  await dp.click('.lt-r[data-s="3"]');
  P.ok('… Empfehlung 65 kg × 6, ohne Text', (await text(dp, '#l-emp')) === 'Empfehlung 65 kg × 6', await text(dp, '#l-emp'));
  await dp.click('.lt-r[data-s="0"]');
  for (let k = 0; k < 2; k++) { await dp.click('.lt-r.act .chk'); await dp.waitForTimeout(60); }
  await zahlWahl(dp, '#l-r', '9'); await dp.click('.lt-r.act .chk'); await dp.waitForTimeout(60);
  P.ok('Satz davor besser (95×9): Drop 65×9', (await reihenD()).split(' ')[3] === '65×9', await reihenD());
  const dD = (await gespeichert(dp)).K.live.items[0].sets[3];
  P.ok('… Grund „Dropsatz, 3 Wdh mehr“ steht am Satz', dD.ew === '65' && dD.er === '9' && dD.eg === 'Dropsatz, 3 Wdh mehr', JSON.stringify(dD));
  await oD.browser.close();

  // --- Zuletzt-Zeile (v261, seit G2 ohne Hauptknopf darüber; sein Wort 10.12.: „gute Anzeige, welche Einheit als letztes dran war, minimalistisch und unauffällig“, seine Wahl A) ---
  /* Plan mit A und B. A vor drei Tagen, B gestern: „Zuletzt B · gestern“. Danach B heute: „Zuletzt B · heute“; B vor fünf Tagen (A vor drei): „Zuletzt A · <Tag>“.
     Die Zeile liegt in der Hülle mit dem Schlüssel des früheren Knopfs („k-start“), damit eine gespeicherte Anordnung der Seite bleibt. */
  const KZ = (a, b) => ({ ex: { x: { n: 'Bank' }, y: { n: 'Zug' } }, log: { [tag(a)]: { x: [[50, 10]] }, [tag(b)]: { y: [[40, 10]] } }, plans: { pa: { n: 'A', items: [{ id: 'x', sets: 1 }] }, pb: { n: 'B', items: [{ id: 'y', sets: 1 }] } }, meta: { [tag(a)]: { plan: 'pa' }, [tag(b)]: { plan: 'pb' } }, live: null });
  for (const [a, b, soll, knopf] of [[3, 1, 'Zuletzt B · gestern', null], [3, 0, 'Zuletzt B · heute', null], [3, 9, null, true]]) {
    const oZ = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KZ(a, b) } }), zp = oZ.page;
    await bereich(zp, 'training'); await zp.click('#v-training .subtabs [data-v="kraft"]'); await zp.waitForTimeout(150);
    const z = await zp.evaluate(() => { const e = document.querySelector('#v-training .k-zul'); return e ? [e.textContent, e.parentElement.dataset.blk, !!document.querySelector('#v-training .k-los')].join(' | ') : ''; });
    /* ohne „heute“ oder „gestern“ steht der Tag wie in der Zeile der Einheit (dRow; über den Jahreswechsel mit Jahr), darum hier nur der Anfang */
    const ok = soll ? z === soll + ' | k-start | false' : /^Zuletzt A · \S.*\d.* \| k-start \| false$/.test(z) && !/heute|gestern/.test(z);
    P.ok('Zuletzt-Zeile: ' + (soll || 'Zuletzt A · <Tag>') + ', ohne Hauptknopf, Hülle „k-start“', ok, z);
    await oZ.browser.close();
  }

  // --- v115: Übung hinzufügen nach Gruppen, Training nachträglich ändern (mit Dauer), weiter trainieren nach dem Beenden ---
  /* Übungen: Latzug (Rücken), Bankdrücken (Brust), Curls (Arme), Beinpresse (Beine), Seitheben (keine Gruppe → Sonstige). Plan „Probe“: Latzug 3 Sätze, Bankdrücken 2.
     Letztes Mal (vor 3 Tagen): Latzug 90×10, 90×9; Bankdrücken 40×10. */
  const K19 = { ex: { a: { n: 'Latzug' }, b: { n: 'Bankdrücken' }, c: { n: 'Curls' }, d: { n: 'Beinpresse' }, e: { n: 'Seitheben' } }, log: { [tag(3)]: { a: [[90, 10], [90, 9]], b: [[40, 10]] } },
    plans: { p: { n: 'Probe', items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 2 }], o: 1 } }, meta: {}, live: null };
  const o19 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: K19 } }), nb = o19.page;
  await bereich(nb, 'training'); await nb.click('#v-training [data-k="plan"][data-id="p"]'); await nb.waitForTimeout(200);
  /* Seit P1 im Blatt „Übung wählen“: Suche mit Fokus, oben „Deine Übungen“ nach seinen Gruppen (ohne die, die schon dastehen), darunter der Katalog; die Muskeln filtern */
  const deine19 = () => nb.evaluate(() => { const h = [...document.querySelectorAll('#uw-list h2.sec')].find(x => x.textContent.startsWith('Deine')); return !h ? '' : [...h.nextElementSibling.children].map(li => li.classList.contains('grp') ? '[' + li.textContent + ']' : li.querySelector('.l>span').textContent).join(' '); });
  const uwAuf = () => nb.evaluate(() => document.querySelector('#uwsheet').open && !document.querySelector('#uwsheet').classList.contains('zu'));
  await nb.click('#p-add'); await nb.waitForTimeout(100);
  P.ok('Plan, Übung hinzufügen: „Übung wählen“ mit Fokus in der Suche, seine freien Übungen nach Gruppen (Arme, Beine, Sonstige)', await uwAuf() && await nb.evaluate(() => document.activeElement.id === 'uw-q') && (await deine19()) === '[Arme] Curls [Beine] Beinpresse [Sonstige] Seitheben', await deine19());
  await nb.click('#uw-f [data-v="arme"]');
  P.ok('Tipp auf „Arme“: seine Übungen der Gruppe', (await deine19()) === 'Curls' && (await text(nb, '#uw-f [aria-pressed="true"]')) === 'Arme', await deine19());
  await nb.click('#uw-list [data-uw="ex"]'); await nb.waitForTimeout(150);
  P.ok('gewählt: Curls steht im Plan, das Blatt ist zu', (await text(nb, '#p-items .prow b')) === 'Latzug | Bankdrücken | Curls' && !(await uwAuf()), await text(nb, '#p-items .prow b'));
  await nb.click('#p-add'); await nb.waitForTimeout(100); await nb.fill('#uw-q', 'sei');
  P.ok('beim Tippen: seine passende Übung zuerst, dann der Katalog', (await deine19()) === 'Seitheben' && (await text(nb, '#uw-list [data-uw="kat"]')).startsWith('Seitheben'), (await deine19()) + ' # ' + (await text(nb, '#uw-list [data-uw="kat"]')).slice(0, 60));
  await nb.click('#uw-close'); await nb.waitForTimeout(150);
  await nb.click('#ps-close'); await nb.waitForTimeout(150); await nb.click('#ps-close'); await nb.waitForTimeout(200);   // der Plan ist geändert (Curls): Seit v122 warnt das erste Kreuz, das zweite verwirft
  await blattZu(nb); await nb.click('#v-training [data-k=\"start\"]'); await nb.waitForTimeout(300);
  await nb.click('#l-tabs .addx'); await nb.waitForTimeout(100);
  P.ok('im Training: dasselbe Blatt mit seinen freien Übungen nach Gruppen', await uwAuf() && (await text(nb, '#uw-title')) === 'Übung hinzufügen' && (await deine19()) === '[Arme] Curls [Beine] Beinpresse [Sonstige] Seitheben', await deine19());
  await nb.click('#uw-close'); await nb.waitForTimeout(150);
  await nb.click('#l-tabs .lx-tab:has-text("Latzug")');
  /* Ein Satz (90×11), beenden. Im Rückblick stehen „Ändern“ und „Weiter trainieren“. Weiter: Der Satz ist abgehakt, die zwei fehlenden Sätze stehen offen dahinter (mit seinen Werten),
     Bankdrücken wie geplant (40×11, 40×11); die gespeicherte Einheit bleibt, bis er wieder beendet. */
  const reihen19 = () => nb.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×') + (z.classList.contains('done') ? '✓' : '')).join(' '));
  await nb.click('.lt-r.act .chk'); await nb.click('#l-save'); await nb.waitForTimeout(250);
  P.ok('Rückblick: „Ändern“ und „Weiter trainieren“ neben „Fertig“', (await text(nb, '#rsheet .rs-akt button')) === 'Ändern | Weiter trainieren', await text(nb, '#rsheet .rs-akt button'));
  await nb.click('#rs-weiter'); await nb.waitForTimeout(350);
  const w19 = await gespeichert(nb), jetzt19 = Date.now();
  P.ok('weiter trainieren: wieder im Vollbild, der Satz ist abgehakt, die fehlenden stehen offen', await nb.evaluate(() => document.querySelector('#lsheet').open) && (await reihen19()) === '90×11✓ 90×11 90×11', await reihen19());
  P.ok('… als fortgesetzt gemerkt (re), mit Plan, die Uhr läuft weiter; die gespeicherte Einheit bleibt solange', w19.K.live.re === 1 && w19.K.live.plan === 'p' && w19.K.live.start <= jetzt19 && JSON.stringify(w19.K.log[heute]) === '{"a":[[90,11]]}' && (await text(nb, '#l-del')) === 'Änderungen verwerfen', JSON.stringify(w19.K.log[heute]) + ' ' + (await text(nb, '#l-del')));
  await nb.click('#l-tabs .lx-tab:has-text("Bankdrücken")');
  P.ok('… die noch nicht trainierte Übung des Plans steht mit ihrer Empfehlung da', (await reihen19()) === '40×11 40×11', await reihen19());
  await nb.click('#l-tabs .lx-tab:has-text("Latzug")'); await nb.click('.lt-r.act .chk'); await nb.click('#l-save'); await nb.waitForTimeout(250);
  P.ok('wieder beendet: Die Einheit trägt jetzt zwei Sätze', JSON.stringify((await gespeichert(nb)).K.log[heute]) === '{"a":[[90,11],[90,11]]}', JSON.stringify((await gespeichert(nb)).K.log[heute]));
  /* Ändern: Blatt „Einheit ändern“ mit Dauer. 45 Minuten → 2700 s, der Plan bleibt an der Einheit; ein Satz auf 9 Wiederholungen. */
  await nb.click('#rs-edit'); await nb.waitForTimeout(300);
  P.ok('„Ändern“ öffnet „Einheit ändern“ mit dem Feld für die Dauer', (await text(nb, '#ks-title')) === 'Einheit ändern' && await nb.evaluate(() => document.querySelector('#ksheet').open && !!document.querySelector('#k-dur')));
  await zahlWahl(nb, '#k-dur', '45'); await nb.fill('#k-r-0-1', '9'); await nb.click('#k-save'); await nb.waitForTimeout(250);
  const e19 = (await gespeichert(nb)).K;
  P.ok('gespeichert: Dauer 45 min (2700 s), der Plan bleibt, der zweite Satz hat 9 Wiederholungen', e19.meta[heute].dur === 2700 && e19.meta[heute].plan === 'p' && JSON.stringify(e19.log[heute]) === '{"a":[[90,11],[90,9]]}', JSON.stringify(e19.meta[heute]) + ' ' + JSON.stringify(e19.log[heute]));
  /* Aus „Einheit ändern“ weiter trainieren und dann verwerfen: Die Einheit bleibt, wie sie war; die Uhr stand bei 45 Minuten. */
  await einheitAuf(nb, heute);
  P.ok('Dauer steht im Feld, „Weiter trainieren“ ist da', (await text(nb, '#k-dur')) === '45 min' && await nb.evaluate(() => !document.querySelector('#k-weiter').hidden));
  await nb.click('#k-weiter'); await nb.waitForTimeout(350);
  const st19 = (await gespeichert(nb)).K.live.start;
  P.ok('weiter aus „Einheit ändern“: Die Uhr steht bei rund 45 Minuten', Math.abs(Date.now() - st19 - 2700000) < 5000, String(Date.now() - st19));
  await nb.click('#l-del'); await nb.click('#l-del'); await nb.waitForTimeout(200);
  const v19 = (await gespeichert(nb)).K;
  P.ok('„Änderungen verwerfen“: kein laufendes Training mehr, die Einheit ist unverändert', !v19.live && JSON.stringify(v19.log[heute]) === '{"a":[[90,11],[90,9]]}' && v19.meta[heute].dur === 2700, JSON.stringify(v19.log[heute]));
  /* v117, seine Meldung vom 25.11. („wenn ich Trainingszeit ändern will … Blatt geht zu, nichts geändert“): Die Zahlentastatur des iPhones hat keine Taste zum Schließen;
     wer daneben tippt, um sie loszuwerden, schloss bisher das ganze Blatt samt Eingabe. Jetzt bleibt das Blatt beim ersten Tipp daneben offen (die Tastatur geht zu, weil das Feld
     den Fokus verliert) und sagt „Noch nicht gespeichert“; erst der zweite Tipp verwirft. „Speichern“ übernimmt 80 Minuten = 4800 s. Dasselbe gilt für „Plan bearbeiten“. */
  const daneben = async () => { await nb.mouse.click(195, 6); await nb.waitForTimeout(120); };
  const k19 = () => nb.evaluate(() => ({ offen: document.querySelector('#ksheet').open, feld: document.activeElement && document.activeElement.id, dauer: document.querySelector('#k-dur').textContent, hinweis: document.querySelector('#k-err').hidden ? '' : document.querySelector('#k-err').textContent }));
  await einheitAuf(nb, heute);
  await zahlWahl(nb, '#k-dur', '80');
  await daneben(); const a19 = await k19();
  P.ok('Dauer getippt, Tipp neben das Blatt: Das Blatt bleibt offen, das Feld gibt den Fokus ab (Tastatur zu), die Eingabe steht noch da, unten steht „Noch nicht gespeichert“', a19.offen && a19.feld !== 'k-dur' && a19.dauer === '80 min' && a19.hinweis.indexOf('Noch nicht gespeichert') === 0, JSON.stringify(a19));
  await nb.click('#k-save'); await nb.waitForTimeout(250);
  P.ok('„Speichern“ übernimmt die Dauer: 80 min = 4800 s', (await gespeichert(nb)).K.meta[heute].dur === 4800 && !(await nb.evaluate(() => document.querySelector('#ksheet').open)), JSON.stringify((await gespeichert(nb)).K.meta[heute]));
  await einheitAuf(nb, heute);
  await daneben();
  P.ok('ohne Änderung schließt ein Tipp daneben das Blatt wie bisher', !(await nb.evaluate(() => document.querySelector('#ksheet').open)));
  await einheitAuf(nb, heute);
  await zahlWahl(nb, '#k-dur', '5');
  await daneben(); await daneben();
  P.ok('geändert, zweimal daneben getippt: verworfen, es bleibt bei 4800 s', !(await nb.evaluate(() => document.querySelector('#ksheet').open)) && (await gespeichert(nb)).K.meta[heute].dur === 4800);
  /* Plan bearbeiten: ein Satz mehr, Tipp daneben → bleibt offen mit Hinweis; zweiter Tipp verwirft (Latzug behält 3 Sätze). Ohne Änderung schließt der erste Tipp. */
  await blattZu(nb); await nb.click('#v-training [data-k=\"plan\"][data-id="p"]'); await nb.waitForTimeout(250);
  await nb.click('#p-items .prow[data-i="0"] [data-pa="inc"]'); await daneben();
  const p19 = await nb.evaluate(() => ({ offen: document.querySelector('#psheet').open, hinweis: document.querySelector('#p-err').hidden ? '' : document.querySelector('#p-err').textContent }));
  P.ok('Plan geändert, Tipp daneben: Das Blatt bleibt und sagt „Noch nicht gespeichert“', p19.offen && p19.hinweis.indexOf('Noch nicht gespeichert') === 0, JSON.stringify(p19));
  await daneben();
  P.ok('zweiter Tipp daneben verwirft: Latzug behält 3 Sätze', !(await nb.evaluate(() => document.querySelector('#psheet').open)) && (await gespeichert(nb)).K.plans.p.items[0].sets === 3);
  await blattZu(nb); await nb.click('#v-training [data-k=\"plan\"][data-id="p"]'); await nb.waitForTimeout(250); await daneben();
  P.ok('Plan ohne Änderung: Ein Tipp daneben schließt wie bisher', !(await nb.evaluate(() => document.querySelector('#psheet').open)));
  /* v122, seine zweite Meldung vom 25.11. („ich kann die Uhrzeit immer noch nicht anpassen“). Im Test-Browser ging der Weg weiter; gefunden wurden drei Stolpersteine, die jeder für sich zu „nichts geändert“ führen:
     (1) „Speichern“ lag am Ende des langen Blatts, weit unter dem Feld und mit offener Tastatur außer Sicht. Jetzt steht es fest am unteren Rand des Blatts (.fuss), auch über der Tastatur
         (hier nachgestellt mit --kb: 336 px; das Blatt endet dann 8 px darüber, bei 844 px Höhe also bei 500 px).
     (2) Das Kreuz oben schloss ohne Speichern und ohne Hinweis. Jetzt wie der Tipp daneben: erst der Hinweis (er steht direkt über „Speichern“ und ist zu sehen), der zweite Tipp verwirft.
     (3) Tippen hängte an den alten Wert an (aus 80 und „65“ wurde 8065: „Die Dauer ist eine Zahl in Minuten“).
     v123, seine dritte Meldung („ich kann die Zeit immer noch nicht editieren“): Die Dauer ist kein Feld mit der Tastatur des iPhones mehr, sondern ein Knopf, der „Zahl wählen“ öffnet
     (dasselbe Blatt wie für kg und Wdh im Training: Werte in 5-Minuten-Schritten zum Antippen, eigene Tasten, Haken). Getippt wird dort neu, nichts hängt an: 65 min = 3900 s. */
  const sicht = sel => nb.evaluate(q => { const k = document.querySelector('dialog[open]'), d = k.getBoundingClientRect(), r = document.querySelector(q).getBoundingClientRect(); return { lang: k.scrollHeight > k.clientHeight + 100, oben: k.scrollTop, drin: r.height > 0 && r.top >= d.top && r.bottom <= d.bottom + 0.5, unten: Math.round(r.bottom), blatt: Math.round(d.bottom) }; }, sel);
  await nb.setViewportSize({ width: 390, height: 480 });   // niedriger Bildschirm: Die Einheit der Testdaten (wenige Sätze) ist erst so länger als das Blatt, wie seine echten mit fünf Übungen
  await einheitAuf(nb, heute);
  const s1 = await sicht('#k-save'); await nb.setViewportSize({ width: 390, height: 844 }); await nb.waitForTimeout(150);
  P.ok('Einheit ändern: Das Blatt ist länger als der Bildschirm, „Speichern“ ist trotzdem ohne Scrollen im Blatt zu sehen', s1.lang && s1.oben === 0 && s1.drin, JSON.stringify(s1));
  await nb.evaluate(() => document.documentElement.style.setProperty('--kb', '336px')); await nb.waitForTimeout(300);
  await nb.click('#k-dur'); await nb.waitForTimeout(150);
  const z23 = await nb.evaluate(() => ({ z: document.querySelector('#zsheet').open, k: document.querySelector('#ksheet').open, titel: document.querySelector('#zs-title').textContent, wert: document.querySelector('#z-out').textContent,
    gewaehlt: (document.querySelector('#z-list [aria-pressed="true"]') || {}).textContent, liste: [...document.querySelectorAll('#z-list button')].map(b => b.textContent).filter((t, i, a) => i === 0 || i === a.length - 1).join(' bis '), komma: document.querySelector('#z-komma').disabled, tastatur: document.activeElement.tagName }));
  P.ok('Dauer angetippt: „Zahl wählen“ geht über dem Blatt auf (keine Tastatur des iPhones), 80 min ist gewählt, Werte von 20 bis 195 min in 5er-Schritten, kein Komma',
    z23.z && z23.k && z23.titel === 'Dauer in Minuten' && z23.wert === '80' && z23.gewaehlt === '80 min' && z23.liste === '20 min bis 195 min' && z23.komma && z23.tastatur !== 'INPUT', JSON.stringify(z23));
  await nb.keyboard.type('65'); await nb.keyboard.press('Enter'); await nb.waitForTimeout(150);
  const s2 = await sicht('#k-save'), wert = await text(nb, '#k-dur');
  P.ok('getippt wird neu (65, nicht 8065), der Haken übernimmt; „Speichern“ steht im Blatt darüber', wert === '65 min' && s2.drin && s2.unten <= 844 - 336 - 8 + 1, wert + ' ' + JSON.stringify(s2));
  await nb.click('#ks-close'); await nb.waitForTimeout(150); const a22 = await k19(), s3 = await sicht('#k-err');
  P.ok('geändert und das Kreuz getippt: Das Blatt bleibt offen, „Noch nicht gespeichert“ steht sichtbar über „Speichern“', a22.offen && a22.dauer === '65 min' && a22.hinweis.indexOf('Noch nicht gespeichert') === 0 && s3.drin, JSON.stringify([a22, s3]));
  await nb.click('#k-save'); await nb.waitForTimeout(250);
  P.ok('„Speichern“ übernimmt: 65 min = 3900 s', (await gespeichert(nb)).K.meta[heute].dur === 3900 && !(await nb.evaluate(() => document.querySelector('#ksheet').open)), JSON.stringify((await gespeichert(nb)).K.meta[heute]));
  await nb.evaluate(() => document.documentElement.style.setProperty('--kb', '0px'));
  await einheitAuf(nb, heute);
  await nb.click('#k-dur'); await nb.click('#z-list [data-zv="5"], #z-list button'); await nb.waitForTimeout(150); await nb.click('#ks-close'); await nb.waitForTimeout(150); await nb.click('#ks-close'); await nb.waitForTimeout(250);
  P.ok('geändert, zweimal das Kreuz: verworfen, es bleibt bei 3900 s; ohne Änderung schließt das Kreuz sofort', !(await nb.evaluate(() => document.querySelector('#ksheet').open)) && (await gespeichert(nb)).K.meta[heute].dur === 3900 &&
    await (async () => { await einheitAuf(nb, heute); await nb.click('#ks-close'); await nb.waitForTimeout(250); return !(await nb.evaluate(() => document.querySelector('#ksheet').open)); })());
  await blattZu(nb); await nb.click('#v-training [data-k=\"plan\"][data-id="p"]'); await nb.waitForTimeout(250);
  const s4 = await sicht('#p-save'); await nb.click('#p-items .prow[data-i="0"] [data-pa="inc"]'); await nb.click('#ps-close'); await nb.waitForTimeout(150);
  const p22 = await nb.evaluate(() => ({ offen: document.querySelector('#psheet').open, hinweis: document.querySelector('#p-err').hidden ? '' : document.querySelector('#p-err').textContent }));
  await nb.click('#ps-close'); await nb.waitForTimeout(250);
  P.ok('Plan bearbeiten: „Speichern“ ist im Blatt zu sehen; geändert und Kreuz → Hinweis, zweites Kreuz verwirft (Latzug behält 3 Sätze)', s4.drin && p22.offen && p22.hinweis.indexOf('Noch nicht gespeichert') === 0 && !(await nb.evaluate(() => document.querySelector('#psheet').open)) && (await gespeichert(nb)).K.plans.p.items[0].sets === 3, JSON.stringify([s4, p22]));
  await o19.browser.close();

  /* Statistik ab (v136) ist seit v215 weg (sein Wort: „auf alle Einheiten anwenden“): Ein ab aus einer alten Sicherung (hier 25.11.) zählt nicht mehr.
     Bankdrücken am 18.11. 100 kg × 12 (e1RM 142,0) und am 25.11. 80 kg × 8 (100,3): beide zählen, im Blatt der Übung steht das Bestgewicht 100 kg. */
  const abD = { S: { routines: [], running: null }, LY: {}, W: {}, MF: {}, MY: {}, T: {}, N: { folders: {}, tasks: {}, notes: {} },
    K: { ab: '2026-11-25', ex: { b: { n: 'Bankdrücken' } }, log: { '2026-11-18': { b: [[100, 12]] }, '2026-11-25': { b: [[80, 8]] } }, plans: {}, meta: {}, live: null } };
  const o20 = await oeffnen({ uhr: new Date(2026, 10, 27, 12), daten: abD }), ab = o20.page;
  await bereich(ab, 'training'); await ab.click('#v-training .subtabs [data-v="kraft"]'); await ab.waitForTimeout(200);
  await uebAuf(ab); await ab.click('#osheet [data-k="ex"]:has-text("Bankdrücken")'); await ab.waitForTimeout(200);
  const abX = await text(ab, '#xsheet');
  P.ok('altes „Statistik ab“: auch der 18.11. zählt (100 kg Höchstgewicht, 1RM 140 = 100 × 12, 2 Einheiten)', abX.includes('100kg Höchstgewicht') && abX.includes('140kg 1RM max') && abX.includes('2 Einheiten'), abX.slice(0, 300));
  await o20.browser.close();
  /* v148: Name des ganzen Plans (sein Wort: „Name des Gym-Plans änderbar“) und die Leiste „Übungen | Einheiten“ (immer nur ein Teil offen) */
  const o22 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Rudern' } }, log: { [tag(0)]: { a: [[60, 10]] } }, plans: { p: { n: 'Torso', items: [{ id: 'a', sets: 3 }], o: 1 } }, meta: {}, live: null } } }), pn = o22.page;
  await bereich(pn, 'training');
  P.ok('Ohne eigenen Namen heißt die Überschrift „Plan“', (await text(pn, '#v-training h2.sec')).startsWith('Plan'));
  await pn.click('#v-training h2.sec [data-k="ordnen"]'); await pn.waitForTimeout(100);
  await pn.fill('#o-name', 'Torso & Beine');
  P.ok('Name des Plans: steht sofort in der Überschrift (als Text) und ist gespeichert', (await text(pn, '#v-training h2.sec')).startsWith('Torso & Beine') && (await gespeichert(pn)).K.pn === 'Torso & Beine');
  await pn.click('#os-close'); await pn.reload(); await pn.waitForTimeout(300); await bereich(pn, 'training');
  P.ok('… und nach neuem Laden noch da', (await text(pn, '#v-training h2.sec')).startsWith('Torso & Beine'));
  await pn.click('#v-training h2.sec [data-k="ordnen"]'); await pn.waitForTimeout(100);
  P.ok('Im Blatt „Plan“ steht der Name im Feld', (await pn.inputValue('#o-name')) === 'Torso & Beine');
  await pn.fill('#o-name', ''); await pn.click('#os-close'); await pn.waitForTimeout(100);
  P.ok('Leer: wieder „Plan“', (await text(pn, '#v-training h2.sec')).startsWith('Plan') && !('pn' in (await gespeichert(pn)).K && (await gespeichert(pn)).K.pn));
  /* Seit v152 keine Leiste mehr in der Ansicht (sein Wort: „Übungen und Einheiten wegmachen, irgendwo anders hin, unter Plan-Einstellungen“): Sie stehen im Blatt „Plan“ */
  await blattZu(pn);
  P.ok('Gym-Ansicht ohne „Übungen“ und „Einheiten“', !(await pn.$('#v-training [data-fold="uebungen"], #v-training [data-fold="einheiten"], #v-training [data-k="ex"], #v-training [data-k="day"]')));
  const teil = () => pn.evaluate(() => [...document.querySelectorAll('#osheet .o-seg button')].map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' | ') + ' # ' + document.querySelectorAll('#o-mehr ul > li').length);
  await uebAuf(pn);
  P.ok('Blatt „Plan“: Umschalter „Übungen 1 | Einheiten 1“, Übungen gewählt (Überschrift „Rücken“ und Rudern)', (await teil()) === 'Übungen 1* | Einheiten 1 # 2', await teil());
  await ehAuf(pn);
  P.ok('„Einheiten“: die Einheit des Monats', (await teil()) === 'Übungen 1 | Einheiten 1* # 1' && !!(await pn.$('#osheet [data-k="day"]')), await teil());
  /* Sein Bild vom 17.12.: Der Umschalter klebte ohne Abstand auf der Liste darunter. Gemessen in beiden Teilen; der Abstand ist der des Blatts */
  const luft = () => pn.evaluate(() => Math.round(document.querySelector('#o-mehr ul').getBoundingClientRect().top - document.querySelector('#osheet .o-seg').getBoundingClientRect().bottom));
  const luftE = await luft(); await uebAuf(pn); const luftU = await luft(); await ehAuf(pn);
  P.ok('Umschalter und Liste darunter: Abstand in „Übungen“ und „Einheiten“', luftE >= 12 && luftE <= 16 && luftU === luftE, luftU + ' / ' + luftE);
  await pn.click('#osheet [data-k="day"]'); await pn.click('#rs-edit'); await pn.waitForTimeout(150);
  P.ok('Tipp auf die Einheit öffnet „Einheit ändern“ über dem Blatt „Plan“', await pn.evaluate(() => document.querySelector('#ksheet').open && document.querySelector('#osheet').open));
  await o22.browser.close();
  /* Vergleich unter der großen Zahl (v177): November bis heute (20.) eine Einheit, Oktober bis zum 20. zwei (die am 28. zählt nicht) → „1 Einheit weniger als bis zum 20. Oktober“, rot */
  const KV = { ex: { a: { n: 'Latzug' } }, log: { '2026-10-03': { a: [[50, 10]] }, '2026-10-12': { a: [[50, 10]] }, '2026-10-28': { a: [[50, 10]] }, '2026-11-05': { a: [[55, 10]] } }, plans: {}, meta: {}, live: null };
  const gv = await oeffnen({ uhr: new Date(2026, 10, 20, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KV } });
  await bereich(gv.page, 'training'); await gv.page.click('#v-training .subtabs [data-v="kraft"]'); await gv.page.waitForTimeout(150);
  const vglG = await gv.page.evaluate(() => [...document.querySelectorAll('#v-training .hero .sub')].map(p => p.textContent + (p.querySelector('.down') ? '|rot' : '')).join(' / '));
  P.ok('Gym: „1 Einheit weniger als bis zum 20. Oktober“, rot, keine leere Zeile', vglG === '1 Einheit weniger als bis zum 20. Oktober|rot', vglG);
  await gv.browser.close();
  /* Sein Bild vom 2.12. (v187): 4.11. 80×11, 80×8, 80×7, 40×6; 11.11. 80×11, 80×9, 80×7, 40×6 → „1 Satz besser“, nicht „gleich“; dazu gemischt und schwächer */
  const KS = { ex: { a: { n: 'Bank' } }, log: { '2026-11-04': { a: [[80, 11], [80, 8], [80, 7], [40, 6]] }, '2026-11-11': { a: [[80, 11], [80, 9], [80, 7], [40, 6]] }, '2026-11-18': { a: [[82.5, 8], [80, 8], [80, 7], [40, 6]] }, '2026-11-25': { a: [[82.5, 8], [80, 8], [80, 7], [40, 6]] } }, plans: { p: { n: 'Push', items: [{ id: 'a', sets: 4, dr: 1 }], o: 1 } },
    meta: { '2026-11-04': { plan: 'p' }, '2026-11-11': { plan: 'p' }, '2026-11-18': { plan: 'p' }, '2026-11-25': { plan: 'p' } }, live: null };
  const gs = await oeffnen({ uhr: new Date(2026, 10, 26, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KS } });
  await bereich(gs.page, 'training'); await gs.page.click('#v-training .subtabs [data-v="kraft"]'); await gs.page.click('#v-training h2.sec [data-k="ordnen"]'); await gs.page.click('#osheet [data-k="ex"]:has-text("Bank")'); await gs.page.waitForTimeout(200);
  const sv = await gs.page.$$eval('#x-recap .lastx .note b', l => l.map(b => b.textContent + ':' + b.className).join(' | '));
  /* v214: vorne der Einheitswert (Schnitt der Sätze ohne Dropsatz) gegen die Einheit davor. 4.11. (110,05 + 100,32 + 97,33) ÷ 3 = 102,57; 11.11. mit 80×9 (103,43) = 103,60 → +1,0 %;
     18.11. (103,46 + 100,32 + 97,33) ÷ 3 = 100,37 → −3,1 %; 25.11. gleich; 4.11. „Erste Einheit“ */
  P.ok('Verlauf: 25.11. gleich (ohne Text), 18.11. „−2,4 %“, 11.11. „+0,9 %“ (Epley, v259), 4.11. „Erste Einheit“; kein „Sätze besser“ mehr (v217)', sv === '−2,4 %:down | +0,9 %:up | Erste Einheit:', sv);
  /* v200, hinter jedem Satz gegen denselben Satz der Einheit davor: 18.11. Satz 1 82,5×8 (104,5) gegen 80×11 (109,33) = −4,4 %, Satz 2 80×8 gegen 80×9 = 1,2667 ÷ 1,3 = −2,6 %,
     Satz 3 gleich, der Dropsatz ohne Angabe; 11.11. Satz 2 80×9 gegen 80×8 = 1,3 ÷ 1,2667 = +2,6 %; Schnitt (−4,42 − 2,56 + 0) ÷ 3 = −2,3 % wie oben. Die erste Einheit (4.11.) hat keinen Vergleich. */
  // seit v202 ohne Prozent: das 1RM grün (up), rot (down) oder ohne Farbe (gleich, Dropsatz, kein Vergleich)
  const spK = await gs.page.$$eval('#x-recap .lastx', l => l.map(c => [...c.querySelectorAll('.lt-r .rm')].map(e => e.className.replace('rm', '').trim() || '-').join(',')).join(' | '));
  P.ok('1RM je Satz grün, rot oder ohne Farbe gegen die Einheit davor (v202); die erste Einheit trägt den Pokal, ihr 80 × 11 wird später nur eingestellt (v226)', spK === '-,-,-,- | down,down,-,- | -,up,-,- | rek,-,-,-', spK);
  /* Kennwert 10RM (v188): 80 × 11 → 1RM 110,1 (v214) → 10RM × 0,75 = 82,5; Kopf der Tabelle „10RM“, Wahl gespeichert, zurück auf 1RM ohne Merker */
  const kopfWert = () => gs.page.evaluate(() => { const t = [...document.querySelectorAll('#x-recap .lastx')].pop(); return t.querySelector('.lt-h').textContent + '|' + t.querySelector('.lt-r .rm').textContent; });
  const vorher = await kopfWert();
  await gs.page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await bereich(gs.page, 'heute'); await einstSeite(gs.page, 'gstat'); await gs.page.click('#es-body [data-h="rm"][data-v="10"]'); await gs.page.waitForTimeout(150);
  const e10 = (await gespeichert(gs.page)).E.rm;
  await gs.page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await bereich(gs.page, 'training'); await gs.page.click('#v-training h2.sec [data-k="ordnen"]'); await gs.page.click('#osheet [data-k="ex"]:has-text("Bank")'); await gs.page.waitForTimeout(200);
  const nachher = await kopfWert();
  P.ok('Kennwert umstellbar: 1RM 109,3 (82 × 10) → 10RM 82, gespeichert', vorher === '#kgWdh1RM|109,3' && nachher === '#kgWdh10RM|82' && e10 === 10, [vorher, nachher, e10].join(' / '));
  await gs.browser.close();
  /* Satz für Satz am 10RM (v191, sein Wort): 80×12, 80×12 → 85×8, 80×12: Satz 1 fällt am 10RM (112 → 107,7, −3,8 %), Satz 2 gleich → −1,9 %.
     Die Regel von v190 (mehr Gewicht zählt mindestens um dessen Anteil) hat er verworfen. */
  const KG = { ex: { a: { n: 'Presse' } }, log: { '2026-11-20': { a: [[80, 12], [80, 12]] }, '2026-11-24': { a: [[85, 8], [80, 12]] } }, plans: {}, meta: {}, live: null };
  const gg = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KG } });
  await bereich(gg.page, 'training'); await gg.page.click('#v-training .subtabs [data-v="kraft"]'); await gg.page.waitForTimeout(150);
  const vb = await text(gg.page, '#v-training .figs');
  /* v272: Kraft = Stand am 25.11. (Schnitt beider Einheiten: 112 und (107,67 + 112) ÷ 2 = 109,83 → 110,92) gegen die erste (112) → −1,0 % */
  P.ok('Kraft: Stand (Schnitt beider Einheiten) gegen die erste → −1,0 %, kein Niveau', vb.includes('−1,0 % Kraft') && !vb.includes('Niveau'), vb);
  await gg.browser.close();
  /* Dropsatz zählt nicht (v191): gleiche Arbeitssätze, nur der Dropsatz schwächer (30×12 → 20×8) → kein Minus, „gleich“; ohne „Dropsatz“ im Plan wäre es ein Minus */
  const KR = { ex: { a: { n: 'Zug' } }, log: { '2026-11-20': { a: [[60, 10], [60, 10], [30, 12]] }, '2026-11-24': { a: [[60, 10], [60, 10], [20, 8]] } },
    plans: { p: { n: 'Pull', items: [{ id: 'a', sets: 3, dr: 1 }], o: 1 } }, meta: { '2026-11-20': { plan: 'p' }, '2026-11-24': { plan: 'p' } }, live: null };
  const gr = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KR } });
  await bereich(gr.page, 'training'); await gr.page.click('#v-training .subtabs [data-v="kraft"]'); await gr.page.waitForTimeout(150);
  const vr = await text(gr.page, '#v-training .figs');
  await gr.page.click('#v-training h2.sec [data-k="ordnen"]'); await gr.page.click('#osheet [data-k="ex"]:has-text("Zug")'); await gr.page.waitForTimeout(200);
  const svr = await gr.page.$$eval('#x-recap .lastx .note b', l => l.map(b => b.textContent).join(' | '));
  P.ok('Dropsatz zählt nicht: kein Minus, im Verlauf „gleich“', !vr.includes('−') && svr === 'Erste Einheit', vr + ' / ' + svr);
  await gr.browser.close();
  /* Der 4. Satz ist immer der Dropsatz (v192, sein Wort), auch ohne „Dropsatz“ im Plan: gleiche Arbeitssätze, nur Satz 4 schwächer → kein Minus */
  const KQ = { ex: { a: { n: 'Zug' } }, log: { '2026-11-20': { a: [[60, 10], [60, 10], [60, 9], [30, 12]] }, '2026-11-24': { a: [[60, 10], [60, 10], [60, 9], [20, 8]] } }, plans: {}, meta: {}, live: null };
  const gq = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KQ } });
  await bereich(gq.page, 'training'); await gq.page.click('#v-training .subtabs [data-v="kraft"]'); await gq.page.waitForTimeout(150);
  const vq = await text(gq.page, '#v-training .figs');
  P.ok('4. Satz zählt ohne Plan als Dropsatz: kein Minus', !vq.includes('−'), vq);
  /* Dropsatz nur, wo er angegeben ist (18.12., sein Wort: „Dropsatz ist nur Drop, wenn man ihn auch so angibt“). K.drAlt = Tag, ab dem das gilt; davor bleibt der 4. Satz Drop (v192),
     damit seine Einheiten von früher gleich bleiben.
     a) Stand von früher ohne drAlt: Der Start setzt ihn auf heute (25.11.), beide Einheiten liegen davor → oben kein Minus; gespeichert drAlt 2026-11-25.
     b) drAlt 22.11.: Die Einheit vom 24.11. zählt ihren 4. Satz mit. Von Hand (Epley): 20.11. ohne Satz 4: (80 + 80 + 78) / 3 = 79,33; 24.11. mit 20 × 8 = 25,33:
        (80 + 80 + 78 + 25,33) / 4 = 65,83. Kraft = Schnitt beider (72,58) gegen die erste (79,33) → −8,5 %.
     c) Gegenfall zu b: am 24.11. „Dropsatz“ angegeben (meta.dr) → kein Minus.
     d) Der Tag wandert nicht: einen Tag später neu geöffnet bleibt er; eine Sicherung ohne drAlt lässt ihn stehen, eine mit drAlt bringt ihren mit; ein leeres Gerät mit einer alten Sicherung
        bekommt den Tag des Einlesens (ihre Einheiten liegen davor). */
  { const sq = await gespeichert(gq.page);
  P.ok('Stand von früher: drAlt beim Start auf heute gesetzt und gespeichert (2026-11-25)', sq.K.drAlt === '2026-11-25', String(sq.K.drAlt));
  await gq.browser.close();
  const kraftVon = async (K, uhr) => { const o = await oeffnen({ uhr: uhr || new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K } });
    await bereich(o.page, 'training'); await o.page.click('#v-training .subtabs [data-v="kraft"]'); await o.page.waitForTimeout(150); return o; };
  const KN = JSON.parse(JSON.stringify(KQ)); KN.drAlt = '2026-11-22';
  const gn = await kraftVon(KN), vn = await text(gn.page, '#v-training .figs');
  P.ok('ab drAlt ohne Angabe: der 4. Satz zählt mit → Kraft −8,5 %', vn.includes('−8,5 %'), vn);
  P.ok('drAlt bleibt beim Start, wie er war (2026-11-22)', (await gespeichert(gn.page)).K.drAlt === '2026-11-22');
  await gn.browser.close();
  const KD = JSON.parse(JSON.stringify(KN)); KD.meta = { '2026-11-24': { plan: null, dr: ['a'] } };
  const gd = await kraftVon(KD), vd = await text(gd.page, '#v-training .figs');
  P.ok('Gegenfall: ab drAlt mit angegebenem Dropsatz → kein Minus', !vd.includes('−'), vd);
  await gd.browser.close();
  const gt = await kraftVon(sq.K, new Date(2026, 10, 26, 12)), datei = (K) => ({ name: 'datei.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, K })) });
  P.ok('einen Tag später neu geöffnet: drAlt bleibt 2026-11-25', (await gespeichert(gt.page)).K.drAlt === '2026-11-25');
  await bereich(gt.page, 'heute'); await gt.page.setInputFiles('#bk-file', datei({ ex: { z: { n: 'Zieh' } }, log: { '2026-11-10': { z: [[10, 10]] } }, plans: {}, meta: {} })); await gt.page.waitForTimeout(300);
  P.ok('Sicherung ohne drAlt eingelesen: drAlt bleibt 2026-11-25', (await gespeichert(gt.page)).K.drAlt === '2026-11-25');
  await gt.page.setInputFiles('#bk-file', datei({ ex: {}, log: {}, plans: {}, meta: {}, drAlt: '2026-11-10' })); await gt.page.waitForTimeout(300);
  P.ok('Sicherung mit drAlt eingelesen: ihr Tag gilt (2026-11-10)', (await gespeichert(gt.page)).K.drAlt === '2026-11-10');
  await gt.browser.close();
  const ge = await oeffnen({ uhr: new Date(2026, 10, 27, 12) }); await bereich(ge.page, 'heute');
  await ge.page.setInputFiles('#bk-file', datei(KQ)); await ge.page.waitForTimeout(300);
  /* geändert 18.12. (Prüfer): nicht mehr der Tag des Einlesens, sondern der Tag nach der letzten Einheit der Sicherung (24.11. → 25.11.); ein leeres Gerät hat sonst 2000-01-01 */
  P.ok('leeres Gerät, alte Sicherung ohne drAlt: Tag nach ihrer letzten Einheit (2026-11-25), ihre Einheiten zählen wie bisher', ((await gespeichert(ge.page)).K || {}).drAlt === '2026-11-25', String(((await gespeichert(ge.page)).K || {}).drAlt));
  await bereich(ge.page, 'training'); await ge.page.click('#v-training .subtabs [data-v="kraft"]'); await ge.page.waitForTimeout(150);
  const ve = await text(ge.page, '#v-training .figs'); P.ok('… und dort kein Minus (4. Satz bleibt Drop)', !ve.includes('−'), ve);
  await ge.browser.close();
  /* Gerät mit Übungen, aber ohne eine einzige Einheit: nichts zu bewahren → 2000-01-01, die neue Regel gilt für alles (Prüfer 18.12.) */
  const gl = await oeffnen({ uhr: new Date(2026, 10, 27, 12), daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Zug' } }, log: {}, plans: {}, meta: {}, live: null } } });
  P.ok('ohne Einheit: drAlt 2000-01-01 gespeichert', (await gespeichert(gl.page)).K.drAlt === '2000-01-01', String((await gespeichert(gl.page)).K.drAlt));
  await gl.browser.close();
  }
  /* Nur gemeinsame Sätze (18.12., sein „ja“ zu Frage 2): Das Prozent an der Einheit vergleicht nur Sätze, die es beide Male gibt. Von Hand (Epley 80 × (1 + Wdh/30)): 12 → 112, 10 → 106,67,
     8 → 101,33, 13 → 114,67. a) 80 × 12, 10 → 80 × 12, 10, 8: bis dahin (112 + 106,67 + 101,33) / 3 = 106,67 gegen 109,33 → „−2,4 %“, jetzt gleich (kein Prozent an der Karte).
     b) 80 × 12, 10 → 80 × 13, 10, 8: (114,67 + 106,67) / 2 = 110,67 gegen 109,33 → „+1,2 %“. c) 80 × 12, 10, 8 → 80 × 12, 10: bis dahin „+2,5 %“, jetzt gleich. */
  for (const [neuS, soll, name] of [[[[80, 12], [80, 10], [80, 8]], '', 'ein Satz mehr, die ersten gleich: kein Prozent (bis dahin −2,4 %)'], [[[80, 13], [80, 10], [80, 8]], '+1,2 %', 'Satz 1 besser, ein Satz mehr → +1,2 % (bis dahin −1,6 %)']]) {
    const KG = { ex: { a: { n: 'Zug' } }, log: { '2026-11-20': { a: [[80, 12], [80, 10]] }, '2026-11-24': { a: neuS } }, plans: {}, meta: {}, live: null };
    const g = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KG } });
    await bereich(g.page, 'training'); await g.page.click('#v-training .subtabs [data-v="kraft"]'); await g.page.click('#v-training h2.sec [data-k="ordnen"]'); await g.page.click('#osheet [data-o="uebungen"]').catch(() => 0); await g.page.click('#osheet [data-k="ex"]:has-text("Zug")'); await g.page.waitForTimeout(250);
    const pz = await g.page.$eval('#x-recap .lastx .note', n => { const b = n.querySelector('b'); return b ? b.textContent : ''; });
    P.ok('nur gemeinsame Sätze: ' + name, pz === soll, JSON.stringify(pz));
    /* dasselbe in der Liste der Einheiten (Gesamt, einBilanz; Prüfer 18.12.: dort stand bis dahin weiter „−2,4 %“) */
    await g.page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await g.page.waitForTimeout(150);
    await g.page.click('#v-training h2.sec [data-k="ordnen"]'); await g.page.click('#osheet [data-o="einheiten"]').catch(() => 0); await g.page.waitForTimeout(200);
    const zeile = await g.page.$eval('#osheet .ein[data-d="2026-11-24"]', b => b.textContent);
    P.ok('… und in der Liste der Einheiten (Gesamt) ebenso: ' + (soll || '0,0 % wie bei gleichen Einheiten'), zeile.includes(soll || '0,0 %') && !zeile.includes('−2,4'), zeile);
    await g.browser.close();
  }
  { const KG = { ex: { a: { n: 'Zug' } }, log: { '2026-11-20': { a: [[80, 12], [80, 10], [80, 8]] }, '2026-11-24': { a: [[80, 12], [80, 10]] } }, plans: {}, meta: {}, live: null };
    const g = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KG } });
    await bereich(g.page, 'training'); await g.page.click('#v-training .subtabs [data-v="kraft"]'); await g.page.click('#v-training h2.sec [data-k="ordnen"]'); await g.page.click('#osheet [data-o="uebungen"]').catch(() => 0); await g.page.click('#osheet [data-k="ex"]:has-text("Zug")'); await g.page.waitForTimeout(250);
    const pz = await g.page.$eval('#x-recap .lastx .note', n => { const b = n.querySelector('b'); return b ? b.textContent : ''; });
    P.ok('nur gemeinsame Sätze: ein Satz weniger, die ersten gleich: kein Prozent (bis dahin +2,5 %)', pz === '', JSON.stringify(pz));
    await g.browser.close(); }
  /* Körpergewicht schwankt (v194, seine Frage: „warum Rekord +2,6 %, obwohl alles gleich war?“): Klimmzüge ohne Zusatzgewicht, gleiche Wdh, nur die Waage höher → „gleich“, kein Rekord, kein Plus */
  const KW = { ex: { a: { n: 'Klimmzug', bw: 1 } }, log: { '2026-11-18': { a: [[0, 12], [0, 10], [0, 8]] }, '2026-11-24': { a: [[0, 12], [0, 10], [0, 8]] } }, plans: {}, meta: {}, live: null };
  const gw = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KW, W: { entries: { '2026-11-18': 80, '2026-11-24': 82 } } } });
  await bereich(gw.page, 'training'); await gw.page.click('#v-training .subtabs [data-v="kraft"]'); await gw.page.click('#v-training h2.sec [data-k="ordnen"]'); await gw.page.click('#osheet [data-k="ex"]:has-text("Klimmzug")'); await gw.page.waitForTimeout(200);
  const kw = await gw.page.$$eval('#x-recap .lastx .note b', l => l.map(b => b.textContent).join(' | '));
  P.ok('schwereres Körpergewicht allein: „gleich“, kein Rekord', kw === 'Erste Einheit', kw);
  await gw.browser.close();
  /* Anpassung im Training bei Körpergewicht-Übungen (v195, Prüfung): Dips ohne Zusatzgewicht, Bereich 8–12, letztes Mal 10, 9. Satz 1 mit 14 (zwei über dem oberen Ende)
     → Satz 2 bekommt einen Schritt Zusatzgewicht mit dem unteren Ende minus Ermüdung (8 − 1 = 7), nicht „5 kg × 1“ und nicht nur mehr Wiederholungen */
  const KA = { ex: { d: { n: 'Dips', bw: 1, z: 12 } }, log: { '2026-11-20': { d: [[0, 10], [0, 9]] } }, plans: { p: { n: 'Push', items: [{ id: 'd', sets: 2 }], o: 1 } }, meta: { '2026-11-20': { plan: 'p' } }, live: null };
  const ga = await oeffnen({ uhr: new Date(2026, 10, 25, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KA } }), pa = ga.page;
  await bereich(pa, 'training'); await pa.click('#v-training .subtabs [data-v="kraft"]'); await pa.click('#v-training [data-k="start"]'); await pa.waitForTimeout(300);
  if (await pa.$('#osheet[open] [data-k="planstart"]')) { await pa.click('#osheet[open] [data-k="planstart"]'); await pa.waitForTimeout(300); }
  await zahlWahl(pa, '#l-r', '14'); await pa.click('.lt-r.act .chk'); await pa.waitForTimeout(80);
  const da = await pa.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [z.children[1], z.children[2]].map(c => c.firstChild ? c.firstChild.textContent : '').join('×')).join(' '));
  /* G1b: ohne Wiegung mit 75 kg (bis dahin der Weg „unteres Ende minus Ermüdung“ → × 7): 75 × (1 + 14/30) = 110 / 77,5 → 12,6 → 12, minus Abstand letztes Mal (10 → 9) = 11 */
  P.ok('Dips ohne Zusatzgewicht, 14 Wdh: Satz 2 mit einem Schritt Zusatzgewicht und 11 Wdh (ganze Last mit 75 kg)', /^–?×14 2,5×11$/.test(da), da);
  await ga.browser.close();
  /* Seine Testwerte vom 4.12. (v214), seit v259 nach Epley, 80 kg: 8 Wdh = 101,33, 10 = 106,67, 12 = 112; Einheit 12/10/8 = 106,67; 12/11/9 = 108,44 (+1,7 %); 13/11/9 = 109,33 (+2,5 % gegen die erste,
     +0,8 % gegen die davor). Stand am 15.9. = Schnitt der drei Einheiten = 108,15. */
  const KE = { ex: { a: { n: 'Bank' } }, log: { '2025-09-02': { a: [[80, 12], [80, 10], [80, 8]] }, '2025-09-09': { a: [[80, 12], [80, 11], [80, 9]] }, '2025-09-12': { a: [[80, 13], [80, 11], [80, 9]] } }, plans: {}, meta: {}, live: null };
  /* Monatswerte (e1RM = Gewicht × 4/3 bei 10 Wdh): Jan 100, Feb–Mai leer, Jun 85, Jul 100, Aug 102 */
  const KM = { ex: { m: { n: 'Presse' } }, log: { '2025-01-10': { m: [[75, 10]] }, '2025-06-10': { m: [[63.75, 10]] }, '2025-07-10': { m: [[75, 10]] }, '2025-08-10': { m: [[76.5, 10]] } }, plans: {}, meta: {}, live: null };
  /* Kraft am 15.9. (v272): A 100 (5.8.2024) → Stand 102 (+2,0 %), B 93,33 (5.8.2024) → 104 (+11,4 %), C 100 → 100 (0,0 %); D nur eine Einheit, E ohne Einheit in den 30 Tagen → kein Wert.
     Gesamt (2,0 + 11,43 + 0) ÷ 3 = +4,5 %. E am 1.7. (Juli hat 31 Tage) mit 100 und am 5.8. mit 102: Juli ohne Kraft (eine Einheit), August +2,0 %. */
  const KT = { ex: { A: { n: 'Übung A' }, B: { n: 'Übung B' }, C: { n: 'Übung C' }, D: { n: 'Übung D' }, E: { n: 'Übung E' } }, log: { '2025-07-01': { E: [[75, 10]] }, '2025-08-20': { D: [[80, 10]] }, '2024-08-05': { A: [[75, 10]], B: [[70, 10]] }, '2025-06-05': { C: [[75, 10]] }, '2025-08-05': { A: [[75, 10]], B: [[75, 10]], E: [[76.5, 10]] }, '2025-09-05': { A: [[76.5, 10]], B: [[78, 10]], C: [[75, 10]] } }, plans: {}, meta: {}, live: null };
  const fp = await oeffnen({ uhr: new Date(2025, 8, 15, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KE } }), fe = fp.page;
  await bereich(fe, 'training'); await fe.click('#v-training .subtabs [data-v="kraft"]'); await fe.click('#v-training h2.sec [data-k="ordnen"]'); await fe.click('#osheet [data-k="ex"]:has-text("Bank")'); await fe.waitForTimeout(200);
  const vKarte = await fe.$$eval('#x-recap .lastx .note b', l => l.map(b => (b.querySelector('.pokal') ? '🏆' : '') + b.textContent).join(' | '));
  P.ok('seine Testwerte: 12/10/8 → 12/11/9 „+1,7 %“ (106,67 → 108,44) → 13/11/9 „+0,8 %“ (109,33), davor „Erste Einheit“; Pokal am Satz mit 13', vKarte === '+0,8 % | +1,7 % | Erste Einheit' && (await fe.$$('#x-recap .lastx:first-child .rm.rek .pokal')).length === 1, vKarte);
  const vRm = await fe.$$eval('#x-recap .lastx .lt-r .rm', l => l.map(e => e.firstChild.textContent).join(' | '));
  P.ok('e1RM je Satz: 80 kg × 13, 12, 11, 10, 9, 8 = 114,7; 112; 109,3; 106,7; 104; 101,3 (Epley)', vRm === '114,7 | 109,3 | 104 | 112 | 109,3 | 104 | 112 | 106,7 | 101,3', vRm);
  P.ok('im Verlauf keine Kacheln je Monat mehr (17.12.)', !(await fe.$('#x-recap .figs')));
  P.ok('oben das höchste 1RM eines Satzes: 80 kg × 13 = 114,7 (v223 heißt die Kachel „1RM max“)', (await text(fe, '#x-stats .fig')).includes('114,7kg 1RM max'), await text(fe, '#x-stats .fig'));
  await fp.browser.close();
  /* Tempo (v218): sechs Einheiten im Abstand einer Woche bis heute (15.9.), 75 bis 82,5 kg × 10 → e1RM = kg × 4/3, je Woche +2 kg: Steigung 2/7 pro Tag × 30 = 8,571,
     Schnitt 105 → +8,2 % pro Monat. Bank (KE) hat drei Einheiten in zehn Tagen: zu kurz, keine Zeile. */
  const KTp = { ex: { r: { n: 'Rudern' } }, log: {}, plans: {}, meta: {}, live: null };
  ['2025-08-11', '2025-08-18', '2025-08-25', '2025-09-01', '2025-09-08', '2025-09-15'].forEach((d, i) => { KTp.log[d] = { r: [[75 + 1.5 * i, 10]] }; });
  const rp = await oeffnen({ uhr: new Date(2025, 8, 15, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KTp } }), re = rp.page;
  await bereich(re, 'training'); await re.click('#v-training .subtabs [data-v="kraft"]'); await re.waitForTimeout(150);
  /* v219: Kachel „Tempo“ (ohne eigene Wahl neben der Verbesserung) = Schnitt der Übungen, hier nur Rudern; in der Liste klein unter der Verbesserung */
  const rk = await re.evaluate(() => [...document.querySelectorAll('#v-training .figs .fig')].map(f => f.textContent.trim()));
  P.ok('Kachel Tempo +8,2 % neben der Kraft, grün', rk[1] === '+8,2 %Tempo' && !!(await re.$('#v-training .figs .fig span.up')), rk.join(' | '));
  await re.click('#v-training h2.sec [data-k="ordnen"]'); await re.waitForTimeout(200);
  /* seit 17.12. (seine Wahl B) steht das Tempo nicht mehr in der Liste (v219 bis 16.12. klein unter der Kraft): Die Richtung zeigt die kleine Kurve, grün wie die Kraft daneben; die Zahl bleibt in der Kachel und im Blatt der Übung */
  P.ok('Liste: Rudern ohne „Tempo“, die Kurve grün wie die Kraft', !(await text(re, '#osheet [data-k="ex"]')).includes('Tempo') && !!(await re.$('#osheet [data-k="ex"] svg.spark.up')) && !!(await re.$('#osheet [data-k="ex"] .r b.up')), await text(re, '#osheet [data-k="ex"]'));
  await rp.browser.close();
  const mp = await oeffnen({ uhr: new Date(2025, 8, 15, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KM } }), me = mp.page;
  await bereich(me, 'training'); await me.click('#v-training .subtabs [data-v="kraft"]'); await me.click('#v-training [data-t="mode"][data-v="year"]'); await me.waitForTimeout(150);
  if (!(await me.$('#v-training [data-t="goto"]'))) { await me.click('#v-training [data-fold="gymMonate"]'); await me.waitForTimeout(150); }
  /* Kraft am Monatsende gegen die erste Einheit (Januar, 100): Aug 102 (+2,0 %, Rekord), Jul 100 (0,0 %), Jun 85 (−15,0 %), Jan nur eine Einheit (kein Wert).
     Bis 17.12. stand das in der Jahresansicht des Blatts der Übung (samt Linie der Monatswerte); mit einer einzigen Übung zeigt die Jahresansicht der Gym-Seite dieselben Werte. */
  const vMon = await me.$$eval('#v-training [data-t="goto"]', l => l.map(b => (b.querySelector(':scope > b') || {}).textContent || '').join(' | '));
  P.ok('Monate im Jahr der Gym-Seite: Aug +2,0 % · Jul 0,0 % · Jun −15,0 % · Jan ohne Wert', vMon === '+2,0 % | 0,0 % | −15,0 % | ', vMon);
  await me.click('#v-training [data-t="mode"][data-v="month"]'); await me.waitForTimeout(150); await me.click('#v-training h2.sec [data-k="ordnen"]'); await me.click('#osheet [data-k="ex"]:has-text("Presse")'); await me.waitForTimeout(200);
  const vJ = await me.evaluate(() => [...document.querySelector('#x-recap .xh').children].map(e => e.querySelector('.note span').textContent.split(' · ')[0]).join(' | '));
  P.ok('Verlauf der Übung: vier Einheiten des Jahres untereinander, neueste oben', /^So\., 10\. Aug\. \| Do\., 10\. Juli \| Di\., 10\. Juni \| Fr\., 10\. Jan\.$/.test(vJ), vJ);
  await mp.browser.close();
  const tp = await oeffnen({ uhr: new Date(2025, 8, 15, 12), daten: { S: { routines: [], running: null }, LY: {}, K: KT } }), te = tp.page;
  await bereich(te, 'training'); await te.click('#v-training .subtabs [data-v="kraft"]'); await te.waitForTimeout(150);
  const vGes = await text(te, '#v-training .figs .fig');
  P.ok('Gesamt: A +2,0 %, B +11,4 %, C 0,0 % → Kraft +4,5 %', vGes.startsWith('+4,5 % Kraft'), vGes);
  await te.click('#v-training h2.sec [data-k="ordnen"]'); await te.waitForTimeout(100);
  const vListe = await te.$$eval('#osheet [data-k="ex"] .r b', l => l.map(b => b.textContent).sort().join(' | '));
  P.ok('Übungsliste: A +2,0 %, B +11,4 %, C 0,0 %; D und E ohne Einheit im September ohne Prozent', vListe === '+11,4 % | +2,0 % | 0,0 %', vListe);
  /* bis 17.12. über die Pfeile im Blatt der Übung (dort auch „1RM max 100“ im Juli); jetzt zeigt die Liste der Übungen im gewählten Monat der Gym-Seite ihre Kraft */
  const eIm = async () => { await te.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await te.waitForTimeout(250); await te.click('#v-training .mnav [data-m="prev"]'); await te.waitForTimeout(150); await te.click('#v-training h2.sec [data-k="ordnen"]'); await te.waitForTimeout(150);
    if (!(await te.$('#osheet [data-k="ex"]:has-text("Übung E")'))) { await te.click('#osheet [data-fold="uebungenAlt"]'); await te.waitForTimeout(100); }
    return te.evaluate(() => { const b = [...document.querySelectorAll('#osheet [data-k="ex"]')].find(x => x.textContent.includes('Übung E')), r = b && b.querySelector('.r b'); return b ? (r ? r.textContent : 'ohne') : 'fehlt'; }); };
  const eAug = await eIm(), eJul = await eIm();
  P.ok('E im August: Kraft +2,0 % gegen die erste Einheit am 1.7.; im Juli (einzige Einheit am 1.) noch keine Kraft', eAug === '+2,0 %' && eJul === 'ohne', eAug + ' / ' + eJul);
  await te.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await te.waitForTimeout(250); await te.click('#v-training .mnav [data-m="next"]'); await te.click('#v-training .mnav [data-m="next"]'); await te.waitForTimeout(150);
  /* Jahr (v272): Kraft am Ende des Zeitraums, im laufenden Jahr heute → wie im Monat +4,5 % */
  await blattZu(te); await te.click('#v-training [data-t="mode"][data-v="year"]'); await te.waitForTimeout(150);
  const vJahr = await text(te, '#v-training .figs .fig');
  P.ok('Jahr 2025: Kraft +4,5 % (heute)', vJahr.startsWith('+4,5 % Kraft'), vJahr);
  await tp.browser.close();
  // --- v207/v208: Übung im Training verschieben (Ziehen am Reiter) und austauschen („…“), sein Wunsch 3.12. ---
  const KMv = { ex: { a: { n: 'Aa' }, b: { n: 'Bb' }, c: { n: 'Cc' }, d: { n: 'Dd' } }, log: {}, plans: { p: { n: 'Probe', items: [{ id: 'a', sets: 2 }, { id: 'b', sets: 2 }, { id: 'c', sets: 2 }], o: 1 } }, meta: {}, live: null };
  const oMv = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KMv } }), mv = oMv.page;
  await bereich(mv, 'training'); await blattZu(mv); await mv.click('#v-training [data-k="start"]'); await mv.waitForTimeout(300);
  const reiterM = () => mv.$$eval('#l-tabs .lx-tab:not(.addx)', l => l.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '));
  const ordM = async () => (await gespeichert(mv)).K.live.items.map(x => x.id).join('');
  /* v208: Reihenfolge durch langes Drücken und Ziehen am Reiter (statt Pfeilen); ein kurzer Tipp wählt weiter nur */
  const zieh = async (wer, um) => { const b = await mv.$('#l-tabs .lx-tab:has-text("' + wer + '")'), r = await b.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2;
    await mv.mouse.move(x, y); await mv.mouse.down(); await mv.waitForTimeout(450); for (let k = 1; k <= 6; k++) await mv.mouse.move(x + um * k / 6, y); await mv.mouse.up(); await mv.waitForTimeout(120); };
  await mv.click('#l-tabs .lx-tab:has-text("Bb")');
  await zieh('Bb', -90);
  P.ok('Bb lange drücken und nach links ziehen: Bb steht vorn und bleibt gewählt, gespeichert', (await reiterM()) === 'Bb* Aa Cc' && (await ordM()) === 'bac', (await reiterM()) + ' ' + (await ordM()));
  await zieh('Aa', 200);
  P.ok('Aa nach rechts ans Ende: Bb Cc Aa, gewählt bleibt Bb', (await reiterM()) === 'Bb* Cc Aa' && (await ordM()) === 'bca', (await reiterM()) + ' ' + (await ordM()));
  const bW = await (await mv.$('#l-tabs .lx-tab:has-text("Cc")')).boundingBox();
  await mv.mouse.move(bW.x + 10, bW.y + 10); await mv.mouse.down(); await mv.mouse.move(bW.x - 80, bW.y + 10, { steps: 5 }); await mv.mouse.up(); await mv.waitForTimeout(100);
  P.ok('ohne langes Drücken verschiebt Wischen nichts', (await ordM()) === 'bca', await ordM());
  await zieh('Aa', -200);
  await mv.click('#l-tabs .lx-tab:has-text("Bb")'); await mv.click('#l-items [data-la="menu"]');
  P.ok('… zurück zu Aa Bb Cc, im Menü keine Pfeile', (await ordM()) === 'abc' && !(await mv.$('#l-items .lx-pm [data-la="mv"]')), await ordM());
  await mv.click('#l-items .lx-pm [data-la="tausch"]');
  await mv.waitForTimeout(100);
  /* Prüfrunde P3: Aa bis Dd haben weder Katalog noch erkennbaren Muskel, darum keine Vorschläge (alles aus „Sonstige“ wäre beliebig): die normale Liste, die Tastatur geht auf */
  P.ok('„Austauschen“ öffnet „Übung wählen“ mit dem Titel „Austauschen“ (P1), ohne die Übungen, die schon dastehen; ohne Katalog und Muskel keine Vorschläge, die Tastatur geht auf', (await text(mv, '#uw-title')) === 'Austauschen' && await mv.evaluate(() => document.activeElement.id === 'uw-q') && !(await text(mv, '#uw-list h2.sec')).includes('Vorschläge') && !(await text(mv, '#uw-list [data-uw="ex"]')).includes('Aa') && (await text(mv, '#uw-list [data-uw="ex"]')).includes('Dd'), await text(mv, '#uw-list [data-uw="ex"]'));
  /* P3: Bb steht im Plan, darum wählt Enter (wie ein Tipp) nur; übernommen wird mit „Nur heute“ */
  await mv.fill('#uw-q', 'Dd'); await mv.press('#uw-q', 'Enter'); await mv.waitForTimeout(150);
  const fussM = await mv.evaluate(() => !document.querySelector('#uw-fuss').hidden && !document.querySelector('#uw-plan').hidden && document.querySelector('#uwsheet').open);
  await mv.click('#uw-heute'); await mv.waitForTimeout(150);
  const tausch = (await gespeichert(mv)).K.live.items[1], planM = (await gespeichert(mv)).K.plans.p.items.map(x => x.id).join('');
  P.ok('getauscht: Enter wählt, „Nur heute“ setzt Dd an Platz zwei mit zwei Sätzen, nichts angehängt, der Plan bleibt', fussM && (await reiterM()) === 'Aa Dd* Cc' && tausch.id === 'd' && tausch.sets.length === 2 && (await ordM()) === 'adc' && planM === 'abc', fussM + ' ' + (await reiterM()) + ' ' + (await ordM()) + ' ' + planM);
  await zahlWahl(mv, '#l-r', '10'); await mv.click('.lt-r.act .chk'); await mv.waitForTimeout(60);
  await mv.click('#l-tabs .lx-tab:has-text("Dd")'); await mv.click('#l-items [data-la="menu"]');
  P.ok('mit abgehaktem Satz kein „Austauschen“ mehr', !(await mv.$('#l-items .lx-pm [data-la="tausch"]')) && !!(await mv.$('#l-items .lx-pm [data-la="skip"]')));
  await oMv.browser.close();
  /* v226/v227: Pokal nur am besten Wert jemals, auch an der ersten Einheit, wenn ihr bester Satz ungeschlagen bleibt (gleich zählt nicht als geschlagen); sobald eine spätere Einheit darüber liegt, wandert er dorthin */
  const pk = async ld => { const o = await oeffnen({ uhr: new Date(2025, 8, 28, 12), daten: { S: { routines: [], running: null }, LY: {}, K: { ex: { b: { n: 'Bank' } }, log: ld, meta: {}, live: null, plans: {} } } }), pg = o.page;
    await bereich(pg, 'training'); await pg.click('#v-training .subtabs [data-v="kraft"]'); await uebAuf(pg); await pg.click('#osheet [data-k="ex"]'); await pg.waitForTimeout(250);
    const r = await pg.evaluate(() => [...document.querySelectorAll('#x-recap .lastx')].map(c => c.querySelectorAll('.rm.rek .pokal').length).join(''));
    await o.browser.close(); return [r, o.fehler]; };
  const [pk1, pf1] = await pk({ '2025-09-01': { b: [[80, 11], [80, 8]] }, '2025-09-08': { b: [[80, 11], [80, 9]] }, '2025-09-22': { b: [[90, 6], [90, 6]] } });
  P.ok('Bestwert der ersten Einheit nur eingestellt: Pokal an der ältesten Karte (v226)', pk1 === '001', pk1);
  const [pk2, pf2] = await pk({ '2025-09-01': { b: [[80, 11]] }, '2025-09-08': { b: [[80, 12]] } });
  P.ok('… später übertroffen: Pokal an der neueren Einheit, nicht an der ersten', pk2 === '10', pk2);
  const [pk3, pf3] = await pk({ '2025-09-01': { b: [[80, 10]] }, '2025-09-08': { b: [[80, 11]] }, '2025-09-15': { b: [[80, 12]] }, '2025-09-22': { b: [[80, 9]] } });
  P.ok('zwei Rekorde nacheinander: Pokal nur am besten 1RM jemals (15.9.), nicht am Rekord vom 8.9. (v227)', pk3 === '0100', pk3);
  /* v302 (15.12., Bild vom Handy eines Kollegen; sein Wort: „ja bau Schalter“, Wahl A): Das Merkmal „eigener Körper“ (bw) blieb beim Umbenennen an der Übung und ließ sich weder sehen
     noch ändern: Aus Dips wurde Schrägbankdrücken, und es zählten weiter 90 kg mit. Jetzt Schalter „Körpergewicht zählt mit“ im Blatt der Übung, gespeichert mit „Speichern“.
     Erhalten bleibt: Name, Gruppe, alle Sätze; Dips und Klimmzüge rechnen ohne Zutun weiter mit dem Körpergewicht (seit G1 dem des Tages, hier eine Wiegung mit 90 kg);
     Umbenennen allein ändert das Merkmal nicht.
     50 kg × 6: mit Körpergewicht (50 + 90) × 1,2 = 168,0; ohne 50 × 1,2 = 60,0. Ganzer Weg: schalten, speichern, neu laden, sichern, getrennt einlesen. */
  {
    const fs = require('fs'), os = require('os'), path = require('path');
    const gleichG = (l, ist, soll) => P.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));
    const bwD = { S: { routines: [], running: null }, LY: {}, W: { entries: { [tag(0)]: 90 } }, MF: {}, MY: {}, T: {}, N: { folders: {}, tasks: {}, notes: {} },
      K: { ex: { d: { n: 'Schrägbankdrücken', bw: 1, g: 'brust' }, e: { n: 'Rudern' } }, log: { [tag(-7)]: { d: [[50, 6]], e: [[50, 6]] } }, plans: {}, meta: {}, live: null } };
    const oB = await oeffnen({ daten: bwD }), bp = oB.page;
    const blatt = async (pg, name) => { await bereich(pg, 'training'); await pg.click('#v-training .subtabs [data-v="kraft"]'); await pg.waitForTimeout(150); await uebAuf(pg); await pg.click('#osheet [data-k="ex"]:has-text("' + name + '")'); await pg.waitForTimeout(250); };
    /* Seit der Nacht 16./17.12. steht der Schalter im Blatt „Übung bearbeiten“ (über „…“ im Blatt der Übung), wie Name und Gruppe */
    const zuAlle = pg => pg.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    const sch = pg => pg.evaluate(() => { const b = document.querySelector('#ubsheet[open] [data-ub="bw"]'); return b && !b.closest('[hidden]') ? b.getAttribute('aria-checked') : 'fehlt'; });
    const rm = async pg => (await text(pg, '#x-stats')).replace(/\s+/g, ' ');
    const auf = async (pg, name) => { await zuAlle(pg); await blatt(pg, name); const r = await rm(pg); await pg.click('#xs-mehr'); await pg.waitForTimeout(250); return r; };
    const sichern = async pg => { await pg.click('#ub-save'); await pg.waitForTimeout(350); };
    let r1 = await auf(bp, 'Schrägbankdrücken');
    gleichG('v302: Übung mit dem Merkmal zeigt den Schalter an, 1RM mit 90 kg (168)', [await sch(bp), r1.includes('168')], ['true', true]);
    await bp.click('#ubsheet [data-ub="bw"]'); await bp.waitForTimeout(100);
    gleichG('v302: Schalter aus, vor „Speichern“ ist nichts gespeichert', [await sch(bp), (await gespeichert(bp)).K.ex.d.bw], ['false', 1]);
    await sichern(bp);
    gleichG('v302: gespeichert ohne Merkmal; Name, Gruppe und Sätze bleiben', (k => [k.ex.d.bw || null, k.ex.d.n, k.ex.d.g, JSON.stringify(k.log[tag(-7)].d)])((await gespeichert(bp)).K), [null, 'Schrägbankdrücken', 'brust', '[[50,6]]']);
    gleichG('v302: das Blatt der Übung darunter rechnet sofort ohne Körpergewicht (60)', [(await rm(bp)).includes('60'), (await rm(bp)).includes('168')], [true, false]);
    r1 = await auf(bp, 'Schrägbankdrücken');
    gleichG('v302: neu geöffnet: Schalter aus, 1RM 60', [await sch(bp), r1.includes('60'), r1.includes('168')], ['false', true, false]);
    await zuAlle(bp);
    await bp.reload(); await bp.waitForTimeout(400);
    gleichG('v302: nach dem Neuladen weiter ohne', (await gespeichert(bp)).K.ex.d.bw || null, null);
    /* Gegenfälle: Umbenennen allein ändert das Merkmal nicht; an einer Übung ohne Merkmal steht der Schalter aus und lässt sich einschalten */
    r1 = await auf(bp, 'Rudern');
    gleichG('v302, Gegenfall: Übung ohne Merkmal, Schalter aus, 1RM 60', [await sch(bp), r1.includes('60')], ['false', true]);
    await bp.fill('#ub-name', 'Rudern eng'); await sichern(bp);
    gleichG('v302, Gegenfall: nur umbenannt, kein Merkmal dazu', (k => [k.ex.e.n, k.ex.e.bw || null])((await gespeichert(bp)).K), ['Rudern eng', null]);
    await auf(bp, 'Rudern eng');
    await bp.click('#ubsheet [data-ub="bw"]'); await bp.fill('#ub-name', 'Klimmzüge'); await sichern(bp);
    gleichG('v302: eingeschaltet und umbenannt in einem Zug, beides gespeichert', (k => [k.ex.e.n, k.ex.e.bw])((await gespeichert(bp)).K), ['Klimmzüge', 1]);
    r1 = await auf(bp, 'Klimmzüge');
    gleichG('v302: Klimmzüge rechnen mit 90 kg (168)', [await sch(bp), r1.includes('168')], ['true', true]);
    await bp.fill('#ub-name', 'Klimmzüge weit'); await sichern(bp);
    gleichG('v302, Gegenfall: umbenennen behält das eingeschaltete Merkmal', (k => [k.ex.e.n, k.ex.e.bw])((await gespeichert(bp)).K), ['Klimmzüge weit', 1]);
    await zuAlle(bp);
    /* Sicherung speichern und in eine leere App einlesen */
    await einstellungen(bp);
    const laden = bp.waitForEvent('download'); await bp.click('#esheet .act[data-h="export"]');
    const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-')), 'sicherung.json'); await (await laden).saveAs(datei);
    const oC = await oeffnen(); await oC.page.setInputFiles('#bk-file', datei); await oC.page.waitForTimeout(400);
    gleichG('v302: Sicherung getrennt eingelesen, Merkmale wie gespeichert', (k => [k.ex.d.bw || null, k.ex.e.bw])((await gespeichert(oC.page)).K), [null, 1]);
    /* Tippfläche: Der Schalter liegt frei (nichts darüber) und ist mindestens 44 px hoch */
    await bp.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await auf(bp, 'Klimmzüge weit');
    P.ok('v302: Schalter frei tippbar, mindestens 44 px hoch', await bp.evaluate(() => { const b = document.querySelector('#ubsheet [data-ub="bw"]'); b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(), o = document.elementFromPoint(r.left + r.width - 30, r.top + r.height / 2); return r.height >= 44 && !!o && b.contains(o); }));
    fehler.push(...oB.fehler, ...oC.fehler);
    await oC.browser.close(); await oB.browser.close();
  }
  await P.ende(null, fehler.concat(pf1, pf2, pf3, oMv.fehler, fp.fehler, mp.fehler, tp.fehler, o22.fehler, gg.fehler, gr.fehler, gq.fehler, gw.fehler, ga.fehler, o20.fehler, o17.fehler, o18.fehler, oKu.fehler, oSk.fehler, oUe.fehler, o19.fehler, o14.fehler, o15.fehler, o16.fehler, w.fehler, g.fehler, r.fehler, e.fehler, b5.fehler, h6.fehler, o7.fehler, rf, o10.fehler, o11.fehler, o12.fehler, o13.fehler));
});
