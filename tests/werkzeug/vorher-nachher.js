// Vorher/Nachher (17.12.): dieselben Seiten und Blätter an zwei Ständen fotografieren, mit denselben Beispieldaten und fester Uhr.
// node tests/werkzeug/vorher-nachher.js <ordner mit index.html | jetzt> <name> <ordner für die Bilder> [hell]     danach vorher-nachher.py für die Tafeln
const fs = require('fs'); const { oeffnen, bereich } = require('../lib'); const { beispiel } = require('../daten');
const WO = process.argv[2], NAME = process.argv[3], AUS = (process.argv[4] || '.').replace(/\/?$/, '/'), HELL = process.argv.includes('hell'); fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const o = await oeffnen({ daten: beispiel(), schaerfe: 2, echt: true, hell: HELL, url: WO === 'jetzt' ? undefined : 'file://' + WO + '/index.html' }), p = o.page, liste = [];
  const kurz = ms => p.waitForTimeout(ms || 450);
  const foto = async (key, titel) => { await kurz(350); await p.screenshot({ path: AUS + NAME + '-' + key + '.png' }); liste.push([key, titel]); };
  const zu = async () => { await p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close())); await kurz(300); };
  const sub = async (b, v) => { await bereich(p, b); await kurz(); if (v) { await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(() => 0); await kurz(); } await p.evaluate(() => scrollTo(0, 0)); };
  const runter = async px => { await p.mouse.move(195, 500); await p.mouse.wheel(0, px); await kurz(500); };
  await sub('heute'); await foto('heute', 'Heute');
  await sub('training', 'kraft'); await foto('gym', 'Training · Gym'); await runter(520); await foto('gym2', 'Training · Gym, weiter unten');
  await sub('training', 'cardio'); await foto('cardio', 'Training · Cardio');
  await sub('training', 'fort'); await foto('fort', 'Training · Fortschritt');
  await sub('gewicht'); await foto('gesundheit', 'Gesundheit'); await runter(420); await foto('gesundheit2', 'Gesundheit, weiter unten');
  await sub('haushalt'); await foto('finanzen', 'Finanzen'); await runter(480); await foto('finanzen2', 'Finanzen, weiter unten');
  await sub('routinen'); await foto('planer', 'Planer');
  for (const v of ['woche', 'work', 'uni']) { await p.click('#v-routinen .subtabs button[data-v="' + v + '"]').catch(() => 0); await kurz(); await foto('planer-' + v, 'Planer · ' + v); }
  await sub('heute'); await p.click('#gear'); await kurz(500); await foto('einstellungen', 'Blatt Einstellungen'); await zu();
  await sub('gewicht'); await p.click('#v-gewicht [data-w="add"]').catch(() => 0); await kurz(500); await foto('wiegen', 'Blatt Wiegen'); await zu();
  await sub('haushalt'); await p.click('.add'); await kurz(500); await foto('ausgabe', 'Blatt Ausgabe'); await zu();
  await sub('routinen'); await p.click('#v-routinen .subtabs button').catch(() => 0); await kurz(); await p.click('#v-routinen [data-n="newnote"]').catch(() => 0); await kurz(500); await foto('notiz', 'Blatt Notiz'); await zu();
  await sub('training', 'kraft'); await p.click('#v-training h2.sec [data-k="ordnen"]'); await kurz(500); await foto('plan', 'Blatt Plan');
  await p.click('#osheet [data-o="uebungen"]').catch(() => 0); await kurz(250); await p.click('#osheet [data-k="ex"]'); await kurz(500); await foto('uebung', 'Blatt der Übung'); await zu();
  await p.click('#v-training .rows.one .row'); await kurz(600); await foto('laeuft', 'Training läuft');
  await p.click('#l-items [data-la="menu"]').catch(() => 0); await kurz(500); await foto('menue', 'Menü im Training'); await zu();
  fs.writeFileSync(AUS + 'liste.json', JSON.stringify(liste));
  console.log(NAME, liste.length, 'Fotos', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
