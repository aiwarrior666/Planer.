// Fotos für die Tafeln 17–19 im selben Zustand: node foto.js <ordner mit index.html | jetzt> <name> [hell]
const { oeffnen, bereich, blaetterZu } = require('/home/user/Track./tests/lib'); const { beispiel } = require('/home/user/Track./tests/daten');
const WO = process.argv[2], NAME = process.argv[3], HELL = process.argv.includes('hell'), S = __dirname + '/f-' + NAME + '-' + (HELL ? 'hell' : 'dunkel') + '-';
(async () => {
  const o = await oeffnen({ daten: beispiel(), schaerfe: 3, echt: true, hell: HELL, url: 'file://' + (WO === 'jetzt' ? '/home/user/Track.' : WO) + '/index.html' }), p = o.page;
  const foto = (n, clip) => p.screenshot({ path: S + n + '.png', clip });
  // 1 Schalter: Heute (drei), 2 Training/Cardio (klein + breit)
  await bereich(p, 'heute'); await p.waitForTimeout(500); await foto('heute', { x: 0, y: 0, width: 390, height: 250 });
  await bereich(p, 'training'); await p.waitForTimeout(300); await p.click('#v-training .subtabs [data-v="cardio"]'); await p.waitForTimeout(500); await foto('cardio', { x: 0, y: 0, width: 390, height: 250 });
  // 3 Blatt der Übung: Verlauf (oben), Verlauf (Historie), Anleitung
  await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(400);
  await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(400);
  await p.click('#osheet [data-o="uebungen"]').catch(e => console.log('uebungen', e.message.slice(0, 80))); await p.waitForTimeout(300);
  await p.click('#osheet [data-k="ex"]').catch(e => console.log('ex', e.message.slice(0, 80))); await p.waitForTimeout(500);
  await foto('x-oben', { x: 0, y: 0, width: 390, height: 844 });
  await p.evaluate(() => { const d = document.querySelector('#xsheet'), r = document.querySelector('#x-recap'); d.scrollTop += r.getBoundingClientRect().top - 150; }); await p.waitForTimeout(300); await foto('x-hist', { x: 0, y: 0, width: 390, height: 844 });
  await p.evaluate(() => { const d = document.querySelector('#xsheet'); d.scrollTop += 600; }); await p.waitForTimeout(300); await foto('x-hist2', { x: 0, y: 0, width: 390, height: 844 });
  await p.evaluate(() => { document.querySelector('#xsheet').scrollTop = 0; }); await p.click('#xsheet [data-x="tab"][data-v="a"]').catch(e => console.log('tab', e.message.slice(0, 80))); await p.waitForTimeout(400); await foto('x-anl', { x: 0, y: 0, width: 390, height: 844 });
  console.log(NAME, HELL ? 'hell' : 'dunkel', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
