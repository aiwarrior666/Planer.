// Wischgesten und Graphen: Blatt nach unten wegziehen, zwischen Monaten wischen, Wert im Graphen ablesen.
// Die Berührungen sind echte Touch-Ereignisse des Test-Browsers. Ob es sich auf dem iPhone gut anfühlt, zeigt das nicht.
const { oeffnen, text, bereich, wischen, pruefer, lauf, monat } = require('./lib');
const { beispiel } = require('./daten');

const MON = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const name = ym => MON[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);

lauf(async () => {
  const P = pruefer('Gesten'), { browser, ctx, page, fehler } = await oeffnen({ finger: true, bewegung: true, daten: beispiel() });
  const titel = () => text(page, '#v-haushalt .mnav b');
  const offen = sel => page.evaluate(q => document.querySelector(q).open, sel);

  // --- Wechsel des Bereichs (v105, sein „ganz kurzer Mikro-Reset, als würde es neu laden“): nichts blendet ein, weder beim Tipp noch 0,7 s später, wenn die Klasse neu geht.
  //     Gemessen wird Bild für Bild eine Sekunde lang: Der Bereich und sein erstes Teil bleiben die ganze Zeit voll sichtbar. Bis v104 fiel der Bereich nach 0,7 s auf rund 0,4.
  //     Seit v163 blendet der Bereich beim Wechsel einmal kurz über (0,2 s, wie in iOS; v161 und v162: Teile stiegen auf). Gemessen wird deshalb ab 0,3 s:
  //     Ein zweites Einblenden, auch 0,7 s nach dem Tipp, darf es weiter nicht geben. Seine Teile blenden nie für sich ein (erstes Teil von Anfang an voll deckend).
  const ruhig = (sel, ab = 0) => page.evaluate(([q, ab]) => new Promise(fertig => { const v = document.querySelector(q), t0 = performance.now(); let min = 1;
    const lies = () => { const t = performance.now() - t0; min = Math.min(min, t < ab ? 1 : +getComputedStyle(v).opacity, +getComputedStyle(v.firstElementChild).opacity); if (t < ab + 1000) requestAnimationFrame(lies); else fertig(min); };
    lies(); }), [sel, ab]);
  await page.click('.tab[data-view="gewicht"]'); const minG = await ruhig('#v-gewicht', 300);
  await page.click('.tab[data-view="routinen"]'); const minP = await ruhig('#v-routinen', 300);
  P.ok('Bereich wechseln: der Bereich blendet einmal kurz über, seine Teile nie für sich, und danach blendet nichts ein zweites Mal ein, auch nicht 0,7 s später', minG === 1 && minP === 1, minG + ' · ' + minP);

  // --- Linse in der Leiste ziehen (Entwurf „Aurora“): vom gewählten Bereich seitlich über die Leiste ziehen, beim Loslassen öffnet der Bereich unter dem Finger.
  //     Die Leiste ist 390 − 2 × 14 = 362 px breit, fünf Bereiche zu je (362 − 8) ÷ 5 = 70,8 px: Planer liegt um x = 124, Gewicht um 195, Finanzen um 266. y = 800 liegt in der Leiste.
  const sicht = () => page.evaluate(() => document.body.dataset.v);
  await wischen(ctx, page, 124, 800, 266, 800);
  P.ok('Linse von Planer nach Finanzen gezogen: Finanzen ist offen, die Linse liegt wieder genau unter dem Knopf', (await sicht()) === 'haushalt' && await page.evaluate(() => { const l = document.querySelector('.tabs-in'); return !l.classList.contains('zieht') && l.style.getPropertyValue('--i') === '3'; }), await sicht());
  await wischen(ctx, page, 266, 800, 262, 800);
  P.ok('4 px Zug bleibt ein Tipp: Es wechselt nichts', (await sicht()) === 'haushalt');
  await wischen(ctx, page, 266, 800, 195, 660);
  P.ok('nach oben aus der Leiste gezogen (mehr als 60 px über ihr): Es wechselt nichts, die Linse geht zurück', (await sicht()) === 'haushalt' && await page.evaluate(() => document.querySelector('.tabs-in').style.getPropertyValue('--i') === '3'));
  await page.click('.tab[data-view="routinen"]');

  // --- Große Zahl zählt beim Wechsel des Bereichs hoch (Entwurf „Aurora“, zaehl()): Bild für Bild mitgelesen. Sie beginnt bei 70 % ihres Werts, steigt nur und endet genau bei dem Wert,
  //     der im laufenden Monat ausgegeben ist (seit v269, sein Wort: „als große Zahl immer die flexiblen Ausgaben“): hier unabhängig aus den gespeicherten Buchungen gerechnet,
  //     alle Buchungen des Monats außer Einnahmen und Umbuchungen, auf ganze Euro gerundet.
  await page.click('.tab[data-view="heute"]'); await page.waitForTimeout(800);
  const ausgegeben = () => page.evaluate(() => { const o = JSON.parse(localStorage.getItem('takt.v1')), d = new Date(), ym = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    let c = 0; Object.values((o.MY[ym.slice(0, 4)] || {}).tx || {}).forEach(t => { if (t && t.d.slice(0, 7) === ym && t.k !== 'in' && t.k !== 'tr') c += t.a; });
    return Math.round(c / 100).toLocaleString('de-DE'); });
  const uebrig = await ausgegeben();   // Name aus der Zeit vor v269 belassen: der Sollwert der großen Zahl
  const lesen = tipp => page.evaluate(q => new Promise(fertig => {
    const wert = t => +t.replace(/\./g, '').replace(',', '.').replace('−', '-'), alt = wert(document.querySelector('#v-haushalt .hero h1 .num').textContent);
    document.querySelector(q).click();
    const n = document.querySelector('#v-haushalt .hero h1 .num'), texte = [], t0 = performance.now();   // gelesen wird ab dem ersten Bild nach dem Tipp
    const lies = () => { if (texte[texte.length - 1] !== n.textContent) texte.push(n.textContent); if (performance.now() - t0 < 900) requestAnimationFrame(lies); else fertig({ alt, texte, w: texte.map(wert), ende: texte[texte.length - 1] }); };
    requestAnimationFrame(lies); }), tipp);
  const zaehlt = await lesen('.tab[data-view="haushalt"]'), zEnde = zaehlt.w[zaehlt.w.length - 1];
  P.ok('große Zahl zählt hoch: beginnt bei 70 % ihres Werts, steigt nur, endet genau bei den Ausgaben des Monats', zaehlt.texte.length > 3 && zaehlt.w[0] >= 0.7 * zEnde - 1 && zaehlt.w[0] < 0.85 * zEnde &&   /* das erste gelesene Bild liegt kurz nach dem Start bei 70 % */ zaehlt.w.every((w, i) => i === 0 || w >= zaehlt.w[i - 1]) && zaehlt.ende === uebrig && /^[\d.]+$/.test(uebrig) && +uebrig.replace(/\./g, '') > 0,
    JSON.stringify([uebrig, zaehlt.texte.slice(0, 3), zaehlt.texte.length]));
  // --- Große Zahl rollt vom alten auf den neuen Wert, wenn sich die Ansicht ändert (hier: Tipp auf „Monat davor“ im Budget, dann zurück). Sie beginnt beim alten Wert (kein Aufblitzen des neuen),
  //     bewegt sich Bild für Bild nur in eine Richtung und endet beim neuen; zurückgeblättert endet sie wieder genau beim Wert aus der Übersicht auf Heute.
  const hin = await lesen('#v-haushalt .mnav [data-m="prev"]'), hEnde = hin.w[hin.w.length - 1], ri = Math.sign(hEnde - hin.alt);
  P.ok('große Zahl rollt beim Monatswechsel: beginnt beim alten Wert, läuft nur in eine Richtung zum neuen', hin.alt === zEnde && hEnde !== hin.alt && hin.w.length > 3 && hin.w[0] === hin.alt && hin.w.every((w, i) => i === 0 || (w - hin.w[i - 1]) * ri >= 0), JSON.stringify([hin.alt, hin.w.slice(0, 4), hEnde, hin.w.length]));
  const her = await lesen('#v-haushalt .mnav [data-m="next"]');
  P.ok('zurückgeblättert: beginnt beim Wert des Vormonats und endet genau bei den Ausgaben des Monats', her.w[0] === hEnde && her.ende === uebrig, JSON.stringify([her.w[0], her.ende]));
  // --- … und nach einem Eintrag: eine Ausgabe von 12,00 € hebt „Ausgegeben“ um genau 12 (gerechnet wird mit dem Wert, der vorher dastand).
  //     Die Zahl beginnt beim alten Wert, steigt nur und endet 12 darüber.
  await page.waitForTimeout(300);
  const vorEintrag = +uebrig.replace(/\./g, '');
  await page.click('#v-haushalt [data-m="add"]'); await page.fill('#m-amt', '12'); 
  const nachEintrag = await page.evaluate(() => new Promise(fertig => {
    const wert = t => +t.replace(/\./g, '').replace(',', '.').replace('−', '-');
    document.querySelector('#m-save').click();
    const w = [], t0 = performance.now();
    const lies = () => { const x = wert(document.querySelector('#v-haushalt .hero h1 .num').textContent); if (w[w.length - 1] !== x) w.push(x); if (performance.now() - t0 < 900) requestAnimationFrame(lies); else fertig(w); };
    requestAnimationFrame(lies); }));
  P.ok('nach einer Ausgabe von 12 € rollt „Ausgegeben“ vom alten Wert auf genau 12 mehr', nachEintrag.length > 3 && nachEintrag[0] === vorEintrag && nachEintrag.every((w, i) => i === 0 || w >= nachEintrag[i - 1]) && nachEintrag[nachEintrag.length - 1] === vorEintrag + 12 && (await ausgegeben()) === (vorEintrag + 12).toLocaleString('de-DE'), JSON.stringify([vorEintrag, nachEintrag.slice(0, 3), nachEintrag[nachEintrag.length - 1]]));
  await page.click('.tab[data-view="routinen"]');

  // --- Zwischen Monaten wischen (Budget) ---
  await bereich(page, 'haushalt');
  P.ok('Start: laufender Monat', (await titel()) === name(monat(0)));
  // gewischt wird auf Höhe der großen Zahl: Seit v165 liegt in der Mitte der Seite der Graph des Monats, und auf einem Graphen liest ein Zug Werte ab statt zu blättern (wie im Gewicht).
  // Die Höhe wird gemessen (seit v270 ohne Wochenleiste darüber; vorher fest 330 px)
  const zy = await page.evaluate(() => { const r = document.querySelector('#v-haushalt .hero h1').getBoundingClientRect(); return Math.round(r.top + r.height / 2); });
  await wischen(ctx, page, 300, zy, 80, zy + 5);
  P.ok('nach links im laufenden Monat: bleibt (kein Monat in der Zukunft)', (await titel()) === name(monat(0)));
  await wischen(ctx, page, 80, zy, 300, zy + 5);
  P.ok('nach rechts: Vormonat', (await titel()) === name(monat(1)));
  // Nach dem Schieben des Monats (0,28 s) geht die Klasse go-p wieder: Danach darf nichts ein zweites Mal einblenden (bis v104 tat es das, wie nach dem Wechsel des Bereichs)
  const minM = await ruhig('#v-haushalt');
  P.ok('nach dem Wischen blendet der Bereich nicht ein zweites Mal ein', minM === 1, String(minM));
  await wischen(ctx, page, 300, zy, 80, zy + 5);
  P.ok('nach links: wieder der laufende Monat', (await titel()) === name(monat(0)));
  await wischen(ctx, page, 200, 300, 215, 600);
  P.ok('senkrecht scrollen wechselt den Monat nicht', (await titel()) === name(monat(0)));
  await wischen(ctx, page, 5, 330, 250, 335);
  P.ok('vom linken Rand: wechselt nicht (dort wischt iOS zurück)', (await titel()) === name(monat(0)));
  await page.evaluate(() => { document.querySelector('#scroll').scrollTop = 0; });

  // --- Die große Zahl zählt beim Blättern kurz hoch (Vormonat und laufender Monat haben verschiedene Werte) ---
  const zahl = () => text(page, '#v-haushalt .hero .num');
  const ziel = await zahl();
  await page.click('#v-haushalt .mnav [data-m="prev"]'); await page.waitForTimeout(700); const vor = await zahl();
  await page.click('#v-haushalt .mnav [data-m="next"]'); await page.waitForTimeout(110); const mitten = await zahl();
  await page.waitForTimeout(600);
  P.ok('beim Blättern läuft die Zahl: unterwegs ein Zwischenwert', vor !== ziel && mitten !== ziel && mitten !== vor, JSON.stringify({ vor, mitten, ziel }));
  P.ok('am Ende steht genau der richtige Wert', (await zahl()) === ziel);
  await page.evaluate(() => { document.querySelector('#scroll').scrollTop = 300; }); await page.waitForTimeout(350);
  // Kopfzeile (v94): keine Linie mehr, sie läuft nach unten weich aus (Verlauf statt Fläche) und lässt Tipps auf den Inhalt darunter durch
  P.ok('Kopfzeile läuft weich aus und fängt keine Tipps ab', await page.evaluate(() => { const c = getComputedStyle(document.querySelector('.top')); return /gradient/.test(c.backgroundImage) && c.pointerEvents === 'none' && getComputedStyle(document.querySelector('#gear')).pointerEvents === 'auto'; }));
  await page.evaluate(() => { document.querySelector('#scroll').scrollTop = 0; }); await page.waitForTimeout(350);

  // --- Blatt nach unten wegziehen ---
  await page.click('#v-haushalt [data-m="add"]'); await page.waitForTimeout(400);
  const oben = await page.evaluate(() => Math.round(document.querySelector('#msheet').getBoundingClientRect().top));
  await wischen(ctx, page, 195, oben + 30, 197, oben + 70, 400);
  P.ok('kurzer, langsamer Zug: Blatt bleibt offen', await offen('#msheet'));
  P.ok('und steht wieder an seinem Platz', (await page.evaluate(() => Math.round(document.querySelector('#msheet').getBoundingClientRect().top))) === oben);
  await wischen(ctx, page, 195, oben + 30, 197, oben + 330, 200);
  P.ok('langer Zug nach unten: Blatt ist zu', !(await offen('#msheet')));
  await page.click('#v-haushalt [data-m="add"]'); await page.waitForTimeout(400);
  P.ok('Blatt öffnet danach wieder normal', (await offen('#msheet')) && (await page.evaluate(() => Math.round(document.querySelector('#msheet').getBoundingClientRect().top))) === oben);
  await wischen(ctx, page, 195, oben + 300, 197, oben + 100, 200);
  P.ok('Zug nach oben schließt nicht', await offen('#msheet'));
  await page.click('#ms-close');

  // Im gescrollten Blatt scrollt der Zug nach unten, er schließt nicht (Blatt der Übung ist lang)
  await bereich(page, 'training'); await page.click('#v-training .subtabs [data-v="kraft"]'); await page.click('#v-training h2.sec [data-k="ordnen"]'); await page.click('#osheet [data-k="ex"]'); await page.waitForTimeout(400);
  await page.evaluate(() => { document.querySelector('#xsheet').scrollTop = 200; });
  await wischen(ctx, page, 195, 300, 197, 640, 200);
  P.ok('gescrolltes Blatt: Zug nach unten schließt nicht', await offen('#xsheet'));
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));   // seit v152 liegt darunter das Blatt „Plan“

  // --- Graph ablesen (Gewicht) ---
  await bereich(page, 'gewicht'); await page.waitForTimeout(300);
  const g = await page.evaluate(() => { const r = document.querySelector('#v-gewicht svg.scrub').getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; });
  await page.touchscreen.tap(g.x + g.w * 0.3, g.y + g.h * 0.5); await page.waitForTimeout(150);
  const schild = await page.evaluate(() => (document.querySelector('#v-gewicht .g-scrub text') || {}).textContent || '');
  P.ok('Tipp in den Graphen zeigt Datum, Gewicht und Schnitt', /kg · Schnitt \d/.test(schild), schild);
  const imBild = await page.evaluate(() => { const s = document.querySelector('#v-gewicht svg.scrub').getBoundingClientRect(), r = document.querySelector('#v-gewicht .g-scrub rect').getBoundingClientRect(); return r.left >= s.left - 1 && r.right <= s.right + 1; });
  P.ok('das Schild liegt ganz im Graphen', imBild);
  /* Linie (v91): eine weiche Kurve, die durch jeden echten Wert geht (jedes Kurvenstück endet auf dem nächsten Punkt aus data-pts) und dazwischen nicht überschwingt
     (die Stützpunkte liegen zwischen den beiden Werten). Die Fläche darunter trägt den Verlauf, auf der Linie sitzen keine festen Punkte mehr. */
  const linie = await page.evaluate(() => { const s = document.querySelector('#v-gewicht svg.scrub'), pts = JSON.parse(s.dataset.pts), d = s.querySelector('.g-trend').getAttribute('d'), teile = d.split(' C');
    const seg = teile.slice(1).map(t => t.trim().split(' ').map(Number)), y0 = Number(teile[0].split(' ')[1]);
    const durch = seg.every((a, i) => Math.abs(a[4] - pts[i + 1][0]) < 0.11 && Math.abs(a[5] - pts[i + 1][1]) < 0.11);
    const ruhig = seg.every((a, i) => { const von = i ? seg[i - 1][5] : y0, lo = Math.min(von, a[5]) - 0.11, hi = Math.max(von, a[5]) + 0.11; return a[1] >= lo && a[1] <= hi && a[3] >= lo && a[3] <= hi; });
    return { n: seg.length, pts: pts.length, durch, ruhig, flaeche: getComputedStyle(s.querySelector('.g-area')).fill, punkte: s.querySelectorAll('.g-pos').length }; });
  P.ok('Linie: Kurve durch jeden echten Wert, ohne Überschwingen; Fläche mit Verlauf; keine festen Punkte', linie.n === linie.pts - 1 && linie.durch && linie.ruhig && /g-fade/.test(linie.flaeche) && linie.punkte === 0, JSON.stringify(linie));
  // Zug über den Graphen: Der Marker geht mit und wird dabei nur verschoben (ein Marker aus drei Teilen), das Schild nennt den Wert unter dem Finger
  await wischen(ctx, page, g.x + g.w * 0.2, g.y + g.h * 0.5, g.x + g.w * 0.7, g.y + g.h * 0.5, 300);
  const zug = await page.evaluate(() => { const m = document.querySelectorAll('#v-gewicht .g-scrub'); return { n: m.length, teile: m[0] ? m[0].children.length : 0, text: m[0] ? m[0].querySelector('text').textContent : '' }; });
  P.ok('Zug über den Graphen: ein Marker, der mitgeht', zug.n === 1 && zug.teile === 3 && zug.text !== schild && /Schnitt/.test(zug.text), JSON.stringify(zug) + ' · vorher ' + schild);
  await page.touchscreen.tap(g.x + 3, g.y + g.h * 0.5); await page.waitForTimeout(150);
  P.ok('am linken Rand: Schild bleibt im Bild', await page.evaluate(() => { const s = document.querySelector('#v-gewicht svg.scrub').getBoundingClientRect(), r = document.querySelector('#v-gewicht .g-scrub rect').getBoundingClientRect(); return r.left >= s.left - 1; }));
  await page.touchscreen.tap(g.x + g.w - 8, g.y + g.h * 0.5); await page.waitForTimeout(200);
  P.ok('am rechten Rand: letzter Messwert und ganzer Marker sichtbar', await page.evaluate(() => {
    const s = document.querySelector('#v-gewicht svg.scrub'), m = s.querySelector('.g-scrub'), [x, y, text] = JSON.parse(s.dataset.pts).pop();
    const e = s.querySelector('.g-end').getPointAtLength(0);
    if (!m) return false;
    const r = m.querySelector('circle').getBoundingClientRect();
    return Math.hypot(e.x - x, e.y - y) < .1 && m.querySelector('.sz').textContent + ' · ' + m.querySelector('.sw').textContent === text && r.right + 1 <= s.getBoundingClientRect().right;
  }));
  await page.touchscreen.tap(195, g.y - 60); await page.waitForTimeout(150);
  P.ok('Tipp daneben blendet es aus', !(await page.$('.g-scrub')));

  // Balken (Finanzen, Jahr)
  await bereich(page, 'haushalt'); await page.click('#v-haushalt [data-m="mode"][data-v="year"]'); await page.waitForTimeout(200);
  const balken = await page.evaluate(() => JSON.parse(document.querySelector('#v-haushalt svg.scrub').dataset.pts).map(p => p[2]).join(' | '));
  P.ok('Balken tragen Monat und Betrag', /[A-Z][a-zä]+ · [+−][\d.]+ €/.test(balken), balken);
  await page.click('#v-haushalt [data-m="mode"][data-v="month"]');
  /* Blatt „Plan“ (v126): eine Einheit mit dem Finger am Griff über die andere ziehen. Die Beispieldaten haben zwei Einheiten (Oberkörper, Beine);
     die zweite Zeile wird über die Mitte der ersten gezogen → Reihenfolge getauscht und gespeichert, das Blatt bleibt offen (der Griff zieht es nicht weg). */
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await bereich(page, 'training'); await page.waitForTimeout(200);
  const oVor = await page.$$eval('#v-training .rows.one .name', l => l.map(x => x.textContent).join(' | '));
  await page.click('#v-training h2.sec [data-k="ordnen"]'); await page.waitForTimeout(500);
  const og = await page.evaluate(() => { const l = [...document.querySelectorAll('#o-items .prow')], a = l[1].querySelector('.griff').getBoundingClientRect(), z = l[0].getBoundingClientRect(); return { x: a.left + a.width / 2, y: a.top + a.height / 2, zy: z.top + 6 }; });
  await wischen(ctx, page, og.x, og.y, og.x, og.zy, 400);
  const oNach = await page.$$eval('#v-training .rows.one .name', l => l.map(x => x.textContent).join(' | '));
  P.ok('Einheit mit dem Finger am Griff nach oben gezogen: Reihenfolge getauscht, das Blatt „Plan“ bleibt offen', oVor.split(' | ').length === 2 && oNach === oVor.split(' | ').reverse().join(' | ') && await offen('#osheet') && (await page.$$eval('#o-items .prow b', l => l.map(x => x.firstChild.textContent).join(' | '))) === oNach, oVor + ' → ' + oNach);
  /* Scharfstellen (v162): Der Inhalt eines Blatts kommt unscharf und wird scharf (im Script beim Öffnen, von blur(10px), 0,34 s nach 0,03 s), beim Schließen wird er unscharf.
     Geprüft wird, was läuft, und der Zustand danach: kein Filter, volle Deckkraft. Mit „Bewegung reduzieren“ läuft am Inhalt nichts. */
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await bereich(page, 'gewicht'); await page.waitForTimeout(700);
  const lauf = () => page.evaluate(() => { const f = document.querySelector('dialog[open]:not(.zu) > *') || document.querySelector('dialog[open] > *'); return f ? f.getAnimations().map(a => a.animationName || a.effect.getKeyframes()[0].filter).join(',') : 'kein Blatt'; });
  await page.click('#v-gewicht [data-w="add"]'); const kommt = await lauf();
  await page.waitForTimeout(600);
  const steht = await page.evaluate(() => { const s = getComputedStyle(document.querySelector('dialog[open] > *')); return s.filter + ' ' + s.opacity; });
  P.ok('Blatt öffnet: Inhalt wird scharf, danach ohne Filter und voll deckend', kommt === 'blur(10px)' && steht === 'none 1', kommt + ' · ' + steht);
  await page.click('dialog[open] .x'); const geht = await page.evaluate(() => { const f = document.querySelector('dialog.zu > *'); return f ? f.getAnimations().map(a => a.animationName).join(',') : 'kein Blatt'; });
  await page.waitForTimeout(400);
  P.ok('Blatt schließt: Inhalt wird unscharf, das Blatt ist danach zu', geht === 'unscharf' && !(await page.$('dialog[open]')), geht);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.click('#v-gewicht [data-w="add"]'); const still = await lauf();
  P.ok('„Bewegung reduzieren“: am Inhalt des Blatts läuft nichts', still === '', still);
  await page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await P.ende(browser, fehler);
});
