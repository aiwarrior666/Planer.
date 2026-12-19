// Messung des Glas-Rings am Bildschirmfoto (für tests/auswahl.js und tests/glas.js; keine eigene Reihe). Werte aus seinem Bild der Eingabeleiste, 17.12.
/* Von Hand festgelegt, aus seinem Bild (Grauwerte auf dem Grund 25, ein Wert je Gerätepixel):
   oben von außen nach innen: 48 (ein Pixel außen), 117 (die Linie), 75, 59 (zwei Pixel Schein), danach läuft es aus;
   unten von außen nach innen: 45, 109, 71, 57; an der Seite in halber Höhe: 14 (dunkles Pixel außen), dann leise, Linie 50, innen sofort der Grund.
   Auf einem anderen Grund g gilt dieselbe Deckkraft: Wert = g + (Bild − 25) / 230 × (Linienfarbe − g); Linienfarbe dunkel Weiß (255), hell die Tinte (11, 18, 32).
   Die Fläche ist durchsichtig: das Pixel in der Kapsel ist genau so wie eins daneben.
   Gegenfall: eine nicht gewählte Kapsel behält Fläche und Kante, Lage und Größe aller Kapseln bleiben, die Tippfläche bleibt. */
const BILD = { oben: [48, 117, 75, 59], unten: [45, 109, 71, 57], seite: 50, dunkel: 14 };
/* Fotografiert die Kapsel mit 6 px Rand und liest eine Spalte (kurz hinter der linken Rundung, dort steht oben und unten kein Text) und die Zeile in halber Höhe. */
async function profil(o, hp, sel, s) {
  const p = o.page;
  const b = await p.evaluate(q => { const e = document.querySelector(q); e.scrollIntoView({ block: 'center', inline: 'center' }); const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, sel);
  await p.waitForTimeout(250);
  const r = await p.evaluate(q => { const x = document.querySelector(q).getBoundingClientRect(); return { x: x.x, y: x.y, w: x.width, h: x.height }; }, sel);
  const clip = { x: Math.round(r.x) - 6, y: Math.round(r.y) - 6, width: Math.round(r.w) + 12, height: Math.round(r.h) + 12 };
  const buf = await p.screenshot({ clip });
  // Spalte: kurz hinter der linken Rundung; bei einem Kreis genau die Mitte (schon 1 px daneben fällt die Kante eines kleinen Kreises aus der Zeile)
  const xs = Math.round((6 + (r.w <= r.h + 1 ? r.w / 2 : r.h / 2 + 1)) * s), ys = Math.round((6 + r.h / 2) * s);
  return hp.evaluate(async ({ b64, xs, ys }) => {
    const im = new Image(); im.src = 'data:image/png;base64,' + b64; await im.decode();
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height).data, at = (px, py) => { const i = (py * c.width + px) * 4; return [d[i], d[i + 1], d[i + 2]]; };
    return { sp: Array.from({ length: c.height }, (_, y) => at(xs, y)), ze: Array.from({ length: c.width }, (_, k) => at(k, ys)) };
  }, { b64: buf.toString('base64'), xs, ys });
}
const hell3 = v => v[0] + v[1] + v[2];
/* Prüft ein Profil gegen sein Bild. dunkel = dunkles Aussehen (Linie weiß), sonst Linie in der Tinte. Gibt '' oder den ersten Unterschied zurück. */
function gegenBild(pr, s, dunkel, tol, innen) {
  const L = dunkel ? [255, 255, 255] : [11, 18, 32], G = dunkel ? [0, 0, 0] : [255, 255, 255], T = tol || 3;
  const sp = pr.sp, ze = pr.ze, ga = sp[2 * s];   // Grund außen: 4 px über der Kapsel
  let g = ga;
  const soll = (bild, ziel) => g.map((v, i) => v + (bild - 25) / 230 * ((ziel || L)[i] - v));
  const nah = (ist, s2, t) => ist.every((v, i) => Math.abs(v - s2[i]) <= (t || T));
  const txt = (was, ist, s2) => was + ': ' + ist.join(',') + ' statt ' + s2.map(v => Math.round(v)).join(',') + ' (Grund ' + g.join(',') + ')';
  // die Linie: das Pixel mit dem größten Abstand zum Grund im Bereich der oberen und der unteren Kante
  const weit = (arr, von, bis) => { let k = von; for (let i = von; i < bis; i++) if (Math.abs(hell3(arr[i]) - hell3(g)) > Math.abs(hell3(arr[k]) - hell3(g))) k = i; return k; };
  const o = weit(sp, 3 * s, 9 * s), u = weit(sp, sp.length - 9 * s, sp.length - 3 * s), l = weit(ze, 3 * s, 9 * s - 1);
  const fehler = [];
  // innen (Schwebendes mit eigener Fläche): Linie und Schein liegen auf der Fläche, gemessen 5 px hinter der linken Kante in halber Höhe; außen wird dann nur die Linie selbst geprüft
  if (innen) { g = ze[l + 5 * s];
    [[o, BILD.oben[1], 'oben Linie'], [o + 1, BILD.oben[2], 'oben 2. Pixel'], [o + 2, BILD.oben[3], 'oben 3. Pixel'], [u, BILD.unten[1], 'unten Linie'], [u - 1, BILD.unten[2], 'unten 2. Pixel'], [u - 2, BILD.unten[3], 'unten 3. Pixel']]
      .forEach(([i, bild, was]) => { if (!nah(sp[i], soll(bild))) fehler.push(txt(was, sp[i], soll(bild))); });
    if (!nah(ze[l], soll(BILD.seite), 5)) fehler.push(txt('Seite Linie', ze[l], soll(BILD.seite)));
    if (nah(g, ga, 2)) fehler.push('keine eigene Fläche: innen ' + g.join(',') + ' wie außen');
    return fehler.join(' · '); }
  [[o - 1, BILD.oben[0], 'oben außen'], [o, BILD.oben[1], 'oben Linie'], [o + 1, BILD.oben[2], 'oben 2. Pixel'], [o + 2, BILD.oben[3], 'oben 3. Pixel'],
   [u + 1, BILD.unten[0], 'unten außen'], [u, BILD.unten[1], 'unten Linie'], [u - 1, BILD.unten[2], 'unten 2. Pixel'], [u - 2, BILD.unten[3], 'unten 3. Pixel']]
    .forEach(([i, bild, was]) => { if (!nah(sp[i], soll(bild))) fehler.push(txt(was, sp[i], soll(bild))); });
  if (!nah(sp[o - 2], g, 1)) fehler.push(txt('zwei Pixel über der Linie', sp[o - 2], g));
  if (!nah(sp[u + 2], g, 1)) fehler.push(txt('zwei Pixel unter der Linie', sp[u + 2], g));
  // Seite: Linie leise, dahinter sofort der Grund, zwei Pixel davor das dunkle Pixel
  if (!nah(ze[l], soll(BILD.seite), 5)) fehler.push(txt('Seite Linie', ze[l], soll(BILD.seite)));
  const dk = g.map((v, i) => v + .44 * (G[i] - v));
  if (!nah(ze[l - 2], dk, 4)) fehler.push(txt('Seite außen', ze[l - 2], dk));
  // Fläche: 5 px hinter der linken Kante in halber Höhe (vor dem Text), genau der Grund
  if (!nah(ze[l + 5 * s], g, 1)) fehler.push(txt('Fläche', ze[l + 5 * s], g));
  return fehler.join(' · ');
}

module.exports = { BILD, profil, gegenBild, hell3 };
