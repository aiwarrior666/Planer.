// Maße des Designs messen (17.12., Grundlage für DESIGN.md): Tippflächen unter 44 pt, Abstände zwischen Blöcken, Innenabstand der Karten, Höhe der Zeilen.
// node tests/werkzeug/design-mass.js [hell] [320]     Nur Beispieldaten. Kein Test, ändert nichts.
const { oeffnen, bereich } = require('../lib'); const { beispiel } = require('../daten');
(async () => {
  const o = await oeffnen({ daten: beispiel(), hell: process.argv.includes('hell'), breite: process.argv.includes('320') ? 320 : 390 }), p = o.page;
  const tipp = {}, luft = {}, innen = {}, zeile = {}, rand = {};
  const zaehl = (m, k, wo) => { (m[k] = m[k] || { n: 0, wo: new Set() }); m[k].n++; m[k].wo.add(wo); };
  const lesen = async wo => {
    const l = await p.evaluate(() => {
      const top = [...document.querySelectorAll('dialog[open]')].pop(), root = top || document.querySelector('.view:not([hidden])') || document.body, out = { tipp: [], luft: [], innen: [], zeile: [], rand: [] };
      const art = e => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].filter(c => !/^(blk|gleit|an|auf|zu|now|sel|is-|up$|down$|dim$)/.test(c)).slice(0, 2).join('.') : '');
      const trifft = (e, x, y) => { const t = document.elementFromPoint(x, y); return !!t && (t === e || e.contains(t) || (t.closest('label') && t.closest('label').contains(e))); };
      root.querySelectorAll('button,input,select,textarea,[role="button"],a').forEach(e => {
        if (!e.offsetParent || e.disabled) return; const r = e.getBoundingClientRect(); if (r.width < 2 || r.bottom < 0 || r.top > innerHeight - 90 || r.top < 60) return;
        const cx = r.left + r.width / 2, cy = r.top + r.height / 2; if (!trifft(e, cx, cy)) return;
        let b = 0, h = 0; for (let d = 1; d <= 30; d++) { if (trifft(e, cx - d, cy) && trifft(e, cx + d, cy)) b = d; else break; } for (let d = 1; d <= 30; d++) { if (trifft(e, cx, cy - d) && trifft(e, cx, cy + d)) h = d; else break; }
        if (b * 2 < 43 || h * 2 < 43) out.tipp.push(art(e) + ' ' + (b >= 22 ? '44+' : b * 2 + 1) + 'x' + (h >= 22 ? '44+' : h * 2 + 1));
      });
      /* Abstände: Blöcke der Seite untereinander, Seitenrand */
      const kinder = [...root.children].filter(e => e.offsetParent && e.getBoundingClientRect().height > 2);
      const haupt = top ? [...(top.querySelector('form,.sh-body') || top).children].filter(e => e.offsetParent && e.getBoundingClientRect().height > 2) : kinder;
      haupt.forEach((e, i) => { const r = e.getBoundingClientRect(); if (i) { const v = haupt[i - 1].getBoundingClientRect(); out.luft.push(art(haupt[i - 1]).split('.').slice(0, 2).join('.') + ' → ' + art(e).split('.').slice(0, 2).join('.') + ' ' + Math.round(r.top - v.bottom)); }
        if (r.width > 200) out.rand.push(Math.round(r.left) + '/' + Math.round(innerWidth - r.right)); });
      root.querySelectorAll('.card,.ov,.fig,.folds,.entries,.rows,.reminds').forEach(e => { if (!e.offsetParent) return; const c = getComputedStyle(e); out.innen.push(art(e) + ' ' + [c.paddingTop, c.paddingRight, c.paddingBottom, c.paddingLeft].map(x => Math.round(parseFloat(x))).join(' ')); });
      root.querySelectorAll('.entries>li,.rows>li,.rows>.row,.folds>*').forEach(e => { if (!e.offsetParent) return; out.zeile.push(art(e.parentElement) + ' ' + Math.round(e.getBoundingClientRect().height)); });
      return out;
    });
    l.tipp.forEach(k => zaehl(tipp, k, wo)); l.luft.forEach(k => zaehl(luft, k, wo)); l.innen.forEach(k => zaehl(innen, k, wo)); l.zeile.forEach(k => zaehl(zeile, k, wo)); l.rand.forEach(k => zaehl(rand, k, wo));
  };
  const zu = async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await p.waitForTimeout(250); };
  const auf = async (sel, wo) => { const e = await p.$(sel); if (!e) { console.error('fehlt', wo); return false; } await e.click().catch(() => 0); await p.waitForTimeout(400); await lesen(wo); return true; };
  for (const b of ['heute', 'training', 'gewicht', 'haushalt', 'routinen']) {
    await bereich(p, b).catch(() => 0); await p.waitForTimeout(450); await lesen(b);
    const subs = await p.evaluate(b => [...document.querySelectorAll('#v-' + b + ' .subtabs button')].map(x => x.dataset.v), b);
    for (const v of subs.slice(1)) { await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(() => 0); await p.waitForTimeout(400); await lesen(b + '/' + v); }
    if (subs.length) { await p.click('#v-' + b + ' .subtabs button[data-v="' + subs[0] + '"]').catch(() => 0); await p.waitForTimeout(300); }
  }
  await bereich(p, 'heute'); await p.waitForTimeout(300); await auf('#gear', 'Blatt Einstellungen'); await zu();
  await bereich(p, 'gewicht'); await p.waitForTimeout(300); await auf('#v-gewicht [data-w="add"]', 'Blatt Wiegen'); await zu();
  await bereich(p, 'haushalt'); await p.waitForTimeout(300); await auf('.add', 'Blatt Ausgabe'); await zu();
  await bereich(p, 'routinen'); await p.waitForTimeout(300); await auf('#v-routinen [data-n="newnote"]', 'Blatt Notiz'); await zu();
  await bereich(p, 'training'); await p.waitForTimeout(300); await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(300);
  await auf('#v-training h2.sec [data-k="ordnen"]', 'Blatt Plan'); await p.click('#osheet [data-o="uebungen"]').catch(() => 0); await auf('#osheet [data-k="ex"]', 'Blatt Übung'); await zu();
  await auf('#v-training .rows.one .row, #v-training [data-k="start"]', 'Training läuft'); await zu();
  const aus = m => Object.keys(m).sort().map(k => k + '  ×' + m[k].n + '  (' + [...m[k].wo].slice(0, 3).join(', ') + (m[k].wo.size > 3 ? ' …' : '') + ')');
  console.log('== TIPPFLÄCHE UNTER 44 (gemessen mit elementFromPoint)\n' + aus(tipp).join('\n') + '\n== SEITENRAND links/rechts\n' + aus(rand).join('\n') + '\n== LUFT ZWISCHEN BLÖCKEN\n' + aus(luft).join('\n') + '\n== INNENABSTAND\n' + aus(innen).join('\n') + '\n== ZEILENHÖHE\n' + aus(zeile).join('\n'));
  console.error(o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
