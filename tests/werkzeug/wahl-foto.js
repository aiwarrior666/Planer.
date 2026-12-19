// Tafel „Auswahl deutlicher“: fotografiert drei Stellen (Plan erstellen, Einstellungen → Gesundheit, Ausgabe eintragen) je Variante.
// AUS=<arbeitsordner> node tests/werkzeug/wahl-foto.js <heute|A|B|C> [hell]
const T = require('path').resolve(__dirname, '..', '..');
const { oeffnen, bereich, blaetterZu, einstSeite } = require(T + '/tests/lib'); const { beispiel } = require(T + '/tests/daten');
const V = process.argv[2], HELL = process.argv.includes('hell'), S = (process.env.AUS || require('os').tmpdir()) + '/f-' + V + '-' + (HELL ? 'hell' : 'dunkel') + '-';
const CSS = require('./wahl-varianten')(HELL);
(async () => {
  const d = beispiel(); d.E = Object.assign({}, d.E, { geb: '1998-05-14' });
  const o = await oeffnen({ daten: d, schaerfe: 3, echt: true, hell: HELL, url: 'file://' + (process.env.WO || T) + '/index.html' }), p = o.page;
  const stil = async () => { if (CSS[V]) await p.addStyleTag({ content: CSS[V] }); };
  await stil();
  const foto = (n, clip) => p.screenshot({ path: S + n + '.png', clip });
  const kasten = sel => p.evaluate(s => { const r = document.querySelector(s).getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)]; }, sel);
  // 1 Plan erstellen
  await bereich(p, 'training'); await p.waitForTimeout(300);
  await p.click('#v-training [data-k="ordnen"]'); await p.waitForTimeout(300); await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(500);
  for (const t of ['3', '75', 'Fit', 'Erfahren', 'Studio']) await p.evaluate(t => { const b = [...document.querySelectorAll('#g-body .chip')].find(x => x.textContent.trim() === t); if (b && b.getAttribute('aria-pressed') !== 'true') b.click(); }, t);
  await p.waitForTimeout(400); console.log('plan', await kasten('#gsheet'), await kasten('#g-body'));
  await foto('plan', { x: 0, y: 0, width: 390, height: 844 });
  await blaetterZu(p); await p.waitForTimeout(300);
  // 2 Einstellungen → Gesundheit
  await einstSeite(p, 'gewicht'); await p.waitForTimeout(500); console.log('ges', await kasten('#esheet'));
  await foto('ges', { x: 0, y: 0, width: 390, height: 844 });
  await blaetterZu(p); await p.waitForTimeout(300);
  // 3 Ausgabe eintragen
  await bereich(p, 'haushalt'); await p.waitForTimeout(300); await p.click('#v-haushalt [data-m="add"]').catch(e => console.log('add', e.message.slice(0, 90))); await p.waitForTimeout(500);
  await p.evaluate(() => { const c = document.querySelector('#m-cat .chip'); if (c) c.click(); if (document.activeElement) document.activeElement.blur(); }); await p.waitForTimeout(300);
  console.log('aus', await kasten('#msheet'), await kasten('#m-cat'));
  await foto('aus', { x: 0, y: 0, width: 390, height: 844 });
  console.log(V, HELL ? 'hell' : 'dunkel', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
