// Gemeinsame Helfer für die Tests. Die App wird direkt als Datei geöffnet, ohne Server.
const { chromium } = require('playwright');
const path = require('path');

const APP = 'file://' + path.resolve(__dirname, '..', 'index.html');
/* Alle Testreihen in der Reihenfolge, in der alle.js (und am.js mit vorgetäuschtem Datum) sie laufen lässt */
const REIHEN = ['ablauf', 'pruefung', 'aufbau', 'klappen', 'gesten', 'eingabe', 'loeschen', 'notizen', 'arbeit', 'finanzen', 'gym', 'einheit', 'pause', 'auswahl', 'glas', 'design', 'rechnen', 'katalog', 'anleitung', 'verlauf', 'bereiche', 'einstellungen', 'termine', 'haendler', 'monat', 'huelle', 'uhr', 'haptik', 'speicher', 'update', 'cardio', 'iphone2', 'audit', 'audit2', 'pflichten', 'server', 'gesundheit', 'schlaf', 'dropsuper', 'anpassen', 'alter', 'ebenen', 'darstellung', 'tausch', 'nachtrag', 'generator', 'progression', 'start', 'entlastung'];
const pad = n => String(n).padStart(2, '0');
/* Datum als YYYY-MM-DD, n Tage zurück */
const tag = (n = 0) => { const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
/* Monat als YYYY-MM, n Monate zurück */
const monat = (n = 0) => { const d = new Date(), x = new Date(d.getFullYear(), d.getMonth() - n, 1); return x.getFullYear() + '-' + pad(x.getMonth() + 1); };
const zahl = n => Math.round(n).toLocaleString('de-DE');

/* Öffnet die App. Ohne o.bewegung läuft sie mit „Bewegung reduzieren“: Dann zählen Zahlen nicht hoch, und Prüfungen lesen sofort den Endwert.
    o.daten wird einmal nach dem Laden gespeichert und die Seite neu geladen.
    o.uhr (ein Date) stellt die Uhr der Seite auf diesen Zeitpunkt; die Zeit läuft von dort normal weiter. Die Uhr von Node bleibt, wie sie ist:
    tag() und monat() rechnen weiter mit dem echten Datum.
    o.zone (z. B. 'Europe/Berlin') stellt die Zeitzone der Seite; ohne Angabe gilt die des Rechners.
   Nicht per Start-Skript mit Merker einspielen: Der Test-Browser vergisst den Merker gelegentlich und überschreibt dann die Daten der App. */
async function oeffnen(o = {}) {
  /* Bis v302 las die App beim ersten Start die fest eingebauten Pläne des Nutzers ein (Block start-gym), aber nicht in einem ferngesteuerten Browser (navigator.webdriver).
     Seit G3 gibt es sie nicht mehr; o.historie bleibt für Tests, die einen echten ersten Start nachstellen (der Test-Browser gibt sich nicht als ferngesteuert zu erkennen).
     Nicht über ein Start-Skript mit Merker im Speicher lösen: Damit ging im Test-Browser bei jedem zweiten Neuladen der ganze Speicher verloren (v89 ausprobiert). */
  /* o.echt (17.12.): Der Browser läuft wirklich in der Schärfe o.schaerfe (Startschalter), statt sie nur nachzuahmen. Mit nachgeahmter Schärfe über 1 zeichnet der Test-Browser
     Milchglas (backdrop-filter) am rechten und unteren Rand eines Teils nicht weich: Dahinter Liegendes scheint dort scharf durch, die Fläche wirkt ungleichmäßig. Auf einem echten Gerät
     und mit o.echt passiert das nicht. Für jedes Foto von Schwebendem (Leiste, Menü, Hinweis) und jede Messung daran o.echt setzen. */
  const echt = o.echt ? { args: ['--force-device-scale-factor=' + (o.schaerfe || 1), '--window-size=' + (o.breite || 390) + ',' + (o.hoehe || 844)] } : null;
  const browser = await chromium.launch(o.start || echt || (o.historie ? { args: ['--disable-blink-features=AutomationControlled'] } : {}));
  const ctx = await browser.newContext({ viewport: echt ? null : { width: o.breite || 390, height: o.hoehe || 844 }, deviceScaleFactor: echt ? undefined : o.schaerfe || 1, colorScheme: o.hell ? 'light' : 'dark', acceptDownloads: true, hasTouch: !!o.finger, reducedMotion: o.bewegung ? 'no-preference' : 'reduce', timezoneId: o.zone });
  if (o.uhr) await ctx.clock.install({ time: o.uhr });
  /* Die Frage nach der Reserve liegt seit v140 als Ebene über dem ganzen Training und fängt jeden Tipp ab. Tests, die nur Sätze abhaken, sehen sie deshalb nicht (wie bis v139 die Reihe unter den Sätzen,
     die nichts verdeckte): Sie bleibt im Aufbau, nur unsichtbar. o.reserve zeigt sie (tests/gym.js, Reserve je Satz). */
  if (!o.reserve) await ctx.addInitScript(() => addEventListener('DOMContentLoaded', () => { const st = document.createElement('style'); st.textContent = '.l-resv{display:none!important}'; document.head.appendChild(st); }));
  if (o.skript) await ctx.addInitScript(o.skript);   // läuft vor jedem Laden der Seite, z. B. um die iPhone-Hülle nachzustellen
  const page = await ctx.newPage(), fehler = [];
  page.on('pageerror', e => fehler.push('Seitenfehler: ' + e.message + (process.env.STAPEL ? e.stack : '')));
  await page.goto(o.url || APP); await page.waitForTimeout(300);
  /* Läufe haben seit v159 eine Art (Zone 2 oder Intervall/Schwelle); ohne Art stehen sie auf keiner Seite. Läufe in o.daten ohne Art gelten hier als Zone 2, außer mit o.ohneArt
     (tests/cardio.js prüft die Frage nach der Art). Die Ebene der Frage ist wie die der Reserve unsichtbar, solange o.reserve fehlt. */
  if (o.daten && o.daten.T && o.daten.T.runs && !o.ohneArt) { const r = o.daten.T.runs; for (const id in r) if (r[id] && !r[id].a) r[id].a = 'z2'; }
  if (o.daten) { await page.evaluate(d => localStorage.setItem('takt.v1', JSON.stringify(d)), o.daten); await page.reload(); await page.waitForTimeout(300); }
  return { browser, ctx, page, fehler };
}
const text = (page, sel) => page.evaluate(q => [...document.querySelectorAll(q)].map(e => e.innerText.replace(/\s+/g, ' ').trim()).join(' | '), sel);
/* Ein offenes Blatt einer Ebene (ansheet, v278) deckt die Leiste wie jedes Blatt; zum Wechseln des Bereichs schließen die Tests es vorher */
const bereich = async (page, name) => { await page.evaluate(() => { const d = document.querySelector('#ansheet'); if (d && d.open) d.close(); }); return page.click('.tab[data-view="' + name + '"]'); };
/* Finanzen in Ebenen (v271, seit v278 als Blatt ansheet): zurück auf die Seite ('', Blatt zu) oder das Blatt 'aus', 'ein', 'fix' öffnen */
const EBN = { Ausgaben: 'aus', Einnahmen: 'ein', Fixkosten: 'fix' };
const ebene = async (page, v) => {
  const ist = await page.evaluate(n => { const d = document.querySelector('#ansheet'); return d.open && !d.classList.contains('zu') ? n[document.querySelector('#an-title').textContent] || '?' : ''; }, EBN);
  if (ist === v) return;
  if (ist) { await page.evaluate(() => document.querySelector('#ansheet').close()); await page.waitForTimeout(50); }
  if (v) { await page.click('#v-haushalt [data-m="eb"][data-v="' + v + '"]'); await page.waitForTimeout(80); }
};
const gespeichert = page => page.evaluate(() => JSON.parse(localStorage.getItem('takt.v1') || '{}'));
const blaetterZu = page => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
/* Zahl im Blatt „Zahl wählen“ (Gewicht, Wiederholungen, Ziel im laufenden Training): Knopf antippen, Ziffern über die Tastatur des Rechners, Enter übernimmt */
async function zahlWahl(page, sel, wert) { await page.click(sel); await page.keyboard.type(String(wert)); await page.keyboard.press('Enter'); await page.waitForTimeout(80); }
/* Einstellungen öffnen (v106): Sicherung und Version liegen hinter dem Zahnrad oben auf Heute. Ist das Blatt schon offen, bleibt es so. */
async function einstellungen(page) { if (await page.evaluate(() => document.querySelector('#esheet').open)) return; await page.click('.tab[data-view="heute"]'); await page.click('#gear'); await page.waitForTimeout(80); }
/* Einstellungen wie iOS (v149): Unterseite öffnen (darst, ber, heute, gym, kal, planer) oder mit '' zurück zur ersten Seite. Öffnet die Einstellungen, wenn nötig. */
/* Seit v213 öffnet das Zahnrad eines Bereichs dessen Seite (gym, gstat, cardio, gewicht, fin, planer); auf Heute stehen nur die allgemeinen. */
const E_BER = { gym: ['training', 'kraft'], gstat: ['training', 'kraft'], gger: ['training', 'kraft'], gnie: ['training', 'kraft'], cardio: ['training', 'cardio'], gewicht: ['gewicht'], fin: ['haushalt'], planer: ['routinen'] };
/* Unterseiten der Seite Gym: der Weg dorthin (Nie vorschlagen liegt unter Ausstattung) */
const E_WEG = { gstat: ['gstat'], gger: ['gger'], gnie: ['gger', 'gnie'] };
async function einstSeite(page, seite) {
  if (E_BER[seite]) {
    const [v, sub] = E_BER[seite], offen = await page.evaluate(() => document.querySelector('#esheet').open && document.querySelector('#es-body').dataset.seite);
    if (offen === seite) return;
    const weg = E_WEG[seite] || [], geh = async () => { for (const s of weg) { await page.click('#es-body [data-h="seite"][data-v="' + s + '"]'); await page.waitForTimeout(40); } };
    if (offen === 'gym' && weg.length) return geh();
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await page.click('.tab[data-view="' + v + '"]');
    if (sub && await page.$('#v-training .subtabs [data-v="' + sub + '"]')) await page.click('#v-training .subtabs [data-v="' + sub + '"]');
    await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
    await page.click('#gear'); await page.waitForTimeout(80);
    await geh();
    return;
  }
  if (E_BER[await page.evaluate(() => document.querySelector('#esheet').open && document.querySelector('#es-body').dataset.seite)]) await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await einstellungen(page);
  const jetzt = await page.evaluate(() => document.querySelector('#es-body').dataset.seite || '');
  if (jetzt === seite) return;
  if (jetzt) { await page.click('#es-zur'); await page.waitForTimeout(40); }
  if (seite) { await page.click('#es-body [data-h="seite"][data-v="' + seite + '"]'); await page.waitForTimeout(40); }
}
/* Zeilen der ersten Seite (Namen der Unterseiten) */
const einstZeilen = page => page.evaluate(() => [...document.querySelectorAll('#es-body [data-h="seite"] .l')].map(x => x.textContent).join(' | '));
const nachOben = page => page.evaluate(() => { document.querySelector('#scroll').scrollTop = 0; });
const nachUnten = page => page.evaluate(() => { const s = document.querySelector('#scroll'); s.scrollTop = s.scrollHeight; });

/* Fingerzug von (x0, y0) nach (x1, y1) in ms Millisekunden, als echte Berührung (braucht oeffnen({ finger: true })) */
async function wischen(ctx, page, x0, y0, x1, y1, ms = 120) {
  const c = await ctx.newCDPSession(page), n = 6;
  await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: x0, y: y0 }] });
  for (let i = 1; i <= n; i++) { await page.waitForTimeout(ms / n); await c.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x0 + (x1 - x0) * i / n, y: y0 + (y1 - y0) * i / n }] }); }
  await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await c.detach(); await page.waitForTimeout(350);
}
/* Sammelt Prüfungen und beendet den Test mit Fehlercode, wenn eine nicht stimmt */
function pruefer(name) {
  let n = 0, falsch = 0;
  console.log('== ' + name + ' ==');
  return {
    ok(label, bedingung, detail) { n++; if (!bedingung) falsch++; console.log((bedingung ? '  ok      ' : '  FALSCH  ') + label + (detail !== undefined && !bedingung ? '\n            ' + detail : '')); },
    enthaelt(label, ist, soll) { this.ok(label, soll.every(s => ist.includes(s)), 'ist: ' + ist + '\n            soll enthalten: ' + soll.join(' · ')); },
    async ende(browser, fehler) {
      if (browser) await browser.close();
      (fehler || []).forEach(f => console.log('  FALSCH  ' + f));
      const schlecht = falsch + (fehler || []).length;
      console.log(schlecht ? '-- ' + name + ': ' + schlecht + ' von ' + n + ' Prüfungen stimmen nicht' : '-- ' + name + ': alle ' + n + ' Prüfungen stimmen');
      process.exit(schlecht ? 1 : 0);
    }
  };
}
/* Fängt Abbrüche ab (z. B. Knopf nicht gefunden), damit der Test eine lesbare Meldung liefert */
function lauf(fn) { fn().catch(e => { console.log('  ABBRUCH ' + String(e.message).split('\n')[0] + (process.env.STAPEL ? '\n' + e.stack : '')); process.exit(1); }); }

module.exports = { APP, REIHEN, tag, monat, zahl, pad, oeffnen, text, bereich, ebene, gespeichert, blaetterZu, zahlWahl, einstellungen, einstSeite, einstZeilen, nachOben, nachUnten, wischen, pruefer, lauf };
