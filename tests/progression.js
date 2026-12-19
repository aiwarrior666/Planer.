// Progression (Nacht 12./13.12., P5): Wiedereinstieg nach einer Pause, Stillstand und Rückgang im Blatt der Übung, „Warum“ auf Tipp, Tagesform.
// (1) 10 / 20 / 30 Tage ohne die Übung im Training und in track-gym.plaene.naechstes_mal, Schalter aus wie bisher; (2) eine Einheit einer leichten Woche vor 5 Tagen zählt als letzte;
// (3) Stillstand ab sechs flachen Einheiten, nicht bei fünf, nicht steigend, nicht über eine Pause, Rückgang; Wege „Bereich wechseln“ (nur diese Übung, Rückgängig) und „Ersatzübung“
// (Austauschen im Plan, Rückgängig); (4) „Warum“: ein Satz je Grund, die Zeile „Empfehlung“ bleibt reine Zahl; (5) Tagesform aus/an/ohne Health/?gym; (6) neue Felder E.pl, E.tf
// überstehen Neuladen und Einlesen, alte Daten laden tief gleich, Ansehen ändert nichts; 320 px. Alle Tage relativ zu heute (tag()): node tests/grenzen.js progression prüft die Grenztage.
const { APP, oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, einstSeite, blaetterZu, zahlWahl } = require('./lib');

const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const kopie = x => JSON.parse(JSON.stringify(x));
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const S3 = (w, a) => a.map(r => [w, r]);
/* Einheiten eintragen: liste = [[vor Tagen, Sätze], …], alle im Plan pid */
const ein = (K, id, pid, liste) => liste.forEach(([n, s]) => { const d = tag(n); (K.log[d] = K.log[d] || {})[id] = s; K.meta[d] = { dur: 3000, plan: pid }; });
const leer = () => ({ S: { routines: [], running: null }, LY: {}, K: { ex: {}, log: {}, plans: {}, meta: {}, live: null } });

/* Drücken: Bankdrücken vor 10 Tagen (davor oben angekommen), Rudern vor 20, Latzug vor 30 (je 60 × 10, 9, 8), Schrägbank oben, Schulterdrücken zweimal unter dem Bereich,
   Bankdrücken Kurzhantel ohne Verlauf (Startgewicht aus Bankdrücken) */
function drueck() {
  const d = leer(), K = d.K;
  K.ex = { b: { n: 'Bankdrücken', st: 2.5 }, o: { n: 'Schrägbankdrücken', st: 2.5 }, r: { n: 'Schulterdrücken', st: 2.5 }, ro: { n: 'Rudern vorgebeugt', st: 2.5 }, lz: { n: 'Latzug', st: 2.5 }, s: { n: 'Bankdrücken Kurzhantel' } };
  K.plans.p1 = { n: 'Drücken', o: 1, items: ['b', 'o', 'r', 'ro', 'lz', 's'].map(id => ({ id, sets: 3 })) };
  ein(K, 'b', 'p1', [[14, S3(57.5, [12, 10, 9])], [10, S3(60, [10, 9, 8])]]);
  ein(K, 'o', 'p1', [[7, S3(47.5, [11, 10, 9])], [3, S3(50, [12, 11, 10])]]);
  ein(K, 'r', 'p1', [[7, S3(40, [7, 6, 5])], [3, S3(40, [6, 6, 5])]]);
  ein(K, 'ro', 'p1', [[20, S3(60, [10, 9, 8])]]);
  ein(K, 'lz', 'p1', [[30, S3(60, [10, 9, 8])]]);
  return d;
}
/* Stillstand: Beinpresse sechs flache Einheiten, Beinstrecken fünf, Wadenheben steigend, Beinbeugen drei gute und drei schwächere, Hip Thrust flach mit 15 Tagen Pause,
   Ausfallschritte flach und in keinem Plan. Plan „Oberkörper“ (Prüfer P5 Runde 1): Bankdrücken doppelte Progression (60 × 10…12, dann 62,5 mit steigenden Wdh), Kniebeuge Rekord
   vor 100 Tagen, 52 Tage Pause, Aufbau 80 → 97,5 und sechs flache Einheiten bei 100, Rudern sechs flache Einheiten bis vor 15 Tagen, Schulterdrücken nach dem Sprung auf
   62,5 viermal gleich, Latzug neuer Bestwert zwischen zwei schwachen Einheiten */
function still() {
  const d = leer(), K = d.K, t6 = [18, 15, 12, 9, 6, 3];
  K.ex = { f6: { n: 'Beinpresse' }, f5: { n: 'Beinstrecken' }, up: { n: 'Wadenheben stehend' }, dn: { n: 'Beinbeugen sitzend' }, gap: { n: 'Hip Thrust' }, np: { n: 'Ausfallschritte' } };
  K.plans.p1 = { n: 'Beine', o: 1, items: [{ id: 'f6', sets: 3 }, { id: 'f5', sets: 3 }, { id: 'up', sets: 3 }, { id: 'dn', sets: 3, dr: 1 }, { id: 'gap', sets: 3 }] };
  ein(K, 'f6', 'p1', t6.map(n => [n, S3(100, [10, 9, 8])]));
  ein(K, 'f5', 'p1', t6.slice(1).map(n => [n, S3(50, [10, 9, 8])]));
  ein(K, 'up', 'p1', t6.map((n, i) => [n, S3(40 + i * 2.5, [12, 11, 10])]));
  ein(K, 'dn', 'p1', t6.map((n, i) => [n, S3(i < 3 ? 50 : 45, [10, 9, 8])]));
  ein(K, 'gap', 'p1', [33, 30, 27, 9, 6, 3].map(n => [n, S3(80, [10, 9, 8])]));
  ein(K, 'np', 'p1', t6.map(n => [n, S3(20, [10, 9, 8])]));
  Object.assign(K.ex, { dp: { n: 'Bankdrücken', st: 2.5 }, cb: { n: 'Kniebeuge', st: 2.5 }, alt: { n: 'Rudern vorgebeugt', st: 2.5 }, sp: { n: 'Schulterdrücken', st: 2.5 }, nb: { n: 'Latzug', st: 2.5 } });
  K.plans.p2 = { n: 'Oberkörper', o: 2, items: ['dp', 'cb', 'alt', 'sp', 'nb'].map(id => ({ id, sets: 3 })) };
  ein(K, 'dp', 'p2', [[18, S3(60, [10, 9, 8])], [15, S3(60, [11, 10, 9])], [12, S3(60, [12, 11, 10])], [9, S3(62.5, [9, 8, 7])], [6, S3(62.5, [10, 9, 8])], [3, S3(62.5, [10, 9, 9])]]);
  const cb = [[100, S3(120, [10, 9, 8])], [97, S3(120, [10, 9, 8])], [94, S3(120, [10, 9, 8])]];
  for (let i = 0; i < 8; i++) cb.push([42 - i * 3, S3(80 + i * 2.5, [10, 9, 8])]);
  for (let i = 0; i < 6; i++) cb.push([18 - i * 3, S3(100, [10, 9, 8])]);
  ein(K, 'cb', 'p2', cb);
  ein(K, 'alt', 'p2', [30, 27, 24, 21, 18, 15].map(n => [n, S3(70, [10, 9, 8])]));
  ein(K, 'sp', 'p2', [[21, S3(60, [10, 9, 8])], [18, S3(60, [11, 10, 9])], [15, S3(60, [12, 11, 10])], [12, S3(62.5, [9, 8, 7])], [9, S3(62.5, [9, 8, 7])], [6, S3(62.5, [9, 8, 7])], [3, S3(62.5, [9, 8, 7])]]);
  ein(K, 'nb', 'p2', [[18, S3(50, [10, 9, 8])], [15, S3(50, [10, 9, 8])], [12, S3(50, [10, 9, 8])], [9, S3(45, [10, 9, 8])], [6, S3(55, [10, 9, 8])], [3, S3(45, [10, 9, 8])]]);
  /* Prüfer P5 Runde 2, Plan „Arme“ an anderen Tagen: Bizepscurls flach mit einem einzigen guten Tag (kein „Schwächer“), Kabelrudern Bestwert 100, dreimal 97,5 (in der
     Messschwankung), dreimal 90 („seit 3“, nicht 6); nach seinem Weg (sn, in keinem Plan): Face Pulls sechs flache Einheiten nach sn, Seitheben fünf */
  Object.assign(K.ex, { gt: { n: 'Bizepscurls' }, kr: { n: 'Kabelrudern', st: 2.5 }, s6: { n: 'Face Pulls', sn: tag(20) }, s5: { n: 'Seitheben', sn: tag(17) } });
  K.plans.p3 = { n: 'Arme', o: 3, items: [{ id: 'gt', sets: 3 }, { id: 'kr', sets: 3 }] };
  ein(K, 'gt', 'p3', [23, 20, 17, 14, 11, 8, 5, 2].map((n, i) => [n, S3(30, i === 3 ? [13, 12, 11] : [10, 9, 8])]));
  ein(K, 'kr', 'p3', [29, 26, 23, 20, 17, 14, 11, 8, 5, 2].map((n, i) => [n, S3([90, 92.5, 95, 100, 97.5, 97.5, 97.5, 90, 90, 90][i], [10, 10, 10])]));
  ein(K, 's6', 'p3', [26, 23, 20, 17, 14, 11, 8, 5, 2].map(n => [n, S3(20, [12, 11, 10])]));
  ein(K, 's5', 'p3', [26, 23, 20, 17, 14, 11, 8, 5, 2].map(n => [n, S3(12, [12, 11, 10])]));
  return d;
}
/* Tagesform: Bankdrücken oben angekommen; Erholung aus 30 Nächten (HRV um 57 ms), heute niedrig oder normal */
function form(niedrig, tf) {
  const d = leer(), K = d.K;
  K.ex = { b: { n: 'Bankdrücken', st: 2.5 } }; K.plans.p1 = { n: 'Drücken', o: 1, items: [{ id: 'b', sets: 3 }] };
  ein(K, 'b', 'p1', [[6, S3(57.5, [12, 10, 9])], [3, S3(60, [12, 11, 10])]]);
  d.T = { runs: {}, kp: {} };
  for (let i = 30; i >= 1; i--) d.T.kp[tag(i)] = { nv: 55 + i % 5, nh: 52 + i % 3, sl: 420 + (i % 4) * 10 };
  d.T.kp[tag(0)] = niedrig ? { nv: 30, nh: 62, sl: 300 } : { nv: 57, nh: 53, sl: 430 };
  if (tf) d.E = { tf: 1 };
  return d;
}

lauf(async () => {
  const P = pruefer('Progression');
  let o, p;
  const neu = async (d, mehr) => { if (o) await o.browser.close(); o = await oeffnen(Object.assign({ daten: d }, mehr || {})); p = o.page; };
  const fehlerSammeln = []; const zu = async () => { if (o) { fehlerSammeln.push(...o.fehler); await o.browser.close(); o = null; } };
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(120); };
  const starte = async name => { await kraft(); await p.click('#v-training [data-k="start"][aria-label^="' + name + '"]'); await p.waitForTimeout(300); };
  const saetze = async () => { const s = await gespeichert(p); const r = {}; s.K.live.items.forEach(it => { r[it.id] = it.sets.map(x => x.w + '×' + x.r).join(' '); r[it.id + ':g'] = it.sets.map(x => x.eg).join(' '); }); return r; };
  const reiter = async i => { await p.click('#l-tabs [data-la="tab"][data-i="' + i + '"]'); await p.waitForTimeout(60); };
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return !!d && d.open && !d.classList.contains('zu'); }, sel);
  const warum = async () => { await p.click('#l-emp'); await p.waitForTimeout(150); const ok = await offen('#wysheet'), t = await text(p, '#wy-text'); await p.click('#wy-close'); await p.waitForTimeout(220); return ok ? t : '(zu)'; };
  const nurZahl = t => /^Empfehlung (\d+(,\d+)? kg × \d+|\d+ Wdh)$/.test(t);
  const server = async () => {
    await p.evaluate(t => { window.TrackHuelle.info({ app: '3.5', server: { t: 0, s: 0 }, kalender: 'an' }); window.TrackHuelle.lernplan({ verbunden: true, status: 200, doc: { name: 'lernuhr-heute', geaendert: 1, inhalt: { tag: t, stand: 1, aufgaben: [] } } }); }, tag(0));
    await p.evaluate(() => window.TrackHuelle.hochladen()); await p.waitForTimeout(150);
    const m = await p.evaluate(() => window.__post.filter(x => x.art === 'server').pop());
    return m && m.docs['track-gym'] ? JSON.parse(m.docs['track-gym']) : null;
  };
  const nmal = g => { const r = {}; if (g && g.plaene) g.plaene.einheiten.forEach(e => e.uebungen.forEach(u => { r[u.name] = u.naechstes_mal; })); return r; };
  const blattUebung = async (id, nichtImPlan) => {
    await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(60);
    if (nichtImPlan || !(await p.$('#osheet [data-k="ex"][data-id="' + id + '"]'))) { await p.click('#osheet [data-fold="uebungenAlt"]'); await p.waitForTimeout(60); }
    await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(200);
  };

  /* 1. Pause: 10 / 20 / 30 Tage im Training (Bauplan: 60 × 10 → unverändert gesteigert / 52,5 × 10 / 47,5 × 8) und auf dem Server; dazu „Warum“ je Grund (4.) */
  await neu(drueck(), { skript: huelle });
  const K0 = (await gespeichert(p)).K;
  const g1 = await server(), n1 = nmal(g1);
  P.ok('Server: naechstes_mal mit Pausen-Regel (10 Tage wie bisher, 20 Tage −10 %, 30 Tage −20 % am unteren Ende)', n1['Bankdrücken'] === '60×11 60×10 60×9' && n1['Rudern vorgebeugt'] === '52,5×10 52,5×9 52,5×8' && n1['Latzug'] === '47,5×8 47,5×8 47,5×8', JSON.stringify(n1));
  P.ok('Server: ohne Stillstand kein Feld stillstand, Schalter auf Standard ohne Felder', g1 && g1.stillstand === undefined && g1.nach_pause_leichter === undefined && g1.tagesform === undefined, JSON.stringify(g1 && [g1.stillstand, g1.nach_pause_leichter, g1.tagesform]));
  await starte('Drücken');
  const s1 = await saetze();
  P.ok('Training: 10 Tage → 60 × 11, 10, 9 (normal gesteigert)', s1.b === '60×11 60×10 60×9' && s1['b:g'] === 'wdh wdh wdh', s1.b + ' / ' + s1['b:g']);
  P.ok('Training: 20 Tage → 52,5 × 10, 9, 8 (10 % leichter, Wdh wie letztes Mal), Grund pause:20', s1.ro === '52,5×10 52,5×9 52,5×8' && s1['ro:g'] === 'pause:20 pause:20 pause:20', s1.ro + ' / ' + s1['ro:g']);
  P.ok('Training: 30 Tage → 47,5 × 8 (20 % leichter, unteres Ende), Grund pause:30', s1.lz === '47,5×8 47,5×8 47,5×8' && s1['lz:g'] === 'pause:30 pause:30 pause:30', s1.lz + ' / ' + s1['lz:g']);
  P.ok('Training: oben angekommen → 52,5 kg (oben), zweimal unter dem Bereich → 37,5 kg (runter), ohne Verlauf Startgewicht 17,5 × 12 aus Bankdrücken',
    /^52,5×/.test(s1.o) && s1['o:g'] === 'oben oben oben' && /^37,5×/.test(s1.r) && s1['r:g'] === 'runter runter runter' && s1.s === '17,5×12 17,5×12 17,5×12' && s1['s:g'] === 'start:b start:b start:b', JSON.stringify(s1));
  /* 4. Warum: ein Satz je Grund, die Zeile bleibt reine Zahl */
  const W = {}, Z = {};
  for (const [i, id] of ['b', 'o', 'r', 'ro', 'lz', 's'].entries()) { await reiter(i); Z[id] = await text(p, '#l-emp'); W[id] = await warum(); }
  P.ok('Warum wdh: „Letztes Mal 10 Wdh, heute 11“', W.b === 'Letztes Mal 10 Wdh, heute 11', W.b);
  P.ok('Warum oben: „Letztes Mal oben im Bereich (12 Wdh): +2,5 kg“', W.o === 'Letztes Mal oben im Bereich (12 Wdh): +2,5 kg', W.o);
  P.ok('Warum runter: „Zweimal in Folge unter 8 Wdh: −2,5 kg“', W.r === 'Zweimal in Folge unter 8 Wdh: −2,5 kg', W.r);
  P.ok('Warum pause: „20 Tage Pause: −7,5 kg“ und „30 Tage Pause: −12,5 kg und 8 Wdh“', W.ro === '20 Tage Pause: −7,5 kg' && W.lz === '30 Tage Pause: −12,5 kg und 8 Wdh', W.ro + ' | ' + W.lz);
  P.ok('Warum start: „Vorsichtig aus Bankdrücken geschätzt“', W.s === 'Vorsichtig aus Bankdrücken geschätzt', W.s);
  P.ok('Zeile „Empfehlung“: nur Zahlen, kg, ×, Trennzeichen (v158), bei allen sechs', Object.values(Z).every(nurZahl), JSON.stringify(Z));
  P.ok('… und ist ein Knopf mit 44 px Tippfläche, der ein Blatt öffnet', await p.evaluate(() => { const b = document.querySelector('#l-emp'); return b.tagName === 'BUTTON' && b.getBoundingClientRect().height >= 44 && b.getAttribute('aria-haspopup') === 'dialog'; }));
  /* angepasst nach einem Satz: 13 statt 11 Wdh → Satz 2 wird 12 („nach Satz 1 angepasst“) */
  await reiter(0); await zahlWahl(p, '#l-r', 13); await p.click('#l-items .chk'); await p.waitForTimeout(120);
  const w2 = await warum();
  P.ok('Warum nach einem Satz: „Angepasst an Satz 1: 60 kg × 13 Wdh“', w2 === 'Angepasst an Satz 1: 60 kg × 13 Wdh' && nurZahl(await text(p, '#l-emp')), w2 + ' | ' + await text(p, '#l-emp'));
  /* alte Texte am Satz (vor den Kürzeln, z. B. ein Training, das über das Update läuft) ergeben denselben Satz */
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('takt.v1')); const it = s.K.live.items.find(x => x.id === 'o'); it.sets[0].eg = '+2,5 kg'; it.sets[1].eg = 'wie letztes Mal';
    s.K.live.items.find(x => x.id === 'r').sets[0].eg = '−2,5 kg, zurück in 8–12'; localStorage.setItem('takt.v1', JSON.stringify(s)); });
  await p.reload(); await p.waitForTimeout(300); await kraft(); await p.click('#v-training [data-k="live"]'); await p.waitForTimeout(250);
  let alt = '(Training nicht offen)';
  if (await offen('#lsheet')) { await reiter(1); const a = await warum(); await reiter(2); const b = await warum(); alt = a + ' | ' + b; }
  P.ok('alte Texte: „+2,5 kg“ und „−2,5 kg, zurück in 8–12“ ergeben denselben Satz', alt === 'Letztes Mal oben im Bereich (12 Wdh): +2,5 kg | Zweimal in Folge unter 8 Wdh: −2,5 kg', alt);
  await zu();

  /* Satz, den es letztes Mal nicht gab (Plan 3 Sätze, letztes Mal 2; Prüfer P5 Runde 2): nicht die Wdh eines anderen Satzes, sondern „wie Satz 2“ */
  { const d = leer(), K = d.K; K.ex = { b: { n: 'Bankdrücken', st: 2.5 } }; K.plans.p1 = { n: 'Drücken', o: 1, items: [{ id: 'b', sets: 3 }] };
    ein(K, 'b', 'p1', [[6, S3(60, [10, 9])], [3, S3(60, [10, 9])]]); await neu(d); }
  await starte('Drücken');
  { const a = await warum(); await p.click('#l-items .lx > .lt .lt-r[data-s="2"]'); await p.waitForTimeout(100); const c = await warum();
    P.ok('Satz 3 neu im Plan (letztes Mal 2 Sätze): „Letztes Mal 2 Sätze: wie Satz 2“, Satz 1 wie bisher', a === 'Letztes Mal 10 Wdh, heute 11' && c === 'Letztes Mal 2 Sätze: wie Satz 2', a + ' | ' + c); }
  /* Tippfläche der Empfehlung: ganz frei, auch 2 px über der Unterkante liegt nichts darüber (Prüfer P5 Runde 2: die Karte „Letztes Mal“ deckte 3 px ab) */
  P.ok('Empfehlung: auch 2 px über der Unterkante trifft ein Tipp den Knopf', await p.evaluate(() => { const b = document.querySelector('#l-emp'), r = b.getBoundingClientRect();
    return [r.top + 2, r.bottom - 2].every(y => document.elementFromPoint(r.left + 40, y) && document.elementFromPoint(r.left + 40, y).closest('#l-emp') === b); }));
  await zu();

  /* Schalter aus: wie bisher (auch auf dem Server); Einstellungen: Zeile da, ohne Health keine Tagesform-Zeile */
  { const d = drueck(); d.E = { pl: 0 }; await neu(d, { skript: huelle }); }
  const g2 = await server(), n2 = nmal(g2);
  P.ok('Schalter aus: Server wie bisher (20 und 30 Tage normal gesteigert), Feld nach_pause_leichter: false', n2['Rudern vorgebeugt'] === '60×11 60×10 60×9' && n2['Latzug'] === '60×11 60×10 60×9' && g2.nach_pause_leichter === false, JSON.stringify(n2) + ' ' + g2.nach_pause_leichter);
  await starte('Drücken');
  { const s = await saetze(); P.ok('Schalter aus: Training wie bisher', s.ro === '60×11 60×10 60×9' && s.lz === '60×11 60×10 60×9' && s.b === '60×11 60×10 60×9', JSON.stringify(s)); }
  await blaetterZu(p); await einstSeite(p, 'gym');
  const zeilen = async () => p.evaluate(() => [...document.querySelectorAll('#es-body [role="switch"], #es-body [data-h]')].map(b => (b.closest('li') || b).innerText.replace(/\s+/g, ' ').trim()).filter((x, i, a) => x && a.indexOf(x) === i).join(' | '));
  const z1 = await zeilen();
  P.ok('Einstellungen → Gym: „Nach Pause leichter“ (aus), ohne Health keine Zeile „Tagesform“', /Nach Pause leichter/.test(z1) && !/Tagesform/.test(z1) &&
    await p.evaluate(() => document.querySelector('#es-body [data-h="pl"]').getAttribute('aria-checked') === 'false'), z1);
  { const t = await p.evaluate(() => document.querySelector('#info-emp').textContent);
    P.ok('Info: „Nach Pause leichter“ in Anführungszeichen, „10 %“ und „20 %“ ohne Umbruch, ohne Health kein Satz zur Tagesform', /„Nach Pause leichter“/.test(t) && /10\u00a0% leichter/.test(t) && /20\u00a0% leichter/.test(t) && !/Tagesform/.test(t), t); }
  await p.click('#es-body [data-h="pl"]'); await p.waitForTimeout(150);
  P.ok('… an: E.pl fällt weg (Standard)', !('pl' in (await gespeichert(p)).E), JSON.stringify((await gespeichert(p)).E));
  await p.click('#es-body [data-h="pl"]'); await p.waitForTimeout(150);
  await p.reload(); await p.waitForTimeout(300);
  P.ok('… wieder aus: E.pl = 0 übersteht Neuladen', (await gespeichert(p)).E.pl === 0);
  await einstSeite(p, 'gym'); await p.click('#es-body [data-h="emp"]'); await p.waitForTimeout(150);
  P.ok('Empfehlung aus: Zeilen „Reserve“ und „Nach Pause“ verschwinden', await p.evaluate(() => document.querySelector('#es-pl').hidden && document.querySelector('#es-res').hidden));
  await p.click('#es-body [data-h="emp"]'); await p.waitForTimeout(150);
  /* Einlesen: E.pl und E.tf aus einer Sicherung kommen an; eine Sicherung ohne sie ändert nichts */
  await blaetterZu(p);
  const einlesen = async E => { await p.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, routines: [], E })) }); await p.waitForTimeout(400); };
  await einlesen({ tf: 1 }); await p.reload(); await p.waitForTimeout(300);
  { const e = (await gespeichert(p)).E; P.ok('Einlesen: tf aus der Sicherung kommt an, pl bleibt, Neuladen übersteht beides', e.tf === 1 && e.pl === 0, JSON.stringify(e)); }
  await zu();

  /* 2. Leichte Woche (meta.dl kommt mit P6): Einheit vor 5 Tagen zählt als letzte, die normale vor 19 Tagen löst keine Pausen-Regel aus */
  { const d = leer(), K = d.K; K.ex = { k: { n: 'Kniebeuge', st: 2.5 } }; K.plans.p1 = { n: 'Beine', o: 1, items: [{ id: 'k', sets: 3 }] };
    ein(K, 'k', 'p1', [[19, S3(100, [10, 9, 8])], [5, S3(80, [10, 10, 10])]]); K.meta[tag(5)].dl = 1;
    await neu(d); await starte('Beine'); const s = await saetze();
    P.ok('leichte Woche vor 5 Tagen, normale vor 19: keine Pausen-Regel (Tage zählen ab der leichten Einheit)', !/pause/.test(s['k:g']) && +s.k.split('×')[0].replace(',', '.') >= 80, s.k + ' / ' + s['k:g']); }
  await zu();

  /* 2b. Die Pausen-Regel greift nur einmal: alle 15 Tage dran, die letzte Einheit war schon der leichtere Wiedereinstieg (52,5 voll, oben im Bereich) ⇒ normal weiter, nicht noch einmal 10 % weniger */
  { const d = leer(), K = d.K; K.ex = { b: { n: 'Bankdrücken', st: 2.5 } }; K.plans.p1 = { n: 'Torso', o: 1, items: [{ id: 'b', sets: 3 }] };
    ein(K, 'b', 'p1', [[30, S3(60, [10, 9, 8])], [15, S3(52.5, [12, 12, 12])]]);
    await neu(d); await starte('Torso'); const s = await saetze();
    P.ok('Pause nach Pause: kein zweites Abziehen (keine Abwärtsspirale), Gewicht steigt über 52,5', !/pause/.test(s['b:g']) && +s.b.split('×')[0].replace(',', '.') > 52.5, s.b + ' / ' + s['b:g']); }
  await zu();

  /* 3. Stillstand und Rückgang im Blatt der Übung */
  await neu(still());
  const KS = (await gespeichert(p)).K;
  const zeile = async (id, nip) => { await blattUebung(id, nip); const t = await text(p, '#x-stats .x-st'); return t; };
  const st = {};
  for (const id of ['f6', 'f5', 'up', 'dn', 'gap', 'dp', 'cb', 'alt', 'sp', 'nb', 'gt', 'kr']) st[id] = await zeile(id);
  for (const id of ['s6', 's5']) st[id] = await zeile(id, true);
  P.ok('sechs flache Einheiten: „Steht seit 5 Einheiten“', st.f6 === 'Steht seit 5 Einheiten', st.f6);
  P.ok('fünf flache Einheiten: keine Zeile; steigend: keine; flach über 15 Tage Pause: keine', st.f5 === '' && st.up === '' && st.gap === '', JSON.stringify(st));
  P.ok('drei gute, drei 10 % schwächere: „Schwächer seit 3 Einheiten“ (bei Gleichstand zählt der spätere Bestwert)', st.dn === 'Schwächer seit 3 Einheiten', st.dn);
  P.ok('doppelte Progression (Sprung auf 62,5, Wdh steigen): keine Zeile', st.dp === '', st.dp);
  P.ok('Rekord vor der Pause, Aufbau, sechs flache: „Steht seit 5 Einheiten“ (nur seit der Pause gezählt)', st.cb === 'Steht seit 5 Einheiten', st.cb);
  P.ok('letzte Einheit vor 15 Tagen: keine Zeile', st.alt === '', st.alt);
  P.ok('nach dem Sprung viermal gleich: „Steht seit 3 Einheiten“', st.sp === 'Steht seit 3 Einheiten', st.sp);
  P.ok('neuer Bestwert zwischen zwei schwachen Einheiten: kein Rückgang, keine Zeile', st.nb === '', st.nb);
  P.ok('ein einzelner guter Tag unter flachen Einheiten: kein „Schwächer“, „Steht seit 4 Einheiten“ (Schwelle vom mittleren der drei davor)', st.gt === 'Steht seit 4 Einheiten', st.gt);
  P.ok('Bestwert, dreimal knapp darunter, dreimal 7,7 % darunter: „Schwächer seit 3 Einheiten“ (knapp darunter zählt nicht mit)', st.kr === 'Schwächer seit 3 Einheiten', st.kr);
  P.ok('nach seinem Weg (sn): sechs flache Einheiten danach „Steht seit 5 Einheiten“, fünf danach keine Zeile', st.s6 === 'Steht seit 5 Einheiten' && st.s5 === '', st.s6 + ' | ' + st.s5);
  P.ok('sn übersteht das Laden', KS.ex.s6.sn === tag(20) && KS.ex.s5.sn === tag(17), JSON.stringify([KS.ex.s6, KS.ex.s5]));
  P.ok('Ansehen ändert nichts (K tief gleich)', gleich((await gespeichert(p)).K, KS));
  /* Zeile nur im Blatt der Übung, nicht in Listen; im laufenden Training (Tipp auf „Letztes Mal“) auch nicht */
  await blaetterZu(p); await kraft();
  P.ok('Gym-Seite und Blatt „Plan“ ohne Hinweis auf den Stillstand', !/Steht seit|Schwächer seit/.test(await text(p, '#v-training')));
  await starte('Beine'); await p.click('#l-items [data-la="hist"]'); await p.waitForTimeout(200);
  P.ok('aus dem laufenden Training (nur ansehen): keine Zeile', (await offen('#xsheet')) && (await text(p, '#x-stats .x-st')) === '');
  await p.click('#xs-close'); await p.waitForTimeout(200); await p.click('#l-del'); await p.waitForTimeout(80); await p.click('#l-del').catch(() => {}); await p.waitForTimeout(250);
  await blaetterZu(p);
  /* Wege: Bereich wechseln (nur diese Übung, Rückgängig) */
  await blattUebung('f6'); await p.click('#x-stats [data-x="still"]'); await p.waitForTimeout(250);
  P.ok('Tipp öffnet das Blatt „Steht seit 5 Einheiten“ mit dem Namen und zwei Wegen', (await offen('#stsheet')) && (await text(p, '#st-title')) === 'Steht seit 5 Einheiten' && (await text(p, '#st-sub')) === 'Beinpresse' &&
    (await text(p, '#st-body [data-st="bereich"]')) === 'Bereich wechseln Jetzt 8–12 Wdh 10–15' && (await text(p, '#st-body [data-st="ersatz"]')) === 'Ersatzübung Im Plan austauschen', await text(p, '#st-body'));
  const vorB = (await gespeichert(p)).K;
  await p.click('#st-body [data-st="bereich"]'); await p.waitForTimeout(250);
  const nachB = (await gespeichert(p)).K, exAnders = Object.keys(nachB.ex).filter(k => !gleich(nachB.ex[k], vorB.ex[k]));
  P.ok('„Bereich wechseln“: nur Beinpresse bekommt 10–15 (zu/z) und zählt ab der letzten Einheit neu (sn), Pläne und Einheiten unverändert, Blatt zu', gleich(exAnders, ['f6']) && nachB.ex.f6.zu === 10 && nachB.ex.f6.z === 15 && nachB.ex.f6.sn === tag(3) && gleich(nachB.plans, vorB.plans) && gleich(nachB.log, vorB.log) && !(await offen('#stsheet')), JSON.stringify(nachB.ex.f6));
  P.ok('… die Zeile im Blatt der Übung ist weg', (await offen('#xsheet')) && (await text(p, '#x-stats .x-st')) === '', await text(p, '#x-stats .x-st'));
  P.ok('… Hinweis „Bereich 10–15 · Rückgängig“ im Blatt der Übung', /Bereich 10–15/.test(await text(p, '#toast')) && await p.evaluate(() => !document.querySelector('#toast').hidden && !!document.querySelector('#xsheet #toast')));
  await p.click('#toast button:last-child'); await p.waitForTimeout(250);
  P.ok('… Rückgängig: K tief gleich davor', gleich((await gespeichert(p)).K, vorB));
  /* Ersatzübung: Austauschen im Plan an derselben Stelle (Sätze und Dropsatz bleiben), Rückgängig */
  await blaetterZu(p); await blattUebung('dn'); await p.click('#x-stats [data-x="still"]'); await p.waitForTimeout(250);
  const vorE = (await gespeichert(p)).K;
  await p.click('#st-body [data-st="ersatz"]'); await p.waitForTimeout(250);
  const vor = await p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]')].map(b => b.querySelector('.l>span').textContent));
  P.ok('„Ersatzübung“ öffnet „Austauschen“ über dem Blatt mit Vorschlägen (nichts Gleiches aus dem Plan)', (await offen('#uwsheet')) && (await text(p, '#uw-title')) === 'Austauschen' && (await text(p, '#uw-sub')) === 'Beinbeugen sitzend' && vor.length >= 1 &&
    !vor.some(n => ['Beinpresse', 'Beinstrecken', 'Wadenheben stehend', 'Hip Thrust', 'Beinbeugen sitzend'].indexOf(n) >= 0), JSON.stringify(vor));
  await p.click('#uw-list [data-uw="kat"], #uw-list [data-uw="ex"]'); await p.waitForTimeout(300);
  const nachE = (await gespeichert(p)).K, it3 = nachE.plans.p1.items[3], neuId = it3.id, neuN = nachE.ex[neuId] && nachE.ex[neuId].n;
  P.ok('… ein Tipp tauscht im Plan an derselben Stelle (3 Sätze, Dropsatz bleibt), sonst nichts', neuId !== 'dn' && neuN === vor[0] && it3.sets === 3 && it3.dr === 1 && gleich(nachE.plans.p1.items.filter((x, i) => i !== 3), vorE.plans.p1.items.filter((x, i) => i !== 3)) && gleich(nachE.log, vorE.log) && !(await offen('#stsheet')) && !(await offen('#uwsheet')), JSON.stringify(it3) + ' ' + neuN);
  P.ok('… die alte zählt neu (sn), ihre Zeile ist weg', nachE.ex.dn.sn === tag(3) && (await offen('#xsheet')) && (await text(p, '#x-stats .x-st')) === '', JSON.stringify(nachE.ex.dn) + ' ' + await text(p, '#x-stats .x-st'));
  P.ok('… Hinweis „Im Plan ausgetauscht“ mit Rückgängig', /Im Plan ausgetauscht/.test(await text(p, '#toast')));
  await p.click('#toast button:last-child'); await p.waitForTimeout(250);
  P.ok('… Rückgängig: K tief gleich davor (auch die neu angelegte Übung wieder weg)', gleich((await gespeichert(p)).K, vorE));
  /* in keinem Plan: kein Weg „Ersatzübung“ */
  await blaetterZu(p); await blattUebung('np', true); await p.click('#x-stats [data-x="still"]'); await p.waitForTimeout(250);
  P.ok('in keinem Plan: nur „Bereich wechseln“', (await text(p, '#st-body')) === 'Bereich wechseln Jetzt 8–12 Wdh 10–15', await text(p, '#st-body'));
  /* neuer Bereich im Blatt „Übung bearbeiten“: zählt ebenso neu; nur der Schritt geändert: nicht */
  await blaetterZu(p); await blattUebung('cb'); await p.click('#xs-mehr'); await p.waitForTimeout(120);
  await p.click('#ub-st [data-v="5"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  { const x = (await gespeichert(p)).K.ex.cb; P.ok('„Übung bearbeiten“, nur Schritt: kein sn, Zeile bleibt', x.st === 5 && !('sn' in x) && (await text(p, '#x-stats .x-st')) === 'Steht seit 5 Einheiten', JSON.stringify(x)); }
  await p.click('#xs-mehr'); await p.waitForTimeout(120); await p.click('#ub-wdh [data-v="1015"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  { const x = (await gespeichert(p)).K.ex.cb; P.ok('… neuer Bereich 10–15: sn = letzte Einheit, Zeile weg', x.zu === 10 && x.z === 15 && x.sn === tag(3) && (await text(p, '#x-stats .x-st')) === '', JSON.stringify(x)); }
  await zu();
  /* Server: Stillstand der Übungen im Plan */
  await neu(still(), { skript: huelle });
  { const g = await server(); P.ok('Server: stillstand für Übungen im Plan (Ausfallschritte in keinem Plan fehlt)', gleich(g && g.stillstand, [{ uebung: 'Beinpresse', art: 'steht', seit_einheiten: 5 }, { uebung: 'Beinbeugen sitzend', art: 'schwächer', seit_einheiten: 3 }, { uebung: 'Kniebeuge', art: 'steht', seit_einheiten: 5 }, { uebung: 'Schulterdrücken', art: 'steht', seit_einheiten: 3 },
    { uebung: 'Bizepscurls', art: 'steht', seit_einheiten: 4 }, { uebung: 'Kabelrudern', art: 'schwächer', seit_einheiten: 3 }]), JSON.stringify(g && g.stillstand)); }
  await zu();
  /* 320 px: Blatt Stillstand ohne seitliches Wischen */
  await neu(still(), { breite: 320 });
  await blattUebung('dn'); await p.click('#x-stats [data-x="still"]'); await p.waitForTimeout(250);
  P.ok('320 px: Blatt Stillstand passt (nichts seitlich wischbar, Zeilen nicht abgeschnitten)', await p.evaluate(() => { const d = document.querySelector('#stsheet'); return d.scrollWidth <= d.clientWidth && [...d.querySelectorAll('.two')].every(b => b.scrollWidth <= b.clientWidth + 1); }));
  await zu();

  /* 5. Tagesform */
  await neu(form(true, false));
  await starte('Drücken');
  { const s = await saetze(); P.ok('Tagesform aus, Erholung niedrig: wie bisher 62,5 kg (oben)', /^62,5×/.test(s.b) && s['b:g'] === 'oben oben oben', s.b + ' / ' + s['b:g']); }
  await blaetterZu(p); await einstSeite(p, 'gym');
  P.ok('mit Erholung aus Health: Zeile „Tagesform berücksichtigen“ (aus), im Info ein Satz dazu', await p.evaluate(() => { const b = document.querySelector('#es-body [data-h="tf"]'); return !!b && b.getAttribute('aria-checked') === 'false' && /„Tagesform berücksichtigen“/.test(document.querySelector('#info-emp').textContent); }));
  await p.click('#es-body [data-h="tf"]'); await p.waitForTimeout(150);
  P.ok('… an: E.tf = 1', (await gespeichert(p)).E.tf === 1);
  await zu();
  await neu(form(true, true), { skript: huelle });
  await starte('Drücken');
  { const s = await saetze(); P.ok('Tagesform an, Erholung niedrig: Gewicht bleibt 60, Wdh 13, 12, 11 (eine mehr), Grund tf', s.b === '60×13 60×12 60×11' && /^tf:\d+ tf:\d+ tf:\d+$/.test(s['b:g']), s.b + ' / ' + s['b:g']);
    const w = await warum(); P.ok('… Warum: „Erholung n %: Gewicht gehalten“', /^Erholung \d+ %: Gewicht gehalten$/.test(w), w); }
  { const g = await server(); P.ok('… Server: naechstes_mal ohne Tagesform (der nächste Tag kann ein anderer sein), Feld tagesform: true', /^62,5×/.test(nmal(g)['Bankdrücken']) && g.tagesform === true, nmal(g)['Bankdrücken'] + ' ' + g.tagesform); }
  await zu();
  /* Deckel 16 auch mit Tagesform (18.12., Prüfer): letztes Mal 60 × 16, 14, 12, Erholung niedrig → Gewicht bleibt, Satz 1 aber nicht 17 (über seinem „nie mehr als 16 im ersten“), sondern 16 */
  { const d = form(true, true); d.K.log[tag(3)].b = [[60, 16], [60, 14], [60, 12]]; await neu(d, { skript: huelle }); }
  await starte('Drücken');
  { const s = await saetze(); P.ok('Tagesform an, niedrig, letztes Mal 60 × 16: Satz 1 bleibt 60 × 16, nicht 17', /^60×16 /.test(s.b) && /^tf:/.test(s['b:g']), s.b + ' / ' + s['b:g']); }
  await zu();
  await neu(form(false, true));
  await starte('Drücken');
  { const s = await saetze(); P.ok('Tagesform an, Erholung normal: 62,5 kg wie sonst', /^62,5×/.test(s.b) && s['b:g'] === 'oben oben oben', s.b + ' / ' + s['b:g']); }
  await zu();
  await neu(form(true, true), { url: APP + '?gym' });
  await p.click('#v-training [data-k="start"]'); await p.waitForTimeout(300);
  { const s = await saetze(); P.ok('?gym (ohne Gesundheit): Tagesform wirkt nicht, 62,5 kg', /^62,5×/.test(s.b), s.b + ' / ' + s['b:g']); }
  await zu();

  /* 6. Alte Daten: E ohne pl und tf lädt tief gleich, K bleibt; Blatt der Übung ansehen ändert nichts */
  { const d = drueck(); d.E = { wdh: 1015, ger: ['langhantel', 'kurzhantel', 'koerper'] }; await neu(d);
    const s = await gespeichert(p); P.ok('alte Daten ohne pl/tf: E und K tief gleich', gleich(s.E, Object.assign({ aus: {}, weg: {} }, d.E)) && gleich(s.K, Object.assign({ aus: {}, uhr: {}, drAlt: (await (pg => pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }))(p)) /* seit 18.12. vom Start gesetzt */ }, d.K)), JSON.stringify(s.E));
    await blattUebung('b'); await blaetterZu(p);
    P.ok('… Blatt der Übung öffnen und schließen: K unverändert', gleich((await gespeichert(p)).K, s.K)); }
  await zu();
  await P.ende(null, fehlerSammeln);
});
