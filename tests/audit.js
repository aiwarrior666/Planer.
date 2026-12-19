// Korrekturen aus dem Audit vom 5.12.2026: je Fund der Fall, an dem er auftrat
const { oeffnen, tag, gespeichert, bereich, ebene, pruefer, lauf } = require('./lib');
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const bereit = p => p.waitForFunction(() => (window.__post || []).some(o => o.art === 'bereit'), null, { timeout: 10000 });   // erst wenn die App ihre Hülle kennt, sonst geht info() verloren
const einlesen = (p, datei, name = 's.json', typ = 'application/json') => p.setInputFiles('#bk-file', { name, mimeType: typ, buffer: Buffer.from(typeof datei === 'string' ? datei : JSON.stringify(datei)) }).then(() => p.waitForTimeout(300));

lauf(async () => {
  const P = pruefer('Audit 5.12.');

  /* 1. Beträge verborgen: Das Betragsfeld zeigt beim Ändern die echte Zahl, Speichern geht */
  const ym = tag(0).slice(0, 7), MY = { [ym.slice(0, 4)]: { tx: { k: { d: tag(0), a: 1234, k: 'out', c: 'essen', n: 'Rewe', t: 1 } } } };
  const a = await oeffnen({ daten: { S: { routines: [] }, LY: {}, MY, E: { diskret: 1 } } }), ap = a.page;
  await bereich(ap, 'haushalt');
  await ebene(ap, 'aus');
  await ap.click(':is(#ansheet[open] #an-body, body:not(:has(#ansheet[open])) #v-haushalt) [data-m="tx"][data-id="k"]'); await ap.waitForTimeout(150);
  P.ok('Beträge verborgen: Feld zeigt 12,34 statt „•••“', (await ap.inputValue('#m-amt')) === '12,34', await ap.inputValue('#m-amt'));
  await ap.click('#m-save'); await ap.waitForTimeout(150);
  P.ok('… und Speichern behält den Betrag', (await gespeichert(ap)).MY[ym.slice(0, 4)].tx.k.a === 1234);
  await a.browser.close();

  /* 2. Leere App schickt Health keine Gewichtsliste (sonst löscht die iPhone-App dort alles von Track.); 18. Gewicht der Waage geht nicht als eigener Eintrag zurück */
  const l = await oeffnen({ skript: huelle }), lp = l.page;
  await bereit(lp); await lp.evaluate(() => window.TrackHuelle.info({ health: 'an' })); await lp.waitForTimeout(400);
  const stL = await lp.evaluate(() => window.__post.filter(o => o.art === 'stand').pop());
  P.ok('leere App: kein gw im Stand', !!stL && !('gw' in stL), JSON.stringify(stL && stL.gw));
  await l.browser.close();
  const w = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, W: { entries: { [tag(3)]: 81 } } }, skript: huelle }), wp = w.page;
  await bereit(wp); await wp.evaluate(() => window.TrackHuelle.info({ health: 'an' }));
  await wp.waitForFunction(() => window.__post.some(o => o.art === 'stand' && o.gw), null, { timeout: 10000 }); await wp.evaluate(d => { window.__post = []; window.TrackHuelle.gewichte([{ id: 'WAAGE-1', d, kg: 80.2 }]); }, tag(1));
  await wp.waitForFunction(() => window.__post.some(o => o.art === 'stand' && o.gw), null, { timeout: 10000 });   // auf den Stand nach der Übernahme warten
  const stW = await wp.evaluate(() => window.__post.filter(o => o.art === 'stand').pop());
  P.ok('Waage übernommen, im Stand nur das eigene Gewicht', (await gespeichert(wp)).W.entries[tag(1)] === 80.2 && JSON.stringify(stW.gw) === JSON.stringify({ [tag(3)]: 81 }), JSON.stringify(stW.gw));
  await w.browser.close();
  /* … auch ein früher übernommener oder aus der Sicherung stammender Wert der Waage (Kennung schon gesehen) geht nicht zurück (Prüfung 5.12.) */
  const w2 = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, W: { entries: { [tag(3)]: 81, [tag(1)]: 80.2 } } }, skript: huelle }), w2p = w2.page;
  await w2p.evaluate(() => localStorage.setItem('takt.hgw', '["WAAGE-1"]')); await w2p.reload(); await w2p.waitForTimeout(300);   // Kennung schon gesehen (nicht im Init-Skript: das kam dem Laden der Testdaten in die Quere)
  await bereit(w2p); await w2p.evaluate(() => window.TrackHuelle.info({ health: 'an' }));
  await w2p.waitForFunction(() => window.__post.some(o => o.art === 'stand' && o.gw), null, { timeout: 10000 }); await w2p.evaluate(d => { window.__post = []; window.TrackHuelle.gewichte([{ id: 'WAAGE-1', d, kg: 80.2 }]); }, tag(1));
  await w2p.waitForFunction(() => window.__post.some(o => o.art === 'stand' && o.gw), null, { timeout: 10000 });   // auf den Stand nach der Übernahme warten
  const stW2 = await w2p.evaluate(() => window.__post.filter(o => o.art === 'stand').pop());
  P.ok('schon gesehener Wert der Waage: im Stand nur das eigene Gewicht', JSON.stringify(stW2.gw) === JSON.stringify({ [tag(3)]: 81 }), JSON.stringify(stW2.gw));
  await w2.browser.close();

  /* 3. Wiederherstellen nach neuer Installation: der frisch aus Health geholte Lauf und derselbe aus der Sicherung (andere Kennung, gleiches h) stehen einmal da, mit Art */
  const r = await oeffnen({ skript: huelle }), rp = r.page, H = 'ABCD-1234', t = new Date(); t.setDate(t.getDate() - 2); t.setHours(8, 0, 0, 0);
  await rp.evaluate(([id, t]) => window.TrackHuelle.laeufe([{ id, t, s: 1800, m: 5200, hr: 150 }]), [H, t.getTime()]);
  await einlesen(rp, { app: 'takt', v: 1, exported: new Date().toISOString(), routines: [], T: { runs: { alt1: { d: tag(2), m: 5200, s: 1800, hr: 150, h: H, a: 'z2' } }, hk: { [H]: 1 } } });
  const runs = Object.values((await gespeichert(rp)).T.runs).filter(Boolean);
  P.ok('Lauf nach dem Einlesen einmal, mit Art aus der Sicherung', runs.length === 1 && runs[0].a === 'z2', JSON.stringify(runs));
  await r.browser.close();

  /* 13. Was die Sicherung als gelöscht führt, bleibt gelöscht, auch wenn es auf dem Gerät schon angelegt ist (bis v302 legte start-gym seine Pläne beim ersten Start an;
     seit G3 stehen sie hier als Testdaten aus tests/start-gym.json im Speicher) */
  const s = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: Object.assign({ log: {}, meta: {}, live: null }, JSON.parse(require('fs').readFileSync(require('path').resolve(__dirname, 'start-gym.json'), 'utf8'))) } }), sp = s.page, g0 = (await gespeichert(sp)).K, ids = Object.keys(g0.ex), pids = Object.keys(g0.plans);
  const K0 = JSON.parse(JSON.stringify(g0)); K0.ex[ids[0]] = null; K0.plans[pids[0]] = null; K0.plans[pids[1]].n = 'Umbenannt';
  await einlesen(sp, { app: 'takt', v: 1, exported: new Date().toISOString(), routines: [], K: K0 });
  const g1 = (await gespeichert(sp)).K;
  P.ok('gelöschte Übung und gelöschter Plan bleiben weg, Umbenennen gilt', !g1.ex[ids[0]] && !g1.plans[pids[0]] && g1.plans[pids[1]].n === 'Umbenannt');
  await s.browser.close();

  /* 5. Neuer Import aus Alpha Progression: Kennungen ap1… seines Geräts bleiben, was sie sind; gleiche Namen hängen sich an */
  const KA = { ex: { ap1: { n: 'Bankdrücken' }, ap2: { n: 'Kniebeuge' } }, log: { '2026-01-10': { ap1: [[80, 8]], ap2: [[100, 5]] } }, plans: { app1: { n: 'Push', items: [{ id: 'ap1', sets: 3 }], o: 1 } }, meta: { '2026-01-10': { dur: 3000, plan: 'app1' } }, live: null };
  const al = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, K: KA } }), alp = al.page;
  const csv = ['"Pull · Tag 1 · Woche 1 · Plan Y";"2026-03-02 10:00 Uhr";"1:00 Std."', '"1. Dips · Körpergewicht · 8 Wdh"', '#;KG;WDH', '1;+10;9', '"2. Bankdrücken · Langhantel · 8 Wdh"', '#;KG;WDH', '1;85;8', ''].join('\n');
  await einlesen(alp, csv, 'Workouts.csv', 'text/csv');
  const ka = (await gespeichert(alp)).K, dips = Object.keys(ka.ex).find(id => ka.ex[id] && ka.ex[id].n === 'Dips');
  P.ok('Alpha: ap1 bleibt Bankdrücken mit seinem Satz, Dips bekommt eine neue Kennung, Bankdrücken vom 2.3. hängt an ap1', ka.ex.ap1.n === 'Bankdrücken' && JSON.stringify(ka.log['2026-01-10'].ap1) === '[[80,8]]' &&
    dips && dips !== 'ap1' && dips !== 'ap2' && ka.log['2026-03-02'].ap1 && ka.plans.app1.n === 'Push', JSON.stringify(ka.ex));
  await al.browser.close();

  /* 16. Lauf ändern ohne die Strecke anzufassen: 10.037 m bleiben 10.037 m (das Feld zeigt 10,04) */
  const c = await oeffnen({ daten: { S: { routines: [], running: null }, LY: {}, T: { runs: { r1: { d: tag(1), m: 10037, s: 3000, hr: 150, a: 'z2' } } } } }), cp = c.page;
  await bereich(cp, 'training'); await cp.click('#v-training .subtabs [data-v="cardio"]').catch(() => {});
  await cp.evaluate(() => { const v = document.querySelector('#v-training'); if (!v.querySelector('[data-t="lauf"]')) v.querySelector('[data-fold="laeufe"]').click(); v.querySelector('[data-t="lauf"]').click(); }); await cp.waitForTimeout(150); await cp.click('#an-body [data-t="edit"]'); await cp.waitForTimeout(120);
  P.ok('Feld zeigt 10,04', (await cp.inputValue('#t-km')) === '10,04', await cp.inputValue('#t-km'));
  await cp.fill('#t-hr', '151'); await cp.click('#t-save'); await cp.waitForTimeout(150);
  const r1 = (await gespeichert(cp)).T.runs.r1;
  P.ok('… gespeichert bleiben 10.037 m, der Puls ist neu', r1.m === 10037 && r1.hr === 151, JSON.stringify(r1));
  await P.ende(c.browser);
});
