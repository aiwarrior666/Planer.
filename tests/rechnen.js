// Rechnungen im Gym (G1, 16.12.): Körpergewicht des Tages aus dem gleitenden Schnitt statt fester 90 kg, Anteil je Übung, Rekord, Empfehlung mit der ganzen Last, großer Schritt.
// Alle Werte von Hand gerechnet (Epley: Last × (1 + Wdh / 30); Umkehrung: (Maximum / Last − 1) × 30, abgerundet). Alle Tage relativ zu heute (tag()): node tests/grenzen.js rechnen.
// Wiegungen (erfunden): vor 40 Tagen 76; vor 12 und 11 Tagen 79 und 81; vor 2 Tagen 83,4, gestern 81.
//   Schnitt über 7 Tage: vor 40 Tagen 76; vor 11 Tagen (79 + 81) / 2 = 80; gestern (83,4 + 81) / 2 = 82,2.
//   Körpergewicht also: vor 50 Tagen 76 (vor der ersten Wiegung die erste), vor 20 Tagen 76, vor 10 Tagen 80, heute 82,2.
//   Schnitt über 14 Tage: gestern (79 + 81 + 83,4 + 81) / 4 = 81,1.
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, blaetterZu, zahlWahl } = require('./lib');

const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const leer = () => ({ S: { routines: [], running: null }, LY: {}, K: { ex: {}, log: {}, plans: {}, meta: {}, live: null } });
const ein = (K, id, pid, liste) => liste.forEach(([n, s]) => { const d = tag(n); (K.log[d] = K.log[d] || {})[id] = s; K.meta[d] = { dur: 3000, plan: pid }; });
const WIEG = () => ({ [tag(40)]: 76, [tag(12)]: 79, [tag(11)]: 81, [tag(2)]: 83.4, [tag(1)]: 81 });

/* Körper: Dips (Bereich 6–10), Klimmzüge, Liegestütze (Katalog: 65 %), Dips an Ringen (nur vor 20 Tagen: Pause), Bankdrücken als Gegenfall ohne Körpergewicht */
function koerper(wiegungen) {
  const d = leer(), K = d.K;
  K.ex = { d: { n: 'Dips', c: 'dips', bw: 1, z: 10, st: 2.5 }, k: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 }, l: { n: 'Liegestütze', c: 'liegestuetze', bw: 1, st: 2.5 },
    r: { n: 'Dips an Ringen', c: 'dips_ringe', bw: 1, st: 2.5 }, b: { n: 'Bankdrücken', c: 'bankdruecken', st: 2.5 } };
  K.plans.p1 = { n: 'Körper', o: 1, items: ['d', 'k', 'l', 'r', 'b'].map(id => ({ id, sets: 1 })) };
  ein(K, 'd', 'p1', [[20, [[10, 10]]], [10, [[10, 11]]]]);
  ein(K, 'k', 'p1', [[20, [[0, 10]]], [10, [[0, 10]]]]);
  ein(K, 'l', 'p1', [[10, [[0, 20]]]]);
  ein(K, 'r', 'p1', [[20, [[20, 8]]]]);
  ein(K, 'b', 'p1', [[20, [[40, 10]]], [10, [[40, 12]]]]);
  if (wiegungen) d.W = { entries: wiegungen };
  return d;
}
/* Schritte: Seitheben 10 kg × 12, 10, 9 (Schritt 2,5 = 25 %), Bankdrücken 40 × 12, 10, 8 und Hammercurls 20 × 12 (Gegenfälle), Curls 10 × 15 (Sprung geht), Frontheben 10 × 14 (noch nicht),
   Facepulls 5 × 20 (acht über dem oberen Ende), Trizeps 5 × 19 (noch nicht), Butterfly 10 × 10 mit 3 in Reserve (zählt wie 12) */
function schritte() {
  const d = leer(), K = d.K;
  K.ex = { s: { n: 'Seitheben', st: 2.5 }, b: { n: 'Bankdrücken', st: 2.5 }, c: { n: 'Curls', st: 2.5 }, f: { n: 'Facepulls', st: 2.5 }, t: { n: 'Trizepsdrücken', st: 2.5 }, y: { n: 'Butterfly', st: 2.5 }, h: { n: 'Hammercurls', st: 2.5 }, v: { n: 'Frontheben', st: 2.5 } };
  K.plans.p1 = { n: 'Schritte', o: 1, items: [{ id: 's', sets: 3 }, { id: 'b', sets: 3 }, { id: 'c', sets: 1 }, { id: 'f', sets: 1 }, { id: 't', sets: 1 }, { id: 'y', sets: 1 }, { id: 'h', sets: 1 }, { id: 'v', sets: 1 }] };
  ein(K, 's', 'p1', [[3, [[10, 12], [10, 10], [10, 9]]]]);
  ein(K, 'b', 'p1', [[3, [[40, 12], [40, 10], [40, 8]]]]);
  ein(K, 'c', 'p1', [[3, [[10, 15]]]]);
  ein(K, 'h', 'p1', [[3, [[20, 12]]]]);
  ein(K, 'v', 'p1', [[3, [[10, 14]]]]);
  ein(K, 'f', 'p1', [[3, [[5, 20]]]]);
  ein(K, 't', 'p1', [[3, [[5, 19]]]]);
  ein(K, 'y', 'p1', [[3, [[10, 10, 3]]]]);
  /* Deckel 16 (18.12.): Mini 2,5 × 16, Mini zwei 2,5 × 15, Mini drei 2,5 × 16, 14, 12 (Schritt 2,5 kg verdoppelt das Gewicht) */
  K.ex.m = { n: 'Mini', st: 2.5 }; K.ex.n = { n: 'Mini zwei', st: 2.5 }; K.ex.o = { n: 'Mini drei', st: 2.5 };
  K.plans.p1.items.push({ id: 'm', sets: 1 }, { id: 'n', sets: 1 }, { id: 'o', sets: 3 });
  ein(K, 'm', 'p1', [[3, [[2.5, 16]]]]); ein(K, 'n', 'p1', [[3, [[2.5, 15]]]]); ein(K, 'o', 'p1', [[3, [[2.5, 16], [2.5, 14], [2.5, 12]]]]);
  return d;
}

lauf(async () => {
  const P = pruefer('Rechnungen');
  let o, p; const fehler = [];
  const neu = async (d, mehr) => { if (o) { fehler.push(...o.fehler); await o.browser.close(); } o = await oeffnen(Object.assign({ daten: d }, mehr || {})); p = o.page; };
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(120); };
  const starte = async name => { await kraft(); await p.click('#v-training [data-k="start"][aria-label^="' + name + '"]'); await p.waitForTimeout(300); };
  const saetze = async () => { const s = await gespeichert(p); const r = {}; s.K.live.items.forEach(it => { r[it.id] = it.sets.map(x => x.w + '×' + x.r).join(' '); r[it.id + ':g'] = it.sets.map(x => x.eg).join(' '); }); return r; };
  const reiter = async i => { await p.click('#l-tabs [data-la="tab"][data-i="' + i + '"]'); await p.waitForTimeout(60); };
  const zeile = () => p.$$eval('#l-items .lx > .lt .lt-r', l => l.map(z => [...z.children].slice(1, 4).map(c => c.textContent).join('×')).join(' '));
  const warum = async () => { await p.click('#l-emp'); await p.waitForTimeout(150); const t = await text(p, '#wy-text'); await p.click('#wy-close'); await p.waitForTimeout(220); return t.replace(/\u00a0/g, ' '); };
  const abbrechen = async () => { await p.click('#l-del'); await p.click('#l-del'); await p.waitForTimeout(150); };
  const blatt = async id => {
    await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60);
    if (!(await p.$('#osheet [data-k="ex"][data-id="' + id + '"]'))) { await p.click('#osheet [data-fold="uebungenAlt"]'); await p.waitForTimeout(60); }
    await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(200);
    const x = { figs: await text(p, '#x-stats .fig'), karten: await p.$$eval('#x-recap .lastx', l => l.map(c => c.querySelector('.note').innerText.replace(/\s+/g, ' ').trim() + ' # ' + [...c.querySelectorAll('.lt-r')].map(r => r.innerText.replace(/\s+/g, ' ').trim()).join(' / ') + (c.querySelector('.pokal') ? ' # Pokal' : ''))) };
    await p.click('#xs-close'); await p.waitForTimeout(120); return x;
  };

  /* 1. Körpergewicht aus dem Schnitt: Anzeige im Blatt der Übung
     Dips: vor 20 Tagen (76 + 10) × (1 + 10/30) = 114,67; vor 10 Tagen (80 + 10) × (1 + 11/30) = 123,0 → 1RM max 123.
     Klimmzüge: vor 20 Tagen 76 × 10 → 101,33; vor 10 Tagen 80 × 10 → 106,67 → 1RM max 106,7.
     Liegestütze: 65 % von 80 = 52 → 52 × (1 + 20/30) = 86,67 → 86,7 (bis v302: 90 × 1,6667 = 150).
     Bankdrücken (Gegenfall, kein Körpergewicht): 40 × 12 → 56. */
  await neu(koerper(WIEG()));
  const K0 = (await gespeichert(p)).K;
  const bd = await blatt('d'), bk = await blatt('k'), bl = await blatt('l'), bb = await blatt('b');
  P.ok('Dips: 1RM max 123 = (80 + 10) × (1 + 11/30), Körpergewicht vom Schnitt am Tag (80), Zusatzgewicht 10', bd.figs === '10kg Zusatzgewicht | 123kg 1RM max | 2 Einheiten', bd.figs);
  P.ok('Dips: die Zeile der Einheit vor 10 Tagen rechnet mit 80 kg (1RM 123)', / 10 11 123$/.test(bd.karten[0].split(' # ')[1]), JSON.stringify(bd.karten));
  /* Prozent an der Einheit gegen letztes Mal bei gleichem Körpergewicht (80): 90 × (1 + 11/30) = 123 gegen 90 × (1 + 10/30) = 120 → +2,5 % (mit dem Gewicht je Tag wären es 123 / 114,67 = +7,3 %).
     Klimmzüge: gleiche Leistung → kein Prozent („gleich“ wird nicht gezeigt), obwohl die Waage 4 kg mehr zeigt (je Tag: +5,3 %) */
  P.ok('Dips: „+2,5 %“ gegen letztes Mal bei gleichem Körpergewicht', bd.karten[0].split(' # ')[0].endsWith('+2,5 %'), bd.karten[0]);
  P.ok('Klimmzüge: gleiche Leistung bei 4 kg mehr auf der Waage zeigt kein Plus', !/[+−]\d/.test(bk.karten[0].split(' # ')[0]), bk.karten[0]);
  P.ok('Klimmzüge ohne Zusatzgewicht: 1RM max 106,7 = 80 × (1 + 10/30)', bk.figs.includes('106,7kg 1RM max'), bk.figs);
  P.ok('Liegestütze: 65 % vom Körpergewicht (52 kg) → 1RM max 86,7', bl.figs.includes('86,7kg 1RM max'), bl.figs);
  P.ok('Gegenfall Bankdrücken ohne Körpergewicht: 1RM max 56 wie bisher', bb.figs === '40kg Höchstgewicht | 56kg 1RM max | 2 Einheiten', bb.figs);

  /* 2. Empfehlung mit der ganzen Last (heute 82,2 kg)
     Dips (6–10, zuletzt +10 × 11, oben angekommen): (82,2 + 10) × (1 + 11/30) = 126,01; mit +12,5: 126,01 / 94,7 = 1,3306 → 9,92 → 9. 1RM-Spalte: 94,7 × 1,3 = 123,1.
       (bis v302: +12,5 × 6, das untere Ende)
     Klimmzüge (8–12, zuletzt × 10): eine Wdh mehr → 11.
     Dips an Ringen (zuletzt vor 20 Tagen +20 × 8, Pause 14–27 Tage → 10 % der ganzen Last): 102,2 × 0,1 = 10,22 → 5 Schritte = 12,5 kg → +7,5 × 8 (bis v302: +17,5).
     Bankdrücken (Gegenfall): 40 × 12 → 56 / 42,5 → 9,5 → 42,5 × 9. */
  await starte('Körper');
  const s1 = await saetze(), z1 = await zeile();
  P.ok('Dips: +12,5 kg × 9 aus der ganzen Last (92,2 × 11 → 126,01 → mit 94,7 kg 9 Wdh), Grund „oben“; 1RM-Spalte 123,1', s1.d === '12,5×9' && s1['d:g'] === 'oben' && z1 === '12,5×9×123,1', JSON.stringify(s1) + ' ' + z1);
  P.ok('Klimmzüge ohne Zusatzgewicht: eine Wdh mehr (11), kein Sprung', s1.k === '×11' && s1['k:g'] === 'wdh', s1.k + ' ' + s1['k:g']);
  P.ok('Dips an Ringen nach 20 Tagen Pause: 10 % der ganzen Last (10,22 kg → 5 Schritte) → +7,5 × 8', s1.r === '7,5×8' && s1['r:g'] === 'pause:20', s1.r + ' ' + s1['r:g']);
  P.ok('Gegenfall Bankdrücken: 42,5 × 9 wie bisher', s1.b === '42,5×9' && s1['b:g'] === 'oben', s1.b);
  await abbrechen();
  P.ok('Ansehen und Training abbrechen ändern die gespeicherten Gym-Daten nicht', gleich((await gespeichert(p)).K, K0), '');

  /* 3. Rekord nur bei besserer Leistung. Training heute (82,2 kg):
     Dips +10 × 11 wie vor 10 Tagen: mit dem Gewicht je Tag 92,2 × (1 + 11/30) = 126,0 > 123, aber bei gleichem Gewicht 126,0 = 126,0 → kein Rekord (nur die Waage).
     Klimmzüge × 11 (vorher × 10): 82,2 × (1 + 11/30) = 112,3 > 106,67 und > 82,2 × (1 + 10/30) = 109,6 → Rekord.
     Bankdrücken 42,5 × 9 = 55,25 < 56 → kein Rekord. Also 1 Rekord; 2 von 3 Sätzen besser (Klimmzüge, Bankdrücken nicht: 55,25 < 56; Dips gleich) → 1 von 3. */
  await starte('Körper');
  await zahlWahl(p, '#l-w', 10); await zahlWahl(p, '#l-r', 11); await p.click('#l-items .chk'); await p.waitForTimeout(120);
  await reiter(1); await p.click('#l-items .chk'); await p.waitForTimeout(120);
  await reiter(4); await p.click('#l-items .chk'); await p.waitForTimeout(120);
  await p.click('#l-save'); await p.waitForTimeout(300);
  if (!(await p.evaluate(() => document.querySelector('#rsheet').open))) { await p.click('#l-save'); await p.waitForTimeout(300); }
  const rb = await text(p, '#rs-body .fig'), rz = await text(p, '#rs-body [data-rs]');
  P.ok('Rückblick: 1 Rekord (Klimmzüge), Dips mit gleicher Leistung bei schwererem Körper ist keiner; 1 von 3 Sätzen besser', /\| 1 ?von 3 Satz besser \| 1 Rekord$/.test(rb), rb + ' · ' + rz);
  /* Gesamt: Schnitt der Prozente gegen letztes Mal bei gleichem Gewicht: Dips 0, Klimmzüge 112,34 / 109,6 − 1 = +2,5 %, Bankdrücken 55,25 / 56 − 1 = −1,34 % → (0 + 2,5 − 1,34) / 3 = +0,39 → „+0,4 %“ */
  P.ok('Rückblick: Gesamt +0,4 % (Dips gleich, Klimmzüge +2,5 %, Bankdrücken −1,3 %)', rb.startsWith('+0,4 % Gesamt'), rb);
  await p.click('#rs-ok'); await p.waitForTimeout(150);
  /* ganzer Weg: gespeichert ist nur das Zusatzgewicht; nach Neuladen dieselben Zahlen; Sicherung getrennt eingelesen ergibt dasselbe K */
  const K1 = (await gespeichert(p)).K;
  P.ok('gespeichert ist nur das Zusatzgewicht (Dips [10, 11], Klimmzüge [0, 11]), kein Körpergewicht am Satz', JSON.stringify(K1.log[tag(0)].d) === '[[10,11]]' && JSON.stringify(K1.log[tag(0)].k) === '[[0,11]]', JSON.stringify(K1.log[tag(0)]));
  await p.reload(); await p.waitForTimeout(300);
  const bd2 = await blatt('d');
  P.ok('nach Neuladen: Dips 1RM max 126 (heute 92,2 × 11), 3 Einheiten', bd2.figs === '10kg Zusatzgewicht | 126kg 1RM max | 3 Einheiten', bd2.figs);
  { const alles = await gespeichert(p); await neu(leer());
    await bereich(p, 'heute'); await p.setInputFiles('#bk-file', { name: 'sicherung.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(Object.assign({ app: 'takt', v: 1 }, alles))) }); await p.waitForTimeout(400);
    const nach = await gespeichert(p);
    P.ok('Sicherung getrennt eingelesen: Gym und Wiegungen gleich', gleich(nach.K, alles.K) && gleich(nach.W.entries, alles.W.entries), '');
    const bd3 = await blatt('d'); P.ok('… und dieselben Zahlen (1RM max 126)', bd3.figs === bd2.figs, bd3.figs); }

  /* 4. Schnitt über 14 Tage (Einstellung im Bereich Gewicht): heute 81,1 kg → Dips (91,1 × 11 → 124,5 / 93,6 → 9,9 → 9) +12,5 × 9, 1RM-Spalte (81,1 + 12,5) × 1,3 = 121,68 → 121,7 */
  { const d = koerper(WIEG()); d.E = { schnitt: 14 }; await neu(d); await starte('Körper');
    const z = await zeile(); P.ok('Schnitt über 14 Tage: 81,1 kg → 1RM-Spalte 121,7', z === '12,5×9×121,7', z); await abbrechen(); }

  /* 5. Ohne jede Wiegung rechnet die App mit 75 kg (G1b; bis dahin 0: Dips +10 → +20 stand als „+90 %“ da). Dips 1RM max (75 + 10) × (1 + 11/30) = 116,17 → 116,2;
     Empfehlung 116,17 / 87,5 → 9,8 → +12,5 × 9. Liegestütze: 65 % von 75 = 48,75 → 48,8 × (1 + 20/30) = 81,33 → 81,3. Dips an Ringen nach 20 Tagen Pause: 10 % von 95 = 9,5 → 4 Schritte → +10 × 8.
     Im Blatt „Übung bearbeiten“ steht der Hinweis. */
  await neu(koerper(null));
  const od = await blatt('d'), ol = await blatt('l');
  P.ok('ohne Wiegung: Dips mit 75 kg (1RM max 116,2), Liegestütze mit 65 % davon (81,3)', od.figs === '10kg Zusatzgewicht | 116,2kg 1RM max | 2 Einheiten' && ol.figs === '20Wdh Bestwert | 81,3kg 1RM max | 1 Einheit', od.figs + ' · ' + ol.figs);
  await starte('Körper'); const s5 = await saetze();
  P.ok('ohne Wiegung: Dips +12,5 × 9, Dips an Ringen nach der Pause +10 × 8 (10 % der ganzen Last mit 75 kg)', s5.d === '12,5×9' && s5.r === '10×8', s5.d + ' ' + s5.r);
  await abbrechen();
  { await blaetterZu(p); await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60); await p.click('#osheet [data-k="ex"][data-id="l"]'); await p.waitForTimeout(200);
    await p.click('#xs-mehr'); await p.waitForTimeout(200);
    const t0 = await text(p, '#ub-mehr [data-ub="bw"]');
    P.ok('„Übung bearbeiten“ ohne Wiegung: Hinweis am Schalter', t0 === 'Körpergewicht zählt mit Ohne Wiegung rechnet Track. mit 75 kg, davon 65 %', t0); }   // G7: der Anteil steht auch ohne Wiegung da (gerechnet wird mit 48,8 kg)
  /* ganzer Weg: eine Wiegung über den Bereich Gewicht eintragen → die Liegestütze rechnen rückwirkend mit 65 % davon; nach Neuladen gleich */
  { const d = koerper({ [tag(0)]: 80 }); await neu(d);
    const a = await blatt('l'); P.ok('eine Wiegung von heute gilt rückwirkend (vor der ersten Wiegung die erste): Liegestütze 52 × (1 + 20/30) = 86,7', a.figs.includes('86,7kg 1RM max'), a.figs);
    await p.reload(); await p.waitForTimeout(300); const b = await blatt('l'); P.ok('… nach Neuladen gleich', b.figs === a.figs, b.figs);
    await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60); await p.click('#osheet [data-k="ex"][data-id="l"]'); await p.waitForTimeout(200);
    await p.click('#xs-mehr'); await p.waitForTimeout(200);
    const t1 = await text(p, '#ub-mehr [data-ub="bw"]');
    P.ok('„Übung bearbeiten“ mit Wiegung: „Schnitt deiner Wiegungen, davon 65 %“', t1 === 'Körpergewicht zählt mit Schnitt deiner Wiegungen, davon 65 %', t1); }

  /* 5b. Leichte Woche „weniger Gewicht“ (10 %) mit der ganzen Last: Dips zuletzt +10 × 11, heute 82,2 kg → 92,2 × 0,1 = 9,22 → 4 Schritte = 10 kg → ohne Zusatzgewicht × 10
     (Wdh höchstens das obere Ende 10; bis v302: 10 % von 10 kg = 1 kg, ein Schritt wäre mehr als das Doppelte → +10 × 7). Gegenfall Bankdrücken 40 × 12: 4 kg → 2 Schritte → 35 × 12. */
  { const d = koerper(WIEG()); d.K.dl = { [tag(1)]: tag(-5) }; d.E = { dla: 'g' }; await neu(d); await starte('Körper'); const s = await saetze();
    P.ok('leichte Woche, weniger Gewicht: Dips ohne Zusatzgewicht × 10 (10 % der ganzen Last), Bankdrücken 35 × 12', s.d === '×10' && s['d:g'] === 'dl:g' && s.b === '35×12', s.d + ' ' + s['d:g'] + ' ' + s.b);
    await abbrechen(); }

  /* 5c. Nie weniger Wdh als ganz ohne Zusatzgewicht (18.12., sein „ja“ zu Frage 5). Dips, ohne Wiegung 75 kg, Bereich 8–12, Schritt 2,5.
     Pause 30 Tage (20 % der ganzen Last, Wdh: mit Gewicht das untere Ende 8, ohne Gewicht 20 % weniger):
       +2,5 × 20: Last 77,5, 20 % = 15,5 → 7 Schritte, unter 0 → ohne Zusatzgewicht; Anteil 2,5 / 15,5 = 0,161: 0,839 × 16 + 0,161 × 8 = 14,7 → 14; ganz ohne 20 × 0,8 = 16 → 16 (bis dahin 14).
       +20 × 20: 95 → 19 → 8 Schritte = 20 kg → genau 0 → bis dahin das untere Ende 8; ganz ohne 16 → 16.
       Gegenfälle: ohne Zusatzgewicht × 20 → × 16 wie bisher; +40 × 10: 115 → 23 → 10 Schritte → +15 × 8 wie bisher.
     Leichte Woche „weniger Gewicht“ (10 %; Wdh mit Gewicht höchstens das obere Ende 12, ganz ohne vier weniger):
       +2,5 × 20: 7,75 → 4 Schritte, unter 0; Anteil 0,323: 0,677 × 16 + 0,323 × 12 = 14,7 → 14, höchstens 12 → bis dahin 12; ganz ohne 16 → 16.
       +10 × 20: 8,5 → 4 Schritte = 10 → genau 0 → bis dahin 12; ganz ohne 16 → 16.
       Gegenfälle: ohne × 20 → × 16; +40 × 10: 11,5 → 5 Schritte → +27,5 × 10. */
  { const bau = (tage, a, b) => { const d = leer(), K = d.K;
      K.ex = { a: { n: 'Dips A', c: 'dips', bw: 1, st: 2.5 }, b: { n: 'Dips B', c: 'dips', bw: 1, st: 2.5 }, c: { n: 'Dips C', c: 'dips', bw: 1, st: 2.5 }, e: { n: 'Dips E', c: 'dips', bw: 1, st: 2.5 }, f: { n: 'Dips F', c: 'dips', bw: 1, st: 2.5 } };
      K.plans.p1 = { n: 'Eigen', o: 1, items: ['a', 'b', 'c', 'e', 'f'].map(id => ({ id, sets: 1 })) }; ein(K, 'f', 'p1', [[tage, [[25, 16]]]]);
      ein(K, 'a', 'p1', [[tage, [[a, 20]]]]); ein(K, 'b', 'p1', [[tage, [[b, 20]]]]); ein(K, 'c', 'p1', [[tage, [[0, 20]]]]); ein(K, 'e', 'p1', [[tage, [[40, 10]]]]); return d; };
    await neu(bau(30, 2.5, 20)); await starte('Eigen'); const s = await saetze();
    P.ok('Pause 30 Tage: Dips +2,5 × 20 → ohne Zusatzgewicht × 16 (nicht 14)', s.a === '×16' && /^pause/.test(s['a:g']), s.a + ' ' + s['a:g']);
    P.ok('Pause 30 Tage: Dips +20 × 20 → genau 0 kg → × 16 (nicht 8)', s.b === '×16', s.b + ' ' + s['b:g']);
    P.ok('Gegenfälle Pause: ohne × 20 → × 16, +40 × 10 → +15 × 8 wie bisher', s.c === '×16' && s.e === '15×8', s.c + ' / ' + s.e);
    /* Prüfer 18.12.: +25 × 16 → Last 100, 20 % → 8 Schritte → +5; Wdh bis dahin das untere Ende 8, ganz ohne Zusatzgewicht wären es 16 × 0,8 = 12 → +5 × 12 (mehr Zusatzgewicht gab sonst die leichtere Empfehlung) */
    P.ok('Pause 30 Tage: Dips +25 × 16 → +5 × 12, nicht weniger Wdh als ganz ohne', s.f === '5×12', s.f + ' ' + s['f:g']);
    await abbrechen();
    const dl = bau(3, 2.5, 10); dl.K.dl = { [tag(1)]: tag(-5) }; dl.E = { dla: 'g' }; await neu(dl); await starte('Eigen'); const t = await saetze();
    P.ok('leichte Woche: Dips +2,5 × 20 → ohne Zusatzgewicht × 16 (nicht 12)', t.a === '×16' && t['a:g'] === 'dl:g', t.a + ' ' + t['a:g']);
    P.ok('leichte Woche: Dips +10 × 20 → genau 0 kg → × 16 (nicht 12)', t.b === '×16', t.b + ' ' + t['b:g']);
    P.ok('Gegenfälle leichte Woche: ohne × 20 → × 16, +40 × 10 → +27,5 × 10 wie bisher, +25 × 16 → +15 × 12 (ganz ohne wären es 12) wie bisher', t.c === '×16' && t.e === '27,5×10' && t.f === '15×12', t.c + ' / ' + t.e + ' / ' + t.f);
    await abbrechen(); }

  /* 6. Großer Schritt (ohne Körpergewicht)
     Regel: Der Schritt kommt, wenn mit dem neuen Gewicht höchstens zwei Wdh zum unteren Ende fehlen (bei 8–12 also ab 6); gezeigt wird dann wie bisher mindestens das untere Ende.
     Seitheben 10 × 12, 10, 9 (8–12, Schritt 2,5): 14 / 12,5 → 3,6 → 3 < 6 → Gewicht bleibt, führender Satz 13; Abfall bei ihm 1 (Unterschiede 2 und 1, der kleinere mittlere)
       → Satz 2: 13 − 1 = 12, höchstens einer mehr als letztes Mal (10) → 11; Satz 3: 13 − 2 = 11, höchstens 10 → 10. (bis v302: 12,5 × 8, 2, 1)
     Bankdrücken 40 × 12, 10, 8 (Gegenfall): 42,5 × 9, 7, 5 wie bisher.
     Hammercurls 20 × 12 (Gegenfall, üblicher Schritt): 28 / 22,5 → 7,3 → 7 ≥ 6 → 22,5 × 8 wie bisher.
     Curls 10 × 15: 15 / 12,5 → 6,0 → 6 → reicht: 12,5 × 8.
     Frontheben 10 × 14: 14,67 / 12,5 → 5,2 → 5 < 6 → 10 × 15.
     Deckel (18.12., sein Wort: „mache nie mehr als 16 Wdh im ersten“): ab 16 im ersten Satz kommt der Schritt in jedem Fall, mit mindestens dem unteren Ende minus 2 (6), je Satz eine weniger.
     Facepulls 5 × 20: 8,33 / 7,5 → 3,3 → 3 < 6 → 7,5 × 6 (bis 18.12. ab acht über dem oberen Ende mit der ehrlichen Zahl: 7,5 × 3).
     Trizeps 5 × 19: 19 ≥ 16 → 8,17 / 7,5 → 2,7 → 2 < 6 → 7,5 × 6 (bis 18.12. noch nicht: 5 × 20).
     Mini 2,5 × 16: 3,83 / 5 → unter 0 → 5 × 6. Mini zwei 2,5 × 15 (Gegenfall, unter 16): noch eine Wdh → 2,5 × 16. Mini drei 2,5 × 16, 14, 12 → 5 × 6, 5, 4.
     Butterfly 10 × 10 mit 3 in Reserve (zählt wie 12): 14 / 12,5 → 3 < 6 → 10 × 12. */
  await neu(schritte());
  await starte('Schritte'); const s6 = await saetze();
  P.ok('Seitheben 10 × 12: Schritt auf 12,5 wäre zu groß → 10 × 13, 11, 10 mit Grund „gross“', s6.s === '10×13 10×11 10×10' && s6['s:g'] === 'gross gross gross', s6.s + ' ' + s6['s:g']);
  P.ok('Gegenfall Bankdrücken 40 × 12, 10, 8 → 42,5 × 9, 7, 5', s6.b === '42,5×9 42,5×7 42,5×5' && s6['b:g'] === 'oben oben oben', s6.b);
  P.ok('Gegenfall Hammercurls 20 × 12 → 22,5 × 8 wie bisher (7 Wdh nach der Rechnung, zwei dürfen fehlen)', s6.h === '22,5×8' && s6['h:g'] === 'oben', s6.h + ' ' + s6['h:g']);
  P.ok('Curls 10 × 15: jetzt reicht es (6 nach der Rechnung) → 12,5 × 8', s6.c === '12,5×8' && s6['c:g'] === 'oben', s6.c);
  P.ok('Frontheben 10 × 14: noch nicht (5 nach der Rechnung) → 10 × 15', s6.v === '10×15' && s6['v:g'] === 'gross', s6.v + ' ' + s6['v:g']);
  P.ok('Facepulls 5 × 20 (über dem Deckel 16): 7,5 × 6, mindestens das untere Ende minus 2', s6.f === '7,5×6' && s6['f:g'] === 'oben', s6.f);
  P.ok('Trizeps 5 × 19 (über dem Deckel 16): 7,5 × 6', s6.t === '7,5×6' && s6['t:g'] === 'oben', s6.t + ' ' + s6['t:g']);
  P.ok('Mini 2,5 × 16 (genau der Deckel): 5 × 6', s6.m === '5×6' && s6['m:g'] === 'oben', s6.m + ' ' + s6['m:g']);
  P.ok('Gegenfall Mini zwei 2,5 × 15 (unter dem Deckel): noch eine Wdh → 2,5 × 16', s6.n === '2,5×16' && s6['n:g'] === 'gross', s6.n + ' ' + s6['n:g']);
  P.ok('Mini drei 2,5 × 16, 14, 12: 5 × 6, 5, 4', s6.o === '5×6 5×5 5×4' && s6['o:g'] === 'oben oben oben', s6.o + ' ' + s6['o:g']);
  P.ok('Butterfly 10 × 10 mit 3 in Reserve: 10 × 12', s6.y === '10×12' && s6['y:g'] === 'gross', s6.y);
  const w6 = await warum();
  P.ok('„Warum“ beim großen Schritt: ein Satz mit dem Schritt und dem Ziel', w6 === '+2,5 kg wäre noch zu viel: erst 13 Wdh', w6);
  /* im Training: Satz 1 mit 14 Wdh (zwei über dem oberen Ende). 10 × 14 → 14,67 / 12,5 → 5,2 → 5 < 6: kein Sprung mitten im Training; Satz 2: 14 − 2 (Abstand letztes Mal 12 → 10) = 12;
     Satz 3: 14 − 3 (Abstand letztes Mal 12 → 9) = 11 */
  await zahlWahl(p, '#l-r', 14); await p.click('#l-items .chk'); await p.waitForTimeout(150);
  const s7 = await saetze();
  P.ok('Seitheben 10 × 14 geschafft: die nächsten Sätze bleiben bei 10 kg (12, 11), kein Sprung auf 12,5', s7.s === '10×14 10×12 10×11', s7.s + ' ' + s7['s:g']);
  /* Gegenfall im Training: Bankdrücken 42,5 × 14 → 62,33 / 45 → 11,6 → 11 ≥ 8: Sprung auf 45, minus Abstand 2 → 45 × 9 */
  await reiter(1); await zahlWahl(p, '#l-r', 14); await p.click('#l-items .chk'); await p.waitForTimeout(150);
  const s8 = await saetze();
  P.ok('Gegenfall Bankdrücken 42,5 × 14 geschafft: Sprung auf 45 × 9 wie bisher', /^42,5×14 45×9 /.test(s8.b), s8.b + ' ' + s8['b:g']);
  await abbrechen();

  /* 7. Funde der beiden Prüfer (G1b, Nacht 16./17.12.). Körpergewicht wie oben: vor 12 Tagen 79, vor 11 Tagen 80, vor 3 Tagen 80, heute 82,2.
     a) Dropsatz mit eigenem Körper rechnet mit der ganzen Last. Dips letztes Mal +20 × 12, +20 × 10, Drop +10 × 6; heute 82,2 kg:
        Satz 1: 102,2 × 1,4 = 143,08 / 104,7 → 10,99 → 10; Satz 2: 102,2 × 1,3333 = 136,27 / 104,7 → 9,04 → 9.
        Drop: Gewicht (104,7 × 92,2 / 102,2 − 82,2) = 12,26 → +10; Maximum 104,7 × 1,3 × (92,2 × 1,2) / (102,2 × 1,3333) = 110,51 / 92,2 → 5,96 → 5 (bis G1: nur Zusatzgewicht → +10 × 9).
        Gegenfall ohne Körper mit denselben Lasten: Bankdrücken 102,5 × 12, 10, Drop 92,5 × 6 → 105 × 11, 105 × 9, Drop 92,5 × 5 (136,5 × 111 / 136,67 = 110,87 / 92,5 → 5,96 → 5).
     b) Großer Schritt, Vorgabe genau geschafft: Seitheben 10 × 14, 13, 12 → 10 × 15, 14, 13 (14,67 / 12,5 → 5 < 6). Satz 1 mit 15: bleibt 10 × 14, 10 × 13 (bis G1: 12,5 × 5, 12,5 × 4).
        „Warum“ am zweiten Satz nennt den ersten: „erst 15 Wdh im 1. Satz“.
     c) Schritt freigegeben, knapp darunter geblieben: Curls 10 × 15, 13, 12 → 12,5 × 8, 4, 3 (Rechnung 6, 4, 3). Schafft er 7: bleibt 12,5 × 4, 12,5 × 3 (bis G1: zurück auf 10 × 12).
        Gegenfall 5 (unter der Rechnung): 12,5 × 1,1667 = 14,58 / 10 → 13 − 2 = 11 und 13 − 3 = 10 → 10 × 11, 10 × 10 „weniger Gewicht“.
     d) Sehr kleines Gewicht: 2 kg × 20, Schritt 2 → mit 4 kg ginge keine Wdh (3,33 < 4): 2 × 21 (bis G1: 4 × 1).
     e) Dropsatz ohne leichteres Gewicht: 2,5 kg, Schritt 2,5 → der letzte Satz behält 2,5 kg (bis G1: leeres Gewicht).
     f) Rundung: 81,25 × 12 = 113,75 → „113,8“ (bis G1: 113,7, im Rechner 113,7499…).
     g) Pokal: Dips +10 × 11 bei 79 kg (121,6), am Tag darauf wieder +10 × 11 bei 80 kg (123,0): nur die Waage hat sich bewegt → „gleich“, kein Pokal an der neuen Einheit.
        Gegenfall Rudern 40 × 10, dann 40 × 11: Pokal an der neuen.
     h) Kraft „seit“: Latzug vor 60 Tagen ohne Gewicht, vor 12 und 11 Tagen 50 und 55 × 10 → verglichen wird mit der ersten Einheit mit Gewicht (vor 12 Tagen), dasselbe Datum wie bei Rudern. */
  { const d = leer(), K = d.K; d.W = { entries: WIEG() };
    K.ex = { e: { n: 'Dips', c: 'dips', bw: 1, st: 2.5 }, g: { n: 'Bankdrücken', c: 'bankdruecken', st: 2.5 }, w: { n: 'Seitheben', st: 2.5 }, u: { n: 'Curls', st: 2.5 }, m: { n: 'Minihantel', st: 2 }, n: { n: 'Wadenheben', st: 2.5 }, x: { n: 'Schrägbank', st: 1.25 },
      t: { n: 'Dips eng', bw: 1, st: 2.5 }, v: { n: 'Rudern', st: 2.5 }, z: { n: 'Latzug', st: 2.5 } };
    K.plans.p1 = { n: 'Funde', o: 1, items: [{ id: 'e', sets: 3, dr: 1 }, { id: 'g', sets: 3, dr: 1 }, { id: 'w', sets: 3 }, { id: 'u', sets: 3 }, { id: 'm', sets: 1 }, { id: 'n', sets: 2, dr: 1 }, { id: 'x', sets: 1 }] };
    ein(K, 'e', 'p1', [[3, [[20, 12], [20, 10], [10, 6]]]]); ein(K, 'g', 'p1', [[3, [[102.5, 12], [102.5, 10], [92.5, 6]]]]);
    ein(K, 'w', 'p1', [[3, [[10, 14], [10, 13], [10, 12]]]]); ein(K, 'u', 'p1', [[3, [[10, 15], [10, 13], [10, 12]]]]);
    ein(K, 'm', 'p1', [[3, [[2, 20]]]]); ein(K, 'n', 'p1', [[3, [[2.5, 10], [2.5, 10]]]]); ein(K, 'x', 'p1', [[3, [[81.25, 12]]]]);
    ein(K, 't', '', [[12, [[10, 11]]], [11, [[10, 11]]]]); ein(K, 'v', '', [[12, [[40, 10]]], [11, [[40, 11]]]]); ein(K, 'z', '', [[60, [[0, 10]]], [12, [[50, 10]]], [11, [[55, 10]]]]);
    await neu(d);
    const bx = await blatt('x'); P.ok('Rundung: 81,25 × 12 = 113,75 steht als „113,8“', /\| 113,8kg 1RM max \|/.test(bx.figs), bx.figs);
    const bt = await blatt('t'), bv = await blatt('v');
    P.ok('Pokal: gleiche Leistung bei mehr Körpergewicht → kein Pokal an der neuen Einheit, er bleibt an der ersten (falls im selben Monat zu sehen)', !/Pokal/.test(bt.karten[0]) && (bt.karten.length < 2 || /# Pokal$/.test(bt.karten[1])), bt.karten.join(' || '));
    P.ok('Gegenfall Rudern 40 × 10 → 40 × 11: Pokal an der neuen Einheit', /# Pokal$/.test(bv.karten[0]), bv.karten.join(' || '));
    await kraft();
    if (await p.$('#v-training [data-k="eb"][data-v="kraft"]')) { await p.click('#v-training [data-k="eb"][data-v="kraft"]'); await p.waitForTimeout(250);
      const seit = await p.$$eval('#ansheet .entries li button', l => l.map(b => b.querySelector('.l span').textContent + ':' + b.querySelector('small').textContent));
      const sz = (seit.find(t => t.startsWith('Latzug:')) || '').slice(7), sv = (seit.find(t => t.startsWith('Rudern:')) || '').slice(7);
      P.ok('Kraft „seit“: Latzug zählt ab der ersten Einheit mit Gewicht (dasselbe Datum wie Rudern)', !!sz && sz === sv, seit.join(' | '));
    } else P.ok('Kraft „seit“: keine Kachel „Kraft“, weil im laufenden Monat noch keine Einheit liegt (Monatsanfang)', tag(11).slice(0, 7) !== tag(0).slice(0, 7), tag(0));   // Grenztage 1.1., 1.2., 1.3.: Die Kachel zeigt den Monat
    await starte('Funde'); const s = await saetze();
    P.ok('Dropsatz mit eigenem Körper: Dips +22,5 × 10, +22,5 × 9, Drop +10 × 5 (ganze Last)', s.e === '22,5×10 22,5×9 10×5', s.e + ' ' + s['e:g']);
    P.ok('Gegenfall Bankdrücken: 105 × 11, 105 × 9, Drop 92,5 × 5', s.g === '105×11 105×9 92,5×5', s.g);
    P.ok('Seitheben 10 × 14, 13, 12 → 10 × 15, 14, 13 (großer Schritt)', s.w === '10×15 10×14 10×13' && s['w:g'] === 'gross gross gross', s.w + ' ' + s['w:g']);
    P.ok('Curls 10 × 15, 13, 12 → 12,5 × 8, 4, 3', s.u === '12,5×8 12,5×4 12,5×3', s.u);
    /* geändert 18.12. (sein Wort zum Deckel 16): 20 ≥ 16 → Schritt auf 4 kg, Rechnung 3,33 / 4 → unter 0, Boden 8 − 2 = 6 (bis dahin 2 × 21, weil der Sprung „4 kg × 1“ ergeben hätte) */
    P.ok('Minihantel 2 kg × 20, Schritt 2: über dem Deckel 16 → 4 × 6, kein „4 kg × 1“', s.m === '4×6' && s['m:g'] === 'oben', s.m + ' ' + s['m:g']);
    P.ok('Dropsatz ohne leichteres Gewicht (2,5 kg, Schritt 2,5): der letzte Satz behält sein Gewicht', /^2,5×11 2,5×1[01]$/.test(s.n), s.n);
    await reiter(2); await p.click('#l-items .chk'); await p.waitForTimeout(150);
    const s2 = await saetze(), w2 = await warum();
    P.ok('Seitheben, Vorgabe 15 genau geschafft: die nächsten Sätze bleiben 10 × 14 und 10 × 13', s2.w === '10×15 10×14 10×13', s2.w + ' ' + s2['w:g']);
    P.ok('„Warum“ am zweiten Satz nennt die Schwelle im ersten', w2 === '+2,5 kg wäre noch zu viel: erst 15 Wdh im 1. Satz', w2);
    await reiter(3); await zahlWahl(p, '#l-r', 7); await p.click('#l-items .chk'); await p.waitForTimeout(150);
    const s3 = await saetze();
    P.ok('Curls nach dem Schritt mit 7 statt 8: Gewicht bleibt (12,5 × 4, 12,5 × 3)', s3.u === '12,5×7 12,5×4 12,5×3', s3.u + ' ' + s3['u:g']);
    await abbrechen(); await starte('Funde'); await reiter(3); await zahlWahl(p, '#l-r', 5); await p.click('#l-items .chk'); await p.waitForTimeout(150);
    const s4 = await saetze();
    P.ok('Gegenfall Curls mit 5 (unter der Rechnung): zurück auf 10 × 11, 10 × 10', s4.u === '12,5×5 10×11 10×10', s4.u + ' ' + s4['u:g']);
    await abbrechen(); }

  /* i) Pause: Das Zusatzgewicht reicht für die 20 % nicht. Dips +15 × 10, +15 × 8 vor 30 Tagen, heute 82,2 kg: 20 % von 97,2 = 19,44 kg > 15 → ohne Zusatzgewicht,
        Wdh (seit G7) zwischen „ohne Zusatzgewicht“ (n × 0,8) und „das Gewicht reicht genau“ (unteres Ende 8), je nach Anteil t = 15 / 19,44 = 0,7716:
        Satz 1: 0,2284 × 8 + 0,7716 × 8 = 8; Satz 2: 0,2284 × 6,4 + 0,7716 × 8 = 7,63 → 7 (bis G1: +15 × 8, +15 × 6, schwerer als nach 20 Tagen Pause).
     j) Leichte Woche „weniger Gewicht“: Klimmzüge +5 × 10: 10 % von 87,2 = 8,72 > 5 → ohne Zusatzgewicht, Wdh zwischen „vier weniger“ (6) und „wie letztes Mal“ (10),
        t = 5 / 8,72 = 0,5734: 0,4266 × 6 + 0,5734 × 10 = 8,29 → 8 (bis G1: +5 × 6). */
  { const d = leer(), K = d.K; d.W = { entries: WIEG() };
    K.ex = { a: { n: 'Dips', c: 'dips', bw: 1, st: 2.5 } }; K.plans.p1 = { n: 'Pause', o: 1, items: [{ id: 'a', sets: 2 }] };
    ein(K, 'a', 'p1', [[30, [[15, 10], [15, 8]]]]);
    await neu(d); await starte('Pause'); const s = await saetze();
    P.ok('Pause 30 Tage, Zusatzgewicht reicht nicht: Dips ohne Zusatzgewicht × 8, × 7', s.a === '×8 ×7' && /^pause:30 pause:30$/.test(s['a:g']), s.a + ' ' + s['a:g']);
    await abbrechen(); }
  { const d = leer(), K = d.K; d.W = { entries: WIEG() };
    K.ex = { q: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 } }; K.plans.p1 = { n: 'Leicht', o: 1, items: [{ id: 'q', sets: 1 }] };
    ein(K, 'q', 'p1', [[3, [[5, 10]]]]); K.dl = { [tag(1)]: tag(-5) }; d.E = { dla: 'g' };
    await neu(d); await starte('Leicht'); const s = await saetze();
    P.ok('leichte Woche, Zusatzgewicht reicht nicht: Klimmzüge ohne Zusatzgewicht × 8', s.q === '×8' && s['q:g'] === 'dl:g', s.q + ' ' + s['q:g']);
    await abbrechen(); }

  /* k) Stillstand bei steigender Waage: Klimmzüge sieben Wochen lang 10, 9, 8 ohne Zusatzgewicht, die Waage steigt um 0,2 kg je Woche. Die Leistung steht → „Steht seit …“
        (bis G1 rechnete jede Einheit mit ihrem Körpergewicht, der Wert stieg und die Zeile fehlte). */
  { const d = leer(), K = d.K; d.W = { entries: {} };
    K.ex = { k: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 } }; K.plans.p1 = { n: 'Zug', o: 1, items: [{ id: 'k', sets: 3 }] };
    for (let i = 6; i >= 0; i--) { d.W.entries[tag(i * 7)] = Math.round((80 + (6 - i) * 0.2) * 10) / 10; ein(K, 'k', 'p1', [[i * 7, [[0, 10], [0, 9], [0, 8]]]]); }
    await neu(d); await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60);
    await p.click('#osheet [data-k="ex"][data-id="k"]'); await p.waitForTimeout(200);
    const st = await p.evaluate(() => { const e = document.querySelector('#x-stats .x-st'); return e ? e.textContent.trim() : ''; });
    P.ok('Stillstand bei steigender Waage: „Steht seit …“ steht im Blatt der Übung', /^Steht seit \d Einheiten/.test(st), st);
    await blaetterZu(p); }

  /* l) Am 31. zählt die Einheit vom 1. überall mit (Kachel und Ebene nahmen 30 Tage, Liste und Blatt den Monat). Feste Tage, Uhr auf dem 31.12.2026:
        Rudern 5.10. 50 × 10 (66,67), 1.12. 60 × 10 (80) → Kraft +20,0 % in der Kachel des Monats. */
  { const d = leer(), K = d.K; K.ex = { r: { n: 'Rudern', st: 2.5 } }; K.plans.p1 = { n: 'Zug', o: 1, items: [{ id: 'r', sets: 1 }] };
    K.log = { '2026-10-05': { r: [[50, 10]] }, '2026-12-01': { r: [[60, 10]] } }; K.meta = { '2026-10-05': { dur: 3000, plan: 'p1' }, '2026-12-01': { dur: 3000, plan: 'p1' } };
    await neu(d, { uhr: new Date(2026, 11, 31, 12) }); await kraft();
    const fg = await text(p, '#v-training .figs');
    P.ok('31.12.: die Einheit vom 1.12. zählt in der Kachel „Kraft“ mit (+20,0 %)', /\+20,0\s*%/.test(fg), fg); }

  /* 8. Funde des Abschluss-Prüfers (Nacht 16./17.12.). Ohne Wiegung: Körpergewicht 75 kg. Die Frage nach der Reserve ist aus (K.res = 0), damit mehrere Sätze nacheinander abgehakt werden können.
     a) Dropsatz ohne Zusatzgewicht bleibt einer: Klimmzüge letztes Mal +5 × 8, +5 × 6, Drop ohne Zusatz × 6. Heute: +5 × 9, +5 × 7 (9 − 2, höchstens einer mehr als 6),
        Drop: Maximum 80 × (37/30) × (75 × 1,2) / (80 × 1,2) = 92,5 / 75 → 7,0 → 7 ohne Zusatz. Nach dem Haken an Satz 1 bleibt der Drop ohne Zusatzgewicht
        (bis dahin füllte das Abhaken jedes leere Gewicht mit dem des Satzes: +5 × 7). Gegenfall: Eine Übung ohne Vorgabe übernimmt die 20 kg weiter in den leeren zweiten Satz.
     b) Die gesenkte Grenze für „weniger Gewicht“ gilt nur für den Schritt, den die Empfehlung selbst gegeben hat.
        Kniebeuge 8–12 zweimal 30 × 12, 50 × 9, 50 × 8, 50 × 7. Heute Satz 1 wie empfohlen, Satz 2 nur 50 × 4: 56,67 / 42,5 → 10 ≥ 8 → 42,5; Satz 3: 10 − 1 = 9, Satz 4: 10 − 2 = 8
        (bis dahin maß die Grenze am ersten Satz mit 30 kg: 50 × 3, 50 × 2).
        Bankdrücken 40 × 12, 10, 9, heute selbst 47,5 gewählt und 5 geschafft: 55,42 / 45 → 6, / 42,5 → 9 ≥ 8 → 42,5; Satz 2: 9 − 2 = 7, Satz 3: 9 − 3 = 6 (bis dahin 47,5 × 3, 47,5 × 1).
     c) Kleines Gewicht mitten im Training: Seitheben 2,5 kg × 25, 24 (Schritt 2,5). Start 2,5 × 26 („gross“: mit 5 kg ginge keine Wdh). Schafft er 28: Satz 2 bleibt bei 2,5 kg
        (bis dahin „5 kg × 1, mehr Gewicht“, der Vorschlag, den der Start gerade nicht macht). */
  { const d = leer(), K = d.K; K.res = 0;
    K.ex = { k: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 }, n: { n: 'Neue Übung', st: 2.5 }, q: { n: 'Kniebeuge', st: 2.5 }, b: { n: 'Bankdrücken', st: 2.5 }, s: { n: 'Seitheben', st: 2.5 } };
    K.plans.p1 = { n: 'Abschluss', o: 1, items: [{ id: 'k', sets: 3, dr: 1 }, { id: 'n', sets: 2 }, { id: 'q', sets: 4 }, { id: 'b', sets: 3 }, { id: 's', sets: 2 }] };
    ein(K, 'k', 'p1', [[3, [[5, 8], [5, 6], [0, 6]]]]);
    ein(K, 'q', 'p1', [[7, [[30, 12], [50, 9], [50, 8], [50, 7]]], [3, [[30, 12], [50, 9], [50, 8], [50, 7]]]]);
    ein(K, 'b', 'p1', [[3, [[40, 12], [40, 10], [40, 9]]]]);
    ein(K, 's', 'p1', [[3, [[2.5, 25], [2.5, 24]]]]);
    const hak = async () => { await p.click('#l-items .lt-r.act .chk'); await p.waitForTimeout(150); };
    await neu(d); await starte('Abschluss'); const s0 = await saetze();
    P.ok('Klimmzüge +5 × 8, +5 × 6, Drop × 6 → +5 × 9, +5 × 7, Drop ohne Zusatzgewicht × 7', s0.k === '5×9 5×7 ×7', s0.k + ' ' + s0['k:g']);
    await hak(); const s1 = await saetze();
    P.ok('nach dem Haken an Satz 1 bleibt der Dropsatz ohne Zusatzgewicht', s1.k === '5×9 5×7 ×7', s1.k + ' ' + s1['k:g']);
    await reiter(1); await zahlWahl(p, '#l-w', '20'); await zahlWahl(p, '#l-r', '10'); await hak(); const s2 = await saetze();
    P.ok('Gegenfall: ohne Vorgabe übernimmt der leere zweite Satz das Gewicht (20 kg)', /^20×10 20×\d+$/.test(s2.n), s2.n);
    await reiter(2); await hak(); await zahlWahl(p, '#l-r', '4'); await hak(); const s3 = await saetze();
    P.ok('Kniebeuge, Satz 2 nur 50 × 4: zurück auf 42,5 × 9, 42,5 × 8', /^32,5×\d+ 50×4 42,5×9 42,5×8$/.test(s3.q) && /weniger Gewicht/.test(s3['q:g']), s3.q + ' ' + s3['q:g']);
    await reiter(3); await zahlWahl(p, '#l-w', '47,5'); await zahlWahl(p, '#l-r', '5'); await hak(); const s4 = await saetze();
    P.ok('Bankdrücken selbst 47,5 × 5 gewählt: zurück auf 42,5 × 7, 42,5 × 6', s4.b === '47,5×5 42,5×7 42,5×6', s4.b + ' ' + s4['b:g']);
    /* geändert 18.12. (Deckel 16): 2,5 × 25, 24 → Start 5 × 6, 5 (bis dahin 2,5 × 26, 24 „gross“). Im Training selbst 2,5 gewählt und 28 geschafft: Rechnung für 5 kg unter 0,
       Boden 6 minus Abstand letztes Mal (25 → 24) = 5 → Satz 2: 5 × 5 (bis dahin blieb er bei 2,5 kg) */
    await reiter(4); const s5 = await saetze(); await zahlWahl(p, '#l-w', '2,5'); await zahlWahl(p, '#l-r', '28'); await hak(); const s6 = await saetze();
    P.ok('Seitheben 2,5 × 25, 24 → Start 5 × 6, 5 (über dem Deckel)', s5.s === '5×6 5×5' && s5['s:g'] === 'oben oben', s5.s + ' ' + s5['s:g']);
    P.ok('Seitheben selbst 2,5 × 28 geschafft: Satz 2 springt auf 5 × 5, kein „5 kg × 1“', s6.s === '2,5×28 5×5', s6.s + ' ' + s6['s:g']);
    await abbrechen(); }

  /* d) Runde: Eine neue oder zurückgeholte Einheit hakt nichts rückwirkend ab. Zwei Einheiten: A vor 16 Tagen, B vor 14 (Runde voll), A vor 7 (neue Runde: A ✓, B offen).
        Dritte Einheit „Neu“ anlegen → weiter A ✓, B offen, Neu offen, „1 von 3“ (bis dahin zählte die ganze Geschichte mit drei Einheiten neu: A ✓, B ✓, „2 von 3“).
        Der Tag, seit dem sie im Plan ist, steht an der Einheit (seit) und übersteht Neuladen, Sicherung und Einlesen.
        Dasselbe mit einer Einheit aus dem Archiv (zuletzt vor 40 Tagen trainiert). Gegenfall: nur A vor 7 Tagen, dann „Neu“ → A ✓, „1 von 3“ wie bisher. */
  { const basis = mit => { const d = leer(), K = d.K; K.ex = { r: { n: 'Rudern', st: 2.5 } };
      K.plans = { pa: { n: 'A-Tag', o: 1, items: [{ id: 'r', sets: 1 }] }, pb: { n: 'B-Tag', o: 2, items: [{ id: 'r', sets: 1 }] } };
      if (mit === 'archiv') { K.plans.pc = { n: 'C-Tag', a: 1, items: [{ id: 'r', sets: 1 }] }; ein(K, 'r', 'pc', [[40, [[40, 10]]]]); }
      ein(K, 'r', 'pa', (mit === 'gegen' ? [] : [[16, [[40, 10]]]]).concat([[7, [[40, 10]]]])); if (mit !== 'gegen') ein(K, 'r', 'pb', [[14, [[40, 10]]]]); return d; };
    const liste = () => p.$$eval('#v-training .rows.one .row', l => l.map(z => z.querySelector('.name').textContent + (z.classList.contains('is-done') ? ' ✓' : ' –')).join(' | '));
    const kopf = async () => (await text(p, '#v-training h2.sec')).replace(/\s+/g, ' ');
    const neueEinheit = async () => { await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(100); await p.click('#o-add'); await p.waitForTimeout(100);
      await p.fill('#p-name', 'Neu'); await p.click('#p-add'); await p.fill('#uw-q', 'Rudern'); await p.press('#uw-q', 'Enter'); await p.waitForTimeout(80); await p.click('#psheet button[type="submit"]'); await p.waitForTimeout(200); await kraft(); };
    await neu(basis()); await kraft();
    P.ok('Runde: A ✓, B offen, „1 von 2“', (await liste()) === 'A-Tag ✓ | B-Tag –' && /1 von 2/.test(await kopf()), (await liste()) + ' ' + (await kopf()));
    await neueEinheit(); const g1 = await gespeichert(p), nid = Object.keys(g1.K.plans).find(id => g1.K.plans[id].n === 'Neu');
    P.ok('neue Einheit: B bleibt offen, „1 von 3“', (await liste()) === 'A-Tag ✓ | B-Tag – | Neu –' && /1 von 3/.test(await kopf()), (await liste()) + ' ' + (await kopf()));
    P.ok('… an der Einheit steht der Tag, seit dem sie im Plan ist', !!nid && g1.K.plans[nid].seit === tag(0), JSON.stringify(nid && g1.K.plans[nid]));
    await p.reload(); await p.waitForTimeout(300); await kraft(); const g2 = await gespeichert(p);
    P.ok('… nach dem Neuladen dasselbe (gespeichert und angezeigt)', g2.K.plans[nid].seit === tag(0) && (await liste()) === 'A-Tag ✓ | B-Tag – | Neu –', await liste());
    const sich = await p.evaluate(() => localStorage.getItem('takt.v1'));
    await neu(JSON.parse(sich)); await kraft(); const g3 = await gespeichert(p);
    P.ok('… in einem frischen Browser eingelesen dasselbe', g3.K.plans[nid].seit === tag(0) && (await liste()) === 'A-Tag ✓ | B-Tag – | Neu –' && /1 von 3/.test(await kopf()), await liste());
    await neu(basis('archiv')); await kraft();
    await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(100); await p.click('#o-gen [data-og="archiv"]'); await p.waitForTimeout(100); await p.click('#ar-list [data-ar="pc"]'); await p.waitForTimeout(200); await kraft();
    const g4 = await gespeichert(p);
    P.ok('aus dem Archiv zurückgeholt: B bleibt offen, „1 von 3“, alt bleibt ihr letzter Tag', (await liste()) === 'A-Tag ✓ | B-Tag – | C-Tag –' && /1 von 3/.test(await kopf()) && g4.K.plans.pc.alt === tag(40) && g4.K.plans.pc.seit === tag(0), (await liste()) + ' ' + JSON.stringify(g4.K.plans.pc));
    await neu(basis('gegen')); await kraft(); await neueEinheit();
    P.ok('Gegenfall ohne volle Runde davor: A ✓, „1 von 3“ wie bisher', (await liste()) === 'A-Tag ✓ | B-Tag – | Neu –' && /1 von 3/.test(await kopf()), (await liste()) + ' ' + (await kopf())); }

  /* e) Wer mehr geschafft hat, bekommt nach einer Pause nicht weniger. 30 Tage Pause, heute 82,2 kg, Bereich 8–12:
        Dips +2,5 × 12: 20 % von 84,7 = 16,94 > 2,5 → ohne Zusatzgewicht, t = 2,5 / 16,94 = 0,1476: 0,8524 × 9,6 + 0,1476 × 8 = 9,36 → 9 (bis dahin 8 × 67,76 / 82,2 = 6,6 → 6).
        Klimmzüge ohne Zusatzgewicht × 12: 12 × 0,8 = 9,6 → 9 (wie bisher).
     f) Leichte Woche „weniger Gewicht“: Dips +2,5 × 12: 10 % = 8,47 > 2,5, t = 0,2952: 0,7048 × 8 + 0,2952 × 12 = 9,18 → 9 (bis dahin 12 × 76,23 / 82,2 = 11,1 → 11, kaum leichter).
        Klimmzüge ohne Zusatzgewicht × 12 → × 8 (vier weniger, wie bisher). */
  { const bau = n => { const d = leer(), K = d.K; d.W = { entries: WIEG() };
      K.ex = { a: { n: 'Dips', c: 'dips', bw: 1, st: 2.5 }, k: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 } }; K.plans.p1 = { n: 'Stetig', o: 1, items: [{ id: 'a', sets: 1 }, { id: 'k', sets: 1 }] };
      ein(K, 'a', 'p1', [[n, [[2.5, 12]]]]); ein(K, 'k', 'p1', [[n, [[0, 12]]]]); return d; };
    await neu(bau(30)); await starte('Stetig'); const s = await saetze();
    P.ok('Pause 30 Tage: Dips +2,5 × 12 → ohne Zusatzgewicht × 9, Klimmzüge × 12 → × 9 (nicht weniger als ohne Zusatzgewicht)', s.a === '×9' && s.k === '×9', s.a + ' ' + s.k + ' ' + s['a:g']);
    await abbrechen();
    const d = bau(3); d.K.dl = { [tag(1)]: tag(-5) }; d.E = { dla: 'g' }; await neu(d); await starte('Stetig'); const t = await saetze();
    P.ok('leichte Woche: Dips +2,5 × 12 → ohne Zusatzgewicht × 9, Klimmzüge × 12 → × 8', t.a === '×9' && t.k === '×8' && t['a:g'] === 'dl:g', t.a + ' ' + t.k + ' ' + t['a:g']);
    await abbrechen(); }

  /* g) Pokal über drei Einheiten: Dips +12,5 × 13 bei 79,8 kg (92,3 × 1,4333 = 132,30), +15 × 12 bei 79,4 (94,4 × 1,4 = 132,16), +15 × 12 bei 79,6 (94,6 × 1,4 = 132,44).
        Die dritte liegt über der ersten, hat aber dieselben Sätze wie die zweite (mit 79,6 kg gerechnet ebenfalls 132,44): Nur die Waage hat sich bewegt → kein Pokal an der dritten.
        Wiegungen je mehr als sieben Tage auseinander, damit der Schnitt des Tages genau die Wiegung ist. */
  { const d = leer(), K = d.K; d.W = { entries: { [tag(30)]: 79.8, [tag(20)]: 79.4, [tag(10)]: 79.6 } };
    K.ex = { a: { n: 'Dips', c: 'dips', bw: 1, st: 2.5 } }; K.plans.p1 = { n: 'Drei', o: 1, items: [{ id: 'a', sets: 1 }] };
    ein(K, 'a', 'p1', [[30, [[12.5, 13]]], [20, [[15, 12]]], [10, [[15, 12]]]]);
    await neu(d); const b = await blatt('a');
    P.ok('Pokal: dritte Einheit mit denselben Sätzen wie die zweite bekommt ihn nicht (nur die Waage stieg)', b.karten.length > 0 && !/# Pokal$/.test(b.karten[0]), b.karten.join(' || ')); }

  /* 9. Funde des vierten Prüfers zu G7 (G7b).
     a) „Weniger Gewicht“ bis ohne Zusatzgewicht bleibt nach dem Abhaken stehen, auch ohne Dropsatz. Klimmzüge ohne Wiegung (75 kg), letztes Mal +2,5 × 8, 8, 8.
        Heute Satz 1 nur +2,5 × 4: 77,5 × (1 + 4/30) = 87,83 / 75 → 5,1 → 5 ohne Zusatzgewicht (mehr geht nicht herunter) → Sätze 2 und 3: ohne Zusatzgewicht × 5
        (bis dahin schrieb das Abhaken die 2,5 kg wieder hinein: +2,5 × 5).
     b) Die gesenkte Grenze gilt nicht nach „mehr Gewicht“ mitten im Training. Bankdrücken 40 × 12, 8, 6; heute selbst 40 gewählt und 15 geschafft → Satz 2: 42,5 × 9 „mehr Gewicht“
        (60 / 42,5 → 12 − 3). Satz 2 nur 42,5 × 5: 49,58 / 40 → 7, / 37,5 → 9 ≥ 8 → 37,5; Satz 3: 9 − 2 = 7 (bis dahin maß die Grenze am ermüdeten Satz 2 von letztem Mal: 42,5 × 3). */
  { const d = leer(), K = d.K; K.res = 0;
    K.ex = { k: { n: 'Klimmzüge', c: 'klimmzuege', bw: 1, st: 2.5 }, b: { n: 'Bankdrücken', st: 2.5 } };
    K.plans.p1 = { n: 'Vierter', o: 1, items: [{ id: 'k', sets: 3 }, { id: 'b', sets: 3 }] };
    ein(K, 'k', 'p1', [[3, [[2.5, 8], [2.5, 8], [2.5, 8]]]]); ein(K, 'b', 'p1', [[3, [[40, 12], [40, 8], [40, 6]]]]);
    const hak = async () => { await p.click('#l-items .lt-r.act .chk'); await p.waitForTimeout(150); };
    await neu(d); await starte('Vierter'); await zahlWahl(p, '#l-r', '4'); await hak(); const s1 = await saetze();
    P.ok('Klimmzüge +2,5 × 4: die nächsten Sätze ohne Zusatzgewicht × 5, auch gespeichert', s1.k === '2,5×4 ×5 ×5' && /weniger Gewicht/.test(s1['k:g']), s1.k + ' ' + s1['k:g']);
    await reiter(1); await zahlWahl(p, '#l-w', '40'); await zahlWahl(p, '#l-r', '15'); await hak(); const s2 = await saetze();
    P.ok('Bankdrücken 40 × 15: Satz 2 „mehr Gewicht“ 42,5 × 9', /^40×15 42,5×9 /.test(s2.b), s2.b + ' ' + s2['b:g']);
    await zahlWahl(p, '#l-r', '5'); await hak(); const s3 = await saetze();
    P.ok('… Satz 2 nur 42,5 × 5: Satz 3 zurück auf 37,5 × 7', s3.b === '40×15 42,5×5 37,5×7', s3.b + ' ' + s3['b:g']);
    await abbrechen(); }

  /* d) Deckel 16 im Training (18.12.): Mitte 2,5 × 12, 12, 12 letztes Mal (8–12), Vorgabe 2,5 × 13 (großer Schritt: 3,0 / 5 → unter 6). Heute Satz 1 mit 16:
        16 ≥ 12 + 2 und 16 ≥ Deckel → 5 kg; Rechnung 2,5 × (1 + 16/30) = 3,83 / 5 → unter 0, Boden 8 − 2 = 6; Abstand letztes Mal 12 → 12 = 0 → Satz 2 und 3: 5 × 6.
        Gegenfall: Satz 1 mit 15 (unter dem Deckel) → kein Sprung, die Sätze bleiben bei 2,5 kg. */
  { const d = leer(), K = d.K; K.res = 0; K.ex = { e: { n: 'Mitte', st: 2.5 } }; K.plans.p1 = { n: 'Deckel', o: 1, items: [{ id: 'e', sets: 3 }] };
    ein(K, 'e', 'p1', [[3, [[2.5, 12], [2.5, 12], [2.5, 12]]]]);
    const hak = async () => { await p.click('#l-items .lt-r.act .chk'); await p.waitForTimeout(150); };
    await neu(d); await starte('Deckel'); await zahlWahl(p, '#l-r', '15'); await hak(); const g1 = await saetze();
    P.ok('Gegenfall im Training: 2,5 × 15 (unter dem Deckel) → kein Sprung auf 5 kg', /^2,5×15 2,5×\d+ 2,5×\d+$/.test(g1.e), g1.e + ' ' + g1['e:g']);
    await abbrechen(); await neu(d); await starte('Deckel'); await zahlWahl(p, '#l-r', '16'); await hak(); const g2 = await saetze();
    P.ok('im Training 2,5 × 16 (Deckel): Satz 2 und 3 mit 5 kg × 6', g2.e === '2,5×16 5×6 5×6' && /mehr Gewicht/.test(g2['e:g']), g2.e + ' ' + g2['e:g']);
    /* Satz 2 wie empfohlen 5 × 6 geschafft: Satz 3 bleibt 5 × 6 (Prüfer 18.12.: bis dahin nahm „weniger Gewicht, zurück in 8–12“ den Schritt gleich zurück, weil 6 unter 8 liegt) */
    await zahlWahl(p, '#l-r', '6'); await hak(); const g3 = await saetze();
    P.ok('… Satz 2 wie empfohlen 5 × 6: Satz 3 bleibt 5 × 6, kein Zurück auf 2,5', g3.e === '2,5×16 5×6 5×6' && !/weniger Gewicht/.test(g3['e:g']), g3.e + ' ' + g3['e:g']);
    await abbrechen(); }

  /* c) Runde: Eine Einheit an einem Tag vor ihrem seit (nachgetragen oder verschoben) zählt, und die Runde davor gilt nicht zu früh als voll.
        A, B von früher, C seit vor 7 Tagen; A vor 9 Tagen, C vor 8 Tagen → A ✓, C ✓, B offen, „2 von 3“ (bis dahin keine Haken: Die Runde galt mit zwei Einheiten als voll).
        Plan heute angelegt (A, B, C seit heute), A und B auf vor 9 und 8 Tagen gelegt → A ✓, B ✓, C offen (bis dahin keine Haken). */
  { const bau = (seit, tage) => { const d = leer(), K = d.K; K.ex = { r: { n: 'Rudern', st: 2.5 } };
      K.plans = { pa: Object.assign({ n: 'A-Tag', o: 1, items: [{ id: 'r', sets: 1 }] }, seit.pa ? { seit: seit.pa } : {}), pb: Object.assign({ n: 'B-Tag', o: 2, items: [{ id: 'r', sets: 1 }] }, seit.pb ? { seit: seit.pb } : {}),
        pc: Object.assign({ n: 'C-Tag', o: 3, items: [{ id: 'r', sets: 1 }] }, seit.pc ? { seit: seit.pc } : {}) };
      tage.forEach(([pid, n]) => ein(K, 'r', pid, [[n, [[40, 10]]]])); return d; };
    const liste = () => p.$$eval('#v-training .rows.one .row', l => l.map(z => z.querySelector('.name').textContent + (z.classList.contains('is-done') ? ' ✓' : ' –')).join(' | '));
    await neu(bau({ pc: tag(7) }, [['pa', 9], ['pc', 8]])); await kraft();
    P.ok('Einheit einen Tag vor ihrem seit: A ✓, C ✓, B offen', (await liste()) === 'A-Tag ✓ | B-Tag – | C-Tag ✓', await liste());
    await neu(bau({ pa: tag(0), pb: tag(0), pc: tag(0) }, [['pa', 9], ['pb', 8]])); await kraft();
    P.ok('Plan heute angelegt, A und B auf frühere Tage gelegt: A ✓, B ✓, C offen', (await liste()) === 'A-Tag ✓ | B-Tag ✓ | C-Tag –', await liste()); }

  if (o) { fehler.push(...o.fehler); await o.browser.close(); }
  await P.ende(null, fehler);
});
