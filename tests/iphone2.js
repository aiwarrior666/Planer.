// iPhone-App 2.0 (v160): was der App-Inhalt für Health direkt, das Training auf dem Sperrbildschirm und die neuen Einstellungen tut. Die iPhone-App wird nachgestellt.
// Die Uhr der Seite steht auf dem 15. des Monats, 12 Uhr: So hängt nichts vom Tag ab, an dem die Reihe läuft.
const { monat, pad, oeffnen, gespeichert, pruefer, lauf, einstSeite, text } = require('./lib');

const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
const M = monat(0), JM = M.slice(0, 4), am = t => M + '-' + pad(t), um = (t, h, m = 0) => new Date(+JM, +M.slice(5) - 1, t, h, m).getTime();
const ruf = (page, name, arg) => page.evaluate(([n, a]) => window.TrackHuelle[n](a), [name, arg]);
const post = page => page.evaluate(() => window.__post);
const training = async page => (await post(page)).filter(m => m.art === 'training').pop();
const stand = async page => (await post(page)).filter(m => m.art === 'stand').pop();

/* Vorgeschichte: Gewicht am 10. und 14., ein Lauf aus Health am 14. ohne Art, eine Übung im Plan und ein laufendes Training:
   Bankdrücken mit drei Sätzen, der erste um 11:58 abgehakt, der zweite mit Empfehlung 85 × 8. Training seit 11:30. */
const daten = () => ({ S: { routines: [], running: null }, LY: {}, MF: {}, MY: {}, N: {},
  W: { entries: { [am(10)]: 90.4, [am(14)]: 90.8 } },
  T: { hk: { 'AAAA-1111': 1 }, runs: { r1: { d: am(14), m: 8240, s: 2580, hr: 148, h: 'AAAA-1111' } } },
  K: { ex: { e1: { n: 'Bankdrücken' }, e2: { n: 'Rudern' } }, plans: { p1: { n: 'Torso A', items: [{ id: 'e1' }, { id: 'e2' }] } }, log: {}, meta: {},
    live: { plan: 'p1', start: um(15, 11, 30), last: um(15, 11, 58), date: am(15), items: [
      { id: 'e1', sets: [{ w: '85', r: '9', done: true }, { w: '85', r: '', done: false, ew: '85', er: '8', eg: '' }, { w: '85', r: '', done: false }] },
      { id: 'e2', sets: [{ w: '60', r: '', done: false }] }] } } });

lauf(async () => {
  const p = pruefer('iPhone-App 2.0');
  const o = await oeffnen({ daten: daten(), skript: huelle, uhr: new Date(um(15, 12)), ohneArt: true }), page = o.page;

  /* 1. Training auf dem Sperrbildschirm: Die erste Auskunft der App schickt den Stand des Trainings.
        Übung 1 von 2 (Bankdrücken), Satz 2 von 3 (der erste offene), Empfehlung 85 kg × 8, Pause seit 11:58, Gesamtzeit seit 11:30. */
  await ruf(page, 'info', { app: '2.0', health: 'an', live: true });
  let tr = await training(page);
  p.ok('Training geht an die App: Torso A, Bankdrücken, Satz 2 von 3, 85 kg × 8', tr && tr.an === true && tr.titel === 'Torso A' && tr.ue === 'Bankdrücken' && tr.satz === 'Satz 2 von 3' && tr.emp === '85 kg × 8' && tr.nr === 'Übung 1 von 2', JSON.stringify(tr));
  p.ok('… mit Beginn 11:30 und Pause ab 11:58', tr && tr.start === um(15, 11, 30) && tr.last === um(15, 11, 58), JSON.stringify(tr));
  const n0 = (await post(page)).filter(m => m.art === 'training').length;
  await ruf(page, 'info', { app: '2.0', health: 'an', live: true });
  p.ok('gleicher Stand: keine zweite Nachricht', (await post(page)).filter(m => m.art === 'training').length === n0);

  /* 2. Einstellungen → Gym: Schalter „Auf dem Sperrbildschirm“. Aus → die App beendet die Anzeige (an: false). Das Training ging beim Start von selbst auf: erst schließen. */
  await page.click('#ls-close'); await page.waitForTimeout(100);
  await einstSeite(page, 'gym');
  p.ok('Einstellungen → Gym: Schalter für den Sperrbildschirm', await page.locator('#es-body [data-h="la"][aria-checked="true"]').count() === 1);
  await page.click('#es-body [data-h="la"]'); await page.waitForTimeout(450);
  tr = await training(page);
  p.ok('ausgeschaltet: die Anzeige endet', tr && tr.an === false && (await gespeichert(page)).E.la === 0, JSON.stringify(tr));
  await page.click('#es-body [data-h="la"]'); await page.waitForTimeout(450);
  tr = await training(page);
  p.ok('wieder an: die Anzeige kommt zurück', tr && tr.an === true && !('la' in (await gespeichert(page)).E), JSON.stringify(tr));
  p.ok('Schalter heißt „Auf Sperrbildschirm und Watch“ (v266)', (await text(page, '#es-body')).includes('Auf Sperrbildschirm und Watch'));

  /* 2b. Einstellungen → Widget (v266, iPhone-App ab 4.0): Grund Schwarz (fehlt = Schwarz) oder Graphit; der Stand trägt wg 's' oder 'g' */
  await einstSeite(page, 'widget');
  p.ok('Widget: Wahl Schwarz/Graphit, Schwarz gewählt', await page.locator('#es-body [data-h="wg"]').count() === 2 && await page.locator('#es-body [data-h="wg"][data-v="s"][aria-pressed="true"]').count() === 1);
  await page.evaluate(() => window.__post.length = 0);
  await page.click('#es-body [data-h="wg"][data-v="g"]'); await page.waitForTimeout(450);
  let sw = await stand(page);
  p.ok('Graphit: gespeichert und im Stand wg = g', (await gespeichert(page)).E.wg === 'g' && sw && sw.wg === 'g' && await page.locator('#es-body [data-h="wg"][data-v="g"][aria-pressed="true"]').count() === 1, JSON.stringify(sw && sw.wg));
  await page.click('#es-body [data-h="wg"][data-v="s"]'); await page.waitForTimeout(450);
  sw = await stand(page);
  p.ok('Schwarz: Feld weg, im Stand wg = s', !('wg' in (await gespeichert(page)).E) && sw && sw.wg === 's', JSON.stringify(sw && sw.wg));

  /* 3. Einstellungen → Cardio: mit Health „verbunden“, ohne Kurzbefehle; vor dem Verbinden ein Knopf, der die App fragt */
  await einstSeite(page, 'cardio');
  p.enthaelt('Cardio mit Health: verbunden, keine Kurzbefehle nötig', await text(page, '#es-body'), ['Apple Health', 'verbunden', 'Kurzbefehle brauchst du dafür nicht']);
  await ruf(page, 'info', { app: '2.0', health: 'kann', live: true }); await page.evaluate(() => window.__post.length = 0);
  await einstSeite(page, 'gym'); await einstSeite(page, 'cardio');
  await page.click('#es-body [data-h="hVerb"]');
  p.ok('Health noch nicht verbunden: Knopf bittet die App um Health', (await post(page)).some(m => m.art === 'health'));
  await ruf(page, 'info', { app: '2.0', health: 'an', live: true });

  /* 4. Gewicht nach Health: Der Stand trägt gw mit seinen Einträgen (die letzten 90 Tage). Ohne Health oder abgeschaltet: keines. */
  await page.evaluate(() => window.__post.length = 0);
  await page.evaluate(() => window.TrackHuelle.eingang([{ id: 'x0', art: 'notiz', x: 'Probe' }])); await page.waitForTimeout(450);
  let st = await stand(page);
  p.ok('Stand trägt die Gewichte für Health', st && st.gw && st.gw[am(10)] === 90.4 && st.gw[am(14)] === 90.8 && Object.keys(st.gw).length === 2, JSON.stringify(st && st.gw));
  p.ok('Stand trägt die Zahl der Notizen', st && st.nn === 1, String(st && st.nn));

  /* 5. Gewichte aus Health (andere Apps): am 12. neu → übernommen; am 14. hat er selbst eingetragen → bleibt 90,8; dieselbe Kennung später noch einmal → nichts */
  let n = await ruf(page, 'gewichte', [{ id: 'G1', d: am(12), kg: 90.55 }, { id: 'G2', d: am(14), kg: 91.2 }, { id: 'G3', d: am(16), kg: 91 }]);
  let g = await gespeichert(page);
  p.ok('Waage am 12. übernommen, der 14. bleibt seiner, die Zukunft zählt nicht', n === 1 && g.W.entries[am(12)] === 90.55 && g.W.entries[am(14)] === 90.8 && g.W.entries[am(16)] == null, n + ' · ' + JSON.stringify(g.W.entries));
  await page.evaluate(d => { const o = JSON.parse(localStorage.getItem('takt.v1')); o.W.entries[d] = null; localStorage.setItem('takt.v1', JSON.stringify(o)); }, am(12));
  await page.reload(); await page.waitForTimeout(300); await page.click('#ls-close'); await page.waitForTimeout(100);
  n = await page.evaluate(d => window.TrackHuelle.gewichte([{ id: 'G1', d, kg: 90.55 }]), am(12));
  p.ok('gelöscht und wieder geschickt: kommt nicht zurück', n === 0 && (await gespeichert(page)).W.entries[am(12)] == null, String(n));
  await einstSeite(page, 'gewicht');
  await ruf(page, 'info', { app: '2.0', health: 'an', live: true }); await einstSeite(page, 'cardio'); await einstSeite(page, 'gewicht');
  p.ok('Einstellungen → Gewicht: Schalter „Mit Apple Health abgleichen“', await page.locator('#es-body [data-h="hgw"][aria-checked="true"]').count() === 1);
  await page.click('#es-body [data-h="hgw"]'); await page.waitForTimeout(450);
  st = await stand(page);
  n = await ruf(page, 'gewichte', [{ id: 'G9', d: am(11), kg: 90 }]);
  p.ok('abgeschaltet: keine Gewichte im Stand, keine aus Health', st && !st.gw && n === 0, JSON.stringify(st && st.gw) + ' · ' + n);

  /* 6. Gym-Einheiten aus Health: wie gymUhr. Am 14., 3720 s, Puls 126,4 → 126. Dieselbe noch einmal speichert nichts neu. */
  await ruf(page, 'gyms', [{ id: 'hBBBB-2222', t: um(14, 18), s: 3720, pu: [126.4] }]);
  g = await gespeichert(page);
  p.ok('Gym-Einheit von der Uhr: 3720 s, Puls 126 am 14.', g.K.uhr && g.K.uhr[am(14)] && g.K.uhr[am(14)].s === 3720 && g.K.uhr[am(14)].hr === 126, JSON.stringify(g.K.uhr));
  const vor = await page.evaluate(() => localStorage.getItem('takt.v1'));
  await page.evaluate(() => { window.__gesp = 0; const s = localStorage.setItem.bind(localStorage); localStorage.setItem = (k, v) => { if (k === 'takt.v1') window.__gesp++; s(k, v); }; });
  await ruf(page, 'gyms', [{ id: 'hBBBB-2222', t: um(14, 18), s: 3720, pu: [126.4] }]);
  p.ok('dieselbe Einheit noch einmal: nichts gespeichert', (await page.evaluate(() => window.__gesp)) === 0 && vor === await page.evaluate(() => localStorage.getItem('takt.v1')));

  /* 7. Art aus der Mitteilung: „Zone 2“ für den Lauf mit dieser Kennung aus Health. Ein Lauf, der schon eine Art hat, behält sie. */
  await ruf(page, 'eingang', [{ id: 'm1', art: 'laufArt', h: 'AAAA-1111', a: 'z2' }]);
  g = await gespeichert(page);
  p.ok('Mitteilung „Zone 2“: der Lauf hat jetzt die Art z2', g.T.runs.r1.a === 'z2', JSON.stringify(g.T.runs.r1));
  await ruf(page, 'eingang', [{ id: 'm2', art: 'laufArt', h: 'AAAA-1111', a: 'is' }, { id: 'm3', art: 'laufArt', h: 'GIBTSNICHT', a: 'is' }, { id: 'm4', art: 'laufArt', h: 'AAAA-1111', a: 'quatsch' }]);
  g = await gespeichert(page);
  p.ok('… danach bleibt sie, fremde Kennung und falsche Art ändern nichts', g.T.runs.r1.a === 'z2' && Object.values(g.T.runs).filter(Boolean).length === 1, JSON.stringify(g.T.runs));

  /* 8. Tipp auf das Training auf dem Sperrbildschirm öffnet es; Tipp auf die Mitteilung nach dem Lauf öffnet Cardio */
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await page.waitForTimeout(100);
  await ruf(page, 'neu', 'training'); await page.waitForTimeout(200);
  p.ok('trackpunkt://neu/training öffnet das laufende Training', await page.evaluate(() => document.querySelector('#lsheet') ? document.querySelector('#lsheet').open : !!document.querySelector('dialog[open]')));
  await ruf(page, 'neu', 'training'); await page.waitForTimeout(100);
  p.ok('… und ist es schon offen, bleibt es offen', await page.evaluate(() => [...document.querySelectorAll('dialog[open]')].length === 1));
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await page.waitForTimeout(100);
  await ruf(page, 'neu', 'cardio'); await page.waitForTimeout(150);
  p.ok('trackpunkt://neu/cardio öffnet Cardio', await page.evaluate(() => location.hash === '#training' && document.querySelector('#v-training .subtabs [data-v="cardio"]').getAttribute('aria-pressed') === 'true'), await page.evaluate(() => location.hash));

  /* 9. Ohne iPhone-App 2.0 (keine Auskunft live, kein Health): keine neuen Zeilen in den Einstellungen */
  await ruf(page, 'info', { app: '1.8', health: 'fehlt' });
  await einstSeite(page, 'gym'); const la = await page.locator('#es-body [data-h="la"]').count();
  await einstSeite(page, 'gewicht'); const hgw = await page.locator('#es-body [data-h="hgw"]').count();
  p.ok('iPhone-App 1.8: kein Schalter für Sperrbildschirm und Health', la === 0 && hgw === 0, la + ' · ' + hgw);

  await p.ende(o.browser, o.fehler);
});
