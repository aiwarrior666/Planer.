// Testreihen an Grenztagen des Kalenders: node tests/grenzen.js [reihe …]   (ohne Reihen: gym)
// Für jede Änderung an Rechnungen mit Datum (Monat, Jahr, Fenster über Tage, „laufender Monat“). Fehler dort lagen bisher an genau diesen Tagen (Code-Review 4.12.:
// Einheit am 1. eines Monats mit 31 Tagen zählte nirgends; Prozent im laufenden Monat ohne Einheit). Je Tag ruft es tests/am.js auf, drei Tage gleichzeitig.
const { spawn } = require('child_process'), path = require('path');
const TAGE = ['2026-12-31', '2027-01-01', '2027-02-01', '2027-02-28', '2027-03-01', '2027-03-31', '2028-02-29'];   // Monats- und Jahresende, Jahresanfang, Februar, Schaltjahr
const reihen = process.argv.slice(2).length ? process.argv.slice(2) : ['gym'], tage = TAGE.slice(), schlecht = [];
const lauf = tag => new Promise(fertig => {
  const k = spawn(process.execPath, [path.join(__dirname, 'am.js'), tag, ...reihen]), teile = [];
  k.stdout.on('data', d => teile.push(d)); k.stderr.on('data', d => teile.push(d));
  k.on('exit', code => { const t = Buffer.concat(teile).toString(); process.stdout.write('== ' + tag + ' ==\n' + t.split('\n').filter(z => !/^\s+ok\s/.test(z)).join('\n') + '\n'); if (code !== 0) schlecht.push(tag); fertig(); });
});
(async () => {
  await Promise.all([0, 1, 2].map(async () => { while (tage.length) await lauf(tage.shift()); }));
  console.log(schlecht.length ? '\nGRENZTAGE: ' + schlecht.sort().join(', ') + ' stimmt nicht.' : '\nAn allen Grenztagen stimmen: ' + reihen.join(', ') + '.');
  process.exit(schlecht.length ? 1 : 0);
})();
