// Darstellungs-Durchgang (kein Test, v287): findet alle Zustände (Seiten, Unterseiten, Blätter) durch Antippen, fotografiert und misst sie (audit.js).
// Alles entsteht im Ordner AUS (Umgebungsvariable, sonst der Arbeitsordner): nie ins Repo, Bilder gehören in den Arbeitsordner der Sitzung.
// AUS=<ordner> node tests/pruefen/lauf.js finden 5 <bereich>            → zustaende-<bereich>.json (je Bereich einen Lauf gleichzeitig starten: heute, routinen, gewicht, haushalt, training; „… leer“ als dritte Angabe für die leere App)
// AUS=<ordner> node tests/pruefen/lauf.js messen <hell 0|1> <breite> <zustaende.json>  → bilder/<cfg>/… und funde-<cfg>.json; VAR=lang (lange Namen), KURVE=1 (Kurven der Nacht), ENG=4 (Abstände an Kästen 4 px strenger messen)
// node tests/pruefen/bericht.js <funde.json> [typ]  → Funde gruppiert. Erfahrungen: BEREICHE.md, „Testen“.
const fs = require('fs'), path = require('path');
const { oeffnen } = require('../lib');
const { voll, huelle, termine } = require('./daten');
const audit = require('./audit');
const HIER = path.resolve(process.env.AUS || '.');

const SIG = () => {
  const top = [...document.querySelectorAll('dialog[open]:not(.zu)')];
  const view = document.querySelector('.view:not([hidden])');
  const r = top.length ? top[top.length - 1] : view;
  const t = e => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const an = [...r.querySelectorAll('[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"]')].filter(e => e.getClientRects().length).map(t).join(',');
  const auf = [...r.querySelectorAll('[aria-expanded="true"]')].filter(e => e.getClientRects().length).map(e => e.dataset.fold || t(e).slice(0, 12)).join(',');
  const titel = top.map(d => d.id + ':' + t(d.querySelector('h2') || d).slice(0, 30) + ':' + ((d.querySelector('[data-seite]') || {}).dataset || {}).seite).join('|');
  const sek = [...r.querySelectorAll('h2, h3')].filter(e => e.getClientRects().length).map(e => t(e).replace(/[0-9]/g, '').slice(0, 18)).join(',');
  const bb = document.querySelector('#bb-bar') && !document.querySelector('#bb-bar').hidden ? 'anpassen' : '';
  return { ctx: (view ? view.id : '') + '|' + titel + '|' + an + '|' + bb, voll: (view ? view.id : '') + '|' + titel + '|' + an + '|' + auf + '|' + sek + '|' + bb };
};
const KAND = () => {
  const top = [...document.querySelectorAll('dialog[open]:not(.zu)')].pop();
  const view = document.querySelector('.view:not([hidden])');
  const roots = top ? [top] : [view, document.querySelector('header.top'), document.querySelector('#bb-bar')];
  const vis = el => { const r = el.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return false; const c = getComputedStyle(el); return c.visibility !== 'hidden' && c.display !== 'none' && c.pointerEvents !== 'none'; };
  const sel = el => { const a = []; let e = el; while (e && e !== document.body) { if (e.id) { a.unshift('#' + CSS.escape(e.id)); break; } const p = e.parentElement; const i = [...p.children].indexOf(e) + 1; a.unshift(e.tagName.toLowerCase() + ':nth-child(' + i + ')'); e = p; } return a.join(' > '); };
  const idArt = v => /^\d{4}-\d\d/.test(v) || v.length > 16 || /^[a-z]{0,3}\d+$/i.test(v) || /^[a-z0-9]{8,}$/i.test(v) && /\d/.test(v);
  const out = [], seen = new Set();
  roots.filter(Boolean).forEach(r => r.querySelectorAll('button, [role="button"], [data-h], [data-m], [data-t], [data-k], [data-w], [data-g], [data-n], [data-r], [data-x], [data-xr], [data-fold], [data-la], [data-c], [data-e], [data-s], [data-a], [data-p], [data-f], summary, label.sw, input[type="checkbox"]').forEach(el => {
    if (!vis(el) || el.disabled || el.closest('[inert]')) return;
    if (el.matches('.x, [aria-label="Schließen"]')) return;
    const ds = Object.keys(el.dataset).sort().map(k => k + '=' + (idArt(el.dataset[k]) ? '' : el.dataset[k])).join('&');
    const cls = (el.getAttribute('class') || '').trim().split(/\s+/).slice(0, 2).join('.');
    const txt = ds || el.id ? '' : (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 20).replace(/\d/g, '');
    const key = el.tagName + '|' + ds + '|' + (el.id || '') + '|' + cls + '|' + txt;
    if (seen.has(key)) return; seen.add(key);
    out.push({ key, sel: sel(el), txt: (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 30) });
  }));
  return out;
};

async function start(o) {
  const b = await oeffnen({ hell: o.hell, breite: o.breite, daten: o.leer ? null : voll(), skript: huelle, schaerfe: 1 });
  await vorbereiten(b.page, o);
  return b;
}
async function vorbereiten(page, o) {
  await page.evaluate(() => window.TrackHuelle && window.TrackHuelle.info({ app: '4.1', kalender: 'an', health: 'an' }));
  if (!o.leer) await page.evaluate(t => window.TrackHuelle && window.TrackHuelle.termine(t), termine());
  if (process.env.KURVE && !o.leer) await page.evaluate(() => { const n = window.__post.filter(m => m.art === 'nacht').pop(); if (!n) return; const t0 = n.a, d = n.b - n.a, m = x => t0 + x * 60000, N = 80, r = (f) => Array.from({ length: N }, (_, i) => [t0 + d * i / (N - 1), f(i)]);
    const ph = []; let x = 0; [[2, 50], [3, 45], [2, 30], [1, 35], [0, 6], [2, 70], [3, 20], [1, 40], [2, 60], [0, 8], [1, 30]].forEach(q => { const e = Math.min(x + q[1], d / 60000); if (e > x) ph.push([m(x), m(e), q[0]]); x = e; });
    window.TrackHuelle.nacht({ tag: n.tag, hr: r(i => 52 + Math.sin(i / 6) * 4 + (i === 40 ? 22 : 0)), hv: r(i => 45 + Math.cos(i / 5) * 9).filter((_, i) => i % 4 === 0), o2: r(i => 0.96 + Math.sin(i / 9) * 0.012).filter((_, i) => i % 3 === 0), rr: r(i => 13.5 + Math.sin(i / 7) * 0.8).filter((_, i) => i % 3 === 0), ph }); });
  await page.waitForTimeout(70);
}
let DATEN = null;
async function frisch(page, o) {
  if (!o.leer) { DATEN = DATEN || voll(); await page.evaluate(d => { localStorage.clear(); localStorage.setItem('takt.v1', JSON.stringify(d)); }, DATEN); } else await page.evaluate(() => localStorage.clear());
  await page.reload(); await page.waitForTimeout(120); await vorbereiten(page, o);
}
async function gehe(page, o, pfad) {
  await frisch(page, o);
  for (const s of pfad) { try { await page.click(s, { timeout: 1500 }); } catch (e) { try { await page.evaluate(q => { const e = document.querySelector(q); if (e) e.click(); else throw new Error('fehlt'); }, s); } catch (e2) { return false; } } await page.waitForTimeout(150); }
  return true;
}
const speicher = page => page.evaluate(() => localStorage.getItem('takt.v1'));

async function aufnehmen(page, dir, nr, merk) {
  // scrollbare Teile des obersten Blatts oder der Seite
  const info = await page.evaluate(() => { const top = (() => { const o = [...document.querySelectorAll('dialog[open]:not(.zu)')]; if (o.length < 2) return o[0]; for (const [x, y] of [[0.5, 0.94], [0.5, 0.5], [0.5, 0.2]]) { const e = document.elementFromPoint(innerWidth * x, innerHeight * y), d = e && e.closest('dialog'); if (d) return d; } return o[o.length - 1]; })(); const r = top || document.querySelector('#scroll');
    const l = [r, ...r.querySelectorAll('*')].filter(e => { const c = getComputedStyle(e); return (c.overflowY === 'auto' || c.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > 80; });
    l.forEach((e, i) => e.setAttribute('data-pruef-sc', i)); return l.map(e => ({ h: e.scrollHeight, c: e.clientHeight })); });
  const funde = [];
  await page.waitForTimeout(120);
  await page.screenshot({ path: path.join(dir, nr + '-a.png') });
  const f0 = await page.evaluate('(' + audit.toString() + ')(' + JSON.stringify({ verdeckt: !info.length, eng: +process.env.ENG || 0 }) + ')');
  f0.forEach(f => { f.pos = 'oben'; funde.push(f); });
  if (info.length) {
    const sc = info[0], schritte = Math.min(4, Math.ceil((sc.h - sc.c) / (sc.c * 0.85)));
    for (let i = 1; i <= schritte; i++) {
      await page.evaluate(([i, n]) => { const e = document.querySelector('[data-pruef-sc="0"]'); e.scrollTop = i === n ? e.scrollHeight : Math.round((e.scrollHeight - e.clientHeight) * i / n); document.querySelectorAll('[data-pruef-sc]').forEach((x, j) => { if (j && i === n) x.scrollTop = x.scrollHeight; }); }, [i, schritte]);
      await page.waitForTimeout(160);
      await page.screenshot({ path: path.join(dir, nr + '-' + 'bcde'[i - 1] + '.png') });
      const f = await page.evaluate('(' + audit.toString() + ')(' + JSON.stringify({ verdeckt: i === schritte, eng: +process.env.ENG || 0 }) + ')');
      f.forEach(x => { x.pos = i === schritte ? 'unten' : 'mitte' + i; funde.push(x); });
    }
  }
  return funde;
}

(async () => {
  const [modus, a1, a2, a3] = process.argv.slice(2);
  if (modus === 'finden') {
    const o = { hell: false, breite: 390, leer: a3 === 'leer' };
    const { browser, page, fehler } = await start(o);
    const zust = [], gesehen = new Set(), geklickt = new Set();
    const WURZEL = a2 ? a2.split(',') : ['heute', 'routinen', 'gewicht', 'haushalt', 'training'], ZD = path.join(HIER, a3 === 'leer' ? 'zustaende-leer.json' : 'zustaende' + (a2 ? '-' + a2.replace(/,/g, '_') : '') + '.json');
    const queue = WURZEL.map(v => ({ pfad: ['.tab[data-view="' + v + '"]'], name: [v] }));
    const TIEFE = +a1 || 5;
    while (queue.length) {
      const z = queue.shift();
      if (!(await gehe(page, o, z.pfad))) continue;
      const s = await page.evaluate(SIG);
      if (gesehen.has(s.voll)) continue; gesehen.add(s.voll);
      zust.push({ pfad: z.pfad, name: z.name, sig: s.voll }); 
      if (zust.length % 10 === 0) { console.log(zust.length, 'Zustände, Schlange', queue.length); fs.writeFileSync(ZD, JSON.stringify(zust, null, 1)); }
      if (z.pfad.length >= TIEFE) continue;
      const kand = await page.evaluate(KAND); let sauber = true; const sp0 = await speicher(page);
      for (const k of kand) {
        const ck = s.ctx + '§' + k.key; if (geklickt.has(ck)) continue; geklickt.add(ck);
        if (!sauber) { if (!(await gehe(page, o, z.pfad))) break; sauber = true; }
        try { await page.click(k.sel, { timeout: 1200 }); } catch (e) { continue; }
        await page.waitForTimeout(160);
        const s2 = await page.evaluate(SIG);
        if (s2.voll !== s.voll && !gesehen.has(s2.voll)) queue.push({ pfad: z.pfad.concat(k.sel), name: z.name.concat(k.txt || k.key) });
        if (s2.voll !== s.voll || (await speicher(page)) !== sp0) sauber = false;
      }
    }
    fs.writeFileSync(ZD, JSON.stringify(zust, null, 1));
    console.log('fertig:', zust.length, 'Zustände', fehler.length ? 'Seitenfehler: ' + fehler.join(' | ') : '');
    await browser.close();
  } else if (modus === 'messen') {
    const o = { hell: a1 === '1', breite: +a2 || 390, leer: /leer/.test(a3 || '') };
    const zd = a3 || 'zustaende.json', teil = zd.replace(/^zustaende-?|\.json$/g, '');
    const cfg = (o.hell ? 'hell' : 'dunkel') + '-' + o.breite + (teil ? '-' + teil : '') + (process.env.KURVE ? '-kurve' : '') + (process.env.VAR ? '-' + process.env.VAR : '');
    const dir = path.join(HIER, 'bilder', cfg); fs.mkdirSync(dir, { recursive: true });
    const zust = JSON.parse(fs.readFileSync(path.join(HIER, zd), 'utf8'));
    const { browser, page, fehler } = await start(o);
    const erg = [];
    for (let i = 0; i < zust.length; i++) {
      const z = zust[i], nr = String(i).padStart(3, '0');
      const ok = await gehe(page, o, z.pfad);
      const s = await page.evaluate(SIG);
      const funde = ok ? await aufnehmen(page, dir, nr) : [{ t: 'nicht-erreicht' }];
      erg.push({ nr, name: z.name.join(' › '), gleich: s.voll === z.sig, funde });
      if (i % 20 === 0) console.log(cfg, i, '/', zust.length);
    }
    fs.writeFileSync(path.join(HIER, 'funde-' + cfg + '.json'), JSON.stringify(erg, null, 1));
    console.log(cfg, 'fertig', fehler.length ? 'Seitenfehler: ' + [...new Set(fehler)].join(' | ') : 'ohne Seitenfehler');
    await browser.close();
  }
})().catch(e => { console.error('ABBRUCH', e); process.exit(1); });
