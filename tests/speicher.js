// Speichern: Daten über die Oberfläche anlegen, oft neu laden, Sicherung speichern und in eine leere App einlesen.
const fs = require('fs'), os = require('os'), path = require('path');
const { oeffnen, text, bereich, gespeichert, einstellungen, pruefer, lauf } = require('./lib');

lauf(async () => {
  /* Konten, Stände und ein Sparziel aus der Zeit mit Vermögen (seit v156 ausgebaut): Sie lassen sich nicht mehr anlegen, müssen aber gespeichert bleiben und mit der Sicherung umziehen */
  const ym = new Date().toISOString().slice(0, 7);
  const P = pruefer('Speichern'), { browser, page, fehler } = await oeffnen({ daten: { S: { routines: [] }, LY: {},
    MF: { fixed: {}, acc: { g: { n: 'Giro' }, d: { n: 'Depot' } }, bal: { [ym]: { g: 150000, d: 400000 } }, goals: { z: { n: 'Ziel', amount: 900000, acc: null } } } } });
  await bereich(page, 'haushalt');
  await page.evaluate(() => { const d = document.querySelector("#ansheet"); if (d.open) d.close(); }); await page.click('#v-haushalt [data-m="add"]'); await page.fill('#m-amt', '12,34'); await page.click('#m-save'); await page.waitForTimeout(150);
  await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-w="add"]'); await page.fill('#w-val', '80'); await page.click('#w-save'); await page.waitForTimeout(150);

  const stand = JSON.stringify(await gespeichert(page));
  let anders = 0;
  for (let i = 0; i < 25; i++) { await page.reload(); await page.waitForTimeout(100); if (JSON.stringify(await gespeichert(page)) !== stand) anders++; }
  P.ok('25-mal neu geladen, Daten jedes Mal unverändert', anders === 0, anders + ' Abweichungen');
  await bereich(page, 'haushalt');
  // Budget: nur die Ausgabe von 12,34 € → im Minus, gerundet 12 €
  P.enthaelt('Anzeige nach dem Neuladen: Budget mit der Ausgabe (12 € im Minus)', await text(page, ':is(#ansheet[open] #an-body, body:not(:has(#ansheet[open])) #v-haushalt) .hero h1'), ['12']);

  // Sicherung speichern und in eine leere App einlesen
  // über die Einstellungen hinter dem Zahnrad auf Heute (v106): Die Erinnerung oben mit demselben Knopf gibt es nicht an jedem Tag (hier erst ab dem 8. des Monats)
  await einstellungen(page);
  const laden = page.waitForEvent('download'); await page.click('#esheet .act[data-h="export"]');
  const datei = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'track-')), 'sicherung.json'); const dl = await laden; await dl.saveAs(datei);
  P.ok('Sicherungsdatei heißt track-sicherung-….json', /^track-sicherung-\d{4}-\d\d-\d\d\.json$/.test(dl.suggestedFilename()), dl.suggestedFilename());
  P.ok('Datei trägt die alte Kennung, damit alte Sicherungen lesbar bleiben', JSON.parse(fs.readFileSync(datei, 'utf8')).app === 'takt');
  const B = await oeffnen();
  await B.page.setInputFiles('#bk-file', datei); await B.page.waitForTimeout(400);
  const a = JSON.parse(stand), b = await gespeichert(B.page);
  P.ok('eingelesen: Konten, Stände und Sparziele gleich', JSON.stringify([a.MF.acc, a.MF.bal, a.MF.goals]) === JSON.stringify([b.MF.acc, b.MF.bal, b.MF.goals]));
  P.ok('eingelesen: Buchungen und Gewicht gleich', JSON.stringify([a.MY, a.W.entries]) === JSON.stringify([b.MY, b.W.entries]));
  P.ok('nach dem Einlesen erscheint keine Erinnerung an die Sicherung', !(await B.page.$('.remind')));
  await einstellungen(B.page);
  P.enthaelt('das Einlesen wird in den Einstellungen bestätigt', await text(B.page, '#bk-msg'), ['Sicherung eingelesen']);
  /* Ältere Sicherung über neuere Daten (v166): Die Datei gewinnt bei gleichen Einträgen, und die Meldung sagt das. In B: Gewicht von 80 auf 81 geändert, dann die Datei (80) noch einmal eingelesen → wieder 80.
     Ein unlesbares Datum in der Datei (exported) stört nicht: eingelesen wird trotzdem, die Meldung nennt dann keinen Stand. */
  const tagW = Object.keys(a.W.entries)[0];
  await B.page.evaluate(() => document.querySelector('#esheet').close()); await bereich(B.page, 'gewicht'); await B.page.click('#v-gewicht [data-w="add"]'); await B.page.fill('#w-val', '81'); await B.page.click('#w-save'); await B.page.waitForTimeout(150);
  const vor = (await gespeichert(B.page)).W.entries[tagW];
  await B.page.setInputFiles('#bk-file', datei); await B.page.waitForTimeout(400); await einstellungen(B.page);
  P.ok('ältere Sicherung über neuere Daten: der geänderte Eintrag (81) ist wieder der aus der Datei (80)', vor === 81 && (await gespeichert(B.page)).W.entries[tagW] === 80, vor + ' → ' + (await gespeichert(B.page)).W.entries[tagW]);
  P.enthaelt('… und die Meldung sagt es', await text(B.page, '#bk-msg'), ['Sicherung eingelesen, Stand ', 'Was in der Datei steht, gilt: Geändertes ist ersetzt, Gelöschtes wieder da. Alles andere bleibt.']);
  const schief = path.join(path.dirname(datei), 'schief.json'); fs.writeFileSync(schief, JSON.stringify({ app: 'takt', v: 1, exported: 'gestern', W: { entries: { '2025-03-01': 77 } } }));
  await B.page.setInputFiles('#bk-file', schief); await B.page.waitForTimeout(400);
  P.ok('Datei mit unlesbarem Datum: eingelesen, Meldung ohne Stand', (await gespeichert(B.page)).W.entries['2025-03-01'] === 77 && (await text(B.page, '#bk-msg')).startsWith('Sicherung eingelesen. Was in der Datei steht'), await text(B.page, '#bk-msg'));
  // Eine Buchung behält beim Wechsel des Jahres ihre Kennung. Beide Sicherungsstände müssen einzeln gelten.
  const alt = { app: 'takt', MY: { 2023: { tx: { probe: { d: '2023-12-31', a: 1299 }, bleibt: { d: '2023-11-05', a: 650 } } } } };
  const neu = { app: 'takt', MY: { 2023: { tx: { probe: null, bleibt: null } }, 2024: { tx: { probe: { d: '2024-01-01', a: 1301 } } } } };
  const einlesen = async d => {
    await B.page.setInputFiles('#bk-file', { name: 'probe.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(d)) });
    await B.page.waitForTimeout(200);
  };
  await einlesen(alt); await einlesen(neu);
  let jahre = (await gespeichert(B.page)).MY;
  P.ok('Verschobene Buchung nach dem Einlesen nur im neuen Jahr', jahre[2023].tx.probe === null && jahre[2024].tx.probe.a === 1301);
  P.ok('Eine Löschung ohne Verschiebung entfernt keine lokale Buchung', jahre[2023].tx.bleibt.a === 650);
  await einlesen(alt); await B.page.reload();
  jahre = (await gespeichert(B.page)).MY;
  P.ok('Ältere Sicherung zurückgeholt: nur der alte Betrag im alten Jahr', jahre[2023].tx.probe.a === 1299 && jahre[2024].tx.probe === null);
  await B.browser.close();

  /* Speichern scheitert (v166; nachgestellt: der Speicher nimmt takt.v1 nicht mehr an, wie bei vollem Speicher): Der Eintrag steht da, ein Hinweis sagt, dass er nicht gespeichert ist */
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await page.evaluate(() => { const alt = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'takt.v1') throw new DOMException('voll', 'QuotaExceededError'); return alt.call(this, k, v); }; });
  await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-w="add"]'); await page.fill('#w-val', '81,5'); await page.click('#w-save'); await page.waitForTimeout(250);
  P.ok('Speichern scheitert: der Eintrag steht da, im Speicher fehlt er', (await text(page, '#v-gewicht')).includes('81,5') && !JSON.stringify((await gespeichert(page)).W).includes('81.5'));
  P.ok('Speichern scheitert: ein Hinweis sagt es', (await page.isVisible('#toast')) && (await text(page, '#toast span')) === 'Speichern ging nicht. Bitte jetzt eine Sicherung speichern.', await text(page, '#toast'));

  /* Unlesbarer Stand (v166): Die App startet leer; der rohe Text liegt danach unter takt.v1.kaputt und bleibt dort, auch wenn die erste Eingabe takt.v1 neu schreibt */
  const C = await oeffnen(), kaputt = stand.slice(0, stand.length - 20);
  await C.page.evaluate(t => localStorage.setItem('takt.v1', t), kaputt); await C.page.reload(); await C.page.waitForTimeout(300);
  P.ok('unlesbarer Stand: liegt nach dem Start unter takt.v1.kaputt', (await C.page.evaluate(() => localStorage.getItem('takt.v1.kaputt'))) === kaputt);
  await bereich(C.page, 'gewicht'); await C.page.click('#v-gewicht [data-w="add"]'); await C.page.fill('#w-val', '82'); await C.page.click('#w-save'); await C.page.waitForTimeout(250);
  P.ok('… und bleibt dort nach der ersten Eingabe', (await C.page.evaluate(() => localStorage.getItem('takt.v1.kaputt'))) === kaputt && (await gespeichert(C.page)).W.entries && Object.values((await gespeichert(C.page)).W.entries).includes(82));
  P.ok('ein lesbarer Stand legt nichts unter takt.v1.kaputt ab (26-mal geladen)', (await page.evaluate(() => localStorage.getItem('takt.v1.kaputt'))) === null);
  await C.browser.close();
  await P.ende(browser, fehler.concat(B.fehler, C.fehler));
});
