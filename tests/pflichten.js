// Wochenplan (v261, ersetzt die Pflichten aus v236–v260): Leisten Heute und Woche nach dem Plan, Blatt „Heute“, Planer → Woche, Blatt „Aufgabe“, Sport von selbst,
// Abschluss am Sonntag (von selbst ab Mittwoch), Statistik je Bereich ab 14.12., Plan von Claude über track-plan.woche, track-heute.wochenplan, Widget (pf, Eingang „pflicht“).
// Dazu, was aus der alten Reihe bleibt: Deadline im Blatt der Notiz, Kalender fragt beim Tipp auf die Wochenleiste, Kraft je kg.
// Die Uhr steht fest: Donnerstag, 10.12.2026, 10:00 (Woche Mo 7. bis So 13.; nächste Woche ab 14.12. = Beginn der Statistik).
const { oeffnen, text, bereich, gespeichert, einstSeite, pruefer, lauf } = require('./lib');

const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const DO = new Date(2026, 11, 10, 10, 0), MI = new Date(2026, 11, 9, 10, 0), TK = '2026-12-10', MO = '2026-12-07', NMO = '2026-12-14';
const leer = (N = {}) => ({ S: { routines: [], running: null }, LY: {}, N: Object.assign({ folders: {}, tasks: {}, notes: {} }, N) });
/* Plan der Woche 7.12.: Di Uni erledigt, Mi Promotion offen (liegt), Do Uni, Sport und Eigenes (erledigt), Fr Uni, Sa Sport */
const A = { cl1: { x: 'EBM Kapitel 3', b: 'uni', t: '2026-12-08', o: 0, c: 1, e: '2026-12-08' }, cl2: { x: 'Altklausur Biometrie', b: 'uni', t: TK, o: 1, c: 1 },
  cl3: { x: 'Gym', b: 'sport', t: TK, o: 2, c: 1 }, cl4: { x: 'Fragebogen', b: 'prom', t: '2026-12-09', o: 3, c: 1 }, r1: { x: 'Wäsche', b: '', t: TK, o: 4, e: TK },
  cl5: { x: 'Klausur', b: 'uni', t: '2026-12-11', o: 5, c: 1 }, cl6: { x: 'Laufen', b: 'sport', t: '2026-12-12', o: 6, c: 1 } };
const mitPlan = (a = A, mehr = {}) => leer(Object.assign({ wp: { [MO]: { a: JSON.parse(JSON.stringify(a)) } } }, mehr));
const leisten = page => page.evaluate(() => [...document.querySelectorAll('#v-heute .pf .pf-r')].map(b => b.querySelector('.pf-t').textContent + ' ' + (b.querySelector('.pf-z svg') ? '✓' : b.querySelector('.pf-z').textContent.replace(/\s/g, ''))).join(' | '));
const zeilen = (page, sel) => page.evaluate(s => [...document.querySelectorAll(s + ' .wp-e')].map(li => li.querySelector('.fa-x span').textContent + (li.classList.contains('an') ? '*' : '') + (li.classList.contains('z') ? '~' : '')).join(' | '), sel);
const kurz = page => page.waitForTimeout(120);
const zu = page => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
const plan = (page, inhalt) => page.evaluate(i => window.TrackHuelle.plan({ verbunden: true, status: 200, doc: { name: 'track-plan', geaendert: 1, inhalt: Object.assign({ tag: '2026-12-01', aufgaben: [] }, i) } }), inhalt);

lauf(async () => {
  const p = pruefer('Wochenplan'), gleich = (l, ist, soll) => p.ok(l, ist === soll, 'ist:  ' + ist + '\n            soll: ' + soll);

  /* 1. Ohne Plan: keine Karte auf Heute, im Planer → Woche der Hinweis und die Statistik ab 14.12.; Einstellungen ohne Pflichten */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: DO, daten: leer() });
    p.ok('ohne Plan keine Karte Fortschritt', !(await page.$('#v-heute .pf')));
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    gleich('Reiter des Planers', await text(page, '#r-subs button'), 'Notizen | Woche | Arbeit | Uni');
    p.enthaelt('Planer → Woche ohne Plan', await text(page, '#n-main'), ['Diese Woche', '7.–13. Dezember', 'Noch kein Plan', 'Aufgabe hinzufügen', 'Ab Montag, 14.12., zählt jede abgeschlossene Woche']);
    await page.click('#n-main .mnav [data-m="next"]'); await page.click('#n-main .mnav [data-m="next"]'); await kurz(page);
    p.ok('zwei Wochen voraus, dann ist Schluss', await page.evaluate(() => document.querySelector('#n-main .mnav [data-m="next"]').disabled) && (await text(page, '#n-main .mnav b')) === '21.–27. Dezember');
    await page.click('#n-main .mnav [data-m="prev"]'); await page.click('#n-main .mnav [data-m="prev"]'); await page.click('#n-main .mnav [data-m="prev"]'); await kurz(page);
    p.enthaelt('vergangene Woche ohne Plan', await text(page, '#n-main'), ['Letzte Woche', 'In dieser Woche gab es keinen Plan']);
    await einstSeite(page, 'heute');
    p.ok('Einstellungen → Heute ohne Pflichten', !(await page.$('#es-pf')) && (await text(page, '#es-body')).indexOf('Pflichten') < 0);
    p.ok('keine Fehler (ohne Plan)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 2. Leisten und Abhaken: Heute 3 Aufgaben (1 erledigt), Woche 7 (2 erledigt); Blatt „Heute“ mit Liegengebliebenem; Tipp auf Woche öffnet den Planer */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: DO, skript: huelle, daten: mitPlan() });
    gleich('Heute 1 von 3, Woche 2 von 7', await leisten(page), 'Heute 33% | Woche 29%');
    p.ok('eine Leiste je Zeile, ohne Abschnitte', await page.evaluate(() => [...document.querySelectorAll('#v-heute .pf .pf-l')].every(l => l.children.length === 1)));
    await page.click('#v-heute .pf-r[data-z="h"]'); await kurz(page);
    gleich('Blatt „Heute“: offen zuerst, Erledigtes unten, darunter Liegengebliebenes', await zeilen(page, '#fa-body') + ' # ' + await text(page, '#fa-body h2'), 'Altklausur Biometrie | Gym | Wäsche* | Fragebogen # Noch offen');
    gleich('Liegengebliebenes trägt den Tag in Rot', await text(page, '#fa-body .fa-w.rot'), 'gestern');
    await page.click('#fasheet [data-wp="erl"][data-id="cl2"]'); await kurz(page);
    gleich('abgehakt: Heute 2 von 3, Woche 3 von 7', await leisten(page), 'Heute 67% | Woche 43%');
    p.ok('gespeichert mit dem Tag', (await gespeichert(page)).N.wp[MO].a.cl2.e === TK);
    await page.click('#fasheet [data-wp="erl"][data-id="cl4"]'); await kurz(page);
    p.ok('Liegengebliebenes nachgeholt: zählt für die Woche, am Tag des Erledigens', (await gespeichert(page)).N.wp[MO].a.cl4.e === TK && (await leisten(page)) === 'Heute 67% | Woche 57%');
    await page.click('#fasheet [data-wp="erl"][data-id="cl2"]'); await kurz(page);
    p.ok('zweiter Tipp nimmt zurück (null)', (await gespeichert(page)).N.wp[MO].a.cl2.e === undefined && (await leisten(page)) === 'Heute 33% | Woche 43%');
    await page.click('#fasheet [data-wp="erl"][data-id="cl2"]'); await page.click('#fasheet [data-wp="erl"][data-id="cl3"]'); await kurz(page);
    p.ok('alles von heute erledigt: Haken, grün', (await leisten(page)).startsWith('Heute ✓') && await page.evaluate(() => !!document.querySelector('#v-heute .pf.fertig')));
    await zu(page); await page.reload(); await page.waitForTimeout(300);
    gleich('nach dem Neuladen noch da', await leisten(page), 'Heute ✓ | Woche 71%');
    await page.click('#v-heute .pf-r[data-z="w"]'); await kurz(page);
    p.ok('Tipp auf Woche öffnet den Planer → Woche', await page.evaluate(() => !document.querySelector('#v-routinen').hidden) && (await text(page, '#r-subs [aria-pressed="true"]')) === 'Woche');
    gleich('Tage mit Aufgaben, Heute markiert', await text(page, '#n-main h2.sec'), 'Dienstag, 8.12. | Mittwoch, 9.12. | Donnerstag, 10.12.Heute | Freitag, 11.12. | Samstag, 12.12. | Statistik');
    p.ok('Funke an Claudes Aufgaben, nicht an eigenen', await page.evaluate(() => { const l = [...document.querySelectorAll('#n-main .wp-e')]; const f = t => l.find(x => x.querySelector('.fa-x span').textContent === t).querySelector('.ncl'); return !!f('Gym') && !f('Wäsche'); }));
    await page.waitForTimeout(400);
    const st = await page.evaluate(() => window.__post.filter(o => o.art === 'stand' && o.pf).pop());
    gleich('Widget: Aufgaben heute bis in sechs Tagen, heute mit Wert, alle Prio 3', JSON.stringify(st.pf), JSON.stringify({ d: TK, w: 1, l: [
      { id: 'cl2', t: 'Altklausur Biometrie', a: '', w: 8, p: 3, c: 'uni', v: 1 }, { id: 'cl3', t: 'Gym', a: '', w: 8, p: 3, c: 'sport', v: 1 }, { id: 'r1', t: 'Wäsche', a: '', w: 8, p: 3, c: 'eig', v: 1 },
      { id: 'cl5', t: 'Klausur', a: '', w: 16, p: 3, c: 'uni' }, { id: 'cl6', t: 'Laufen', a: '', w: 32, p: 3, c: 'sport' }] }));
    await page.evaluate(() => window.TrackHuelle.eingang([{ id: 'e1', art: 'pflicht', pid: 'cl2', d: '2026-12-10', an: false }, { id: 'e2', art: 'pflicht', pid: 'cl5', d: '2026-12-10', an: true }, { id: 'e3', art: 'pflicht', pid: 'gibtsnicht', d: '2026-12-10', an: true }]));
    await kurz(page);
    const a = (await gespeichert(page)).N.wp[MO].a;
    p.ok('Widget: abgehakt zurückgenommen; anderer Tag oder Unbekanntes ändern nichts', a.cl2.e === undefined && a.cl5.e === undefined && !a.gibtsnicht, JSON.stringify(a));
    p.ok('keine Fehler (Leisten)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 3. Sport von selbst: Gym Mittwoch statt Donnerstag zählt für die Gym-Aufgabe (verschoben), ein Tag deckt nur eine Aufgabe; Abhaken einer, die von selbst zählt, ändert nichts */
  {
    const d = Object.assign(mitPlan(), { K: { ex: { b: { n: 'Bank' } }, log: { '2026-12-09': { b: [[80, 8]] } }, meta: {}, plans: {} } });
    const { browser, page, fehler } = await oeffnen({ uhr: DO, daten: d });
    gleich('Gym am Mittwoch: Donnerstag-Gym erledigt (Heute 2 von 3), Laufen am Samstag nicht', await leisten(page), 'Heute 67% | Woche 43%');
    await page.click('#v-heute .pf-r[data-z="h"]'); await kurz(page);
    p.ok('Zeile sagt „von selbst“', (await text(page, '#fa-body .wp-e.an small')).indexOf('Sport · von selbst') >= 0);
    await page.click('#fasheet [data-wp="erl"][data-id="cl3"]'); await kurz(page);
    p.ok('Tipp auf von selbst Erledigtes ändert nichts', (await gespeichert(page)).N.wp[MO].a.cl3.e === undefined && (await leisten(page)) === 'Heute 67% | Woche 43%');
    p.ok('keine Fehler (Sport)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 3b. Audit 18.12.: Von Hand abgehakter Sport verbraucht das Training seines Tags. Gym-Aufgabe Do von Hand abgehakt, Gym am Do gespeichert (die Uhr liefert nach):
     das Laufen am Samstag bleibt offen (vorher bekam es dasselbe Training, Woche 57 statt 43 %). Gegenfall: Training an einem anderen Tag (Mi) zählt weiter für das Laufen. */
  for (const [tag, soll, l] of [[TK, 'Heute 67% | Woche 43%', 'von Hand abgehakt, Training am selben Tag: Laufen bleibt offen'], ['2026-12-09', 'Heute 67% | Woche 57%', 'Gegenfall: Training am Mittwoch zählt für das Laufen']]) {
    const a = JSON.parse(JSON.stringify(A)); a.cl3.e = TK;
    const d = Object.assign(mitPlan(a), { K: { ex: { b: { n: 'Bank' } }, log: { [tag]: { b: [[80, 8]] } }, meta: {}, plans: {} } });
    const { browser, page, fehler } = await oeffnen({ uhr: DO, daten: d });
    gleich(l, await leisten(page), soll);
    p.ok('keine Fehler (' + tag + ')', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 4. Blatt „Aufgabe“: neu mit Text, Bereich, Tag; ändern macht Claudes Aufgabe zu seiner (c 2); Löschen nur eigene oder vor Beginn der Woche; leer legt nichts an */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: DO, daten: mitPlan(A, { wp: { [MO]: { a: JSON.parse(JSON.stringify(A)) }, [NMO]: { a: { cl9: { x: 'Kons', b: 'uni', t: NMO, o: 0, c: 1 } } } } }) });
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    await page.click('#n-main [data-wp="neu"]'); await kurz(page);
    p.ok('neu: Fokus im Feld, Tag heute, Bereich Uni', await page.evaluate(() => document.activeElement.id === 'wp-x' && document.querySelector('#wp-t [aria-pressed="true"]').dataset.t === '2026-12-10' && document.querySelector('#wp-b [aria-pressed="true"]').dataset.b === 'uni'));
    p.ok('kein Löschen bei neu', await page.evaluate(() => document.querySelector('#wp-del').hidden));
    await page.keyboard.type('Mail an Prof'); await page.click('#wp-b [data-b="prom"]'); await page.click('#wp-t [data-t="2026-12-12"]'); await page.click('#wp-ok'); await kurz(page);
    const neu = Object.entries((await gespeichert(page)).N.wp[MO].a).find(([, x]) => x && x.x === 'Mail an Prof');
    p.ok('gespeichert: Promotion, Samstag, eigene (ohne c), ans Ende', !!neu && neu[1].b === 'prom' && neu[1].t === '2026-12-12' && !neu[1].c && neu[1].o === 7, JSON.stringify(neu));
    await page.click('#n-main [data-wp="neu"]'); await kurz(page); await page.click('#wp-close'); await kurz(page);
    p.ok('leer geschlossen: nichts angelegt', Object.keys((await gespeichert(page)).N.wp[MO].a).length === 8);
    await page.click('#n-main [data-wp="auf"][data-id="cl5"]'); await kurz(page);
    p.ok('Claudes Aufgabe in der laufenden Woche: kein Löschen', await page.evaluate(() => document.querySelector('#wp-del').hidden));
    await page.click('#wp-t [data-t="2026-12-13"]'); await page.click('#wp-close'); await kurz(page);
    const c5 = (await gespeichert(page)).N.wp[MO].a.cl5;
    p.ok('verschoben auf Sonntag, jetzt seine (c 2)', c5.t === '2026-12-13' && c5.c === 2, JSON.stringify(c5));
    await page.click('#n-main [data-wp="auf"][data-id="' + neu[0] + '"]'); await kurz(page);
    p.ok('eigene: Löschen da', await page.evaluate(() => !document.querySelector('#wp-del').hidden));
    await page.click('#wp-del'); await kurz(page);
    p.ok('gelöscht bleibt als null', (await gespeichert(page)).N.wp[MO].a[neu[0]] === null);
    await page.click('#n-main .mnav [data-m="next"]'); await kurz(page);
    await page.click('#n-main [data-wp="auf"][data-id="cl9"]'); await kurz(page);
    p.ok('nächste Woche: auch Claudes Aufgabe lässt sich löschen', await page.evaluate(() => !document.querySelector('#wp-del').hidden));
    p.ok('Tage des Blatts sind die der gezeigten Woche', await page.evaluate(() => document.querySelector('#wp-t [data-t]').dataset.t === '2026-12-14'));
    await page.click('#wp-close');
    p.ok('keine Fehler (Blatt)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 5. Abschluss: Sonntag 13.12. Zeile auf Heute; je Bereich geschafft oder n von g; „entfällt“ und Nachholen; danach fest; zurücknehmen; Montag „Letzte Woche“; ab Mittwoch von selbst */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: new Date(2026, 11, 13, 19, 0), daten: mitPlan() });
    gleich('Sonntag ohne Aufgaben heute: nur Woche und die Zeile', await leisten(page) + ' # ' + await text(page, '#v-heute .pf-ab'), 'Woche 29% # Woche abschließen');
    await page.click('#v-heute .pf-ab'); await kurz(page);
    gleich('Blatt: Titel und Bereiche', await text(page, '#fa-title') + ' # ' + await text(page, '#fa-body h2'), 'Woche abschließen # Uni1 von 3 | Promotion0 von 1 | Sport0 von 2 | Sonstiges');
    gleich('nur Offenes steht da, mit „entfällt“', await zeilen(page, '#fa-body'), 'Altklausur Biometrie | Klausur | Fragebogen | Gym | Laufen');
    await page.click('#fasheet [data-wp="z"][data-id="cl6"]'); await page.click('#fasheet [data-wp="erl"][data-id="cl3"]'); await page.click('#fasheet [data-wp="erl"][data-id="cl4"]'); await kurz(page);
    gleich('Sport geschafft (Laufen entfällt, Gym nachgeholt), Promotion geschafft', await page.evaluate(() => [...document.querySelectorAll('#fa-body h2')].map(h => h.firstChild.textContent + ' ' + (h.querySelector('small.gut') ? '✓' : h.querySelector('small').textContent)).join(' | ')), 'Uni 1 von 3 | Promotion ✓ | Sport ✓ | Sonstiges ✓');
    await page.click('#fasheet [data-wp="ab"]'); await page.waitForTimeout(250);
    const k = (await gespeichert(page)).N.wp[MO].k;
    gleich('Abschluss gespeichert', JSON.stringify(k), JSON.stringify({ d: '2026-12-13', r: { uni: [1, 3, 0], prom: [1, 1, 0], sport: [1, 1, 1], so: [1, 1, 0] } }));
    p.ok('Heute ohne Zeile', !(await page.$('#v-heute .pf-ab')));
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    p.enthaelt('Planer: Ergebnis oben, fest', await text(page, '#n-main .wp-erg'), ['Uni', '1 von 3', 'Sport', '1 entfällt', 'Abgeschlossen am So 13.12.']);
    p.ok('fest: kein Hinzufügen, Kreise ohne Knopf, Zurücknehmen da', !(await page.$('#n-main [data-wp="neu"]')) && !(await page.$('#n-main [data-wp="erl"]')) && !!(await page.$('#n-main [data-wp="wieder"]')));
    await page.click('#n-main [data-wp="wieder"]'); await kurz(page);
    p.ok('zurückgenommen: wieder offen', !(await gespeichert(page)).N.wp[MO].k && !!(await page.$('#n-main [data-wp="neu"]')));
    await browser.close();
    const mo = await oeffnen({ uhr: new Date(2026, 11, 14, 8, 0), daten: mitPlan() });
    gleich('Montag: „Letzte Woche abschließen“', await text(mo.page, '#v-heute .pf-ab'), 'Letzte Woche abschließen');
    await mo.browser.close();
    const mi = await oeffnen({ uhr: new Date(2026, 11, 16, 8, 0), daten: mitPlan(A, { wp: { [MO]: { a: JSON.parse(JSON.stringify(A)) }, [NMO]: { a: { x1: { x: 'Neu', b: 'uni', t: NMO, o: 0 } } } } }) });
    const g = await gespeichert(mi.page);
    p.ok('Mittwoch: von selbst abgeschlossen (a 1), die neue Woche nicht', g.N.wp[MO].k && g.N.wp[MO].k.a === 1 && g.N.wp[MO].k.r.uni[0] === 1 && !g.N.wp[NMO].k, JSON.stringify(g.N.wp[MO].k));
    p.ok('keine Zeile mehr auf Heute', !(await mi.page.$('#v-heute .pf-ab')));
    p.ok('keine Fehler (Abschluss)', !fehler.length && !mi.fehler.length && !mo.fehler.length, fehler.concat(mi.fehler, mo.fehler).join());
    await mi.browser.close();
  }

  /* 6. Statistik: nur abgeschlossene Wochen ab 14.12.; Alles = alle Bereiche einer Woche geschafft; Sonstiges ohne eigene Zeile */
  {
    const k = r => ({ a: {}, k: { d: '2026-12-01', r } });
    const wp = { '2026-12-07': k({ uni: [0, 2, 0] }), '2026-12-14': k({ uni: [2, 2, 0], sport: [1, 2, 0] }), '2026-12-21': k({ uni: [3, 3, 0], sport: [2, 2, 0], so: [1, 1, 0] }),
      '2026-12-28': k({ uni: [1, 2, 0], prom: [1, 1, 0], so: [0, 0, 2] }), '2027-01-04': { a: { y: { x: 'Läuft', b: 'uni', t: '2027-01-05', o: 0 } } } };
    const { browser, page, fehler } = await oeffnen({ uhr: new Date(2027, 0, 6, 10, 0), daten: leer({ wp }) });
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    gleich('Statistik', await page.evaluate(() => [...document.querySelectorAll('#n-main .wp-stat .wp-k')].map(r => r.querySelector('small').textContent + ' ' + r.querySelector('b').textContent + ' ' + r.querySelector('span').textContent).join(' | ')),
      'Alles 33% 1 von 3 Wochen | Uni 67% 2 von 3 Wochen | Promotion 100% 1 von 1 Woche | Sport 50% 1 von 2 Wochen');
    gleich('Überschrift', await text(page, '#n-main h2.sec:last-of-type'), 'Statistikseit 14.12.');
    p.ok('keine Fehler (Statistik)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 7. Plan von Claude (track-plan.woche): anlegen, unberührte übernehmen den neuen Plan, seine bleiben, Erledigtes bleibt, Fehlendes geht; Grenzen; track-heute.wochenplan */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: DO, skript: huelle, daten: leer() });
    await plan(page, { woche: { montag: MO, aufgaben: [{ id: 'u1', text: 'EBM', bereich: 'uni', tag: 'Di' }, { id: 'u2', text: '  Altklausur   Biometrie ', bereich: 'uni', tag: 'donnerstag' },
      { id: 'p1', text: 'Fragebogen', bereich: 'promotion', tag: '2026-12-09' }, { id: 's1', text: 'Gym', bereich: 'sport', tag: 'Do' }, { id: 's2', text: 'Laufen', bereich: 'sport', tag: 'Sa' },
      { id: 'x', text: 'Wäsche', tag: 'Fr' }, { id: 'kaputt', text: 'ohne Tag' }, { id: 'u1', text: 'doppelt', tag: 'Mo' }, { text: '', tag: 'Mo' }] } }); await kurz(page);
    let a = (await gespeichert(page)).N.wp[MO].a;
    gleich('angelegt: cl + id, Tag aus Kürzel, Name oder Datum, Bereich promotion → prom, ohne Bereich Sonstiges; ohne Tag und Doppeltes nicht',
      JSON.stringify(Object.keys(a).map(id => [id, a[id].x, a[id].b, a[id].t, a[id].c])), JSON.stringify([['clu1', 'EBM', 'uni', '2026-12-08', 1], ['clu2', 'Altklausur Biometrie', 'uni', TK, 1],
        ['clp1', 'Fragebogen', 'prom', '2026-12-09', 1], ['cls1', 'Gym', 'sport', TK, 1], ['cls2', 'Laufen', 'sport', '2026-12-12', 1], ['clx', 'Wäsche', '', '2026-12-11', 1]]));
    gleich('Leisten', await leisten(page), 'Heute 0% | Woche 0%');
    /* er hakt EBM ab und verschiebt Laufen (wird seine); Claude schickt einen neuen Plan ohne EBM, ohne Fragebogen, Laufen am So, Gym am Fr, neu Kons */
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    await page.click('#n-main [data-wp="erl"][data-id="clu1"]'); await page.click('#n-main [data-wp="auf"][data-id="cls2"]'); await kurz(page);
    await page.click('#wp-t [data-t="2026-12-13"]'); await page.click('#wp-close'); await kurz(page);
    p.ok('Claudes Aufgabe in der laufenden Woche lässt sich nicht löschen', await page.evaluate(() => { const b = document.querySelector('#n-main [data-wp="auf"][data-id="clx"]'); b.click(); const h = document.querySelector('#wp-del').hidden; document.querySelector('#wp-close').click(); return h; }));
    await plan(page, { woche: { montag: MO, aufgaben: [{ id: 'u2', text: 'Altklausur Biometrie', bereich: 'uni', tag: 'Do' }, { id: 's1', text: 'Gym', bereich: 'sport', tag: 'Fr' },
      { id: 's2', text: 'Laufen 10 km', bereich: 'sport', tag: 'Sa' }, { id: 'k1', text: 'Kons', bereich: 'uni', tag: 'Fr' }] } }); await kurz(page);
    a = (await gespeichert(page)).N.wp[MO].a;
    gleich('neuer Plan: erledigtes EBM bleibt, Fragebogen weg, Gym auf Fr, sein Laufen bleibt, Kons neu, Wäsche (unberührt, offen) weg',
      JSON.stringify(Object.keys(a).map(id => a[id] ? [id, a[id].x, a[id].t, a[id].c || 0] : [id, null])),
      JSON.stringify([['clu1', 'EBM', '2026-12-08', 1], ['clu2', 'Altklausur Biometrie', TK, 1], ['clp1', null], ['cls1', 'Gym', '2026-12-11', 1], ['cls2', 'Laufen', '2026-12-13', 2], ['clx', null], ['clk1', 'Kons', '2026-12-11', 1]]));
    const vorher = JSON.stringify((await gespeichert(page)).N.wp);
    await plan(page, { woche: { montag: '2026-11-30', aufgaben: [{ id: 'a', text: 'alt', tag: 'Mo' }] } });
    await plan(page, { woche: { montag: '2027-01-04', aufgaben: [{ id: 'a', text: 'zu weit', tag: 'Mo' }] } });
    await plan(page, { woche: { montag: MO, tage: { sport: ['Mo'] } } });
    await plan(page, { woche: { montag: '2026-12-08', aufgaben: [{ id: 'a', text: 'kein Montag', tag: 'Di' }] } });
    await plan(page, { woche: { montag: MO, aufgaben: [{ id: 'u2', text: 'Altklausur Biometrie', bereich: 'uni', tag: 'Do' }, { id: 's1', text: 'Gym', bereich: 'sport', tag: 'Fr' },
      { id: 's2', text: 'Laufen 10 km', bereich: 'sport', tag: 'Sa' }, { id: 'k1', text: 'Kons', bereich: 'uni', tag: 'Fr' }, { id: 'p1', text: 'Fragebogen', bereich: 'prom', tag: 'Mi' }] } });
    gleich('vergangene Woche, mehr als zwei voraus, altes Format, kein Montag, Weggefallenes mit alter id: nichts', JSON.stringify((await gespeichert(page)).N.wp), vorher);
    await plan(page, { wochen: [{ montag: NMO, aufgaben: [{ id: 'n1', text: 'Nächste', bereich: 'uni', tag: 'Mo' }] }] }); await kurz(page);
    p.ok('wochen als Liste: nächste Woche angelegt', ((await gespeichert(page)).N.wp[NMO] || { a: {} }).a.cln1.x === 'Nächste');
    await page.evaluate(() => window.TrackHuelle.info({ app: '3.8', server: { t: 0, s: 0 } }));
    await page.evaluate(() => window.TrackHuelle.lernplan({ verbunden: true, status: 404 }));
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    const h = await page.evaluate(() => JSON.parse(window.__post.filter(x => x.art === 'server').pop().docs['track-heute']));
    p.ok('track-heute: keine pflichten mehr, dafür wochenplan', !h.pflichten && !!h.wochenplan);
    const w = h.wochenplan;
    gleich('wochenplan: Stand und Aufgaben (id ohne cl)', JSON.stringify([w.montag, w.heute_prozent, w.woche_prozent, w.aufgaben.map(x => [x.id, x.bereich, x.tag, x.erledigt, !!x.von_claude, !!x.von_aaron_geaendert])]),
      JSON.stringify([MO, 0, 20, [['u1', 'uni', '2026-12-08', true, true, false], ['u2', 'uni', TK, false, true, false], ['s1', 'sport', '2026-12-11', false, true, false], ['k1', 'uni', '2026-12-11', false, true, false], ['s2', 'sport', '2026-12-13', false, true, true]]]));
    gleich('wochenplan: nächste Woche und Statistik', JSON.stringify([w.naechste_woche.montag, w.naechste_woche.aufgaben.length, w.statistik.ab, w.statistik.wochen, w.letzte_woche]), JSON.stringify([NMO, 1, '2026-12-14', 0, undefined]));
    p.ok('keine Fehler (Server)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 7b. track-heute: letzte Woche mit Ergebnis und dem, was nicht geschafft wurde */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: new Date(2026, 11, 15, 10, 0), skript: huelle, daten: mitPlan() });
    await page.evaluate(() => window.TrackHuelle.info({ app: '3.8', server: { t: 0, s: 0 } }));
    await page.evaluate(() => window.TrackHuelle.lernplan({ verbunden: true, status: 404 }));
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    const w = await page.evaluate(() => JSON.parse(window.__post.filter(x => x.art === 'server').pop().docs['track-heute']).wochenplan);
    gleich('letzte Woche (noch nicht abgeschlossen)', JSON.stringify(w.letzte_woche), JSON.stringify({ montag: MO, abgeschlossen: false,
      bereiche: { uni: { geschafft: false, erledigt: 1, geplant: 3, entfallen: 0 }, prom: { geschafft: false, erledigt: 0, geplant: 1, entfallen: 0 }, sport: { geschafft: false, erledigt: 0, geplant: 2, entfallen: 0 }, sonstiges: { geschafft: true, erledigt: 1, geplant: 1, entfallen: 0 } },
      nicht_geschafft: [{ text: 'Fragebogen', bereich: 'prom', tag: '2026-12-09' }, { text: 'Altklausur Biometrie', bereich: 'uni', tag: TK }, { text: 'Gym', bereich: 'sport', tag: TK }, { text: 'Klausur', bereich: 'uni', tag: '2026-12-11' }, { text: 'Laufen', bereich: 'sport', tag: '2026-12-12' }] }));
    p.ok('keine Fehler (letzte Woche)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 8. 320 px, hell: nichts ragt aus der Karte, die Leisten und Zeilen sind mindestens 44 px hoch */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: new Date(2026, 11, 13, 10, 0), breite: 320, hell: true, daten: mitPlan(Object.assign({}, A, { s9: { x: 'Ein sehr langer Name einer Aufgabe, der nicht passt', b: 'prom', t: '2026-12-13', o: 9 } })) });
    const r = await page.evaluate(() => { const k = document.querySelector('#v-heute .pf').getBoundingClientRect(); return [...document.querySelectorAll('#v-heute .pf .pf-r, #v-heute .pf .pf-ab')].map(b => { const x = b.getBoundingClientRect(); return x.left >= k.left - 0.5 && x.right <= k.right + 0.5 && x.height >= 44; }); });
    p.ok('Heute: Leisten und Zeile in der Karte, je 44 px', r.length === 3 && r.every(Boolean), JSON.stringify(r));
    await bereich(page, 'routinen'); await page.click('#r-subs [data-v="woche"]'); await kurz(page);
    p.ok('Planer: keine Zeile breiter als der Bildschirm, je mindestens 44 px', await page.evaluate(() => [...document.querySelectorAll('#n-main .wp-e')].every(li => li.getBoundingClientRect().right <= 320.5 && li.getBoundingClientRect().height >= 44)));
    await page.click('#n-main [data-wp="abschluss"]'); await kurz(page);
    p.ok('Abschluss: „entfällt“ passt neben langen Text', await page.evaluate(() => [...document.querySelectorAll('#fa-body .wp-z')].every(c => c.getBoundingClientRect().right <= 320.5)));
    p.ok('keine Fehler (320 px)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 9. Deadline im Blatt der Notiz (v237): Heute, Morgen, Datum, Ohne; Zeile mit Fähnchen; seit v261 zählt sie in keiner Leiste */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: leer({ notes: { e: { x: 'Irgendwann', c: 4, m: 4 } } }) });
    await bereich(page, 'routinen'); await page.click('#v-routinen [data-n="note"][data-id="e"]'); await kurz(page);
    const chips = () => page.evaluate(() => [...document.querySelectorAll('#n-dl .chip')].map(c => c.textContent + (c.getAttribute('aria-pressed') === 'true' ? '*' : '')).join(' '));
    gleich('Blatt: Deadline-Chips, keiner gewählt', await chips(), 'Heute Morgen Datum');
    await page.click('#n-dl [data-dl="2026-12-09"]'); await kurz(page);
    gleich('Heute gewählt', await chips(), 'Heute* Morgen Datum');
    p.ok('gleich gespeichert', (await gespeichert(page)).N.notes.e.d === '2026-12-09');
    await page.evaluate(() => { const i = document.querySelector('#n-d'); i.value = '2026-12-20'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await kurz(page);
    gleich('Datum gewählt: Chip zeigt den Tag kurz', await chips(), 'Heute Morgen So 20.12.*');
    p.ok('Datum gespeichert', (await gespeichert(page)).N.notes.e.d === '2026-12-20');
    await page.evaluate(() => { const i = document.querySelector('#n-d'); i.value = '2026-12-08'; i.dispatchEvent(new Event('change', { bubbles: true })); }); await kurz(page);
    await page.click('#n-done'); await kurz(page);
    p.ok('Zeile: überfällig in Rot mit Fähnchen', await page.evaluate(() => { const s = document.querySelector('#v-routinen .nrow small.dl'); return !!s && s.classList.contains('dl-alt') && !!s.querySelector('svg'); }));
    await bereich(page, 'routinen'); await page.click('#v-routinen [data-n="note"][data-id="e"]'); await kurz(page);
    await page.click('#n-dl .chip[aria-pressed="false"][data-dl="2026-12-09"]'); await kurz(page);
    await page.click('#n-dl .chip[aria-pressed="true"]'); await kurz(page);
    gleich('zweiter Tipp auf den gewählten Chip nimmt die Deadline weg', await chips(), 'Heute Morgen Datum');
    await page.click('#n-done'); await kurz(page);
    p.ok('ohne Deadline gespeichert, keine Fahne in der Zeile', !(await gespeichert(page)).N.notes.e.d && await page.evaluate(() => !document.querySelector('#v-routinen .nrow small.dl')));
    /* Neue Notiz: Deadline zuerst, Text danach; ohne Text wird nichts gespeichert */
    await page.evaluate(() => window.TrackHuelle.neu('notiz')); await kurz(page);
    await page.click('#n-dl [data-dl="2026-12-10"]'); await kurz(page);
    p.ok('Deadline ohne Text: noch nichts gespeichert', Object.keys((await gespeichert(page)).N.notes).length === 1);
    await page.fill('#n-text', 'Neu mit Frist'); await page.click('#n-done'); await kurz(page);
    p.ok('mit Text: Notiz mit Deadline morgen', Object.values((await gespeichert(page)).N.notes).some(x => x && x.x === 'Neu mit Frist' && x.d === '2026-12-10'));
    p.ok('Zeile: Morgen', await page.evaluate(() => [...document.querySelectorAll('#v-routinen .nrow small.dl')].some(s => s.textContent === 'Morgen' && !s.classList.contains('dl-alt') && !s.classList.contains('dl-h'))));
    p.ok('keine Fehler (Deadline)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 10. Kalender (v237): Hat iOS noch nie gefragt, fragt der Tipp auf die Wochenleiste von Heute; mit der Antwort öffnet sich der Kalender */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: Object.assign(leer(), { E: { kal: 0 } }) });
    await page.evaluate(() => window.TrackHuelle.info({ kalender: 'fehlt' })); await kurz(page);
    await page.click('#kalknopf'); await kurz(page);   // seit 18.12. das Kalender-Zeichen oben statt der Wochenleiste
    p.ok('Tipp fragt iOS (terminAn), Kalender noch zu', await page.evaluate(() => window.__post.some(m => m.art === 'terminAn') && !document.querySelector('#csheet').open));
    p.ok('Termine wieder eingeschaltet', (await gespeichert(page)).E.kal !== 0);
    await page.evaluate(() => window.TrackHuelle.termine({ recht: 'an', liste: [] })); await page.waitForTimeout(400);
    p.ok('mit der Erlaubnis öffnet sich der Kalender', await page.evaluate(() => document.querySelector('#csheet').open));
    p.ok('keine Fehler (Kalender)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 11. Kraft je kg (v242): Bank gleich stark (Einheiten 1.11., 20.11., 8.12. mit 100 × 5), Gewicht im Fenster bis 2.12. 80 kg (5.11.), bis 9.12. 78 kg (5.12.): +2,6 %.
     Dips (eigener Körper) ändern sich, zählen aber nicht. Woche: 9.12. gegen 2.12.; Monat und Kachel im Gym: 9.12. gegen 9.11. (Fenster ab 11.10.: Einheit 1.11., 80 kg). */
  {
    const daten = Object.assign(leer(), { W: { goal: null, goalFrom: null, entries: { '2026-11-05': 80, '2026-12-05': 78 } }, E: { kz: ['p', 'kjk'] },
      K: { ex: { b: { n: 'Bank' }, d: { n: 'Dips', bw: true } }, log: { '2026-11-01': { b: [[100, 5]] }, '2026-11-20': { b: [[100, 5]], d: [[0, 8]] }, '2026-12-08': { b: [[100, 5]], d: [[10, 10]] } }, meta: {}, plans: {} } });
    const { browser, page, fehler } = await oeffnen({ uhr: MI, daten });
    const zeile = () => page.evaluate(() => { const k = [...document.querySelectorAll('#v-heute .kv')].find(r => r.textContent.indexOf('Kraft je kg') >= 0); return k ? k.querySelector('b').textContent + ' # ' + k.querySelector('.delta').textContent : '(keine)'; });
    await page.click('[data-h="mode"][data-v="week"]'); await kurz(page);
    gleich('Woche: Kraft je kg', await zeile(), '+2,6 % # Kraft gleich · Gewicht −2,5 %');
    await page.click('[data-h="mode"][data-v="month"]'); await kurz(page);
    gleich('Monat: Kraft je kg', await zeile(), '+2,6 % # Kraft gleich · Gewicht −2,5 %');
    await bereich(page, 'training'); await kurz(page);
    gleich('Gym: Kachel „Kraft je kg“', await page.evaluate(() => { const f = [...document.querySelectorAll('#v-training .fig')].find(x => x.textContent.indexOf('Kraft je kg') >= 0); return f ? f.querySelector('b').textContent : '(keine)'; }), '+2,6 %');
    p.ok('Erklärung nennt eine Übung (ohne Dips)', /über 1 Übung/.test(await page.evaluate(() => document.querySelector('#info-k-kjk').textContent)));
    p.ok('keine Fehler (Kraft je kg)', !fehler.length, fehler.join());
    await browser.close();
  }

  p.ende();
});
