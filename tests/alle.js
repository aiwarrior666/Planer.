// Alle Tests, vor jeder Veröffentlichung: node tests/alle.js
// Drei Reihen laufen gleichzeitig (jede in ihrem eigenen Browser), die zeitempfindliche Reihe „gesten“ danach allein: deutlich schneller als nacheinander.
// Die Ausgabe einer Reihe kommt am Stück, sobald sie fertig ist.
const { spawn } = require('child_process');
const path = require('path');
const { REIHEN } = require('./lib');

const schlecht = [];
const lauf = t => new Promise(fertig => {
  /* Eigene Prozessgruppe und „exit“ statt „close“ (3.12., Lauf bei GitHub hing 15 min): Nach dem Abbruch hielt der Browser der Reihe die Ausgabe offen, „close“ kam nie */
  const k = spawn(process.execPath, [path.join(__dirname, t + '.js')], { detached: true }), teile = [];
  const uhr = setTimeout(() => { teile.push(Buffer.from('  ABBRUCH ' + t + ': länger als 5 Minuten\n')); try { process.kill(-k.pid, 'SIGKILL'); } catch (e) {} }, 300000);
  k.stdout.on('data', d => teile.push(d)); k.stderr.on('data', d => teile.push(d));
  k.on('exit', code => { clearTimeout(uhr); try { process.kill(-k.pid, 'SIGKILL'); } catch (e) {} setTimeout(() => { process.stdout.write(Buffer.concat(teile)); if (code !== 0) schlecht.push(t); fertig(); }, 200); });
});
(async () => {
  const allein = REIHEN.filter(t => t === 'gesten'), rest = REIHEN.filter(t => t !== 'gesten');
  await Promise.all([0, 1, 2].map(async () => { while (rest.length) await lauf(rest.shift()); }));
  for (const t of allein) await lauf(t);
  console.log(schlecht.length ? '\nNICHT VERÖFFENTLICHEN: ' + schlecht.join(', ') + ' stimmt nicht.' : '\nAlle Tests stimmen.');
  process.exit(schlecht.length ? 1 : 0);
})();
