// Track.-Alter (v265): Rechnung aus Studienwerten (aus index.html gelesen und ohne Seite geprüft) und die Ansicht unter Gesundheit → Alter mit Blatt, Einstellungen, Server.
// Die Uhr steht fest: Donnerstag, 10.12.2026, 20 Uhr.
const { oeffnen, bereich, gespeichert, pruefer, lauf, einstellungen } = require('./lib');

const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const UHR = new Date(2026, 11, 10, 20, 0), TK = '2026-12-10';
const pad = n => String(n).padStart(2, '0'), keyOf = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseKey = k => { const p = k.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2], 12); }, addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dayNum = k => { const p = k.split('-').map(Number); return Date.UTC(p[0], p[1] - 1, p[2]) / 86400000; }, isKey = k => typeof k === 'string' && /^\d{4}-\d\d-\d\d$/.test(k);

/* 200 Tage gleichbleibend: Ruhepuls 55, 9.000 Schritte, 30 Trainingsminuten, 6:50 h Schlaf um 23:00–6:00 (jede Nacht gleich), VO2max 50 jede Woche, Gym Mo und Do je 60 min */
function tage(f) {
  const kp = {}, vo = {}, log = {}, meta = {};
  for (let i = 0; i < 200; i++) { const dt = new Date(2026, 11, 10 - i, 12), d = keyOf(dt), b = dt.getTime() - 12 * 36e5;
    kp[d] = Object.assign({ rp: 55, sc: 9000, ex: 30, sl: 410, na: b - 1 * 36e5, nb: b + 6 * 36e5 }, f ? f(i) : {});
    if (i % 7 === 0) vo[d] = 50; if (dt.getDay() === 1 || dt.getDay() === 4) { log[d] = { x1: [[80, 8]] }; meta[d] = { dur: 3600 }; } }
  return { kp, vo, log, meta };
}
const daten = (t, E) => ({ S: { routines: [], running: null }, LY: {}, N: { folders: {}, tasks: {}, notes: {} }, T: { runs: {}, kp: t.kp, vo: t.vo }, K: { ex: { x1: { n: 'Bankdrücken' } }, log: t.log, meta: t.meta }, E: E || {} });

lauf(async () => {
  const p = pruefer('Track.-Alter'), gleich = (l, ist, soll) => p.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));
  const nah = (l, ist, soll, e = 0.01) => p.ok(l, typeof ist === 'number' && Math.abs(ist - soll) <= e, 'ist ' + ist + ', soll ' + soll);

  /* 1. Rechnung ohne Seite */
  {
    const src = require('fs').readFileSync(require('path').join(__dirname, '..', 'index.html'), 'utf8');
    const st = src.slice(src.indexOf('/* ---------- Gesundheit: Track.-Alter'), src.indexOf('/* Ansicht „Alter“'));
    const mk = (E, t) => new Function('E', 'T', 'K', 'kDay', 'svGymTage', 'isKey', 'keyOf', 'addDays', 'parseKey', 'dayNum', st + '; return { alRechne, alTempo, alSri, AL_TEILE, alJ, AL_B };')(
      E, { kp: t.kp, vo: t.vo }, { log: t.log, meta: t.meta, uhr: {} }, d => Object.keys(t.log[d] || {}), () => Object.keys(t.log).sort(), isKey, keyOf, addDays, parseKey, dayNum);
    const r = mk({ geb: '2001-03-15', sex: 'm' }, tage()), q = k => r.AL_TEILE.find(x => x.k === k), a25 = { j: 25, sex: 'm' };
    nah('Gompertz: doppeltes Risiko sind 8 Jahre', r.alJ(2), 8);
    nah('VO2max am Median (25 Jahre: 48) zählt 0', q('vo').j(48, a25)[0], 0);
    nah('VO2max 1 MET darüber: ln(0,87) / (ln 2 / 8)', q('vo').j(51.5, a25)[0], Math.log(0.87) / r.AL_B);
    nah('VO2max über 4 MET hinaus zählt nicht weiter', q('vo').j(48 + 3.5 * 6, a25)[0], 4 * Math.log(0.87) / r.AL_B);
    nah('VO2max Frau: Median 37,6 mit 25', q('vo').j(37.6, { j: 25, sex: 'w' })[0], 0);
    nah('Ruhepuls 70 zählt 0, 60 rund −1 Jahr', q('rp').j(60)[0], -Math.log(1.09) / r.AL_B);
    nah('Schritte 7.000 zählen 0', q('sc').j(7000, a25)[0], 0);
    nah('Schritte 2.000: HR 1 / 0,53 (Ding 2025)', q('sc').j(2000, a25)[0], -Math.log(0.53) / r.AL_B);
    nah('Schritte unter 60: ab 10.901 flach', q('sc').j(15000, a25)[0], q('sc').j(10901, a25)[0], 1e-9);
    p.ok('Schritte unter 60: 10.000 besser als 7.000', q('sc').j(10000, a25)[0] < -0.5);
    nah('Schritte ab 60: über 7.000 nichts mehr', q('sc').j(12000, { j: 65, sex: 'm' })[0], 0);
    nah('Trainingsminuten 150 zählen 0', q('ex').j(150)[0], 0);
    p.ok('Trainingsminuten 600 jünger als 300', q('ex').j(600)[0] < q('ex').j(300)[0] && q('ex').j(300)[0] < 0);
    nah('Krafttraining 0 zählt 0, ab 40 min ln(0,85)', q('kr').j(120)[0], Math.log(0.85) / r.AL_B);
    nah('Schlaf: 6,5 h gemessen = 7 h erfragt, zählt 0', q('sl').j(390)[0], 0);
    nah('Schlaf: 5,5 h gemessen: 1 h zu wenig', q('sl').j(330)[0], Math.log(1.06) / r.AL_B);
    nah('Schlaf: 8,5 h gemessen: 2 h zu viel', q('sl').j(510)[0], 2 * Math.log(1.13) / r.AL_B);
    nah('Schlafrhythmus 81 zählt 0', q('sri').j(81)[0], 0);
    nah('Schlafrhythmus 66 und tiefer: HR 1,53 (Cribb 2023)', q('sri').j(50)[0], Math.log(1.53) / r.AL_B);
    p.ok('Spanne: jeder Teil hat untere und obere Grenze um den Wert', r.AL_TEILE.every(x => { const v = x.j(x.k === 'vo' ? 55 : x.k === 'rp' ? 62 : x.k === 'sc' ? 5000 : x.k === 'sri' ? 70 : x.k === 'sl' ? 330 : 60, a25); return v.length === 3 && Math.min(v[1], v[2]) <= v[0] + 1e-9 && Math.max(v[1], v[2]) >= v[0] - 1e-9; }));
    nah('SRI: jede Nacht gleich = 100', r.alSri(Array.from({ length: 30 }, (x, i) => keyOf(addDays(parseKey(TK), i - 29)))), 100);
    const a = r.alRechne(TK);
    p.ok('Alter: sieben Teile, echtes Alter 25,7', a && a.teile.length === 7 && Math.abs(a.echt - 25.74) < 0.01, JSON.stringify(a && a.teile.map(x => x.k)) + ' ' + (a && a.echt));
    nah('Alter = echt + Summe der Teile', a.alter, a.echt + a.teile.reduce((s, x) => s + x.j, 0), 1e-9);
    nah('Ruhepuls zählt neben VO2max halb', a.teile.find(x => x.k === 'rp').j, q('rp').j(55)[0] * 0.5, 1e-9);
    nah('gleichbleibend: Tempo 1,0x', r.alTempo(TK), 1, 1e-6);
    const b = mk({ geb: '2001-03-15', sex: 'm' }, tage(i => i < 30 ? { rp: 50, sc: 11000 } : {}));
    p.ok('besser in den letzten 30 Tagen: Tempo unter 1', b.alTempo(TK) < 1, String(b.alTempo(TK)));
    gleich('ohne Geburtstag kein Alter', mk({}, tage()).alRechne(TK), null);
    gleich('unter 18 kein Alter', mk({ geb: '2010-01-01' }, tage()).alRechne(TK), null);
    const wenig = tage(i => i > 10 ? { rp: null, sc: null, ex: null, sl: null, na: null, nb: null } : {}); wenig.vo = {}; wenig.log = {};
    gleich('mit weniger als drei Teilen kein Alter', mk({ geb: '2001-03-15' }, wenig).alRechne(TK), null);
  }

  /* 2. Ansicht: ohne Geburtstag ein Knopf in die Einstellungen; dort Geburtstag und Geschlecht */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, skript: huelle, daten: daten(tage()) });
    await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-g="sub"][data-v="alter"]'); await page.waitForTimeout(150);
    gleich('ohne Geburtstag: Hinweis mit Knopf', await page.$eval('#v-gewicht .empty', e => e.innerText.includes('Geburtstag') && !!e.querySelector('[data-g="algeb"]')), true);
    await page.click('#v-gewicht [data-g="algeb"]'); await page.waitForTimeout(250);
    gleich('Knopf öffnet Einstellungen → Gesundheit', await page.$eval('#es-title', e => e.textContent), 'Gesundheit');
    /* Sein Bild 17.12.: Im kurzen Feld rechts in der Zeile stand das Datum links, rechts blieb das Feld leer. Mittig; am iPhone richtet die eigene Regel für den Wert das Datum aus
       (der Test-Browser kennt sie nicht, darum auch im Code geprüft). Gegenfall: Das breite Datumsfeld im Blatt Gewicht bleibt linksbündig wie ein Textfeld. */
    gleich('Geburtstag: Datum im kurzen Feld mittig', await page.$eval('#es-geb', e => getComputedStyle(e).textAlign), 'center');
    p.ok('Geburtstag: mittig auch am iPhone (Regel für den Wert des Datums)', /\.es-geb input::-webkit-date-and-time-value\{text-align:center\}/.test(require('fs').readFileSync(require('path').resolve(__dirname, '..', 'index.html'), 'utf8')));
    gleich('Gegenfall: breites Datumsfeld bleibt linksbündig', await page.$eval('#w-date', e => getComputedStyle(e).textAlign), 'start');
    await page.fill('#es-geb', '2001-03-15'); await page.dispatchEvent('#es-geb', 'change');
    await page.click('#es-body [data-h="sex"][data-v="w"]');
    gleich('gespeichert: Geburtstag und Geschlecht', await gespeichert(page).then(d => [d.E.geb, d.E.sex]), ['2001-03-15', 'w']);
    await page.click('#es-body [data-h="sex"][data-v="m"]');
    await page.keyboard.press('Escape'); await page.waitForTimeout(300);
    const z = await page.$eval('#v-gewicht .al', e => e.innerText.replace(/\s+/g, ' '));
    p.ok('Ring mit Zahl, „Biologisches Alter“ und „Jahre jünger“', /\d+,\d Biologisches Alter \d+,\d Jahre (jünger|älter)/i.test(z), z);
    gleich('Ring: Canvas da', await page.$$eval('#v-gewicht .al canvas', l => l.length), 1);
    gleich('Tempo gleichbleibend 1,0x', await page.$eval('#v-gewicht .al-tk b', e => e.textContent), '1,0x');
    const zeilen = await page.$$eval('#v-gewicht .al-l [data-g="alteil"]', l => l.map(b => b.dataset.v));
    gleich('sieben Teile, die stärksten Verjünger oben', zeilen.length, 7);
    await page.click('#v-gewicht .al-l [data-v="sc"]'); await page.waitForTimeout(250);
    p.ok('Blatt eines Teils: Name und Quelle', await page.evaluate(() => document.querySelector('#al-title').textContent === 'Schritte' && document.querySelector('#al-body').innerText.includes('Ding 2025')));
    p.ok('Blatt: zählt halb', await page.$eval('#al-body', e => e.innerText.includes('halb')));
    await page.click('#al-close'); await page.waitForTimeout(300);
    p.ok('Wolke ist ein echter Knopf ohne tabindex (v282: sonst blauer Fokusrahmen am iPhone nach dem Tippen)', await page.$eval('#v-gewicht .al', e => e.tagName === 'BUTTON' && !e.hasAttribute('tabindex') && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(e).borderTopWidth === '0px'));
    await page.click('#v-gewicht .al'); await page.waitForTimeout(250);
    p.ok('Tipp auf den Ring: „Wie gerechnet“ mit Gompertz', await page.evaluate(() => document.querySelector('#al-title').textContent === 'Wie gerechnet' && document.querySelector('#al-body').innerText.includes('Gompertz')));
    await page.click('#al-close'); await page.waitForTimeout(300);
    /* Server: track-heute mit track_alter, track-koerper mit Schritten */
    await page.evaluate(() => { window.TrackHuelle.info({ app: '3.9', server: { t: 0, s: 0 } }); window.TrackHuelle.lernplan({ verbunden: true, status: 404 }); });
    await page.evaluate(() => window.TrackHuelle.hochladen()); await page.waitForTimeout(400);
    const docs = await page.evaluate(() => { const m = window.__post.filter(x => x.art === 'server').pop(); return m && { h: JSON.parse(m.docs['track-heute']), k: JSON.parse(m.docs['track-koerper']) }; });
    p.ok('Server: track-heute.track_alter mit sieben Teilen und Tempo 1', !!docs && docs.h.track_alter && docs.h.track_alter.teile.length === 7 && docs.h.track_alter.tempo === 1, JSON.stringify(docs && docs.h.track_alter));
    const zl = docs && docs.k.tage.find(x => x[0] === TK);
    gleich('Server: track-koerper hat Schritte und Trainingsminuten', zl && zl.slice(18, 20), [9000, 30]);   // feste Plätze 18 und 19 (bis v297 von hinten gezählt; seit v298 hängt nacht_ruhepuls dahinter, die alten Spalten bleiben an ihrem Platz)
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 3. Health 3.9: Schritte und Trainingsminuten je Tag kommen an und bleiben */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, skript: huelle, daten: daten({ kp: {}, vo: {}, log: {}, meta: {} }) });
    await page.evaluate(() => window.TrackHuelle.form({ kp: [{ d: '2026-12-09', sc: 8123, ex: 41 }, { d: '2026-12-08', sc: -5, ex: 5000 }] })); await page.waitForTimeout(200);
    gleich('Schritte und Minuten gespeichert, Unsinn nicht', (await gespeichert(page)).T.kp, { '2026-12-09': { sc: 8123, ex: 41 } });
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 4. Hell, 320 px: nichts ragt hinaus */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, skript: huelle, daten: daten(tage(), { geb: '2001-03-15', sex: 'm' }), hell: true, breite: 320 });
    await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-g="sub"][data-v="alter"]'); await page.waitForTimeout(200);
    gleich('320 px: nichts breiter als die Seite', await page.evaluate(() => [...document.querySelectorAll('#v-gewicht *')].filter(e => e.getBoundingClientRect().right > innerWidth + 0.5).map(e => e.tagName + '.' + (e.getAttribute('class') || '') + ':' + Math.round(e.getBoundingClientRect().right) + '/' + (e.closest('[class]') || {}).className)), []);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }
  /* v285: Fortschritt zeigt das Alterungstempo statt des Alters, je volle Woche (Mo–So); die Zahl ändert sich erst montags */
  {
    /* die letzten 20 Tage weniger Schlaf und Schritte: Tempo über 1x, und es ändert sich von Tag zu Tag */
    const t = tage(i => i < 20 ? { sc: 4000, sl: 330 } : {}), wert = async uhr => { const { browser, page, fehler } = await oeffnen({ uhr, skript: huelle, daten: daten(t, { geb: '2001-03-15', sex: 'm' }) });
      await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="fort"]'); await page.waitForTimeout(150);
      const r = await page.evaluate(() => { const b = document.querySelector('#v-training [data-t="feb"][data-v="al"]'); return b ? { n: b.querySelector('span').textContent, z: b.querySelector('b').firstChild.textContent.trim(), alt: !!document.querySelector('#v-training').innerText.match(/Biologisches Alter/) } : null; });
      await browser.close(); return Object.assign({ fehler }, r); };
    const mi = await wert(new Date(2026, 11, 9, 20, 0)), so = await wert(new Date(2026, 11, 13, 20, 0)), mo = await wert(new Date(2026, 11, 14, 20, 0));
    gleich('Fortschritt: Zeile heißt „Alterungstempo“, „Biologisches Alter“ steht dort nicht mehr', [mi.n, mi.alt], ['Alterungstempo', false]);
    p.ok('… Wert mit „x“ (wie unter Gesundheit → Alter)', /^−?\d+,\d+x$/.test(mi.z), mi.z);
    gleich('… Mittwoch und Sonntag derselben Woche: dieselbe Zahl (letzte volle Woche)', so.z, mi.z);
    p.ok('… Montag: die neue Woche zählt (Zahl anders, weil die schlechten Tage weiterlaufen)', mo.z !== so.z, mi.z + ' / ' + so.z + ' / ' + mo.z);
    gleich('keine Fehler', [].concat(mi.fehler, so.fehler, mo.fehler), []);
  }

  p.ende();
});
