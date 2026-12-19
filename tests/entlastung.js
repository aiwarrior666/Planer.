// Leichte Woche (Nacht 12./13.12., P6): Vorschlag aus Leistung, Zeit, Reserve und Erholung, Durchführung mit weniger Sätzen oder weniger Gewicht, die leichten Einheiten
// zählen als Training, aber nicht für Empfehlung, Kraft, Tempo, Rekorde und Vergleiche.
// (1) Vorschlag: 6 Wochen + 2 Übungen schwächer ⇒ Zeile; nur 6 Wochen ⇒ keine; Einsteiger mit Rückgang ⇒ keine Zeitpunkte; dlv 0 ⇒ nie; fester Rhythmus; „Später“ 4 Tage (Uhr der Seite);
// (2) Starten ⇒ K.dl, Training je Art (2 × 60 × 6 | 4 × 52,5 × 10 | 2 × 52,5 × 10), Speichern ⇒ meta.dl, Weitertrainieren und Verschieben behalten es; (3) Rückblick und Karten ohne
// Farben und Pokal, Kraft, Tempo, „Sätze besser“ wie ohne die Einheit (auch für eine Übung, die im Monat nur leicht dran war); (4) danach dieselbe Empfehlung wie ohne
// (letzte normale vor der Woche), Übung nur in leichten Einheiten, Pausen-Regel vor der leichten Woche; (5) Lücke von 7 Tagen, Beenden; (6) normK, Neuladen, Einlesen, alte
// Sicherung tief gleich; (7) Server: entlastung und Merker an der Einheit; Blatt Stillstand mit dem dritten Weg. Alle Tage relativ zu heute: node tests/grenzen.js entlastung.
const { beispiel } = require('./daten');
const { APP, oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, einstSeite, blaetterZu } = require('./lib');

const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const kopie = x => JSON.parse(JSON.stringify(x));
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const S = (w, a) => a.map(r => [w, r]);
const leer = () => ({ S: { routines: [], running: null }, LY: {}, K: { ex: {}, log: {}, plans: {}, meta: {}, live: null } });
/* Tage relativ zu heute: Mittwoch und Sonntag der Woche, die w Wochen zurückliegt (0 = diese Woche), als Abstand in Tagen */
const heute = () => { const d = new Date(); d.setHours(12, 0, 0, 0); return d; };
const vorTage = d => Math.round((heute() - d) / 864e5);
const wtag = (w, i) => { const d = heute(), m = new Date(d); m.setDate(d.getDate() - (d.getDay() + 6) % 7 - 7 * w + i); return vorTage(m); };   // i: 0 = Montag … 6 = Sonntag
const ein = (K, id, pid, n, sets, dl) => { const d = tag(n); (K.log[d] = K.log[d] || {})[id] = sets; K.meta[d] = Object.assign({ dur: 3000, plan: pid }, dl ? { dl: 1 } : {}); };

/* Wochen-Daten: Woche 1 bis wochen (vor dieser Woche) je Mittwoch und Sonntag; a und b in den letzten drei Einheiten 10 % schwächer (rueck), c gleich; dlVor: leichte Woche, die
   so viele Wochen zurückliegt (Montag bis Sonntag, eine leichte Einheit am Mittwoch; eine Woche ohne Einheit zählt nicht, Prüfer 2); luecke: in dieser Woche keine Einheit
   (7 Tage und mehr ohne Training); res: jede Einheit 10, 8, 6 Wdh mit gemeldeter Reserve 1, 1, 0 (der übliche Abfall von Satz zu Satz), gestern (res: 'weniger') bei a und b im letzten Satz 2 Wdh weniger */
function wochen({ zahl, rueck, dlVor, luecke, res }) {
  const d = leer(), K = d.K;
  K.ex = { a: { n: 'Bankdrücken', st: 2.5 }, b: { n: 'Kniebeuge', st: 2.5 }, c: { n: 'Rudern vorgebeugt', st: 2.5 } };
  K.plans.p1 = { n: 'Ganzkörper', o: 1, items: ['a', 'b', 'c'].map(id => ({ id, sets: 3 })) };
  const tage = []; for (let w = zahl; w >= 1; w--) { if (w === dlVor || w === luecke) continue; tage.push(wtag(w, 2), wtag(w, 6)); }
  if (res && tage[tage.length - 1] > 1) tage.push(1);   // Reserve: eine Einheit gestern, damit die letzten 7 Tage an jedem Wochentag eine haben
  tage.forEach((n, i) => { const spaet = i >= tage.length - 3;
    ein(K, 'a', 'p1', n, S(rueck && spaet ? 90 : 100, [10, 9, 8])); ein(K, 'b', 'p1', n, S(rueck && spaet ? 120 : 135, [8, 8, 7])); ein(K, 'c', 'p1', n, S(70, [10, 10, 10])); });
  if (res) tage.forEach(n => ['a', 'b', 'c'].forEach(id => K.log[tag(n)][id].forEach((q, j) => { q[1] = [10, 8, 6][j]; q.push(j < 2 ? 1 : 0); if (j === 2 && res === 'weniger' && id !== 'c' && n === 1) q[1] -= 2; })));
  if (dlVor) { K.dl = { [tag(wtag(dlVor, 0))]: tag(wtag(dlVor, 6)) }; const n = wtag(dlVor, 2); ein(K, 'a', 'p1', n, S(100, [6, 6]), true); ein(K, 'b', 'p1', n, S(135, [5, 5]), true); ein(K, 'c', 'p1', n, S(70, [6, 6]), true); }
  return d;
}
/* Vorgabe der leichten Woche: Plan mit 4 Sätzen, letzte normale Einheit 60 × 10 (k = 30, e1 80), davor 57,5 (Schritt 2,5) */
function vier() {
  const d = leer(), K = d.K;
  K.ex = { x: { n: 'Bankdrücken', st: 2.5 } }; K.plans.p1 = { n: 'Drücken', o: 1, items: [{ id: 'x', sets: 4, dr: 1 }] };
  ein(K, 'x', 'p1', 9, S(57.5, [10, 10, 10, 10])); ein(K, 'x', 'p1', 5, S(60, [10, 10, 10, 10]));
  return d;
}
/* Statistik: 8 normale Einheiten steigend, dazu (mitDl) vor 3 Tagen eine leichte mit 2 Sätzen schwerer und weniger Wdh, die sonst Pokal und Rot brächte, und vor 1 Tag eine normale */
function statistik(mitDl) {
  const d = leer(), K = d.K;
  K.ex = { a: { n: 'Bankdrücken', st: 2.5 }, b: { n: 'Rudern vorgebeugt', st: 2.5 } }; K.plans.p1 = { n: 'Oberkörper', o: 1, items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 3 }] };
  [31, 27, 23, 19, 15, 11, 7, 5].forEach((n, i) => { ein(K, 'a', 'p1', n, S(60 + i * 2.5, [10, 9, 8])); ein(K, 'b', 'p1', n, S(50 + i * 2.5, [10, 9, 8])); });
  if (mitDl) { ein(K, 'a', 'p1', 3, S(80, [4, 4]), true); ein(K, 'b', 'p1', 3, S(40, [6, 6]), true); K.dl = { [tag(4)]: tag(2) }; }
  ein(K, 'a', 'p1', 1, S(77.5, [11, 9, 8])); ein(K, 'b', 'p1', 1, S(67.5, [10, 9, 9]));
  return d;
}

/* Übung b im laufenden Monat nur in einer leichten Einheit (gestern), normal bis kurz vor dem Monat; a normal, auch heute (Prüfer P6: b kam mit ihrem Tempo aus den normalen
   Einheiten in den Schnitt des Monats, Tempo +12,0 % → +20,4 %). Braucht den 2. bis 26. des Monats (b mit drei Einheiten über 14 Tage im Fenster von 42 Tagen, gestern im Monat). */
const dom = () => heute().getDate() - 1;
function fremd(mitDl) {
  const d = leer(), K = d.K, m = dom();
  K.ex = { a: { n: 'Bankdrücken', st: 2.5 }, b: { n: 'Face Pulls', st: 2.5 } }; K.plans.p1 = { n: 'Oberkörper', o: 1, items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 2 }] };
  const tage = [m + 30, m + 23, m + 16, m + 9, m + 2];
  tage.concat([0]).forEach((n, i) => ein(K, 'a', 'p1', n, S(60 + i * 2.5, [10, 9, 8])));
  tage.forEach((n, i) => { K.log[tag(n)].b = S(20 + i * 2.5, [12, 11]); });
  if (mitDl) { ein(K, 'b', 'p1', 1, S(35, [11]), true); K.dl = { [tag(1)]: tag(1) }; }
  return d;
}
/* Übung y bisher nur in leichten Einheiten (vor 8 und 5 Tagen, Woche vorbei); x normal davor */
function nurDl() {
  const d = leer(), K = d.K;
  K.ex = { x: { n: 'Bankdrücken', st: 2.5 }, y: { n: 'Dips', st: 2.5 } }; K.plans.p1 = { n: 'Drücken', o: 1, items: [{ id: 'x', sets: 4 }, { id: 'y', sets: 3 }] };
  [20, 16, 12].forEach(n => ein(K, 'x', 'p1', n, S(60, [10, 10, 10, 10])));
  [8, 5].forEach(n => { ein(K, 'x', 'p1', n, S(60, [6, 6]), true); K.log[tag(n)].y = S(10, [8, 8]); });
  K.dl = { [tag(9)]: tag(3) };
  return d;
}

lauf(async () => {
  const P = pruefer('Leichte Woche');
  let o, p; const fehler = [];
  const zu = async () => { if (o) { fehler.push(...o.fehler); await o.browser.close(); o = null; } };
  const neu = async (d, mehr) => { await zu(); o = await oeffnen(Object.assign({ daten: d }, mehr || {})); p = o.page; };
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(120); };
  const zeile = async () => { await kraft(); return text(p, '#v-training .k-dl'); };
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return !!d && d.open && !d.classList.contains('zu'); }, sel);
  const server = async () => {
    await p.evaluate(t => { window.TrackHuelle.info({ app: '3.5', server: { t: 0, s: 0 }, kalender: 'an' }); window.TrackHuelle.lernplan({ verbunden: true, status: 200, doc: { name: 'lernuhr-heute', geaendert: 1, inhalt: { tag: t, stand: 1, aufgaben: [] } } }); }, tag(0));
    await p.evaluate(() => window.TrackHuelle.hochladen()); await p.waitForTimeout(150);
    const m = await p.evaluate(() => window.__post.filter(x => x.art === 'server').pop());
    return m && m.docs['track-gym'] ? JSON.parse(m.docs['track-gym']) : null;
  };
  const nmal = g => g && g.plaene ? g.plaene.einheiten[0].uebungen.map(u => u.naechstes_mal).join(' | ') : '';
  const gdl = async () => { await blaetterZu(p); await einstSeite(p, 'gym'); await p.click('#es-body [data-h="seite"][data-v="gdl"]'); await p.waitForTimeout(150); };
  const starten = async () => { await gdl(); await p.click('#es-body [data-h="dlblatt"]'); await p.waitForTimeout(150); await p.click('#dl-los'); await p.waitForTimeout(200); };
  /* Gym-Seite auf den Monat des Tages t stellen (Grenztage: die Seite kann schon im Vormonat stehen) */
  const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
  const monatAuf = async t => { await kraft(); const ziel = MON[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4);
    for (let i = 0; i < 3; i++) { const l = await text(p, '#v-training .mnav b'); if (l === ziel) break; const [mn, y] = l.split(' '), ym = y + '-' + String(MON.indexOf(mn) + 1).padStart(2, '0');
      await p.click('#v-training .mnav [data-m="' + (ym > t.slice(0, 7) ? 'prev' : 'next') + '"]'); await p.waitForTimeout(150); } };
  const saetze = async () => { const s = await gespeichert(p); return s.K.live ? s.K.live.items.map(it => it.sets.map(x => x.w + '×' + x.r).join(' ') + ' ' + it.sets.map(x => x.eg).join(',')).join(' | ') : '(kein Training)'; };

  /* 1. Vorschlag */
  await neu(wochen({ zahl: 14, rueck: true, dlVor: 7 }), { skript: huelle });
  const z1 = await zeile();
  P.ok('6 Trainingswochen seit der letzten leichten Woche + 2 von 3 Übungen schwächer ⇒ Zeile „Leichte Woche“ unter dem Startknopf', z1 === 'Leichte Woche', z1);
  P.ok('… in der Hülle des Startknopfs (k-start), nicht auf Heute', await p.evaluate(() => !!document.querySelector('#v-training [data-blk="k-start"] .k-dl') && !document.querySelector('#v-heute .k-dl')));
  P.ok('… ganze Zeile tippbar (44 px)', await p.evaluate(() => document.querySelector('#v-training .k-dl').getBoundingClientRect().height >= 44));
  await p.click('#v-training .k-dl'); await p.waitForTimeout(200);
  P.ok('Blatt: ein Satz mit zwei Gründen, Starten und Später', await offen('#dlsheet') && await text(p, '#dl-sub') === '6 Wochen am Stück · Kraft in 2 Übungen gesunken' && !!(await p.$('#dl-los')) && !!(await p.$('#dl-spaeter')), await text(p, '#dl-sub'));
  P.ok('… erklärt in einem Satz, was passiert', /^Sieben Tage halb so viele Sätze, gleiches Gewicht, rund 4 Wdh in Reserve\. Danach geht es weiter, wo du warst\.$/.test(await text(p, '#dl-body .dl-t')), await text(p, '#dl-body .dl-t'));
  const g1 = await server();
  P.ok('Server: entlastung mit Vorschlag, nicht aktiv, letzte Woche von/bis', g1 && g1.entlastung && g1.entlastung.aktiv === false && g1.entlastung.vorschlag === '6 Wochen am Stück · Kraft in 2 Übungen gesunken' && g1.entlastung.von === tag(wtag(7, 0)) && g1.entlastung.bis === tag(wtag(7, 6)), JSON.stringify(g1 && g1.entlastung));
  /* Stillstand: Bankdrücken ist schwächer, das Blatt Stillstand bietet die leichte Woche als dritten Weg */
  await blaetterZu(p); await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80);
  await p.click('#osheet [data-k="ex"][data-id="a"]'); await p.waitForTimeout(200);
  const st = await text(p, '#x-stats .x-st');
  if (st) { await p.click('#x-stats [data-x="still"]'); await p.waitForTimeout(150); }
  P.ok('Blatt Stillstand: dritter Weg „Leichte Woche“ öffnet ihr Blatt', /^Schwächer seit 3 Einheiten/.test(st) && /Leichte Woche/.test(await text(p, '#st-body')) && await (async () => { await p.click('#st-body [data-st="dl"]'); await p.waitForTimeout(150); return offen('#dlsheet'); })(), st + ' / ' + await text(p, '#st-body'));
  /* „Später“: heute weg; Speicher dlSp = heute + 4 */
  await p.click('#dl-spaeter'); await p.waitForTimeout(200);
  P.ok('Später: Blätter zu, Zeile weg, dlSp = heute + 4', !(await offen('#dlsheet')) && !(await offen('#stsheet')) && (await zeile()) === '' && (await gespeichert(p)).E.dlSp === tag(-4), JSON.stringify((await gespeichert(p)).E));
  await zu();

  await neu(wochen({ zahl: 14, rueck: false, dlVor: 7 }), { skript: huelle });
  P.ok('nur 6 Wochen (2 Punkte) ⇒ keine Zeile', (await zeile()) === '');
  const g0 = await server();
  P.ok('Server: ohne leichte Woche und Vorschlag … mit vergangener Woche nur von/bis, aktiv false', g0 && gleich(g0.entlastung, { aktiv: false, von: tag(wtag(7, 0)), bis: tag(wtag(7, 6)) }), JSON.stringify(g0 && g0.entlastung));
  /* fester Rhythmus: 4 Wochen ⇒ ab 4 Wochen (hier 6), 8 ⇒ noch nicht, nach Bedarf ⇒ nicht */
  await gdl(); await p.click('#es-body [data-h="dlr"][data-v="4"]'); await p.waitForTimeout(120);
  const r4 = await zeile(); await p.click('#v-training .k-dl'); await p.waitForTimeout(150); const r4s = await text(p, '#dl-sub');
  await gdl(); await p.click('#es-body [data-h="dlr"][data-v="8"]'); await p.waitForTimeout(120); const r8 = await zeile();
  await gdl(); await p.click('#es-body [data-h="dlr"][data-v="0"]'); await p.waitForTimeout(120); const r0 = await zeile();
  P.ok('fester Rhythmus 4 Wochen ⇒ Zeile („6 Wochen am Stück“), 8 Wochen ⇒ keine, nach Bedarf ⇒ keine; E.dlr 0 bleibt gespeichert', r4 === 'Leichte Woche' && r4s === '6 Wochen am Stück' && r8 === '' && r0 === '' && (await gespeichert(p)).E.dlr === 0, [r4, r4s, r8, r0].join(' / '));
  await zu();

  await neu(wochen({ zahl: 11, rueck: true }));
  P.ok('Einsteiger (11 Trainingswochen) mit Rückgang ⇒ keine Zeitpunkte, keine Zeile', (await zeile()) === '');
  await zu();
  { const d = wochen({ zahl: 14, rueck: true, dlVor: 7 }); d.E = { dlv: 0 }; await neu(d); }
  P.ok('„Leichte Woche vorschlagen“ aus (dlv 0) ⇒ nie', (await zeile()) === '');
  await gdl();
  P.ok('Einstellungen → Gym → Leichte Woche: Schalter aus, Nach Bedarf, Weniger Sätze, „Jetzt starten“', await p.evaluate(() => document.querySelector('#es-body [data-h="dlv"]').getAttribute('aria-checked') === 'false' && document.querySelector('#es-body [data-h="dlr"][data-v="0"]').getAttribute('aria-pressed') === 'true' && document.querySelector('#es-body [data-h="dla"][data-v="s"]').getAttribute('aria-pressed') === 'true') && /Jetzt starten/.test(await text(p, '#es-body')));
  await p.click('#es-zur'); await p.waitForTimeout(120);
  P.ok('… auf der Seite Gym steht rechts „Aus“', /Leichte Woche Aus/.test(await text(p, '#es-body [data-v="gdl"]')), await text(p, '#es-body [data-v="gdl"]'));
  await zu();
  /* Lücke von 7 Tagen setzt die Wochen zurück: 14 Wochen, fester Rhythmus 6, aber vor 3 Wochen eine Woche ohne Training ⇒ nur 2 Wochen ⇒ keine Zeile; ohne Lücke ⇒ Zeile */
  { const d = wochen({ zahl: 14, rueck: false, luecke: 3 }); d.E = { dlr: 6 }; await neu(d); }
  const lu = await zeile(); await zu();
  { const d = wochen({ zahl: 14, rueck: false }); d.E = { dlr: 6 }; await neu(d); }
  const ol = await zeile(); await zu();
  P.ok('Lücke von 7 Tagen setzt die Trainingswochen zurück (fester Rhythmus 6: mit Lücke keine Zeile, ohne Zeile)', lu === '' && ol === 'Leichte Woche', lu + ' / ' + ol);
  /* Reserve (Prüfer 2): gleiche Einheiten mit gemeldeter Reserve (60 × 10, 8, 6 mit 1, 1, 0) ⇒ kein Punkt (14 Wochen = 2 Punkte, keine Zeile); 2 Wdh weniger im letzten Satz bei zwei Übungen ⇒ +1 */
  await neu(wochen({ zahl: 14, rueck: false, res: 1 })); const rg = await zeile(); await zu();
  await neu(wochen({ zahl: 14, rueck: false, res: 'weniger' })); const rw = await zeile(); let rws = '';
  if (rw) { await p.click('#v-training .k-dl'); await p.waitForTimeout(150); rws = await text(p, '#dl-sub'); } await zu();
  P.ok('Reserve: gleiche Einheiten mit Reserve ⇒ kein Punkt; 2 Wdh weniger bei gleichem Gewicht in zwei Übungen ⇒ „Weniger Reserve als sonst“', rg === '' && rw === 'Leichte Woche' && /Weniger Reserve als sonst/.test(rws), [rg, rw, rws].join(' / '));

  /* „Später“ mit der Uhr der Seite: Später vor 5 Tagen ⇒ vor 1 Tag noch weg, heute wieder da. Einheiten alle 3 Tage bis vor 5 Tagen, fester Rhythmus 6 */
  const spaet = () => { const d = leer(), K = d.K; K.ex = { a: { n: 'Bankdrücken' } }; K.plans.p1 = { n: 'Ganzkörper', o: 1, items: [{ id: 'a', sets: 3 }] };
    for (let n = 5; n < 130; n += 3) ein(K, 'a', 'p1', n, S(60, [10, 9, 8])); d.E = { dlr: 6 }; return d; };
  const um = n => { const d = new Date(); d.setDate(d.getDate() - n); d.setHours(10, 0, 0, 0); return d; };
  await neu(spaet(), { uhr: um(5) });
  const sp0 = await zeile(); await p.click('#v-training .k-dl'); await p.waitForTimeout(150); await p.click('#dl-spaeter'); await p.waitForTimeout(150);
  const sp1 = await zeile(), E5 = (await gespeichert(p)).E; await zu();
  const mitE = d => Object.assign(d, { E: E5 });
  await neu(mitE(spaet()), { uhr: um(1) }); const sp4 = await zeile(); await zu();
  await neu(mitE(spaet())); const sp5 = await zeile(); await zu();
  P.ok('Später: 4 Tage weg (am 4. Tag noch weg), am 5. wieder da', sp0 === 'Leichte Woche' && sp1 === '' && E5.dlSp === tag(1) && sp4 === '' && sp5 === 'Leichte Woche', [sp0, sp1, E5.dlSp, sp4, sp5].join(' / '));

  /* 2. Starten, Training je Art, Speichern, Weitertrainieren, Verschieben */
  await neu(vier(), { skript: huelle });
  await starten();
  let s = await gespeichert(p);
  P.ok('Starten: K.dl = { heute: heute + 6 }, Blatt zu', gleich(s.K.dl, { [tag(0)]: tag(-6) }) && !(await offen('#dlsheet')), JSON.stringify(s.K.dl));
  P.ok('Gym-Seite: „Leichte Woche · noch 7 Tage“', (await zeile()) === 'Leichte Woche · noch 7 Tage', await zeile());
  const gs = await server();
  P.ok('Server: entlastung aktiv von heute bis heute + 6, naechstes_mal 2 × 60 × 6', gs && gleich(gs.entlastung, { aktiv: true, von: tag(0), bis: tag(-6) }) && nmal(gs) === '60×6 60×6', JSON.stringify(gs && gs.entlastung) + ' ' + nmal(gs));
  await gdl(); await p.click('#es-body [data-h="dla"][data-v="g"]'); await p.waitForTimeout(120); const ng = nmal(await server());
  await gdl(); await p.click('#es-body [data-h="dla"][data-v="b"]'); await p.waitForTimeout(120); const nb = nmal(await server());
  P.ok('Art „Weniger Gewicht“ ⇒ 4 × 52,5 × 10, „Beides“ ⇒ 2 × 52,5 × 10', ng === '52,5×10 52,5×10 52,5×10 52,5×10' && nb === '52,5×10 52,5×10', ng + ' | ' + nb);
  await gdl(); await p.click('#es-body [data-h="dla"][data-v="s"]'); await p.waitForTimeout(120);
  P.ok('Einstellungen: „Läuft bis …“, rechts auf der Seite Gym „Läuft“', /Läuft bis/.test(await text(p, '#es-body')) && (await p.click('#es-zur'), await p.waitForTimeout(100), /Leichte Woche Läuft/.test(await text(p, '#es-body [data-v="gdl"]'))));
  await kraft(); await p.click('#v-training [data-k="start"][aria-label^="Drücken"]'); await p.waitForTimeout(300);
  const ls = await saetze();
  P.ok('Kopf des Trainings: nur die Uhr, kein Zusatztext (Bauplan)', /^\d+:\d\d$/.test((await text(p, '#lsheet .ls-t')).trim()), await text(p, '#lsheet .ls-t'));
  P.ok('Training „Weniger Sätze“: 2 × 60 × 6 (4 Sätze halbiert, 4 Wdh in Reserve), Grund dl:s, kein Dropsatz', ls === '60×6 60×6 dl:s,dl:s' && !(await gespeichert(p)).K.live.items[0].dr && (await gespeichert(p)).K.live.dl === 's', ls);
  await p.click('#l-emp'); await p.waitForTimeout(150); const wy = await text(p, '#wy-text'); await p.click('#wy-close'); await p.waitForTimeout(200);
  P.ok('Warum: „Leichte Woche: Gewicht wie zuletzt, rund 4 Wdh in Reserve“, Zeile bleibt reine Zahl', wy === 'Leichte Woche: Gewicht wie zuletzt, rund 4 Wdh in Reserve' && /^Empfehlung 60 kg × 6$/.test(await text(p, '#l-emp')), wy + ' / ' + await text(p, '#l-emp'));
  /* Satz 1 mit 10 Wdh: keine Anpassung (Satz 2 bleibt 60 × 6), keine Farbe, kein Pokal */
  await p.click('#l-r'); await p.keyboard.type('10'); await p.keyboard.press('Enter'); await p.waitForTimeout(80);
  await p.click('#l-items .chk'); await p.waitForTimeout(150);
  s = await gespeichert(p);
  P.ok('nach Satz 1 mit 10 Wdh: Satz 2 bleibt 60 × 6, 1RM ohne Farbe, kein Pokal', s.K.live.items[0].sets[1].w === '60' && s.K.live.items[0].sets[1].r === '6' && await p.evaluate(() => !document.querySelector('#l-items .lx > .lt .rm.up, #l-items .lx > .lt .rm.down, #l-items .lx > .lt .rm.rek, #l-items .lx > .lt .pokal, #l-items .lx > .lt .mehr')), JSON.stringify(s.K.live.items[0].sets[1]));
  await p.click('#l-items .chk'); await p.waitForTimeout(120);
  await p.click('#l-save'); await p.waitForTimeout(400);
  s = await gespeichert(p);
  P.ok('Speichern ⇒ meta.dl: 1 an der Einheit von heute', s.K.meta[tag(0)] && s.K.meta[tag(0)].dl === 1, JSON.stringify(s.K.meta[tag(0)]));
  const rs = await text(p, '#rs-body');
  P.ok('Rückblick: „Leichte Woche“ unter dem Namen, Sätze und Übungen statt Gesamt/besser/Rekorde, keine Farben, kein Pokal', /Leichte Woche/.test(rs) && /2 Sätze/.test(rs) && !/Gesamt|besser|Rekord|Erste Einheit/.test(rs) && await p.evaluate(() => !document.querySelector('#rs-body .up, #rs-body .down, #rs-body .pokal')), rs);
  await p.click('#rs-weiter'); await p.waitForTimeout(300);
  s = await gespeichert(p);
  P.ok('Weiter trainieren: das Training bleibt leicht (live.dl, 2 Sätze, kein Dropsatz)', s.K.live && s.K.live.dl === 's' && s.K.live.items[0].sets.length === 2 && !s.K.live.items[0].dr, JSON.stringify(s.K.live && { dl: s.K.live.dl, n: s.K.live.items[0].sets.length }));
  await p.click('#l-save'); await p.waitForTimeout(400);
  s = await gespeichert(p);
  P.ok('… erneut gespeichert: meta.dl bleibt', s.K.meta[tag(0)].dl === 1, JSON.stringify(s.K.meta[tag(0)]));
  const gm = await server();
  P.ok('Server: die Einheit trägt den Merker 1 als sechste Spalte, spalten nennt ihn; andere Einheiten bleiben fünf Spalten', gm && gm.einheiten.find(z => z[0] === tag(0)).length === 6 && gm.einheiten.find(z => z[0] === tag(0))[5] === 1 && gm.einheiten.filter(z => z[0] !== tag(0)).every(z => z.length === 5) && /leichte_woche/.test(gm.spalten.join()), JSON.stringify(gm && gm.einheiten.map(z => z.length)));
  /* Verschieben über „Einheit ändern“ auf gestern (leerer Tag): dl zieht mit */
  await p.click('#rs-edit'); await p.waitForTimeout(250);
  const ks = await offen('#ksheet');
  if (ks) { await p.fill('#k-date', tag(1)); await p.click('#k-save'); await p.waitForTimeout(300); }
  s = await gespeichert(p);
  P.ok('Verschieben über „Einheit ändern“ auf gestern: meta.dl zieht mit, heute leer', ks && s.K.meta[tag(1)] && s.K.meta[tag(1)].dl === 1 && !s.K.meta[tag(0)], JSON.stringify([ks, s.K.meta[tag(1)], s.K.meta[tag(0)]]));
  /* Beenden mit Einheit gestern, ohne Einheit heute: Ende gestern; Rückgängig holt die Woche zurück */
  await kraft(); await p.click('#v-training .k-dl'); await p.waitForTimeout(150);
  P.ok('Blatt während der Woche: „Bis …“, Beenden', /^Bis /.test(await text(p, '#dl-sub')) && !!(await p.$('#dl-ende')), await text(p, '#dl-sub'));
  await p.click('#dl-ende'); await p.waitForTimeout(200);
  s = await gespeichert(p);
  P.ok('Beenden (heute keine leichte Einheit, Start heute) ⇒ die Woche fällt weg (null), Zeile weg', s.K.dl[tag(0)] === null && (await zeile()) === '', JSON.stringify(s.K.dl));
  await zu();
  { const d = vier(); d.K.dl = { [tag(2)]: tag(-4) }; ein(d.K, 'x', 'p1', 1, S(60, [6, 6]), true); await neu(d); }
  await kraft(); await p.click('#v-training .k-dl'); await p.click('#dl-ende'); await p.waitForTimeout(200);
  const b2 = (await gespeichert(p)).K.dl;
  await zu();
  { const d = vier(); d.K.dl = { [tag(2)]: tag(-4) }; await neu(d); }
  await kraft(); await p.click('#v-training .k-dl'); await p.click('#dl-ende'); await p.waitForTimeout(200);
  const b4 = (await gespeichert(p)).K.dl;
  P.ok('Beenden: seit vorgestern ohne eine einzige leichte Einheit ⇒ die Woche fällt weg (null)', b4[tag(2)] === null, JSON.stringify(b4));
  await zu();
  /* Eine vergangene Woche ohne leichte Einheit (vor dem Beenden gespeichert) setzt den Stillstand nicht zurück (Prüfer 2: „Steht seit …“ verschwand) */
  const stE4 = async d => { await neu(d); await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80);
    await p.click('#osheet [data-k="ex"][data-id="e4"]'); await p.waitForTimeout(250); return text(p, '#x-stats .x-st'); };
  const ohneW = () => { const d = beispiel(); delete d.K.dl; for (const k in d.K.meta) delete d.K.meta[k].dl; return d; };
  const st0 = await stE4(ohneW()), st1 = await stE4((() => { const d = ohneW(); d.K.dl = { [tag(10)]: tag(4) }; return d; })());
  P.ok('Woche ohne leichte Einheit: Stillstand bleibt wie ohne die Woche', !!st0 && st0 === st1, st0 + ' ‖ ' + st1);
  await zu();
  { const d = vier(); d.K.dl = { [tag(2)]: tag(-4) }; ein(d.K, 'x', 'p1', 0, S(60, [6, 6]), true); await neu(d); }
  await kraft(); await p.click('#v-training .k-dl'); await p.click('#dl-ende'); await p.waitForTimeout(200);
  const b3 = (await gespeichert(p)).K.dl;
  P.ok('Beenden: seit vorgestern, leichte Einheit gestern ⇒ Ende gestern; mit leichter Einheit heute ⇒ Ende heute', b2[tag(2)] === tag(1) && b3[tag(2)] === tag(0), JSON.stringify([b2, b3]));
  await zu();

  /* 3. Statistik wie ohne die Einheit; 4. Empfehlung danach wie ohne */
  const seite = async () => { await kraft(); if (tag(1).slice(0, 7) !== tag(0).slice(0, 7)) { await p.click('#v-training .mnav [data-m="prev"]'); await p.waitForTimeout(150); } return p.evaluate(() => [...document.querySelectorAll('#v-training .figs .fig')].map(f => f.innerText.replace(/\s+/g, ' ')).join(' | ')); };
  await neu(statistik(false), { skript: huelle }); const f0 = await seite(); const gs0 = await server(), n0 = nmal(gs0), gk0 = gs0.kraft;
  await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-k="ex"][data-id="a"]'); await p.waitForTimeout(200);
  const x0 = await text(p, '#x-stats .figs'), c0 = await p.evaluate(() => (document.querySelector('#x-stats .chart svg') || {}).outerHTML || '');
  await zu();
  await neu(statistik(true), { skript: huelle }); const f1 = await seite(); const g3 = await server(), n1 = nmal(g3);
  P.ok('Kacheln Kraft, Tempo, Sätze besser gleich wie ohne die leichte Einheit', f0 === f1 && /Kraft/.test(f1) && /Tempo/.test(f1) && /besser/.test(f1), f0 + ' ‖ ' + f1);
  P.ok('Erste Einheit nach der Woche: Empfehlung (naechstes_mal) wie ohne die leichte Woche', n0 === n1 && !!n0, n0 + ' ‖ ' + n1);
  P.ok('Server: Kraft wie ohne', gleich(g3.kraft, gk0), JSON.stringify([g3.kraft, gk0]));
  await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-k="ex"][data-id="a"]'); await p.waitForTimeout(200);
  const x1 = await text(p, '#x-stats .figs'), c1 = await p.evaluate(() => (document.querySelector('#x-stats .chart svg') || {}).outerHTML || '');
  P.ok('Blatt der Übung: Verlauf (Graph) ohne die leichte Einheit, nur die Zahl der Einheiten zählt sie mit', c0 === c1 && x0.replace('9 Einheiten', '') === x1.replace('10 Einheiten', '') && /10 Einheiten/.test(x1), x0 + ' ‖ ' + x1);
  const nach = await p.evaluate(() => { const c = document.querySelector('#x-recap .card.lastx'); return c ? c.innerText.replace(/\s+/g, ' ') : ''; });
  /* seit 17.12. stehen alle Einheiten untereinander: kein Blättern mehr in den Vormonat (Grenztage) */
  const karte = await p.evaluate(d => { const c = [...document.querySelectorAll('#x-recap .card.lastx')].find(k => k.innerText.indexOf('Leichte Woche') >= 0); return c ? { t: c.innerText.replace(/\s+/g, ' '), farbe: !!c.querySelector('.up, .down, .rek, .pokal') } : null; }, tag(3));
  P.ok('Karte der leichten Einheit: „Leichte Woche“ statt Prozent, keine Farben, kein Pokal', karte && !karte.farbe && !/%/.test(karte.t), JSON.stringify(karte));
  P.ok('Karte der Einheit danach: Prozent gegen die normale Einheit davor (77,5 × 11, 9, 8 gegen 77,5 × 10, 9, 8)', /\+[\d,]+ %/.test(nach), nach);
  /* „Einheit ändern“ der normalen Einheit nach der Woche: „Letztes Mal“ ist die normale davor (77,5 × 10, 9, 8), nicht die leichte (80 × 4, 4) */
  await monatAuf(tag(1));
  await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-o="einheiten"]'); await p.waitForTimeout(60);
  await p.click('#osheet [data-k="day"][data-d="' + tag(1) + '"]'); await p.click('#rs-edit'); await p.waitForTimeout(250);
  const kl = await p.evaluate(() => [...document.querySelectorAll('#k-items .kx .note')].map(n => n.innerText).join(' | '));
  P.ok('Einheit ändern nach der Woche: „Letztes Mal“ ohne die leichte Einheit', /77,5/.test(kl) && !/80/.test(kl), kl);
  await zu();

  /* 3b. Übung im Monat nur in einer leichten Einheit: Kacheln (Kraft, Tempo), ihre Zeile in der Liste der Übungen und ihr Blatt wie ohne */
  if (dom() >= 1 && dom() <= 25) {
    const monat = async () => { await kraft();
      const f = await p.evaluate(() => [...document.querySelectorAll('#v-training .figs .fig')].map(f => f.innerText.replace(/\s+/g, ' ')).join(' | '));
      await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80);
      const z = (await text(p, '#osheet [data-k="ex"][data-id="b"]')).replace(/\s+/g, ' ');
      await p.click('#osheet [data-k="ex"][data-id="b"]'); await p.waitForTimeout(200);
      const x = (await text(p, '#x-recap .lastx .note')).replace(/\s+/g, ' '), leer = await p.evaluate(() => !!document.querySelector('#x-recap .figs'));
      return { f, z, x, leer }; };
    await neu(fremd(false), { skript: huelle }); const v0 = await monat(), gv0 = (await server()).kraft;
    await neu(fremd(true), { skript: huelle }); const v1 = await monat(), gv1 = (await server()).kraft;
    P.ok('Übung im Monat nur leicht: Kacheln Kraft und Tempo des Monats wie ohne die Einheit', v0.f === v1.f && /Tempo/.test(v1.f), v0.f + ' ‖ ' + v1.f);
    P.ok('… ihre Zeile in der Liste der Übungen ohne Kraft des Monats', !/%/.test(v1.z.replace(/Tempo.*$/, '')), v0.z + ' ‖ ' + v1.z);
    /* bis 17.12. hier auch die Kacheln des Monats im Blatt der Übung und dessen Jahresansicht (Linie der Monatswerte, Zeile des Monats); beides gibt es nicht mehr */
    P.ok('… im Blatt der Übung: die leichte Einheit als Karte „Leichte Woche“ ohne Prozent, keine Kacheln je Monat', /Leichte Woche/.test(v1.x.split(' | ')[0]) && !/%/.test(v1.x.split(' | ')[0]) && !v1.leer, v1.x);
    P.ok('… Server: Kraft wie ohne', gleich(gv0, gv1), JSON.stringify([gv0, gv1]));
    await zu();
  }

  /* 4b. Letzte normale Einheit vor der Woche (vor 5 Tagen), leichte vor 2 Tagen, Woche vorbei: Empfehlung wie ohne die Woche */
  await neu(vier(), { skript: huelle }); const nv0 = nmal(await server());
  { const d = vier(); ein(d.K, 'x', 'p1', 2, S(60, [6, 6]), true); d.K.dl = { [tag(3)]: tag(1) }; await neu(d, { skript: huelle }); }
  const nv1 = nmal(await server());
  P.ok('Erste Einheit nach der Woche, letzte normale davor: Empfehlung wie ohne die leichte Woche (60 × 11 …)', nv0 === nv1 && /^60×11/.test(nv1), nv0 + ' ‖ ' + nv1);
  await zu();

  /* 4c. Übung bisher nur in leichten Einheiten: deren Werte als letztes Mal (kein leerer Satz, kein falscher Hinweis), 1RM max mit Zahl, Server ohne „0×“ */
  await neu(nurDl(), { skript: huelle });
  const nd = nmal(await server());
  P.ok('nur leicht trainiert: Server naechstes_mal aus den leichten Einheiten, kein „0×“', !/(^| )0×/.test(nd.split(' | ')[1] || '0×'), nd);
  await kraft(); await p.click('#v-training [data-k="start"][aria-label^="Drücken"]'); await p.waitForTimeout(300);
  const lsd = await saetze();
  await p.click('#l-tabs [data-la="tab"][data-i="1"]'); await p.waitForTimeout(150);
  const lt = await text(p, '#l-items');
  P.ok('… im Training Sätze aus der letzten leichten Einheit, nicht leer', /^[^|]+\| 10×\d+ 10×\d+ 10×\d+/.test(lsd), lsd);
  P.ok('… kein „Noch keine frühere Einheit“', !/Noch keine frühere Einheit/.test(lt) && /Letztes Mal/.test(lt), lt.slice(0, 160));
  await zu();
  await neu(nurDl()); await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(80);
  await p.click('#osheet [data-k="ex"][data-id="y"]'); await p.waitForTimeout(200);
  const xy = (await text(p, '#x-stats .figs')).replace(/\s+/g, ' ');
  P.ok('… Blatt der Übung: 1RM max mit Zahl', /\d+(,\d)? ?kg 1RM max/.test(xy), xy);
  await zu();

  /* 4d. Pause vor der Woche (letzte Einheit vor 18 Tagen): erst die Pausen-Regel (10 % leichter), dann halb so viele Sätze */
  { const d = leer(), K = d.K; K.ex = { x: { n: 'Bankdrücken', st: 2.5 } }; K.plans.p1 = { n: 'Drücken', o: 1, items: [{ id: 'x', sets: 4 }] };
    ein(K, 'x', 'p1', 22, S(57.5, [10, 10, 10, 10])); ein(K, 'x', 'p1', 18, S(60, [10, 10, 10, 10])); K.dl = { [tag(1)]: tag(-5) }; await neu(d); }
  await kraft(); await p.click('#v-training [data-k="start"][aria-label^="Drücken"]'); await p.waitForTimeout(300);
  const lp = await saetze();
  P.ok('Pause von 18 Tagen in der leichten Woche: 2 × 52,5 × 10 (Pausen-Regel, Sätze halbiert)', lp === '52,5×10 52,5×10 pause:18,pause:18', lp);
  await zu();

  /* 6. normK, Neuladen, Einlesen, alte Sicherung */
  { const d = vier(); d.K.dl = { [tag(20)]: tag(14), [tag(10)]: tag(12), [tag(40)]: tag(20), 'kaputt': tag(1), [tag(30)]: 'x', [tag(50)]: null }; d.K.meta[tag(5)].dl = 'ja'; d.K.live = null;
    d.E = { dlv: 0, dla: 'b', dlr: 5, dlSp: tag(-2) }; await neu(d); }
  s = await gespeichert(p);
  await p.evaluate(() => { const x = JSON.parse(localStorage.getItem('takt.v1')); localStorage.setItem('takt.v1', JSON.stringify(x)); }); await p.reload(); await p.waitForTimeout(250);
  await kraft(); await p.click('#v-training .subtabs [data-v="kraft"]').catch(() => {});
  /* eine Änderung, damit normK läuft und schreibt (Name des Plans) */
  await einstSeite(p, 'gym'); await p.fill('#es-pn', 'Test'); await p.press('#es-pn', 'Enter'); await p.waitForTimeout(150); await blaetterZu(p);
  s = await gespeichert(p);
  P.ok('normK: gültige Woche bleibt, Ende vor Start, über 13 Tage, kaputter Tag und kaputtes Ende fallen weg, null bleibt stehen', gleich(s.K.dl, { [tag(20)]: tag(14), [tag(50)]: null }), JSON.stringify(s.K.dl));
  P.ok('normK: meta.dl wird 1, E.dlv/dla/dlr/dlSp bleiben', s.K.meta[tag(5)].dl === 1 && s.E.dlv === 0 && s.E.dla === 'b' && s.E.dlr === 5 && s.E.dlSp === tag(-2), JSON.stringify([s.K.meta[tag(5)], s.E]));
  { const viele = {}; for (let i = 0; i < 65; i++) viele[tag(400 - i * 5)] = tag(400 - i * 5 - 1); await p.evaluate(v => { const x = JSON.parse(localStorage.getItem('takt.v1')); x.K.dl = v; localStorage.setItem('takt.v1', JSON.stringify(x)); }, viele);
    await p.reload(); await p.waitForTimeout(250); await einstSeite(p, 'gym'); await p.fill('#es-pn', 'Test 2'); await p.press('#es-pn', 'Enter'); await p.waitForTimeout(150); await blaetterZu(p);
    const k = Object.keys((await gespeichert(p)).K.dl).sort();
    P.ok('normK: höchstens 60 Wochen, die jüngsten bleiben', k.length === 60 && k[0] === tag(400 - 5 * 5), k.length + ' ' + k[0]); }
  /* Einlesen einer Sicherung mit dl und meta.dl, dann einer alten ohne */
  const sicher = { app: 'takt', v: 1, routines: [], K: Object.assign(vier().K, { dl: { [tag(5)]: tag(0) } }), E: { dla: 'g' } }; sicher.K.meta[tag(5)].dl = 1;
  await p.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sicher)) }); await p.waitForTimeout(400);
  s = await gespeichert(p);
  P.ok('Einlesen: K.dl, meta.dl und E.dla kommen mit', s.K.dl && s.K.dl[tag(5)] === tag(0) && s.K.meta[tag(5)].dl === 1 && s.E.dla === 'g', JSON.stringify([s.K.dl && s.K.dl[tag(5)], s.K.meta[tag(5)], s.E.dla]));
  await zu();
  { const alt = vier(); await neu(kopie(alt)); await p.reload(); await p.waitForTimeout(200); await kraft();
    const K1 = (await gespeichert(p)).K, E1 = (await gespeichert(p)).E || {};
    await einstSeite(p, 'gym'); await p.click('#es-body [data-h="seite"][data-v="gdl"]'); await p.waitForTimeout(100); await blaetterZu(p);
    const K2 = (await gespeichert(p)).K;
    P.ok('alte Sicherung ohne die Felder: K tief gleich nach Laden und Ansehen (kein dl, kein meta.dl, keine E-Felder)', gleich(K1, K2) && gleich(K1.meta, alt.K.meta) && gleich(K1.log, alt.K.log) && !('dl' in K1) && !('dlv' in E1) && !('dla' in E1) && !('dlSp' in E1), JSON.stringify(K1.meta)); }
  await zu();

  /* 7. ?gym-Modus: Vorschlag und Woche gehen ohne Health; 320 px */
  await neu(wochen({ zahl: 14, rueck: true, dlVor: 7 }), { url: APP + '?gym', breite: 320 });
  const zg = await text(p, '#v-training .k-dl');
  await p.click('#v-training .k-dl'); await p.waitForTimeout(150);
  const breit = await p.evaluate(() => { const b = document.querySelector('#dlsheet'); return b.scrollWidth <= b.clientWidth + 1; });
  P.ok('?gym und 320 px: Zeile und Blatt da, nichts seitlich wischbar', zg === 'Leichte Woche' && await offen('#dlsheet') && breit, zg);
  await zu();

  P.ende(null, fehler);
});
