// Track. → Server (v240, iPhone-App ab 3.5): Dokumente für Claude (track-heute und die Verläufe Gym, Laufen, Körper), Körperwerte aus Health je Tag (Schlaf, HRV, Ruhepuls),
// Rückweg „track-plan“ als Notizen mit dem Funken (keine Doppelten, seine Änderungen gehen vor). Die Uhr steht fest: Mittwoch, 9.12.2026, 10:00. Die iPhone-Hülle wird nachgestellt.
const { oeffnen, text, bereich, gespeichert, einstSeite, pruefer, lauf } = require('./lib');

const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const MI = new Date(2026, 11, 9, 10, 0), TK = '2026-12-09';
const DATEN = {
  S: { routines: [], running: null }, LY: {},
  N: { folders: {}, tasks: {}, notes: { a: { x: 'Folien\nmit zweiter Zeile', c: 1, m: 1, d: TK }, b: { x: 'Mail an Prof', c: 2, m: 2, d: '2026-12-08' }, e: { x: 'Irgendwann', c: 4, m: 4 } } },
  K: { ex: { b: { n: 'Bankdrücken' }, d: { n: 'Dips', bw: 1 } }, log: { '2026-12-07': { b: [[80, 8], [82.5, 7]], d: [[10, 9]] } }, meta: { '2026-12-07': { dur: 3600, plan: 'p1' } },
    plans: { p1: { n: 'Torso A', items: [{ id: 'b', sets: 3 }], o: 1 }, p2: { n: 'Beine A', items: [{ id: 'b', sets: 3 }], o: 2 } }, uhr: { '2026-12-07': { s: 3700, hr: 128 } } },
  T: { runs: { r1: { d: '2026-12-08', m: 5000, s: 1500, hr: 150, a: 'z2' } }, hk: {}, vo: { '2026-12-01': 52.5 }, rp: 54, kp: { '2026-12-08': { sl: 450, hv: 51, rp: 53 } } },
  W: { entries: { '2026-12-01': 88.5, '2026-12-08': 88.1 } }
};
const PLAN = (tag, auf, status = 200) => ({ verbunden: true, status, doc: { name: 'track-plan', geaendert: 1, inhalt: { tag, aufgaben: auf } } });
const kurz = page => page.waitForTimeout(120);
const docs = async page => { const m = await page.evaluate(() => window.__post.filter(x => x.art === 'server').pop()); const o = {}; if (m) for (const n in m.docs) o[n] = JSON.parse(m.docs[n]); return { m, o }; };
const zahlPosts = page => page.evaluate(() => window.__post.filter(x => x.art === 'server').length);

lauf(async () => {
  const p = pruefer('Server'), gleich = (l, ist, soll) => p.ok(l, JSON.stringify(ist) === JSON.stringify(soll), 'ist:  ' + JSON.stringify(ist) + '\n            soll: ' + JSON.stringify(soll));

  /* 1. Ohne iPhone-App 3.5 oder ohne Schlüssel geht nichts hinaus; mit beidem alle vier Dokumente */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: DATEN });
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    p.ok('ohne Auskunft der iPhone-App: nichts hinaus', await zahlPosts(page) === 0);
    await page.evaluate(() => window.TrackHuelle.info({ app: '3.5', server: { t: 0, s: 0 }, kalender: 'an' }));
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    p.ok('ohne verbundenen Schlüssel: nichts hinaus', await zahlPosts(page) === 0);
    const s = new Date(2026, 11, 9, 14, 0).getTime();
    const t = (j, m, d, h, mi) => new Date(j, m, d, h, mi).getTime();
    await page.evaluate(l => window.TrackHuelle.termine({ recht: 'an', liste: l }), [{ id: 't1', s, e: s + 5400000, t: 'Vorlesung EBM', o: 'Hörsaal 3' },
      { id: 't2', s: t(2026, 11, 7, 0, 0), e: t(2026, 11, 12, 0, 0), t: 'Frei', g: 1 }, { id: 't3', s: t(2026, 11, 10, 20, 0), e: t(2026, 11, 11, 9, 0), t: 'Nachtdienst' },
      { id: 't4', s: t(2027, 1, 26, 9, 0), e: t(2027, 1, 26, 12, 0), t: 'OP-Woche Ende' }, { id: 't5', s: t(2027, 2, 20, 9, 0), e: t(2027, 2, 20, 10, 0), t: 'Zu weit' }]);
    await page.evaluate(() => window.TrackHuelle.lernplan({ verbunden: true, status: 200, doc: { name: 'lernuhr-heute', geaendert: 1, inhalt: { tag: '2026-12-09', stand: 1, aufgaben: [{ fach: 'ebm', fertig: true, text: 'Kapitel 1' }, { fach: 'dr', fertig: false, text: 'Fragebogen' }] } } }));
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    const { m, o } = await docs(page);
    gleich('vier Dokumente und beim ersten Mal am Tag die volle Sicherung, alle als Text', m && Object.keys(m.docs).sort(), ['track-gym', 'track-heute', 'track-koerper', 'track-laeufe', 'track-sicherung']);
    { const b = JSON.parse(m.docs['track-sicherung']); gleich('Sicherung: dieselbe Datei wie „Sicherung speichern“ (mit Finanzen)', [b.app, 'MF' in b, b.K.log['2026-12-07'].b], ['takt', true, [[80, 8], [82.5, 7]]]); }
    const h = o['track-heute'];
    gleich('heute: Tag, Wochentag, Stand', [h.tag, h.wochentag, h.stand], [TK, 'Mittwoch', '2026-12-09 10:00']);
    gleich('heute: wochenplan statt pflichten (v261), ohne Plan leer', [h.pflichten, h.wochenplan.montag, h.wochenplan.aufgaben, h.wochenplan.heute_prozent], [undefined, '2026-12-07', [], null]);
    gleich('heute: Notizen, mit Deadline zuerst, Text in einer Zeile', h.notizen, { heute_erledigt: 0, offen: 3, liste: [{ text: 'Mail an Prof', deadline: '2026-12-08', prio: 3 }, { text: 'Folien mit zweiter Zeile', deadline: TK, prio: 3 }, { text: 'Irgendwann' }] });
    gleich('heute: Termine der nächsten 90 Tage, mehrtägige einmal mit „bis“', h.termine, [{ tag: TK, bis: '2026-12-11', zeit: 'ganztägig', titel: 'Frei' }, { tag: TK, zeit: '14:00–15:30', titel: 'Vorlesung EBM', ort: 'Hörsaal 3' },
      { tag: '2026-12-10', bis: '2026-12-11', zeit: '20:00–09:00', titel: 'Nachtdienst' }, { tag: '2027-02-26', zeit: '09:00–12:00', titel: 'OP-Woche Ende' }]);   // v249: 90 Tage statt 7 (20.3. liegt außerhalb)
    gleich('heute: Lernuhr mit Text', h.lernuhr, { tag: TK, aufgaben: [{ fach: 'ebm', fertig: true, text: 'Kapitel 1' }, { fach: 'dr', fertig: false, text: 'Fragebogen' }] });
    gleich('heute: Gym (offene Einheiten der Runde, letzte; G2: ohne Reihenfolge)', h.gym, { offen: ['Beine A'], einheiten: ['Torso A', 'Beine A'], diese_woche: 1, heute: false, letzte: [{ tag: '2026-12-07', einheit: 'Torso A', minuten: 60, uebungen: 2, saetze: 3 }] });
    gleich('heute: Laufen', h.laufen, { diese_woche_km: 5, monat_km: 5, letzte: [{ tag: '2026-12-08', km: 5, minuten: 25, tempo: '5:00', puls: 150, art: 'Zone 2' }] });
    gleich('heute: Körper', h.koerper, { spalten: ['tag', 'schlaf_h', 'hrv_ms', 'ruhepuls'], tage: [['2026-12-08', 7.5, 51, 53]], gewicht: { tag: '2026-12-08', kg: 88.1, schnitt_kg: 88.1 }, vo2max: { tag: '2026-12-01', wert: 52.5 }, ruhepuls_7_tage: 54 });
    p.ok('heute: keine Finanzen', !/haushalt|budget|konto/i.test(m.docs['track-heute']));
    gleich('Gym: je Einheit eine Zeile, Körpergewicht kenntlich, Puls der Uhr', o['track-gym'].einheiten, [['2026-12-07', 'Torso A', 60, 128, [['Bankdrücken', '80×8 82,5×7'], ['Dips (Körpergewicht +)', '10×9']]]]);
    gleich('Läufe: je Lauf eine Zeile', o['track-laeufe'].laeufe, [['2026-12-08', 5, 25, '5:00', 150, 'Zone 2', '']]);
    gleich('Körper: je Tag eine Zeile von Anfang an', o['track-koerper'].tage, [['2026-12-01', 88.5, null, null, null, 52.5, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null], ['2026-12-08', 88.1, 7.5, 51, 53, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null]]);   // v298: hinten die Spalte nacht_ruhepuls; 19.12.: acht weitere (Schlafscore … Stress)
    /* Schlaf, HRV, Ruhepuls aus Health (3.5): ergänzen, ohne Gespeichertes zu löschen */
    await page.evaluate(() => window.TrackHuelle.form({ kp: [{ d: '2026-12-09', sl: 405, hv: 60.4, rp: 50 }, { d: '2026-12-08', hv: 55 }, { d: 'kaputt', sl: 3 }, { d: '2026-12-07', sl: 99999 }] })); await kurz(page);
    gleich('Körper aus Health gespeichert, ergänzt statt ersetzt', (await gespeichert(page)).T.kp, { '2026-12-08': { sl: 450, hv: 55, rp: 53 }, '2026-12-09': { sl: 405, hv: 60, rp: 50 } });
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    const z = await docs(page);
    /* v264: Lernaufgaben von morgen aus lernuhr-heute auch in track-heute (Text auf 80 Zeichen) */
    await page.evaluate(t => window.TrackHuelle.lernplan({ verbunden: true, status: 200, doc: { name: 'lernuhr-heute', geaendert: 2, inhalt: { tag: '2026-12-09', stand: 2, aufgaben: [{ fach: 'ebm', fertig: true, text: 'Kapitel 1' }],
      morgen: { tag: '2026-12-10', aufgaben: [{ fach: 'ebm', text: t }, { fach: 'dr' }] } } } }), 'ÜÜÜxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx');
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    { const hm = (await docs(page)).o['track-heute'];
      gleich('heute: Lernuhr mit morgen, Text gekürzt', hm && hm.lernuhr, { tag: TK, aufgaben: [{ fach: 'ebm', fertig: true, text: 'Kapitel 1' }], morgen: { tag: '2026-12-10', aufgaben: [{ fach: 'ebm', text: 'ÜÜÜxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx' }, { fach: 'dr' }] } }); }
    await page.evaluate(() => window.TrackHuelle.lernplan({ verbunden: true, status: 200, doc: { name: 'lernuhr-heute', geaendert: 3, inhalt: { tag: '2026-12-09', stand: 3, aufgaben: [], morgen: { tag: 'kaputt', aufgaben: [] } } } }));
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    { const hm = (await docs(page)).o['track-heute']; gleich('heute: kaputtes morgen fehlt', hm && hm.lernuhr, { tag: TK, aufgaben: [] }); }
    p.ok('Sicherung nur einmal am Tag', !('track-sicherung' in z.m.docs));
    gleich('Verläufe ändern sich nur mit den Daten', [z.m.docs['track-gym'] === m.docs['track-gym'], z.m.docs['track-laeufe'] === m.docs['track-laeufe'], z.m.docs['track-koerper'] === m.docs['track-koerper']], [true, true, false]);
    gleich('heute: Körper mit dem neuen Tag', z.o['track-heute'].koerper.tage, [['2026-12-08', 7.5, 55, 53], ['2026-12-09', 6.8, 60, 50]]);
    /* v248: Gym-Pläne mit Vorgabe fürs nächste Mal */
    gleich('Gym: Pläne in seiner Reihenfolge mit Sätzen und Bereich', JSON.parse(JSON.stringify(z.o['track-gym'].plaene, (k, v) => k === 'naechstes_mal' ? undefined : v)), { name: 'Plan', offen: ['Beine A'], einheiten: [
      { name: 'Torso A', uebungen: [{ name: 'Bankdrücken', saetze: 3, wdh: '8–12' }] }, { name: 'Beine A', uebungen: [{ name: 'Bankdrücken', saetze: 3, wdh: '8–12' }] }] });
    p.ok('Gym: Vorgabe hat drei Sätze kg×Wdh', /^[\d,]+×\d+ [\d,]+×\d+ [\d,]+×\d+$/.test(z.o['track-gym'].plaene.einheiten[0].uebungen[0].naechstes_mal || ''));
    /* v248: Nächte holt die App von selbst (die letzten drei), jede Nacht mit Kurven als eigenes Dokument */
    const na = new Date(2026, 11, 9, 0, 30).getTime(), nb = new Date(2026, 11, 9, 7, 0).getTime();
    await page.evaluate(o => window.TrackHuelle.form({ kp: [{ d: '2026-12-09', na: o.na, nb: o.nb, nh: 52, no: 96 }, { d: '2026-12-07', na: o.na - 1728e5, nb: o.nb - 1728e5, nh: 54 },
      { d: '2026-12-02', na: o.na - 6048e5, nb: o.nb - 6048e5, nh: 55 }, { d: '2026-12-01', na: o.na - 6912e5, nb: o.nb - 6912e5, nh: 56 }] }), { na, nb }); await kurz(page);
    /* v297: wieder nur die letzten drei Nächte (v296 holte für die Nachrechnung der Vitalzeichen-Zahl vorübergehend acht); die Nächte vor sieben und acht Tagen bleiben ungefragt */
    gleich('Nächte von selbst geholt: heute und vorgestern (gestern ohne Nacht, ältere nicht)', await page.evaluate(() => window.__post.filter(x => x.art === 'nacht' && String(x.tag).indexOf('tag:') < 0 && !/^stress/.test(x.tag)).map(x => x.tag)), ['2026-12-09', '2026-12-07']);
    const hr = []; for (let t = na; t <= nb; t += 6e4) hr.push([t, 50 + (t - na < 6e5 ? 10 : 0)]);
    hr[100][1] = 50.4; hr[200][1] = 49.7; hr[300][1] = 50;   // zwei Werte mit Komma, der Rest ganze Zahlen
    await page.evaluate(o => window.TrackHuelle.nacht({ tag: '2026-12-09', hr: o.hr, o2: [[o.na + 6e4, 95.5], [o.na + 1.2e5, 96.5]], ph: [[o.na, o.na + 18e5, 2], [o.na + 18e5, o.na + 36e5, 2], [o.na + 36e5, o.nb, 3]] }), { hr, na, nb });
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    const nz = await docs(page), nn = nz.o['track-nacht-2026-12-09'];
    gleich('Nacht: eigenes Dokument, nur die geladene', Object.keys(nz.m.docs).filter(n => n.indexOf('track-nacht') === 0), ['track-nacht-2026-12-09']);
    gleich('Nacht: Spanne, Phasen zusammengefasst', [nn.tag, nn.schlaf, nn.phasen], ['2026-12-09', '00:30–07:00', [['00:30', '01:30', 'Kern'], ['01:30', '07:00', 'Tief']]]);
    gleich('Nacht: Kurven je 5 Minuten, nur Spalten mit Werten', [nn.kurven.spalten, nn.kurven.zeilen.length, nn.kurven.zeilen[0], nn.kurven.zeilen[2]], [['zeit', 'puls', 'spo2_prozent'], 78, ['00:30', 60, 96], ['00:40', 50, null]]);
    p.ok('Nacht: klein (unter 4 KB)', nz.m.docs['track-nacht-2026-12-09'].length < 4000);
    /* v291 (sein Wort 14.12.: „finde heraus, wie viel meine Uhr wirklich misst“): Zahl der Messungen in der Nacht im Dokument; gestern 7 bis 23 Uhr holt die App einmal und zählt je Stunde */
    gleich('Nacht: Messungen gezählt (Puls jede Minute: 391, Abstand 60 s, keine Lücke über 1 min)', nn.messungen, { puls: 391, puls_abstand_ueblich_s: 60, puls_kuerzester_abstand_s: 60, puls_laengste_luecke_min: 1, hrv: 0, spo2: 2, atmung: 0 });
    /* v297: Die Messpunkte zur Vitalzeichen-Zahl (v294 puls_mit_komma, v295 puls_tiefste, v296 puls_einzeln) sind wieder weg: nachgerechnet, Apple zeigt das 10. Perzentil der Pulsmessungen im Schlaf */
    p.ok('Nacht: keine Messpunkte mehr im Dokument', !('puls_einzeln' in nn) && !('puls_tiefste' in nn.messungen) && !('puls_mit_komma' in nn.messungen));
    /* v293: Der Messpunkt für den Tag (v291/v292: gestern 7 bis 23 Uhr, Dokument track-messdichte) ist wieder weg, die Frage ist beantwortet; die Zahlen der Nacht bleiben im Feld messungen */
    { const anfr = await page.evaluate(() => window.__post.filter(x => x.art === 'nacht' && String(x.tag).indexOf('tag:') === 0).length);
      gleich('Messdichte ausgebaut: keine Abfrage für den Tag mehr', anfr, 0);
      const vor = Object.keys((await docs(page)).m.docs).sort();
      await page.evaluate(() => window.TrackHuelle.nacht({ tag: 'tag:2026-12-08', hr: [[new Date(2026, 11, 8, 8).getTime(), 70], [new Date(2026, 11, 8, 9).getTime(), 72]] }));
      await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
      const l = await docs(page);
      gleich('Messdichte ausgebaut: eine alte Antwort für den Tag ändert nichts, kein Dokument track-messdichte', [Object.keys(l.m.docs).sort(), 'track-messdichte' in l.o], [vor, false]); }
    /* v291 (seine Nächte vom 9. bis 11.12. am Server: 3.186 B → 218 B → 3.186 B): Kommt die Antwort leer (iPhone gesperrt, Health gibt nichts heraus), geht kein Rumpf ohne Kurven hinauf,
       und eine leere Antwort für eine schon geladene Nacht lässt deren Dokument, wie es ist */
    await page.evaluate(() => { window.TrackHuelle.nacht({ tag: '2026-12-07' }); window.TrackHuelle.nacht({ tag: '2026-12-09' }); });
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    { const l = await docs(page);
      gleich('leere Antwort: kein Rumpf-Dokument für die Nacht ohne Kurven, die geladene Nacht unverändert', [Object.keys(l.m.docs).filter(n => n.indexOf('track-nacht') === 0), l.m.docs['track-nacht-2026-12-09'] === nz.m.docs['track-nacht-2026-12-09']], [['track-nacht-2026-12-09'], true]); }
    /* P3: Ausstattung und „Nie vorschlagen“ stehen im Gym-Dokument nur, wenn er sie eingestellt hat (sonst bleibt der Text gleich) */
    gleich('Gym: ohne Ausstattung keine Felder dafür (P3)', ['ausstattung' in nz.o['track-gym'], 'nie_vorschlagen' in nz.o['track-gym']], [false, false]);
    await einstSeite(page, 'gger'); await page.click('#es-body [data-h="ger"][data-v="kabel"]'); await kurz(page);
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    gleich('Gym: Ausstattung ohne Kabelzug, Körpergewicht immer (P3)', (await docs(page)).o['track-gym'].ausstattung, ['Langhantel', 'Kurzhantel', 'Maschine', 'Multipresse', 'SZ-Stange', 'Kettlebell', 'Band', 'Sonstiges', 'Körpergewicht']);
    /* P4: letzte Antworten im Blatt „Plan erstellen“ und das Archiv, nur wenn es sie gibt; im Archiv steht nichts mehr unter plaene */
    gleich('Gym: ohne Plan erstellen und Archiv keine Felder dafür (P4)', ['plan_erstellen' in nz.o['track-gym'], 'archiv' in nz.o['track-gym']], [false, false]);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await bereich(page, 'training'); await kurz(page);
    await page.click('#v-training [data-k="ordnen"]'); await page.click('#o-gen [data-og="gen"]'); await kurz(page);
    await page.click('#g-body [data-g="t"][data-v="2"]'); await page.click('#g-body [data-g="z"][data-v="k"]'); await page.click('#g-body [data-g="f"][data-v="arme"]'); await page.click('#g-los'); await kurz(page);
    await page.click('#g-ok'); await kurz(page); await page.click('#gw-neu'); await kurz(page);
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    { const g4 = (await docs(page)).o['track-gym'], pe = g4.plan_erstellen;
      gleich('Gym: plan_erstellen mit Wörtern, archiv mit seinen Einheiten (P4)', [pe.tage, pe.minuten, pe.ziel, pe.ort, pe.schwerpunkt, typeof pe.erfahrung, g4.archiv], [2, 60, 'Kraft', 'Studio', ['Arme'], 'string', ['Torso A', 'Beine A']]);
      gleich('Gym: plaene nur mit den neuen Einheiten (P4)', [g4.plaene.name, g4.plaene.einheiten.map(e => e.name), g4.plaene.offen], ['Ganzkörper', ['Ganzkörper A', 'Ganzkörper B'], ['Ganzkörper A', 'Ganzkörper B']]); }
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    /* Stand in den Einstellungen */
    await einstSeite(page, 'heute');
    p.ok('Einstellungen: Reihe heißt Server', /Server/.test(await text(page, '#es-body')));
    gleich('Einstellungen: noch nie hochgeladen', await text(page, '#es-svs'), 'Für Claude: lädt beim Verlassen der App hoch');
    await page.evaluate(() => window.TrackHuelle.hochgeladen({ t: Date.now(), s: 200 })); await kurz(page);
    gleich('Einstellungen: hochgeladen', await text(page, '#es-svs'), 'Für Claude hochgeladen: heute 10:00');
    await page.evaluate(() => window.TrackHuelle.hochgeladen({ t: 0, s: 401 })); await kurz(page);
    gleich('Einstellungen: Schlüssel falsch', await text(page, '#es-svs'), 'Für Claude: Schlüssel falsch');
    await page.evaluate(() => window.TrackHuelle.lernplan({ verbunden: false })); await kurz(page);
    const vor = await zahlPosts(page);
    await page.evaluate(() => window.TrackHuelle.hochladen()); await kurz(page);
    p.ok('getrennt: nichts mehr hinaus', await zahlPosts(page) === vor);
    p.ok('keine Fehler (Dokumente)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 2. Rückweg: Plan von Claude als Notizen */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, N: { folders: {}, tasks: {}, notes: { e: { x: 'Eigene', c: 1, m: 1 } } } } });
    const plan = (tag, auf, st) => page.evaluate(o => window.TrackHuelle.plan(o), PLAN(tag, auf, st)).then(() => kurz(page));
    const notes = async () => { const n = (await gespeichert(page)).N.notes, o = {}; for (const id in n) if (n[id]) o[id] = [n[id].x, n[id].d || '', n[id].k || '', n[id].cl || 0]; return o; };
    await plan(TK, [{ id: 'A1', text: 'EBM Kapitel 2', k: 'uni', zeit: '9:00' }, { id: 'a2', text: 'Mail an Betreuerin', k: 'prom' }, { id: 'a3', text: '  Einkaufen  ' }, { id: 'a3', text: 'doppelt' }, { text: '' }, { text: 'Ohne Kennung', k: 'quatsch' }]);
    gleich('Plan: Notizen mit Deadline, Zuordnung und Zeichen; doppelte und leere fallen weg', await notes(), { e: ['Eigene', '', '', 0], cla1: ['9:00 EBM Kapitel 2', TK, 'uni', 1], cla2: ['Mail an Betreuerin', TK, 'prom', 1], cla3: ['Einkaufen', TK, '', 1], 'cl2026-12-09-6': ['Ohne Kennung', TK, '', 1] });
    gleich('Plan: gemerkt', Object.keys((await gespeichert(page)).N.cl).sort(), ['cl2026-12-09-6', 'cla1', 'cla2', 'cla3']);
    await bereich(page, 'routinen'); await kurz(page);
    gleich('Planer: Funke an den vier Notizen von Claude, in der Reihenfolge des Plans', await page.evaluate(() => [...document.querySelectorAll('#v-routinen .nrow')].map(li => (li.querySelector('.ncl') ? '*' : '') + li.querySelector('.ntxt').textContent)), ['Eigene', '*9:00 EBM Kapitel 2', '*Mail an Betreuerin', '*Einkaufen', '*Ohne Kennung']);
    await bereich(page, 'heute'); await kurz(page);
    p.ok('Notizen aus dem Tagesplan zählen in keiner Leiste (v261: nur der Wochenplan)', !(await page.$('#v-heute .pf')));
    const n1 = await notes();
    await plan(TK, [{ id: 'A1', text: 'EBM Kapitel 2', k: 'uni', zeit: '9:00' }, { id: 'a2', text: 'Mail an Betreuerin', k: 'prom' }, { id: 'a3', text: '  Einkaufen  ' }, { id: 'a3', text: 'doppelt' }, { text: '' }, { text: 'Ohne Kennung', k: 'quatsch' }]);
    gleich('derselbe Plan noch einmal: nichts doppelt, nichts geändert', await notes(), n1);
    await bereich(page, 'routinen'); await kurz(page);
    await page.click('#v-routinen [data-n="notedone"][data-id="cla3"]'); await page.waitForTimeout(500);
    await page.click('#v-routinen [data-n="note"][data-id="cla2"]'); await kurz(page);
    await page.fill('#n-text', 'Mail an Betreuerin mit Fragebogen'); await page.click('#n-done'); await page.waitForTimeout(500);
    gleich('geändert: bleibt seine (cl 2)', (await notes()).cla2, ['Mail an Betreuerin mit Fragebogen', TK, 'prom', 2]);
    await plan(TK, [{ id: 'a1', text: 'EBM Kapitel 3', k: 'uni' }, { id: 'a2', text: 'Mail neu', k: 'prom' }, { id: 'a3', text: 'Einkaufen' }, { id: 'a4', text: 'Neu dazu' }]);
    const n2 = await notes();
    gleich('neuer Plan: Unberührte übernehmen ihn, Geänderte bleiben, Abgehakte kommen nicht wieder, Fehlende verschwinden', n2, { e: ['Eigene', '', '', 0], cla1: ['EBM Kapitel 3', TK, 'uni', 1], cla2: ['Mail an Betreuerin mit Fragebogen', TK, 'prom', 2], cla4: ['Neu dazu', TK, '', 1] });
    gleich('verschwundene vergessen, abgehakte gemerkt', Object.keys((await gespeichert(page)).N.cl).sort(), ['cla1', 'cla2', 'cla3', 'cla4']);
    await plan('2026-12-10', [{ id: 'a1', text: 'EBM Kapitel 3', k: 'uni' }]);
    gleich('Plan für morgen: Offenes mit derselben id zieht auf morgen um', (await notes()).cla1, ['EBM Kapitel 3', '2026-12-10', 'uni', 1]);
    p.ok('Plan für morgen: was fehlt, verschwindet (cla4), seine bleibt', !(await notes()).cla4 && !!(await notes()).cla2);
    const n3 = JSON.stringify(await notes());
    await plan('2026-12-08', [{ id: 'z1', text: 'Gestern' }]);
    await plan(TK, [{ id: 'z2', text: 'Fehler' }], 404);
    await page.evaluate(() => window.TrackHuelle.plan({ verbunden: true, status: 200, doc: { inhalt: { tag: 'quatsch', aufgaben: [] } } })); await kurz(page);
    await page.evaluate(() => window.TrackHuelle.plan(null)); await kurz(page);
    p.ok('vergangener Tag, Fehler, kaputter Plan: nichts ändert sich', JSON.stringify(await notes()) === n3);
    /* Neu laden: Zeichen und Merker bleiben (normN), die Notiz von Claude zählt im Stand fürs Widget */
    await page.reload(); await page.waitForTimeout(400);
    const g = await gespeichert(page);
    p.ok('nach dem Neuladen: cl und N.cl erhalten', g.N.notes.cla1.cl === 1 && g.N.notes.cla2.cl === 2 && g.N.cl.cla3.x === 'Einkaufen');
    /* Gerade offene Notiz: bleibt unberührt */
    await bereich(page, 'routinen'); await kurz(page);
    await page.click('#v-routinen [data-n="note"][data-id="cla1"]'); await kurz(page);
    await plan('2026-12-10', [{ id: 'a9', text: 'Anderes' }]);
    p.ok('offene Notiz bleibt, während das Blatt offen ist', !!(await notes()).cla1);
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await kurz(page);
    /* Dieselbe id mit anderem Text (Claude zählt je Plan neu): eine neue Aufgabe, auch wenn die alte abgehakt ist */
    await plan('2026-12-10', [{ id: 'a1', text: 'EBM Kapitel 3', k: 'uni' }, { id: 'a3', text: 'Wäsche' }]);
    gleich('abgehakte id mit neuem Text: neu angelegt', (await notes()).cla3, ['Wäsche', '2026-12-10', '', 1]);
    p.ok('keine Fehler (Plan)', !fehler.length, fehler.join());
    await browser.close();
  }

  /* 3. Merker: alt und ohne Notiz fällt weg, alt mit noch stehender Notiz bleibt (sonst überschriebe ein späterer Plan seine geänderte Notiz) */
  {
    const { browser, page, fehler } = await oeffnen({ uhr: MI, skript: huelle, daten: { S: { routines: [], running: null }, LY: {}, N: { folders: {}, tasks: {}, notes: { clb: { x: 'Seine Fassung', c: 1, m: 1, cl: 2 } },
      cl: { cla: { d: '2026-10-01', x: 'weg' }, clb: { d: '2026-10-01', x: 'Claudes Fassung' }, clc: { d: '2026-12-01', x: 'frisch' }, kaputt: '2026-12-01' } } } });
    await page.evaluate(o => window.TrackHuelle.plan(o), PLAN(TK, [{ id: 'b', text: 'Claudes Fassung' }, { id: 'n', text: 'Neu' }])); await kurz(page);   // speichert (neue Notiz), also normN
    gleich('Merker nach dem Laden', (await gespeichert(page)).N.cl, { clb: { d: '2026-10-01', x: 'Claudes Fassung' }, clc: { d: '2026-12-01', x: 'frisch' }, cln: { d: TK, x: 'Neu' } });
    gleich('seine geänderte Notiz bleibt seine', (await gespeichert(page)).N.notes.clb, { x: 'Seine Fassung', f: '', c: 1, m: 1, cl: 2 });
    /* Prio aus dem Plan (v242): gespeichert nur, wenn sie von der des Bereichs abweicht (Uni 1, Promotion 2, sonst 3) */
    await page.evaluate(o => window.TrackHuelle.plan(o), PLAN(TK, [{ id: 'b', text: 'Claudes Fassung' }, { id: 'n', text: 'Neu' }, { id: 'p1', text: 'Wichtig', prio: 1 }, { id: 'p2', text: 'Uni normal', k: 'uni', prio: 1 }, { id: 'p3', text: 'Unsinn', prio: 7 }])); await kurz(page);
    const nn = (await gespeichert(page)).N.notes;
    gleich('Prio aus dem Plan', [nn.clp1.p, nn.clp2.p, nn.clp3.p], [1, undefined, undefined]);
    p.ok('keine Fehler (Merker)', !fehler.length, fehler.join());
    await browser.close();
  }

  p.ende();
});
