// Bestand des Designs messen (17.12., Grundlage für DESIGN.md): geht durch Seiten und Blätter und liest an jedem sichtbaren Teil ab, was gilt.
// node tests/werkzeug/design-bestand.js [hell] > bestand.json     Nur Beispieldaten. Kein Test, ändert nichts.
const { oeffnen, bereich } = require('../lib'); const { beispiel } = require('../daten');
const HELL = process.argv.includes('hell');
(async () => {
  const o = await oeffnen({ daten: beispiel(), hell: HELL }), p = o.page, alle = {}, schrift = {};
  const lesen = async wo => {
    const l = await p.evaluate(() => {
      const top = [...document.querySelectorAll('dialog[open]')].pop(), root = top || document.body, out = [];
      const art = e => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].filter(c => !/^(blk|gleit|an|auf|zu|now|sel|is-|up$|down$|dim$)/.test(c)).slice(0, 2).join('.') : '') + (e.getAttribute('aria-pressed') === 'true' ? '[gewählt]' : '');
      root.querySelectorAll('*').forEach(e => {
        if (!e.offsetParent && e.tagName !== 'DIALOG') return; if (e.closest('svg') && e.tagName !== 'svg') return;
        const r = e.getBoundingClientRect(); if (r.width < 2 || r.height < 2 || r.bottom < 0 || r.top > 5000) return;
        const c = getComputedStyle(e), eigen = [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
        const fl = c.backgroundColor !== 'rgba(0, 0, 0, 0)' || c.backgroundImage !== 'none', sch = c.boxShadow !== 'none', bf = (c.backdropFilter || c.webkitBackdropFilter || 'none') !== 'none';
        const knopf = e.tagName === 'BUTTON' || e.tagName === 'INPUT' || e.tagName === 'SELECT' || e.tagName === 'TEXTAREA';
        if (!fl && !sch && !bf && !eigen && !knopf) return;
        out.push({ a: art(e), r: fl || sch || bf ? c.borderTopLeftRadius : '', bg: fl ? (c.backgroundImage !== 'none' ? 'Verlauf' : c.backgroundColor) : '', sh: sch ? c.boxShadow.length : 0, bf: bf ? c.backdropFilter || c.webkitBackdropFilter : '',
          f: eigen || knopf && e.tagName !== 'BUTTON' ? Math.round(parseFloat(c.fontSize) * 10) / 10 + '/' + c.fontWeight + '/' + (/mono/i.test(c.fontFamily) ? 'mono' : /Outfit/.test(c.fontFamily) ? 'titel' : 'text') : '', fc: eigen ? c.color : '',
          h: knopf ? Math.round(Math.min(r.height, r.width)) : 0 });
      });
      return out;
    });
    l.forEach(x => { const k = x.a; (alle[k] = alle[k] || { n: 0, wo: new Set(), r: new Set(), bg: new Set(), sh: new Set(), bf: new Set(), f: new Set(), fc: new Set(), h: new Set() }); const q = alle[k]; q.n++; q.wo.add(wo);
      ['r', 'bg', 'bf', 'f', 'fc'].forEach(m => x[m] && q[m].add(x[m])); if (x.f) { schrift[x.f] = schrift[x.f] || { n: 0, a: {} }; schrift[x.f].n++; schrift[x.f].a[k] = (schrift[x.f].a[k] || 0) + 1; } if (x.sh) q.sh.add('ja'); if (x.h) q.h.add(x.h); });
  };
  const zu = async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await p.waitForTimeout(250); };
  const tipp = async (sel, wo) => { const e = await p.$(sel); if (!e) { console.error('fehlt', wo, sel); return false; } await e.click().catch(x => console.error('klick', wo, x.message.slice(0, 50))); await p.waitForTimeout(400); await lesen(wo); return true; };
  for (const b of ['heute', 'training', 'gewicht', 'haushalt', 'routinen']) {
    await bereich(p, b).catch(() => 0); await p.waitForTimeout(450); await lesen(b);
    const subs = await p.evaluate(b => [...document.querySelectorAll('#v-' + b + ' .subtabs button')].map(x => x.dataset.v), b);
    for (const v of subs.slice(1)) { await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(() => 0); await p.waitForTimeout(400); await lesen(b + '/' + v); }
    if (subs.length) { await p.click('#v-' + b + ' .subtabs button[data-v="' + subs[0] + '"]').catch(() => 0); await p.waitForTimeout(300); }
  }
  /* Blätter */
  await bereich(p, 'heute'); await p.waitForTimeout(300); await tipp('#gear', 'Blatt Einstellungen'); await zu();
  await bereich(p, 'gewicht'); await p.waitForTimeout(300); await tipp('#v-gewicht [data-w="add"]', 'Blatt Wiegen'); await zu();
  await bereich(p, 'haushalt'); await p.waitForTimeout(300); await tipp('.add', 'Blatt Ausgabe'); await zu();
  await bereich(p, 'routinen'); await p.waitForTimeout(300); await tipp('#v-routinen [data-n="newnote"]', 'Blatt Notiz'); await zu();
  await bereich(p, 'training'); await p.waitForTimeout(300); await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(300);
  await tipp('#v-training h2.sec [data-k="ordnen"]', 'Blatt Plan'); await p.click('#osheet [data-o="uebungen"]').catch(() => 0); await tipp('#osheet [data-k="ex"]', 'Blatt Übung');
  await tipp('#xsheet [data-x="tab"][data-v="a"]', 'Blatt Übung Anleitung'); await zu();
  if (await tipp('#v-training .rows.one .row, #v-training [data-k="start"]', 'Training läuft')) { await tipp('#l-items [data-la="menu"]', 'Menü im Training'); }
  await zu();
  const aus = {}; Object.keys(alle).sort().forEach(k => { const q = alle[k]; aus[k] = { n: q.n, wo: [...q.wo].length, r: [...q.r].join(' '), bg: [...q.bg].join(' | '), sh: q.sh.size ? 1 : 0, bf: [...q.bf].join(' '), f: [...q.f].join(' '), fc: [...q.fc].join(' | '), h: [...q.h].sort((a, b) => a - b).join(' ') }; });
  aus._schrift = schrift; console.log(JSON.stringify(aus)); console.error(Object.keys(aus).length, 'Arten', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
