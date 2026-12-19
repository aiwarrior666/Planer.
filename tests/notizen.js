// Notizen im Planer: schnelle Aufnahme (Abhaken löscht), Suche, Rückgängig, Sicherung. Ordner gibt es seit v77 nicht mehr (eine Liste); alte Ordner bleiben nur gespeichert. Aufgaben gibt es seit v74 nicht mehr: Geprüft wird, dass nichts mehr von ihnen zu sehen ist und Gespeichertes erhalten bleibt.
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, wischen } = require('./lib');
const { beispiel, alsSicherung } = require('./daten');

lauf(async () => {
  const P = pruefer('Notizen'), { browser, page, fehler } = await oeffnen();
  const sub = v => page.click('#r-subs [data-v="' + v + '"]');
  const kurz = () => page.waitForTimeout(200);
  const liste = () => text(page, '#n-main');
  const aufgaben = async () => Object.values((await gespeichert(page)).N.tasks).filter(Boolean);
  const notizen = async () => Object.values((await gespeichert(page)).N.notes).filter(Boolean);
  // --- Aufgaben (seit v74) und Routinen (seit v75) sind ausgebaut: Der Planer hat vier Teile (seit v261 mit Woche) und öffnet mit den Notizen ---
  await bereich(page, 'routinen');
  P.ok('Planer hat vier Teile, gewählt ist „Notizen“', (await page.$$eval('#r-subs button', l => l.map(b => b.textContent + (b.getAttribute('aria-pressed') === 'true' ? '*' : '')).join())) === 'Notizen*,Woche,Arbeit,Uni');

  // --- Notizen: schnelle Aufnahme. Nur ein Textfeld, jede Notiz mit Kreis, Abhaken löscht sie ---
  const roh = () => page.evaluate(() => localStorage.getItem('takt.v1'));
  const z = q => page.evaluate(s => document.querySelectorAll(s).length, q);
  const hinweis = () => page.evaluate(() => { const t = document.querySelector('#toast'); return t.hidden || !t.getClientRects().length ? '' : t.innerText.replace(/\s+/g, ' ').trim(); });
  const sichtbar = async (...ids) => { for (const id of ids) if (!(await page.isVisible(id))) return false; return true; };
  await bereich(page, 'routinen'); await sub('note');
  P.enthaelt('leerer Zustand', await liste(), ['Noch keine Notiz']);
  await page.click('#v-routinen [data-n="newnote"]');
  P.ok('Plus im Planer: nur das Textfeld, der Cursor steht sofort darin', (await page.evaluate(() => document.activeElement.id)) === 'n-text' && !(await page.$('#n-folder-fld')) && !(await page.isVisible('#n-del')) && !(await page.isVisible('#n-task')));
  await page.keyboard.type('Bib-Ausweis verlängern'); await page.keyboard.press('Enter'); await kurz();
  P.ok('Enter legt die Notiz an; das Blatt bleibt offen, leer und bereit für die nächste', (await page.evaluate(() => document.querySelector('#nsheet').open && document.activeElement.id === 'n-text' && document.querySelector('#n-text').value === '')) && (await notizen()).length === 1 && (await notizen())[0].x === 'Bib-Ausweis verlängern', JSON.stringify(await notizen()));
  P.ok('die Notiz steht schon dahinter im Planer', (await text(page, '#n-main')).includes('Bib-Ausweis verlängern'));
  await page.keyboard.type('Zweite gleich hinterher'); await page.keyboard.press('Enter'); await kurz();
  P.ok('die nächste Notiz ist eine eigene', (await notizen()).length === 2 && (await notizen()).some(n => n.x === 'Zweite gleich hinterher'));
  await page.keyboard.press('Enter'); await kurz();
  P.ok('Enter im leeren Feld schließt das Blatt', !(await page.evaluate(() => document.querySelector('#nsheet').open)) && (await notizen()).length === 2);
  await page.click('#n-main .nrow:has-text("Zweite gleich hinterher") .tk'); await kurz();
  P.ok('sie steht im Planer, mit Kreis zum Abhaken; auf Heute stehen keine Notizen (seit v132)', (await z('#n-main .nrow')) === 1 && !!(await page.$('#n-main .nrow:has-text("Bib-Ausweis verlängern") .tk')) && !(await page.$('#v-heute .nrow')));
  await page.click('#v-routinen [data-n="newnote"]'); await page.click('#n-done'); await kurz();
  P.ok('leere Notiz wird nicht angelegt', (await notizen()).length === 1);
  await page.click('#v-routinen [data-n="newnote"]'); await page.keyboard.type('Paket abholen'); await page.evaluate(() => document.querySelector('#nsheet').close()); await kurz();
  P.ok('auch beim bloßen Schließen ist die Notiz gespeichert', (await notizen()).some(n => n.x === 'Paket abholen'));

  // Abhaken löscht, „Rückgängig“ holt zurück
  const vorN = await roh();
  await page.click('#n-main .nrow:has-text("Paket abholen") .tk'); await kurz();
  P.ok('Abhaken löscht die Notiz', (await notizen()).length === 1 && !(await text(page, '#n-main')).includes('Paket abholen'));
  P.ok('Hinweis „Gelöscht · Rückgängig“ erscheint', (await hinweis()) === 'Gelöscht Rückgängig', await hinweis());
  await page.click('#toast button'); await kurz();
  P.ok('Rückgängig holt sie zurück', (await roh()) === vorN);

  // Im Bereich: älteste zuerst (seit v133); vorhandene Notiz ändern. Das Blatt hat nur den Text, „Fertig“ und „Notiz löschen“ (Ordner seit v77 weg, „Als Aufgabe“ seit v74)
  await bereich(page, 'routinen');
  const l2 = await liste();
  P.ok('Bereich Notizen: beide, die älteste oben, die neue unten', l2.includes('Paket abholen') && l2.indexOf('Bib-Ausweis verlängern') < l2.indexOf('Paket abholen'), l2);
  P.ok('bei wenigen Notizen gibt es kein Suchfeld und keine Reihe mit Ordnern', !(await page.$('#n-q')) && !(await page.$('#n-main .chips')) && !(await page.$('#n-main [data-n="folder"]')));
  await page.click('#n-main [data-n="note"]:has-text("Paket abholen")');
  P.ok('vorhandene Notiz: Löschen ist da; Ordner und „Als Aufgabe“ gibt es nicht', (await sichtbar('#n-text', '#n-done', '#n-del')) && !(await page.$('#n-folder-fld')) && !(await page.$('#nsheet .chips')) && !(await page.$('#n-task')));
  await page.fill('#n-text', 'Paket bei der Post abholen'); await page.click('#n-done'); await kurz();
  P.ok('Text geändert, weiter zwei Notizen', (await notizen()).length === 2 && (await notizen()).some(n => n.x === 'Paket bei der Post abholen'));
  const lf = await liste();
  P.ok('Ändern verschiebt nichts: die geänderte bleibt unten (v133)', lf.indexOf('Bib-Ausweis verlängern') < lf.indexOf('Paket bei der Post abholen'), lf);
  P.enthaelt('Zeile nennt nur den Tag', await liste(), ['Paket bei der Post abholen Heute']);
  await page.click('#n-main [data-n="note"]:has-text("Bib-Ausweis")'); await page.fill('#n-text', '   '); await page.click('#n-done'); await kurz();
  P.ok('geleerte Notiz ist weg', (await notizen()).length === 1);
  await page.click('#v-routinen [data-n="newnote"]'); await page.keyboard.type('<b>Fett</b>'); await page.keyboard.press('Enter'); await page.click('#n-done'); await kurz();
  P.ok('Plus im Bereich legt eine Notiz an; Sonderzeichen bleiben Text', (await liste()).includes('<b>Fett</b>') && !(await page.$('#n-main b:has-text("Fett")')));

  // Altbestand aus v49/v50: Titel wird erste Zeile, jede offene Zeile zum Abhaken eine eigene Notiz, erledigte Zeilen fallen weg
  await page.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1'));
    o.N.notes.alt = { t: 'Besprechung', x: 'Kapitel 2 kürzen.', f: 'prom', pin: true, c: 5, m: 6, items: [{ t: 'Erledigter Punkt', d: true }, { t: 'Offener Punkt', d: false }] };
    localStorage.setItem('takt.v1', JSON.stringify(o)); });
  await page.reload(); await page.waitForTimeout(300); await bereich(page, 'routinen'); await sub('note');
  const l3 = await liste();
  P.ok('alte Notiz mit Titel und Zeilen wird übernommen', l3.includes('Besprechung Kapitel 2 kürzen.') && l3.includes('Offener Punkt') && !l3.includes('Erledigter Punkt'), l3);
  await page.click('#n-main .nrow:has-text("Offener Punkt") .tk'); await kurz();
  P.ok('danach ist alles im neuen Aufbau gespeichert', (await notizen()).every(n => typeof n.x === 'string' && !('t' in n) && !('items' in n) && !('pin' in n)) && (await notizen()).length === 3, JSON.stringify(await notizen()));

  // --- Bestand: Neuladen ändert nichts; der Ordner der alten Notiz (f: 'prom') bleibt gespeichert, auch wenn er nirgends mehr steht ---
  const stand = await gespeichert(page);
  await page.reload(); await page.waitForTimeout(300);
  P.ok('nach dem Neuladen unverändert', JSON.stringify((await gespeichert(page)).N) === JSON.stringify(stand.N));
  P.ok('alter Ordner bleibt an der Notiz gespeichert, zu sehen ist er nicht', Object.values(stand.N.notes).some(n => n && n.x.startsWith('Besprechung') && n.f === 'prom') && !(await liste()).includes('Promotion'), await liste());

  // --- Sicherung mit eigenem Ordner, dessen Kennung Anführungszeichen und HTML trägt: Die Notiz kommt an, nichts wird eingeschleust (Ordner werden nirgends mehr gezeichnet), gespeichert bleibt alles ---
  const fid = '"><b id="inj">';
  await page.setInputFiles('#bk-file', { name: 'fremd.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, N: { folders: { [fid]: { n: 'Fremd' } }, tasks: {}, notes: { fremd: { x: 'Notiz im fremden Ordner', f: fid, c: 7, m: 8 } } } })) });
  await page.waitForTimeout(400); await bereich(page, 'routinen'); await sub('note');
  P.ok('Notiz aus der Sicherung steht in der einen Liste, nichts eingeschleust, kein Ordner zu sehen', (await liste()).includes('Notiz im fremden Ordner') && (await liste()).includes('Besprechung') && !(await page.$('#inj')) && !(await liste()).includes('Fremd'), await liste());
  await page.click('#n-main [data-n="note"]:has-text("Notiz im fremden Ordner")'); await page.fill('#n-text', 'Notiz im fremden Ordner, geändert'); await page.click('#n-done'); await kurz();
  const nachF = (await gespeichert(page)).N;
  P.ok('nach dem Ändern trägt die Notiz ihren Ordner weiter, und der Ordner selbst steht noch im Speicher', Object.values(nachF.notes).some(n => n && n.x === 'Notiz im fremden Ordner, geändert' && n.f === fid) && !!nachF.folders[fid] && !(await page.$('#inj')));

  await page.click('#v-routinen [data-n="newnote"]'); await page.fill('#n-text', 'Kurs');
  await page.click('#n-dl button'); await page.click('#n-k [data-nk="uni"]');
  await page.keyboard.press('Enter'); await kurz();
  P.ok('Datum und Uni gehören nur zur ersten Notiz', (await notizen()).some(n => n.x === 'Kurs' && n.d && n.k === 'uni') && !(await page.$('#nsheet [aria-pressed="true"]')));
  await page.click('#n-done'); await kurz();

  await browser.close();

  // Sicherung einlesen bringt die Notizen mit. Aufgaben aus einer alten Sicherung werden mitgespeichert, aber nirgends gezeigt
  const d = beispiel(), b = await oeffnen();
  await b.page.setInputFiles('#bk-file', { name: 'sicherung.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(alsSicherung(d))) });
  await b.page.waitForTimeout(500);
  const nach = (await gespeichert(b.page)).N || { tasks: {}, notes: {} };
  P.ok('Sicherung einlesen bringt Notizen mit und behält alte Aufgaben im Speicher', Object.keys(nach.tasks).length === Object.keys(d.N.tasks).length && Object.keys(nach.notes).length === Object.keys(d.N.notes).length, Object.keys(nach.tasks).length + ' Aufgaben, ' + Object.keys(nach.notes).length + ' Notizen');
  // --- Heute: Notizen stehen ganz oben; Routinen und Aufgaben stehen dort nicht mehr, auch wenn welche gespeichert sind (die Beispieldaten haben drei Routinen) ---
  await bereich(b.page, 'heute');
  const lagen = await b.page.evaluate(() => { const o = {}; document.querySelectorAll('#v-heute .sec').forEach(h => { o[h.firstChild.textContent.trim()] = Math.round(h.getBoundingClientRect().top); }); return o; });
  P.ok('auf Heute gibt es seit v132 keinen Abschnitt „Notizen“ und weder „Routinen“ noch „Aufgaben“', !('Notizen' in lagen) && !('Routinen' in lagen) && !('Aufgaben' in lagen) && !(await b.page.$('#v-heute .rows .row')) && !(await b.page.$('#v-heute [data-n="tog"]')), JSON.stringify(lagen));
  await bereich(b.page, 'routinen');

  const q = b.page, warte = () => q.waitForTimeout(200);

  // --- Suche in den Notizen (das Feld erscheint ab sechs Notizen) ---
  await q.click('#r-subs [data-v="note"]'); await warte();
  const treffer = () => text(q, '#n-list');
  await q.click('#n-q'); await q.keyboard.type('müller');
  P.ok('Suche: nur die passende Notiz', (await treffer()).includes('Vergleich mit Müller 2021') && !(await treffer()).includes('Gliederung'), await treffer());
  P.ok('beim Tippen bleibt der Cursor im Suchfeld', (await q.evaluate(() => document.activeElement.id)) === 'n-q');
  await q.fill('#n-q', 'gibtesnicht');
  P.enthaelt('kein Treffer', await treffer(), ['Keine Notiz gefunden.']);
  await q.fill('#n-q', '');
  P.ok('leeres Suchfeld zeigt wieder alle sieben', (await q.$$eval('#n-list [data-n="note"]', a => a.length)) === 7);
  await q.click('#n-list .nrow:has-text("Druckerpapier") .tk'); await warte();
  P.ok('Abhaken in der Liste löscht die Notiz', (await q.$$eval('#n-list [data-n="note"]', a => a.length)) === 6);
  // Nach diesem Speichern stehen die alten Aufgaben noch alle im Speicher (und damit in jeder Sicherung): Es geht nichts verloren.
  P.ok('gespeicherte Aufgaben bleiben beim Speichern erhalten', Object.values((await gespeichert(q)).N.tasks).filter(Boolean).length === Object.values(d.N.tasks).filter(Boolean).length && Object.values(d.N.tasks).filter(Boolean).length > 0);
  // Dasselbe für die Routinen (seit v75 ausgebaut): Die drei Routinen der Beispieldaten und jeder Eintrag ihres Protokolls stehen nach dem Speichern noch da, ein Timer läuft nicht mehr.
  const gs = await gespeichert(q), tage = o => Object.values(o || {}).reduce((n, y) => n + Object.values(y).reduce((m, t) => m + Object.keys(t).length, 0), 0);   // Einträge im Protokoll (Routine × Tag); ein Tag ohne Eintrag zählt nicht
  P.ok('gespeicherte Routinen und ihr Protokoll bleiben beim Speichern erhalten', gs.S.routines.length === 3 && d.S.routines.length === 3 && tage(gs.LY) === tage(d.LY) && tage(d.LY) > 0 && gs.S.running === null, gs.S.routines.length + ' Routinen, ' + tage(gs.LY) + ' von ' + tage(d.LY) + ' Einträgen');
  await bereich(q, 'heute'); await q.click('#v-heute [data-h="mode"][data-v="week"]'); await warte();
  P.ok('Woche auf Heute: keine Zeile „Routinen“, kein Zusammenhang mit Routinen', !(await text(q, '#v-heute')).includes('Routinen'), await text(q, '#v-heute'));
  await q.click('#v-heute [data-h="mode"][data-v="day"]'); await q.click('#kalknopf'); await warte();
  P.ok('Kalender „Übersicht“: keine Routinen, keine Legende', !(await text(q, '#csheet')).includes('Routinen') && !(await q.$('#cs-leg')), await text(q, '#csheet'));
  await q.evaluate(() => document.querySelector('#csheet').close());
  /* Wischen (v175): Eine Notiz kurz nach rechts gezogen federt zurück und bleibt; weit genug gezogen ist sie abgehakt, wie mit dem Kreis, und „Rückgängig“ holt sie zurück */
  await bereich(b.page, 'routinen'); await b.page.click('#r-subs [data-v="note"]'); await b.page.waitForTimeout(200);
  const zahlN = () => b.page.$$eval('#n-list .nrow', l => l.length), mitte = async () => { const r = await b.page.$eval('#n-list .nrow', li => { const q = li.getBoundingClientRect(); return [q.left + 40, q.top + q.height / 2]; }); return r; };
  const n0 = await zahlN(), [wx, wy] = await mitte();
  await wischen(b.ctx, b.page, wx, wy, wx + 60, wy + 4, 300);
  const n1 = await zahlN(), zurueck = await b.page.$eval('#n-list .nrow', li => !li.style.transform && !li.classList.contains('wischt'));
  await wischen(b.ctx, b.page, wx, wy, wx + 220, wy + 4, 200); await b.page.waitForTimeout(400);
  const n2 = await zahlN(), toast = await text(b.page, '.toast');
  P.ok('Notiz wischen (v175): kurz federt zurück, weit hakt ab mit „Rückgängig“', n1 === n0 && zurueck && n2 === n0 - 1 && toast.includes('Rückgängig'), [n0, n1, zurueck, n2, toast].join(' | '));
  await b.page.click('.toast button'); await b.page.waitForTimeout(400);
  P.ok('… „Rückgängig“ bringt die Notiz zurück', (await zahlN()) === n0);
  await b.browser.close();

  // --- Lange Liste (v235): Nach dem Anlegen scrollt der Planer zur neuen Notiz, die sonst unter dem Rand läge. Ändern einer vorhandenen scrollt nicht. ---
  const notes = {};
  for (let i = 0; i < 30; i++) notes['n' + i] = { x: 'Alte Notiz ' + (i + 1), f: '', c: 1700000000000 + i * 1000, m: 1700000000000 + i * 1000 };
  // Sichtbar heißt: zwischen Kopf und schwebender Tab-Leiste, nicht nur im Fenster (sonst bestünde auch block:'nearest', der die Notiz unter der Leiste lässt).
  const langeListe = async o => {
    const s = await oeffnen(Object.assign({ daten: { S: { routines: [], running: null }, LY: {}, N: { folders: {}, tasks: {}, notes } } }, o)), sp = s.page;
    await bereich(sp, 'routinen'); await sp.click('#r-subs [data-v="note"]'); await sp.waitForTimeout(200);
    s.oben = n => sp.evaluate(n => { const s = document.querySelector('#scroll'); if (s) s.scrollTop = n; else window.scrollTo(0, n); }, n || 0);
    s.imBild = t => sp.evaluate(t => {
      const b = [...document.querySelectorAll('#n-list [data-n="note"]')].find(x => x.textContent.includes(t)); if (!b) return 'fehlt';
      const r = b.getBoundingClientRect(), kopf = document.querySelector('header.top'), leiste = document.querySelector('.tabs-in');
      const oben = Math.max(0, kopf ? kopf.getBoundingClientRect().bottom : 0), unten = leiste ? leiste.getBoundingClientRect().top : innerHeight;
      return r.top >= oben && r.bottom <= unten;
    }, t);
    s.stelle = () => sp.evaluate(() => { const s = document.querySelector('#scroll'); return (s ? s.scrollTop : 0) + scrollY; });
    s.anlegen = async t => { await sp.click('#v-routinen [data-n="newnote"]'); await sp.keyboard.type(t); await sp.keyboard.press('Enter'); await sp.keyboard.press('Enter'); };
    return s;
  };
  const s = await langeListe(), sp = s.page;
  await s.oben();
  P.ok('Vorbedingung: die letzte Notiz liegt unter der Tab-Leiste', (await s.imBild('Alte Notiz 30')) === false);
  await s.anlegen('Ganz neue Notiz'); await sp.waitForTimeout(300);
  P.ok('nach dem Anlegen steht die neue Notiz (unten) über der Tab-Leiste', (await s.imBild('Ganz neue Notiz')) === true, String(await s.imBild('Ganz neue Notiz')));
  // Ändern mitten in der Liste: von 600 aus, ohne dass Playwright selbst zur Zeile scrollt (oben bei 0 bewegte auch falscher Code nichts)
  await s.oben(600); const vorher = await s.stelle();
  await sp.evaluate(() => [...document.querySelectorAll('#n-list [data-n="note"]')].find(x => x.textContent.includes('Alte Notiz 20')).click()); await sp.waitForTimeout(200);
  await sp.fill('#n-text', 'Alte Notiz 20 geändert'); await sp.click('#n-done'); await sp.waitForTimeout(300);
  P.ok('Ändern einer vorhandenen Notiz scrollt nicht', vorher > 0 && (await s.stelle()) === vorher, vorher + ' → ' + (await s.stelle()));
  await s.browser.close();
  // Mit Bewegung (wie am iPhone): Blatt schließt mit Verzögerung, dann weiches Scrollen
  const m = await langeListe({ bewegung: true });
  await m.oben(); await m.anlegen('Neue Notiz mit Bewegung'); await m.page.waitForTimeout(1500);
  P.ok('mit Bewegung steht die neue Notiz danach über der Tab-Leiste', (await m.imBild('Neue Notiz mit Bewegung')) === true, String(await m.imBild('Neue Notiz mit Bewegung')));
  await m.browser.close();

  // --- Erinnerung an die Sicherung: Ohne Sicherung zählt der älteste Eintrag, auch wenn es nur Notizen gibt (Tag des Anlegens). Aufgaben zählen nicht mehr: Sie sind nicht zu sehen. ---
  const mittag = n => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.getTime(); };
  const e = await oeffnen(), erinnerung = () => text(e.page, '#v-heute .remind[data-h="export"]');
  const nur = async N => { await e.page.evaluate(n => localStorage.setItem('takt.v1', JSON.stringify({ S: { routines: [], running: null }, LY: {}, N: n })), N); await e.page.reload(); await e.page.waitForTimeout(300); };
  // eine Notiz von vor 6 Tagen: noch keine 7 Tage alt
  await nur({ folders: {}, tasks: {}, notes: { a: { x: 'Sechs Tage alt', f: '', c: mittag(6), m: mittag(6) } } });
  P.ok('nur eine Notiz, 6 Tage alt: noch keine Erinnerung', (await erinnerung()) === '', await erinnerung());
  // eine Notiz von vor 7 Tagen: fällig
  await nur({ folders: {}, tasks: {}, notes: { a: { x: 'Sieben Tage alt', f: '', c: mittag(7), m: mittag(1) } } });
  P.enthaelt('nur eine Notiz, 7 Tage alt: Erinnerung', await erinnerung(), ['Noch keine Sicherung gespeichert', 'Jetzt sichern']);
  // eine Aufgabe, vor 9 Tagen angelegt und gestern erledigt: keine Erinnerung, die App wirkt leer
  await nur({ folders: {}, notes: {}, tasks: { a: { t: 'Neun Tage alt', f: '', d: null, done: mittag(1), c: mittag(9), n: '' } } });
  P.ok('nur eine alte Aufgabe im Speicher: keine Erinnerung', (await erinnerung()) === '', await erinnerung());
  await e.browser.close();
  await P.ende(null, fehler.concat(b.fehler, s.fehler, m.fehler, e.fehler));
});
