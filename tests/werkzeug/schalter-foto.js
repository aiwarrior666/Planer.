// Jeder Schalter (.seg2) in jedem Bereich als Streifen: node foto2.js <ordner mit index.html | jetzt> <name> [hell]
const fs = require('fs');
const { oeffnen, bereich } = require('/home/user/Track./tests/lib'); const { beispiel } = require('/home/user/Track./tests/daten');
const WO = process.argv[2], NAME = process.argv[3], HELL = process.argv.includes('hell'), M = HELL ? 'hell' : 'dunkel';
const AUS = __dirname + '/s2/'; fs.mkdirSync(AUS, { recursive: true });
(async () => {
  const o = await oeffnen({ daten: beispiel(), schaerfe: 3, echt: true, hell: HELL, url: 'file://' + (WO === 'jetzt' ? '/home/user/Track.' : WO) + '/index.html' }), p = o.page;
  const liste = [];
  // alle sichtbaren Schalter in einem Kasten (Ansicht oder Blatt) nacheinander in die Mitte holen und als Streifen fotografieren
  const streifen = async (kasten, key, titel) => {
    const n = await p.evaluate(k => [...document.querySelectorAll(k + ' .seg2')].filter(e => e.offsetParent).length, kasten);
    for (let i = 0; i < n; i++) {
      const r = await p.evaluate(([k, i]) => {
        const e = [...document.querySelectorAll(k + ' .seg2')].filter(e => e.offsetParent)[i]; e.scrollIntoView({ block: 'center' });
        const q = e.getBoundingClientRect(); return { y: q.top, h: q.height, t: [...e.querySelectorAll('button')].map(b => b.textContent.trim().replace(/([a-zäöü])\d+$/, '$1')).join(' | ') };
      }, [kasten, i]);
      await p.waitForTimeout(250);
      const y = Math.max(0, Math.min(844 - 190, Math.round(r.y + r.h / 2 - 95)));
      const name = key + '-' + i; await p.screenshot({ path: AUS + NAME + '-' + M + '-' + name + '.png', clip: { x: 0, y, width: 390, height: 190 } });
      liste.push([name, titel + ': ' + r.t]);
    }
  };
  for (const [b, bt] of [['heute', 'Heute'], ['training', 'Training'], ['gewicht', 'Gesundheit'], ['haushalt', 'Finanzen'], ['routinen', 'Planer']]) {
    await bereich(p, b).catch(e => console.log(b, e.message.slice(0, 60))); await p.waitForTimeout(500);
    const subs = await p.evaluate(b => [...document.querySelectorAll('#v-' + b + ' .subtabs button')].map(x => [x.dataset.v, x.textContent.trim()]), b);
    if (b === 'routinen') { await p.click('#v-routinen [data-r="sub"][data-v="work"]').catch(e => console.log('work', e.message.slice(0, 60))); await p.waitForTimeout(450); await streifen('#v-' + b, b + '-work', bt + ' · Arbeit'); continue; }
    if (!subs.length) { await streifen('#v-' + b, b, bt); continue; }
    for (const [v, t] of subs) {
      await p.click('#v-' + b + ' .subtabs button[data-v="' + v + '"]').catch(e => console.log(b, v, e.message.slice(0, 60))); await p.waitForTimeout(450);
      await streifen('#v-' + b, b + '-' + v, bt + ' · ' + t);
    }
  }
  // Blätter: Plan (Übungen | Einheiten), Blatt der Übung (Verlauf | Anleitung, Monat | Jahr)
  await bereich(p, 'training'); await p.waitForTimeout(300); await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(400);
  await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(450); await streifen('#osheet', 'plan', 'Blatt Plan');
  await p.click('#osheet [data-o="uebungen"]').catch(() => 0); await p.waitForTimeout(300); await p.click('#osheet [data-k="ex"]').catch(e => console.log('ex', e.message.slice(0, 60))); await p.waitForTimeout(500);
  await streifen('#xsheet', 'uebung', 'Blatt der Übung');
  fs.writeFileSync(AUS + 'liste-' + NAME + '.json', JSON.stringify(liste));
  console.log(NAME, M, liste.length, 'Streifen', o.fehler.join('|') || 'ohne Fehler'); await o.browser.close();
})();
