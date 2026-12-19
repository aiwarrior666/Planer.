// Zeichen messen (17.12., DESIGN.md Abschnitt 3): Größe und Strichstärke am Bildschirm für jedes sichtbare kleine SVG-Zeichen.
// node tests/werkzeug/design-zeichen.js [ordner mit index.html]     Nur Beispieldaten. Kein Test, ändert nichts.
const { oeffnen, bereich } = require('../lib'); const { beispiel } = require('../daten');
(async () => {
  const o = await oeffnen({ daten: beispiel(), url: process.argv[2] ? 'file://' + process.argv[2] + '/index.html' : undefined }), p = o.page, alle = {};
  const lesen = async wo => {
    const l = await p.evaluate(() => {
      const top = [...document.querySelectorAll('dialog[open]')].pop(), root = top || document.body, out = [];
      root.querySelectorAll('svg').forEach(s => {
        const r = s.getBoundingClientRect(); if (!s.getClientRects().length || r.width < 6 || r.width > 40 || r.height > 40 || r.bottom < 0 || r.top > innerHeight) return;
        const vb = s.viewBox.baseVal, f = vb && vb.width ? r.width / vb.width : 1, st = new Set();
        s.querySelectorAll('path,line,circle,rect,polyline,polygon,ellipse').forEach(e => { const c = getComputedStyle(e); if (c.stroke !== 'none' && parseFloat(c.strokeWidth) > 0) st.add(Math.round(parseFloat(c.strokeWidth) * f * 10) / 10); });
        const t = s.closest('button,a,[class]'); out.push({ wo: (t ? t.tagName.toLowerCase() + (t.id ? '#' + t.id : '') + (t.classList.length ? '.' + [...t.classList].slice(0, 2).join('.') : '') : 'svg') , g: Math.round(r.width) + '×' + Math.round(r.height), s: [...st].sort().join('/') || 'gefüllt' });
      });
      return out;
    });
    l.forEach(x => { const k = x.s + ' px Strich · ' + x.g + ' · ' + x.wo; (alle[k] = alle[k] || new Set()).add(wo); });
  };
  const zu = async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await p.waitForTimeout(250); };
  const auf = async (sel, wo) => { const e = await p.$(sel); if (!e) { console.error('fehlt', wo); return; } await e.click().catch(() => 0); await p.waitForTimeout(400); await lesen(wo); };
  for (const b of ['heute', 'training', 'gewicht', 'haushalt', 'routinen']) {
    await bereich(p, b).catch(() => 0); await p.waitForTimeout(450); await lesen(b);
    const subs = await p.evaluate(b => [...document.querySelectorAll('#v-' + b + ' .subtabs button')].map(x => x.dataset.v), b);
    for (const v of subs.slice(1)) { await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(() => 0); await p.waitForTimeout(400); await lesen(b + '/' + v); }
    if (subs.length) { await p.click('#v-' + b + ' .subtabs button[data-v="' + subs[0] + '"]').catch(() => 0); await p.waitForTimeout(300); }
  }
  await bereich(p, 'heute'); await p.waitForTimeout(300); await auf('#gear', 'Einstellungen'); await zu();
  await bereich(p, 'gewicht'); await p.waitForTimeout(300); await auf('#v-gewicht [data-w="add"]', 'Wiegen'); await zu();
  await bereich(p, 'haushalt'); await p.waitForTimeout(300); await auf('.add', 'Ausgabe'); await zu();
  await bereich(p, 'training'); await p.waitForTimeout(300); await auf('#v-training [data-k="plan"]', 'Plan'); await zu();
  Object.keys(alle).sort((a, b) => parseFloat(a) - parseFloat(b) || a.localeCompare(b)).forEach(k => console.log(k + '   (' + [...alle[k]].slice(0, 3).join(', ') + ')'));
  await o.browser.close();
})();
