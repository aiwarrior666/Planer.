// Drop- und Supersatz im laufenden Training ein- und ausschalten (sein Wort 19.12. abends). Gilt für das Training, gespeichert im Tag (meta.dr), der Plan bleibt.
const { oeffnen, bereich, gespeichert, pruefer, lauf, blaetterZu } = require('./lib');
const daten = () => ({ S: { routines: [], running: null }, LY: {}, E: { pz: 90 }, K: { ex: { a: { n: 'Kniebeuge' }, b: { n: 'Seitheben Kurzhantel' }, c: { n: 'Mein Gerät' } }, live: null, log: {}, meta: {},
  plans: { p: { n: 'Ganzkörper', o: 1, items: [{ id: 'a', sets: 3 }, { id: 'b', sets: 2 }, { id: 'c', sets: 1 }] } } } });
const url = process.env.ALT ? 'file://' + require('path').resolve(process.env.ALT, 'index.html') : undefined;
lauf(async () => {
  const p = pruefer('Drop- und Supersatz im Training'), gleich = (l, ist, soll) => p.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));
  const { browser, page, fehler } = await oeffnen({ url, daten: daten(), uhr: new Date(2026, 10, 20, 12) });
  await bereich(page, 'training'); await page.waitForTimeout(150);
  if (await page.$('#v-training .subtabs [data-v="kraft"]')) { await page.click('#v-training .subtabs [data-v="kraft"]'); await page.waitForTimeout(100); }
  await blaetterZu(page); await page.click('#v-training [data-k="start"]'); await page.waitForTimeout(300);
  const live = async () => (await gespeichert(page)).K.live.items.map(it => (it.dr ? 'D' : '-') + (it.su ? 'S' : '-'));
  const vorher = await live(), plan = JSON.stringify((await gespeichert(page)).K.plans);
  await page.click('#l-items [data-la="menu"]'); await page.waitForTimeout(100);
  gleich('drei Übungen, ohne Drop- und Supersatz', await live(), ['--', '--', '--']);
  gleich('Menü „…“ hat Dropsatz und Supersatz', await page.$$eval('.lx-pm [data-la="drop"], .lx-pm [data-la="super"]', l => l.map(b => b.dataset.la)), ['drop', 'super']);
  await page.click('.lx-pm [data-la="drop"]'); await page.waitForTimeout(150);
  if (!(await page.$('.lx-pm'))) { await page.click('#l-items [data-la="menu"]'); await page.waitForTimeout(100); }
  await page.click('.lx-pm [data-la="super"]'); await page.waitForTimeout(150);
  const nach = await live();
  gleich('erste Übung: Dropsatz und Supersatz umgeschaltet, gespeichert im laufenden Training', nach[0], (vorher[0][0] === 'D' ? '-' : 'D') + (vorher[0][1] === 'S' ? '-' : 'S'));
  gleich('die übrigen Übungen unverändert', nach.slice(1), vorher.slice(1));
  gleich('Supersatz an: Zeile „Supersatz mit …“ steht unter dem Namen', !!(await page.$('#l-items .lx-su')) === (nach[0][1] === 'S'), true);
  gleich('der Plan bleibt, wie er war', JSON.stringify((await gespeichert(page)).K.plans), plan);
  await page.reload(); await page.waitForTimeout(400);
  gleich('nach dem Neuladen: wie umgeschaltet', (await live())[0], nach[0]);
  /* Gegenfall: die letzte Übung hat keinen Supersatz mit der nächsten, eine mit einem Satz keinen Dropsatz */
  await page.click('[data-la="tab"][data-i="2"]'); await page.waitForTimeout(100); await page.click('#l-items [data-la="menu"]'); await page.waitForTimeout(100);
  gleich('letzte Übung mit einem Satz: weder Dropsatz noch Supersatz im Menü', await page.$$eval('.lx-pm [data-la="drop"], .lx-pm [data-la="super"]', l => l.length), 0);
  gleich('keine Fehler', fehler, []);
  await browser.close();
  p.ende();
});
