// Bildschirmfotos aller Bereiche und der wichtigsten Blätter, zum Ansehen vor einer Veröffentlichung.
// Aufruf: node tests/bilder.js <ordner> [schaerfe]   (schaerfe 2 für Bilder, die der Nutzer sieht)
// Es entstehen Bilder für dunkel und hell, 390 und 320 px, mit Beispieldaten und leer.
const fs = require('fs');
const { oeffnen, bereich, ebene, blaetterZu, nachOben, lauf } = require('./lib');
const { beispiel } = require('./daten');

lauf(async () => {
  const [ordner, schaerfe] = process.argv.slice(2);
  if (!ordner) { console.log('Aufruf: node tests/bilder.js <ordner> [schaerfe]'); process.exit(1); }
  fs.mkdirSync(ordner, { recursive: true });
  const alle = [];
  for (const hell of [false, true]) for (const breite of [390, 320]) for (const voll of [true, false]) {
    if (!voll && (hell || breite === 320)) continue;   // leerer Zustand nur einmal: dunkel, 390
    const { browser, page, fehler } = await oeffnen({ hell, breite, schaerfe: +(schaerfe || 1), daten: voll ? beispiel() : null });
    const vor = (hell ? 'hell' : 'dunkel') + '-' + breite + '-' + (voll ? 'daten' : 'leer') + '-';
    const bild = async n => { await page.waitForTimeout(300); await page.screenshot({ path: ordner + '/' + vor + n + '.png' }); };
    const versuch = async (n, f) => { try { await blaetterZu(page); await f(); await bild(n); } catch (e) { fehler.push(n + ': ' + String(e.message).split('\n')[0]); } };
    /* Klappzeile aufklappen und so weit scrollen, dass sie mit etwas Luft oben im Bild steht. Fehlt sie (am Monatsanfang gibt es noch keinen Lauf), zeigt das Bild den Vormonat. */
    const auf = async key => {
      const sel = '.view:not([hidden]) [data-fold="' + key + '"]';
      if (!(await page.$(sel))) await page.click('.view:not([hidden]) .mnav button:first-child');
      await page.click(sel);
      await page.evaluate(q => { const s = document.querySelector('#scroll'); s.scrollTop += document.querySelector(q).getBoundingClientRect().top - s.getBoundingClientRect().top - 60; }, sel);
    };
    for (const v of ['heute', 'routinen', 'gewicht', 'haushalt', 'training']) await versuch(v, async () => { await bereich(page, v); await nachOben(page); });
    if (voll) {
      await versuch('woche', async () => { await bereich(page, 'heute'); await page.click('[data-h="mode"][data-v="week"]'); });
      await versuch('kalender', async () => { await page.click('[data-h="mode"][data-v="day"]'); await page.click('#v-heute .wd.now'); });
      await versuch('budget', async () => { await bereich(page, 'haushalt'); await ebene(page, 'aus'); await page.click('#ansheet .sec-a[data-m="budget"]'); });
      await versuch('blatt-ausgabe', async () => { await page.click('#v-haushalt [data-m="add"]'); });
      await versuch('gym', async () => { await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="kraft"]'); });
      await versuch('gym-jahr', async () => { await page.click('#v-training [data-t="mode"][data-v="year"]'); });
      await versuch('uebung', async () => { await page.click('#v-training [data-t="mode"][data-v="month"]'); await page.click('#v-training h2.sec [data-k="ordnen"]'); await page.click('#osheet [data-k="ex"]'); });
      await versuch('training-laeuft', async () => { await page.click('#v-training .row .go'); });
      await versuch('notizen', async () => { await bereich(page, 'routinen'); await page.click('#r-subs [data-v="note"]'); await nachOben(page); });
      await versuch('blatt-notiz', async () => { await page.click('#n-main [data-n="note"]:has-text("Betreuer")'); });
      await versuch('blatt-notiz-neu', async () => { await page.click('#v-routinen [data-n="newnote"]'); await page.keyboard.type('Bib-Ausweis verlängern'); });
      await versuch('blatt-notiz-leer', async () => { await bereich(page, 'routinen'); await page.click('#v-routinen [data-n="newnote"]'); });
      await versuch('blatt-aufgabe', async () => { await page.click('#r-subs [data-v="woche"]'); await page.click('#n-main [data-wp="neu"]'); });
      await versuch('blatt-gewicht', async () => { await bereich(page, 'gewicht'); await page.click('#v-gewicht [data-w="add"]'); });
      await versuch('budget-ausgaben', async () => { await bereich(page, 'haushalt'); await ebene(page, 'aus'); await page.locator('#ansheet [data-m="tx"]').first().scrollIntoViewIfNeeded(); });
      await versuch('cardio-laeufe', async () => { await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="cardio"]'); await auf('laeufe'); });
    }
    await browser.close();
    alle.push(...fehler.map(f => vor + f));
  }
  console.log(alle.length ? 'Fehler:\n  ' + alle.join('\n  ') : 'Bilder liegen in ' + ordner + ', keine Fehler.');
  process.exit(alle.length ? 1 : 0);
});
