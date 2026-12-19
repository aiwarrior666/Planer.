// Schlafscore, Bilanz, Bedarf, Herzfrequenzabfall, größte Baustelle, Belastung, Stress (Auftrag 19.12., PLAN-BELASTUNG.md). Die Uhr steht fest: Mittwoch, 9.12.2026, 10:00.
// Werte von Hand gerechnet (siehe Kommentare). Am Stand davor (ALT=<ordner mit index.html>) rot.
const { oeffnen, text, bereich, gespeichert, pruefer, lauf } = require('./lib');

const url = process.env.ALT ? 'file://' + require('path').resolve(process.env.ALT, 'index.html') : undefined;
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const MI = new Date(2026, 11, 9, 10, 0), TK = '2026-12-09';
const pad = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
/* 21 Nächte bis heute, alle ab 23:30. Gewöhnlich: 420 min geschlafen (REM 84, Kern 252, Tief 84), 20 wach, Ende 06:50 (Spanne 440).
   Die letzten drei (7., 8., 9.12.) kurz: 330 min (REM 66, Kern 198, Tief 66), 20 wach, Ende 05:20 (Spanne 350). Tagespuls am 8.12. 70, Puls im Schlaf heute 56. */
function naechte() {
  const kp = {};
  for (let i = 20; i >= 0; i--) {
    const t = new Date(2026, 11, 9 - i), kurz = i <= 2, a = new Date(2026, 11, 8 - i, 23, 30).getTime(), b = a + (kurz ? 350 : 440) * 6e4;
    kp[key(t)] = kurz ? { sl: 330, na: a, nb: b, pw: 20, pr: 66, pk: 198, pt: 66, nh: 56, nv: 50 } : { sl: 420, na: a, nb: b, pw: 20, pr: 84, pk: 252, pt: 84, nh: 54, nv: 50 };
  }
  kp['2026-12-08'].ht = 70;
  return kp;
}
const daten = kp => ({ S: { routines: [], running: null }, LY: {}, W: { goal: null, goalFrom: null, entries: {} }, T: { runs: {}, hk: {}, vo: {}, kp } });
const kachel = (page, k) => text(page, '#v-gewicht .gwk[data-v="' + k + '"] b');

lauf(async () => {
  const p = pruefer('Schlaf, Belastung, Stress'), gleich = (l, ist, soll) => p.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));

  /* 1. Schlaf: Bilanz, Bedarf, Herzfrequenzabfall, Score, Baustelle */
  {
    const { browser, page, fehler } = await oeffnen({ url, uhr: MI, daten: daten(naechte()) });
    await bereich(page, 'gewicht');
    const b = await page.$('#v-gewicht [data-g="sub"][data-v="nacht"]'); if (b) { await b.click(); await page.waitForTimeout(100); }
    /* Bilanz: 7 Nächte, vier mit 420 (±0), drei mit 330 (je −90) gegen den Bedarf 420 (Median der 60 Tage davor, mindestens 7 Std) = −4:30 */
    gleich('Schlafbilanz −4:30 Std (drei Nächte je 1:30 unter dem Bedarf von 7:00)', await kachel(page, 'bil'), '−4:30Std');
    /* Bedarf heute: 420 + ein Viertel der Schuld (67,5), höchstens 60 = 480 */
    gleich('Schlafbedarf 8:00 Std (7:00 + ein Viertel der Schuld, höchstens 1 Std)', await kachel(page, 'bedarf'), '8:00Std');
    gleich('… mit Schlafenszeit für heute Abend', /^ins Bett \d\d:\d\d$/.test(await text(page, '#v-gewicht .gwk[data-v="bedarf"] .gw-s')), true);
    /* Herzfrequenzabfall: (70 − 56) ÷ 70 = 20 % */
    gleich('Herzfrequenzabfall 20 % (Tagespuls 70 am Tag davor, 56 im Schlaf)', await kachel(page, 'hfa'), '20%');
    /* Score: Dauer 330/420 → (0,786 − 0,5) ÷ 0,5 · 30 = 17,1; Effizienz 330/350 = 94 % → 10; Tief 20 % → 15; REM 20 % → 15; Wach 20 min → 10; Abfall 20 % → 10;
       Rhythmus: Aufwachen 05:20 gegen Ø 06:24 der 7 Nächte davor (fünfmal 06:50, zweimal 05:20) = 64 min, Einschlafen gleich → Ø 32 → (32 − 75) ÷ (15 − 75) · 10 = 7,2. Summe 84,3 */
    gleich('Schlafscore 84, gut', [await text(page, '#v-gewicht .sb-breit .sb-bz b'), await text(page, '#v-gewicht .sb-breit .gw-s')], ['84', 'gut']);
    gleich('Größte Baustelle der Woche: zu wenig Schlaf (die meisten verlorenen Punkte), Teil Dauer hervorgehoben', [await text(page, '#v-gewicht .sb-satz b'), await text(page, '#v-gewicht .sb-t.an > span')], ['Zu wenig Schlaf', 'Dauer']);
    /* Gegenfall: ohne Tagespuls kein Herzfrequenzabfall, der Score rechnet mit den übrigen Teilen */
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')); delete o.T.kp['2026-12-08'].ht; localStorage.setItem('takt.v1', JSON.stringify(o)); });
    await page.reload(); await page.waitForTimeout(300); await bereich(page, 'gewicht');
    { const b2 = await page.$('#v-gewicht [data-g="sub"][data-v="nacht"]'); if (b2) { await b2.click(); await page.waitForTimeout(100); } }
    /* ohne Abfall: 74,3 von 90 = 82,6 → 83 */
    gleich('ohne Tagespuls: keine Kachel Herzfrequenzabfall, Score 83 aus den übrigen Teilen', [!!(await page.$('#v-gewicht .gwk[data-v="hfa"]')), await text(page, '#v-gewicht .sb-breit .sb-bz b')], [false, '83']);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 2. Belastung: 30 min bei 140–145 (Mitte 142,5), Ruhepuls 50, ohne Geburtstag Pulsmax 190 → x = 0,661, je Minute 0,661 · 0,64 · e^(1,92 · 0,661) = 1,504, TRIMP 45,1,
        Belastung 100 · (1 − e^(−45,1 / 110)) = 34 %. Gespeichert bleiben hh, ka, kb, ht; Unsinn fällt weg. */
  {
    const kp = naechte(); kp[TK] = Object.assign(kp[TK], { rp: 50, hh: Array.from({ length: 21 }, (_, i) => i === 20 ? 30 : 0), ka: 512.4, kb: 1800, ht: 71.26 });
    kp['2026-12-01'].hh = 'kaputt'; kp['2026-12-01'].ka = -5;
    const { browser, page, fehler } = await oeffnen({ url, uhr: MI, skript: huelle, daten: daten(kp) });
    const st = (await gespeichert(page)).T.kp;
    gleich('gespeichert: Pulsstufen, Energie, Tagespuls (gerundet); Unsinn fällt weg', [st[TK].hh.length, st[TK].hh[20], st[TK].ka, st[TK].kb, st[TK].ht, 'hh' in st['2026-12-01'], 'ka' in st['2026-12-01']], [21, 30, 512, 1800, 71.3, false, false]);
    await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-g="sub"][data-v="belastung"]'); await page.waitForTimeout(150);
    gleich('Belastung heute 34 %, Ziel erst ab 7 Tagen mit Werten', [await text(page, '#v-gewicht .bl-hero .num'), await text(page, '#v-gewicht .bl-hero .sub')], ['34', 'Ziel ab 7 Tagen mit Werten']);
    gleich('Gesamtenergie 2.312 kcal (aktiv + Ruhe), Tagespuls 71', [await text(page, '#v-gewicht .gwk[data-v="en"] b'), await text(page, '#v-gewicht .gwk[data-v="ht"] b')], ['2.312kcal', '71/min']);
    await bereich(page, 'heute');
    gleich('Heute: Bogen Belastung mit 34 % neben Erholung und Schlaf', await page.$$eval('#v-heute .tr-k', l => l.map(k => k.dataset.v + ' ' + k.querySelector('b').textContent)).then(l => l.filter(x => /^belastung/.test(x))), ['belastung 34%']);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 3. Stress: Pulsmessungen von heute über die Nachricht nacht (Kennung stress), je Viertelstunde (Puls − Ruhepuls der Nacht) ÷ (Pulsmax − Ruhepuls), Stufen wie Bevel;
        der Tag wird gespeichert (sz, sm) und übersteht das Neuladen */
  {
    const kp = naechte(); kp[TK].nq = 50;
    const { browser, page, fehler } = await oeffnen({ url, uhr: new Date(2026, 11, 9, 12, 0), skript: huelle, daten: daten(kp) });
    const a = new Date(2026, 11, 9, 8, 0).getTime();
    /* 8:00–9:00 Puls 60: (60 − 50) ÷ 140 = 0,071 → (0,071 − 0,03) ÷ 0,45 = 9 (gering); 9:00–10:00 Puls 95: 0,321 → 65 (mittel); 10:00–11:00 Puls 130: 0,571 → Bewegung, fällt weg */
    await page.evaluate(a => { const hr = []; for (let t = a; t < a + 3 * 36e5; t += 3e5) hr.push([t, t < a + 36e5 ? 60 : t < a + 72e5 ? 95 : 130]); window.TrackHuelle.nacht({ tag: 'stress', hr, hv: [], st: [] }); }, a);
    await page.waitForTimeout(150);
    const sz = (await gespeichert(page)).T.kp[TK];
    gleich('Tag gespeichert: Ø 37, wach 37, im Schlaf keiner, höchster 65, niedrigster 9; Minuten gering 60, mittel 60, hoch 0', [sz.sz, sz.sm], [[37, 37, null, 65, 9], [60, 60, 0]]);
    await bereich(page, 'heute');
    /* sein Wort 19.12. abends: Vitalwerte einzeln verschiebbar, eigene Schlüssel (Prüfer 19.12.: vorher alle „gw-undefined“) */
    gleich('Vitalwerte: je Kachel ein eigener Block', await page.$$eval('#v-heute .vw .gwk', l => l.map(b => b.dataset.blk)), ['vw-nq', 'vw-nv', 'vw-sl']);
    gleich('Heute: Karte Stress mit 65 mittel, höchster 65, niedrigster 9, Ø 37', [await text(page, '#v-heute .st-card .st-z b'), await text(page, '#v-heute .st-card .st-z span'), await page.$$eval('#v-heute .st-card .st-zl b', l => l.map(b => b.textContent))], ['65', 'mittel', ['65', '9', '37']]);
    await page.click('#v-heute .st-card'); await page.waitForTimeout(300);
    gleich('Blatt Stress: Bogen mit 65, Zeit je Stufe 0 % hoch, 50 % mittel, 50 % gering', [await text(page, '#an-title'), await text(page, '#an-body .st-bogen b'), await page.$$eval('#an-body .st-zz b', l => l.map(b => b.textContent))], ['Stress', '65', ['0%', '50%', '50%']]);
    /* Prüfer 19.12.: Ein Kommentar verschluckte die halbe Zeile (letzter Puls, Satz fehlten, alles stand in einem Raster); die Karte auf der Seite Belastung tat nichts */
    gleich('Blatt Stress: letzter Puls, Satz, Linie des Tages und Zeit je Stufe untereinander (nicht im Raster der Kacheln)', await page.evaluate(() => { const f = document.querySelector('#an-body .figs');
      return [!!f && /Letzter Puls · 10:55/.test(f.textContent), !!document.querySelector('#an-body > .st-satz'), !!document.querySelector('#an-body > .st-tag'), !!document.querySelector('#an-body > .st-zeit')]; }), [true, true, true, true]);
    await page.evaluate(() => document.querySelector('#ansheet').close()); await page.waitForTimeout(100);
    await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-g="sub"][data-v="belastung"]'); await page.waitForTimeout(150);
    await page.click('#v-gewicht .st-card'); await page.waitForTimeout(300);
    gleich('Seite Belastung: Tipp auf die Karte Stress öffnet das Blatt', [await page.evaluate(() => document.querySelector('#ansheet').open), await text(page, '#an-title')], [true, 'Stress']);
    await page.evaluate(() => document.querySelector('#ansheet').close());
    await page.reload(); await page.waitForTimeout(300);
    gleich('nach dem Neuladen: der Tag bleibt gespeichert', (await gespeichert(page)).T.kp[TK].sz, [37, 37, null, 65, 9]);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }
  p.ende();
});
