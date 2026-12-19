// Cardio (v159): Arten der Läufe (Zone 2, Intervall/Schwelle) mit eigener Seite, Frage nach der Art, Vergleich nur innerhalb der Art; Balken wie in iOS; aufgeräumt.
const { oeffnen, text, bereich, gespeichert, pruefer, lauf } = require('./lib');

lauf(async () => {
  const P = pruefer('Cardio');
  /* Uhr fest auf Fr, 20.11.2026. Läufe im November: z1 Zone 2 (5.), i1 Intervall/Schwelle (8.), z2 Zone 2 (12.), o1 ohne Art (18.).
     i1 5 km in 25:00 = 5:00 /km, o1 5 km in 24:00 = 4:48 /km. Wird o1 Intervall/Schwelle, ist i1 sein Vergleich: 12 s pro km schneller (nicht z2 vom 12., der dazwischen liegt). */
  const runs = { z1: { d: '2026-11-05', m: 6000, s: 2400, hr: 140, a: 'z2' }, i1: { d: '2026-11-08', m: 5000, s: 1500, hr: null, a: 'is' },
    z2: { d: '2026-11-12', m: 7000, s: 2700, hr: 141, a: 'z2' }, o1: { d: '2026-11-18', m: 5000, s: 1440, hr: null } };
  const o = await oeffnen({ uhr: new Date('2026-11-20T12:00:00'), ohneArt: true, reserve: true, daten: { S: { routines: [], running: null }, LY: {}, T: { runs } } }), page = o.page;
  await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="cardio"]'); await page.waitForTimeout(100);
  const frage = () => text(page, '#t-ov .l-resv:not(.weg)');
  P.ok('Lauf ohne Art: Die Frage liegt über Cardio, mit dem Lauf und den fünf Arten (seit 18.12.)', (await frage()) === 'Mi., 18. Nov. · 5,0 km · 24:00 Welcher Lauf? Zone 2 Langer Lauf Tempo Intervall Wettkampf Später', await frage());
  P.ok('Art als Menü unter „Gym | Cardio“ (seit 18.12. fünf Arten), Zone 2 gewählt; daneben „Nächster Lauf“ offen', (await text(page, '#v-training .c-art-w .pull-k')) === 'Zone 2' && (await page.$$('#v-training .c-art-w [data-t="art"]')).length === 5 && (await text(page, '#v-training .c-next')) === 'Nächster Lauf offen');
  P.ok('kein großer Knopf „Lauf eintragen“ mehr (das Plus oben tut es)', !(await page.$('#v-training .primary')));
  // Zone 2: nur z1 und z2, 13 km
  P.enthaelt('Seite Zone 2: nur ihre zwei Läufe (6 + 7 = 13 km)', await text(page, '#v-training .hero'), ['13,0', '2 Läufe']);
  await page.click('#t-ov .l-resv-x'); await page.waitForTimeout(60);
  P.ok('„Später“: Die Frage ist weg, eine Zeile holt sie zurück', (await frage()) === '' && (await text(page, '#v-training .c-ohne')) === '1 Lauf ohne Art · zuordnen', await text(page, '#v-training .c-ohne'));
  await page.click('#v-training .c-ohne'); await page.waitForTimeout(60);
  P.ok('… ein Tipp auf die Zeile fragt wieder', (await frage()).includes('Welcher Lauf?'));
  await page.click('#t-ov [data-v="is"]'); await page.waitForTimeout(80);
  const g = await gespeichert(page);
  P.ok('Wahl „Intervall“: am Lauf gespeichert, die Seite wechselt dorthin, die Zeile ist weg', g.T.runs.o1.a === 'is' && g.E.cArt === 'is' && (await text(page, '#v-training .c-art-w .pull-k')) === 'Intervall' && !(await page.$('#v-training .c-ohne')) && (await frage()) === '', JSON.stringify([g.T.runs.o1, g.E.cArt]));
  P.enthaelt('Seite Intervall/Schwelle: i1 und o1 (10 km), Vergleich mit i1: 12 s pro km schneller', await text(page, '#v-training'), ['10,0', '2 Läufe', '12 s']);
  P.ok('Messwert im Graphen: bei Intervall/Schwelle steht Pace vorn', (await text(page, '#v-training [data-t="metric"][aria-pressed="true"]')) === 'Pace');
  // Neuer Lauf über die Zeile in „Läufe“ (seit v213 ohne Plus oben): Art vorgewählt wie die Seite
  await page.evaluate(() => { const v = document.querySelector('#v-training'); if (!v.querySelector('[data-t="add"]')) v.querySelector('[data-fold="laeufe"]').click(); v.querySelector('[data-t="add"]').click(); }); await page.waitForTimeout(80);
  P.ok('Blatt „Lauf eintragen“: Art vorgewählt wie die Seite, fünf Arten zur Wahl', (await text(page, '#t-art [aria-pressed="true"]')) === 'Intervall' && (await page.$$('#t-art .chip')).length === 5);
  await page.click('#t-art [data-v="z2"]'); await page.fill('#t-km', '5'); await page.fill('#t-min', '30');
  await page.click('#t-save'); await page.waitForTimeout(150);
  const g2 = await gespeichert(page), neu = Object.values(g2.T.runs).find(r => r && r.d === '2026-11-20');
  P.ok('gespeichert mit der gewählten Art, die Seite folgt (Zone 2)', neu && neu.a === 'z2' && g2.E.cArt == null && (await text(page, '#v-training .c-art-w .pull-k')) === 'Zone 2', JSON.stringify(neu));
  // Balken im Jahr: oben gerundet, volle Fläche; Ablesen wählt den Balken, ohne Linie und Punkt
  await page.click('#v-training [data-t="mode"][data-v="year"]'); await page.waitForTimeout(80);
  const svg = await page.$('#v-training .card.chart svg.scrub.balken'), b = svg && await svg.boundingBox();
  P.ok('Jahr: Balken als Pfad (oben gerundet), der laufende Monat voll', !!svg && (await page.$$eval('#v-training path.g-pos.jetzt', l => l.length)) === 1);
  if (b) { await page.mouse.click(b.x + b.width * 0.69, b.y + b.height * 0.5); await page.waitForTimeout(80); }
  const ab = await page.evaluate(() => { const s = document.querySelector('#v-training svg.balken'), l = s.querySelector('.g-scrub line'); return { wahl: s.classList.contains('wahl'), sel: s.querySelectorAll('.g-pos.sel').length, linie: l ? getComputedStyle(l).display : '', schild: (s.querySelector('.g-scrub text') || {}).textContent }; });
  P.ok('Ablesen: ein Balken gewählt, keine Linie, Schild mit dem Wert (November: 6 + 7 + 5 = 18 km)', ab.wahl && ab.sel === 1 && ab.linie === 'none' && ab.schild === '18,0 kmNovember', JSON.stringify(ab));
  /* Vergleich unter der großen Zahl (v176): November bis heute 6 km, Oktober bis zum 20. 4 km (der Lauf am 25. zählt nicht) → „2,0 km mehr als bis zum 20. Oktober“ */
  const v = await oeffnen({ uhr: new Date('2026-11-20T12:00:00'), daten: { S: { routines: [], running: null }, LY: {}, T: { runs: { a: { d: '2026-10-03', m: 4000, s: 1500, hr: 140, a: 'z2' }, b: { d: '2026-10-25', m: 9000, s: 3300, hr: 140, a: 'z2' }, c: { d: '2026-11-05', m: 6000, s: 2300, hr: 140, a: 'z2' } } } } });
  await bereich(v.page, 'training'); await v.page.click('#v-training .subtabs [data-v="cardio"]'); await v.page.waitForTimeout(150);
  const vglC = await v.page.evaluate(() => { const p = [...document.querySelectorAll('#v-training .hero .sub')].pop(); return p.textContent + '|' + !!p.querySelector('.up'); });
  P.ok('Cardio: „2,0 km mehr als bis zum 20. Oktober“, der Betrag grün', vglC === '2,0 km mehr als bis zum 20. Oktober|true', vglC);
  await v.browser.close();
  /* ---- v229: Details aus Health (iPhone-App ab 2.8). Die Hülle ist nachgestellt und liefert Strecke und Puls in Abschnitten von 10 s; gerechnet wird in der App. ----
     Lauf B (17.11., Intervall/Schwelle): 10 min Einlaufen mit 9 km/h (25 m je Abschnitt), 6 × (3 min Belastung, 2 min Gehen mit 6 km/h), 10 min Auslaufen.
       Belastungen 1 bis 5 mit 42 m je Abschnitt (15,12 km/h, 756 m), die sechste mit 39,9 m (14,36 km/h, 718 m): Ø (5 × 756 + 718) / 1080 s = 15,0 km/h, letzte zur ersten −5,0 %.
     Lauf A (10.11.) genauso mit 40 m je Abschnitt: 14,4 km/h, B ist also 0,6 km/h schneller.
     Lauf Z (18.11., Zone 2): 40 min mit 9 km/h, Puls erst 140, ab der Mitte 147. Ohne die ersten fünf Minuten sind die Hälften je 105 Abschnitte: Schläge 90 × 140 + 15 × 147 = 14805 gegen 105 × 147 = 15435,
       Drift seit 18.12. nach Friel (erste − zweite) / erste = 1 − 14805 / 15435 = 4,1 % (bis dahin 15435 / 14805 − 1 = 4,3 %). Lauf Z0 (11.11.): Puls durchgehend 138, Drift 0.
     Zonen mit Ruhepuls 50 und Maximalpuls 185 (gemessen höchstens 170, also die Untergrenze): Grenzen 131, 144,5, 158, 171,5. Z: 20 min in Zone 2 (140), 20 min in Zone 3 (147) = 50 %; Z0: 100 %. */
  {
    const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: q => window.__post.push(JSON.parse(JSON.stringify(q))) } } }; };
    const U = n => 'AAAAAAAA-0000-4000-8000-00000000000' + n, wdh = (v, n) => new Array(n).fill(v);
    const iv = (schnell, letzte) => [].concat(wdh(25, 60), ...[0, 1, 2, 3, 4, 5].map(k => wdh(k === 5 ? letzte : schnell, 18).concat(wdh(100 / 6, 12))), wdh(25, 60));
    const ivPuls = [].concat(wdh(130, 60), ...[0, 1, 2, 3, 4, 5].map(() => wdh(170, 18).concat(wdh(150, 12))), wdh(135, 60));
    const sum = a => Math.round(a.reduce((x, y) => x + y, 0));
    const spA = iv(40, 40), spB = iv(42, 39.9);
    const runs = { a: { d: '2026-11-10', m: sum(spA), s: 3000, hr: 150, a: 'is', h: U(1) }, b: { d: '2026-11-17', m: sum(spB), s: 3000, hr: 152, a: 'is', h: U(2) },
      z: { d: '2026-11-18', m: 6000, s: 2400, hr: 143, a: 'z2', h: U(3) }, z0: { d: '2026-11-11', m: 6000, s: 2400, hr: 138, a: 'z2', h: U(4) }, hand: { d: '2026-11-03', m: 5000, s: 1800, hr: null, a: 'z2' } };
    const h = await oeffnen({ uhr: new Date('2026-11-20T12:00:00'), skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, T: { runs }, E: { cArt: 'is' } } }), hp = h.page;
    const posts = () => hp.evaluate(() => window.__post.filter(q => q.art === 'laufDetails'));
    /* Prüfung 8.12.: Solange die Hülle details nicht meldet (iOS hat nach den Laufwerten noch nicht gefragt, oder Fassung 2.8), wird nicht gefragt: Sonst kämen Strecke und Puls, die Laufwerte aber nie mehr */
    await hp.evaluate(() => window.TrackHuelle.info({ app: '2.8', health: 'an' })); await hp.waitForTimeout(60);
    P.ok('ohne „details“ in der Auskunft fragt die App nicht', (await posts()).length === 0);
    await hp.evaluate(() => window.TrackHuelle.info({ app: '2.9', health: 'an', details: true })); await hp.waitForTimeout(60);
    let ps = await posts();
    P.ok('Health verbunden: Die App fragt einmal nach den Details der Läufe aus Health, die jüngsten zuerst; der Lauf von Hand ist nicht dabei', ps.length === 1 && ps[0].ids.join() === [U(3), U(2), U(4), U(1)].join(), JSON.stringify(ps));
    const n = await hp.evaluate(l => window.TrackHuelle.laufDetails(l), [
      { id: U(2), z: 10, sp: spB, pu: ivPuls }, { id: U(1), z: 10, sp: spA, pu: ivPuls },
      { id: U(3), z: 10, sp: wdh(25, 240), pu: wdh(140, 120).concat(wdh(147, 120)), sl: 1.1, bk: 250, vo: 9.2, pw: 230, st: 6600, hm: 35 }, { id: U(4), z: 10, sp: wdh(25, 240), pu: wdh(138, 240) }, { id: 'FREMD', z: 10, sp: [1] }]);
    await hp.evaluate(() => window.TrackHuelle.form({ vo: [['2026-10-01', 47.5], ['2026-11-15', 48.2]], rp: 50 })); await hp.waitForTimeout(80);
    let g = await gespeichert(hp); const B = g.T.runs.b, Z = g.T.runs.z;
    P.ok('Antwort: vier Läufe bekommen Details, die fremde Kennung nichts; danach fragt die App nicht noch einmal', n === 4 && (await posts()).length === 1 && Object.keys(g.T.runs).length === 5, n + ' ' + JSON.stringify(await posts()));
    P.ok('Intervalle erkannt: sechs Belastungen zu 3 Minuten, die erste 756 m mit Puls bis 170 und 2 Minuten Pause, die letzte 718 m ohne Pause danach',
      B.dv === 2 && B.iv.length === 6 && B.iv[0].join() === '756,180,170,120' && B.iv[5].join() === '718,180,170,0', JSON.stringify(B.iv));
    P.ok('Verlauf: 300 Abschnitte werden 75 Punkte zu 40 s; Einlaufen 9,0 km/h, Belastung 15,1 km/h', B.ku.z === 40 && B.ku.v.length === 75 && B.ku.v[0] === 90 && B.ku.v[16] === 151, JSON.stringify(B.ku).slice(0, 160));
    P.ok('Zone-2-Lauf: keine Belastungen (ein Tempo), Drift 4,1 %, Puls-Verteilung 140 und 147 je 20 Minuten, Laufwerte der Uhr gespeichert',
      !Z.iv && Z.dr === 4.1 && Z.hz[0] === 140 && Z.hz[1] === 1200 && Z.hz[8] === 1200 && Z.hz.length === 9 && Z.sl === 1.1 && Z.bk === 250 && Z.vo === 9.2 && Z.pw === 230 && Z.st === 6600 && Z.hm === 35, JSON.stringify(Z));
    P.ok('VO2max je Tag und Ruhepuls gespeichert', g.T.vo['2026-11-15'] === 48.2 && g.T.rp === 50, JSON.stringify([g.T.vo, g.T.rp]));
    /* Seite Intervall/Schwelle */
    await bereich(hp, 'training'); await hp.click('#v-training .subtabs [data-v="cardio"]'); await hp.waitForTimeout(100);
    const tv = () => text(hp, '#v-training');
    P.enthaelt('Intervall/Schwelle: Kachel „Belastung“ statt Effizienz (Ø beider Läufe 14,7 km/h), Graph zeigt von selbst die Intervalle', await tv(), ['14,7km/h Belastung', 'Letzte Läufe Intervalle']);
    P.ok('… als Kurve der zwei Läufe', !!(await hp.$('#v-training svg[aria-label="Intervalle der letzten 2 Läufe"]')));
    P.enthaelt('Klappzeile „Letzter Lauf“: rechts der Vergleich der Belastung', await text(hp, '#v-training [data-fold="letzterLauf"]'), ['50:00 +0,6 km/h']);
    await hp.click('#v-training [data-fold="letzterLauf"]'); await hp.waitForTimeout(60);
    P.enthaelt('… aufgeklappt: Tempo der Belastungen mit „6 × 3:00“, Balken je Belastung, Abfall zur letzten', (await text(hp, '#v-training .kvs')), ['6 × 3:00 15,0km/h +0,6 km/h', 'Letzte zur ersten −5,0%']);
    P.ok('… sechs Balken; beim Ablesen steht die Belastung mit Dauer, Tempo und Puls', (await hp.$$eval('#v-training .kvs svg[aria-label="Tempo je Belastung"] path.g-pos', l => l.length)) === 6 &&
      (await hp.$eval('#v-training .kvs svg[aria-label="Tempo je Belastung"]', e => JSON.parse(e.dataset.pts)[5][2])) === 'Intervall 6 · 3:00 · 14,4 km/h · Puls bis 170');
    await hp.click('#v-training [data-fold="laeufe"]'); await hp.waitForTimeout(60);
    P.enthaelt('Liste: Der Lauf zeigt das Tempo der Belastungen statt der Pace', await text(hp, '#v-training [data-id="b"]'), ['15,0 km/h', '6 × 3:00 · +0,6 km/h']);
    P.enthaelt('Wochen: diese Woche 8,7 + 6,0 km; über vier Wochen 17 von 34,2 km locker (mit dem Lauf von Hand am 3.11.)', await text(hp, '#v-training [data-fold="cardioWochen"]'), ['Diese Woche 14,7 km', '50 % locker']);
    await hp.click('#v-training [data-fold="cardioWochen"]'); await hp.waitForTimeout(60);
    P.ok('… acht Wochen, beim Ablesen die Woche ab Montag mit dem harten Anteil', (await hp.$eval('#v-training svg[aria-label^="Kilometer je Woche"]', e => JSON.parse(e.dataset.pts).pop()[2])) === 'ab Mo., 16. Nov. · 14,7 km · 8,7 hart' &&
      (await hp.$$eval('#v-training svg[aria-label^="Kilometer je Woche"] text[text-anchor="middle"]', l => l.map(t => t.textContent).join(' '))) === '28. 5. 12. 19. 26. 2. 9. 16.');
    P.enthaelt('Form: VO2max der Uhr in der Zeile', await text(hp, '#v-training [data-fold="cardioForm"]'), ['Form', 'VO2max 48,2', '10 km']);
    /* Blatt des Laufs: Details oben, Tastatur bleibt zu; nur die Art ändern lässt Kennung und Details stehen, eine andere Strecke nimmt sie weg */
    await hp.click('#v-training [data-id="b"]'); await hp.waitForTimeout(100); await hp.click('#an-body [data-t="edit"]'); await hp.waitForTimeout(150);
    P.ok('Blatt: Verlauf (Tempo und Puls) und Belastungen stehen oben, kein Feld hat den Fokus', !!(await hp.$('#t-detail svg[aria-label="Tempo und Puls im Verlauf"] .g-puls')) && !!(await hp.$('#t-detail svg[aria-label="Tempo je Belastung"]')) &&
      (await hp.evaluate(() => document.activeElement.id)) !== 't-km');
    await hp.click('#t-save'); await hp.waitForTimeout(120); g = await gespeichert(hp);
    P.ok('unverändert gespeichert: Kennung und Details bleiben', g.T.runs.b.h === U(2) && g.T.runs.b.dv === 2 && g.T.runs.b.iv.length === 6, JSON.stringify(g.T.runs.b).slice(0, 120));
    /* Seite Zone 2 */
    await hp.click('#v-training .c-art-w .pull-k'); await hp.click('#v-training .c-art-w [data-t="art"][data-v="z2"]'); await hp.waitForTimeout(80);   // seit 18.12. ein Menü
    P.enthaelt('Zone 2, „Letzter Lauf“ (offen): Anteil in Zone 2 und Pulsdrift je mit Vergleich zum Lauf davor', await text(hp, '#v-training .kvs'), ['In Zone 2 50% −50', 'Pulsdrift 4,1% +4,1', 'Z3 20:00 Z2 20:00 Z1 0:00']);
    P.ok('… mehr Zone 2 wäre grün, mehr Drift ist rot', (await hp.$$eval('#v-training .kvs .delta.down', l => l.length)) >= 2);
    const menue = await hp.$$eval('#v-training .pull-m [data-t="metric"]', l => l.map(b => b.textContent).join('|'));
    P.ok('Auswahl im Graphen: nur Messwerte mit zwei Läufen (Schrittwerte hat nur einer)', menue === 'Effizienz|Pace|In Zone 2|Pulsdrift', menue);
    await hp.click('#v-training .card.chart .pull-k'); await hp.click('#v-training .card.chart .pull-m [data-v="dr"]'); await hp.waitForTimeout(80);
    P.ok('Pulsdrift gewählt: gemerkt, Kurve mit gedrehter Achse (weniger Drift steht oben)', (await gespeichert(hp)).E.cMet === 'dr' && (await hp.$eval('#v-training svg[aria-label="Pulsdrift der letzten 2 Läufe"]', e => { const q = JSON.parse(e.dataset.pts); return q[0][1] < q[1][1] && q[1][2]; })) === 'Mi., 18. Nov. · 4,1 %');
    await hp.evaluate(() => { const v = document.querySelector('#v-training'); if (!v.querySelector('[data-id="z"]')) v.querySelector('[data-fold="laeufe"]').click(); v.querySelector('[data-id="z"]').click(); }); await hp.waitForTimeout(100); await hp.click('#an-body [data-t="edit"]'); await hp.waitForTimeout(150);
    P.enthaelt('Blatt des Zone-2-Laufs: Zonen und die Laufwerte der Uhr (6600 Schritte in 40 min = 165)', await text(hp, '#t-detail'), ['Z2 20:00', '4,1% Pulsdrift', '165 Schritte/min', '1,10m Schrittlänge', '250ms Bodenkontakt', '9,2cm Vertikal', '230W Leistung', '35 m Anstieg']);
    await hp.fill('#t-km', '6,5'); await hp.click('#t-save'); await hp.waitForTimeout(120); g = await gespeichert(hp);
    P.ok('Strecke von Hand geändert: Kennung und Details sind weg, der Lauf bleibt', g.T.runs.z.m === 6500 && !g.T.runs.z.h && !g.T.runs.z.dv && !g.T.runs.z.hz && !g.T.runs.z.sl, JSON.stringify(g.T.runs.z));
    /* Einstellungen: Maximalpuls; mit 200 liegen die Grenzen bei 140 und 155, der Lauf Z0 (Puls 138) fällt aus Zone 2 */
    await hp.click('#gear'); await hp.waitForTimeout(80);
    P.enthaelt('Einstellungen → Cardio: Maximalpuls gemessen (mindestens 185), Zone 2 von 131 bis 145', await text(hp, '#es-body'), ['Maximalpuls 185 · gemessen', 'Ruhepuls (50)', 'Zone 2 liegt damit bei 131 bis 145']);
    await hp.click('#es-body [data-h="cMax"]'); await hp.keyboard.type('200'); await hp.keyboard.press('Enter'); await hp.waitForTimeout(100);
    P.enthaelt('Maximalpuls 200 gewählt: gespeichert, Zone 2 von 140 bis 155', await text(hp, '#es-body'), ['Maximalpuls 200', 'Zone 2 liegt damit bei 140 bis 155']);
    P.ok('… E.cMax', (await gespeichert(hp)).E.cMax === 200);
    /* Neu laden: Die Details überstehen normT(); nach einer zweiten Auskunft wird nur nach dem geänderten Lauf nicht mehr gefragt (er ist jetzt von Hand) */
    const vor = JSON.stringify((await gespeichert(hp)).T); await hp.reload(); await hp.waitForTimeout(300);
    await hp.evaluate(() => window.TrackHuelle.info({ app: '2.9', health: 'an', details: true })); await hp.waitForTimeout(60);
    P.ok('nach dem Neuladen dieselben Daten, keine neue Frage (alle Läufe aus Health haben Details)', JSON.stringify((await gespeichert(hp)).T) === vor && (await posts()).length === 0, JSON.stringify(await posts()));
    /* Prüfung 8.12.: Ein frischer Lauf (heute), zu dem Health erst den Puls hat, wird nicht als fertig gemerkt; die nächste Auskunft (App kommt zurück) fragt wieder, dazwischen nicht.
       Ein Lauf mit dv 1 (von v229 geholt, womöglich ohne Laufwerte) wird einmal neu geholt. Drift −0,04 (Puls 139,06 gegen 139) wird 0 und steht nie als „-0,0“ da; die Achse der Drift zeigt „0,0“. */
    const heute = new Date('2026-11-20T08:00:00').getTime();
    await hp.evaluate(([t, id]) => window.TrackHuelle.laeufe([{ id, t, s: 2400, m: 6000, hr: 139 }]), [heute, U(5)]); await hp.waitForTimeout(60);
    ps = await posts();
    P.ok('neuer Lauf aus Health: gleich nach seinen Details gefragt', ps.length === 1 && ps[0].ids.join() === U(5), JSON.stringify(ps));
    await hp.evaluate(l => window.TrackHuelle.laufDetails(l), [{ id: U(5), z: 10, sp: [], pu: wdh(139, 240) }]);
    g = await gespeichert(hp); const frisch = Object.values(g.T.runs).find(r => r && r.h === U(5));
    P.ok('… nur der Puls da: nichts gemerkt, keine zweite Frage vor der nächsten Auskunft', frisch && !frisch.dv && !frisch.hz && (await posts()).length === 1, JSON.stringify(frisch));
    await hp.evaluate(() => window.TrackHuelle.info({ app: '2.9', health: 'an', details: true })); await hp.waitForTimeout(60);
    ps = await posts();
    P.ok('… die nächste Auskunft fragt wieder', ps.length === 2 && ps[1].ids.join() === U(5), JSON.stringify(ps));
    await hp.evaluate(l => window.TrackHuelle.laufDetails(l), [{ id: U(5), z: 10, sp: wdh(25, 240), pu: wdh(139.06, 135).concat(wdh(139, 105)) }]); await hp.waitForTimeout(60);
    g = await gespeichert(hp); const fertig = Object.values(g.T.runs).find(r => r && r.h === U(5));
    P.ok('… jetzt mit Strecke: gemerkt (dv 2), Drift 0 ohne Vorzeichen', fertig.dv === 2 && fertig.ku.v.length === 80 && Object.is(fertig.dr, 0), JSON.stringify([fertig.dv, fertig.dr]));
    await hp.evaluate(() => { const d = JSON.parse(localStorage.getItem('takt.v1')); d.T.runs.a.dv = 1; for (const k in d.T.runs) if (d.T.runs[k] && !d.T.runs[k].a) d.T.runs[k].a = 'z2'; localStorage.setItem('takt.v1', JSON.stringify(d)); }); await hp.reload(); await hp.waitForTimeout(300);
    await hp.evaluate(() => window.TrackHuelle.info({ app: '2.9', health: 'an', details: true })); await hp.waitForTimeout(60);
    ps = await posts();
    P.ok('Lauf mit dv 1 (aus v229): wird einmal neu geholt', ps.length === 1 && ps[0].ids.join() === U(1), JSON.stringify(ps));
    await bereich(hp, 'training'); if (await hp.$('#v-training .subtabs [data-v="cardio"]')) await hp.click('#v-training .subtabs [data-v="cardio"]'); await hp.waitForTimeout(100);
    const achse = await hp.$$eval('#v-training svg[aria-label^="Pulsdrift der letzten"] text', l => l.map(t => t.textContent).join(' '));
    P.ok('Achse der Pulsdrift (gedreht): „0,0“, kein „-0,0“', / 0,0 /.test(' ' + achse + ' ') && achse.indexOf('-0') < 0, achse);
    P.ok('keine Seitenfehler mit Details', !h.fehler.length, h.fehler.join(' | '));
    await h.browser.close();
  }
  /* Prognose (Probe aus der Tabelle von Jack Daniels: VDOT 50 sind 5 km in 19:57 und 10 km in 41:21) und Wochen über den Jahreswechsel:
     Fr, 1.1.2027; die Woche beginnt am Mo, 28.12.2026. Lauf am 29.12. (5 km in 19:57) und am 1.1. (3 km) = 8,0 km diese Woche. 320 px breit. */
  {
    const w = await oeffnen({ uhr: new Date('2027-01-01T12:00:00'), breite: 320, daten: { S: { routines: [], running: null }, LY: {}, T: { runs: { a: { d: '2026-12-29', m: 5000, s: 1197, hr: 180, a: 'is' }, b: { d: '2027-01-01', m: 3000, s: 1200, hr: 130, a: 'z2' } } } } }), wp = w.page;
    await bereich(wp, 'training'); await wp.click('#v-training .subtabs [data-v="cardio"]'); await wp.waitForTimeout(100);
    P.enthaelt('Wochen über den Jahreswechsel: 5 + 3 km in der Woche ab 28.12., 3 von 8 km locker', await text(wp, '#v-training [data-fold="cardioWochen"]'), ['Diese Woche 8,0 km', '38 % locker']);
    await wp.click('#v-training [data-fold="cardioForm"]'); await wp.waitForTimeout(60);
    const pr = await text(wp, '#v-training .nach .figs');
    P.ok('Prognose aus dem besten Lauf (5 km in 19:57): 5 km wieder 19:57, 10 km 41:2x, Halbmarathon 1:31:xx', /^19:57 5 km 41:2\d 10 km 1:31:\d\d 21,1 km/.test(pr), pr);
    await wp.click('#v-training [data-fold="cardioWochen"]'); await wp.waitForTimeout(60);
    P.ok('320 px: nichts ragt seitlich hinaus', await wp.evaluate(() => document.documentElement.scrollWidth <= 320 && [...document.querySelectorAll('#v-training *')].every(e => e.getBoundingClientRect().right <= 320.5)));
    P.ok('keine Seitenfehler', !w.fehler.length, w.fehler.join(' | '));
    await w.browser.close();
  }
  /* Audit 11.12.: Der Schritt „Cardio neu beginnen“ (v231) ist ausgebaut. Auch im echten Browser (o.historie, nicht ferngesteuert) bleiben alte Läufe nach dem Start
     und nach dem Neuladen stehen, wie auf einem neuen Gerät nach dem Einlesen der Sicherung. */
  {
    const n = await oeffnen({ historie: true, uhr: new Date('2026-12-12T12:00:00'),
      daten: { S: { routines: [], running: null }, LY: {}, T: { vo: { '2026-11-01': 47 }, runs: { alt: { d: '2026-12-06', m: 5000, s: 1500, hr: 150, a: 'is' }, uralt: { d: '2026-03-02', m: 8000, s: 3000, hr: 140, a: 'z2' }, neu: { d: '2026-12-10', m: 6000, s: 1900, hr: 145, a: 'z2' } } } } });
    const np = n.page;
    await np.reload(); await np.waitForSelector('#v-heute');
    const g = await gespeichert(np);
    P.ok('Läufe vor dem 7.12. bleiben (kein Lösch-Schritt mehr), auch nach dem Neuladen', Object.keys(g.T.runs).filter(k => g.T.runs[k]).sort().join() === 'alt,neu,uralt', JSON.stringify(g.T.runs));
    P.ok('… kein Merker und keine Kopie', await np.evaluate(() => !localStorage.getItem('takt.laufNeu') && !localStorage.getItem('takt.laufAlt')));
    await n.browser.close();
  }
  /* ---- Cardio neu, Scheibe 1 (18.12.): Strecke aus Health (iPhone-App ab 4.2 meldet route), km-Abschnitte, Bestleistungen, Drift nach Friel ----
     Lauf R (1.12., Kennung U1, schon mit Details dv 2): 6 min mit 25 m je 10 s (9 km/h, Puls 150), 1 min Stehen (0 m, Puls 120), dann 30 min mit 50/3 m je 10 s (6 km/h, Puls 140) und 5 min Stehen (Puls 100).
       Strecke 900 + 3000 = 3900 m. km 1: 900 m in 360 s + Stehen (zählt nicht) + 100 m zu 6 km/h (60 s) = 420 s, Puls (36 × 150 + 6 × 140) / 42 = 148,6; km 2 und 3: je 600 s; Rest 900 m = 540 s, Puls 140 (Stehen zählt nicht).
       Bestleistung 1 km: ab Beginn 360 + 60 + 60 = 480 s (Stehen zählt hier mit, echte Zeit). Kein 5-km-Wert (3,9 km). Lauf S (2.12., U2): ohne Strecke im Lauf (Laufband): rt leer, rv 1 → dv 3 ohne rt. */
  {
    const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: q => window.__post.push(JSON.parse(JSON.stringify(q))) } } }; };
    const U = n => 'BBBBBBBB-0000-4000-8000-00000000000' + n, wdh = (v, n) => new Array(n).fill(v);
    const sp = [].concat(wdh(25, 36), wdh(0, 6), wdh(50 / 3, 180), wdh(0, 30)), pu = [].concat(wdh(150, 36), wdh(120, 6), wdh(140, 180), wdh(100, 30));
    const rt = [[50.11, 8.68, 0, 100], [50.112, 8.682, 600, 104], [50.115, 8.685, 2520, 98]];
    const runs = { r: { d: '2026-12-01', m: 3900, s: 2520, hr: 140, a: 'z2', h: U(1), dv: 2 }, s: { d: '2026-12-02', m: 3000, s: 1200, hr: 150, a: 'z2', h: U(2), dv: 2 } };
    const h = await oeffnen({ uhr: new Date('2026-12-05T12:00:00'), skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, T: { runs } } }), hp = h.page;
    const posts = () => hp.evaluate(() => window.__post.filter(q => q.art === 'laufDetails'));
    await hp.evaluate(() => window.TrackHuelle.info({ app: '4.1', health: 'an', details: true })); await hp.waitForTimeout(60);
    P.ok('Gegenfall: iPhone-App ohne Strecke (4.1) fragt Läufe mit Details nicht noch einmal', (await posts()).length === 0, JSON.stringify(await posts()));
    await hp.evaluate(() => window.TrackHuelle.info({ app: '4.2', health: 'an', details: true, route: true })); await hp.waitForTimeout(60);
    P.ok('iPhone-App mit Strecke (4.2): beide Läufe werden einmal neu geholt', JSON.stringify((await posts()).map(q => q.ids)) === JSON.stringify([[U(2), U(1)]]), JSON.stringify(await posts()));
    await hp.evaluate(a => window.TrackHuelle.laufDetails([{ id: a[0], z: 10, sp: a[2], pu: a[3], rt: a[4], rv: 1 }, { id: a[1], z: 10, sp: new Array(120).fill(25), pu: new Array(120).fill(150), rt: [], rv: 1 },
      { id: 'X', z: 10, sp: [1], rt: [[200, 8, 0, 0], [50, 8, 1, 1]], rv: 1 }]), [U(1), U(2), sp, pu, rt]); await hp.waitForTimeout(80);
    let g = await gespeichert(hp), R = g.T.runs.r, S = g.T.runs.s;
    P.ok('Lauf R: dv 3, Strecke mit drei Punkten gespeichert', R.dv === 3 && JSON.stringify(R.rt) === JSON.stringify(rt), JSON.stringify(R));
    P.ok('km-Abschnitte: 420 (Stehen zählt nicht), 600, 600 s, Rest 900 m in 540 s; Puls je km ohne Stehen', JSON.stringify(R.km) === JSON.stringify([[420, 149], [600, 140], [600, 140], [540, 140, 900]]), JSON.stringify(R.km));
    P.ok('Bestleistung: 1 km in 480 s, kein 5-km-Wert', JSON.stringify(R.be) === JSON.stringify({ 1000: 480 }), JSON.stringify(R.be));
    P.ok('Lauf S ohne Strecke (Laufband): dv 3, keine Strecke; danach fragt die App nicht mehr', S.dv === 3 && !S.rt && (await posts()).length === 1, JSON.stringify(S));
    await hp.reload(); await hp.waitForTimeout(300);
    g = await gespeichert(hp);
    P.ok('nach dem Neuladen: Strecke, km und Bestleistung unverändert (normT)', JSON.stringify(g.T.runs.r.rt) === JSON.stringify(rt) && g.T.runs.r.km.length === 4 && g.T.runs.r.be[1000] === 480);
    /* Ungültiges fällt beim Laden einzeln weg: Strecke mit Breite 200, km mit Rest an falscher Stelle */
    await hp.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')); o.T.runs.r.rt[1][0] = 200; o.T.runs.r.km[0].push(500); localStorage.setItem('takt.v1', JSON.stringify(o)); });
    await hp.reload(); await hp.waitForTimeout(300); g = await gespeichert(hp);
    /* Prüfer 19.12., Fund 5: ein Rest von 999,6 m wird nicht zu 1000 m (sonst verwarf normT alle Abschnitte) */
    await hp.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')); o.T.runs.k = { d: '2026-12-03', m: 3000, s: 1000, hr: 150, a: 'z2', h: 'BBBBBBBB-0000-4000-8000-000000000003', dv: 2 }; localStorage.setItem('takt.v1', JSON.stringify(o)); });
    await hp.reload(); await hp.waitForTimeout(300); await hp.evaluate(() => window.TrackHuelle.info({ app: '4.2', health: 'an', details: true, route: true })); await hp.waitForTimeout(80);
    await hp.evaluate(() => window.TrackHuelle.laufDetails([{ id: 'BBBBBBBB-0000-4000-8000-000000000003', z: 10, sp: new Array(100).fill(29.996), pu: new Array(100).fill(150), rv: 1 }])); await hp.waitForTimeout(100);
    { const k = (await gespeichert(hp)).T.runs.k; P.ok('Rest 999,6 m: als 999 m gespeichert, die zwei vollen km bleiben', k.km && k.km.length === 3 && k.km[2][2] === 999, JSON.stringify(k.km)); }
    /* Fund 6: ein Lauf ohne Strecke, für den die iPhone-App kein Bild hat, zeigt keine leere Kartenfläche */
    await bereich(hp, 'training'); await hp.click('#v-training .subtabs [data-v="cardio"]'); await hp.waitForTimeout(100);
    await hp.evaluate(() => { window.__post = []; });
    { const z = await hp.$('#v-training [data-t="lauf"][data-id="k"]'); if (!z) { await hp.click('#v-training [data-fold="laeufe"]'); await hp.waitForTimeout(80); } }
    await hp.click('#v-training [data-t="lauf"][data-id="k"]'); await hp.waitForTimeout(150);
    const kk = await hp.evaluate(() => window.__post.filter(q => q.art === 'karte').map(q => q.key));
    await hp.evaluate(k => window.TrackHuelle.karte({ key: k }), kk[0]); await hp.waitForTimeout(100);
    P.ok('Lauf ohne Strecke, App ohne Bild: keine leere Kartenfläche, die Zahlen stehen groß', kk.length === 1 && !(await hp.$('#an-body .k-flaeche')) && !!(await hp.$('#an-body .l-gross')), JSON.stringify(kk));
    await hp.click('#an-close'); await hp.waitForTimeout(300);
    P.ok('ungültige Strecke und km fallen weg, der Lauf und seine Bestleistung bleiben', !g.T.runs.r.rt && !g.T.runs.r.km && g.T.runs.r.be[1000] === 480 && g.T.runs.r.m === 3900, JSON.stringify(g.T.runs.r));
    /* Scheibe 2 und 4: Seite des Laufs. Zeile → Seite mit Zahlen, Abschnitten, Zusatz Zone 2; die Karte wird bei der iPhone-App angefragt, ihre Antwort ersetzt die Linie; „Lauf ändern“ öffnet das Blatt */
    await hp.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')); o.T.runs.r.rt = [[50.11, 8.68, 0, 100], [50.112, 8.682, 600, 104], [50.115, 8.685, 2520, 98]]; o.T.runs.r.km = [[420, 149], [600, 140], [600, 140], [540, 140, 900]]; localStorage.setItem('takt.v1', JSON.stringify(o)); });
    await hp.reload(); await hp.waitForTimeout(300); await hp.evaluate(() => { window.__post = []; window.TrackHuelle.info({ app: '4.2', health: 'an', details: true, route: true }); });
    await bereich(hp, 'training'); await hp.click('#v-training .subtabs [data-v="cardio"]'); await hp.waitForTimeout(100);
    await hp.evaluate(() => { const v = document.querySelector('#v-training'); if (!v.querySelector('[data-t="lauf"][data-id="r"]')) v.querySelector('[data-fold="laeufe"]').click(); v.querySelector('[data-t="lauf"][data-id="r"]').click(); }); await hp.waitForTimeout(150);
    P.enthaelt('Seite des Laufs (eigenes Design): Art und Tag, Fazit, Zahlen, Abschnitte gegen den Schnitt im Lauf (9:15 /km) mit Rest 0,90 km', await text(hp, '#an-body'), ['Zone 2', '1. Dezember 2026', 'Saubere Grundlage', '71 % in Zone 2, Drift 2,7 %', 'Distanz 3,9km', 'Pace 10:46/km', 'Zeit 42:00', 'Abschnitte', 'gegen Ø 9:15', '1 7:00 −135 s 149', '0,90 10:00 +45 s 140', 'Lauf ändern']);
    const karte = await hp.evaluate(() => window.__post.filter(q => q.art === 'karte'));
    P.ok('Karte bei der iPhone-App angefragt (ohne Strecke im Bild), mit Strecke und Größe; bis zur Antwort steht die eigene Strecke', karte.length === 1 && karte[0].rt.length === 3 && karte[0].w === 390 && karte[0].h === 300 && karte[0].stil === 'ohne' && !!(await hp.$('#an-body .k-ov path.k-unter')) && !(await hp.$('#an-body img.k-bild')), JSON.stringify(karte).slice(0, 200));
    await hp.evaluate(k => window.TrackHuelle.karte({ key: k, bild: 'data:image/jpeg;base64,AAAA', xy: [[10, 20], [100, 120], [300, 200]] }), karte[0].key); await hp.waitForTimeout(60);
    P.ok('Antwort: Apple-Maps-Bild unter der Strecke, die Strecke liegt an den Stellen aus der App (Start 10/20)', !!(await hp.$('#an-body .k-flaeche img.k-bild')) && (await hp.$eval('#an-body .k-ov .k-start', c => c.getAttribute('cx') + '/' + c.getAttribute('cy'))) === '10.0/20.0');
    await hp.click('#an-body [data-t="lfarbe"][data-v="hoehe"]'); await hp.waitForTimeout(100);
    P.ok('Färbung „Höhe“: Strecke und Kurve wechseln, das Bild bleibt', !!(await hp.$('#an-body .k-ov.k-hoehe')) && !!(await hp.$('#an-body img.k-bild')) && (await hp.$eval('#an-body [data-t="lfarbe"][aria-pressed="true"]', b => b.dataset.v)) === 'hoehe');
    const kb = await hp.$eval('#an-body svg.l-k', s => { const r = s.getBoundingClientRect(); return [r.left + r.width * 0.5, r.top + r.height / 2]; });
    await hp.mouse.click(kb[0], kb[1]); await hp.waitForTimeout(150);
    P.ok('Finger auf der Kurve: der Punkt auf der Karte steht auf der Strecke', (await hp.$eval('#an-body .k-mark', c => c.getAttribute('cx'))) === '100', await hp.$eval('#an-body .k-mark', c => c.getAttribute('cx') + ' ' + !!document.querySelector('#an-body .g-scrub') + ' ' + document.querySelector('#an-body svg.l-k').dataset.lk));
    await hp.evaluate(k => window.TrackHuelle.karte({ key: k, bild: 'javascript:alert(1)' }), karte[0].key);
    P.ok('Gegenfall: fremde Inhalte als Bild werden nicht übernommen', (await hp.$eval('#an-body img.k-bild', i => i.getAttribute('src'))) === 'data:image/jpeg;base64,AAAA');
    await hp.click('#an-body [data-t="karte"]'); await hp.waitForTimeout(60);
    P.ok('Tipp auf die Karte: Vollbild bei der iPhone-App', (await hp.evaluate(() => window.__post.filter(q => q.art === 'karteVoll').length)) === 1);
    await hp.click('#an-body [data-t="edit"]'); await hp.waitForTimeout(200);
    P.ok('„Lauf ändern“: Seite zu, Blatt „Lauf ändern“ offen', await hp.evaluate(() => document.querySelector('#tsheet').open && !document.querySelector('#ansheet').open));
    P.ok('keine Fehler (Strecke)', !h.fehler.length, h.fehler.join());
    await h.browser.close();
  }
  /* ---- Cardio neu, Scheibe 3 (18.12.): „Nächster Lauf“. Vorher Langer Lauf gewählt (gespeichert), der Lauf von der Uhr bekommt die Art, die Wahl ist danach wieder offen.
     Gegenfall: Ein Lauf von vor drei Tagen, der jetzt erst ankommt, bekommt sie nicht (er war nicht gemeint) */
  {
    const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: q => window.__post.push(JSON.parse(JSON.stringify(q))) } } }; };
    const h = await oeffnen({ uhr: new Date('2026-12-05T18:00:00'), skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, T: { runs: { a: { d: '2026-12-01', m: 5000, s: 1800, hr: 140, a: 'z2' } } } } }), hp = h.page;
    await bereich(hp, 'training'); await hp.click('#v-training .subtabs [data-v="cardio"]'); await hp.waitForTimeout(100);
    await hp.click('#v-training .c-next .pull-k'); await hp.click('#v-training .c-next [data-t="naechst"][data-v="ll"]'); await hp.waitForTimeout(100);
    P.ok('Nächster Lauf: Langer Lauf gewählt und gespeichert (E.lNext)', (await gespeichert(hp)).E.lNext === 'll' && (await text(hp, '#v-training .c-next .pull-k')) === 'Langer Lauf');
    await hp.evaluate(() => window.TrackHuelle.laeufe([{ id: 'CCCCCCCC-0000-4000-8000-000000000009', t: new Date('2026-12-02T08:00:00').getTime(), m: 6000, s: 2100, hr: 140 }])); await hp.waitForTimeout(100);
    let g = await gespeichert(hp), alt = Object.values(g.T.runs).find(r => r && r.d === '2026-12-02');
    P.ok('Gegenfall: ein älterer Lauf bekommt die Art nicht, die Wahl bleibt', alt && !alt.a && g.E.lNext === 'll', JSON.stringify([alt, g.E.lNext]));
    await hp.evaluate(() => window.TrackHuelle.laeufe([{ id: 'CCCCCCCC-0000-4000-8000-000000000010', t: new Date('2026-12-05T17:00:00').getTime(), m: 16000, s: 5700, hr: 142 }])); await hp.waitForTimeout(100);
    g = await gespeichert(hp); const neu = Object.values(g.T.runs).find(r => r && r.d === '2026-12-05');
    P.ok('Lauf von heute: als Langer Lauf gespeichert, ohne Frage; die Wahl ist wieder offen', neu && neu.a === 'll' && !g.E.lNext, JSON.stringify([neu, g.E.lNext]));
    /* Prüfer 19.12., Fund 2: kommen zwei neue Läufe in einer Lieferung (gestern Abend und heute), bekommt nur der jüngste die Art */
    await hp.click('#v-training .c-next .pull-k'); await hp.click('#v-training .c-next [data-t="naechst"][data-v="tp"]'); await hp.waitForTimeout(100);
    await hp.evaluate(() => window.TrackHuelle.laeufe([{ id: 'CCCCCCCC-0000-4000-8000-000000000011', t: new Date('2026-12-04T19:00:00').getTime(), m: 7000, s: 2400, hr: 141 }, { id: 'CCCCCCCC-0000-4000-8000-000000000012', t: new Date('2026-12-05T07:00:00').getTime(), m: 8000, s: 2400, hr: 160 }])); await hp.waitForTimeout(100);
    g = await gespeichert(hp); { const g4 = Object.values(g.T.runs).find(r => r && r.d === '2026-12-04'), g5 = Object.values(g.T.runs).find(r => r && r.m === 8000);
      P.ok('zwei Läufe in einer Lieferung: nur der jüngste wird Tempo, der von gestern bleibt ohne Art', g5 && g5.a === 'tp' && g4 && !g4.a && !g.E.lNext, JSON.stringify([g4, g5, g.E.lNext])); }
    /* Fund 7: ein Zone-2-Lauf ohne Werte der Uhr bekommt kein grünes Urteil („Saubere Grundlage“) */
    await hp.evaluate(() => { window.__l = 1; }); await hp.click('#v-training .c-art-w .pull-k'); await hp.click('#v-training .c-art-w [data-t="art"][data-v="z2"]'); await hp.waitForTimeout(80);
    { const z = await hp.$('#v-training [data-t="lauf"][data-id="a"]'); if (!z) { await hp.click('#v-training [data-fold="laeufe"]'); await hp.waitForTimeout(80); } }
    await hp.click('#v-training [data-t="lauf"][data-id="a"]'); await hp.waitForTimeout(150);
    P.ok('Zone 2 ohne Zonen und Drift: kein Urteil, nur die Art', (await text(hp, '#an-body .l-fazit b')) === 'Zone 2', await text(hp, '#an-body .l-fazit b'));
    await hp.click('#an-close'); await hp.waitForTimeout(300);
    /* Scheibe 5: Bestzeiten über alle Läufe. Ohne Werte der Uhr zählt ein ganzer Lauf mit seiner Strecke (5 km in 30:00; 6 km sind über 5 % zu lang für 5 km), sonst nichts */
    await hp.click('#v-training .c-art-w .pull-k'); await hp.click('#v-training .c-art-w [data-t="art"][data-v="z2"]'); await hp.waitForTimeout(100);
    P.enthaelt('Bestzeiten: Klappzeile mit 5 km in 30:00', await text(hp, '#v-training [data-fold="cardioBest"]'), ['Bestzeiten', '1 Strecke', '5 km 30:00']);
    await hp.click('#v-training [data-fold="cardioBest"]'); await hp.waitForTimeout(100);
    P.enthaelt('… aufgeklappt: Pace und Tag, ein Tipp öffnet den Lauf', await text(hp, '#v-training'), ['5 km 30:00 6:00 /km · Di., 1. Dez.']);
    await hp.click('#v-training [data-t="lauf"][data-id="a"]'); await hp.waitForTimeout(200);
    P.ok('… Lauf geöffnet', await hp.evaluate(() => document.querySelector('#ansheet').open));
    P.ok('keine Fehler (Nächster Lauf)', !h.fehler.length, h.fehler.join());
    await h.browser.close();
  }
  await P.ende(o.browser, o.fehler);
});
