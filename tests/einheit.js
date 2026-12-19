// Einheit ansehen, Blatt „Plan“, Listen „Übungen“ und „Einheiten“ (17.12., seine Wahl A, A, B, B aus vier Tafeln). Nur erfundene Daten, feste Uhr: Freitag, 20.11.2026.
/* Von Hand gerechnet (1RM nach Epley: Gewicht × (1 + Wdh/30); Wert einer Einheit = Mittel ihrer Sätze, ohne Gewicht das Mittel der Wiederholungen):
   Bankdrücken  11.11. 60×9, 60×9   → 78, 78 → 78
                15.11. 60×10, 60×10 → 80, 80 → 80   gegen 78: +2,56 %
                18.11. 66×10, 60×10 → 88, 80 → 84   gegen 80: +5,0 %; Satz 1 besser, Satz 2 gleich; Rekord (88 über 80)
   Klimmzüge    11.11. 8, 8 → 8;  15.11. 8, 8 → 8 (gleich);  18.11. 10, 10 → 10: +25,0 %; beide Sätze besser; Rekord (10 über 8)
   Einheit 18.11.: Gesamt (5,0 + 25,0) / 2 = +15,0 %, 3 von 4 Sätzen besser, 2 Rekorde; beide Pokale liegen an diesem Tag → „2×“ in der Liste
   Einheit 15.11.: Gesamt (2,56 + 0) / 2 = +1,3 %, kein Pokal;  Einheit 11.11.: die erste, kein Vergleich
   13.11. leichte Woche (Bankdrücken 40×10, 40×10): zählt als Einheit, vergleicht nicht
   20.11. (heute) Arme: Curls 20×10, 20×10, die erste Einheit der Übung, ohne Dauer
   Plan: Oberkörper (Bankdrücken 3 Sätze, Klimmzüge 2) zuletzt vor 2 Tagen (die leichte zählt mit: 13., 15., 18. → Dauer im Mittel der letzten fünf: (50 + 30 + 55 + 60) / 4 = 48,75 → 49 min),
         Arme (Curls 2 Sätze) heute, ohne Dauer. Zusammen 2 Einheiten, 3 Übungen. */
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, blaetterZu } = require('./lib');

const UHR = new Date(2026, 10, 20, 12);
const daten = () => ({ S: { routines: [], running: null }, LY: {}, K: {
  ex: { a: { n: 'Bankdrücken' }, b: { n: 'Klimmzüge' }, c: { n: 'Curls' } }, live: null,
  plans: { p: { n: 'Oberkörper', o: 1, items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 2 }] }, q: { n: 'Arme', o: 2, items: [{ id: 'c', sets: 2 }] } },
  log: { '2026-11-11': { a: [[60, 9], [60, 9]], b: [[0, 8], [0, 8]] }, '2026-11-13': { a: [[40, 10], [40, 10]] }, '2026-11-15': { a: [[60, 10], [60, 10]], b: [[0, 8], [0, 8]] },
    '2026-11-18': { a: [[66, 10], [60, 10]], b: [[0, 10], [0, 10]] }, '2026-11-20': { c: [[20, 10], [20, 10]] } },
  meta: { '2026-11-11': { plan: 'p', dur: 3000 }, '2026-11-13': { plan: 'p', dur: 1800, dl: 1 }, '2026-11-15': { plan: 'p', dur: 3300 }, '2026-11-18': { plan: 'p', dur: 3600 }, '2026-11-20': { plan: 'q' } } } });
/* Text mit „🏆“ an der Stelle jedes Pokals */
const textP = (pg, sel) => pg.evaluate(q => [...document.querySelectorAll(q)].map(e => { const t = [...e.querySelectorAll('.pokal')].map(p => { const n = document.createTextNode('🏆'); p.before(n); return n; }); const x = e.innerText.replace(/\s+/g, ' ').trim(); t.forEach(n => n.remove()); return x; }).join(' | '), sel);
const gym = async p => { await bereich(p, 'training'); await p.waitForTimeout(150); if (await p.$('#v-training .subtabs [data-v="kraft"]')) { await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(100); } };
const plan = async (p, teil) => { if (!(await p.evaluate(() => document.querySelector('#osheet').open))) { await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(100); } if (teil) { await p.click('#osheet [data-o="' + teil + '"]'); await p.waitForTimeout(60); } };
const offen = p => p.evaluate(() => [...document.querySelectorAll('dialog[open]:not(.zu)')].map(d => d.id).sort().join(' '));
const zeile = d => '#osheet [data-k="day"][data-d="' + d + '"]';

lauf(async () => {
  const P = pruefer('Einheit ansehen und Plan');
  const fehler = [];

  /* 1. Blatt „Plan“ */
  const o = await oeffnen({ daten: daten(), uhr: UHR }), p = o.page;
  await gym(p); await plan(p);
  P.ok('Plan: Titel ist der Name des Plans (leer „Plan“), darunter „2 Einheiten · 3 Übungen“', (await text(p, '#os-title')) === 'Plan' && (await text(p, '#o-sub')) === '2 Einheiten · 3 Übungen', (await text(p, '#os-title')) + ' # ' + (await text(p, '#o-sub')));
  const pz = await p.$$eval('#o-items .prow', l => l.map(z => z.querySelector('b').firstChild.textContent + ': ' + z.querySelector('small').textContent + ' # ' + ((z.querySelector('.o-zl') || {}).textContent || '–')).join(' | '));
  P.ok('Plan: je Einheit Übungen, Sätze, übliche Dauer und wann zuletzt', pz === 'Oberkörper: 2 Übungen · 5 Sätze · 49 min # vor 2 Tagen | Arme: 1 Übung · 2 Sätze # heute', pz);
  P.ok('Plan: Abschnitte „Einheiten“ (mit „Einheit“ zum Hinzufügen) und „Verlauf November“', (await text(p, '#osheet h3.sec')) === 'Einheiten Einheit | Verlauf November', await text(p, '#osheet h3.sec'));
  P.ok('Plan: öffnet ohne Fokus im Namensfeld', await p.evaluate(() => document.activeElement.tagName !== 'INPUT'));
  /* Name: tippen gilt sofort, der Titel der Gym-Seite zieht mit, nach dem Neuladen steht er im Blatt; leer heißt er wieder „Plan“ */
  await p.click('#o-name'); await p.fill('#o-name', 'Mein Plan'); await p.waitForTimeout(80);
  P.ok('Name getippt: gespeichert, Gym-Seite „Mein Plan“, der Stift rückt mit', (await gespeichert(p)).K.pn === 'Mein Plan' && (await text(p, '#v-training h2.sec')).startsWith('Mein Plan') && await p.evaluate(() => { const f = document.querySelector('#o-name').getBoundingClientRect(), s = document.querySelector('.o-titel svg').getBoundingClientRect(); return s.left - f.right >= 4 && s.left - f.right <= 12 && f.width > 60; }), await text(p, '#v-training h2.sec'));
  await p.reload(); await p.waitForTimeout(300); await gym(p); await plan(p);
  P.ok('nach dem Neuladen: Titel „Mein Plan“ im Feld und als Name des Blatts', (await p.inputValue('#o-name')) === 'Mein Plan' && (await text(p, '#os-title')) === 'Mein Plan', await text(p, '#os-title'));
  await p.fill('#o-name', ''); await p.waitForTimeout(80);
  P.ok('Name geleert: wieder „Plan“, nichts gespeichert', !(await gespeichert(p)).K.pn && (await text(p, '#os-title')) === 'Plan' && (await text(p, '#v-training h2.sec')).startsWith('Plan'), await text(p, '#os-title'));
  await p.evaluate(() => document.activeElement.blur());

  /* 2. Liste „Übungen“: kleine Kurve je Übung */
  await plan(p, 'uebungen');
  const ue = await p.$$eval('#osheet [data-k="ex"]', l => l.map(b => { const v = b.querySelector('svg.spark'), pts = v ? v.querySelector('polyline').getAttribute('points').split(' ').map(q => q.split(',').map(Number)) : [];
    return b.querySelector('.l > span').textContent + ':' + pts.length + (pts.length ? (pts[0][1] > pts[pts.length - 1][1] ? ' steigt' : ' steigt nicht') + (v.querySelector('circle').getAttribute('cx') === String(pts[pts.length - 1][0]) || +v.querySelector('circle').getAttribute('cx') === pts[pts.length - 1][0] ? ' Punkt am Ende' : ' Punkt fehlt') : b.querySelector('span.spark') ? ' Platz' : ' nichts'); }).join(' | '));
  P.ok('Übungen: Kurve aus den drei normalen Einheiten (ohne die leichte), sie steigt und endet im Punkt; eine Einheit allein hat keine Kurve, nur den Platz', ue === 'Klimmzüge:3 steigt Punkt am Ende | Bankdrücken:3 steigt Punkt am Ende | Curls:0 Platz', ue);
  const ueT = await textP(p, '#osheet [data-k="ex"]');
  P.ok('Übungen: Pokal am Namen, darunter höchstes 1RM oder letzte Sätze, kein „Tempo“', ueT.startsWith('Klimmzüge🏆 Mi., 18. Nov. · 10, 10 Wdh ') && ueT.includes('| Bankdrücken🏆 1RM max 88 kg ') && ueT.endsWith('| Curls 1RM max 26,7 kg') && !ueT.includes('Tempo'), ueT);
  const sparkLinks = await p.$$eval('#osheet [data-k="ex"] .spark', l => l.map(e => Math.round(e.getBoundingClientRect().left)));
  P.ok('Übungen: die Kurven stehen untereinander', sparkLinks.length === 3 && sparkLinks.every(x => x === sparkLinks[0]), sparkLinks.join());

  /* 3. Liste „Einheiten“ */
  await plan(p, 'einheiten');
  const eh = await p.$$eval('#osheet [data-k="day"]', l => l.map(b => { const t = [...b.querySelectorAll('.pokal')].map(x => { const n = document.createTextNode('🏆'); x.before(n); return n; }); const r = b.querySelector('.r'), s = [b.querySelector('.tagk b').textContent + ' ' + b.querySelector('.tagk small').textContent, b.querySelector('.l > span').textContent, b.querySelector('.l small').textContent, r ? r.innerText.replace(/\s+/g, ' ').trim() : '–'].join(' / '); t.forEach(n => n.remove()); return s; }).join(' | '));
  P.ok('Einheiten: Tag als Kachel, Name, Übungen · Sätze · Dauer, rechts Gesamt und Pokale; die leichte ohne Vergleich, die erste ohne Zahl',
    eh === '20 Fr / Arme / 1 Übung · 2 Sätze / – | 18 Mi / Oberkörper / 2 Übungen · 4 Sätze · 60 min / +15,0 % 2×🏆 | 15 So / Oberkörper / 2 Übungen · 4 Sätze · 55 min / +1,3 % | 13 Fr / Oberkörper / 1 Übung · 2 Sätze · 30 min / Leichte Woche | 11 Mi / Oberkörper / 2 Übungen · 4 Sätze · 50 min / –', eh);
  const mass = await p.evaluate(() => { const q = s => [...document.querySelectorAll(s)].map(e => e.getBoundingClientRect()), z = q('#osheet [data-k="day"]'), k = q('#osheet .tagk'), sg = document.querySelector('#osheet .o-seg').getBoundingClientRect(), ul = document.querySelector('#o-mehr ul').getBoundingClientRect();
    return { hoch: Math.round(Math.min(...z.map(r => r.height))), kachel: k.every(r => Math.round(r.width) === 40 && Math.round(r.height) === 40 && Math.round(r.left) === Math.round(k[0].left)), luft: Math.round(ul.top - sg.bottom) }; });
  P.ok('Einheiten: Zeilen ab 44 px, Kacheln gleich groß untereinander, Abstand unter dem Umschalter', mass.hoch >= 44 && mass.kachel && mass.luft >= 12 && mass.luft <= 16, JSON.stringify(mass));

  /* 4. Einheit ansehen: Tipp auf die Zeile zeigt den Rückblick, nicht das Formular */
  await p.click(zeile('2026-11-18')); await p.waitForTimeout(250);
  P.ok('Tipp auf eine Einheit: der Rückblick liegt über dem Blatt „Plan“, „Einheit ändern“ ist zu', (await offen(p)) === 'osheet rsheet', await offen(p));
  const kopf = [await text(p, '#rs-title'), await text(p, '#rs-body .ls-t'), await text(p, '#rs-body .fig')].join(' # ');
  P.ok('Rückblick: „Oberkörper“, Tag und 60 min; Gesamt +15,0 %, 3 von 4 Sätzen besser, 2 Rekorde', kopf === 'Oberkörper # Mi., 18. Nov. · 60 min # +15,0 % Gesamt | 3von 4 Sätze besser | 2 Rekorde', kopf);
  const karten = await p.$$eval('#rs-body .rs-ex', l => l.map(c => { const t = [...c.querySelectorAll('.pokal')].map(x => { const n = document.createTextNode('🏆'); x.before(n); return n; });
    const s = c.querySelector('.rs-kopf').innerText.replace(/\s+/g, ' ').trim() + ' [' + [...c.querySelectorAll('.lt-h span')].map(x => x.textContent).filter(Boolean).join(' ') + '] ' + [...c.querySelectorAll('.lt-r')].map(r => r.innerText.replace(/\s+/g, ' ').trim() + (r.querySelector('.rm.up') ? '↑' : r.querySelector('.rm.down') ? '↓' : '')).join(' ; '); t.forEach(n => n.remove()); return s; }).join(' | '));
  P.ok('Rückblick: je Übung eine Karte mit allen Sätzen; 1RM grün, wo der Satz besser war; Pokal am Rekordsatz; ohne Gewicht keine Spalte kg',
    karten === 'Bankdrücken +5,0 % [# kg Wdh 1RM] 1 66 10 88🏆 ; 2 60 10 80 | Klimmzüge +25,0 % [# Wdh] 1 10 🏆 ; 2 10↑', karten);
  P.ok('Rückblick als Ansicht: Stift und Kreuz oben, kein „Fertig“, kein „Weiter trainieren“ (nicht heute)', await p.evaluate(() => !!document.querySelector('#rs-edit[aria-label="Einheit ändern"]') && !!document.querySelector('#rs-zu') && !document.querySelector('#rs-ok') && !document.querySelector('#rs-weiter')));
  const tipp = await p.evaluate(() => { const m = s => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, t: r.top }; }, a = m('#rs-edit'), b = m('#rs-zu'), k = m('#rs-body .rs-kopf'),
      n = m('#rs-body .rs-kopf>span'), c = m('#rs-body .rs-ex'), th = m('#rs-body .rs-ex .lt-h'), z1 = m('#rs-body .rs-ex .lt-r'), z2 = m('#rs-body .rs-ex .lt-r+.lt-r'), trifft = y => !!document.elementFromPoint(k.x, y).closest('.rs-kopf');
    return { stift: document.elementFromPoint(a.x, a.y).closest('button').id, kreuz: document.elementFromPoint(b.x, b.y).closest('button').id, abstand: Math.round(b.x - a.x),
      oben: Math.round(n.y - c.t), zurTabelle: Math.round(th.y - n.y), zeile: Math.round(z2.y - z1.y), flaeche: trifft(k.y - 21) && trifft(k.y) && trifft(k.y + 21) }; });
  P.ok('Tippflächen: Stift und Kreuz liegen frei und 44 px auseinander', tipp.stift === 'rs-edit' && tipp.kreuz === 'rs-zu' && tipp.abstand >= 44, JSON.stringify(tipp));
  /* 17.12.: Der Name der Übung saß zu tief (32 px unter der Kante, 35 px über der Tabelle bei 25 px je Zeile). Er steht jetzt so weit über der Tabelle wie eine Zeile über der nächsten; getippt wird weiter auf 44 px. */
  P.ok('Kopf der Karte: Name nah an der Kante, zur Tabelle so weit wie von Zeile zu Zeile, Tippfläche 44 px', tipp.oben >= 18 && tipp.oben <= 24 && Math.abs(tipp.zurTabelle - tipp.zeile) <= 3 && tipp.flaeche, JSON.stringify(tipp));
  await p.click('#rs-body .rs-kopf[data-rs="a"]'); await p.waitForTimeout(250);
  P.ok('Kopf der Karte öffnet die Übung über dem Rückblick', (await offen(p)) === 'osheet rsheet xsheet' && (await text(p, '#xs-title')).startsWith('Bankdrücken'), (await offen(p)) + ' ' + (await text(p, '#xs-title')));
  await p.click('#xs-close'); await p.waitForTimeout(250);
  await p.click('#rs-zu'); await p.waitForTimeout(250);
  P.ok('Kreuz schließt den Rückblick, das Blatt „Plan“ bleibt', (await offen(p)) === 'osheet', await offen(p));

  /* 5. Stift → „Einheit ändern“; ändern, speichern, neu laden: Der Rückblick zeigt die neuen Sätze (60×10 → 66×10: 1RM 88, die Einheit 88 gegen 80 = +10,0 %, Gesamt (10 + 25) / 2 = +17,5 %, 4 von 4) */
  await p.click(zeile('2026-11-18')); await p.click('#rs-edit'); await p.waitForTimeout(300);
  P.ok('Stift: „Einheit ändern“ mit dem Tag der Einheit, der Rückblick ist zu', (await offen(p)) === 'ksheet osheet' && (await text(p, '#ks-title')) === 'Einheit ändern' && (await p.inputValue('#k-date')) === '2026-11-18', (await offen(p)) + ' ' + (await p.inputValue('#k-date')));
  await p.fill('#k-w-0-1', '66'); await p.click('#k-save'); await p.waitForTimeout(250);
  const nach = JSON.stringify((await gespeichert(p)).K.log['2026-11-18']);
  P.ok('geändert und gespeichert: 66×10, 66×10; die anderen Tage unverändert', nach === '{"a":[[66,10],[66,10]],"b":[[0,10],[0,10]]}' && JSON.stringify((await gespeichert(p)).K.log['2026-11-15']) === JSON.stringify(daten().K.log['2026-11-15']), nach);
  await p.reload(); await p.waitForTimeout(300); await gym(p); await plan(p, 'einheiten');
  P.ok('nach dem Neuladen, Liste: „+17,5 %“ an der Einheit vom 18.', (await text(p, zeile('2026-11-18') + ' .r b')) === '+17,5 %', await text(p, zeile('2026-11-18') + ' .r'));
  await p.click(zeile('2026-11-18')); await p.waitForTimeout(250);
  P.ok('nach dem Neuladen, Rückblick: Gesamt +17,5 %, 4 von 4 Sätzen besser', (await text(p, '#rs-body .fig')) === '+17,5 % Gesamt | 4von 4 Sätze besser | 2 Rekorde', await text(p, '#rs-body .fig'));
  await p.click('#rs-zu'); await p.waitForTimeout(250);

  /* 6. Leichte Woche: kein Vergleich, keine Farbe, kein Pokal */
  await p.click(zeile('2026-11-13')); await p.waitForTimeout(250);
  const dl = [await text(p, '#rs-body .ls-t'), await text(p, '#rs-body .fig'), await textP(p, '#rs-body .rs-ex .rs-kopf'), String(await p.evaluate(() => document.querySelectorAll('#rs-body .rm.up, #rs-body .rm.down, #rs-body .pokal').length))].join(' # ');
  P.ok('leichte Woche: „Leichte Woche“ unter dem Namen, Sätze und Übungen statt Vergleich, nichts farbig', dl === 'Fr., 13. Nov. · 30 min · Leichte Woche # 2 Sätze | 1 Übung # Bankdrücken # 0', dl);
  await p.click('#rs-zu'); await p.waitForTimeout(250);

  /* 7. Einheit von heute: „Weiter trainieren“ unten; nach dem Training der Rückblick wie bisher mit „Fertig“ und „Ändern“, ohne Stift und Kreuz (Gegenfall) */
  await p.click(zeile('2026-11-20')); await p.waitForTimeout(250);
  P.ok('Einheit von heute: „Weiter trainieren“ steht da; erste Einheit der Übung ohne Prozent', (await text(p, '#rs-weiter')) === 'Weiter trainieren' && (await text(p, '#rs-body .rs-kopf')) === 'Curls Erste Einheit', await text(p, '#rs-body .rs-kopf'));
  await p.click('#rs-weiter'); await p.waitForTimeout(400);
  P.ok('„Weiter trainieren“: das laufende Training ist offen, der Rückblick zu', await p.evaluate(() => document.querySelector('#lsheet').open && !document.querySelector('#rsheet').open), await offen(p));
  await p.click('#l-save'); await p.waitForTimeout(300);
  P.ok('nach „Training beenden“: Rückblick mit „Fertig“ und „Ändern“ unten, ohne Stift und Kreuz oben; auch hier die Karte mit den Sätzen', await p.evaluate(() => document.querySelector('#rsheet').open && !!document.querySelector('#rs-ok') && document.querySelector('#rs-edit').textContent === 'Ändern' && !document.querySelector('#rs-zu') && document.querySelectorAll('#rs-body .rs-ex .lt-r').length === 2));
  await p.click('#rs-ok'); await p.waitForTimeout(250); await blaetterZu(p);
  P.ok('danach unverändert: die Sätze von heute', JSON.stringify((await gespeichert(p)).K.log['2026-11-20']) === '{"c":[[20,10],[20,10]]}', JSON.stringify((await gespeichert(p)).K.log['2026-11-20']));

  /* 8. Kalender: Tag in der Wochenleiste, Zeile der Einheit → Rückblick */
  await p.click('#v-training .wk .wd[data-d="2026-11-18"]'); await p.waitForTimeout(350);
  await p.click('#csheet [data-c="day"]'); await p.waitForTimeout(300);
  P.ok('Kalender: Tipp auf die Einheit des Tages zeigt den Rückblick, nicht das Formular', await p.evaluate(() => document.querySelector('#rsheet').open && !document.querySelector('#ksheet').open && document.querySelector('#rs-title').textContent === 'Oberkörper' && document.querySelectorAll('#rs-body .rs-ex').length === 2), await offen(p));
  await blaetterZu(p);
  /* 9. Hinweis „Rückgängig“ (17.12.: „weiter unten auf dem Bildschirm“): in einem Blatt sitzt er am unteren Rand des Blatts statt 78 px darüber mitten im Inhalt;
        Gegenfälle: auf der Seite bleibt er über der Leiste, im Kalender über „Heute“ */
  const hinweis = () => p.evaluate(() => { const t = document.querySelector('#toast'), r = t.getBoundingClientRect(), d = t.closest('dialog'), u = d ? d.getBoundingClientRect().bottom : innerHeight, l = document.querySelector('.tabs>*').getBoundingClientRect(), h = document.querySelector('#csheet .cs-heute'), hr = h && h.getClientRects().length ? h.getBoundingClientRect() : null;
    return { da: !t.hidden && r.height > 0, text: t.innerText.replace(/\s+/g, ' ').trim(), wo: d ? d.id : 'seite', unten: Math.round(u - r.bottom), hoch: Math.round(r.height), leiste: Math.round(l.top - r.bottom), heute: hr ? r.bottom <= hr.top || r.left >= hr.right || r.right <= hr.left : true }; });
  await p.click('#v-training .wk .wd[data-d="2026-11-18"]'); await p.waitForTimeout(350);
  await p.click('#csheet [data-c="day"]'); await p.waitForTimeout(300); await p.click('#rs-edit'); await p.waitForTimeout(300);
  await p.click('#k-del'); await p.waitForTimeout(350);
  const hK = await hinweis();
  P.ok('Hinweis im Kalender: liegt nicht auf „Heute“', hK.da && hK.wo === 'csheet' && hK.heute, JSON.stringify(hK));
  await blaetterZu(p);
  await plan(p, 'einheiten'); await p.click('#osheet .o-go'); await p.waitForTimeout(250);
  await p.click('#p-del'); await p.click('#p-del'); await p.waitForTimeout(350);
  const hB = await hinweis();
  P.ok('Hinweis im Blatt: „Gelöscht Rückgängig“ sitzt am unteren Rand des Blatts (10 bis 24 px), nicht mitten im Inhalt', hB.da && hB.text === 'Gelöscht Rückgängig' && hB.wo === 'osheet' && hB.unten >= 10 && hB.unten <= 24, JSON.stringify(hB));
  const hT = await p.evaluate(() => { const b = document.querySelector('#toast button'), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; });
  P.ok('Hinweis im Blatt: „Rückgängig“ liegt frei und holt die Einheit zurück', hT, String(hT));
  await p.click('#toast button'); await p.waitForTimeout(300);
  P.ok('nach „Rückgängig“: die Einheit des Plans ist wieder da', !!(await gespeichert(p)).K.plans.p, JSON.stringify(Object.keys((await gespeichert(p)).K.plans)));
  await blaetterZu(p);
  await p.click(zeile('2026-11-13')).catch(() => {});
  await plan(p, 'einheiten'); await p.click(zeile('2026-11-13')); await p.waitForTimeout(250); await p.click('#rs-edit'); await p.waitForTimeout(300);
  await p.evaluate(() => { const o = document.querySelector('#osheet'); if (o.open) o.querySelector('#os-close').click(); }); await p.waitForTimeout(250);
  await p.click('#k-del'); await p.waitForTimeout(400);
  const hS = await hinweis();
  P.ok('Hinweis auf der Seite (Gegenfall): bleibt über der Leiste, 4 bis 14 px', hS.da && hS.wo === 'seite' && hS.leiste >= 4 && hS.leiste <= 14, JSON.stringify(hS));
  await blaetterZu(p);
  /* Im Jahr zeigt die Gym-Seite keinen Plan, das Blatt „Plan“ ist dort nicht erreichbar: Die Kachel mit dem Monat statt des Wochentags lässt sich nicht prüfen. */
  fehler.push(...o.fehler); await o.browser.close();

  /* 10. Schmal und hell: nichts ragt aus dem Blatt, nichts ist abgeschnitten, lange Namen brechen um */
  for (const [B, opt] of [[' (320 px, hell)', { breite: 320, hell: true }], [' (320 px)', { breite: 320 }]]) {
    const d = daten(); d.K.ex.a.n = 'Schrägbankdrücken mit Kurzhanteln im Obergriff'; d.K.plans.p.n = 'Oberkörper mit sehr langem Namen für die Zeile'; d.K.pn = 'Ein Plan mit einem wirklich langen Namen';
    const s = await oeffnen(Object.assign({ daten: d, uhr: UHR }, opt)), q = s.page;
    await gym(q);
    for (const teil of ['uebungen', 'einheiten']) {
      await plan(q, teil);
      const r = await q.evaluate(() => { const dl = document.querySelector('#osheet'), b = dl.getBoundingClientRect(); return { quer: dl.scrollWidth - dl.clientWidth, raus: [...dl.querySelectorAll('.prow, .two, .o-zl, .spark, .tagk, .r, #os-close, .o-titel svg, .sec-a')].filter(e => { const x = e.getBoundingClientRect(); return x.width && (x.left < b.left - 0.5 || x.right > b.right + 0.5); }).length,
        kreuz: (x => document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2).closest('button').id)(document.querySelector('#os-close').getBoundingClientRect()) }; });
      P.ok('Blatt „Plan“, ' + teil + ': nichts ragt hinaus, das Kreuz liegt frei' + B, r.quer <= 0 && r.raus === 0 && r.kreuz === 'os-close', JSON.stringify(r));
    }
    await q.click(zeile('2026-11-18')); await q.waitForTimeout(250);
    const r = await q.evaluate(() => { const dl = document.querySelector('#rsheet'), b = dl.getBoundingClientRect(); return { quer: dl.scrollWidth - dl.clientWidth, raus: [...dl.querySelectorAll('.rs-ex, .rs-kopf, .lt-r, .fig, .x')].filter(e => { const x = e.getBoundingClientRect(); return x.left < b.left - 0.5 || x.right > b.right + 0.5; }).length,
      kn: ['#rs-edit', '#rs-zu'].map(k => (x => document.elementFromPoint(x.left + x.width / 2, x.top + x.height / 2).closest('button').id)(document.querySelector(k).getBoundingClientRect())).join() }; });
    P.ok('Rückblick: nichts ragt hinaus, Stift und Kreuz liegen frei' + B, r.quer <= 0 && r.raus === 0 && r.kn === 'rs-edit,rs-zu', JSON.stringify(r));
    fehler.push(...s.fehler); await s.browser.close();
  }
  await P.ende(null, fehler);
});
