// Prüft die ganze App mit nachgestellter iPhone-Hülle. Vor jeder Veröffentlichung: node tests/alle.js [ordner für Bilder]
// Braucht playwright (NODE_PATH auf den Ordner, in dem es liegt). Feste Uhr: Mi, 23.12.2026, 9:41, Europe/Berlin. Beispieldaten sind erfunden.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), os = require('os');
const APP = 'file://' + path.resolve(__dirname, '..', 'index.html'), BILDER = process.argv[2], UHR = new Date('2026-12-23T09:41:00+01:00');
let gut = 0; const rot = [], seitenfehler = [];
const ok = (n, x, d) => { if (x) gut++; else { rot.push(n); console.log('  ROT  ' + n + (d === undefined ? '' : ' → ' + JSON.stringify(d))); } };
const T = (d, h = 0, m = 0) => new Date(2026, 11, d, h, m).getTime();
const KALS = [{ id: 'p', n: 'Privat', f: '#30D158', std: 1 }, { id: 'u', n: 'Uni', f: '#0A84FF' }, { id: 'g', n: 'Gemeinsam', f: '#BF5AF2' }];
const termin = (id, s, e, t, k, ex) => Object.assign({ id, s, e, t, w: 1, ki: k, k: KALS.find(x => x.id === k).n, f: KALS.find(x => x.id === k).f }, ex);
const TERMINE = { recht: 'an', kals: KALS, liste: [
  termin('a', T(23, 10, 15), T(23, 11, 45), 'Seminar <b>KFO</b>', 'u', { o: 'Hörsaal 3' }), termin('b', T(23, 17), T(23, 20), 'Praxis', 'p'), termin('d', T(24, 18), T(24, 21), 'Heiligabend', 'g'),
  termin('f', T(28, 8), T(28, 12), 'Kurs Prothetik', 'u'), termin('z', T(18), T(20, 23, 59), 'Wochenende', 'g', { g: 1 }), termin('n', T(30, 22), T(31, 2), 'Über Mitternacht', 'p'), termin('j', T(33, 9), T(33, 10), 'Januar', 'p')] };
const N = { notes: { n1: { x: 'Druckerpapier kaufen', c: 1, m: T(11, 9) }, n2: { x: 'Geschenk für Mama', c: 2, m: T(15, 9), d: '2026-12-23' }, n3: { x: 'Skript <i>Paro</i>', c: 3, m: T(22, 10), k: 'uni', d: '2026-12-22' }, n4: { x: 'Betreuer fragen', c: 4, m: T(22, 9), d: '2026-12-28', k: 'prom' } },
  uni: { e: { u1: { d: '2026-11-12', f: 'kons', p: 400, n: 'Füllung 36' }, u2: { d: '2026-12-03', f: 'paro', p: 250, n: '' } } },
  work: { rate: 2500, e: { w1: { d: '2026-12-15', a: 1020, b: 1200, p: 0, r: 2500 } }, got: {} } };
/* Archiviertes, das die App nie anfassen darf */
const ARCHIV = { S: { routines: [{ id: 'r1', name: 'Alt', minutes: 5, days: [true, true, true, true, true, true, true], created: '2026-01-01' }], running: null }, LY: { 2026: { '2026-01-02': { r1: { s: 60, d: 1 } } } }, W: { goal: 78, entries: { '2026-12-01': 80.5 } },
  MF: { fixed: { f1: { name: 'Miete', amount: 50000 } } }, MY: { 2026: { tx: { t1: { d: '2026-12-02', a: 1250, k: 'out', c: 'essen', n: 'Markt' }, t2: null } } }, T: { runs: { l1: { d: '2026-12-03', m: 5000, s: 1800 } } }, K: { log: { '2026-12-21': { e1: [[80, 8]] } }, ex: { e1: { n: 'Bank' } } } };
const STAND = Object.assign({}, ARCHIV, { N, E: { aus: {}, weg: {}, rm: 10, kalNein: [] } });

(async () => {
  const b = await chromium.launch();
  const auf = async (o = {}) => {
    const c = await b.newContext({ viewport: { width: o.breite || 390, height: 844 }, deviceScaleFactor: 1, colorScheme: 'dark', hasTouch: true, isMobile: true, locale: 'de-DE', timezoneId: 'Europe/Berlin', acceptDownloads: true, reducedMotion: o.bewegung ? 'no-preference' : 'reduce' });
    await c.clock.install({ time: o.uhr || UHR });
    if (o.huelle !== false) await c.addInitScript(() => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; });
    else await c.addInitScript(() => { navigator.canShare = undefined; });
    const p = await c.newPage(); p.on('pageerror', e => seitenfehler.push(e.message));
    await p.goto(APP);
    if (o.stand) { await p.evaluate(s => localStorage.setItem('takt.v1', s), typeof o.stand === 'string' ? o.stand : JSON.stringify(o.stand)); await p.reload(); }
    if (o.termine) await p.evaluate(t => { TrackHuelle.info({ app: '1.0', kalender: 'an', sicherung: { t: Date.now(), aussen: Date.now(), ordner: 'iCloud', fehler: '' } }); TrackHuelle.termine(t); }, TERMINE);
    await p.waitForTimeout(o.bewegung ? 700 : 60); return p;
  };
  const lies = p => p.evaluate(() => JSON.parse(localStorage.getItem('takt.v1') || '{}')), text = (p, s) => p.evaluate(q => [...document.querySelectorAll(q)].map(e => e.innerText.replace(/\s+/g, ' ').trim()), s);
  const post = (p, art) => p.evaluate(a => window.__post.filter(x => x.art === a), art), zu = p => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())), tab = (p, v) => p.click('.tab[data-view="' + v + '"]');
  const bild = async (p, n) => { if (BILDER) { fs.mkdirSync(BILDER, { recursive: true }); await p.waitForTimeout(300); await p.screenshot({ path: path.join(BILDER, n + '.png') }); } };

  // 1 Kalender
  let p = await auf({ stand: STAND, termine: true });
  ok('drei Bereiche', (await text(p, '.tab')).join() === 'Kalender,Notizen,Uni', await text(p, '.tab'));
  ok('Titel', (await text(p, '.mark'))[0] === 'Kalender.');
  ok('Monat beginnt am Dienstag, 31 Tage', await p.evaluate(() => document.querySelectorAll('.km-g .wd').length === 31 && document.querySelector('.km-g').children[1].dataset.d === '2026-12-01'));
  let l = await text(p, '#v-kalender .entries:first-of-type li');
  ok('Heute: Termine, dann Fälliges, das Überfällige zuerst', /^Seminar <b>KFO<\/b> Hörsaal 3 10:15–11:45$/.test(l[0]) && /^Praxis 17:00–20:00$/.test(l[1]) && /Skript.*Gestern/.test(l[2]) && /Geschenk.*Heute/.test(l[3]) && /Termin eintragen/.test(l[4]), l);
  ok('Titel aus dem Kalender nie als HTML', await p.evaluate(() => !document.querySelector('#v-kalender .entries b b, #v-kalender .entries .l b')));
  l = await text(p, '#v-kalender .entries:last-of-type li'); ok('Demnächst ab morgen, jeder einmal', l.length === 4 && /^Heiligabend Morgen 18:00$/.test(l[0]) && /^Kurs Prothetik Mo 28.12. 08:00$/.test(l[1]), l);
  ok('mehrtägiger Termin markiert jeden Tag', await p.evaluate(() => ['18', '19', '20'].every(d => document.querySelector('[data-d="2026-12-' + d + '"] .kap')) && !document.querySelector('[data-d="2026-12-21"] .kap, [data-d="2026-12-21"] .pt')));
  ok('über Mitternacht an beiden Tagen', await p.evaluate(() => !!document.querySelector('[data-d="2026-12-31"] .mk span')));
  await p.click('[data-d="2026-12-28"]'); l = await text(p, '#v-kalender .entries li'); ok('anderer Tag', l.length === 3 && /Kurs/.test(l[0]) && /Betreuer/.test(l[1]) && !(await text(p, '#v-kalender h2')).some(x => /Demnächst/.test(x)), l);
  await p.click('.mnav [data-m="next"]'); ok('Januar 2027 beginnt am Freitag', (await text(p, '.mnav b'))[0] === 'Januar 2027' && await p.evaluate(() => document.querySelector('.km-g').children[4].dataset.d === '2027-01-01'));
  for (let i = 0; i < 13; i++) await p.click('.mnav [data-m="next"]'); ok('Februar 2028: 29 Tage', (await text(p, '.mnav b'))[0] === 'Februar 2028' && await p.evaluate(() => document.querySelectorAll('.km-g .wd').length === 29));
  await tab(p, 'kalender'); ok('Tipp auf den Reiter: zurück zu heute', (await text(p, '.mnav b'))[0] === 'Dezember' && await p.evaluate(() => document.querySelector('.wd.now').dataset.d === '2026-12-23'));
  await bild(p, 'kalender');
  await p.click('[data-h="stunden"]'); ok('Stunden: zwei Blöcke, Linie der Uhrzeit', await p.evaluate(() => document.querySelectorAll('.tv[data-slot="0"] .tl-e').length === 2 && !!document.querySelector('.tv[data-slot="0"] .tl-now'))); await bild(p, 'stunden');
  await p.click('#cs-close'); ok('Monat im Vollbild', await p.evaluate(() => document.querySelectorAll('#cs-body .cm').length === 25)); await bild(p, 'monat');
  await p.click('#cs-akt [data-c="suche"]'); await p.fill('#cs-q', 'prothetik'); ok('Suche', (await text(p, '#cs-such li')).length === 1);
  await p.click('[data-c="sucheZu"]'); await p.click('.cd[data-d="2026-12-28"]'); await zu(p); await p.waitForTimeout(50); ok('Seite steht danach auf dem Tag aus dem Vollbild', await p.evaluate(() => document.querySelector('.wd.now').dataset.d === '2026-12-28'));
  // Termin eintragen, ändern, löschen
  await tab(p, 'kalender'); await p.click('[data-h="neutermin"]'); await p.fill('#te-text', 'Zahnarzt morgen 15 Uhr'); await bild(p, 'termin'); await p.click('#te-kal [data-kal="u"]'); await p.click('#te-save');
  let q = (await post(p, 'termin'))[0]; ok('neuer Termin geht an den Kalender', q && q.t === 'Zahnarzt' && q.s === T(24, 15) && q.e === T(24, 16) && q.g === 0 && q.kal === 'u' && q.er === 60, q);
  await p.click('#v-kalender [data-id="b"]'); await p.fill('#te-von', '18:00'); await p.click('#te-save'); q = (await post(p, 'termin'))[1]; ok('Ändern: Dauer wandert mit, Erinnerung unberührt', q && q.id === 'b' && q.s0 === T(23, 17) && q.s === T(23, 18) && q.e === T(23, 21) && !('er' in q), q);
  await p.click('#v-kalender [data-id="a"]'); await p.click('#te-weg'); await p.waitForTimeout(60); ok('Löschen wartet auf „Rückgängig“', !(await post(p, 'terminWeg')).length && !(await text(p, '#v-kalender li')).some(x => /Seminar/.test(x)));
  await p.click('#toast button'); ok('Rückgängig', (await text(p, '#v-kalender li')).some(x => /Seminar/.test(x)));
  await p.click('#v-kalender [data-id="a"]'); await p.click('#te-weg'); await p.clock.runFor(7500); ok('danach wird gelöscht', (await post(p, 'terminWeg'))[0].id === 'a');

  // 2 Notizen
  await tab(p, 'notizen'); ok('Notizen: älteste zuerst', (await text(p, '#n-list li .ntxt')).join() === 'Druckerpapier kaufen,Geschenk für Mama,Skript <i>Paro</i>,Betreuer fragen', await text(p, '#n-list li .ntxt'));
  await bild(p, 'notizen'); await p.click('#n-main [data-n="newnote"]'); await p.fill('#n-text', 'Neu & "wichtig"'); await p.click('#n-dl .chip'); await p.click('[data-nk="uni"]'); await bild(p, 'notiz'); await p.click('#n-done'); await p.waitForTimeout(50);
  let s = await lies(p), id = Object.keys(s.N.notes).find(i => s.N.notes[i] && /^Neu/.test(s.N.notes[i].x)); ok('Notiz mit Deadline und Uni gespeichert', id && s.N.notes[id].d === '2026-12-23' && s.N.notes[id].k === 'uni', s.N.notes[id]);
  await p.click('#n-list [data-n="notedone"][data-id="' + id + '"]'); await p.waitForTimeout(50); ok('abgehakt = gelöscht', (await lies(p)).N.notes[id] === null); await p.click('#toast button'); ok('Rückgängig', (await lies(p)).N.notes[id].x === 'Neu & "wichtig"');
  await p.click('#n-list [data-n="note"][data-id="n1"]'); await p.fill('#n-text', ''); await p.click('#n-done'); await p.waitForTimeout(50); ok('geleerte Notiz ist weg', (await lies(p)).N.notes.n1 === null);

  // 3 Uni
  await tab(p, 'uni'); ok('Uni: Soll und Punkte', /noch 16 Termine 2 von 18 Terminen · 6,5 Punkte/.test((await text(p, '#v-uni .er-kopf'))[0]), await text(p, '#v-uni .er-kopf')); await bild(p, 'uni');
  await p.click('[data-n="newuni"]'); await p.click('#u-fach [data-f="proth"]'); await p.fill('#u-pts', '2,5'); await p.fill('#u-note', 'Krone 26'); await p.click('#u-save'); ok('Behandlung gespeichert', Object.values((await lies(p)).N.uni.e).some(x => x && x.f === 'proth' && x.p === 250 && x.d === '2026-12-23'));
  await p.click('[data-n="newuni"]'); await p.fill('#u-pts', '4x'); await p.click('#u-save'); ok('falsche Zahl wird gemeldet', /Punkte als Zahl/.test((await text(p, '#u-err'))[0])); await zu(p);

  // 4 Archiv bleibt Zeichen für Zeichen
  s = await lies(p); for (const k in ARCHIV) ok('Archiv ' + k + ' unverändert', JSON.stringify(s[k]) === JSON.stringify(ARCHIV[k]), s[k]);
  ok('Arbeitszeiten bleiben', JSON.stringify(s.N.work.e.w1) === JSON.stringify(N.work.e.w1)); ok('fremde Einstellungen bleiben', s.E.rm === 10);

  // 5 iPhone-Hülle: Stand, Eingang, Wege aus dem Widget
  await p.evaluate(() => { window.__post.length = 0; }); let r = await p.evaluate(() => TrackHuelle.eingang([{ id: 'x1', art: 'notiz', x: 'Aus dem Widget', t: Date.now() }, { id: 'x2', art: 'notizWeg', nid: 'n2', t: Date.now() }, { id: 'x3', art: 'ausgabe', a: 5 }]));
  ok('Eingang bestätigt alles', r.join() === 'x1,x2,x3'); s = await lies(p); ok('Notiz aus dem Widget da, abgehakte weg', s.N.notes['ein-x1'].x === 'Aus dem Widget' && s.N.notes.n2 === null);
  await p.evaluate(() => TrackHuelle.eingang([{ id: 'x1', art: 'notiz', x: 'Aus dem Widget', t: Date.now() }])); ok('doppelter Auftrag legt nichts doppelt an', Object.values((await lies(p)).N.notes).filter(x => x && x.x === 'Aus dem Widget').length === 1);
  await p.clock.runFor(400); q = (await post(p, 'stand')).pop(); ok('Stand für die Widgets', q && q.tag === '2026-12-23' && q.nz.some(x => x.x === 'Aus dem Widget') && q.nn === q.nz.length && q.kals.length === 3 && q.akz === '#3B82F6', q);
  await p.evaluate(() => TrackHuelle.neu('kalender:2026-12-30')); ok('Widget öffnet den Tag', await p.evaluate(() => !document.querySelector('#v-kalender').hidden && document.querySelector('.wd.now').dataset.d === '2026-12-30'));
  await p.evaluate(() => TrackHuelle.neu('notiz:n4')); ok('Widget öffnet die Notiz', await p.evaluate(() => document.querySelector('#nsheet').open && document.querySelector('#n-text').value === 'Betreuer fragen')); await zu(p);
  await p.evaluate(() => TrackHuelle.neu('notiz:weg')); ok('unbekannte Notiz: Liste statt Blatt', await p.evaluate(() => !document.querySelector('#nsheet').open && !document.querySelector('#v-notizen').hidden));
  await p.evaluate(() => { window.__post.length = 0; TrackHuelle.sichern(); }); q = (await post(p, 'sicherung'))[0]; ok('Sicherung von selbst, Name und Anfang wie die Hülle sie erwartet', q && q.name === 'planer-sicherung-2026-12-23.json' && q.text.startsWith('{"app":"takt",') && q.text.endsWith('}'), q && q.name);

  // 6 Einstellungen
  await p.click('#gear'); await bild(p, 'einstellungen'); await p.click('[data-h="soll"][data-v="1"]'); ok('Soll 19', (await lies(p)).E.uniSoll === 19); await p.click('[data-h="pStart"][data-v="notizen"]'); await p.click('[data-h="seite"]'); await bild(p, 'einstellungen-kalender');
  await p.click('[data-h="kalNein"][data-v="g"]'); ok('ausgeschalteter Kalender fehlt', JSON.stringify((await lies(p)).E.kalNein) === '["g"]'); await zu(p); await tab(p, 'kalender'); ok('auch in der Liste', !(await text(p, '#v-kalender li')).some(x => /Heiligabend/.test(x)));
  await p.goto('about:blank'); await p.goto(APP); ok('startet mit Notizen', await p.evaluate(() => !document.querySelector('#v-notizen').hidden));

  // 7 Zugriff auf den Kalender
  p = await auf({ stand: STAND }); await p.evaluate(() => { TrackHuelle.info({ kalender: 'fehlt' }); TrackHuelle.termine({ recht: 'fehlt' }); }); await p.click('#v-kalender [data-h="kalAn"]'); ok('fragt iOS erst nach einem Tipp', (await post(p, 'terminAn')).length === 1);
  await p.evaluate(() => { TrackHuelle.info({ kalender: 'nein' }); TrackHuelle.termine({ recht: 'nein' }); }); await p.click('#v-kalender [data-h="kalEinst"]'); ok('abgelehnt: Weg in die Einstellungen', (await post(p, 'einstellungen')).length === 1);

  // 8 Tageswechsel bei offener App, auch ins neue Jahr
  p = await auf({ stand: STAND, termine: true, uhr: new Date('2026-12-31T23:59:30+01:00') }); await p.clock.runFor(62000); ok('nach Mitternacht steht der 1. Januar da', await p.evaluate(() => document.querySelector('.wd.now').dataset.d === '2027-01-01'), await text(p, '.mnav b'));

  // 9 Sicherung: Browser, Rundreise, fremde und kaputte Dateien
  const ort = fs.mkdtempSync(path.join(os.tmpdir(), 'planer-')), datei = (n, o) => { const f = path.join(ort, n); fs.writeFileSync(f, typeof o === 'string' ? o : JSON.stringify(o)); return f; };
  const stride = datei('stride.json', { app: 'takt', v: 1, exported: '2026-12-23T07:00:00Z', routines: ARCHIV.S.routines, LY: ARCHIV.LY, W: ARCHIV.W, MF: ARCHIV.MF, MY: ARCHIV.MY, T: ARCHIV.T, K: ARCHIV.K, N, E: { rm: 10 } });
  p = await auf({ huelle: false }); ok('ohne iPhone-App: Hinweis', /zeigt die iPhone-App/.test((await text(p, '.k-hin')).join())); await p.click('#gear'); await p.setInputFiles('#bk-file', stride); await p.waitForTimeout(100);
  ok('Sicherung aus Stride. eingelesen', /4 Notizen, 2 Uni-Termine/.test((await text(p, '#bk-msg'))[0]), await text(p, '#bk-msg')); s = await lies(p);
  ok('Finanzen im Archiv, Gym und Gewicht bleiben in Stride.', s.MY['2026'].tx.t1.a === 1250 && s.MF.fixed.f1.amount === 50000 && !s.K && !s.W && !s.T);
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#es-body [data-h="export"]')]), eigen = path.join(ort, 'eigen.json'); await dl.saveAs(eigen);
  let z = await auf({ huelle: false }); await z.click('#gear'); await z.setInputFiles('#bk-file', eigen); await z.waitForTimeout(100); const s2 = await lies(z);
  ok('Rundreise: nichts fehlt', JSON.stringify([s2.N.notes, s2.N.uni, s2.N.work.e, s2.MY, s2.LY]) === JSON.stringify([s.N.notes, s.N.uni, s.N.work.e, s.MY, s.LY])); ok('eigene Sicherung ohne Gym', !/"K":|"W":|"T":/.test(fs.readFileSync(eigen, 'utf8')));
  await z.setInputFiles('#bk-file', datei('fremd.json', { a: 1 })); await z.waitForTimeout(60); ok('fremde Datei abgelehnt', /keine Sicherung/.test((await text(z, '#bk-msg'))[0]));
  await z.setInputFiles('#bk-file', datei('nurgym.json', { app: 'takt', K: ARCHIV.K, N: {} })); await z.waitForTimeout(60); ok('nur Gym: nichts zu tun', /bleibt alles/.test((await text(z, '#bk-msg'))[0])); ok('Stand danach unverändert', JSON.stringify(await lies(z)) === JSON.stringify(s2));
  z = await auf({ stand: '{kaputt' }); ok('unlesbarer Stand bleibt liegen', await z.evaluate(() => localStorage.getItem('takt.v1.kaputt')) === '{kaputt');
  await z.evaluate(() => { TrackHuelle.info({ sicherung: { t: 0, aussen: 0, ordner: '', fehler: '' } }); TrackHuelle.sichern(); }); ok('eine leere App sichert nie', !(await post(z, 'sicherung')).length);

  // 10 Aussehen: nichts ragt hinaus, Tippflächen
  for (const breite of [320, 390, 430]) {
    p = await auf({ stand: STAND, termine: true, breite });
    for (const v of ['kalender', 'notizen', 'uni']) { await tab(p, v); await p.waitForTimeout(40);
      ok(breite + ' ' + v + ': nichts seitlich abgeschnitten', await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && [...document.querySelectorAll('.view:not([hidden]) *')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= -1 && r.right <= innerWidth + 1); })));
      const klein = await p.evaluate(() => [...document.querySelectorAll('.view:not([hidden]) button:not(.sec-a), .top button:not([hidden])')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || r.top < 0 || r.bottom > innerHeight - 90) return false; const cx = r.left + r.width / 2, cy = r.top + r.height / 2, tr = (x, y) => { const q = document.elementFromPoint(x, y); return q && (q === e || e.contains(q)); }; const w = innerWidth / 7 < 46 && e.matches('.wd') ? 19 : 21; return !(tr(cx, cy - 20) && tr(cx, cy + 20) && tr(cx - w, cy) && tr(cx + w, cy)); }).map(e => e.className + '|' + e.innerText.slice(0, 20)));
      ok(breite + ' ' + v + ': Tippflächen', !klein.length, klein); }
    if (BILDER && breite === 320) { await tab(p, 'kalender'); await bild(p, 'schmal'); }
  }
  // 11 Mit Bewegung: Monat → Tag → Monat, Wischen, Blatt
  p = await auf({ stand: STAND, termine: true, bewegung: true }); await p.click('#kalknopf'); await p.clock.runFor(600); await p.waitForTimeout(500); await p.click('.cd[data-d="2026-12-28"]'); await p.waitForTimeout(900); ok('Übergang zum Tag', await p.evaluate(() => document.querySelector('#csheet').classList.contains('tag') && !document.querySelector('#csheet').classList.contains('wandel')));
  await p.click('#cs-close'); await p.waitForTimeout(900); ok('und zurück', await p.evaluate(() => !document.querySelector('#csheet').classList.contains('tag')));

  // 12 Nummern und Netz
  const html = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8'), v = (html.match(/class="ver">v(\d+)</) || [])[1], w = (fs.readFileSync(path.resolve(__dirname, '..', 'sw.js'), 'utf8').match(/takt-v(\d+)/) || [])[1];
  ok('gleiche Nummer in Seite und Service Worker', v && v === w, [v, w]); ok('lädt nichts Fremdes', !/(src|href)="https?:|url\(https?:|fetch\(/.test(html)); ok('endet mit </html>', html.trimEnd().endsWith('</html>'));
  ok('keine Seitenfehler', !seitenfehler.length, seitenfehler);
  await b.close(); console.log((rot.length ? '\nNICHT VERÖFFENTLICHEN: ' + rot.length + ' rot, ' : '\nAlle Tests stimmen: ') + gut + ' grün.'); process.exit(rot.length ? 1 : 0);
})().catch(e => { console.log('ABBRUCH', e.message); process.exit(1); });
