// Leerer Start (Nacht 12./13.12., P9): Willkommensgruß auf einem wirklich leeren Gerät, Blatt „Einrichten“, leere Seiten Gym und Finanzen, Teile des Planers ein/aus.
// (1) Gruß nur ohne Daten, ohne takt.v1.kaputt, ohne takt.backup, nie in ?gym; kein Blatt von selbst, kein takt.v1 beim Ansehen; (2) Einrichten: Bereich aus ⇒ E.weg, der letzte bleibt an,
// Über dich ⇒ E.geb/E.sex, „Plan erstellen“ ⇒ Generator, danach „Dein Plan“, „Selbst anlegen“ ⇒ Blatt Einheit, „Sicherung“ ⇒ Einstellungen, ohne Wahl schließen ⇒ kein takt.v1;
// (3) Gym leer (Plan erstellen, Selbst anlegen), Finanzen leer (ein Knopf, leise Zeile), Heute leer ohne „0 %“; (4) Planer-Teile: Arbeit aus fehlt im Umschalter und auf Heute,
// Daten bleiben, wieder an ⇒ da; Woche aus ⇒ keine Leisten auf Heute; ein Teil ⇒ kein Umschalter; E.pAus übersteht Neuladen und Einlesen, alte Daten laden tief gleich; 320 px.
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, tag, einstSeite, blaetterZu, APP } = require('./lib');

const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const offen = p => p.evaluate(() => [...document.querySelectorAll('dialog[open]')].map(d => d.id).join(','));
const roh = p => p.evaluate(() => localStorage.getItem('takt.v1'));
const gruss = p => p.evaluate(() => !!document.querySelector('#v-heute .empty.willk [data-h="ein"]'));
/* Montag der laufenden Woche wie wpMo() */
const montag = () => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - (d.getDay() + 6) % 7); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
/* Planer mit Arbeit (heute), Uni (heute) und einer offenen Aufgabe heute im Wochenplan */
function planer() {
  const mo = montag(), wp = {}; wp[mo] = { a: { w1: { x: 'Kapitel lesen', b: 'uni', t: tag(0), o: 1 } } };
  return { S: { routines: [], running: null }, LY: {}, N: { notes: { n1: { x: 'Notiz eins', f: '', c: Date.now(), m: Date.now() } }, work: { e: { a1: { d: tag(0), a: 480, b: 960, p: 30, r: 1500 } }, got: {} }, uni: { e: { u1: { d: tag(0), f: 'kons', p: 3, n: '' } } }, wp } };
}

lauf(async () => {
  const P = pruefer('Leerer Start (P9)');
  const alle = [];

  /* ---------- 1. Gruß nur auf einem wirklich leeren Gerät ---------- */
  const { browser, page: p, fehler } = await oeffnen();
  alle.push(fehler);
  P.ok('1 leere App: Gruß „Willkommen“ mit „Einrichten“ auf Heute', await gruss(p) && (await text(p, '#v-heute .empty h2')) === 'Willkommen', await text(p, '#v-heute'));
  P.ok('1 kein Blatt öffnet von selbst', (await offen(p)) === '', await offen(p));
  P.ok('1 Ansehen legt kein takt.v1 an', (await roh(p)) === null);
  P.ok('3 Heute leer: kein Fortschritt und kein „0 %“ über dem Gruß', !(await p.$('#v-heute .pf')) && !(await text(p, '#v-heute')).includes('0 %'));
  await p.evaluate(() => localStorage.setItem('takt.v1.kaputt', '{kaputt')); await p.reload(); await p.waitForTimeout(250);
  P.ok('1 mit takt.v1.kaputt: kein Gruß, der Empfang wie bisher', !(await gruss(p)) && (await text(p, '#v-heute .empty h2')) === 'Dein Tag auf einen Blick');
  await p.evaluate(() => { localStorage.removeItem('takt.v1.kaputt'); localStorage.setItem('takt.backup', String(Date.now() - 864e5)); }); await p.reload(); await p.waitForTimeout(250);
  P.ok('1 mit takt.backup: kein Gruß', !(await gruss(p)) && !!(await p.$('#v-heute .empty')));
  await p.evaluate(() => localStorage.removeItem('takt.backup')); await p.reload(); await p.waitForTimeout(250);
  P.ok('1 beides weg: Gruß wieder da', await gruss(p));

  /* Nur Aufgaben im Wochenplan sind Daten (hatDaten zählt N.wp): kein Gruß unter der Aufgabe. Mit nachgestellter Hülle: der Stand fürs Widget trägt die Linie (pf),
     Woche aus ⇒ pf null (keine Linie im Widget), ohne Seitenfehler */
  { const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
    const wp = {}; wp[montag()] = { a: { w1: { x: 'Kapitel lesen', b: '', t: tag(0), o: 1 } } };
    const w = await oeffnen({ skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, N: { notes: {}, wp } } }); alle.push(w.fehler);
    await w.page.waitForTimeout(500);
    P.ok('1 nur eine Aufgabe im Wochenplan: kein Gruß, die Aufgabe steht da', !(await gruss(w.page)) && !(await w.page.$('#v-heute .empty')) && (await text(w.page, '#v-heute [data-h="zuwoche"]')).includes('Kapitel lesen'));
    const pf = () => w.page.evaluate(() => { const s = window.__post.filter(o => o.art === 'stand'); return s.length ? s[s.length - 1].pf : 'kein Stand'; });
    { const x = await pf(); P.ok('4 Widget: Woche an ⇒ Stand mit Linie (pf)', !!x && typeof x === 'object' && Array.isArray(x.l), JSON.stringify(x)); }
    await einstSeite(w.page, 'planer'); await w.page.click('#es-pteil [data-v="woche"]'); await w.page.waitForTimeout(700); await blaetterZu(w.page);
    { const x = await pf(); P.ok('4 Widget: Woche aus ⇒ pf null', x === null, JSON.stringify(x)); }
    await w.browser.close(); }

  /* ---------- 2. Blatt „Einrichten“ ---------- */
  await p.click('#v-heute [data-h="ein"]'); await p.waitForTimeout(150);
  P.ok('2 „Einrichten“ öffnet das Blatt mit Bereichen, Über dich, Gym und Sicherung', (await offen(p)) === 'einsheet' && (await text(p, '#einsheet h2.sec')).replace(/\s/g, '') === 'Bereiche|Überdich|Gym', await text(p, '#einsheet h2.sec'));
  P.ok('2 je Bereich ein Schalter mit einer Zeile, was darin steckt', (await p.$$('#ein-ber .sch')).length === 6 && (await text(p, '#ein-ber')).includes('Notizen, Woche, Arbeit, Uni'));
  P.ok('2 Geschlecht ohne Vorwahl', (await p.$$('#einsheet [data-ei="sex"][aria-pressed="true"]')).length === 0);
  await p.click('#ein-close'); await p.waitForTimeout(250);
  P.ok('2 ohne Wahl schließen: kein takt.v1', (await roh(p)) === null && (await offen(p)) === '');
  await p.click('#v-heute [data-h="ein"]'); await p.waitForTimeout(150);
  await p.click('#ein-ber [data-v="cardio"]'); await p.waitForTimeout(150);
  { const e = (await gespeichert(p)).E || {}; P.ok('2 Cardio aus ⇒ E.weg.cardio, Leiste heißt „Gym“', e.weg && e.weg.cardio === 1 && (await text(p, '.tab[data-view="training"]')).includes('Gym'), JSON.stringify(e)); }
  await p.click('#ein-ber [data-v="haushalt"]'); await p.waitForTimeout(150);
  P.ok('2 Finanzen aus ⇒ fehlt in der Leiste', await p.evaluate(() => document.querySelector('.tab[data-view="haushalt"]').hidden));
  for (const v of ['heute', 'routinen', 'gewicht']) { await p.click('#ein-ber [data-v="' + v + '"]'); await p.waitForTimeout(120); }
  P.ok('2 der letzte eingeschaltete Bereich (Gym) ist gesperrt', await p.evaluate(() => document.querySelector('#ein-ber [data-v="kraft"]').disabled));
  P.ok('2 ohne Gesundheit und Cardio fehlt „Über dich“', !(await p.$('#ein-geb')));
  P.ok('2 das Blatt bleibt offen, auch wenn Heute aus ist', (await offen(p)) === 'einsheet');
  for (const v of ['heute', 'routinen', 'gewicht', 'haushalt', 'cardio']) { await p.click('#ein-ber [data-v="' + v + '"]'); await p.waitForTimeout(120); }
  { const e = (await gespeichert(p)).E || {}; P.ok('2 alle wieder an ⇒ E.weg leer', !e.weg || !Object.keys(e.weg).length, JSON.stringify(e)); }
  await p.fill('#ein-geb', '1990-05-04'); await p.dispatchEvent('#ein-geb', 'change'); await p.click('#einsheet [data-ei="sex"][data-v="w"]'); await p.waitForTimeout(100);
  { const e = (await gespeichert(p)).E; P.ok('2 Über dich ⇒ E.geb und E.sex', e.geb === '1990-05-04' && e.sex === 'w', JSON.stringify(e)); }
  await p.click('#einsheet [data-ei="gen"]'); await p.waitForTimeout(200);
  P.ok('2 „Plan erstellen“ öffnet den Generator über dem Blatt', (await offen(p)).split(',').sort().join() === 'einsheet,gsheet', await offen(p));
  await p.click('#g-los'); await p.waitForTimeout(200); await p.click('#g-ok'); await p.waitForTimeout(400);
  P.ok('2 nach „Übernehmen“: Generator zu, im Blatt „Dein Plan“ mit der Zahl der Einheiten', (await offen(p)) === 'einsheet' && /Dein Plan\s*\d+ Einheiten/.test(await text(p, '#ein-gym')), await text(p, '#ein-gym'));
  await p.click('#einsheet [data-ei="plan"]'); await p.waitForTimeout(200);
  P.ok('2 „Dein Plan“ öffnet das Blatt Plan', (await offen(p)).includes('osheet'));
  await blaetterZu(p); await bereich(p, 'heute'); await p.waitForTimeout(150);
  P.ok('2 Pläne allein sind keine Daten: der Gruß bleibt', await gruss(p));
  await p.click('#v-heute [data-h="ein"]'); await p.waitForTimeout(150); await p.click('#einsheet [data-ei="sich"]'); await p.waitForTimeout(200);
  P.ok('2 „Sicherung“ führt zur ersten Seite der Einstellungen (Sicherung oben)', (await offen(p)) === 'esheet' && (await p.evaluate(() => document.querySelector('#es-body').dataset.seite)) === '' && (await text(p, '#es-body h2.sec')).startsWith('Sicherung'));
  await browser.close();

  /* Selbst anlegen und ?gym */
  const b2 = await oeffnen(); alle.push(b2.fehler);
  await b2.page.click('#v-heute [data-h="ein"]'); await b2.page.waitForTimeout(150); await b2.page.click('#einsheet [data-ei="selbst"]'); await b2.page.waitForTimeout(200);
  P.ok('2 „Selbst anlegen“ öffnet das Blatt Einheit', (await offen(b2.page)).includes('psheet'), await offen(b2.page));
  await blaetterZu(b2.page);
  /* ---------- 3. Gym und Finanzen leer ---------- */
  await bereich(b2.page, 'training'); await b2.page.waitForTimeout(150);
  P.ok('3 Gym leer: Hauptknopf „Plan erstellen“, leise „Selbst anlegen“', (await text(b2.page, '#v-training .empty .primary')) === 'Plan erstellen' && (await text(b2.page, '#v-training .empty .ghost')) === 'Selbst anlegen');
  await b2.page.click('#v-training .empty [data-k="gen"]'); await b2.page.waitForTimeout(200);
  P.ok('3 „Plan erstellen“ öffnet den Generator', (await offen(b2.page)) === 'gsheet');
  await blaetterZu(b2.page); await b2.page.click('#v-training .empty [data-k="plan"]'); await b2.page.waitForTimeout(200);
  P.ok('3 „Selbst anlegen“ öffnet das Blatt Einheit', (await offen(b2.page)) === 'psheet');
  await blaetterZu(b2.page);
  await bereich(b2.page, 'haushalt'); await b2.page.waitForTimeout(150);
  P.ok('3 Finanzen leer: genau ein Knopf „Ausgabe eintragen“, keine Fixkosten-Knöpfe', (await b2.page.$$('#v-haushalt .empty button')).length === 1 && (await text(b2.page, '#v-haushalt .empty .primary')) === 'Ausgabe eintragen' && !(await b2.page.$('#v-haushalt [data-m="newfix"], #v-haushalt [data-m="newin"]')));
  P.ok('3 Finanzen leer: leise Zeile zu festen Kosten und Budget', (await text(b2.page, '#v-haushalt .e-leise')).includes('Feste Kosten und Budget'));
  await b2.page.click('#v-haushalt .empty .primary'); await b2.page.waitForTimeout(200);
  P.ok('3 der Knopf öffnet das Blatt als Ausgabe (Einnahme wählbar)', (await offen(b2.page)) === 'msheet' && (await b2.page.$('#m-kind')) !== null);
  P.ok('1–3 ohne Eingabe weiter kein takt.v1', (await roh(b2.page)) === null);
  await b2.browser.close();
  const g = await oeffnen({ url: APP + '?gym' }); alle.push(g.fehler);
  P.ok('1 ?gym: kein Gruß, Gym leer mit „Plan erstellen“', !(await gruss(g.page)) && (await text(g.page, '#v-training .empty .primary')) === 'Plan erstellen');
  await g.browser.close();
  const d = await oeffnen({ daten: planer() }); alle.push(d.fehler);
  P.ok('1 mit Daten: kein Gruß', !(await gruss(d.page)));

  /* ---------- 4. Teile des Planers ---------- */
  const q = d.page, vorN = (await gespeichert(q)).N;
  const subs = () => text(q, '#r-subs .subtabs button');
  P.ok('4 Heute mit Fortschritt der Woche (Arbeit und Uni stehen seit 18.12. nicht mehr auf Heute)', !(await q.$('#v-heute .ov-work')) && !!(await q.$('#v-heute .pf')) && !!(await q.$('#v-heute [data-h="zuwoche"]')));
  await einstSeite(q, 'planer');
  P.ok('4 Einstellungen → Planer: oben je Teil ein Schalter', (await q.$$('#es-pteil .sch')).length === 4 && (await text(q, '#es-pteil .sch')) === 'Notizen | Woche | Arbeit | Uni');
  await q.click('#es-pteil [data-v="arbeit"]'); await q.waitForTimeout(300);
  P.ok('4 Arbeit aus ⇒ E.pAus.arbeit, Wahl „Arbeit“ (Schicht, Lohn) weg', (await gespeichert(q)).E.pAus.arbeit === 1 && !(await text(q, '#es-body')).includes('Stundenlohn'));
  await blaetterZu(q); await bereich(q, 'routinen'); await q.waitForTimeout(150);
  P.ok('4 Arbeit fehlt im Umschalter des Planers', (await subs()) === 'Notizen | Woche | Uni', await subs());
  await bereich(q, 'heute'); await q.waitForTimeout(150);
  P.ok('4 Arbeit fehlt auf Heute', !(await q.$('#v-heute .ov-work')));
  await einstSeite(q, 'heute');
  P.ok('4 Einstellungen → Heute: keine Zeile „Arbeit“ zur Wahl', !(await text(q, '#es-body')).includes('Arbeit'));
  P.ok('4 Daten des Planers bleiben unverändert', gleich((await gespeichert(q)).N, vorN));
  await einstSeite(q, 'planer'); await q.click('#es-pteil [data-v="woche"]'); await q.waitForTimeout(300);
  await blaetterZu(q); await bereich(q, 'heute'); await q.waitForTimeout(150);
  P.ok('4 Woche aus ⇒ keine Leisten und keine nächste Aufgabe auf Heute', !(await q.$('#v-heute .pf')) && !(await q.$('#v-heute [data-h="zuwoche"]')));
  await einstSeite(q, 'planer'); await q.click('#es-pteil [data-v="uni"]'); await q.waitForTimeout(300);
  P.ok('4 nur Notizen an: ihr Schalter ist gesperrt', await q.evaluate(() => document.querySelector('#es-pteil [data-v="notiz"]').disabled));
  await q.click('#es-pteil [data-v="notiz"]', { force: true }).catch(() => {}); await q.waitForTimeout(200);
  P.ok('4 der letzte Teil lässt sich nicht abschalten', !(await gespeichert(q)).E.pAus.notiz);
  await blaetterZu(q); await bereich(q, 'routinen'); await q.waitForTimeout(150);
  P.ok('4 ein Teil: kein Umschalter, die Notizen stehen da', (await q.$$('#r-subs .subtabs')).length === 0 && (await text(q, '#n-main')).includes('Notiz eins'));
  await q.reload(); await q.waitForTimeout(300);
  P.ok('4 E.pAus übersteht Neuladen', gleich((await gespeichert(q)).E.pAus, { woche: 1, arbeit: 1, uni: 1 }));
  /* rSub auf einem Teil, der dann ausgeht: Planer zeigt den ersten eingeschalteten */
  await einstSeite(q, 'planer'); for (const v of ['woche', 'arbeit', 'uni']) { await q.click('#es-pteil [data-v="' + v + '"]'); await q.waitForTimeout(250); }
  await blaetterZu(q); await bereich(q, 'routinen'); await q.click('#r-subs [data-v="work"]'); await q.waitForTimeout(150);
  await einstSeite(q, 'planer'); await q.click('#es-pteil [data-v="arbeit"]'); await q.waitForTimeout(300); await blaetterZu(q); await bereich(q, 'routinen'); await q.waitForTimeout(150);
  P.ok('4 offener Teil aus ⇒ der Planer zeigt den ersten eingeschalteten (Notizen)', (await text(q, '#r-subs [aria-pressed="true"]')) === 'Notizen' && (await text(q, '#n-main')).includes('Notiz eins'));
  await einstSeite(q, 'planer'); await q.click('#es-pteil [data-v="arbeit"]'); await q.waitForTimeout(300); await blaetterZu(q);
  { const e = (await gespeichert(q)).E; P.ok('4 alle wieder an ⇒ pAus fehlt', !('pAus' in e), JSON.stringify(e)); }
  await bereich(q, 'heute'); await q.waitForTimeout(150);
  P.ok('4 wieder an ⇒ Fortschritt auf Heute da', !!(await q.$('#v-heute .pf')));

  /* ---------- Einlesen, alte Daten, Weißliste ---------- */
  const einlesen = async E => { await q.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'takt', v: 1, routines: [], E })) }); await q.waitForTimeout(400); };
  await einlesen({ pAus: { uni: 1, arbeit: 2, x: 1 } }); await q.reload(); await q.waitForTimeout(300);
  P.ok('Einlesen: pAus kommt an, nur gültige Teile mit 1', gleich((await gespeichert(q)).E.pAus, { uni: 1 }), JSON.stringify((await gespeichert(q)).E));
  await einlesen({ pAus: { notiz: 1, woche: 1, arbeit: 1, uni: 1 } }); await q.reload(); await q.waitForTimeout(300);
  P.ok('Einlesen: alle vier aus gilt nicht (alle an)', !('pAus' in (await gespeichert(q)).E));
  await d.browser.close();
  const alt = planer(); alt.E = { weg: { cardio: 1 }, nNeu: 1 };
  const a = await oeffnen({ daten: alt }); alle.push(a.fehler);
  const ga = await gespeichert(a.page);
  P.ok('alte Daten ohne pAus laden tief gleich (E und N)', gleich(ga.E, { aus: {}, weg: { cardio: 1 }, nNeu: 1 }) && !('pAus' in ga.E) && (await text(a.page, '#r-subs .subtabs button').catch(() => '')) !== null, JSON.stringify(ga.E));
  await bereich(a.page, 'routinen'); await a.page.waitForTimeout(150);
  P.ok('alte Daten: Umschalter mit allen vier Teilen', (await text(a.page, '#r-subs .subtabs button')) === 'Notizen | Woche | Arbeit | Uni');
  await a.browser.close();

  /* ---------- 320 px ---------- */
  const s = await oeffnen({ breite: 320 }); alle.push(s.fehler);
  const breit = pg => pg.evaluate(() => { const w = document.documentElement.clientWidth; return [...document.querySelectorAll('dialog[open] *, #v-heute *')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.right > w + 1; }).map(e => e.className || e.tagName).slice(0, 3); });
  P.ok('320 px: Gruß ohne Überstand', (await breit(s.page)).length === 0, (await breit(s.page)).join());
  await s.page.click('#v-heute [data-h="ein"]'); await s.page.waitForTimeout(200);
  P.ok('320 px: Blatt „Einrichten“ ohne Überstand, Zeilen einzeilig', (await breit(s.page)).length === 0 && await s.page.evaluate(() => [...document.querySelectorAll('#einsheet .l small')].every(x => x.getClientRects().length === 1 && x.getBoundingClientRect().height < 20)), (await breit(s.page)).join());
  await s.browser.close();

  P.ende(null, [].concat(...alle));
});
