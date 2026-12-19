// Reiche Beispieldaten für den Darstellungs-Durchgang (erfundene Werte): tests/daten.js, dazu Nächte, VO2max, Läufe mit Details, Wochenplan, Arbeit, Uni, Termine.
// VAR=lang: lange Namen und große Zahlen.
const { beispiel } = require('../daten');
const { tag } = require('../lib');
const pad = n => String(n).padStart(2, '0');
function voll() {
  const d = beispiel();
  // Gesundheit: 200 Tage Nächte mit Phasen, Ruhepuls, Schritten, Trainingsminuten
  const kp = {}, vo = {};
  for (let i = 0; i < 200; i++) {
    const k = tag(i), t = new Date(k + 'T12:00:00'), m = new Date(t); m.setHours(0, 0, 0, 0);
    const a = m.getTime() - 36e5 * (0.5 + (i % 4) * 0.25), b = m.getTime() + 36e5 * (6.5 + (i % 5) * 0.3);
    const sl = Math.round((b - a) / 6e4) - 22 - (i % 6) * 3;
    const pt = 55 + (i * 7) % 40, pr = 80 + (i * 5) % 45, pw = 14 + (i * 3) % 25, pk = Math.max(60, sl - pt - pr);
    kp[k] = { sl, na: a, nb: b, nv: 46 + (i * 3) % 14 + (i ? 0 : -9), nh: 50 + i % 5, nq: 46 + i % 5, no: 95.5 + (i % 4) * 0.4, nr: 13.5 + (i % 4) * 0.3, nt: 34.4 + (i % 3) * 0.15 + (i ? 0 : 0.6),
      pw, pr, pk, pt, rp: 52 + (i * 2) % 6, hv: 50 + i % 9, sc: 6500 + (i * 613) % 7000, ex: 20 + (i * 11) % 60, wz: 1 + i % 4, lt: 25 + (i * 3) % 30 };
    if (i % 6 === 0) vo[k] = Math.round((47.5 - i * 0.012 + Math.sin(i) * 0.4) * 10) / 10;
  }
  d.T.kp = kp; d.T.vo = vo; d.T.rp = 54;
  // Läufe: Zone 2 und Intervalle mit Details
  const ku = n => ({ z: 30, v: Array.from({ length: n }, (_, i) => 95 + Math.round(Math.sin(i / 3) * 12)), p: Array.from({ length: n }, (_, i) => 138 + Math.round(i / 3) + (i % 4)) });
  const hz = () => [110].concat(Array.from({ length: 70 }, (_, i) => Math.round(120 * Math.exp(-Math.pow((i - 35) / 14, 2)))));
  Object.keys(d.T.runs).forEach((id, j) => { const r = d.T.runs[id]; r.a = j % 3 === 1 ? 'is' : 'z2'; r.dv = 2; r.h = 'H-' + id; r.hz = hz(); r.dr = 2.5 + j * 0.6; r.ku = ku(50); r.sl = 1.08 + j * 0.01; r.bk = 245 - j; r.vo = 8.4; r.pw = 265 + j * 3; r.st = 4800; r.hm = 30 + j * 4;
    if (r.a === 'is') r.iv = [[1000, 252, 172, 120], [1000, 250, 175, 120], [1000, 249, 177, 120], [1000, 247, 179, 0]]; });
  for (let j = 8; j < 30; j++) d.T.runs['c' + j] = { d: tag(30 + j * 5), m: 5200 + (j % 5) * 700, s: 1700 + (j % 5) * 260, hr: 148 - j % 6, a: j % 3 === 1 ? 'is' : 'z2' };
  // Wochenplan dieser Woche und zwei Wochen davor
  const mo = n => { const x = new Date(); x.setHours(12, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7) - 7 * n); return x; };
  const key = x => x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  const plus = (x, n) => { const y = new Date(x); y.setDate(y.getDate() + n); return y; };
  d.N.wp = {};
  for (let w = 0; w < 3; w++) { const m = mo(w), a = {};
    [['Vorlesung Prothetik nacharbeiten', 'uni', 0], ['Fragebogen fertigstellen', 'prom', 1], ['Gym Oberkörper', 'sport', 1], ['Altklausur durchgehen', 'uni', 2], ['Lauf Zone 2', 'sport', 3], ['Wäsche', '', 3], ['Literatur zu Kapitel 2 sichten und zusammenfassen', 'prom', 4], ['Gym Beine', 'sport', 5], ['Wocheneinkauf', '', 6]]
      .forEach((q, i) => { a['a' + i] = { x: q[0], b: q[1], t: key(plus(m, q[2])), o: i, c: 1 }; if (w > 0 || q[2] < ((new Date().getDay() + 6) % 7)) a['a' + i].e = key(plus(m, q[2])); });
    d.N.wp[key(m)] = { a }; if (w > 0) d.N.wp[key(m)].z = 1; }
  // Arbeit und Uni
  d.N.work = { rate: 1450, e: {} };
  for (let i = 0; i < 14; i++) d.N.work.e['w' + i] = { d: tag(2 + i * 6), a: 900, b: 1200, p: i % 2 ? 15 : 0, r: 1450 };
  d.N.uni = { e: {} };
  [['kons', 400, 'Füllung 36'], ['kons', 250, ''], ['paro', 300, 'PZR'], ['proth', 350, 'Krone 46 Präparation und Abformung'], ['paro', 150, ''], ['kons', 500, 'Endo 11']].forEach((q, i) => { d.N.uni.e['u' + i] = { d: tag(3 + i * 9), f: q[0], p: q[1], n: q[2] }; });
  d.E = { geb: '2001-03-15', sex: 'm' };
  if (process.env.VAR === 'lang') {   // lange Namen und große Zahlen
    d.K.ex.e1.n = 'Schrägbankdrücken Kurzhanteln mit Pause'; d.K.ex.e2.n = 'Bulgarische Split-Kniebeuge Multipresse'; d.K.ex.e3.n = 'Klimmzüge weit mit Obergriff und Zusatzgewicht'; d.K.ex.e4.n = 'Schulterdrücken Kurzhantel sitzend';
    d.K.plans.p1.n = 'Oberkörper Schwerpunkt Brust und Rücken'; d.K.plans.p2.n = 'Unterkörper und Extremitäten lang';
    d.MF.fixed.f1.name = 'Gehalt Zahnarztpraxis und Nebentätigkeit'; d.MF.fixed.f1.amount = 1234567; d.MF.fixed.f2.name = 'Miete inklusive Nebenkosten und Stellplatz'; d.MF.fixed.f2.amount = 162050; d.MF.fixed.f4.name = 'Haftpflicht- und Hausratversicherung';
    d.MF.budgets.essen = 123400;
    Object.keys(d.MY).forEach(y => { const tx = d.MY[y].tx; Object.keys(tx).forEach((id, i) => { if (i % 3 === 0) tx[id].n = 'Supermarkt am Hauptbahnhof Frankfurt Wocheneinkauf'; if (i % 4 === 0) tx[id].a = tx[id].a * 37; }); });
    Object.keys(d.W.entries).forEach(k => { d.W.entries[k] = Math.round((d.W.entries[k] + 28.3) * 10) / 10; }); d.W.goal = 99.5; d.W.goalFrom = 118.4;
    Object.keys(d.T.runs).forEach((id, j) => { const r = d.T.runs[id]; r.m = r.m * 4 + 195; r.s = r.s * 4 + 61; if (r.iv) r.iv = r.iv.concat(r.iv, r.iv); });
    d.N.notes.n1.x = 'Gliederung der Dissertation: Einleitung, Stand der Forschung, Methode, Ergebnisse, Diskussion, Limitationen und Ausblick auf weitere Studien'; d.N.notes.n2.x = 'Donaudampfschifffahrtsgesellschaftskapitänsmützenabzeichenhersteller';
    Object.keys(d.N.work.e).forEach(id => { d.N.work.e[id].r = 12550; d.N.work.e[id].u = 123456; });
    d.N.uni.e.u0.n = 'Kompositfüllung 36 mesial-okklusal-distal mit Kofferdam und Matrize';
    Object.values(d.N.wp).forEach(w => { w.a.a0.x = 'Vorlesung Zahnärztliche Prothetik und Werkstoffkunde nacharbeiten und zusammenfassen'; });
  }
  return d;
}
// iPhone-Hülle nachstellen (Kalender, Health)
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
function termine() {
  const um = (n, h, m = 0) => { const x = new Date(); x.setHours(h, m, 0, 0); x.setDate(x.getDate() + n); return x.getTime(); };
  return { recht: 'an', von: um(-365, 0), bis: um(395, 0), liste: [
    { id: 'a', s: um(0, 14), e: um(0, 15, 30), t: process.env.VAR === 'lang' ? 'Zahnärztliche Kontrolle und professionelle Zahnreinigung' : 'Zahnarzt', o: process.env.VAR === 'lang' ? 'Gemeinschaftspraxis am Hauptbahnhof, Kaiserstraße 123' : 'Praxis Mitte', w: 1, er: 60, k: 'Privat', f: '#FF3B30' },
    { id: 'b', s: um(0, 0), e: um(0, 23, 59), t: 'Geburtstag Mama', g: 1, k: 'Geburtstage', f: '#8E8E93' },
    { id: 'c', s: um(0, 18), e: um(0, 19, 30), t: 'Besprechung Promotion mit Betreuer und Arbeitsgruppe', w: 1, k: 'Uni', f: '#0A84FF' },
    { id: 'd', s: um(1, 9), e: um(1, 11), t: 'Seminar', w: 1, r: 1, k: 'Uni', f: '#0A84FF' },
    { id: 'e', s: um(2, 17), e: um(2, 20), t: 'Arbeit', w: 1, k: 'Arbeit', f: '#34C759' },
    { id: 'f', s: um(5, 0), e: um(7, 23, 59), t: 'Kurztrip', g: 1, w: 1, k: 'Privat', f: '#FF3B30' } ] };
}
module.exports = { voll, huelle, termine };
