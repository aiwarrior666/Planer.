// Ebenen und Fortschritt (v271, sein Wort 12.12.): Gym „Kraft“ (v272) mit Ebene und Gesamt im Rückblick, Training → Fortschritt, Heute „Nächstes“ statt Erholung.
const fs = require('fs'), os = require('os'), path = require('path');
const { APP, oeffnen, text, bereich, pruefer, lauf } = require('./lib');
/* Kopie der App mit window.__ev (eval im Script) wie in tests/audit2.js, für den Rückblick nach einer Einheit */
const KOPIE = path.join(os.tmpdir(), 'track-ebenen-' + process.pid + '.html');
{ let s = fs.readFileSync(APP.replace('file://', ''), 'utf8'); const i = s.lastIndexOf('})();'); fs.writeFileSync(KOPIE, s.slice(0, i) + 'window.__ev = s => eval(s);\n' + s.slice(i)); }
const mitEv = o => oeffnen(Object.assign({ url: 'file://' + KOPIE }, o));
const leer = () => ({ S: { routines: [], running: null }, LY: {} });
const tage = (bis, n, f) => { const o = {}, t = new Date(bis + 'T12:00:00'); for (let i = 0; i < n; i++) { const d = new Date(t); d.setDate(d.getDate() - i); o[d.toLocaleDateString('sv-SE')] = f(i); } return o; };

lauf(async () => {
  const P = pruefer('Ebenen und Fortschritt');
  const UHR = new Date(2026, 11, 12, 9, 5);   // Samstag; die Woche beginnt am 7.12.

  /* 1. Kraft (v272, ersetzt „Fortschritt seit Beginn“ von v271): Übung a (Bank) 100 × 10 → e1RM 133,3; b (Rudern) 50 × 10 → 66,7. 1.12.: a, b. 3.12.: a 110 (146,7). 5.12.: b 55 (73,3). 8.12.: a 110, b 50.
        Am 12.12. (Fenster 30 Tage fasst alle): a Stand (133,3 + 146,7 + 146,7) ÷ 3 = 142,2 → +6,7 %; b (66,7 + 73,3 + 66,7) ÷ 3 = 68,9 → +3,3 %; Kraft (6,67 + 3,33) ÷ 2 = +5,0 %.
        Kurve: 1.12. ohne Wert (je Übung erst ab zwei Einheiten), 3.12. nur a (+5,0 %), 5.12. a +5,0 und b +5,0, 8.12. +5,0, heute +5,0.
        Rückblick 8.12.: a 146,7 gegen 146,7 (0 %), b 66,7 gegen 73,3 (−9,1 %) → Gesamt −4,5 %. */
  {
    const d = leer(); d.K = { ex: { a: { n: 'Bank' }, b: { n: 'Rudern' } }, plans: { p: { n: 'Oberkörper', items: [{ id: 'a', sets: 1 }, { id: 'b', sets: 1 }], o: 1 } }, log: {
      '2026-12-01': { a: [[100, 10]], b: [[50, 10]] }, '2026-12-03': { a: [[110, 10]] }, '2026-12-05': { b: [[55, 10]] }, '2026-12-08': { a: [[110, 10]], b: [[50, 10]] } }, meta: { '2026-12-08': { plan: 'p', dur: 3000 } }, live: null };
    const { browser, page, fehler } = await mitEv({ uhr: UHR, daten: d });
    await bereich(page, 'training');
    if (await page.$('#v-training .subtabs [data-v="kraft"]')) await page.click('#v-training .subtabs [data-v="kraft"]');
    await page.waitForTimeout(150);
    P.ok('Gym: Kachel „+5,0 % Kraft“ in Grün, keine Zeile „Fortschritt seit Beginn“ mehr', (await text(page, '#v-training .fig-go')) === '+5,0 % Kraft' && !!(await page.$('#v-training .fig-go span.up')) && !(await page.$('#v-training .k-fort')), await text(page, '#v-training .figs'));
    await page.click('#v-training .fig-go[data-k="eb"]'); await page.waitForTimeout(150);
    const hero = await text(page, '#an-body .hero');
    P.ok('Ebene: groß +5,0 %, Schnitt über 2 Übungen seit 1. Dezember', hero.includes('+5,0') && hero.includes('Schnitt über 2 Übungen · seit 1. Dezember 2026'), hero);
    const l = await page.$$eval('#an-body .entries li', l => l.map(x => x.textContent.replace(/\s+/g, ' ').trim()));
    P.ok('Ebene: nach Muskelgruppe (v279), Rücken vor Brust, jede Übung mit ihrer Kraft (Rudern +3,3 %, Bank +6,7 %)', l.length === 4 && l[0] === 'Rücken' && /^Rudern.*\+3,3 %$/.test(l[1]) && l[2] === 'Brust' && /^Bank.*\+6,7 %$/.test(l[3]), JSON.stringify(l));
    const pts = await page.$eval('#an-body .k-fort-g svg', s => JSON.parse(s.dataset.pts || '[]').map(q => q[2]));
    P.ok('Kurve: 3., 5., 8. und 12. Dezember, Wert nur beim Ablesen', pts.join() === '3. Dez · +5,0 %,5. Dez · +5,0 %,8. Dez · +5,0 %,12. Dez · +5,0 %' && !(await page.$('#an-body .k-fort-g svg text')), JSON.stringify(pts));
    await page.click('#an-body .entries [data-k="ex"][aria-label^="Bank"]'); await page.waitForTimeout(250);
    P.ok('Tipp auf eine Übung öffnet ihr Blatt: oben 1RM max (Rekord), darunter die Einheiten untereinander (17.12., keine Kacheln je Monat mehr)', (await text(page, '#x-stats .fig')).includes('1RM max') && !!(await page.$('#x-recap .lastx')) && !(await page.$('#x-recap .figs')), await text(page, '#x-stats .fig'));
    await page.evaluate(() => document.querySelector('#xsheet').close());
    await page.click('#an-close'); await page.waitForTimeout(200); await page.waitForTimeout(150);
    P.ok('Kreuz schließt das Blatt Kraft, die Gym-Seite steht', !!(await page.$('#v-training .fig-go')));
    P.ok('Server (v272): track-gym hat Kraft gesamt und je Übung', JSON.stringify(await page.evaluate(() => { const k = window.__ev('svKraft()'); return [k.prozent, k.uebungen]; })) === JSON.stringify([5, [['Bank', 6.7, '2026-12-01'], ['Rudern', 3.3, '2026-12-01']]]),
      JSON.stringify(await page.evaluate(() => window.__ev('svKraft()'))));
    await page.evaluate(() => window.__ev('openR("2026-12-08")')); await page.waitForTimeout(200);
    P.ok('Rückblick: „Gesamt −4,5 %“ (Schnitt der Übungen gegen ihr letztes Mal), Dauer unter dem Namen', (await text(page, '#rs-body .fig')).startsWith('−4,5 % Gesamt') && (await text(page, '#rs-body .ls-t')).endsWith('50 min'), await text(page, '#rs-body .fig') + ' / ' + await text(page, '#rs-body .ls-t'));
    P.ok('keine Fehler', fehler.length === 0, fehler.join(' | '));
    await browser.close();
  }

  /* 2. Fortschritt: Ruhepuls sinkt (besser), HRV steigt, VO2max steigt; alle kleinen Kurven beginnen links in der Mitte, oben = besser */
  {
    const d = leer(); d.T = { runs: {}, vo: tage('2026-12-12', 120, i => +(50 - i * 0.02).toFixed(1)), kp: tage('2026-12-12', 120, i => ({ rp: 50 + Math.round(i / 20), hv: 70 - Math.round(i / 10) })) };
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, daten: d });
    await bereich(page, 'training');
    const reiter = await page.$$eval('#v-training .subtabs button', l => l.map(b => b.textContent));
    P.ok('Training: Reiter Gym, Cardio, Fortschritt', reiter.join() === 'Gym,Cardio,Fortschritt', reiter.join());
    await page.click('#v-training .subtabs [data-v="fort"]'); await page.waitForTimeout(150);
    const z = await page.$$eval('#v-training .f-z', l => l.map(b => { const p = b.querySelector('.f-sp path').getAttribute('d'), m = /^M([\d.]+) ([\d.]+)/.exec(p), e = p.trim().split(/[ A-Z]+/).filter(Boolean).map(Number).slice(-1)[0];
      return { n: b.querySelector('span').textContent, start: m ? m[1] + ' ' + m[2] : '', endeY: e, klasse: (b.querySelector('b small') || {}).className }; }));
    P.ok('zwei Werte mit Daten: VO2max, Ruhepuls; HRV ist seit 18.12. raus, obwohl Daten da sind (Gym und Laufeffizienz ohne Daten fehlen)', z.map(q => q.n).join() === 'VO2max,Ruhepuls', JSON.stringify(z));
    P.ok('alle Kurven beginnen am selben Punkt (links, Mitte)', z.every(q => q.start === '2.0 12.0'), JSON.stringify(z.map(q => q.start)));
    P.ok('oben ist besser: beide enden oben und sind grün, auch der sinkende Ruhepuls', z.every(q => q.endeY < 12 && q.klasse === 'up'), JSON.stringify(z));
    await page.click('#v-training [data-t="feb"][data-v="rp"]'); await page.waitForTimeout(150);
    const h = await text(page, '#an-body .hero');
    P.ok('Blatt Ruhepuls (v278): Titel Ruhepuls, Stand 50, Veränderung seit Beginn grün', (await text(page, '#an-title')) === 'Ruhepuls' && /50/.test(h) && !!(await page.$('#an-body .hero .up')), h);
    P.ok('… Kurve seit Beginn und Zeile „Bester Wert 50“', !!(await page.$('#an-body svg[data-pts]')) && /50 Bester Wert/.test(await text(page, '#an-body .figs')), await text(page, '#an-body .figs'));   // seit 19.12. als kleine Kachel
    await page.click('#an-close'); await page.waitForTimeout(200); await page.waitForTimeout(150);
    P.ok('Kreuz schließt das Blatt, die Liste steht', (await page.$$('#v-training .f-z')).length === 2);
    /* Zeitraum (18.12.): VO2max 50 − 0,02 je Tag zurück, Uhr am letzten Tag. 4 W: ab vor 27 Tagen 49,46 → +0,5; 3 M (vorgewählt): vor 90 Tagen 48,2 → +1,8; Alles: vor 119 Tagen 47,62 → +2,4 */
    const vo = async () => (await text(page, '#v-training .f-z[data-v="vo"] b small'));
    const zr = [await page.$eval('#v-training .f-zr [aria-pressed="true"]', b => b.textContent), await vo()];
    for (const v of ['4w', 'alle']) { await page.click('#v-training .f-zr [data-v="' + v + '"]'); await page.waitForTimeout(120); zr.push(await vo()); }
    P.ok('Zeitraum: vorgewählt 3 M (+1,8), 4 W +0,5, Alles +2,4', JSON.stringify(zr) === JSON.stringify(['3 M', '+1,8', '+0,5', '+2,4']), JSON.stringify(zr));
    await page.click('#v-training [data-t="feb"][data-v="vo"]'); await page.waitForTimeout(150);
    P.ok('… das Blatt rechnet im gewählten Zeitraum (Alles: seit Beginn +2,4)', /\+2,4 seit/.test(await text(page, '#an-body .hero')), await text(page, '#an-body .hero'));
    await page.click('#an-close'); await page.waitForTimeout(200);
    P.ok('keine Fehler', fehler.length === 0, fehler.join(' | '));
    await browser.close();
  }

  /* 2b. Audit 18.12.: nach einer Pause vergleicht der Zeitraum nur in sich (VO2max vor 300 und 250 Tagen 40 und 41, dann vor 20 und 2 Tagen 45 und 46: 3 M = +1,0, bis dahin +5,0 gegen April);
     eine Veränderung, die als „0“ dasteht, ist nicht grün (Ruhepuls 55 jeden Tag, gestern 54: Schnitt über 7 Tage 54,86, bis dahin grüne „0“) */
  {
    const d = leer(), vt = n => { const x = new Date(2026, 11, 12 - n, 12); return x.toLocaleDateString('sv-SE'); };
    d.T = { runs: {}, vo: { [vt(300)]: 40, [vt(250)]: 41, [vt(20)]: 45, [vt(2)]: 46 }, kp: tage('2026-12-12', 60, i => ({ rp: i === 0 ? 54 : 55 })) };
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, daten: d });
    await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="fort"]'); await page.waitForTimeout(150);
    const z = await page.$$eval('#v-training .f-z', l => l.map(b => b.dataset.v + ' ' + b.querySelector('b small').textContent + ' ' + b.querySelector('b small').className));
    P.ok('nach der Pause: VO2max +1,0 grün; Ruhepuls „0“ ohne Farbe', JSON.stringify(z) === JSON.stringify(['vo +1,0 up', 'rp 0 ']), JSON.stringify(z));
    P.ok('keine Fehler', fehler.length === 0, fehler.join(' | '));
    await browser.close();
  }

  /* 3. Heute: statt Erholung die nächste offene Aufgabe der Woche (heute zuerst, dann Liegengebliebenes); Tipp öffnet Planer → Woche */
  {
    const d = leer(); d.N = { wp: { '2026-12-07': { a: { a1: { x: 'Kapitel 4', b: 'uni', t: '2026-12-12', o: 1 }, a2: { x: 'Mails', b: '', t: '2026-12-09', o: 1 }, a3: { x: 'Erledigt', b: 'prom', t: '2026-12-12', o: 0, e: '2026-12-12' } } } } };
    const { browser, page, fehler } = await oeffnen({ uhr: UHR, daten: d });
    await bereich(page, 'heute');
    P.ok('Heute: nächste Aufgabe „Uni: Kapitel 4 heute“, nichts Erledigtes, keine Erholung', (await text(page, '#v-heute .hn')) === 'Uni: Kapitel 4 heute' && !(await page.$('#v-heute .er')), await text(page, '#v-heute .hn'));
    await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')); o.N.wp['2026-12-07'].a.a1.e = '2026-12-12'; localStorage.setItem('takt.v1', JSON.stringify(o)); });
    await page.reload(); await page.waitForTimeout(300); await bereich(page, 'heute');
    P.ok('… erledigt: dann das Liegengebliebene „Mails seit Mi“', (await text(page, '#v-heute .hn')) === 'Mails seit Mi', await text(page, '#v-heute .hn'));
    await page.click('#v-heute [data-h="zuwoche"]'); await page.waitForTimeout(200);
    P.ok('Tipp öffnet Planer → Woche', await page.evaluate(() => !document.querySelector('#v-routinen').hidden && (document.querySelector('#v-routinen .subtabs [aria-pressed="true"]') || {}).dataset.v === 'woche'));
    await page.click('#n-main [data-m="prev"]');
    await bereich(page, 'heute'); await page.click('#v-heute [data-h="zuwoche"]');
    P.enthaelt('Nächste Aufgabe führt auch nach dem Zurückblättern in die richtige Woche', await text(page, '#n-main'), ['Diese Woche', 'Mails']);
    P.ok('Die angetippte Aufgabe hat den Fokus im Wochenplan', await page.evaluate(() => document.activeElement.matches('#n-main [data-wp="auf"][data-id="a2"]')));
    P.ok('Die nächste Aufgabe ist oberhalb der Leiste sichtbar', await page.evaluate(() => document.activeElement.getBoundingClientRect().bottom <= document.querySelector('.tabs').getBoundingClientRect().top));
    P.ok('keine Fehler', fehler.length === 0, fehler.join(' | '));
    await browser.close();
  }
  /* ohne Aufgaben und ohne Kalender: nichts */
  {
    const { browser, page } = await oeffnen({ uhr: UHR, daten: leer() });
    await bereich(page, 'heute');
    P.ok('ohne Aufgaben und Termine: keine Zeile', !(await page.$('#v-heute .hn')));
    await browser.close();
  }
  await P.ende(null, []);
});
