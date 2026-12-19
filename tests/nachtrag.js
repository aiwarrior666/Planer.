// Nachträge aus der Abnahme von P1–P3 (Nacht 12./13.12., N1): Dropsatz je Tag (meta[tag].dr), Tastatur nach der Wahl im Austauschen, der verknüpfte Katalogeintrag steht immer
// in der Liste, Training ohne Übung mit nur einem „Hinzufügen“, „Nie vorschlagen“ über 200 und mit unbekannter Kennung. Runde 1: Einheit auf einen belegten Tag verschieben (Sätze
// hängen sich an, Dauer zählt zusammen, Dropsatz beider Tage), „1RM max“ oben wieder der Rekord über alle Einheiten, Muskelzeile ohne Punkt am Zeilenanfang (320 px).
// Seine 15 Übungen und drei Einheiten kommen aus tests/start-gym.json (bis v302 der Block start-gym, sein Ja), die Einheiten sind ausgedacht. Die Seite läuft mit fester Uhr (28.12.2026 abends), alle Einheiten
// liegen im Dezember: So hängt nichts vom Kalendertag ab (Monatsblätter, Liste „Einheiten“).
const fs = require('fs'), path = require('path');
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, pad, einstSeite, blaetterZu } = require('./lib');

const HTML = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const START = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'start-gym.json'), 'utf8'));   // seine drei Pläne mit 15 Übungen (bis v302 als Block start-gym in index.html)
const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const UHR = new Date(2026, 11, 28, 20, 0);
const tg = n => { const d = new Date(2026, 11, 28 - n, 12); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const HEUTE = tg(0);
const e1 = (w, n) => w > 0 && n >= 1 ? w * (1 + n / 30) : 0;

/* Torso A (app1): Dropsatz an Rudern (ap10); Extremitäten (app2): keiner, Curls Langhantel (ap4) bekommt ihn im Test; Torso B (app3): Dropsatz an T-Bar (ap15).
   Je Einheit vier Tage alle sechs Tage. An Rudern, T-Bar und Curls schwankt der dritte Satz, die beiden ersten nicht: Zählte ein Dropsatz wie ein Satz (oder ein Satz plötzlich
   als Dropsatz), änderten sich Ø, Kraft und Satzfarben. */
const DROP = ['ap10', 'ap15', 'ap4'];
function daten() {
  const K = JSON.parse(JSON.stringify(START)); K.live = null; K.meta = {};
  K.plans.app1.items[2].dr = 1; K.plans.app3.items[2].dr = 1;
  const W = { ap1: 40, ap2: 140, ap3: 0, ap4: 35, ap5: 25, ap6: 16, ap7: 80, ap8: 0, ap9: 60, ap10: 50, ap11: 45, ap12: 55, ap13: 60, ap14: 80, ap15: 50 }, P = ['app1', 'app2', 'app3'], F = [0.75, 0.6, 0.7, 0.5];
  for (let j = 12; j >= 1; j--) {
    const d = tg(j * 2), p = P[(12 - j) % 3], f = F[Math.floor((12 - j) / 3)];
    K.log[d] = {}; K.plans[p].items.forEach(it => { const w = W[it.id]; K.log[d][it.id] = DROP.indexOf(it.id) >= 0 ? [[w, 10], [w, 9], [Math.round(w * f * 2) / 2, 10]] : [[w, 10], [w, 9], [w, 8]]; });
    K.meta[d] = { plan: p, dur: 3600 };
  }
  return { S: { routines: [], running: null }, LY: {}, K };
}
const tageVon = (K, p) => Object.keys(K.meta).filter(d => K.meta[d].plan === p).sort();

lauf(async () => {
  const P = pruefer('Nachträge N1');
  let o, p;
  const neu = async (d, mehr) => { o = await oeffnen(Object.assign({ daten: d || daten(), uhr: UHR }, mehr || {})); p = o.page; };
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(120); };
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return d.open && !d.classList.contains('zu'); }, sel);
  const planBlatt = async pid => { await kraft(); await p.click('#v-training [data-k="plan"][data-id="' + pid + '"]'); await p.waitForTimeout(150); };
  const planMenue = async (i, a) => { await p.click('#p-items .prow[data-i="' + i + '"] [data-pa="menu"]'); await p.click('#p-items [data-pa="' + a + '"]'); await p.waitForTimeout(60); };
  const speichernP = async () => { await p.click('#p-save'); await p.waitForTimeout(150); };
  const starte = async einheit => { await kraft(); await p.click('#v-training [data-k="start"][aria-label^="' + einheit + '"]'); await p.waitForTimeout(300); };
  const reiter = async i => { await p.click('#l-tabs [data-la="tab"][data-i="' + i + '"]'); await p.waitForTimeout(60); };
  const abhaken = async n => { for (let k = 0; k < n; k++) { await p.click('#l-items .chk'); await p.waitForTimeout(60); } };
  const beenden = async () => { await p.click('#l-save'); await p.waitForTimeout(250); };
  /* Was frühere Tage über eine Übung zeigen: Blatt Kraft, im Blatt der Übung Kacheln und Graph, der Monat (Kraft, Ø, Satzfarben, Rekord je Einheit) und das Jahr */
  const bild = async id => {
    const out = []; await kraft();
    if (await p.$('#v-training [data-k="eb"][data-v="kraft"]')) { await p.click('#v-training [data-k="eb"][data-v="kraft"]'); await p.waitForTimeout(150); out.push(await p.evaluate(() => document.querySelector('#ansheet').innerHTML)); await kraft(); }
    await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(40);
    if (!(await p.$('#osheet [data-k="ex"][data-id="' + id + '"]'))) { await p.click('#osheet [data-fold="uebungenAlt"]'); await p.waitForTimeout(40); }   // in keinem Plan: unter „Weitere Übungen“
    await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(150);
    out.push(await p.evaluate(() => document.querySelector('#x-stats').innerHTML), await p.evaluate(() => document.querySelector('#x-recap').innerHTML));
    await blaetterZu(p); return out;
  };
  const gleichesBild = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
  const bildText = (a, b) => b.map((x, i) => x === a[i] ? '=' : '≠' + i).join(' ');

  /* 1. Entfernen im Blatt „Einheit im Plan“: Rudern raus aus Torso A. Seine Torso-A-Tage tragen den Dropsatz jetzt selbst, alles sieht aus wie vorher */
  await neu();
  const K0 = (await gespeichert(p)).K, tageA = tageVon(K0, 'app1'), tageE = tageVon(K0, 'app2'), tageB = tageVon(K0, 'app3');
  const vorR = await bild('ap10');
  await planBlatt('app1'); await planMenue(2, 'rm'); await speichernP();
  let st = await gespeichert(p);
  P.ok('Entfernen: Rudern nicht mehr in Torso A, gespeichert mit „Speichern“', !st.K.plans.app1.items.some(x => x.id === 'ap10') && st.K.plans.app1.items.length === 4, JSON.stringify(st.K.plans.app1.items));
  P.ok('… Torso-A-Tage: dr = [Rudern]; Extremitäten und Torso B ohne dr; Einträge und Plan-Kennung unverändert', tageA.length === 4 && tageA.every(d => gleich(st.K.meta[d].dr, ['ap10']) && st.K.meta[d].plan === 'app1' && st.K.meta[d].dur === 3600) &&
    tageE.concat(tageB).every(d => !('dr' in st.K.meta[d])) && gleich(st.K.log, K0.log), JSON.stringify(tageA.map(d => st.K.meta[d])));
  P.ok('… Rudern an früheren Tagen exakt wie vorher (Blatt Kraft, Kacheln, Graph, Monat, Jahr)', gleichesBild(vorR, await bild('ap10')), bildText(vorR, await bild('ap10')));
  await p.reload(); await p.waitForTimeout(300);
  const nachR = (await gespeichert(p)).K;
  P.ok('Neuladen: dr bleibt', tageA.every(d => gleich(nachR.meta[d].dr, ['ap10'])));
  /* Verschieben einer Einheit mit dr (Blatt „Einheit ändern“): dr zieht mit um */
  const dA = tageA[tageA.length - 1], dNeu = tg(1);
  await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="einheiten"]'); await p.waitForTimeout(40);
  await p.click('#osheet [data-k="day"][data-d="' + dA + '"]'); await p.click('#rs-edit'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#osheet').close());
  await p.fill('#k-date', dNeu); await p.click('#k-save'); await p.waitForTimeout(200);
  st = await gespeichert(p);
  P.ok('Einheit verschoben: Plan, Dauer und dr ziehen mit, der alte Tag ist leer', !st.K.meta[dA] && gleich(st.K.meta[dNeu], { plan: 'app1', dur: 3600, dr: ['ap10'] }) && !!st.K.log[dNeu].ap10, JSON.stringify(st.K.meta[dNeu]));
  P.ok('keine Fehler (Entfernen, Neuladen, Verschieben)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 1b. Verschieben auf einen Tag mit Einheit (Runde 1): wie ein zweites Training am selben Tag. Torso A (Dropsatz Rudern) auf Torso B (Dropsatz T-Bar): Butterfly und Rudern von oben
     stehen in beiden, ihre Sätze hängen sich an; die Dauer zählt zusammen; Plan bleibt Torso B; dr = beide Dropsätze (vorher nur der Plan Torso B, Rudern zählte ohne). Dann Torso A auf
     Torso A: dr wie im Plan, also keins. */
  await neu();
  const verschiebe = async (von, nach) => { await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="einheiten"]'); await p.waitForTimeout(40);
    await p.click('#osheet [data-k="day"][data-d="' + von + '"]'); await p.click('#rs-edit'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#osheet').close());
    await p.fill('#k-date', nach); await p.click('#k-save'); await p.waitForTimeout(200); };
  const vA = tageA[1], zB = tageB[1], vA2 = tageA[2], zA = tageA[3];
  await verschiebe(vA, zB);
  st = await gespeichert(p);
  const dran = (q, d, ids) => ids.every(id => gleich(q.log[d][id], K0.log[d][id]));
  P.ok('auf belegten Tag: Plan Torso B, Dauer 60 + 60 min, dr = [Rudern, T-Bar]', gleich(st.K.meta[zB], { plan: 'app3', dur: 7200, dr: ['ap10', 'ap15'] }) && !st.K.meta[vA], JSON.stringify(st.K.meta[zB]));
  P.ok('… Butterfly und Rudern von oben: die Sätze des Tages, dahinter die verschobenen (nichts ersetzt)', ['ap11', 'ap12'].every(id => gleich(st.K.log[zB][id], K0.log[zB][id].concat(K0.log[vA][id]))) &&
    ['ap8', 'ap9', 'ap10'].every(id => gleich(st.K.log[zB][id], K0.log[vA][id])) && dran(st.K, zB, ['ap13', 'ap14', 'ap15']) && Object.keys(st.K.log[vA] || {}).every(id => !st.K.log[vA][id]), JSON.stringify(st.K.log[zB].ap11));
  await verschiebe(vA2, zA);
  st = await gespeichert(p);
  P.ok('Torso A auf Torso A: Dauer 120 min, kein dr (wie im Plan), alle fünf Übungen mit sechs Sätzen', gleich(st.K.meta[zA], { plan: 'app1', dur: 7200 }) && K0.plans.app1.items.every(it => st.K.log[zA][it.id].length === 6), JSON.stringify(st.K.meta[zA]));
  await p.reload(); await p.waitForTimeout(300);
  st = await gespeichert(p);
  P.ok('… Neuladen: beide Tage unverändert', gleich(st.K.meta[zB], { plan: 'app3', dur: 7200, dr: ['ap10', 'ap15'] }) && gleich(st.K.meta[zA], { plan: 'app1', dur: 7200 }));
  P.ok('keine Fehler (Verschieben auf belegten Tag)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 2. Dropsatz aus (Torso B, T-Bar) und Dropsatz an (Extremitäten, Curls Langhantel): jeweils nur die Tage dieser Einheit, der alte Stand wird festgeschrieben */
  await neu();
  const vorT = await bild('ap15'), vorC = await bild('ap4');
  await planBlatt('app3'); await planMenue(2, 'dr');
  P.ok('Dropsatz aus: die Zeile T-Bar verliert „Dropsatz“', (await text(p, '#p-items .prow[data-i="2"] b small')) === '', await text(p, '#p-items .prow[data-i="2"] b small'));
  await speichernP();
  await planBlatt('app2'); await planMenue(3, 'dr'); await speichernP();
  st = await gespeichert(p);
  P.ok('… gespeichert: T-Bar ohne, Curls mit Dropsatz', !st.K.plans.app3.items[2].dr && st.K.plans.app2.items[3].dr === 1, JSON.stringify([st.K.plans.app3.items[2], st.K.plans.app2.items[3]]));
  P.ok('… Torso-B-Tage dr = [T-Bar], Extremitäten-Tage dr = [] (keiner), Torso A ohne dr', tageB.every(d => gleich(st.K.meta[d].dr, ['ap15'])) && tageE.every(d => gleich(st.K.meta[d].dr, [])) && tageA.every(d => !('dr' in st.K.meta[d])),
    JSON.stringify(Object.keys(st.K.meta).sort().map(d => st.K.meta[d].dr)));
  P.ok('… T-Bar und Curls an früheren Tagen exakt wie vorher', gleichesBild(vorT, await bild('ap15')) && gleichesBild(vorC, await bild('ap4')), bildText(vorT, await bild('ap15')) + ' # ' + bildText(vorC, await bild('ap4')));
  /* noch einmal Dropsatz an T-Bar: die Tage haben schon dr, nichts ändert sich mehr an ihnen */
  await planBlatt('app3'); await planMenue(2, 'dr'); await speichernP();
  st = await gespeichert(p);
  P.ok('Dropsatz wieder an: die Torso-B-Tage behalten dr = [T-Bar], nichts kommt doppelt', st.K.plans.app3.items[2].dr === 1 && tageB.every(d => gleich(st.K.meta[d].dr, ['ap15'])));
  /* Plan speichern ohne Änderung: nichts an den Tagen */
  const plA = JSON.stringify(st.K.plans.app1);
  await planBlatt('app1'); await speichernP();
  st = await gespeichert(p);
  P.ok('Torso A ohne Änderung gespeichert: Plan gleich, kein dr an seinen Tagen', JSON.stringify(st.K.plans.app1) === plA && tageA.every(d => !('dr' in st.K.meta[d])), JSON.stringify(tageA.map(d => st.K.meta[d])));
  P.ok('keine Fehler (Dropsatz aus und an)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 3. Einheit löschen: Torso B weg, der Dropsatz an T-Bar bleibt an seinen Tagen */
  await neu();
  const vorT3 = await bild('ap15');
  await planBlatt('app3'); await p.click('#p-del'); await p.click('#p-del'); await p.waitForTimeout(150);
  st = await gespeichert(p);
  P.ok('Einheit gelöscht: Torso-B-Tage dr = [T-Bar], die anderen ohne', st.K.plans.app3 === null && tageB.every(d => gleich(st.K.meta[d].dr, ['ap15'])) && tageA.concat(tageE).every(d => !('dr' in st.K.meta[d])), JSON.stringify(tageB.map(d => st.K.meta[d])));
  const ohneName = vorT3.map(x => x.split(' · Torso B').join(''));   // am Datum der Karten stand der Name der Einheit; die gibt es nicht mehr (wie bisher)
  P.ok('… T-Bar an früheren Tagen exakt wie vorher (nur der Name der gelöschten Einheit fehlt am Datum)', gleichesBild(ohneName, await bild('ap15')) && !gleichesBild(vorT3, ohneName), bildText(ohneName, await bild('ap15')));
  P.ok('keine Fehler (Einheit löschen)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 4. Training speichern. Wie im Plan: meta wie immer (kein dr). Nach „Nur heute“ (T-Bar statt Rudern) trägt T-Bar den Dropsatz wie im Training gezeigt: dr = [T-Bar] */
  await neu();
  await starte('Torso A'); await reiter(2);
  P.ok('Training Torso A: Rudern zeigt den Dropsatz am dritten Satz', !!(await p.$('#l-items .lt-r .n .dz')));
  await abhaken(3); await beenden();
  st = await gespeichert(p);
  P.ok('… gespeichert wie im Plan: meta ohne dr (wie bisher)', gleich(st.K.meta[HEUTE].plan, 'app1') && !('dr' in st.K.meta[HEUTE]), JSON.stringify(st.K.meta[HEUTE]));
  await p.click('#rs-ok'); await p.waitForTimeout(100);
  await o.browser.close();
  await neu();
  await starte('Torso A'); await reiter(2); await p.click('#l-items [data-la="menu"]'); await p.click('#l-items .lx-pm [data-la="tausch"]'); await p.waitForTimeout(150);
  await p.click('#uw-list [data-uw="ex"][data-id="ap15"]'); await p.waitForTimeout(80); await p.click('#uw-heute'); await p.waitForTimeout(150);
  P.ok('„Nur heute“: T-Bar an Platz drei, mit Dropsatz', await p.evaluate(() => !!document.querySelector('#l-items .lt-r .n .dz')) && (await gespeichert(p)).K.live.items[2].id === 'ap15');
  await abhaken(3); await beenden();
  st = await gespeichert(p);
  const tb = st.K.log[HEUTE].ap15, ohne = (e1(tb[0][0], tb[0][1]) + e1(tb[1][0], tb[1][1])) / 2, mit = (e1(tb[0][0], tb[0][1]) + e1(tb[1][0], tb[1][1]) + e1(tb[2][0], tb[2][1])) / 3, f1 = v => (Math.round(v * 10) / 10).toLocaleString('de-DE');
  P.ok('… gespeichert: dr = [T-Bar] (der Plan sagt Rudern)', gleich(st.K.meta[HEUTE].dr, ['ap15']) && st.K.meta[HEUTE].plan === 'app1', JSON.stringify(st.K.meta[HEUTE]));
  const rT = await text(p, '#rs-body [data-rs="ap15"]');
  /* Seit 17.12. steht im Rückblick je Übung eine Karte mit den Sätzen, kein „Ø 1RM“ mehr. Dass T-Bar als Dropsatz zählt, zeigt die Karte: Die ersten beiden Sätze sind gegen das letzte Mal
     verglichen (1RM in Farbe), der dritte ist als Dropsatz ohne Vergleich (keine Farbe), obwohl er anders ist als der dritte vom letzten Mal. */
  const tage15 = Object.keys(st.K.log).filter(d => d < HEUTE && st.K.log[d].ap15).sort(), vor15 = st.K.log[tage15[tage15.length - 1]].ap15;
  const farben = await p.$$eval('#rs-body .rs-ex:has([data-rs="ap15"]) .lt-r .rm', l => l.map(e => e.classList.contains('up') || e.classList.contains('rek') ? 'besser' : e.classList.contains('down') ? 'schwächer' : 'ohne').join(' '));
  P.ok('… Rückblick: Karte von T-Bar, Sätze 1 und 2 verglichen, der Dropsatz ohne Vergleich (Ø ohne ihn ' + f1(ohne) + ' kg statt ' + f1(mit) + ')', f1(ohne) !== f1(mit) && rT.indexOf('T-Bar') === 0 && farben === 'besser besser ohne' && e1(tb[2][0], tb[2][1]) !== e1(vor15[2][0], vor15[2][1]), farben + ' # ' + JSON.stringify(tb) + ' gegen ' + JSON.stringify(vor15));
  /* Weiter trainieren: T-Bar kommt mit Dropsatz zurück, noch einmal beenden ändert dr nicht */
  await p.click('#rs-weiter'); await p.waitForTimeout(300);
  st = await gespeichert(p);
  const lt = st.K.live.items.find(x => x.id === 'ap15');
  P.ok('Weiter trainieren: T-Bar im Training mit Dropsatz (aus dem Tag, nicht aus dem Plan)', !!lt && lt.dr === 1 && st.K.live.re === 1, JSON.stringify(st.K.live.items.map(x => x.id + (x.dr ? '*' : ''))));
  await beenden();
  st = await gespeichert(p);
  P.ok('… wieder beendet: dr = [T-Bar] bleibt', gleich(st.K.meta[HEUTE].dr, ['ap15']), JSON.stringify(st.K.meta[HEUTE]));
  await p.click('#rs-ok'); await p.waitForTimeout(100);
  /* Zweites Training am selben Tag (Torso B, ein Satz Latzug): T-Bar vom ersten behält seinen Dropsatz, der Tag trägt jetzt Torso B */
  await starte('Torso B'); await abhaken(1); await beenden();
  st = await gespeichert(p);
  P.ok('zweites Training am Tag: Plan Torso B, dr = [T-Bar] (vom ersten), Latzug ohne', st.K.meta[HEUTE].plan === 'app3' && gleich(st.K.meta[HEUTE].dr, ['ap15']) && !!st.K.log[HEUTE].ap13 && !!st.K.log[HEUTE].ap15, JSON.stringify(st.K.meta[HEUTE]));
  P.ok('keine Fehler (Training speichern)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 5. normK, Einlesen, alte Sicherung. Kaputtes dr fällt weg, Kennungen ohne Sätze an dem Tag und Doppelte auch; beim Einlesen zieht dr mit der Übung gleichen Namens um */
  const d5 = daten(); d5.K.meta[tageA[0]].dr = ['ap10', 'ap10', 'nichtda', 7, 'ap1']; d5.K.meta[tageA[1]].dr = 'kaputt';
  await neu(d5);
  await einstSeite(p, 'gger'); await p.click('#es-body [data-h="ger"][data-v="kabel"]'); await p.click('#es-body [data-h="ger"][data-v="kabel"]'); await p.waitForTimeout(60);   // irgendein Speichern
  st = await gespeichert(p);
  P.ok('normK: dr nur mit Kennungen, die an dem Tag Sätze haben, ohne Doppelte; kein Array = kein dr', gleich(st.K.meta[tageA[0]].dr, ['ap10']) && !('dr' in st.K.meta[tageA[1]]), JSON.stringify([st.K.meta[tageA[0]], st.K.meta[tageA[1]]]));
  const einlesen = async datei => { await blaetterZu(p); await p.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(datei)) }); await p.waitForTimeout(400); };
  const dI = tg(1);
  await einlesen({ app: 'takt', v: 1, K: { ex: { x1: { n: 'Rudern mit Brustauflage weit' }, x2: { n: 'Butterfly weit' } }, plans: {}, log: { [dI]: { x1: [[50, 10], [50, 9], [30, 10]], x2: [[45, 10]] } }, meta: { [dI]: { dur: 1800, plan: null, dr: ['x1'] } } } });
  st = await gespeichert(p);
  P.ok('Einlesen: Übung gleichen Namens → seine Kennung, dr zieht mit (dr = [Rudern])', !!st.K.log[dI].ap10 && !st.K.ex.x1 && gleich(st.K.meta[dI].dr, ['ap10']), JSON.stringify(st.K.meta[dI]) + ' ' + JSON.stringify(Object.keys(st.K.log[dI])));
  P.ok('keine Fehler (normK, Einlesen)', !o.fehler.length, o.fehler.join());
  await o.browser.close();
  /* Ohne sein Zutun bleibt alles, wie es ist: Ansehen, Blätter öffnen und schließen, Neuladen, ein Speichern an anderer Stelle */
  const alt = daten(), altK = Object.assign({ aus: {}, uhr: {} }, alt.K);   // die leeren aus und uhr legt normK seit jeher an
  await neu(JSON.parse(JSON.stringify(alt)));
  await bild('ap10'); await bild('ap15'); await planBlatt('app1'); await p.click('#ps-close'); await p.waitForTimeout(80);
  await einstSeite(p, 'gger'); await p.click('#es-body [data-h="ger"][data-v="kabel"]'); await p.click('#es-body [data-h="ger"][data-v="kabel"]'); await p.waitForTimeout(60);
  altK.drAlt = (await (pg => pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }))(p));   // seit 18.12. setzt der Start drAlt auf heute (Dropsatz nur, wo angegeben; frühere Einheiten bleiben)
  P.ok('alte Daten ohne dr: nach Ansehen und Speichern K tief gleich (kein dr irgendwo)', gleich((await gespeichert(p)).K, altK));
  await p.reload(); await p.waitForTimeout(300);
  P.ok('… auch nach dem Neuladen', gleich((await gespeichert(p)).K, altK));
  await o.browser.close();
  await neu({ S: { routines: [], running: null }, LY: {}, K: { ex: {}, log: {}, plans: {}, meta: {}, live: null } });
  await einlesen(Object.assign({ app: 'takt', v: 1, routines: [] }, JSON.parse(JSON.stringify(alt))));
  st = await gespeichert(p);
  P.ok('alte Sicherung in eine leere App: Übungen, Pläne, Einheiten, meta tief gleich', ['ex', 'plans', 'log', 'meta'].every(g => gleich(st.K[g], alt.K[g])));
  await o.browser.close();

  /* 6. „Übung wählen“: Nach einer Wahl aus der Suche geht die Tastatur zu, damit „Nur heute“ und „Auch im Plan“ frei sind */
  await neu();
  await starte('Torso A'); await reiter(2); await p.click('#l-items [data-la="menu"]'); await p.click('#l-items .lx-pm [data-la="tausch"]'); await p.waitForTimeout(150);
  await p.fill('#uw-q', 'rudern kabel'); await p.waitForTimeout(80);
  P.ok('Austauschen, Suche getippt: die Suche hat den Fokus (Tastatur offen)', await p.evaluate(() => document.activeElement.id === 'uw-q'));
  await p.click('#uw-list [data-uw="kat"]'); await p.waitForTimeout(80);
  P.ok('… ein Treffer gewählt: Haken, die Tastatur geht zu, unten „Nur heute“ und „Auch im Plan“', await p.evaluate(() => document.activeElement.id !== 'uw-q' && !!document.querySelector('#uw-list [aria-current="true"] .uw-hk')) &&
    (await text(p, '#uw-fuss button:not([hidden])')) === 'Nur heute | Auch im Plan', await text(p, '#uw-fuss button:not([hidden])'));
  await p.evaluate(() => document.querySelector('#uwsheet').close()); await p.waitForTimeout(80);

  /* 7. Training ohne Übung: nur die Zeile „Übung hinzufügen“, kein „+“ allein in der Reiterleiste */
  await reiter(0);
  for (let k = 0; k < 5; k++) { await p.click('#l-items [data-la="menu"]'); await p.click('#l-items .lx-pm [data-la="rm"]'); await p.click('#l-items .lx-pm [data-la="rm"]'); await p.waitForTimeout(60); }
  const leer = await p.evaluate(() => ({ items: JSON.parse(localStorage.getItem('takt.v1')).K.live.items.length, tabs: document.querySelector('#l-tabs').offsetParent !== null,
    add: [...document.querySelectorAll('#lsheet [data-la="addx"]')].filter(b => b.offsetParent !== null).map(b => b.innerText.trim()) }));
  P.ok('alle Übungen entfernt: Reiterleiste weg, genau ein „Übung hinzufügen“', leer.items === 0 && !leer.tabs && gleich(leer.add, ['Übung hinzufügen']), JSON.stringify(leer));
  await p.click('#l-items [data-la="addx"]'); await p.waitForTimeout(120);
  P.ok('… Tipp öffnet „Übung hinzufügen“', await offen('#uwsheet') && (await text(p, '#uw-title')) === 'Übung hinzufügen');
  await p.click('#uw-list [data-uw="ex"][data-id="ap14"]'); await p.waitForTimeout(150);
  P.ok('… Bankdrücken gewählt: die Reiterleiste ist wieder da, mit „+“', await p.evaluate(() => document.querySelector('#l-tabs').offsetParent !== null && !!document.querySelector('#l-tabs [data-la="addx"]') && !document.querySelector('#l-items [data-la="addx"]')));
  /* unter „Letztes Mal“ im Training dieselben Kacheln wie im Monat der Übung (v272): Kraft, Tempo, 1RM max */
  const lKach = await p.$$eval('#l-items .figs .fig', l => l.map(f => f.innerText.split('\n').pop().trim()).join(' · '));
  P.ok('Training: unter „Letztes Mal“ weiter Kraft, Tempo, 1RM max', lKach === 'Kraft · Tempo · 1RM max', lKach);
  P.ok('keine Fehler (Tastatur, Training ohne Übung)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 8. Blatt der Übung: oben „1RM max“ der Rekord über alle Einheiten (v223; Runde 1: N1 hatte ihn weggenommen, dann stand der Rekord nirgends als Zahl), im Monat das höchste des Monats
     (v272, gold mit Pokal nur im Monat eines Rekords). Bankdrücken bekommt im November 100 × 10 (1RM 133,3), im Dezember höchstens 80 × 10 (106,7). */
  const d8 = daten(); d8.K.log[tg(40)] = { ap14: [[100, 10]] };
  await neu(d8);
  await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.click('#osheet [data-k="ex"][data-id="ap14"]'); await p.waitForTimeout(150);
  const labels = await p.$$eval('#xsheet .fig', l => l.map(f => f.innerText.split('\n').pop().trim()));
  P.ok('Blatt Bankdrücken: oben Höchstgewicht, 1RM max, Einheiten; darunter keine Kacheln je Monat mehr (17.12.)', labels.join(' · ') === 'Höchstgewicht · 1RM max · Einheiten', labels.join(' · '));
  /* bis 17.12. hier auch das Höchste des Dezembers (106,7) in der Kachel des Monats und die Jahresansicht */
  P.ok('… oben der Rekord aus dem November (133,3) ohne Gold und Pokal; alle 5 Einheiten untereinander', (await text(p, '#x-stats .fig')) === '100kg Höchstgewicht | 133,3kg 1RM max | 5 Einheiten' && !(await p.$('#x-stats .gold, #x-stats .pokal')) && (await p.$$('#x-recap .lastx')).length === 5, (await text(p, '#x-stats .fig')) + ' # ' + (await p.$$('#x-recap .lastx')).length);
  P.ok('keine Fehler (Blatt der Übung)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 8b. Muskelzeile (Runde 1): Der Punkt steht nur zwischen zwei Wörtern derselben Zeile. Bricht sie um, beginnt die zweite Zeile mit dem ersten Nebenmuskel, bündig, ohne „·“ davor
     (P1: keiner am Zeilenende). Geprüft an allen Übungen mit Katalog, bei 320 und 390 px. */
  const muskelZeile = () => p.evaluate(() => { const m = document.querySelector('#x-kat .xk-m'); if (!m) return null; const a = m.querySelector('span > span'), b = m.querySelector('.xk-n'), i = m.querySelector('.xk-n i');
    if (!b) return { eine: true, ok: Math.abs(a.getBoundingClientRect().left + parseFloat(getComputedStyle(a).paddingLeft) - m.getBoundingClientRect().left) < 0.5 }; const P = m.getBoundingClientRect(), A = a.getBoundingClientRect(), B = b.getBoundingClientRect(), I = i.getBoundingClientRect(), pad = parseFloat(getComputedStyle(b).paddingLeft);
    const um = B.top > A.top + 2; return { um, text: m.innerText.replace(/\s+/g, ' ').trim(), ok: Math.abs(A.left + pad - P.left) < 0.5 && (um ? I.right <= P.left + 0.5 && Math.abs(B.left + pad - P.left) < 0.5 : I.left >= P.left && I.left > A.right) }; });
  for (const breite of [320, 390]) {
    await neu(null, { breite });
    const erg = [];
    for (const id of ['ap8', 'ap13', 'ap14', 'ap10', 'ap1', 'ap5']) {
      await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(40);
      await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(120);
      if (await p.$('#x-stats [data-x="tab"][data-v="a"]')) { await p.click('#x-stats [data-x="tab"][data-v="a"]'); await p.waitForTimeout(80); }   // G4: die Muskelzeile steht in der Anleitung
      const z = await muskelZeile(); if (z) erg.push(Object.assign({ id }, z));
    }
    P.ok(breite + ' px: Muskelzeile bündig, Punkt nur zwischen Wörtern einer Zeile (' + erg.filter(z => z.um).length + ' von ' + erg.length + ' umgebrochen)', erg.length >= 4 && erg.every(z => z.ok) && (breite === 390 || erg.some(z => z.um)), JSON.stringify(erg));
    if (breite === 390) P.ok('… Text unverändert „Haupt · Neben“ (Vorlesen, Suche)', erg.filter(z => !z.eine).every(z => / · /.test(z.text) && !/^·/.test(z.text)), JSON.stringify(erg.map(z => z.text)));
    P.ok('keine Fehler (Muskelzeile ' + breite + ')', !o.fehler.length, o.fehler.join());
    await o.browser.close();
  }

  /* 9. Katalog verknüpfen: Der verknüpfte Eintrag steht oben unter „Ohne Katalog“ mit Haken, auch als Nicht-Kernübung (Bankdrücken Multipresse), und unten nicht noch einmal */
  const d9 = daten(); d9.K.ex.ap14 = { n: 'Bankdrücken', c: 'bank_mp' };
  await neu(d9);
  const katalogBlatt = async id => { await kraft(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(120);
    await p.click('#xs-mehr'); await p.waitForTimeout(120); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(150); };
  await katalogBlatt('ap14');
  /* nur der Name: seit N2 steht darunter „Muskel · Gerät“ */
  const oben = () => p.$$eval('#uw-list ul:first-of-type button.two', l => l.map(b => (b.querySelector('.l>span') || b).innerText.trim() + (b.getAttribute('aria-current') === 'true' ? ' ✓' : '')));
  P.ok('Katalog (verknüpft mit Bankdrücken Multipresse): oben „Ohne Katalog“, darunter der Eintrag mit Haken', (await text(p, '#uw-title')) === 'Katalog' && gleich(await oben(), ['Ohne Katalog', 'Bankdrücken Multipresse ✓']) &&
    !!(await p.$('#uw-list [data-c="bank_mp"][aria-current="true"] .uw-hk')), JSON.stringify(await oben()));
  P.ok('… und nur einmal in der Liste', (await p.$$('#uw-list [data-c="bank_mp"]')).length === 1);
  await p.fill('#uw-q', 'kniebeuge'); await p.waitForTimeout(80);
  P.ok('… auch beim Suchen bleibt er oben stehen', gleich(await oben(), ['Ohne Katalog', 'Bankdrücken Multipresse ✓']) && (await p.$$('#uw-list [data-c="bank_mp"]')).length === 1, JSON.stringify(await oben()));
  await p.click('#uw-list [data-uw="kat"][data-c="bank_mp"]'); await p.waitForTimeout(100);
  P.ok('… Tipp auf den Haken: nichts geändert, keine Warnung', !(await offen('#uwsheet')) && await offen('#ubsheet') && (await text(p, '#ub-mehr [data-ub="kat"] b')) === 'Bankdrücken Multipresse');
  await blaetterZu(p);
  await katalogBlatt('ap13');
  P.ok('Latzug (über den Namen verknüpft, Kernübung): oben mit Haken, unten bei Rücken nicht noch einmal', gleich(await oben(), ['Ohne Katalog', 'Latzug weit mit Obergriff ✓']) && (await p.$$('#uw-list [data-c="latzug_weit"]')).length === 1, JSON.stringify(await oben()));
  await blaetterZu(p);
  const d9b = daten(); d9b.K.ex.ap7 = { n: 'Wadenheben im Stehen', c: '_' };
  await o.browser.close(); await neu(d9b);
  await katalogBlatt('ap7');
  P.ok('ausdrücklich ohne Katalog: oben nur „Ohne Katalog“ mit Haken', gleich(await oben(), ['Ohne Katalog ✓']), JSON.stringify(await oben()));
  P.ok('keine Fehler (Katalog verknüpfen)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 10. „Nie vorschlagen“: beim 201. Eintrag fällt der älteste weg (vorher stumm der neue); unbekannte Kennungen stehen lesbar da */
  const d10 = daten(), voll = Array.from({ length: 200 }, (x, i) => 'alt_uebung_' + i); d10.E = { nie: voll };
  await neu(d10);
  await starte('Torso A'); await reiter(2); await p.click('#l-items [data-la="menu"]'); await p.click('#l-items .lx-pm [data-la="tausch"]'); await p.waitForTimeout(150);
  await p.click('#uw-list .uw-nie'); await p.waitForTimeout(60);
  let nie = (await gespeichert(p)).E.nie;
  P.ok('200 voll, „nie vorschlagen“ getippt: 200 Einträge, der älteste weg, der neue hinten', nie.length === 200 && nie[0] === 'alt_uebung_1' && nie[199] === 'rudern_brust_weit' && (await text(p, '#uw-list .uw-nie')) === '„Rudern mit Brustauflage weit“ wird nie vorgeschlagen', nie.slice(0, 2).concat(nie.slice(-2)).join());
  await o.browser.close();
  const d11 = daten(); d11.K.ex.ap9 = { n: 'Schräge Brustpresse', c: 'brustpresse_zukunft' }; d11.E = { nie: ['rudern_brust_weit', 'brustpresse_zukunft', 'beinpresse_neu__2030'] };
  await neu(d11);
  await einstSeite(p, 'gnie');
  P.ok('Nie vorschlagen: Katalogname, sonst seine damit verknüpfte Übung, sonst lesbar aus der Kennung', (await p.$$eval('#es-body [data-h="nieweg"] .l', l => l.map(x => x.innerText.trim()).join(' · '))) === 'Rudern mit Brustauflage weit · Schräge Brustpresse · Beinpresse neu 2030',
    await p.$$eval('#es-body [data-h="nieweg"] .l', l => l.map(x => x.innerText.trim()).join(' · ')));
  await p.click('#es-body [data-h="nieweg"][data-v="beinpresse_neu__2030"]'); await p.waitForTimeout(60);
  P.ok('… Zurücknehmen geht auch bei der unbekannten', gleich((await gespeichert(p)).E.nie, ['rudern_brust_weit', 'brustpresse_zukunft']));
  await P.ende(o.browser, o.fehler);
});
