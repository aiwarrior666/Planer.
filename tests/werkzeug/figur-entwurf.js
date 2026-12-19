// Neue Figur: eine glatte Silhouette (von Hand gesetzte Punkte, linke Hälfte, gespiegelt) und Muskeln als weiche Flächen darin.
// node fig3.js  → fig3.json (Pfade) und fig3.png (Vorschau groß)
const fs = require('fs'); const { chromium } = require('playwright');
const r1 = n => Math.round(n * 10) / 10;
// geschlossene Kurve durch Punkte (Catmull-Rom → Bézier)
function kurve(p, t) {
  t = t == null ? 1 : t; const n = p.length; let d = 'M' + r1(p[0][0]) + ' ' + r1(p[0][1]);
  for (let i = 0; i < n; i++) { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], e = p[(i + 2) % n];
    d += 'C' + r1(b[0] + (c[0] - a[0]) / 6 * t) + ' ' + r1(b[1] + (c[1] - a[1]) / 6 * t) + ' ' + r1(c[0] - (e[0] - b[0]) / 6 * t) + ' ' + r1(c[1] - (e[1] - b[1]) / 6 * t) + ' ' + r1(c[0]) + ' ' + r1(c[1]); }
  return d + 'Z';
}
const sp = p => p.map(q => [100 - q[0], q[1]]);
// Silhouette: linke Hälfte von oben (Hals) nach unten (Schritt)
const L = [
  [45.4, 22], [45.2, 27.5], [41, 31], [34, 33.4], [27.5, 35], [22.6, 38.6], [20.2, 45], [19, 54], [17.4, 63], [15.8, 72], [13.4, 82], [11.8, 93], [10.6, 99.5],
  [9.2, 105], [9.4, 110.5], [11.8, 113.6], [14.6, 111.6], [16, 105.5], [16.8, 98.5], [19.6, 88.5], [22.6, 77.5], [25, 66], [27.6, 55.5], [29.8, 49.5], [31.2, 50.5],
  [32.4, 58], [34.2, 68], [35.4, 77], [34.4, 86], [32.4, 95], [30.8, 106], [30.4, 118], [31.4, 132], [33.4, 145], [35, 154.5], [35, 161], [33.6, 169], [33.4, 178], [35.4, 191], [37.6, 201.5],
  [37.2, 206.5], [34.6, 210], [34.4, 213], [38, 214], [43.4, 213.6], [44.8, 210], [43.8, 203], [45, 192], [46, 180], [45.6, 170], [44.8, 162], [45.2, 155], [46.4, 142], [48.2, 126], [49.4, 113.5], [50, 109.5]
];
const SIL = kurve(L.concat(sp(L).reverse()), 1);
const KOPF = [50, 13.2, 8.3, 10.6];
// Muskeln, linke Hälfte; [Name, Punkte, Spannung]
const V = [
  ['nacken', [[45.6, 26.5], [40, 31.6], [34.5, 34], [40, 35.4], [45.8, 35]]],
  ['schulter_seite', [[26.8, 35.6], [22, 39], [19.8, 45.5], [20, 51], [23, 46], [24.6, 40]]],
  ['schulter_vorne', [[28.4, 35.4], [25.8, 40.5], [24, 47], [22.4, 52.4], [27.6, 49.5], [31.4, 43.6], [34, 37.4], [31.6, 35.2]]],
  ['brust', [[49.3, 37.2], [41, 36.6], [35.6, 38.4], [32.6, 44], [32.2, 50], [35, 54.6], [41, 56.2], [46.4, 55.2], [49.3, 53.2]], .8],
  ['bizeps', [[27.4, 51.6], [20, 52], [17.4, 61], [15.8, 69.5], [18.6, 74], [23.6, 73], [26.2, 64], [28.6, 56]]],
  ['unterarm', [[17, 73.4], [20.6, 75.4], [23.2, 76.6], [20.6, 86], [17.4, 97.6], [14.4, 98.2], [12, 96], [13.6, 83]]],
  ['bauch', [[49.3, 57.6], [44.2, 58.2], [42.2, 60], [42, 66.4], [49.3, 66.4]], .6],
  ['bauch', [[49.3, 68.4], [42, 68.4], [42, 76.4], [49.3, 76.4]], .35],
  ['bauch', [[49.3, 78.4], [42, 78.4], [42.2, 87.6], [49.3, 87.6]], .35],
  ['bauch', [[49.3, 89.6], [42.4, 89.6], [43.6, 97], [46.6, 102.6], [49.3, 105]], .6],
  ['bauch', [[39.8, 59.4], [34.6, 57.6], [33.4, 61], [35, 70], [36.4, 78], [35.6, 86], [40.2, 89.6], [40, 75]], .8],
  ['abduktoren', [[34.6, 89.4], [33, 95.6], [31.6, 104], [31.4, 112], [34.4, 106], [37, 98.6], [39.6, 92.6]]],
  ['quadrizeps', [[38.6, 100], [34.6, 108], [31.6, 120], [32.2, 133], [34.4, 146], [36.4, 152.4], [43.6, 152.6], [45.4, 143], [45, 130], [43, 116], [41, 105]]],
  ['adduktoren', [[41.6, 97], [43, 106], [45.4, 119], [47.2, 131.6], [48.4, 121], [49.3, 111.4], [46.6, 106.4]]],
  ['waden', [[36, 164.6], [34.4, 172], [34.6, 181], [36.6, 192], [38.4, 200.6], [42.8, 200.6], [44, 191], [45, 180], [44.6, 170.6], [43.4, 164.4], [39.6, 163.4]]],
];
const H = [
  ['nacken', [[49.3, 23.6], [46, 26.4], [41, 31.4], [34.8, 34.2], [40.6, 38], [45.4, 44.6], [49.3, 54.6]], .9],
  ['schulter_seite', [[26.8, 35.6], [22, 39], [19.8, 45.5], [20, 51], [23, 46], [24.6, 40]]],
  ['schulter_hinten', [[28.6, 35.6], [25.8, 40.5], [24, 47], [22.4, 52.4], [27.6, 49.8], [32, 45.4], [35.4, 40.6], [33.6, 36.6]]],
  ['ruecken_oben', [[35.8, 37], [36.8, 42], [34, 46.6], [33, 51.6], [38, 55], [44.4, 58.6], [49.3, 61.6], [49.3, 57.6], [44.4, 46.6], [39.8, 39.6]], .9],
  ['trizeps', [[27.4, 51.6], [20, 52], [17.4, 61], [15.8, 69.5], [18.6, 74], [23.6, 73], [26.2, 64], [28.6, 56]]],
  ['unterarm', [[17, 73.4], [20.6, 75.4], [23.2, 76.6], [20.6, 86], [17.4, 97.6], [14.4, 98.2], [12, 96], [13.6, 83]]],
  ['lat', [[32.2, 53.6], [33.2, 61], [35, 70], [37.4, 78], [41.6, 84.6], [46, 87.4], [49.3, 86], [49.3, 64], [43.6, 60.6], [37.4, 57]], .9],
  ['unterer_ruecken', [[49.3, 88.4], [45.6, 89.8], [42, 88.4], [40.6, 94], [40, 100], [49.3, 100.4]], .7],
  ['abduktoren', [[36.4, 82], [35.4, 87.6], [33.4, 94], [32.2, 101.6], [35.4, 99.4], [38.4, 99], [39.4, 91.4], [39.6, 86]]],
  ['gesaess', [[49.3, 102.4], [40.6, 102], [34.6, 102.6], [31.8, 108.4], [31.4, 116], [34.6, 121.6], [41, 123.6], [46.6, 122], [49.3, 118]], .9],
  ['beinbeuger', [[31.8, 121.6], [31.8, 132], [33.6, 144.6], [35.6, 152.6], [44.4, 152.6], [45.6, 142], [46.4, 132.6], [46, 125.4], [40.6, 126], [35.4, 124.4]]],
  ['adduktoren', [[49.3, 121], [47.6, 124.6], [47.8, 132], [47, 139.6], [48.4, 129], [49.3, 124]]],
  ['waden', [[35.6, 162.6], [33.8, 170], [34, 179], [36.4, 188.6], [38, 200.6], [43, 200.6], [44.4, 189.6], [45.6, 179], [45.4, 169.6], [44.4, 162.6], [40, 164.4]]],
];
const teile = l => l.map(([n, p, t]) => [n, kurve(p, t == null ? 1 : t)]);
const FIG = { sil: SIL, kopf: KOPF, v: teile(V), h: teile(H) };
fs.writeFileSync(__dirname + '/fig3.json', JSON.stringify(FIG));
/* Zeichnen: Körper als eine Fläche; Muskeln darüber, über eine Maske vom Rand und voneinander abgesetzt (die Maske ist die Silhouette in Weiß,
   der Umriss der Silhouette und jedes Muskels in Schwarz). Farbe je Stil. */
function svg(seite, m1, m2, stil, farben) {
  const f = farben, id = 'f' + stil + seite, T = FIG[seite];
  const sp2 = d => '<path d="' + d + '"/><path d="' + d + '" transform="matrix(-1 0 0 1 100 0)"/>';
  const kopf = '<ellipse cx="' + KOPF[0] + '" cy="' + KOPF[1] + '" rx="' + KOPF[2] + '" ry="' + KOPF[3] + '"/>';
  let s = '<svg class="mf" viewBox="0 0 100 216"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="216"><path d="' + SIL + '" fill="#fff" stroke="#000" stroke-width="' + f.rand + '"/><g fill="none" stroke="#000" stroke-width="' + f.fuge + '">' + T.map(t => sp2(t[1])).join('') + '</g></mask>' +
    (stil === 'C' ? '<filter id="g' + id + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter><clipPath id="c' + id + '"><path d="' + SIL + '"/></clipPath>' : '') + '</defs>';
  s += '<g fill="' + f.koerper + '"' + (f.linie ? ' stroke="' + f.linie + '" stroke-width=".7"' : '') + '><path d="' + SIL + '"/>' + kopf + '</g>';
  const farbe = n => m1.includes(n) ? f.m1 : m2.includes(n) ? f.m2 : f.m0;
  if (stil === 'C') s += '<g clip-path="url(#c' + id + ')"><g filter="url(#g' + id + ')">' + T.filter(t => m1.includes(t[0]) || m2.includes(t[0])).map(t => '<g fill="' + farbe(t[0]) + '">' + sp2(t[1]) + '</g>').join('') + '</g></g>';
  else s += '<g mask="url(#' + id + ')">' + T.filter(t => farbe(t[0])).map(t => '<g fill="' + farbe(t[0]) + '">' + sp2(t[1]) + '</g>').join('') + '</g>';
  return s + '</svg>';
}
module.exports = { FIG, svg };
if (require.main === module) (async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1640, height: 700 } });
  const A = { koerper: '#2e2e33', m0: 'rgba(255,255,255,.06)', m1: '#4C8DFF', m2: 'rgba(76,141,255,.42)', rand: 2.2, fuge: 1.1 };
  const B = { koerper: '#2e2e33', m0: '', m1: '#4C8DFF', m2: 'rgba(76,141,255,.42)', rand: 2.2, fuge: 1.1 };
  const C = { koerper: '#2a2a2f', m0: '', m1: '#4C8DFF', m2: 'rgba(76,141,255,.5)', rand: 2, fuge: 1 };
  await p.setContent('<style>body{margin:0;background:#1c1c1f;display:flex;gap:10px;padding:14px}svg{height:660px;width:auto}</style>' + svg('v', ['brust'], ['schulter_vorne', 'trizeps'], 'A', A) + svg('h', ['lat'], ['bizeps', 'ruecken_oben'], 'A', A) + svg('v', ['quadrizeps'], ['adduktoren', 'bauch'], 'B', B) + svg('h', ['gesaess'], ['beinbeuger', 'unterer_ruecken'], 'B', B) + svg('h', ['lat'], ['ruecken_oben'], 'C', C));
  await p.waitForTimeout(300); await p.screenshot({ path: __dirname + '/fig3.png' }); await b.close();
})();
