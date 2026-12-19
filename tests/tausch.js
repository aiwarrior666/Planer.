// Austauschen mit Vorschlägen, Ausstattung und Startgewicht (Nacht 12./13.12., P3). Seine 15 Übungen und drei Einheiten kommen aus tests/start-gym.json (bis v302 der Block start-gym, sein Ja),
// die Einheiten der letzten Wochen sind ausgedacht. Abnahme nach dem Bauplan: drei Vorschläge (seine trainierte zuerst), „Nur heute“ und „Auch im Plan“, Ausstattung und
// „Nie vorschlagen“, Startgewicht (Bankdrücken 80 × 8 → Bankdrücken Kurzhantel 24 kg × 12; nur dieselbe Bewegung mit anderem freiem Gewicht, Prüfrunde), Austauschen im Blatt
// „Einheit im Plan“, normE, Neuladen und Einlesen.
const fs = require('fs'), path = require('path');
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, einstSeite, blaetterZu } = require('./lib');
const { beispiel } = require('./daten');

const HTML = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const START = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'start-gym.json'), 'utf8'));   // seine drei Pläne mit 15 Übungen (bis v302 als Block start-gym in index.html)
const BLOCK = (HTML.match(/<script type="text\/plain" id="katalog"[^>]*>([\s\S]*?)<\/script>/) || [])[1] || '';
/* Katalog nach Namen: Gerät und Kennung */
const KAT = {}; BLOCK.split('\n').map(z => z.trim()).filter(z => z && z[0] !== '#').forEach(z => { const f = z.split('|'); KAT[f[1]] = { id: f[0], ger: f[6] }; });
const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));

/* Seine Pläne; in Torso A trägt Schräge Brustpresse den Supersatz mit Rudern und Rudern den Dropsatz (beides muss „Auch im Plan“ überstehen) */
function daten() {
  const K = JSON.parse(JSON.stringify(START)); K.live = null; K.meta = {};
  const a = K.plans.app1.items; a[1].su = 1; a[2].dr = 1;
  const W = { ap1: 40, ap2: 140, ap3: 0, ap4: 35, ap5: 25, ap6: 16, ap7: 80, ap8: 0, ap9: 60, ap10: 50, ap11: 45, ap12: 55, ap13: 60, ap14: 80, ap15: 50 }, P = ['app1', 'app2', 'app3'];
  for (let j = 12; j >= 1; j--) {
    const d = tag(j * 2), p = P[(12 - j) % 3];
    K.log[d] = {}; K.plans[p].items.forEach(it => { const w = W[it.id]; K.log[d][it.id] = it.id === 'ap10' ? [[w, 10], [w, 9], [[37.5, 30, 35, 25][j % 4], 10]] : [[w, 10], [w, 9], [w, 8]]; });   // N1: der Dropsatz von Rudern schwankt, die Hauptsätze nicht: Zählte er mit, änderten sich Ø, Kraft und Satzfarben
    K.meta[d] = { plan: p, dur: 3600 };
  }
  return { S: { routines: [], running: null }, LY: {}, K };
}

lauf(async () => {
  const P = pruefer('Austauschen');
  const neu = async () => { const o = await oeffnen({ daten: daten() }); return { o, p: o.page }; };
  let { o, p } = await neu();
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(120); };
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return d.open && !d.classList.contains('zu'); }, sel);
  /* Zeile = Name und rechts das Gewicht; die zweite Zeile „Muskel · Gerät“ (N2) prüft tests/katalog.js */
  const zeilen = () => p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]')].map(b => [b.querySelector('.l>span'), b.querySelector('b.dim')].filter(Boolean).map(e => e.textContent.trim()).join(' ')));
  const namen = () => p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]')].map(b => b.querySelector('.l>span').textContent));
  const starte = async einheit => { await kraft(); await p.click('#v-training [data-k="start"][aria-label^="' + einheit + '"]'); await p.waitForTimeout(300); };
  const tausche = async i => { await p.click('#l-tabs [data-la="tab"][data-i="' + i + '"]'); await p.click('#l-items [data-la="menu"]'); await p.click('#l-items .lx-pm [data-la="tausch"]'); await p.waitForTimeout(150); };
  const verwerfen = async () => { await p.evaluate(() => { const u = document.querySelector('#uwsheet'); if (u.open) u.close(); }); await p.click('#l-del'); await p.click('#l-del'); await p.waitForTimeout(150); };
  const st0 = await gespeichert(p), plan0 = JSON.stringify(st0.K.plans), ex0 = Object.keys(st0.K.ex).length;
  /* N1: was frühere Tage über Rudern zeigen: Blatt Kraft (wenn es die Kachel gibt), im Blatt der Übung Kacheln und Graph, dann jeder Monat mit Kraft, Ø, Satzfarben und Rekord */
  const tageA0 = Object.keys(st0.K.meta).filter(d => st0.K.meta[d].plan === 'app1').sort();
  const rudernBild = async () => {
    const out = []; await kraft();
    if (await p.$('#v-training [data-k="eb"][data-v="kraft"]')) { await p.click('#v-training [data-k="eb"][data-v="kraft"]'); await p.waitForTimeout(150); out.push(await p.evaluate(() => document.querySelector('#ansheet').innerHTML)); await kraft(); }
    await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(40);
    if (!(await p.$('#osheet [data-k="ex"][data-id="ap10"]'))) { await p.click('#osheet [data-fold="uebungenAlt"]'); await p.waitForTimeout(40); }   // in keinem Plan: unter „Weitere Übungen“
    await p.click('#osheet [data-k="ex"][data-id="ap10"]'); await p.waitForTimeout(150);
    out.push(await p.evaluate(() => document.querySelector('#x-stats').innerHTML));
    out.push(await p.evaluate(() => document.querySelector('#x-recap').innerHTML));   // seit 17.12. alle Einheiten untereinander (vorher Monat für Monat geblättert)
    await blaetterZu(p); return out;
  };
  const bild0 = await rudernBild();

  /* 1. Training Torso A, „Rudern mit Brustauflage weit“ → Austauschen: drei Vorschläge, seine trainierte T-Bar zuerst mit dem letzten Gewicht */
  await starte('Torso A'); await tausche(2);
  P.ok('Austauschen: Titel, darunter die alte Übung; die Tastatur bleibt zu, Muskeln und Gerät treten zurück', await offen('#uwsheet') && (await text(p, '#uw-title')) === 'Austauschen' && (await text(p, '#uw-sub')) === 'Rudern mit Brustauflage weit' &&
    await p.evaluate(() => document.activeElement.id !== 'uw-q' && document.querySelector('#uw-fz').hidden && !document.querySelector('#uw-q').hidden), await text(p, '#uw-sub'));
  const z1 = await zeilen();
  P.ok('genau drei Vorschläge unter „Vorschläge“, seine trainierte „T-Bar Rudern mit Brustauflage weit“ zuerst mit dem letzten Gewicht', (await text(p, '#uw-list h2.sec')) === 'Vorschläge' && z1.length === 3 && z1[0] === 'T-Bar Rudern mit Brustauflage weit 50 kg', z1.join(' · '));
  P.ok('danach die Ersatzliste des Katalogs in ihrer Reihenfolge (Kabel weit, Kurzhantel mit Brustauflage)', z1[1] === 'Rudern Kabel sitzend weit' && z1[2] === 'Rudern Kurzhantel mit Brustauflage', z1.join(' · '));
  const mehr = await text(p, '#uw-list [data-uw="alle"]'), nM = +mehr.replace(/\D/g, '');
  P.ok('darunter „Alle ähnlichen n“ und leise „„Rudern mit Brustauflage weit“ nie vorschlagen“', /^Alle ähnlichen \d+$/.test(mehr) && nM > 3 && (await text(p, '#uw-list .uw-nie')) === '„Rudern mit Brustauflage weit“ nie vorschlagen', mehr + ' # ' + await text(p, '#uw-list .uw-nie'));
  await p.click('#uw-list [data-uw="alle"]'); await p.waitForTimeout(80);
  const alle = await namen();
  P.ok('„Alle ähnlichen“: der ganze Vorrat, ohne die Übungen der Einheit und ohne Zeitübungen, alle aus dem Muster Rudern', alle.length === nM && !alle.some(n => ['Schräge Brustpresse', 'Rudern von oben mit Brustauflage', 'Butterfly weit', 'Klimmzüge weit mit Obergriff', 'Rudern mit Brustauflage weit'].includes(n)) && alle.every(n => /rudern|row/i.test(n) || KAT[n]), alle.join(' · '));

  /* 2. „Nur heute“ und „Auch im Plan“ */
  await p.click('#uw-list [data-uw="ex"][data-id="ap15"]'); await p.waitForTimeout(80);
  P.ok('Tipp auf einen Vorschlag wählt nur: Haken, unten „Nur heute“ und „Auch im Plan“, das Blatt bleibt offen', await offen('#uwsheet') && !!(await p.$('#uw-list [data-uw="ex"][data-id="ap15"][aria-current="true"] .uw-hk')) &&
    (await text(p, '#uw-fuss button:not([hidden])')) === 'Nur heute | Auch im Plan', await text(p, '#uw-fuss button:not([hidden])'));
  await p.click('#uw-heute'); await p.waitForTimeout(150);
  let st = await gespeichert(p);
  P.ok('„Nur heute“: T-Bar an Platz drei im Training, mit Sätzen vom letzten Mal; die Pläne bleiben, wie sie waren', !(await offen('#uwsheet')) && st.K.live.items[2].id === 'ap15' && st.K.live.items[2].sets.length === 3 && st.K.live.items[2].dr === 1 &&
    st.K.live.items.map(x => x.id).join() === 'ap8,ap9,ap15,ap11,ap12' && JSON.stringify(st.K.plans) === plan0 && st.K.live.items[2].sets[0].w !== '', JSON.stringify(st.K.live.items[2]));
  await tausche(2);
  P.ok('noch einmal: T-Bar steht nicht im Plan, darum übernimmt ein Tipp sofort (kein „Auch im Plan“)', (await text(p, '#uw-sub')) === 'T-Bar Rudern mit Brustauflage weit' && await p.evaluate(() => document.querySelector('#uw-fuss').hidden));
  await verwerfen();
  /* Prüfrunde 2: Mit Haken bleibt das Gewicht rechts neben ihm (kurzer Name, sonst rückte es in die Zeilenmitte) */
  await starte('Torso A'); await tausche(1);
  await p.click('#uw-list [data-uw="ex"]:has(.l>span:text-is("Bankdrücken"))'); await p.waitForTimeout(80);
  const lage = await p.evaluate(() => { const b = document.querySelector('#uw-list [aria-current="true"]'), r = x => b.querySelector(x).getBoundingClientRect();
    return b ? { text: [b.querySelector('.l>span'), b.querySelector('b.dim')].filter(Boolean).map(e => e.textContent.trim()).join(' '), luecke: Math.round(r('.uw-hk').left - r('b.dim').right), rechts: Math.round(b.getBoundingClientRect().right - r('b.dim').right) } : null; });
  P.ok('gewählte Zeile „Bankdrücken 80 kg“: das Gewicht steht rechts, 12 px vor dem Haken', !!lage && lage.text === 'Bankdrücken 80 kg' && lage.luecke === 12 && lage.rechts < 50, JSON.stringify(lage));
  await verwerfen();
  const tageA = Object.keys(st.K.meta).filter(d => st.K.meta[d].plan === 'app1');
  await starte('Torso A'); await tausche(2);
  await p.click('#uw-list [data-uw="kat"]:has-text("Rudern Kabel sitzend weit")'); await p.waitForTimeout(80);
  st = await gespeichert(p);
  P.ok('eine Katalogübung gewählt: noch keine neue Übung angelegt', Object.keys(st.K.ex).filter(k => st.K.ex[k]).length === ex0 && !!(await p.$('#uw-list [data-uw="kat"][aria-current="true"]')));
  await p.click('#uw-plan'); await p.waitForTimeout(150);
  st = await gespeichert(p);
  const nid = st.K.live.items[2].id, nx = st.K.ex[nid] || {}, ia = st.K.plans.app1.items, i0 = JSON.parse(plan0).app1.items;
  P.ok('„Auch im Plan“: angelegt mit Katalog, im Training an Platz drei', nx.n === 'Rudern Kabel sitzend weit' && nx.c === 'rudern_kabel_weit' && st.K.live.items.map(x => x.id).join() === ['ap8', 'ap9', nid, 'ap11', 'ap12'].join(), JSON.stringify(nx));
  P.ok('… im Plan dieselbe Stelle, dieselben Sätze, Dropsatz bleibt, der Supersatz davor auch; die anderen in ihrer Reihenfolge', ia.length === i0.length && gleich(ia[2], { id: nid, sets: 3, dr: 1 }) && gleich(ia[1], i0[1]) &&
    ia.filter((x, j) => j !== 2).map(x => x.id).join() === i0.filter((x, j) => j !== 2).map(x => x.id).join(), JSON.stringify(ia));
  const pl0 = JSON.parse(plan0);
  P.ok('… die anderen Einheiten bleiben unberührt', gleich(st.K.plans.app2, pl0.app2) && gleich(st.K.plans.app3, pl0.app3));
  P.ok('Startgewicht: Kabel-Ziel ohne Bezug am Kabel → leere Sätze (nichts geraten)', st.K.live.items[2].sets.every(s => s.w === '' && s.r === ''), JSON.stringify(st.K.live.items[2].sets));
  /* Risiko aus dem Bauplan (P3 belegt, N1 behoben): kDrop las den Dropsatz vergangener Tage aus dem Plan von heute. Nach „Auch im Plan“ steht Rudern in keinem Plan mehr; damit sein
     Dropsatz an den Torso-A-Tagen einer bleibt, steht er dort jetzt am Tag (meta[tag].dr). Einträge und Plan-Kennung bleiben, die anderen Tage bekommen nichts. */
  P.ok('behoben: Rudern steht in keinem Plan mehr, seine Torso-A-Tage behalten Einträge und Plan-Kennung und tragen den Dropsatz selbst (dr: Rudern); andere Tage nichts',
    tageA.length === 4 && tageA.every(d => st.K.log[d].ap10 && st.K.log[d].ap10.length === 3 && st.K.meta[d].plan === 'app1' && gleich(st.K.meta[d].dr, ['ap10'])) &&
    Object.keys(st.K.meta).filter(d => tageA.indexOf(d) < 0).every(d => !('dr' in st.K.meta[d])) && !Object.values(st.K.plans).some(pl => pl && pl.items.some(x => x.id === 'ap10')), JSON.stringify(tageA.map(d => st.K.meta[d])));
  await verwerfen();
  const bild1 = await rudernBild();
  P.ok('… Kraft, Ø, Satzfarben und Rekorde von Rudern an früheren Tagen exakt wie vorher (Blatt Kraft, Blatt der Übung je Monat)', bild1.length === bild0.length && bild1.every((x, i) => x === bild0[i]),
    bild1.map((x, i) => x === bild0[i] ? '=' : '≠ ' + i).join(' '));
  P.ok('keine Fehler (Vorschläge, Nur heute, Auch im Plan)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 3. Ausstattung und „Nie vorschlagen“ (frische Daten: Rudern steht wieder in Torso A) */
  ({ o, p } = await neu());
  await einstSeite(p, 'gym');
  P.ok('Einstellungen → Gym: Zeile „Ausstattung“ mit „Alle“', /^Ausstattung Alle$/.test(await text(p, '#es-body [data-v="gger"]')), await text(p, '#es-body [data-v="gger"]'));
  await einstSeite(p, 'gger');
  P.ok('Ausstattung: neun Geräte, alle an, Körpergewicht nicht zum Abwählen; kein „Nie vorschlagen“, solange nichts ausgeschlossen ist', (await text(p, '#es-title')) === 'Ausstattung' && (await text(p, '#es-zur')) === 'Gym' &&
    (await p.$$('#es-body [data-h="ger"][aria-pressed="true"]')).length === 9 && !(await p.$('#es-body [data-h="ger"][data-v="koerper"]')) && !(await p.$('#es-body [data-v="gnie"]')));
  await p.click('#es-body [data-h="ger"][data-v="kabel"]'); await p.waitForTimeout(60);
  st = await gespeichert(p);
  P.ok('Kabelzug aus: gespeichert ohne kabel, Körpergewicht steht mit drin', gleich(st.E.ger, ['langhantel', 'kurzhantel', 'maschine', 'smith', 'sz', 'kettlebell', 'band', 'koerper', 'sonst']) && (await p.$$('#es-body [data-h="ger"][aria-pressed="true"]')).length === 8, JSON.stringify(st.E.ger));
  await p.click('#es-zur'); await p.waitForTimeout(60);
  P.ok('zurück zu Gym: „Ausstattung 8 von 9“', (await text(p, '#es-title')) === 'Gym' && (await text(p, '#es-body [data-v="gger"]')) === 'Ausstattung 8 von 9', await text(p, '#es-body [data-v="gger"]'));
  await starte('Torso A'); await tausche(2); await p.click('#uw-list [data-uw="alle"]'); await p.waitForTimeout(80);
  const ohneK = await namen();
  P.ok('ohne Kabelzug: kein Vorschlag am Kabel, auch nicht unter „Alle ähnlichen“', ohneK.length > 3 && !ohneK.some(n => KAT[n] && KAT[n].ger === 'kabel') && alle.some(n => KAT[n] && KAT[n].ger === 'kabel'), ohneK.join(' · '));
  const z3 = await zeilen();
  P.ok('… dafür rückt die Ersatzliste nach (Kurzhantel mit Brustauflage, Rudern Langhantel)', z3[1] === 'Rudern Kurzhantel mit Brustauflage' && z3[2] === 'Rudern Langhantel', z3.join(' · '));
  await p.click('#uw-list .uw-nie'); await p.waitForTimeout(60);
  st = await gespeichert(p);
  P.ok('„nie vorschlagen“ getippt: gespeichert, die Zeile trägt den Haken', gleich(st.E.nie, ['rudern_brust_weit']) && (await text(p, '#uw-list .uw-nie')) === '„Rudern mit Brustauflage weit“ wird nie vorgeschlagen' && !!(await p.$('#uw-list .uw-nie[aria-pressed="true"] .uw-hk')));
  await p.click('#uw-list .uw-nie'); await p.waitForTimeout(60);
  P.ok('noch einmal getippt: zurückgenommen (kein Eintrag mehr)', !('nie' in (await gespeichert(p)).E) && (await text(p, '#uw-list .uw-nie')) === '„Rudern mit Brustauflage weit“ nie vorschlagen');
  await p.click('#uw-list .uw-nie'); await p.waitForTimeout(60);
  await verwerfen();
  await starte('Torso B'); await tausche(2);
  P.ok('Torso B: T-Bar austauschen → seine Übung „Rudern mit Brustauflage weit“ (Ersatzliste, trainiert) wird nie vorgeschlagen, auch nicht unter „Alle ähnlichen“', (await text(p, '#uw-sub')) === 'T-Bar Rudern mit Brustauflage weit' &&
    await (async () => { const a = await namen(); if (await p.$('#uw-list [data-uw="alle"]')) { await p.click('#uw-list [data-uw="alle"]'); await p.waitForTimeout(60); } const b = await namen(); return a.length === 3 && !a.concat(b).includes('Rudern mit Brustauflage weit'); })(), (await namen()).join(' · '));
  await verwerfen();
  await einstSeite(p, 'gger');
  P.ok('Ausstattung: jetzt mit „Nie vorschlagen 1“', (await text(p, '#es-body [data-v="gnie"]')) === 'Nie vorschlagen 1', await text(p, '#es-body [data-v="gnie"]'));
  await p.click('#es-body [data-v="gnie"]'); await p.waitForTimeout(60);
  P.ok('Nie vorschlagen: eine Zeile mit dem Namen und „Zurücknehmen“, zurück heißt „Ausstattung“', (await text(p, '#es-title')) === 'Nie vorschlagen' && (await text(p, '#es-zur')) === 'Ausstattung' && (await text(p, '#es-body [data-h="nieweg"]')) === 'Rudern mit Brustauflage weit Zurücknehmen', await text(p, '#es-body [data-h="nieweg"]'));
  await p.click('#es-body [data-h="nieweg"]'); await p.waitForTimeout(80);
  P.ok('Zurücknehmen: gelöscht, die Seite führt zurück zur Ausstattung, dort keine Zeile mehr', !('nie' in (await gespeichert(p)).E) && (await text(p, '#es-title')) === 'Ausstattung' && !(await p.$('#es-body [data-v="gnie"]')));
  await starte('Torso B'); await tausche(2);
  P.ok('… und wird wieder vorgeschlagen, als seine trainierte zuerst', (await zeilen())[0] === 'Rudern mit Brustauflage weit 50 kg', (await zeilen()).join(' · '));
  await verwerfen();
  /* mindestens ein Gerät bleibt an; alle an = nichts gespeichert */
  await einstSeite(p, 'gger');
  for (const g of ['langhantel', 'kurzhantel', 'maschine', 'smith', 'sz', 'kettlebell', 'band']) await p.click('#es-body [data-h="ger"][data-v="' + g + '"]');
  await p.waitForTimeout(60);
  P.ok('sieben weitere abgewählt: nur Sonstiges (und Körpergewicht) bleibt', gleich((await gespeichert(p)).E.ger, ['koerper', 'sonst']) && (await text(p, '#es-body [data-h="ger"][aria-pressed="true"]')) === 'Sonstiges', JSON.stringify((await gespeichert(p)).E.ger));
  await p.click('#es-body [data-h="ger"][data-v="sonst"]', { force: true }); await p.waitForTimeout(60);   // force: Playwright tippt aria-disabled sonst nicht an, er am iPhone schon
  const gesperrt = () => p.$$eval('#es-body [data-h="ger"][aria-disabled="true"]', l => l.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + ':' + (+getComputedStyle(b).opacity).toFixed(2)));
  P.ok('das letzte Gerät lässt sich nicht abwählen und steht sichtbar gesperrt da (Prüfrunde 2: im Browser sonst keine Rückmeldung)', gleich((await gespeichert(p)).E.ger, ['koerper', 'sonst']) && gleich(await gesperrt(), ['Sonstiges*:0.60']), JSON.stringify(await gesperrt()));
  await p.click('#es-body [data-h="ger"][data-v="langhantel"]'); await p.waitForTimeout(60);
  P.ok('… ein zweites dazu: keins mehr gesperrt', gleich(await gesperrt(), []), JSON.stringify(await gesperrt()));
  for (const g of ['kurzhantel', 'maschine', 'kabel', 'smith', 'sz', 'kettlebell', 'band']) await p.click('#es-body [data-h="ger"][data-v="' + g + '"]');
  await p.waitForTimeout(60);
  P.ok('alle wieder an: E.ger fehlt (dasselbe wie nie eingestellt)', !('ger' in (await gespeichert(p)).E) && (await p.$$('#es-body [data-h="ger"][aria-pressed="true"]')).length === 9);
  P.ok('Ausstattung heißt wie Gerätfilter und Blatt der Übung (Prüfrunde 2: Kurzhantel, Maschine, Band)', (await p.$$eval('#es-body [data-h="ger"]', l => l.map(b => b.textContent).join(' · '))) === 'Langhantel · Kurzhantel · Maschine · Kabelzug · Multipresse · SZ-Stange · Kettlebell · Band · Sonstiges');

  /* 5. Austauschen im Blatt „Einheit im Plan“: dieselbe Stelle, daneben() schützt */
  await kraft(); await p.click('#v-training [data-k="plan"][data-id="app1"]'); await p.waitForTimeout(150);
  await p.click('#p-items .prow[data-i="2"] [data-pa="menu"]'); await p.click('#p-items [data-pa="tausch"]'); await p.waitForTimeout(150);
  P.ok('Plan: „…“ → Austauschen öffnet dasselbe Blatt mit Vorschlägen (ohne „Nur heute“)', await offen('#uwsheet') && (await text(p, '#uw-sub')) === 'Rudern mit Brustauflage weit' && (await zeilen())[0] === 'T-Bar Rudern mit Brustauflage weit 50 kg' && await p.evaluate(() => document.querySelector('#uw-fuss').hidden));
  await p.click('#uw-list [data-uw="ex"][data-id="ap15"]'); await p.waitForTimeout(150);
  const reihe = await p.$$eval('#p-items .prow', l => l.map(r => r.querySelector('b').firstChild.textContent + (r.querySelector('b small') ? ' [' + r.querySelector('b small').textContent + ']' : '')).join(' | '));
  P.ok('Tipp ersetzt an derselben Stelle, Dropsatz bleibt, noch nicht gespeichert', !(await offen('#uwsheet')) && reihe.split(' | ')[2] === 'T-Bar Rudern mit Brustauflage weit [Dropsatz]' && reihe.split(' | ').length === 5 && JSON.stringify((await gespeichert(p)).K.plans) === plan0, reihe);
  await p.mouse.click(195, 6); await p.waitForTimeout(120);
  P.ok('Tipp daneben: Das Blatt bleibt und sagt „Noch nicht gespeichert“', await offen('#psheet') && (await text(p, '#p-err')).indexOf('Noch nicht gespeichert') === 0, await text(p, '#p-err'));
  await p.click('#p-save'); await p.waitForTimeout(150);
  st = await gespeichert(p);
  P.ok('Speichern: T-Bar an Platz drei mit drei Sätzen und Dropsatz', gleich(st.K.plans.app1.items[2], { id: 'ap15', sets: 3, dr: 1 }) && st.K.plans.app1.items.map(x => x.id).join() === ['ap8', 'ap9', 'ap15', 'ap11', 'ap12'].join(), JSON.stringify(st.K.plans.app1.items));
  P.ok('keine Fehler (Austauschen)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 4. Startgewicht ohne Verlauf */
  const K4 = (bw, alt) => ({ S: { routines: [], running: null }, LY: {}, K: { ex: { b: Object.assign({ n: 'Bankdrücken' }, bw ? { bw: 1 } : {}) }, meta: {}, live: null, plans: { p: { n: 'Brust', items: [{ id: 'b', sets: 3 }], o: 1 } },
    log: { [tag(alt + 30)]: { b: [[90, 8]] }, [tag(alt + 9)]: { b: [[80, 8], [75, 9]] }, [tag(alt + 5)]: { b: [[77.5, 8], [72.5, 8]] }, [tag(alt + 2)]: { b: [[75, 9], [70, 10]] } } } });
  const start = async (d, namen) => {
    const q = await oeffnen({ daten: d }), pg = q.page, out = {};
    await bereich(pg, 'training'); if (await pg.$('#v-training .subtabs [data-v="kraft"]')) await pg.click('#v-training .subtabs [data-v="kraft"]');
    await pg.click('#v-training [data-k="start"]'); await pg.waitForTimeout(300);
    for (const n of namen) {
      await pg.click('#l-tabs [data-la="addx"]'); await pg.waitForTimeout(120); await pg.fill('#uw-q', n); await pg.press('#uw-q', 'Enter'); await pg.waitForTimeout(150);
      const s = await gespeichert(pg), it = s.K.live.items.find(x => s.K.ex[x.id] && s.K.ex[x.id].n === n);
      out[n] = it ? it.sets.map(x => x.w + '×' + x.r + (x.eg ? ' ' + x.eg : '')).join(' ') : '?';
      out[n + ':emp'] = await text(pg, '#l-emp'); out[n + ':note'] = await text(pg, '#l-items > div > p.note, #l-items p.note');
    }
    out.fehler = q.fehler; await q.browser.close(); return out;
  };
  const s1 = await start(K4(false, 0), ['Bankdrücken Kurzhantel', 'Brustpresse', 'Kniebeuge', 'Schrägbankdrücken']);
  P.ok('Bankdrücken 80 × 8 → Bankdrücken Kurzhantel: 24 kg × 12 in jedem Satz (Grund „start:“ mit dem Bezug); die Einheit vor den letzten drei zählt nicht', s1['Bankdrücken Kurzhantel'] === '24×12 start:b 24×12 start:b 24×12 start:b', s1['Bankdrücken Kurzhantel']);
  /* Prüfrunde 2: woher das Startgewicht kommt, steht nicht offen darunter (v158 nur Zahlen; Warum auf Tipp kommt mit P5), der Bezug bleibt im Grund am Satz */
  P.ok('… und steht als Empfehlung da, nur die Zahl; darunter der Hinweis wie bisher', s1['Bankdrücken Kurzhantel:emp'] === 'Empfehlung 24 kg × 12' && s1['Bankdrücken Kurzhantel:note'] === 'Noch keine frühere Einheit mit dieser Übung. Ab dem nächsten Mal stehen hier die letzten Werte.', s1['Bankdrücken Kurzhantel:emp'] + ' # ' + s1['Bankdrücken Kurzhantel:note']);
  P.ok('Maschine als Ziel ohne Bezug an einer Maschine: leere Sätze, der Hinweis wie bisher', s1['Brustpresse'] === '× × ×' && s1['Brustpresse:note'] === 'Noch keine frühere Einheit mit dieser Übung. Ab dem nächsten Mal stehen hier die letzten Werte.', s1['Brustpresse'] + ' # ' + s1['Brustpresse:note']);
  P.ok('anderes Muster (Kniebeuge): kein Bezug, leere Sätze', s1['Kniebeuge'] === '× × ×', s1['Kniebeuge']);
  P.ok('verwandt, aber eine andere Bewegung (Bankdrücken → Schrägbankdrücken): keine Vorgabe', s1['Schrägbankdrücken'] === '× × ×', s1['Schrägbankdrücken']);
  const s2 = await start(K4(true, 0), ['Bankdrücken Kurzhantel']);
  P.ok('Bezug mit eigenem Körper (bw): keine Vorgabe', s2['Bankdrücken Kurzhantel'] === '× × ×', s2['Bankdrücken Kurzhantel']);
  const s3 = await start(K4(false, 89), ['Bankdrücken Kurzhantel']);
  P.ok('Bezug zuletzt vor mehr als 90 Tagen trainiert: keine Vorgabe', s3['Bankdrücken Kurzhantel'] === '× × ×', s3['Bankdrücken Kurzhantel']);
  /* Prüfrunde P3: Verwandt genügt nicht, nur dieselbe Bewegung mit einem anderen freien Gewicht, und nur zum gleich schweren oder leichteren Gerät */
  const K5 = (n, sets) => ({ S: { routines: [], running: null }, LY: {}, K: { ex: { b: { n } }, meta: {}, live: null, plans: { p: { n: 'X', items: [{ id: 'b', sets: 3 }], o: 1 } }, log: { [tag(2)]: { b: sets } } } });
  const h1 = await start(K5('Hip Thrust', [[200, 10], [200, 9]]), ['Kreuzheben', 'Hip Thrust Multipresse']);
  P.ok('Hip Thrust 200 × 10 → Kreuzheben: keine Vorgabe (gleiches Muster und Hauptmuskel, aber eine andere Bewegung)', h1['Kreuzheben'] === '× × ×', h1['Kreuzheben']);
  P.ok('… → Hip Thrust Multipresse: 150 kg × 12 (dieselbe Bewegung, Faktor 0,95)', h1['Hip Thrust Multipresse'] === '150×12 start:b 150×12 start:b 150×12 start:b', h1['Hip Thrust Multipresse']);
  const h2 = await start(K5('Beinpresse', [[200, 10]]), ['Hackenschmidt', 'Pendelkniebeuge']);
  P.ok('Beinpresse → Hackenschmidt, Pendelkniebeuge: keine Vorgabe (Maschine zu einer anderen Maschine nie)', h2['Hackenschmidt'] === '× × ×' && h2['Pendelkniebeuge'] === '× × ×', h2['Hackenschmidt'] + ' # ' + h2['Pendelkniebeuge']);
  const h3 = await start(K5('Kniebeuge', [[100, 8]]), ['Frontkniebeuge', 'Kniebeuge mit Pause', 'Kniebeuge Multipresse']);
  P.ok('Kniebeuge 100 × 8 → Frontkniebeuge, Kniebeuge mit Pause: keine Vorgabe; → Kniebeuge Multipresse: 70 kg × 12', h3['Frontkniebeuge'] === '× × ×' && h3['Kniebeuge mit Pause'] === '× × ×' && h3['Kniebeuge Multipresse'] === '70×12 start:b 70×12 start:b 70×12 start:b', JSON.stringify(h3));
  const h4 = await start(K5('Bankdrücken Kurzhantel', [[30, 10]]), ['Bankdrücken']);
  P.ok('Bankdrücken Kurzhantel → Bankdrücken (schwereres Gerät): keine Vorgabe', h4['Bankdrücken'] === '× × ×', h4['Bankdrücken']);
  const d5 = K4(false, 0); d5.K.ex.m = { n: 'Bankdrücken Multipresse' }; d5.K.log[tag(3)] = { m: [[60, 8]] };
  const h5 = await start(d5, ['Bankdrücken Kurzhantel']);
  P.ok('zwei Bezüge (Bankdrücken 24 kg, Bankdrücken Multipresse 60 × 8 → 18 kg): der leichtere gilt (Grund „start:m“)', h5['Bankdrücken Kurzhantel'] === '18×12 start:m 18×12 start:m 18×12 start:m', h5['Bankdrücken Kurzhantel']);
  const fS = [s1, s2, s3, h1, h2, h3, h4, h5].reduce((a, s) => a.concat(s.fehler), []);
  P.ok('keine Fehler (Startgewicht)', !fS.length, fS.join());

  /* Prüfrunde P3, ohne Katalog: derselbe Name ohne Gerätewort steht für sie (Schulterdrücken → Schulterdrücken Kurzhantel …); ohne erkennbaren Muskel keine Vorschläge (alles
     aus „Sonstige“ wäre beliebig), dann die normale Liste wie in „Übung wählen“ */
  const d7 = { S: { routines: [], running: null }, LY: {}, K: { ex: { a: { n: 'Schulterdrücken' }, b: { n: 'Meine Spezialübung' }, c: { n: 'Face Pulls' }, e: { n: 'Seitheben Kurzhantel' }, f: { n: 'Frontheben Kurzhantel' } }, meta: {}, live: null,
    plans: { p: { n: 'Schulter', items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 3 }, { id: 'c', sets: 3 }, { id: 'e', sets: 3 }], o: 1 } }, log: { [tag(2)]: { a: [[40, 10]], b: [[20, 10]], c: [[30, 12]], e: [[12, 12]], f: [[10, 12]] } } } };   // Frontheben steht in keinem Plan: Bis zur Prüfrunde schlug „Sonstige“ ihn für die Spezialübung vor
  ({ o, p } = await (async () => { const q = await oeffnen({ daten: d7 }); return { o: q, p: q.page }; })());
  await starte('Schulter'); await tausche(0);
  const z7 = await namen();
  P.ok('„Schulterdrücken“ ohne Katalog: drei Vorschläge, alle Schulterdrücken mit einem Gerät; seine trainierten Seitheben, Frontheben und Face Pulls (andere Bewegung) nicht', (await text(p, '#uw-sub')) === 'Schulterdrücken' &&
    (await text(p, '#uw-list h2.sec')) === 'Vorschläge' && z7.length === 3 && z7.every(n => /^Schulterdrücken \S/.test(n)) && !(await p.$('#uw-list .uw-nie')), z7.join(' · '));
  await p.evaluate(() => document.querySelector('#uwsheet').close()); await p.waitForTimeout(100);
  await tausche(1);
  P.ok('„Meine Spezialübung“ (kein Katalog, kein Muskel): keine Vorschläge, die normale Liste mit Muskeln, Gerät und Tastatur', (await text(p, '#uw-sub')) === 'Meine Spezialübung' && (await text(p, '#uw-list h2.sec')) === 'Deine Übungen | Katalog' &&
    await p.evaluate(() => !document.querySelector('#uw-fz').hidden && document.activeElement.id === 'uw-q'), await text(p, '#uw-list h2.sec'));
  P.ok('keine Fehler (ohne Katalog)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 6. normE, Neuladen und Einlesen; eine alte Sicherung ohne die neuen Felder lädt tief gleich */
  const d6 = daten(); d6.E = { ger: ['kabel', 'xyz', 'langhantel', 'kabel'], nie: ['rudern_lh', 'rudern_lh', 'Böse Kennung', 5, 'tbar'] };
  const o6 = await oeffnen({ daten: d6 }), q = o6.page;
  await bereich(q, 'training'); if (await q.$('#v-training .subtabs [data-v="kraft"]')) await q.click('#v-training .subtabs [data-v="kraft"]');
  await einstSeite(q, 'gym');
  P.ok('normE: unbekannte Geräte und Doppelte fallen weg (Ausstattung 2 von 9)', (await text(q, '#es-body [data-v="gger"]')) === 'Ausstattung 2 von 9', await text(q, '#es-body [data-v="gger"]'));
  await einstSeite(q, 'gger'); await q.click('#es-body [data-h="ger"][data-v="kurzhantel"]'); await q.waitForTimeout(60);
  let e6 = (await gespeichert(q)).E;
  P.ok('… gespeichert in fester Reihenfolge mit Körpergewicht; „Nie vorschlagen“ ohne Doppelte und ohne falsche Kennungen', gleich(e6.ger, ['langhantel', 'kurzhantel', 'kabel', 'koerper']) && gleich(e6.nie, ['rudern_lh', 'tbar']), JSON.stringify(e6));
  await q.reload(); await q.waitForTimeout(300);
  P.ok('Neuladen: beide Felder bleiben', gleich((await gespeichert(q)).E.ger, e6.ger) && gleich((await gespeichert(q)).E.nie, e6.nie));
  const einlesen = async datei => { await blaetterZu(q); await q.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(datei)) }); await q.waitForTimeout(400); };
  await einlesen({ app: 'takt', v: 1, E: { ger: [], nie: [] } });
  e6 = (await gespeichert(q)).E;
  P.ok('Einlesen: leere Listen = keine Angabe (beide Felder fehlen)', !('ger' in e6) && !('nie' in e6), JSON.stringify(e6));
  await einlesen({ app: 'takt', v: 1, E: { ger: ['koerper'], nie: ['face_pulls'] } });
  e6 = (await gespeichert(q)).E;
  P.ok('Einlesen: nur Körpergewicht = alle; „Nie vorschlagen“ kommt an', !('ger' in e6) && gleich(e6.nie, ['face_pulls']), JSON.stringify(e6));
  await einlesen({ app: 'takt', v: 1, E: { ger: ['sz', 'band'] } });
  e6 = (await gespeichert(q)).E;
  P.ok('Einlesen: Ausstattung aus der Datei', gleich(e6.ger, ['sz', 'band', 'koerper']), JSON.stringify(e6));
  P.ok('keine Fehler (normE, Einlesen)', !o6.fehler.length, o6.fehler.join());
  await o6.browser.close();
  /* alte Daten ohne die neuen Felder: Gespeichertes (wie auf seinem Handy) lädt und speichert tief gleich (nichts kommt dazu, nichts fällt weg); eine alte Sicherung, in eine leere App
     eingelesen, bringt K und E genauso mit */
  const alt = daten(); alt.E = { hapt: 0, wdh: 1015, pz: 90 };
  const altE = Object.assign({ aus: {}, weg: {} }, alt.E), altK = Object.assign({ aus: {}, uhr: {} }, alt.K);   // die leeren aus, weg und uhr legen normE und normK seit jeher an
  const o7 = await oeffnen({ daten: JSON.parse(JSON.stringify(alt)) }), r = o7.page;
  await einstSeite(r, 'gger'); await r.click('#es-body [data-h="ger"][data-v="kabel"]'); await r.click('#es-body [data-h="ger"][data-v="kabel"]'); await r.waitForTimeout(60);
  let s7 = await gespeichert(r); altK.drAlt = (await (pg => pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }))(r));   // seit 18.12. setzt der Start drAlt auf heute (Dropsatz nur, wo angegeben; frühere Einheiten bleiben)
  P.ok('alte Daten ohne ger und nie: nach Laden und Speichern K und E tief gleich', gleich(s7.K, altK) && gleich(s7.E, altE), gleich(s7.K, altK) + ' ' + JSON.stringify(s7.E));
  await r.reload(); await r.waitForTimeout(300);
  s7 = await gespeichert(r);
  P.ok('… auch nach dem Neuladen', gleich(s7.K, altK) && gleich(s7.E, altE));
  await o7.browser.close();
  /* 7. Beispieldaten für Vorschau und Bilder (tests/daten.js, Prüfrunde 2): Ausstattung ohne Kettlebell und Bänder, „Bankdrücken Multipresse“ nie vorschlagen, Startgewicht über den Katalog */
  const o9 = await oeffnen({ daten: beispiel() }), b9 = o9.page;
  await einstSeite(b9, 'gym');
  P.ok('Beispieldaten: „Ausstattung 7 von 9“', (await text(b9, '#es-body [data-v="gger"]')) === 'Ausstattung 7 von 9', await text(b9, '#es-body [data-v="gger"]'));
  await einstSeite(b9, 'gger');
  P.ok('… Kettlebell und Band hohl, darunter „Nie vorschlagen 1“', (await b9.$$eval('#es-body [data-h="ger"][aria-pressed="false"]', l => l.map(b => b.textContent).join())) === 'Kettlebell,Band' && (await text(b9, '#es-body [data-v="gnie"]')) === 'Nie vorschlagen 1');
  await blaetterZu(b9); await bereich(b9, 'training'); if (await b9.$('#v-training .subtabs [data-v="kraft"]')) await b9.click('#v-training .subtabs [data-v="kraft"]');
  await b9.click('#v-training [data-k="start"][aria-label^="Oberkörper"]'); await b9.waitForTimeout(300);
  await b9.click('#l-tabs [data-la="tab"][data-i="0"]'); await b9.click('#l-items [data-la="menu"]'); await b9.click('#l-items .lx-pm [data-la="tausch"]'); await b9.waitForTimeout(150);
  const v9 = await b9.$$eval('#uw-list [data-uw="ex"] .l>span, #uw-list [data-uw="kat"] .l>span', l => l.map(x => x.textContent));
  P.ok('… Bankdrücken austauschen: „Bankdrücken Kurzhantel“ zuerst, „Bankdrücken Multipresse“ nicht dabei', v9.length === 3 && v9[0] === 'Bankdrücken Kurzhantel' && v9.indexOf('Bankdrücken Multipresse') < 0, v9.join(' · '));
  await b9.click('#uw-list [data-uw="kat"][data-c="bank_kh"]'); await b9.waitForTimeout(80); await b9.click('#uw-heute'); await b9.waitForTimeout(200);
  const it9 = (await gespeichert(b9)).K.live.items[0];
  P.ok('… „Nur heute“: Startgewicht 22 kg × 12 aus Bankdrücken', it9.sets.map(x => x.w + '×' + x.r + ' ' + x.eg).join() === '22×12 start:e1,22×12 start:e1,22×12 start:e1' && (await text(b9, '#l-emp')) === 'Empfehlung 22 kg × 12', JSON.stringify(it9.sets) + ' # ' + await text(b9, '#l-emp'));
  P.ok('keine Fehler (Beispieldaten)', !o9.fehler.length, o9.fehler.join());
  await o9.browser.close();
  const o8 = await oeffnen(), t = o8.page;
  await t.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(Object.assign({ app: 'takt', v: 1, routines: [] }, alt))) }); await t.waitForTimeout(400);
  const s8 = await gespeichert(t);
  P.ok('alte Sicherung in eine leere App: Übungen, Pläne, Einheiten und Einstellungen tief gleich, kein ger, kein nie', ['ex', 'plans', 'log', 'meta'].every(g => gleich(s8.K[g], alt.K[g])) && gleich(s8.E, altE), JSON.stringify(s8.E));
  await P.ende(o8.browser, o8.fehler);
});
