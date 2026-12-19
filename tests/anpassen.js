// Seiten anpassen (v257): lange drücken öffnet das Bearbeiten, Blöcke ziehen, „–“ blendet aus, „+“ holt zurück, „Ursprüngliche Anordnung“, „Fertig“.
// Gespeichert in E.lay[seite] = { o, h }; die Karten der Übersicht auf Heute in E.ovReihe und E.aus. Die Uhr steht fest: Donnerstag, 10.12.2026, 10:00.
const { oeffnen, bereich, gespeichert, pruefer, lauf } = require('./lib');
const { beispiel } = require('./daten');

const MI = new Date(2026, 11, 10, 10, 0);
const pad = n => String(n).padStart(2, '0'), key = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const mitNaechten = d => { d.T.kp = {}; for (let i = 20; i >= 0; i--) d.T.kp[key(new Date(2026, 11, 10 - i))] = { sl: 430, na: new Date(2026, 11, 9 - i, 23, 10).getTime(), nb: new Date(2026, 11, 10 - i, 6, 50).getTime(), nv: 60, no: 95.5, nh: 52, nq: 49, nt: 36.2, nr: 14 }; return d; };   // nq (v298): Ruhepuls der Nacht

lauf(async () => {
  const p = pruefer('Seiten anpassen'), gleich = (l, ist, soll) => p.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));
  const reihe = (page, sel) => page.$$eval(sel + ' > .blk', l => l.map(b => b.dataset.blk + (b.hidden ? '(weg)' : '')));
  const bearb = page => page.evaluate(() => document.body.classList.contains('bearb'));
  const drueck = async (page, sel, ms, dy) => { const bb = await (await page.$(sel)).boundingBox(), x = bb.x + Math.min(40, bb.width / 2), y = bb.y + Math.min(14, bb.height / 2);
    await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms);
    for (let i = 1; i <= 12 && dy; i++) { await page.mouse.move(x, y + dy * i / 12); await page.waitForTimeout(25); }
    await page.mouse.up(); await page.waitForTimeout(250); };

  /* 1. Gewicht: kurz tippen öffnet nichts, lange drücken das Bearbeiten; ziehen, ausblenden, zurückholen, fertig */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, daten: beispiel() });
    await bereich(page, 'gewicht');
    const vorher = await reihe(page, '#v-gewicht');
    gleich('Blöcke der Seite Gewicht (Kopf fest, jeder Teil ein Block)', vorher, ['section-hero', 'div-a-range', 'div-a-graph', 'div-card-a-liste', 'w-add', 'div-folds']);
    await drueck(page, '#v-gewicht .a-range', 200, 0);
    p.ok('kurz drücken: kein Bearbeiten', !(await bearb(page)));
    await drueck(page, '#v-gewicht .a-range', 650, 200);
    p.ok('das Minus am randlosen Graphen bleibt sichtbar und auch am Rand treffbar', await page.$eval('#v-gewicht .a-graph > .bb-x', b => {
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      return r.right <= innerWidth && [-21, 21].every(d => document.elementFromPoint(x + d, y) === b && document.elementFromPoint(x, y + d) === b);
    }));
    p.ok('lange drücken: Bearbeiten, Leiste „Fertig“ oben, je Block ein „–“', (await bearb(page)) && await page.isVisible('#bb-bar') && (await page.$$('#v-gewicht .bb-x')).length === 6);   // seit v270 ohne Wochenleiste
    gleich('gezogen: Zeitraum unter den Graphen, gespeichert', [await reihe(page, '#v-gewicht'), (await gespeichert(page)).E.lay], [['section-hero', 'div-a-graph', 'div-a-range', 'div-card-a-liste', 'w-add', 'div-folds'], { gewicht: { o: ['section-hero', 'div-a-graph', 'div-a-range', 'div-card-a-liste', 'w-add', 'div-folds'], h: [] } }]);
    await page.click('#v-gewicht .blk[data-blk="w-add"]', { force: true }); await page.waitForTimeout(250);
    p.ok('im Bearbeiten öffnet ein Tipp auf eine Karte nichts', !(await page.$('dialog[open]')));
    await page.click('#v-gewicht .blk[data-blk="w-add"] .bb-x'); await page.waitForTimeout(400);
    gleich('„–“ blendet aus, unten „Ausgeblendet“ mit „+ Eintragen“ und „Ursprüngliche Anordnung“', [(await reihe(page, '#v-gewicht')).filter(k => /weg/.test(k)), await page.$$eval('#v-gewicht .bb-weg button', l => l.map(b => b.textContent.trim())), (await gespeichert(page)).E.lay.gewicht.h],
      [['w-add(weg)'], ['Eintragen', 'Ursprüngliche Anordnung'], ['w-add']]);
    await page.click('#bb-fertig'); await page.waitForTimeout(200);
    p.ok('„Fertig“: kein „–“ mehr, Ausgeblendetes bleibt weg', !(await bearb(page)) && !(await page.$('.bb-x, .bb-weg')) && !(await page.isVisible('#v-gewicht .blk[data-blk="w-add"]')));
    await page.click('#v-gewicht .w-hero'); await page.click('.tab[data-view="haushalt"]'); await page.click('.tab[data-view="gewicht"]'); await page.waitForTimeout(200);
    gleich('neu gezeichnet: Reihenfolge und Ausgeblendetes bleiben', await reihe(page, '#v-gewicht'), ['section-hero', 'div-a-graph', 'div-a-range', 'div-card-a-liste', 'w-add(weg)', 'div-folds']);
    await drueck(page, '#v-gewicht .w-hero', 650, 0);
    await page.click('#v-gewicht .bb-weg [data-bb="zeig"]'); await page.waitForTimeout(300);
    p.ok('„+“ holt zurück', await page.isVisible('#v-gewicht .blk[data-blk="w-add"]') && (await gespeichert(page)).E.lay.gewicht.h.length === 0);
    await page.click('#v-gewicht .bb-weg [data-bb="std"]'); await page.waitForTimeout(300);
    gleich('„Ursprüngliche Anordnung“: wie zu Beginn, nichts mehr gespeichert', [await reihe(page, '#v-gewicht'), (await gespeichert(page)).E.lay || null], [vorher, null]);
    for (const k of ['section-hero', 'div-a-range', 'div-a-graph', 'div-card-a-liste', 'w-add']) { await page.click('#v-gewicht .blk[data-blk="' + k + '"] .bb-x'); await page.waitForTimeout(260); }
    await page.click('#v-gewicht .blk[data-blk="div-folds"] .bb-x'); await page.waitForTimeout(300);
    p.ok('der letzte sichtbare Block lässt sich nicht ausblenden (sonst käme nichts zurück)', await page.isVisible('#v-gewicht .blk[data-blk="div-folds"]') && (await gespeichert(page)).E.lay.gewicht.h.length === 5);
    await page.click('#v-gewicht .bb-weg [data-bb="std"]'); await page.waitForTimeout(300);
    await page.click('.tab[data-view="haushalt"]'); await page.waitForTimeout(150);
    p.ok('Wechsel des Bereichs beendet das Bearbeiten', !(await bearb(page)) && (await page.$$('.bb-x')).length === 0);
    await page.click('.tab[data-view="gewicht"]'); await page.click('#v-gewicht .blk[data-blk="w-add"]'); await page.waitForTimeout(250);
    p.ok('danach öffnet ein Tipp wieder das Blatt', !!(await page.$('dialog[open]')));
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 2. Gespeicherte Anordnung beim Öffnen; ein Block, den es beim Speichern noch nicht gab, bleibt an seinem Platz; Unsinn fällt weg */
  {
    const d = beispiel(); d.E = Object.assign({}, d.E, { lay: { gewicht: { o: ['div-folds', 'woche', 'section-hero', 'div-a-range', 'div-a-graph', 'div-card-a-liste', 'div-folds', 'X!'], h: ['div-card-a-liste', 'nichts'] }, mars: { o: ['a'] }, finanzen: 5 } });
    const { browser, page, fehler } = await oeffnen({ uhr: MI, daten: d });
    await bereich(page, 'gewicht');
    gleich('Listen oben, „Eintragen“ (nicht gespeichert) an seinem Platz nach der Liste, Liste weg', await reihe(page, '#v-gewicht'), ['div-folds', 'section-hero', 'div-a-range', 'div-a-graph', 'div-card-a-liste(weg)', 'w-add']);
    gleich('normE: nur bekannte Seiten, gültige Schlüssel, ohne Doppelte', (await gespeichert(page)).E.lay, { gewicht: { o: ['div-folds', 'woche', 'section-hero', 'div-a-range', 'div-a-graph', 'div-card-a-liste'], h: ['div-card-a-liste', 'nichts'] } });
    await bereich(page, 'haushalt');
    p.ok('Finanzen ohne Anordnung: unverändert (seit v270 ohne Wochenleiste: zuerst die große Zahl)', (await reihe(page, '#v-haushalt'))[0] === 'section-hero', JSON.stringify(await reihe(page, '#v-haushalt')));
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 3. Heute: die Karten der Übersicht teilen Reihenfolge und Ausblenden mit den Einstellungen (E.ovReihe, E.aus); seit v261 steht die Karte Fortschritt nur mit Wochenplan da */
  {
    const d3 = beispiel(); d3.N = Object.assign({}, d3.N, { wp: { '2026-12-07': { a: { x1: { x: 'Test', b: 'uni', t: '2026-12-10', o: 0 } } } } });
    const { browser, page, fehler } = await oeffnen({ uhr: MI, daten: d3 });
    await bereich(page, 'heute');
    const ov = () => page.$$eval('#v-heute .ovs > .hk', l => l.map(b => b.dataset.blk));   // seit 18.12. Kacheln Erholung, Schlaf, Gewicht, Training (hier ohne Nächte: Gewicht, Training)
    gleich('Kacheln der Übersicht als Blöcke', await ov(), ['ov-gewicht', 'ov-training']);
    await drueck(page, '#v-heute .hk-gewicht', 650, 0);
    await page.click('#v-heute .hk-gewicht .bb-x'); await page.waitForTimeout(400);
    gleich('„–“ an Gewicht: E.aus, Kachel weg, „+ Gewicht“ unten', [await ov(), (await gespeichert(page)).E.aus, await page.$$eval('#v-heute .bb-weg [data-bb="zeig"]', l => l.map(b => b.textContent.trim()))], [['ov-training'], { gewicht: 1 }, ['Gewicht']]);
    p.ok('noch im Bearbeiten nach dem Neuzeichnen', (await bearb(page)) && (await page.$$('#v-heute .hk .bb-x')).length === 1);
    await page.click('#v-heute .bb-weg [data-bb="zeig"]'); await page.waitForTimeout(300);
    gleich('„+“ holt sie zurück', [await ov(), (await gespeichert(page)).E.aus], [['ov-gewicht', 'ov-training'], {}]);
    const hoch = await page.evaluate(() => document.querySelector('#v-heute .hk-gewicht').getBoundingClientRect().top - document.querySelector('#v-heute .hk-training').getBoundingClientRect().top - 12);   // im Bearbeiten stehen die Kacheln untereinander
    await drueck(page, '#v-heute .hk-training', 250, hoch);
    gleich('Training vor Gewicht gezogen: E.ovReihe', [await ov(), ((await gespeichert(page)).E.ovReihe || []).slice(0, 2)], [['ov-training', 'ov-gewicht'], ['training', 'gewicht']]);
    p.ok('Hinweis zur Sicherung bleibt fest (kein Block, kein „–“)', await page.evaluate(() => { const r = document.querySelector('#v-heute .reminds'); return !r || (!r.classList.contains('blk') && !r.querySelector('.bb-x')); }));
    p.ok('die ganze Übersicht zählt beim Speichern mit (Prüfung v257)', (L => !L || !L.heute || L.heute.o.indexOf('div-ovs') >= 0)((await gespeichert(page)).E.lay));
    const tief = await page.evaluate(() => { const o = [...document.querySelectorAll('#v-heute .hk')].pop().getBoundingClientRect(), f = document.querySelector('#v-heute section.pf').getBoundingClientRect(); return Math.min(o.bottom, innerHeight - 30) - f.top - 10; });
    await drueck(page, '#v-heute section.pf', 250, tief);
    p.ok('Pflichten unter die Übersicht gezogen: gespeichert mit der Übersicht, bleibt nach dem Neuzeichnen', (await gespeichert(page)).E.lay.heute.o.indexOf('div-ovs') >= 0 &&
      await (async () => { await page.click('.tab[data-view="haushalt"]'); await page.click('.tab[data-view="heute"]'); await page.waitForTimeout(150); const l = await reihe(page, '#v-heute'); return l.indexOf('section-pf') > l.indexOf('div-ovs'); })());
    await drueck(page, '#v-heute .hk', 650, 0);
    await page.click('#bb-fertig');
    await page.click('#v-heute [data-h="mode"][data-v="week"]'); await page.waitForTimeout(200);
    await drueck(page, '#v-heute .card, #v-heute section', 650, 0);
    p.ok('Woche: kein Bearbeiten', !(await bearb(page)));
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }

  /* 4. Nacht: jede Zeile der Werte ist ein Block in ihrer Karte */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: mitNaechten(beispiel()) });
    await bereich(page, 'gewicht');
    const nw = () => page.$$eval('#v-gewicht .gw-raster > .gwk[data-g="kurve"]', l => l.map(b => b.dataset.blk + (b.hidden ? '(weg)' : '')));
    gleich('Zeilen als Blöcke (v298: die Kachel Ruhepuls zeigt nq und behält den Schlüssel nw-nh)', [await nw(), await page.$eval('#v-gewicht .gwk[data-g="kurve"][data-blk="nw-nh"]', b => b.dataset.v + ' ' + b.querySelector('b').textContent)], [['nw-nv', 'nw-no', 'nw-nh', 'nw-nt', 'nw-nr'], 'nq 49/min']);
    await drueck(page, '#v-gewicht .gwk[data-g="kurve"][data-v="nv"]', 650, 0);   // seit 18.12. stehen die Kacheln auf der Seite Erholung, ohne die große Schlafzahl
    await page.click('#v-gewicht .gwk[data-g="kurve"][data-v="no"] .bb-x'); await page.waitForTimeout(400);
    await page.click('#bb-fertig');
    gleich('SpO₂ ausgeblendet, gespeichert unter nacht', [await nw(), (await gespeichert(page)).E.lay.nacht.h], [['nw-nv', 'nw-no(weg)', 'nw-nh', 'nw-nt', 'nw-nr'], ['nw-no']]);
    await page.click('#v-gewicht [data-g="sub"][data-v="gewicht"]'); await page.waitForTimeout(150);
    gleich('Gewicht hat eine eigene Anordnung', (await reihe(page, '#v-gewicht')).some(k => /weg/.test(k)), false);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }
  /* 4b. v298: Was er vor v298 an der Kachel Ruhepuls umgestellt oder ausgeblendet hat (Schlüssel nw-nh in E.lay), gilt für die Kachel mit dem neuen Wert weiter */
  {
    const d = mitNaechten(beispiel()); d.E = Object.assign({}, d.E, { lay: { nacht: { o: ['nw-nh', 'nw-nv', 'nw-no', 'nw-nt', 'nw-nr'], h: ['nw-nh'] } } });
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: d });
    await bereich(page, 'gewicht');
    gleich('alte Anordnung gilt weiter: Ruhepuls vorn und ausgeblendet', [await page.$$eval('#v-gewicht .gw-raster > .gwk[data-g="kurve"]', l => l.map(b => b.dataset.blk + (b.hidden ? '(weg)' : ''))), (await gespeichert(page)).E.lay.nacht], [['nw-nh(weg)', 'nw-nv', 'nw-no', 'nw-nt', 'nw-nr'], { o: ['nw-nh', 'nw-nv', 'nw-no', 'nw-nt', 'nw-nr'], h: ['nw-nh'] }]);
    gleich('keine Fehler', fehler, []);
    await browser.close();
  }
  p.ende();
});
