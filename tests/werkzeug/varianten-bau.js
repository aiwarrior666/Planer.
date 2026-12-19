// Varianten für die Tafeln 17 (Schalter S), 18 (Verlauf der Übung V), 19 (Figur F): Kopien der App mit kleinen Eingriffen. node bau.js
const fs = require('fs'); const D = __dirname + '/';
const SRC = fs.readFileSync('/home/user/Track./index.html', 'utf8');
const { FIG } = require('./fig3');
const css = (s, c) => { const i = s.lastIndexOf('</style>'); return s.slice(0, i) + c + '\n' + s.slice(i); };
const ers = (s, von, bis, neu) => { const a = s.indexOf(von); if (a < 0) throw new Error('fehlt: ' + von); const b = s.indexOf(bis, a); if (b < 0) throw new Error('fehlt: ' + bis); return s.slice(0, a) + neu + s.slice(b); };
const aus = (n, s) => { fs.mkdirSync(D + n, { recursive: true }); fs.writeFileSync(D + n + '/index.html', s); };

/* ---------- 17 Schalter ---------- */
aus('S-A', css(SRC, '/* A: Bahn ohne Kante, nur ihre leise Fläche; der Ring bleibt */\n.seg2{box-shadow:none}'));
aus('S-B', css(SRC, '/* B: Bahn mit Kante wie bisher; Gewähltes als leise Fläche ohne Linie */\n' +
  '.seg2 button[aria-pressed="true"]{background:none;box-shadow:none}\n' +
  '.seg2 button[aria-pressed="true"]::before{left:0;top:0;right:0;bottom:0;width:auto;height:auto;transform:none;border:0;padding:0;-webkit-mask:none;mask:none;z-index:-1;border-radius:inherit;background:var(--sel);box-shadow:0 1px 3px rgba(0,0,0,.22)}\n' +
  '@keyframes gleit{from{transform:translateX(var(--von,0))}}'));
aus('S-C', css(SRC, '/* C: keine Bahn; nur der Ring am Gewählten */\n.seg2{background:none;box-shadow:none;padding:0}'));

/* ---------- 18 Verlauf der Übung ---------- */
const kopf = `function exRecapHTML(full) {
  const rows = exRows(full), yms = rows.map(o => o.x.d.slice(0, 7)).filter((m, i, a) => a.indexOf(m) === i), jetzt = todayKey().slice(0, 4);
  const name = ym => MONTHS[+ym.slice(5) - 1] + (ym.slice(0, 4) === jetzt ? '' : ' ' + ym.slice(0, 4)), karten = ym => '<div class="xh">' + rows.filter(o => o.x.d.slice(0, 7) === ym).map(exCard).join('') + '</div>';
`;
const V = {
  A: kopf + `  return yms.map(ym => secHTML(name(ym)) + exMonFigs(full, ym) + karten(ym)).join('');\n}\n`,
  B: kopf + `  return yms.map(ym => { const dm = drinN(full, ym) ? kraftD(exKraft(full, perEnde(ym), ym + '-01')) : null, rek = exRekIn(full, ym);
    return '<h2 class="sec xm"><span>' + name(ym) + '</span>' + (dm || rek ? '<span class="xm-r">' + (rek ? POKAL : '') + (dm ? '<small>Kraft</small><b class="' + dm.c + '">' + dm.t + '</b>' : '') + '</span>' : '') + '</h2>' + karten(ym); }).join('');\n}\n`,
  C: kopf + `  let jahr = jetzt; return secHTML('Einheiten') + '<div class="xh">' + rows.map(o => { const j = o.x.d.slice(0, 4), t = j !== jahr ? '<p class="xj">' + j + '</p>' : ''; jahr = j; return t + exCard(o); }).join('') + '</div>';\n}\n`,
};
const VCSS = '.sec.xm{display:flex;align-items:baseline;justify-content:space-between;gap:10px}.xm-r{display:inline-flex;align-items:baseline;gap:6px;font-family:var(--mono);font-size:13px;font-weight:600;letter-spacing:0}.xm-r small{font-family:var(--body,inherit);font-weight:500;color:var(--muted)}.xm-r svg{width:13px;height:13px;align-self:center;color:var(--gold,#E7B84B)}.xj{margin:6px 2px 0;font-size:12.5px;font-weight:600;color:var(--muted)}#x-recap>.sec:first-child{margin-top:18px}';
for (const k of ['A', 'B', 'C']) aus('V-' + k, css(ers(SRC, 'function exRecapHTML(full) {', '/* Kacheln einer Übung im Monat ym', V[k]), VCSS));

/* ---------- 19 Figur ---------- */
const figJS = stil => `const FIG2 = ${JSON.stringify(FIG)};
const figSVG = (seite, m1, m2) => { const T = FIG2[seite], id = 'mf' + seite, sp = d => '<path d="' + d + '"/><path d="' + d + '" transform="matrix(-1 0 0 1 100 0)"/>', kl = n => m1.indexOf(n) >= 0 ? 'm1' : m2.indexOf(n) >= 0 ? 'm2' : 'm0', stil = '${stil}';
  const zeig = T.filter(t => stil === 'A' || kl(t[0]) !== 'm0').map(t => '<g class="' + kl(t[0]) + '">' + sp(t[1]) + '</g>').join('');
  return '<svg class="mf" viewBox="0 0 100 216" aria-hidden="true"><defs><mask id="' + id + '" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="216"><path d="' + FIG2.sil + '" style="fill:#fff;stroke:#000;stroke-width:2.2"/><g style="fill:none;stroke:#000;stroke-width:1.1">' + T.map(t => sp(t[1])).join('') + '</g></mask>' +
    (stil === 'C' ? '<filter id="g' + id + '" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.2"/></filter><clipPath id="c' + id + '"><path d="' + FIG2.sil + '"/></clipPath>' : '') + '</defs>' +
    '<g class="k"><path d="' + FIG2.sil + '"/><ellipse cx="' + FIG2.kopf[0] + '" cy="' + FIG2.kopf[1] + '" rx="' + FIG2.kopf[2] + '" ry="' + FIG2.kopf[3] + '"/></g>' +
    (stil === 'C' ? '<g clip-path="url(#c' + id + ')"><g filter="url(#g' + id + ')">' + zeig + '</g></g>' : '<g mask="url(#' + id + ')">' + zeig + '</g>') + '</svg>'; };
`;
const FCSS = '.mf{height:196px}.mf path,.mf ellipse{fill:inherit}.mf .k{opacity:1;fill:var(--fill)}.mf .m0{fill:color-mix(in srgb,var(--ink) 7%,transparent)}.mf .m1{fill:var(--accent);opacity:1}.mf .m2{fill:var(--accent);opacity:.4}.xa-f{gap:34px;padding:8px 0 14px}';
for (const k of ['A', 'B', 'C']) aus('F-' + k, css(ers(SRC, 'const figSVG = (seite, m1, m2) =>', '/* Muskeln, Gerät und Hinweis aus dem Katalog', figJS(k)), FCSS + (k === 'C' ? '.mf .m2{opacity:.5}' : '')));
console.log('gebaut');
