// Plan erstellen (Nacht 12./13.12., P4): Fragen, Vorschau, Übernehmen, Archiv. Abnahme nach dem Bauplan:
// (1) Kombinationen aus Tagen, Minuten, Ziel, Erfahrung, Ort und Schwerpunkt, hier in Node aus dem Katalog nachgerechnet (Sätze je Muskel und Woche, Dauer, Wiederholungen,
//     Reihenfolge, Ort, je Übung höchstens 2 × die Woche); (2) gleiche Antworten geben denselben Plan; (3) mit seinen Daten nimmt der Plan seine Übungen (Bankdrücken ap14);
// (4) Übernehmen: als neuen Plan (seine Einheiten ins Archiv, Runde beginnt vorn, alte Einheiten behalten ihren Namen) oder angehängt, Rückgängig, Zurückholen;
// (5) neue Übungen mit c und Bereich, seine unverändert; (6) Archiv übersteht Neuladen und Einlesen, eine alte Sicherung lädt tief gleich; ?gym, 320 px, normE.
const fs = require('fs'), path = require('path');
const { APP, oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, blaetterZu } = require('./lib');
const { beispiel } = require('./daten');

const HTML = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const START = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'start-gym.json'), 'utf8'));   // seine drei Pläne mit 15 Übungen (bis v302 als Block start-gym in index.html)
const BLOCK = (HTML.match(/<script type="text\/plain" id="katalog"[^>]*>([\s\S]*?)<\/script>/) || [])[1] || '';
const KMU = { dh: 'druecken_horizontal', dv: 'druecken_vertikal', zh: 'ziehen_horizontal', zv: 'ziehen_vertikal', kb: 'kniebeuge', hb: 'hueftbeuge', as: 'ausfallschritt', r: 'rumpf', t: 'tragen' };
/* Katalog nach Namen, wie ihn die App liest (12 Felder) */
const KAT = {};
BLOCK.split('\n').map(z => z.trim()).filter(z => z && z[0] !== '#').forEach(z => {
  const f = z.split('|'); if (f.length !== 12) return;
  const m = f[3].split(',').filter(Boolean), fl = f[11].split(/\s+/);
  if (!KAT[f[1]]) KAT[f[1]] = { id: f[0], n: f[1], m, m2: f[4].split(',').filter(Boolean), ger: f[6], art: f[7] === 'v' ? 'verbund' : 'isolation', mu: f[8] === 'i' ? 'isolation_' + m[0] : KMU[f[8]], w: f[9].split('-').map(Number) };
});
const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));

/* Muskeln wie in der Vorschau; Rücken = Latissimus und oberer Rücken (je Übung der größere Anteil) */
const GR = [['Brust', ['brust']], ['Rücken', ['lat', 'ruecken_oben']], ['Seitliche Schulter', ['schulter_seite']], ['Hintere Schulter', ['schulter_hinten']], ['Bizeps', ['bizeps']], ['Trizeps', ['trizeps']],
  ['Quadrizeps', ['quadrizeps']], ['Beinbeuger', ['beinbeuger']], ['Gesäß', ['gesaess']], ['Waden', ['waden']], ['Bauch', ['bauch']]];
const GROSS = ['Brust', 'Rücken', 'Quadrizeps', 'Beinbeuger', 'Gesäß'];
/* Bauplan, Abnahme 1: diese im Band oder mindestens 4, wenn die Zeit kürzt (hintere Schulter und Waden nicht dabei) */
const STRENG = ['Brust', 'Rücken', 'Seitliche Schulter', 'Quadrizeps', 'Beinbeuger', 'Gesäß', 'Bizeps', 'Trizeps'];
const FOKUS = { brust: ['Brust'], ruecken: ['Rücken'], schultern: ['Seitliche Schulter', 'Hintere Schulter'], arme: ['Bizeps', 'Trizeps'], beine: ['Quadrizeps', 'Beinbeuger'], gesaess: ['Gesäß'], bauch: ['Bauch'] };
/* Zielband harte Sätze je Woche (wissenschaft.md 4.4), Schwerpunkt +4 (höchstens 20, Erfahren 25), Bauch nur als Schwerpunkt (dann auch +4, Abnahme P4 Runde 2) */
function baender(g) {
  const B = g.z === 'f' ? { a: [4, 8], f: [6, 10], e: [6, 10] }[g.e] : g.z === 'm' ? { a: [8, 12], f: [10, 16], e: [12, 20] }[g.e] : [4, 10], top = g.e === 'e' ? 25 : 20;
  const fm = new Set([].concat(...(g.f || []).map(f => FOKUS[f]))), out = {};
  GR.forEach(([n]) => { if (n === 'Bauch' && !fm.has(n)) return; out[n] = fm.has(n) ? [Math.min(B[0] + 4, top), Math.min(B[1] + 4, top)] : B.slice(); });
  return { out, fm };
}
const anteil = (k, ms) => Math.max(0, ...ms.map(m => k.m.indexOf(m) >= 0 ? 1 : k.m2.indexOf(m) >= 0 ? 0.5 : 0));
const W7 = [[3, 6], [5, 8], [6, 10], [8, 12], [10, 15], [12, 20], [15, 20]];
const w7 = (a, b) => W7.reduce((x, r) => Math.abs(r[0] - a) + Math.abs(r[1] - b) < Math.abs(x[0] - a) + Math.abs(x[1] - b) ? r : x);
const HAUPT = ['Kniebeuge', 'Bankdrücken', 'Kreuzheben', 'Rumänisches Kreuzheben', 'Schulterdrücken Langhantel'];
const SCHWER = ['nordic_curls', 'glute_ham_raise', 'muscle_up', 'handstand_pushups', 'kniebeuge_einbeinig', 'shrimp_squat', 'skater_squat', 'klimmzuege_archer', 'liegestuetze_einarmig', 'liegestuetze_archer', 'dragon_flag', 'dips_neg', 'klimmzuege_neg', 'reverse_nordic'];
const SPLIT = { 2: ['Ganzkörper A', 'Ganzkörper B'], 3: ['Oberkörper', 'Unterkörper', 'Ganzkörper'], '3a': ['Ganzkörper A', 'Ganzkörper B', 'Ganzkörper C'], 4: ['Oberkörper A', 'Unterkörper A', 'Oberkörper B', 'Unterkörper B'],
  5: ['Oberkörper', 'Unterkörper', 'Drücken', 'Ziehen', 'Beine'], 6: ['Drücken A', 'Ziehen A', 'Beine A', 'Drücken B', 'Ziehen B', 'Beine B'] };

/* Prüft eine Vorschau gegen die Regeln; gibt eine Liste der Verstöße zurück (leer = gut) */
function pruefePlan(g, v) {
  const f = [], t = g.e === 'a' ? Math.min(g.t, 4) : g.t, soll = t === 3 && g.e === 'a' ? SPLIT['3a'] : SPLIT[t];
  if (!gleich(v.units.map(u => u.n), soll)) f.push('Einheiten ' + v.units.map(u => u.n).join(','));
  const woche = {}, haupt = it => g.z === 'k' && HAUPT.indexOf(it.n) >= 0 && it.von === 3;
  v.units.forEach(u => {
    /* Kraft mit 30 min: zwei Hauptübungen zu je 3 Sätzen sind eine ganze Einheit */
    if ((u.items.length < 3 && !(u.items.length === 2 && u.items.every(haupt))) || u.items.length > 10) f.push(u.n + ': ' + u.items.length + ' Übungen');
    const ks = u.items.map(it => KAT[it.n]);
    if (ks.some(k => !k)) { f.push(u.n + ': nicht im Katalog ' + u.items.filter(it => !KAT[it.n]).map(it => it.n)); return; }
    /* Wer drückt, zieht auch (Ganzkörper und Oberkörper; Abnahme P4: Kraft mit 30 min hatte kein Ziehen) */
    if (/^(Ganzkörper|Oberkörper)/.test(u.n) && !ks.some(k => /^ziehen/.test(k.mu))) f.push(u.n + ': keine Zugübung');
    /* Gerüst (Abnahme P4, Runde 2): Unterkörper mit Kniebeuge oder Ausfallschritt und Hüftbeuge, Ganzkörper mit Beinen und Drücken, Oberkörper und Drücken mit Drücken;
       höchstens eine Isolation für fremde Muskeln je Einheit (mit Schwerpunkt Schultern standen vier Schulterübungen am Beintag, ohne Kniebeuge) */
    const vb = k => k.art === 'verbund', bein = k => vb(k) && /^(kniebeuge|ausfallschritt|hueftbeuge)$/.test(k.mu);
    if (/^(Unterkörper|Beine)/.test(u.n) && (!ks.some(k => vb(k) && /^(kniebeuge|ausfallschritt)$/.test(k.mu)) || !ks.some(k => vb(k) && k.mu === 'hueftbeuge'))) f.push(u.n + ': ohne Kniebeuge oder Hüftbeuge');
    if (/^Ganzkörper/.test(u.n) && !ks.some(bein)) f.push(u.n + ': ohne Beine');
    if (/^(Ganzkörper|Oberkörper|Drücken)/.test(u.n) && !ks.some(k => vb(k) && /^druecken/.test(k.mu))) f.push(u.n + ': ohne Drücken');
    const OBEN = ['brust', 'lat', 'ruecken_oben', 'schulter_seite', 'schulter_hinten', 'schulter_vorne', 'bizeps', 'trizeps'];
    const fremd = ks.filter(k => !vb(k) && (/^(Unterkörper|Beine)/.test(u.n) ? OBEN.indexOf(k.m[0]) >= 0 : /^(Oberkörper|Drücken|Ziehen)/.test(u.n) && OBEN.indexOf(k.m[0]) < 0 && k.m[0] !== 'bauch'));
    /* N4: mit zwei Schwerpunkt-Muskeln (Schultern, Arme) darf der Beintag beide nehmen, je eine Übung */
    const FID = { brust: 'Brust', lat: 'Rücken', ruecken_oben: 'Rücken', schulter_seite: 'Seitliche Schulter', schulter_hinten: 'Hintere Schulter', bizeps: 'Bizeps', trizeps: 'Trizeps' }, fmU = baender(g).fm;
    const zweiOk = fremd.length === 2 && fremd.every(k => fmU.has(FID[k.m[0]])) && fremd[0].m[0] !== fremd[1].m[0];
    if (fremd.length > 1 && !zweiOk) f.push(u.n + ': fremd ' + fremd.map(k => k.n).join(', '));
    if (new Set(u.items.map(it => it.n)).size !== u.items.length) f.push(u.n + ': doppelt');
    u.items.forEach(it => { woche[it.n] = (woche[it.n] || 0) + 1; });
    /* Ort */
    const ort = g.o === 's' ? () => true : g.o === 'h' ? k => ['kurzhantel', 'koerper', 'band'].indexOf(k.ger) >= 0 : k => k.ger === 'koerper' || k.ger === 'band';
    ks.forEach(k => { if (!ort(k)) f.push(u.n + ': ' + k.n + ' passt nicht zum Ort'); if (g.e === 'a' && SCHWER.indexOf(k.id) >= 0) f.push(u.n + ': ' + k.n + ' zu schwer'); });
    /* Sätze und Wiederholungen */
    u.items.forEach((it, i) => {
      const k = ks[i], haupt = g.z === 'k' && HAUPT.indexOf(k.n) >= 0 && it.von === 3;
      if (it.s < 1 || it.s > 3) f.push(u.n + ': ' + k.n + ' ' + it.s + ' Sätze');
      const w = haupt ? [3, 6] : k.ger === 'band' ? [15, 20] : k.ger === 'koerper' || k.mu === 'rumpf' ? w7(k.w[0], k.w[1]) : k.art === 'isolation' ? (/^(schulter_seite|schulter_hinten|waden)$/.test(k.m[0]) ? [12, 20] : [10, 15])
        : g.z === 'k' ? [6, 10] : g.z === 'f' ? [8, 12] : k.ger === 'langhantel' ? [6, 10] : [8, 12];
      if (it.von !== w[0] || it.bis !== w[1]) f.push(u.n + ': ' + k.n + ' ' + it.von + '–' + it.bis + ' statt ' + w.join('–'));
    });
    /* Reihenfolge: Kraft-Hauptübung vorn, Waden und Bauch hinten, sonst mehrgelenkig vor eingelenkig */
    const rest = ks.filter(k => !/^(waden|bauch)$/.test(k.m[0])), hinten = ks.slice(rest.length);
    if (hinten.some(k => !/^(waden|bauch)$/.test(k.m[0]))) f.push(u.n + ': Waden/Bauch nicht hinten');
    const iso = rest.findIndex(k => k.art === 'isolation');
    if (iso >= 0 && rest.slice(iso).some(k => k.art === 'verbund')) f.push(u.n + ': Grundübung nach Isolation ' + rest.map(k => k.n).join(','));
    if (g.z === 'k' && g.o === 's' && u.items.some(haupt) && !haupt(u.items[0])) f.push(u.n + ': Hauptübung nicht vorn');
    /* Dauer (5.7) nachgerechnet; Supersatz = zwei Zeilen mit Kette nebeneinander */
    let d = 0, gv = 0;
    for (let i = 0; i < u.items.length; i++) {
      const a = u.items[i], ta = a.s * (ks[i].art === 'verbund' ? 3 : 2);
      if (ks[i].art === 'verbund') gv++;
      if (a.su && u.items[i + 1]) { const b = u.items[i + 1]; if (ks[i + 1].art === 'verbund') gv++; d += 0.6 * (ta + b.s * (ks[i + 1].art === 'verbund' ? 3 : 2)); i++; } else d += ta;
    }
    d += 6 + 2 * Math.max(0, gv - 1) + u.items.length - 1;
    if (d > g.m + 1e-9) f.push(u.n + ': ' + d + ' min über ' + g.m);
    if (u.min !== Math.max(5, Math.round(d / 5) * 5)) f.push(u.n + ': zeigt ≈ ' + u.min + ', gerechnet ' + d);
  });
  Object.keys(woche).forEach(n => { if (woche[n] > 2) f.push(n + ' ' + woche[n] + ' × die Woche'); });
  /* Sätze je Muskel und Woche: nachgerechnet gleich der Anzeige, im Band */
  const { out: bd, fm } = baender(g), ist = {};
  GR.forEach(([n, ms]) => { ist[n] = v.units.reduce((s, u) => s + u.items.reduce((t, it) => t + (KAT[it.n] ? it.s * anteil(KAT[it.n], ms) : 0), 0), 0); });
  if (!gleich(v.mus.map(x => x[0]), Object.keys(bd))) f.push('Muskeln ' + v.mus.map(x => x[0]).join(','));
  v.mus.forEach(([n, z, lab]) => {
    if (Math.abs(z - Math.round(ist[n] * 2) / 2) > 1e-9) f.push(n + ': zeigt ' + z + ', gerechnet ' + ist[n]);
    if (lab !== 'Ziel ' + bd[n][0] + ' bis ' + bd[n][1]) f.push(n + ': ' + lab);
    /* 4 Sätze je Muskel [Pel25]; hintere Schulter und Waden dürfen bei knapper Zeit einen darunter bleiben; unter gut zwei Stunden die Woche (Einheiten, die wirklich im Plan
       stehen) reicht die Zeit dafür nicht: dann kommt nur jeder große Muskel vor. Kraft: Die Zeit gehört den Hauptübungen; Waden und hintere Schulter ohne Untergrenze, die Arme
       (über Bank, Schulterdrücken und Rudern halb dabei) einen darunter. */
    const kr = g.z === 'k' && !fm.has(n), unten = t * g.m < 135 ? (GROSS.indexOf(n) >= 0 ? 1 : 0) : kr && STRENG.indexOf(n) < 0 ? 0 : Math.min(4, bd[n][0]) - (STRENG.indexOf(n) >= 0 && !(kr && /^(Bizeps|Trizeps)$/.test(n)) ? 0 : 1);
    if (ist[n] < unten - 1e-9) f.push(n + ' ' + ist[n] + ' unter ' + unten);
    if (!fm.has(n) && ist[n] > bd[n][1] + 4 + 1e-9) f.push(n + ' ' + ist[n] + ' weit über ' + bd[n][1]);
    if (fm.has(n) && ist[n] < bd[n][0] - 1e-9) f.push('Schwerpunkt ' + n + ' ' + ist[n] + ' unter ' + bd[n][0]);
  });
  /* Schwerpunkt mindestens 2 über den übrigen (deren Mitte) */
  const rest = Object.keys(bd).filter(n => !fm.has(n)).map(n => ist[n]).sort((a, b) => a - b), mitte = rest.length ? (rest[(rest.length - 1) >> 1] + rest[rest.length >> 1]) / 2 : 0;
  fm.forEach(n => { if (ist[n] < mitte + 2 - 1e-9) f.push('Schwerpunkt ' + n + ' ' + ist[n] + ' nicht 2 über ' + mitte); });
  /* Kraft im Studio: Kniebeuge, Bankdrücken und Kreuzheben (oder Rumänisches) je 2 × die Woche als Hauptübung (3–6); unter gut zwei Stunden die Woche je 1–2 × (dafür ein Zug je Tag) */
  if (g.z === 'k' && g.o === 's') {
    const n = name => v.units.reduce((s, u) => s + u.items.filter(it => it.n === name && it.von === 3).length, 0), l = [n('Kniebeuge'), n('Bankdrücken'), n('Kreuzheben') + n('Rumänisches Kreuzheben')];
    if (t * g.m < 135 ? l.some(x => x < 1 || x > 2) : l.some(x => x !== 2)) f.push('Hauptübungen ' + ['Kniebeuge', 'Bankdrücken', 'Kreuzheben', 'Rumänisches Kreuzheben'].map(n).join('/'));
  }
  return f;
}

/* Ohne Verlauf: nur eine Übung, die nicht im Katalog steht (sonst fehlt „Anpassen“ auf der leeren Gym-Seite; der leere Start ist P9) */
const leer = () => ({ S: { routines: [], running: null }, K: { ex: { x1: { n: 'Testübung' } }, log: {}, plans: {}, meta: {} } });
/* Seine Pläne aus start-gym mit ausgedachten Einheiten der letzten Wochen (wie tests/tausch.js); Bankdrücken ist ap14 */
function sein() {
  const K = JSON.parse(JSON.stringify(START)); K.live = null; K.meta = {};
  const P = Object.keys(K.plans);
  for (let j = 12; j >= 1; j--) {
    const d = tag(j * 2), p = P[(12 - j) % P.length];
    K.log[d] = {}; K.plans[p].items.forEach(it => { K.log[d][it.id] = [[50, 10], [50, 9], [50, 8]]; });
    K.meta[d] = { plan: p, dur: 3600 };
  }
  return { S: { routines: [], running: null }, LY: {}, K };
}

lauf(async () => {
  const P = pruefer('Plan erstellen');
  let o = await oeffnen({ daten: leer() }), p = o.page;
  const kraft = async () => { await blaetterZu(p); await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(100); };
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return !!d && d.open && !d.classList.contains('zu'); }, sel);
  const planBlatt = async () => { await kraft(); await p.click('#v-training [data-k="ordnen"]'); await p.waitForTimeout(80); };
  const erstellen = async () => { await planBlatt(); await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(80); };
  const gedrueckt = () => p.evaluate(() => { const o = {}; document.querySelectorAll('#g-body [data-g][aria-pressed="true"]').forEach(b => { (o[b.dataset.g] = o[b.dataset.g] || []).push(b.dataset.v); }); return o; });
  const waehle = async g => {
    const k = async (q, v) => { await p.click('#g-body [data-g="' + q + '"][data-v="' + v + '"]'); };
    await k('t', g.t); await k('m', g.m); await k('z', g.z); await k('e', g.e); await k('o', g.o);
    for (const v of ((await gedrueckt()).f || [])) await k('f', v);
    for (const v of (g.f || [])) await k('f', v);
  };
  const vorschau = () => p.evaluate(() => ({ sub: document.querySelector('#gs-sub').innerText.replace(/\s+/g, ' ').trim(), units: [...document.querySelectorAll('#g-body .gv-e')].map(u => ({
    n: u.querySelector('.gv-k b').textContent, min: +u.querySelector('.gv-k span').textContent.replace(/\D/g, ''),
    items: [...u.querySelectorAll('[data-gv]')].map(b => { const t = b.querySelector('b').textContent, m = t.match(/(\d+) × (\d+)–(\d+)/), sm = b.querySelector('.l small'), su = !!sm && /^Supersatz mit /.test(sm.textContent);
      return { n: b.querySelector('.l>span').textContent, s: +m[1], von: +m[2], bis: +m[3], su, mit: su ? sm.textContent : '', z2: sm && !su ? sm.textContent : '' }; }) })),
    mus: [...document.querySelectorAll('#g-body .gv-m li')].map(li => [li.querySelector('.gv-mn').textContent, parseFloat(li.querySelector('.gv-z').textContent.replace(',', '.')), li.querySelector('.gv-bahn').getAttribute('aria-label')]) }));

  /* 1. Einstieg: im Blatt „Plan“ unter „Einheit hinzufügen“; ohne Archiv keine Zeile „Archiv“ */
  await planBlatt();
  P.ok('Blatt „Plan“: Zeile „Plan erstellen lassen“, keine Zeile „Archiv“', (await text(p, '#o-gen')) === 'Plan erstellen lassen' && !(await p.$('#o-gen [data-og="archiv"]')), await text(p, '#o-gen'));
  await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(80);
  P.ok('Blatt „Plan erstellen“: fünf Fragen vorbelegt (3 Tage, 60 min, Muskelaufbau, Einsteiger, Studio), Schwerpunkt leer, „Plan zeigen“', await offen('#gsheet') && (await text(p, '#gs-title')) === 'Plan erstellen' &&
    gleich(await gedrueckt(), { t: ['3'], m: ['60'], z: ['m'], e: ['a'], o: ['s'] }) && (await text(p, '#g-los')) === 'Plan zeigen' && await p.evaluate(() => document.querySelector('#g-ok').hidden && document.querySelector('#g-zur').hidden && document.querySelector('#gs-sub').hidden),
    JSON.stringify(await gedrueckt()));
  P.ok('… Überschriften der Fragen, „bis zu zwei“ beim Schwerpunkt', /Tage je Woche.*Minuten je Einheit.*Ziel.*Erfahrung.*Ort.*Schwerpunkt.*bis zu zwei/s.test(await text(p, '#g-body')), await text(p, '#g-body'));
  await p.click('#g-body [data-g="f"][data-v="brust"]'); await p.click('#g-body [data-g="f"][data-v="ruecken"]'); await p.click('#g-body [data-g="f"][data-v="beine"]');
  P.ok('Schwerpunkt: höchstens zwei, ein dritter nimmt den ersten heraus', gleich((await gedrueckt()).f, ['ruecken', 'beine']), JSON.stringify(await gedrueckt()));
  await p.click('#g-body [data-g="f"][data-v="beine"]');
  P.ok('… ein zweiter Tipp nimmt ihn heraus', gleich((await gedrueckt()).f, ['ruecken']));
  P.ok('… gespeichert wird erst mit „Plan zeigen“', !('gen' in ((await gespeichert(p)).E || {})));

  /* 2. Kombinationen, in Node nachgerechnet */
  const KOMB = [
    { t: 2, m: 30, z: 'f', e: 'a', o: 'h' }, { t: 3, m: 60, z: 'm', e: 'a', o: 's' }, { t: 3, m: 45, z: 'm', e: 'f', o: 'h' }, { t: 4, m: 60, z: 'm', e: 'f', o: 's' },
    { t: 4, m: 60, z: 'k', e: 'f', o: 's' }, { t: 5, m: 60, z: 'm', e: 'e', o: 's', f: ['schultern'] }, { t: 6, m: 75, z: 'm', e: 'e', o: 's' }, { t: 3, m: 60, z: 'f', e: 'a', o: 'k' },
    { t: 4, m: 45, z: 'm', e: 'f', o: 's' }, { t: 5, m: 90, z: 'm', e: 'a', o: 's' }, { t: 3, m: 90, z: 'k', e: 'e', o: 's', f: ['brust', 'arme'] }, { t: 6, m: 30, z: 'f', e: 'f', o: 'k' },
    { t: 4, m: 75, z: 'm', e: 'e', o: 'h', f: ['beine', 'bauch'] }, { t: 2, m: 90, z: 'k', e: 'a', o: 's' }, { t: 5, m: 45, z: 'k', e: 'e', o: 'h' }, { t: 3, m: 75, z: 'm', e: 'e', o: 's', f: ['gesaess'] },
    /* Abnahme P4, Runde 1: Kraft mit 30 min, 3 × 45 und 5 × 30 (seitliche Schulter unter 4), Schwerpunkt Schultern (Brust unter dem Band), weit über dem Band (Kraft, Fit) */
    { t: 2, m: 30, z: 'k', e: 'f', o: 's' }, { t: 5, m: 30, z: 'k', e: 'f', o: 's' }, { t: 3, m: 45, z: 'm', e: 'a', o: 's' }, { t: 5, m: 30, z: 'm', e: 'f', o: 'h' }, { t: 4, m: 60, z: 'm', e: 'f', o: 's', f: ['schultern'] },
    { t: 3, m: 60, z: 'k', e: 'a', o: 's' }, { t: 6, m: 60, z: 'k', e: 'f', o: 's' }, { t: 3, m: 60, z: 'f', e: 'a', o: 'h' },
    /* Runde 2: Schwerpunkt Schultern (Beintag ohne Kniebeuge, vier Schulterübungen), Bauch (Kraft 3 bei 4–10), Beine und Arme an der Grenze (seitliche Schulter 1,5),
       kurze Einheiten (Ganzkörper ohne Beine, Beintag mit zwei Wadenübungen). knapp: Zeit reicht nicht für das ganze Band des Schwerpunkts (Ziel des Bauplans ist „2 über
       den übrigen“, das Band nur, wenn Zeit bleibt); bei gut 2 Stunden die Woche mit zwei Schwerpunkten auch das nicht, dann zählen Gerüst und Untergrenzen. */
    { t: 3, m: 60, z: 'm', e: 'f', o: 's', f: ['schultern'], knapp: 1 }, { t: 4, m: 45, z: 'm', e: 'f', o: 's', f: ['schultern'], knapp: 1 }, { t: 2, m: 75, z: 'k', e: 'f', o: 's', f: ['bauch'] },
    { t: 3, m: 45, z: 'k', e: 'f', o: 's', f: ['beine', 'arme'], knapp: 1 }, { t: 3, m: 30, z: 'm', e: 'a', o: 'h' }, { t: 4, m: 30, z: 'f', e: 'a', o: 's' }];
  const fehlerK = [];
  let v4 = null;
  for (const g of KOMB) {
    await waehle(g); await p.click('#g-los'); await p.waitForTimeout(60);
    const v = await vorschau(), f = pruefePlan(g, v).filter(x => !g.knapp || !(/^Schwerpunkt .* unter \d/.test(x) || (g.t * g.m <= 135 && /nicht 2 über/.test(x))));
    if (f.length) fehlerK.push(JSON.stringify(g) + ': ' + f.slice(0, 6).join(' · '));
    if (g.t === 4 && g.m === 60 && g.z === 'm' && !g.f) v4 = v;
    /* Brust höchstens einen Satz unter dem Band 10–16 (Abnahme N4, Runde 1: die 10 kamen von einem Oberkörpertag mit drei Drückübungen gegen ein Rudern; das Gleichgewicht geht vor) */
    if (g.t === 4 && g.m === 60 && g.f && g.f[0] === 'schultern') { const b = v.mus.find(x => x[0] === 'Brust'); if (!b || b[1] < 9) fehlerK.push(JSON.stringify(g) + ': Brust ' + (b && b[1]) + ' mehr als einen Satz unter dem Band 10–16'); }
    if (g.t === 2 && g.m === 30) { const d = v.units.map(u => u.min); if (d.some(x => x > 30)) fehlerK.push(JSON.stringify(g) + ': ≈ ' + d.join('/') + ' min'); }
    /* Zwei Supersätze hintereinander: je Paar steht unter der ersten „Supersatz mit …“ die zweite */
    v.units.forEach(u => u.items.forEach((it, i) => { if (it.su && (!u.items[i + 1] || it.mit !== 'Supersatz mit ' + u.items[i + 1].n || (i > 0 && u.items[i - 1].su))) fehlerK.push(JSON.stringify(g) + ': ' + u.n + ' Supersatz ' + it.mit); }));
    if (g.t === 5 && g.e === 'a') {
      P.ok('Einsteiger, 5 Tage: vier Einheiten, dazu ein Info-Knopf mit dem Grund', v.units.length === 4 && /4 Einheiten/.test(v.sub) && !!(await p.$('#gs-sub .info')) && !!(await p.$('#info-gen-kurz')), v.sub);
    }
    /* Übernehmen: was in K steht, ist genau die Vorschau (die Prüfungen oben gelten damit für K); dann Rückgängig */
    const kv = (await gespeichert(p)).K;
    await p.click('#g-ok'); await p.waitForTimeout(100);
    const kn = (await gespeichert(p)).K, pl = Object.keys(kn.plans).filter(id => kn.plans[id]).map(id => kn.plans[id]).sort((a, b) => a.o - b.o);
    const ausK = pl.map(x => [x.n, x.items.map(it => kn.ex[it.id].n + ' ' + it.sets + ' ' + kn.ex[it.id].zu + '-' + kn.ex[it.id].z)]), ausV = v.units.map(u => [u.n, u.items.map(it => it.n + ' ' + it.s + ' ' + it.von + '-' + it.bis)]);
    if (!gleich(ausK, ausV) || pl.map(x => x.o).join() !== v.units.map((u, i) => i + 1).join()) fehlerK.push(JSON.stringify(g) + ': K anders als die Vorschau');
    await p.click('#toast button'); await p.waitForTimeout(120);
    if (!gleich((await gespeichert(p)).K, kv)) fehlerK.push(JSON.stringify(g) + ': Rückgängig nicht tief gleich');
    await erstellen();
  }
  P.ok(KOMB.length + ' Kombinationen: Split, Dauer, Sätze je Muskel im Band, Wiederholungen, Reihenfolge, Ort, höchstens 2 × je Übung', !fehlerK.length, fehlerK.join('\n            '));

  /* 3. Gleiche Antworten, gleicher Plan: noch einmal, nach „Zurück“ und nach dem Neuladen */
  const g4 = { t: 4, m: 60, z: 'm', e: 'f', o: 's' };
  await waehle(g4); await p.click('#g-los'); await p.waitForTimeout(60);
  const v4b = await vorschau();
  await p.reload(); await p.waitForTimeout(300); await erstellen();
  P.ok('nach dem Neuladen: die letzten Antworten vorbelegt (E.gen)', gleich(await gedrueckt(), { t: ['4'], m: ['60'], z: ['m'], e: ['f'], o: ['s'] }) && gleich((await gespeichert(p)).E.gen, g4), JSON.stringify((await gespeichert(p)).E.gen));
  await p.click('#g-los'); await p.waitForTimeout(60);
  const v4c = await vorschau();
  P.ok('gleiche Antworten, gleiche Daten: derselbe Plan (dreimal)', gleich(v4, v4b) && gleich(v4, v4c));
  P.ok('Vorschau: Titel bleibt, darunter Split und Zahl; je Einheit eine Karte mit ≈ min; „Übernehmen“ und „Zurück“', (await text(p, '#gs-title')) === 'Plan erstellen' && v4c.sub === 'Ober- und Unterkörper · 4 Einheiten' &&
    (await p.$$('#g-body .gv-e')).length === 4 && /^Oberkörper A ≈ \d+ min/.test(await text(p, '#g-body .gv-e:first-child .gv-k')) && (await text(p, '#g-ok')) === 'Übernehmen' && (await text(p, '#g-zur')) === 'Zurück' &&
    await p.evaluate(() => document.querySelector('#g-los').hidden), v4c.sub);
  P.ok('… „Sätze je Woche“: Name, Linie im Zielband, Zahl', (await text(p, '#g-body h2.sec')).indexOf('Sätze je Woche') >= 0 && (await p.$$('#g-body .gv-m li')).length === 10 && (await p.$$('#g-body .gv-m .gv-band')).length === 10);

  /* 4. Tausch in der Vorschau: legt nichts an, die Zeile wechselt */
  const k0 = (await gespeichert(p)).K;
  await p.click('#g-body [data-gv="0-1"]'); await p.waitForTimeout(150);
  const alt1 = v4c.units[0].items[1].n, kopf1 = await offen('#uwsheet') && (await text(p, '#uw-title')) === 'Austauschen' && (await text(p, '#uw-sub')) === alt1;
  await p.fill('#uw-q', 'Quatschübung'); await p.waitForTimeout(80);
  const neuDa = !!(await p.$('#uw-list [data-uw="neu"]'));
  await p.fill('#uw-q', ''); await p.waitForTimeout(80);
  P.ok('Tipp auf eine Übung: „Austauschen“, darunter die Übung; kein „neu anlegen“', kopf1 && !neuDa, await text(p, '#uw-sub') + ' ' + neuDa);
  const vor1 = await p.$$eval('#uw-list [data-uw="ex"] .l>span, #uw-list [data-uw="kat"] .l>span', l => l.map(x => x.textContent));
  await p.click('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]'); await p.waitForTimeout(120);
  const v4d = await vorschau();
  P.ok('… erster Vorschlag ersetzt die Zeile, Sätze bleiben, das Blatt „Plan erstellen“ bleibt offen', !(await offen('#uwsheet')) && await offen('#gsheet') && v4d.units[0].items[1].n === vor1[0] && v4d.units[0].items[1].s === v4c.units[0].items[1].s && vor1[0] !== alt1, vor1.join(' · ') + ' → ' + v4d.units[0].items[1].n);
  P.ok('… nichts angelegt, nichts gespeichert', gleich((await gespeichert(p)).K, k0));

  /* 5. Übernehmen ohne Einheiten: sofort, mit Rückgängig; neue Übungen mit c und Bereich, Name des Plans = Split */
  await p.click('#g-ok'); await p.waitForTimeout(150);
  let s = await gespeichert(p);
  const neuP = Object.keys(s.K.plans).filter(id => s.K.plans[id]).map(id => Object.assign({ id }, s.K.plans[id])).sort((a, b) => a.o - b.o);
  /* In der Vorschau steht „Supersatz mit …“ unter der ersten des Paars, gespeichert wird su an der ersten */
  const vonVorschau = v4d.units.map(u => [u.n, u.items.map(it => it.n + ' ' + it.s + ' ' + it.von + '-' + it.bis + (it.su ? ' su' : ''))]);
  const ausDaten = neuP.map(pl => [pl.n, pl.items.map(it => { const x = s.K.ex[it.id]; return x.n + ' ' + it.sets + ' ' + x.zu + '-' + x.z + (it.su ? ' su' : ''); })]);
  P.ok('ohne Einheiten: kein Rückfrage-Blatt, beide Blätter zu, das Blatt „Plan“ bleibt', !(await offen('#gwsheet')) && !(await offen('#gsheet')) && await offen('#osheet'));
  P.ok('… gespeichert wie in der Vorschau (Reihenfolge o 1–4, Sätze, Bereich, Supersatz)', gleich(vonVorschau, ausDaten) && neuP.map(pl => pl.o).join() === '1,2,3,4', JSON.stringify(ausDaten).slice(0, 400));
  const neuEx = Object.keys(s.K.ex).filter(id => id !== 'x1' && s.K.ex[id]);
  P.ok('… neue Übungen mit Katalog-Kennung c, z/zu; „Testübung“ unverändert; Name des Plans', neuEx.length > 10 && neuEx.every(id => { const x = s.K.ex[id]; return KAT[x.n] && x.c === KAT[x.n].id && x.zu >= 1 && x.z > x.zu; }) && gleich(s.K.ex.x1, { n: 'Testübung' }) && s.K.pn === 'Ober- und Unterkörper',
    neuEx.slice(0, 3).map(id => JSON.stringify(s.K.ex[id])).join() + ' ' + s.K.pn);
  P.ok('… leichte Woche: Rhythmus einmal auf 6 Wochen (Fortgeschritten)', s.E.dlr === 6, JSON.stringify(s.E.dlr));
  P.ok('… Hinweis „Plan übernommen“ mit Rückgängig', /Plan übernommen/.test(await text(p, '#toast')) && /Rückgängig/.test(await text(p, '#toast')), await text(p, '#toast'));
  P.ok('… im Blatt „Plan“ die vier Einheiten', (await p.$$eval('#o-items .prow b', l => l.map(b => b.firstChild.textContent).join(' '))) === 'Oberkörper A Unterkörper A Oberkörper B Unterkörper B', await text(p, '#o-items'));
  await p.click('#toast button'); await p.waitForTimeout(150);
  s = await gespeichert(p);
  P.ok('Rückgängig: K wie vorher, kein Rhythmus', gleich(s.K, k0) && !('dlr' in s.E), JSON.stringify(s.E));

  /* 6. Normalisieren: E.gen und E.dlr nur aus der Weißliste */
  const gE = async E => { await blaetterZu(p); await p.evaluate(e => { const d = JSON.parse(localStorage.getItem('takt.v1')); d.E = e; localStorage.setItem('takt.v1', JSON.stringify(d)); }, E); await p.reload(); await p.waitForTimeout(250); return (await gespeichert(p)).E; };
  let e6 = await gE({ gen: { t: 4, m: 60, z: 'm', e: 'f', o: 's', f: ['brust', 'brust', 'po', 'arme', 'bauch'], x: 1 }, dlr: 0 });
  P.ok('normE: Schwerpunkt ohne Doppelte und Unbekanntes, höchstens die letzten zwei; dlr 0 bleibt', gleich(e6.gen, { t: 4, m: 60, z: 'm', e: 'f', o: 's', f: ['arme', 'bauch'] }) && e6.dlr === 0, JSON.stringify(e6));
  e6 = await gE({ gen: { t: 7, m: 60, z: 'm', e: 'f', o: 's' }, dlr: 7 });
  P.ok('… ungültige Tage: gen fällt weg; dlr 7 fällt weg', !('gen' in e6) && !('dlr' in e6), JSON.stringify(e6));
  e6 = await gE({ gen: { t: 2, m: 90, z: 'k', e: 'e', o: 'k', f: [] } });
  P.ok('… leerer Schwerpunkt wird nicht gespeichert', gleich(e6.gen, { t: 2, m: 90, z: 'k', e: 'e', o: 'k' }), JSON.stringify(e6));
  P.ok('keine Fehler (Kombinationen, Vorschau, Übernehmen)', !o.fehler.length, o.fehler.join());
  await o.browser.close();

  /* 7. Mit seinen Daten: Vorwahl aus seinen Einheiten, seine Übungen zuerst (Bankdrücken ap14), Übernehmen mit Rückfrage */
  o = await oeffnen({ daten: sein() }); p = o.page;
  const st0 = await gespeichert(p), K0 = st0.K, aktiv0 = Object.keys(K0.plans).sort((a, b) => K0.plans[a].o - K0.plans[b].o), namen0 = aktiv0.map(id => K0.plans[id].n);
  await erstellen();
  P.ok('Vorwahl aus seinen Daten: 3 Tage (12 Einheiten in 4 Wochen), 60 min, Einsteiger (erste Einheit vor 24 Tagen)', gleich(await gedrueckt(), { t: ['3'], m: ['60'], z: ['m'], e: ['a'], o: ['s'] }), JSON.stringify(await gedrueckt()));
  /* Zu Hause zuerst, was ohne Stange geht, auch vor seiner Übung mit Verlauf (Abnahme P4: seine Klimmzüge standen im Plan für zu Hause) */
  await waehle({ t: 3, m: 60, z: 'f', e: 'a', o: 'h' }); await p.click('#g-los'); await p.waitForTimeout(60);
  const vh = await vorschau(), stange = [].concat(...vh.units.map(u => u.items.map(it => it.n))).filter(n => /klimmz|im hang|hängend|barren|^dips/i.test(n));
  P.ok('Zuhause mit Kurzhanteln: keine Übung, die eine Stange braucht (auch nicht seine Klimmzüge)', !stange.length && vh.units.length === 3, stange.join());
  /* N4: Austauschen in der Vorschau sucht nur, was zu Hause geht (Prüfer P4 Runde 3: „rud“ fand Rudern am Kabel und an der Maschine); seine Übungen ohne Katalog bleiben */
  await p.click('#g-body [data-gv="0-1"]'); await p.waitForTimeout(150); await p.fill('#uw-q', 'rud'); await p.waitForTimeout(80);
  const rud = await p.$$eval('#uw-list [data-uw="ex"] .l>span, #uw-list [data-uw="kat"] .l>span', l => l.map(x => x.textContent)), rudFalsch = rud.filter(n => KAT[n] && ['kurzhantel', 'koerper', 'band'].indexOf(KAT[n].ger) < 0);
  P.ok('Zuhause: Suche „rud“ beim Austauschen nur mit Kurzhantel, Körper, Band', rud.length >= 2 && !rudFalsch.length, rud.join(', '));
  await blaetterZu(p); await erstellen(); await waehle({ t: 3, m: 60, z: 'f', e: 'a', o: 'h' }); await p.click('#g-los'); await p.waitForTimeout(60);
  await p.click('#g-zur'); await p.waitForTimeout(60);
  await waehle(g4); await p.click('#g-los'); await p.waitForTimeout(60);
  const v7 = await vorschau();
  const f7 = pruefePlan(g4, { units: v7.units.map(u => ({ n: u.n, min: u.min, items: u.items.filter(it => KAT[it.n]) })), mus: [] }).filter(x => !/^(Brust|Rücken|Seitliche|Hintere|Bizeps|Trizeps|Quadrizeps|Beinbeuger|Gesäß|Waden|Muskeln)/.test(x) && !/über \d+$|zeigt|statt/.test(x));
  P.ok('… Plan mit seinen Übungen: Split und Reihenfolge stimmen', !f7.length, f7.join(' · '));
  await p.click('#g-ok'); await p.waitForTimeout(120);
  P.ok('Übernehmen mit Einheiten: Rückfrage „Als neuen Plan“ oder „Einheiten anhängen“', await offen('#gwsheet') && (await text(p, '#gw-text')) === 'Deine ' + aktiv0.length + ' Einheiten kommen ins Archiv, ihr Verlauf bleibt. Oder du hängst die neuen hinten an.' &&
    (await text(p, '#gw-neu')) === 'Als neuen Plan' && (await text(p, '#gw-dran')) === 'Einheiten anhängen', await text(p, '#gw-text'));
  await p.click('#gw-neu'); await p.waitForTimeout(200);
  s = await gespeichert(p);
  const neu7 = Object.keys(s.K.plans).filter(id => !K0.plans[id]).sort((a, b) => s.K.plans[a].o - s.K.plans[b].o);
  const ex7 = [].concat(...neu7.map(id => s.K.plans[id].items.map(it => it.id)));
  P.ok('Als neuen Plan: seine Einheiten mit a und dem Namen des Plans (pn) im Archiv, sonst unverändert; vier neue mit o 1–4', aktiv0.every(id => s.K.plans[id].a === 1 && s.K.plans[id].pn === (K0.pn || 'Plan') &&
    gleich(Object.assign({}, s.K.plans[id], { a: undefined, pn: undefined }), Object.assign({}, K0.plans[id], { a: undefined, pn: undefined }))) &&
    neu7.length === 4 && neu7.map(id => s.K.plans[id].o).join() === '1,2,3,4', JSON.stringify(aktiv0.map(id => s.K.plans[id])).slice(0, 300));
  P.ok('… seine trainierte Bankdrücken (ap14) steht im Plan, keine zweite „Bankdrücken“', ex7.indexOf('ap14') >= 0 && Object.keys(s.K.ex).filter(id => s.K.ex[id] && s.K.ex[id].n === 'Bankdrücken').length === 1, ex7.join());
  P.ok('… seine Übungen, Verlauf und Einheiten unverändert; Name des Plans = Split', Object.keys(K0.ex).every(id => gleich(s.K.ex[id], K0.ex[id])) && gleich(s.K.log, K0.log) && gleich(s.K.meta, K0.meta) && s.K.pn === 'Ober- und Unterkörper');
  P.ok('… leichte Woche alle 6 Wochen; beide Blätter zu, Hinweis mit Rückgängig', s.E.dlr === 6 && !(await offen('#gsheet')) && !(await offen('#gwsheet')) && /Plan übernommen/.test(await text(p, '#toast')));
  P.ok('… Blatt „Plan“: die neuen Einheiten, darunter „Archiv 3“', (await text(p, '#o-items')).startsWith('Oberkörper A') && (await text(p, '#o-gen [data-og="archiv"]')) === 'Archiv ' + aktiv0.length, await text(p, '#o-gen'));
  /* N4 (Prüfer P4 Runde 3, name.js): das Feld „Name des Plans“ im offenen Blatt zieht nach, sonst löschte Leeren des alten Namens den neuen */
  P.ok('… Feld „Name des Plans“ zeigt den neuen Namen', (await p.inputValue('#o-name')) === 'Ober- und Unterkörper', await p.inputValue('#o-name'));
  const pz = await gespeichert(p);
  await kraft();
  const reihe = () => p.evaluate(() => [...document.querySelectorAll('#v-training .rows.one .row')].map(r => r.querySelector('.name').textContent + ':' + (r.classList.contains('is-done') ? 'done' : 'wait')).join(' | '));
  P.ok('… Gym-Seite: die vier neuen Einheiten offen (G2: jede startet mit einem Tipp), keine alte Einheit zum Starten', /^Oberkörper A:wait \| [^|]+:wait \| [^|]+:wait \| [^|]+:wait$/.test(await reihe()) && !(await p.$('#v-training [data-k="start"][aria-label^="' + namen0[0] + '"]')), await reihe());
  /* Am 1. des Monats liegt die letzte Einheit (vor zwei Tagen) im Vormonat: dorthin blättern */
  await kraft(); if (tag(2).slice(0, 7) !== tag(0).slice(0, 7)) { await p.click('#v-training .mnav [data-m="prev"]'); await p.waitForTimeout(80); }
  await p.click('#v-training [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-o="einheiten"]'); await p.waitForTimeout(60);
  P.ok('… vergangene Einheiten behalten ihren Namen', (await text(p, '#o-mehr')).indexOf(namen0[0]) >= 0, (await text(p, '#o-mehr')).slice(0, 200));

  /* 8. Archiv: Liste in alter Reihenfolge, Zurückholen hängt hinten an, Rückgängig */
  await p.click('#o-gen [data-og="archiv"]'); await p.waitForTimeout(80);
  const ar = await p.$$eval('#ar-list [data-ar]', l => l.map(b => [b.dataset.ar, b.querySelector('.l>span').textContent, b.querySelector('small').textContent, b.querySelector('b').textContent]));
  P.ok('Archiv: seine Einheiten in alter Reihenfolge, je Zeile Übungen und zuletzt, „Zurückholen“', await offen('#arsheet') && (await text(p, '#arsheet h2')) === 'Archiv' && gleich(ar.map(x => x[0]), aktiv0) && gleich(ar.map(x => x[1]), namen0) &&
    ar.every(x => /^\d+ Übungen · zuletzt\u00a0/.test(x[2]) && x[3] === 'Zurückholen'), JSON.stringify(ar));
  await p.click('#ar-list [data-ar="' + aktiv0[0] + '"]'); await p.waitForTimeout(150);
  s = await gespeichert(p);
  const zuletzt = id => Object.keys(K0.meta).filter(d => K0.meta[d].plan === id).sort().pop();
  P.ok('Zurückholen: ohne a, hinten an (o 5), alt = sein letzter Tag, Name des Plans bleibt; Liste und Zeile zählen 2, Hinweis „Zurückgeholt“', !('a' in s.K.plans[aktiv0[0]]) && s.K.plans[aktiv0[0]].o === 5 &&
    s.K.plans[aktiv0[0]].alt === zuletzt(aktiv0[0]) && s.K.pn === 'Ober- und Unterkörper' && (await p.$$('#ar-list [data-ar]')).length === aktiv0.length - 1 &&
    (await text(p, '#o-gen [data-og="archiv"]')) === 'Archiv ' + (aktiv0.length - 1) && /Zurückgeholt/.test(await text(p, '#toast')), JSON.stringify(s.K.plans[aktiv0[0]]).slice(0, 120) + ' ' + await text(p, '#toast'));
  P.ok('… im Plan als letzte Einheit', (await p.$$eval('#o-items .prow b', l => l.map(b => b.firstChild.textContent))).pop() === namen0[0], await text(p, '#o-items'));
  await p.click('#toast button'); await p.waitForTimeout(150);
  P.ok('… Rückgängig: wieder im Archiv', gleich((await gespeichert(p)).K, pz.K));
  /* Alle zurückholen: die letzte schließt das Blatt, die Zeile „Archiv“ verschwindet (Rückgängig hat die Blätter geschlossen). Die letzte alte Einheit heute trainiert (vor dem
     Archiv): Zurückgeholt bringt sie ihre Tage nicht in die Runde mit (Abnahme P4: sonst galt die Runde als voll, kein „starten“ bis Montag) */
  await blaetterZu(p); await p.evaluate(([id, d]) => { const x = JSON.parse(localStorage.getItem('takt.v1')); x.K.log[d] = {}; x.K.plans[id].items.forEach(it => { x.K.log[d][it.id] = [[50, 10], [50, 9]]; }); x.K.meta[d] = { plan: id, dur: 3000 }; localStorage.setItem('takt.v1', JSON.stringify(x)); }, [aktiv0[2], tag(0)]);
  await p.reload(); await p.waitForTimeout(250);
  await planBlatt(); await p.click('#o-gen [data-og="archiv"]'); await p.waitForTimeout(80);
  for (const id of aktiv0) { await p.click('#ar-list [data-ar="' + id + '"]'); await p.waitForTimeout(100); }
  s = await gespeichert(p);
  P.ok('… alle zurück: Blatt zu, keine Zeile „Archiv“, o 5–7 in alter Reihenfolge, alt je ihr letzter Tag', !(await offen('#arsheet')) && !(await p.$('#o-gen [data-og="archiv"]')) && aktiv0.map(id => s.K.plans[id].o).join() === '5,6,7' &&
    s.K.plans[aktiv0[2]].alt === tag(0) && s.K.plans[aktiv0[1]].alt === zuletzt(aktiv0[1]), aktiv0.map(id => s.K.plans[id].o + ' ' + s.K.plans[id].alt).join());
  await kraft();
  P.ok('… Gym-Seite: alle sieben Einheiten offen (die alten Tage der zurückgeholten zählen nicht für die Runde)', (await reihe()).split(' | ').length === 7 && !/:done/.test(await reihe()), await reihe());
  P.ok('… die neuen Einheiten noch im Plan: der Name des Plans bleibt der des Splits', s.K.pn === 'Ober- und Unterkörper', s.K.pn);
  /* Die neuen wieder weg: Sind nur noch seine alten im Plan, heißt er wieder wie früher (pn; ohne eigenen Namen fehlt pn wie vorher) */
  await blaetterZu(p); await p.evaluate(ids => { const x = JSON.parse(localStorage.getItem('takt.v1')); ids.slice(1).forEach(id => { x.K.plans[id] = null; }); localStorage.setItem('takt.v1', JSON.stringify(x)); }, neu7);
  await p.reload(); await p.waitForTimeout(250);
  await planBlatt(); await p.click('#o-items .o-go[data-id="' + neu7[0] + '"]'); await p.waitForTimeout(150); await p.click('#p-del'); await p.click('#p-del'); await p.waitForTimeout(150);
  s = await gespeichert(p);
  P.ok('… die letzte neue aus dem Plan genommen: der Plan heißt wieder wie früher', (s.K.pn || null) === (K0.pn || null) && !s.K.plans[neu7[0]] && aktiv0.every(id => s.K.plans[id] && !s.K.plans[id].a), String(s.K.pn));
  P.ok('… im Blatt „Plan“ darunter steht im Feld wieder der alte Name (N4)', await offen('#osheet') && (await p.inputValue('#o-name')) === (K0.pn || ''), await p.inputValue('#o-name'));
  await p.click('#toast button'); await p.waitForTimeout(150);
  const s8 = await gespeichert(p);
  P.ok('… Rückgängig: die Einheit und der Name des Splits wieder da', s8.K.pn === 'Ober- und Unterkörper' && !!s8.K.plans[neu7[0]], String(s8.K.pn));
  await blaetterZu(p); await p.evaluate(d => localStorage.setItem('takt.v1', d), JSON.stringify(Object.assign({}, st0, { E: Object.assign({}, st0.E, { gen: g4 }) }))); await p.reload(); await p.waitForTimeout(250);

  /* 9. Einheiten anhängen: seine bleiben vorn, neue dahinter, Name des Plans bleibt */
  await erstellen();
  P.ok('Vorbelegt mit den letzten Antworten', gleich(await gedrueckt(), { t: ['4'], m: ['60'], z: ['m'], e: ['f'], o: ['s'] }), JSON.stringify(await gedrueckt()));
  await p.click('#g-los'); await p.waitForTimeout(60); await p.click('#g-ok'); await p.waitForTimeout(100); await p.click('#gw-dran'); await p.waitForTimeout(200);
  s = await gespeichert(p);
  const dran = Object.keys(s.K.plans).filter(id => s.K.plans[id]).sort((a, b) => s.K.plans[a].o - s.K.plans[b].o);
  P.ok('Einheiten anhängen: seine drei vorn wie vorher, vier neue mit o 4–7, kein Archiv, Name des Plans unverändert', gleich(dran.slice(0, 3), aktiv0) && aktiv0.every(id => gleich(s.K.plans[id], K0.plans[id])) &&
    dran.slice(3).map(id => s.K.plans[id].o).join() === '4,5,6,7' && !Object.values(s.K.plans).some(x => x && x.a) && (s.K.pn || '') === (K0.pn || ''), dran.map(id => s.K.plans[id].n + ' ' + s.K.plans[id].o).join());
  await p.click('#toast button'); await p.waitForTimeout(150);
  P.ok('… Rückgängig: K wie vorher', gleich((await gespeichert(p)).K, K0));
  /* Gleicher Name beim Anhängen: bekommt „ 2“ */
  await blaetterZu(p); await p.evaluate(() => { const d = JSON.parse(localStorage.getItem('takt.v1')); const id = Object.keys(d.K.plans)[0]; d.K.plans[id].n = 'Oberkörper A'; localStorage.setItem('takt.v1', JSON.stringify(d)); }); await p.reload(); await p.waitForTimeout(250);
  await erstellen(); await p.click('#g-los'); await p.waitForTimeout(60); await p.click('#g-ok'); await p.waitForTimeout(100); await p.click('#gw-dran'); await p.waitForTimeout(200);
  s = await gespeichert(p);
  P.ok('… ein gleicher Name bekommt „ 2“', Object.values(s.K.plans).filter(x => x && x.n === 'Oberkörper A 2').length === 1 && Object.values(s.K.plans).filter(x => x && x.n === 'Oberkörper A').length === 1,
    Object.values(s.K.plans).map(x => x.n).join());

  /* 10. Archiv übersteht Neuladen, Einlesen und eine alte Sicherung */
  await blaetterZu(p); await p.evaluate(d => localStorage.setItem('takt.v1', d), JSON.stringify(pz)); await p.reload(); await p.waitForTimeout(250);
  s = await gespeichert(p);
  P.ok('Neuladen: a bleibt', aktiv0.every(id => s.K.plans[id].a === 1) && gleich(s.K, pz.K));
  const einlesen = async datei => { await blaetterZu(p); await p.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(Object.assign({ app: 'takt', v: 1, routines: [] }, datei))) }); await p.waitForTimeout(400); };
  await einlesen({ K: K0 });
  s = await gespeichert(p);
  P.ok('alte Sicherung (dieselben Einheiten ohne a) einlesen: das Archiv bleibt, nichts doppelt', aktiv0.every(id => s.K.plans[id].a === 1) && Object.keys(s.K.plans).length === Object.keys(pz.K.plans).length, Object.values(s.K.plans).map(x => x.n + (x.a ? '*' : '')).join());
  const fremd = JSON.parse(JSON.stringify(K0)); const umb = {}; Object.keys(fremd.plans).forEach(id => { umb['z' + id] = fremd.plans[id]; }); fremd.plans = umb; fremd.log = {}; fremd.meta = {};
  await einlesen({ K: fremd });
  s = await gespeichert(p);
  /* Bauplan (Risiken): gleicheNamen vergleicht nur mit aktiven Einheiten; eine Datei mit dem Namen einer Einheit im Archiv legt sie neu an. Festgehalten, nicht geändert (Für morgen). */
  P.ok('… Einheit gleichen Namens unter anderer Kennung: kommt neu dazu, die im Archiv bleibt unverändert (festgehalten)', aktiv0.every(id => gleich(s.K.plans[id], pz.K.plans[id])) &&
    Object.keys(s.K.plans).filter(id => id[0] === 'z' && s.K.plans[id] && !s.K.plans[id].a).length === aktiv0.length, Object.keys(s.K.plans).join());
  P.ok('keine Fehler (seine Daten)', !o.fehler.length, o.fehler.join());
  await o.browser.close();
  /* Sicherung mit Archiv in eine leere App: a, E.gen und E.dlr kommen an */
  const o10 = await oeffnen(), q = o10.page;
  await q.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, routines: [], K: pz.K, E: pz.E })) }); await q.waitForTimeout(400);
  const s10 = await gespeichert(q);
  P.ok('Sicherung mit Archiv in eine leere App: Einheiten mit a, E.gen und E.dlr tief gleich', gleich(s10.K.plans, pz.K.plans) && gleich(s10.E.gen, pz.E.gen) && s10.E.dlr === 6, JSON.stringify(s10.E));
  /* Alte Daten ohne die neuen Felder: Laden und Speichern lässt K und E tief gleich */
  await blaetterZu(q); const alt = sein(); alt.E = { hapt: 0 };
  await q.evaluate(d => localStorage.setItem('takt.v1', d), JSON.stringify(alt)); await q.reload(); await q.waitForTimeout(300);
  await q.click('.tab[data-view="training"]'); await q.waitForTimeout(80); await q.click('#v-training [data-k="ordnen"]'); await q.click('#o-gen [data-og="gen"]'); await q.waitForTimeout(60); await q.click('#gs-close'); await q.waitForTimeout(60);
  const s11 = await gespeichert(q);
  P.ok('alte Daten: Blatt öffnen und schließen ändert nichts, K und E tief gleich (kein gen, kein dlr, kein a)', gleich(s11.K, Object.assign({ aus: {}, uhr: {}, drAlt: (await (pg => pg.evaluate(() => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }))(q)) /* seit 18.12. vom Start gesetzt */ }, alt.K)) && gleich(s11.E, Object.assign({ aus: {}, weg: {} }, alt.E)), JSON.stringify(s11.E));
  P.ok('keine Fehler (Einlesen, alte Daten)', !o10.fehler.length, o10.fehler.join());
  await o10.browser.close();

  /* 11. ?gym: Plan erstellen geht auch im eingebetteten Gym */
  const o12 = await oeffnen({ url: APP + '?gym', daten: leer() }); p = o12.page;
  await p.click('#v-training [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(80);
  await p.click('#g-los'); await p.waitForTimeout(60); await p.click('#g-ok'); await p.waitForTimeout(150);
  s = await gespeichert(p);
  P.ok('?gym: Plan erstellen und übernehmen', Object.values(s.K.plans).filter(Boolean).length === 3 && !(await offen('#gsheet')) && !o12.fehler.length, Object.values(s.K.plans).map(x => x.n).join() + ' ' + o12.fehler.join());
  await o12.browser.close();

  /* 12. 320 px: nichts steht seitlich über, Fragen und Vorschau; Beispieldaten mit Archiv */
  const o13 = await oeffnen({ daten: beispiel(), breite: 320, hell: true }); p = o13.page;
  await planBlatt();
  P.ok('Beispieldaten: Zeile „Archiv 1“', (await text(p, '#o-gen [data-og="archiv"]')) === 'Archiv 1', await text(p, '#o-gen'));
  const breit = () => p.evaluate(() => { const d = document.querySelector('#gsheet'); return [...d.querySelectorAll('.chip, .gv-e li, .gv-m li, .fuss button')].filter(e => e.getClientRects().length).every(e => e.getBoundingClientRect().right <= d.getBoundingClientRect().right + 0.5) && d.scrollWidth <= d.clientWidth + 1; });
  await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(80);
  const b1 = await breit();
  await p.click('#g-body [data-g="t"][data-v="6"]'); await p.click('#g-body [data-g="e"][data-v="e"]'); await p.click('#g-los'); await p.waitForTimeout(80);
  const b2 = await breit(), h = await p.$$eval('#g-body [data-gv]', l => l.map(b => b.getBoundingClientRect().height));
  P.ok('320 px: Fragen und Vorschau ohne seitlichen Überstand, Zeilen mindestens 44 px', b1 && b2 && h.length > 20 && Math.min(...h) >= 44, [b1, b2, Math.min(...h)].join());
  /* 13. Archiv aus mehreren Runden (Abnahme P4, Runde 2: gemischt, gleiche Namen nicht zu unterscheiden; bei 320 px brach „7.“ | „Dez.“ um): a zählt die Runde, die letzte steht
     zuerst, je Runde der Name des Plans darüber; das Datum bricht nicht um */
  const neuerPlan = async t => { await erstellen(); await p.click('#g-body [data-g="t"][data-v="' + t + '"]'); await p.click('#g-body [data-g="e"][data-v="f"]'); await p.click('#g-los'); await p.waitForTimeout(80);
    await p.click('#g-ok'); await p.waitForTimeout(100); await p.click('#gw-neu'); await p.waitForTimeout(200); };
  await neuerPlan(3); await neuerPlan(2);
  s = await gespeichert(p);
  const rd = n => Object.keys(s.K.plans).filter(id => s.K.plans[id] && s.K.plans[id].a === n).map(id => s.K.plans[id].n).sort().join();
  P.ok('Zweimal „Als neuen Plan“: a = Runde (Beispiel 1, seine 2, die ersten neuen 3), Name des Plans je Runde', rd(1) === 'Ganzkörper' && rd(2) === 'Beine,Oberkörper' && rd(3) === 'Ganzkörper,Oberkörper,Unterkörper' &&
    Object.values(s.K.plans).filter(x => x && x.a === 3).every(x => x.pn === 'Ober-, Unter-, Ganzkörper') && s.K.pn === 'Ganzkörper', [rd(1), rd(2), rd(3), s.K.pn].join(' | '));
  await planBlatt(); await p.click('#o-gen [data-og="archiv"]'); await p.waitForTimeout(100);
  const gr = await p.evaluate(() => [...document.querySelectorAll('#ar-list > h2.sec')].map(h => [h.textContent, [...h.nextElementSibling.querySelectorAll('.l>span')].map(x => x.textContent)]));
  const kl = await p.$$eval('#ar-list small', l => l.map(x => x.textContent));
  P.ok('… Archiv: die letzte Runde zuerst, je Runde der Name des Plans, darin die alte Reihenfolge', gleich(gr, [['Ober-, Unter-, Ganzkörper', ['Oberkörper', 'Unterkörper', 'Ganzkörper']], ['Plan', ['Beine', 'Oberkörper']], ['Plan', ['Ganzkörper']]]), JSON.stringify(gr));
  P.ok('… „zuletzt“ und Datum ohne Umbruch (geschützte Leerzeichen)', kl.filter(x => /zuletzt/.test(x)).length >= 2 && kl.every(x => !/zuletzt/.test(x) || /· zuletzt\u00a0[^ ]+$/.test(x)), JSON.stringify(kl));
  P.ok('keine Fehler (320 px, Beispieldaten)', !o13.fehler.length, o13.fehler.join());
  await o13.browser.close();

  /* 14. N4: Sind alle Einheiten weg und hieß der Plan nur nach dem Split, geht der Name mit (sonst stand „Ganzkörper“ über einem leeren Plan); einen eigenen Namen behält er */
  const o14 = await oeffnen({ daten: leer() }); p = o14.page;
  const allesWeg = async () => { await planBlatt(); for (const id of await p.$$eval('#o-items .o-go', l => l.map(b => b.dataset.id))) { await p.click('#o-items .o-go[data-id="' + id + '"]'); await p.waitForTimeout(120); await p.click('#p-del'); await p.click('#p-del'); await p.waitForTimeout(150); } };
  await erstellen(); await p.click('#g-los'); await p.waitForTimeout(60); await p.click('#g-ok'); await p.waitForTimeout(150);
  P.ok('leere App: Plan übernommen, Name „Ganzkörper“ auch im Feld', (await gespeichert(p)).K.pn === 'Ganzkörper' && (await p.inputValue('#o-name')) === 'Ganzkörper', await p.inputValue('#o-name'));
  await allesWeg(); s = await gespeichert(p); const zu14 = !(await offen('#osheet')); await planBlatt();
  P.ok('alle Einheiten gelöscht: das Blatt „Plan“ schließt, kein Name des Plans mehr, wieder geöffnet ist das Feld leer', zu14 && !s.K.pn && !Object.values(s.K.plans).some(Boolean) && (await p.inputValue('#o-name')) === '', zu14 + ' ' + String(s.K.pn) + ' | ' + await p.inputValue('#o-name'));
  await blaetterZu(p); await erstellen(); await p.click('#g-los'); await p.waitForTimeout(60); await p.click('#g-ok'); await p.waitForTimeout(150);
  await p.fill('#o-name', 'Mein Plan'); await p.keyboard.press('Enter'); await allesWeg(); s = await gespeichert(p); await planBlatt();
  P.ok('… ein eigener Name bleibt, auch im Feld', s.K.pn === 'Mein Plan' && (await p.inputValue('#o-name')) === 'Mein Plan', String(s.K.pn));
  P.ok('keine Fehler (Name des Plans)', !o14.fehler.length, o14.fehler.join());
  await o14.browser.close();

  /* 15. N3 und N4 über alle Kombinationen (5 × 5 Tage/Minuten × 3 Ziele × 3 Erfahrungen × 3 Orte × ohne oder ein Schwerpunkt = 5400 Pläne, Beispieldaten) an einer Kopie der App
     mit freigelegtem Generator, nachgerechnet aus dem Katalog:
     N3: je Einheit jede Bewegung höchstens einmal (gleiches Muster, Isolation gleicher Zielmuskel), höchstens Minuten / 15 + 3 Übungen (60 min: 7);
     N4: über 135 min die Woche jeder Schwerpunkt mindestens Mitte der übrigen + 2 (höchstens das obere Ende seines Bands), nie unter der Mitte. Ausgenommen, festgehalten für morgen:
     Einheiten von 30 min (das Gerüst füllt sie), zwei Tage (eine Bewegung je Einheit, höchstens 3 Sätze) und Kraft bis 135 min (die Hauptübungen füllen die Zeit) */
  const dir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'gen-')), i15 = HTML.lastIndexOf('})();\n</script>');
  fs.writeFileSync(path.join(dir, 'index.html'), HTML.slice(0, i15) + 'window.__gen = { genPlan, genMuster, genBaender };\n' + HTML.slice(i15));
  const o15 = await oeffnen({ url: 'file://' + path.join(dir, 'index.html'), daten: beispiel() });
  const pruefN = (q, nurStudio, paare) => q.evaluate(([nurStudio, paare]) => {
    const P = window.__gen, F = ['brust', 'ruecken', 'schultern', 'arme', 'beine', 'gesaess', 'bauch'], out = {}, add = (n, x) => { (out[n] = out[n] || []).push(x); };
    const MUS = { brust: ['brust'], ruecken: ['lat', 'ruecken_oben'], schulter_seite: ['schulter_seite'], schulter_hinten: ['schulter_hinten'], bizeps: ['bizeps'], trizeps: ['trizeps'], quadrizeps: ['quadrizeps'], beinbeuger: ['beinbeuger'], gesaess: ['gesaess'], waden: ['waden'], bauch: ['bauch'] };
    const FM = { brust: ['brust'], ruecken: ['ruecken'], schultern: ['schulter_seite', 'schulter_hinten'], arme: ['bizeps', 'trizeps'], beine: ['quadrizeps', 'beinbeuger'], gesaess: ['gesaess'], bauch: ['bauch'] };
    const anteil = (k, ms) => Math.max(0, ...ms.map(m => k.m.indexOf(m) >= 0 ? 1 : k.m2.indexOf(m) >= 0 ? 0.5 : 0));
    let n = 0, frei = 0;
    const FL = nurStudio ? [[]] : paare ? F.flatMap((a, j) => F.slice(j + 1).map(b => [a, b])) : [[]].concat(F.map(x => [x]));
    for (const t of [2, 3, 4, 5, 6]) for (const m of [30, 45, 60, 75, 90]) for (const z of ['m', 'k', 'f']) for (const e of ['a', 'f', 'e']) for (const o of (nurStudio ? ['s'] : ['s', 'h', 'k'])) for (const f of FL) {
      if (nurStudio && (z === 'k' || t % 2)) continue;
      /* Paare: nur, was unter die Regel fällt (ab 3 Tagen und 45 min), je Tage, Minuten, Ziel und Paar eine Erfahrung und ein Ort im Wechsel (1008 Pläne, sonst dauerte es 5 min) */
      if (paare) { const j = FL.indexOf(f), zi = 'mkf'.indexOf(z); if (t < 3 || m < 45 || 'afe'.indexOf(e) !== (t + m / 15 + zi + j) % 3 || 'shk'.indexOf(o) !== (2 * t + m / 15 + zi + Math.floor(j / 3)) % 3) continue; }
      const g = { t, m, z, e, o, f }, key = t + '×' + m + ' ' + z + e + o + (f[0] ? ' ' + f.join('+') : ''), v = P.genPlan(g); n++;
      if (nurStudio) { const sig = u => u.items.map(it => it.k && it.k.id).join(); const L = v.units.length, pr = L === 4 ? [[0, 2], [1, 3]] : L === 6 ? [[0, 3], [1, 4], [2, 5]] : [];
        pr.forEach(([a, b]) => { if (sig(v.units[a]) === sig(v.units[b])) add('A und B gleich', key + ' ' + v.units[a].n); }); continue; }
      v.units.forEach(u => {
        const mu = u.items.filter(it => it.k).map(it => P.genMuster(it.k)), d = mu.filter((x, i) => mu.indexOf(x) !== i);
        if (d.length) add('N3 Bewegung doppelt', key + ' ' + u.n + ' ' + d.join());
        if (u.items.length > Math.floor(m / 15) + 3) add('N3 zu viele Übungen', key + ' ' + u.n + ' ' + u.items.length);
        const dz = x => u.items.filter(it => it.k && new RegExp('^' + x).test(it.k.mu)).length;   // Abnahme N4: Oberkörpertag mit drei Drückübungen gegen ein Rudern
        if (!/^Drücken/.test(u.n) && dz('druecken') - dz('ziehen') >= 2) add('zwei Drückübungen mehr als Züge', key + ' ' + u.n);
      });
      const fm = [].concat(...f.map(x => FM[x])); if (!fm.length) continue;
      const bd = P.genBaender(g), ist = {}; Object.keys(bd).forEach(G => { ist[G] = v.units.reduce((s, u) => s + u.items.reduce((a, it) => a + (it.k ? it.sets * anteil(it.k, MUS[G]) : 0), 0), 0); });
      const rest = Object.keys(bd).filter(G => fm.indexOf(G) < 0).map(G => ist[G]).sort((a, b) => a - b), mitte = (rest[(rest.length - 1) >> 1] + rest[rest.length >> 1]) / 2;
      const tw = v.units.length * m, aus = m <= 30 || v.units.length <= 2 || (z === 'k' && tw <= 135);
      /* zwei Schwerpunkte (Abnahme N4, Runde 1): Kraft bis 180 min (die Hauptübungen füllen zwei von drei Einheiten) ganz ausgenommen; mit Schultern (drei oder vier Schwerpunkt-
         Muskeln in Einheiten mit höchstens Minuten / 15 + 3 Übungen) nie unter der Mitte, Mitte + 2 aber nicht für jeden */
      const aus2 = paare && z === 'k' && tw <= 180, mitS = paare && f.indexOf('schultern') >= 0;
      fm.forEach(G => { const w = ist[G], unter = w < mitte - 1e-9, nicht2 = tw > 135 && w < Math.min(bd[G][1], mitte + 2) - 1e-9;
        if (unter || nicht2) { if (aus || aus2 || (!unter && mitS)) frei++; else add(unter ? 'N4 Schwerpunkt unter der Mitte' : 'N4 Schwerpunkt nicht Mitte + 2', key + ' ' + G + ' ' + w + ' Mitte ' + mitte); } });
    }
    return { n, frei, out };
  }, [nurStudio, paare]);
  const r15 = await pruefN(o15.page, false), zeig = r => Object.keys(r.out).map(k => r.out[k].length + ' ' + k + ': ' + r.out[k].slice(0, 3).join(' · ')).join('\n            ');
  P.ok('N3: ' + r15.n + ' Pläne, je Einheit jede Bewegung einmal, höchstens Minuten / 15 + 3 Übungen', r15.n === 5400 && !r15.out['N3 Bewegung doppelt'] && !r15.out['N3 zu viele Übungen'], zeig(r15));
  P.ok('Drücken und Ziehen: keine Einheit (außer dem Drücken-Tag) mit zwei Drückübungen mehr als Zügen', !r15.out['zwei Drückübungen mehr als Züge'], zeig(r15));
  P.ok('N4: Schwerpunkt über 135 min die Woche mindestens Mitte der übrigen + 2, nie unter der Mitte (ausgenommen 30 min, zwei Tage, Kraft bis 135 min)', !r15.out['N4 Schwerpunkt unter der Mitte'] && !r15.out['N4 Schwerpunkt nicht Mitte + 2'], zeig(r15));
  /* 4725 Pläne mit Schwerpunkt, 6075 Schwerpunkt-Muskeln; Stand 13.12.: 183 ausgenommen (fast alle 30 min mit Schwerpunkt Schultern oder Bauch). Wächst die Zahl, ist etwas schlechter geworden. */
  P.ok('… die Ausnahmen bleiben selten (höchstens 200 von 6075 Schwerpunkt-Muskeln)', r15.frei <= 200, String(r15.frei));
  /* Zwei Schwerpunkte (21 Paare; Abnahme N4, Runde 1: 58 Pläne verfehlten die Regel, ungetestet) */
  const r15p = await pruefN(o15.page, false, true);
  P.ok('N4: zwei Schwerpunkte (' + r15p.n + ' Pläne ab 3 × 45 min): über 135 min jeder mindestens Mitte + 2, nie unter der Mitte (ausgenommen Kraft bis 180 min; mit Schultern nur „nie unter der Mitte“)',
    r15p.n === 1008 && !r15p.out['N4 Schwerpunkt unter der Mitte'] && !r15p.out['N4 Schwerpunkt nicht Mitte + 2'], zeig(r15p));
  P.ok('… die Ausnahmen bleiben selten (höchstens 120 von rund 2300 Schwerpunkt-Muskeln)', r15p.frei <= 120, String(r15p.frei));
  await o15.browser.close();
  /* Ohne Verlauf im Studio, Muskelaufbau und Fit, 4 und 6 Tage: Einheit A und B unterscheiden sich (eine andere Variante derselben Bewegung) */
  const o16 = await oeffnen({ url: 'file://' + path.join(dir, 'index.html'), daten: leer() });
  const r16 = await pruefN(o16.page, true);
  P.ok('N4: ohne Verlauf im Studio (Muskelaufbau, Fit; 4 und 6 Tage) sind Einheit A und B nie gleich', r16.n > 0 && !r16.out['A und B gleich'], zeig(r16));
  await o16.browser.close(); fs.rmSync(dir, { recursive: true, force: true });
  await P.ende(null, []);
});
