// node bericht.js funde-<cfg>.json [typ,typ]  → Funde gruppiert (gleiche Stelle nur einmal, mit Zahl der Zustände)
const f = require(require('path').resolve(process.argv[2])), nur = process.argv[3] ? process.argv[3].split(',') : null, ohne = ['graph'];
const m = new Map();
f.forEach(z => z.funde.forEach(x => { if (nur ? !nur.includes(x.t) : ohne.includes(x.t)) return; const k = x.t + ' | ' + x.p + ' | ' + (x.t === 'graph' ? x.x + ' ' : '') + (x.d || '').replace(/-?\d+(\.\d+)?/g, '#'); if (!m.has(k)) m.set(k, { n: 0, bsp: x, wo: z.nr + ' ' + z.name, pos: x.pos }); m.get(k).n++; }));
[...m.entries()].sort((a, b) => a[0] < b[0] ? -1 : 1).forEach(([k, v]) => console.log(String(v.n).padStart(3) + '× ' + v.bsp.t.padEnd(14) + ' ' + (v.bsp.p || '').slice(-70).padEnd(70) + ' „' + (v.bsp.x || '').slice(0, 34) + '“ ' + (v.bsp.d || '').slice(0, 80) + '  @' + v.wo.slice(0, 60) + ' ' + v.pos));
