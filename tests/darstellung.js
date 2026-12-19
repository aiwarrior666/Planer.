// Darstellung (v287, Durchgang durch die ganze App): je behobenem Fehler seine Messung. Keine Rechnung, nur Lage und Aussehen:
// Fuß der Blätter mit Löschen-Knopf, Auswahlmenü im Bild, Abstände in den Blättern Alter und Schlaf, Punkt im 30-Tage-Verlauf in der Karte,
// Feld für den Schlüssel des Servers, Name einer neuen Kategorie, „Seite anpassen“, Fortschritt bei 320 px.
const { tag, oeffnen, bereich, pruefer, lauf } = require('./lib');

const huelle = () => { window.__post = []; window.webkit = { messageHandlers: { track: { postMessage: o => window.__post.push(JSON.parse(JSON.stringify(o))) } } }; };
/* 60 Tage aus Health mit Nacht und Phasen, VO2max je Woche, acht Läufe mit Details (dann steht in Cardio das Auswahlmenü), ein Plan mit zwei Einheiten (dann steht im Gym der Startknopf mit „Zuletzt …“ darunter), eine Ausgabe */
function daten() {
  const kp = {}, vo = {}, runs = {}, log = {}, meta = {};
  for (let i = 0; i < 60; i++) { const k = tag(i), m = new Date(k + 'T00:00:00').getTime();
    kp[k] = { sl: 420 + i % 7, na: m - 36e5, nb: m + 6.5 * 36e5, nv: 48 + i % 5 - (i ? 0 : 12), nh: 51 + i % 3, no: 96, nr: 14, nt: 34.5, pw: 15, pr: 90, pk: 240, pt: 75 - i % 9, rp: 53 + i % 3, hv: 50 + i % 4, sc: 9000, ex: 30, wz: 2, lt: 30 };
    if (i % 7 === 0) vo[k] = 47 - i * 0.02;
    if (i % 7 === 2) { runs['r' + i] = { d: k, m: 5000 + i * 10, s: 1650 + i, hr: 150, a: 'z2', h: 'H-' + i, dv: 2, dr: 3, sl: 1.1, bk: 240, vo: 8.4, pw: 260, st: 4800 }; }
    if (i % 4 === 1) { log[k] = { e1: [[70, 8], [70, 7]] }; meta[k] = { dur: 3000, plan: 'p1' }; } }
  return { S: { routines: [], running: null }, LY: {}, W: { entries: {} }, T: { runs, kp, vo, rp: 54 }, E: { geb: '2001-03-15', sex: 'm' },
    K: { ex: { e1: { n: 'Bankdrücken' } }, plans: { p1: { n: 'Oberkörper', items: [{ id: 'e1', sets: 2 }] }, p2: { n: 'Unterkörper', items: [{ id: 'e1', sets: 2 }] } }, log, meta, live: null },
    MF: { fixed: { f1: { name: 'Gehalt', amount: 180000, kind: 'in', every: 1, from: tag(0).slice(0, 7), to: null } }, budgets: {} }, MY: { [tag(0).slice(0, 4)]: { tx: { t1: { d: tag(0), a: 1200, k: 'out', c: 'essen', n: 'Rewe' } } } } };
}
const kurz = page => page.waitForTimeout(200);
const zu = page => page.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));

lauf(async () => {
  const p = pruefer('Darstellung');

  for (const breite of [390, 320]) {
    const { browser, page, fehler } = await oeffnen({ daten: daten(), breite, skript: huelle });
    await page.evaluate(() => window.TrackHuelle.info({ app: '4.1', health: 'an' })); await kurz(page);
    const B = ' (' + breite + ' px)';

    /* 1. Blatt „Einheit im Plan“: Der Fuß ist das Letzte im Blatt, „Aus dem Plan löschen“ steht darin (vorher darunter, von der Rundung des Fußes angeschnitten). Ebenso „Einheit ändern“. */
    await bereich(page, 'training'); await kurz(page);
    await page.click('#v-training h2.sec [data-k="ordnen"]'); await kurz(page); await page.click('#o-items .o-go'); await kurz(page);
    const fuss = await page.evaluate(() => { const f = document.querySelector('#pform .fuss'), d = document.querySelector('#p-del'), fr = f.getBoundingClientRect(), dr = d.getBoundingClientRect();
      return { letzt: document.querySelector('#pform').lastElementChild === f, drin: d.parentElement === f, sichtbar: !d.hidden && dr.height > 30, innen: dr.top >= fr.top && dr.bottom <= fr.bottom - 8,
        k: document.querySelector('#kform').lastElementChild.classList.contains('fuss') && document.querySelector('#k-del').parentElement.classList.contains('fuss') }; });
    p.ok('Einheit im Plan: Löschen-Knopf im Fuß, Fuß ist das Letzte' + B, fuss.letzt && fuss.drin && fuss.sichtbar && fuss.innen, JSON.stringify(fuss));
    p.ok('Einheit ändern: ebenso' + B, fuss.k);
    await zu(page);

    /* 2. Cardio, „Letzte Läufe“: Das Auswahlmenü rechts im Kopf der Karte bleibt im Bild (vorher ragte es über den rechten Rand) */
    await page.click('#v-training .subtabs [data-v="cardio"]'); await kurz(page);
    await page.click('#v-training .card.chart .pull-k'); await kurz(page);
    const menu = await page.evaluate(() => { const r = document.querySelector('#v-training .card.chart .pull-m').getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), innerWidth]; });
    p.ok('Cardio: Auswahlmenü ganz im Bild' + B, menu[0] >= 0 && menu[1] <= menu[2], menu.join(' '));
    await page.click('#v-training .card.chart .pull-k'); await kurz(page);

    /* 3. Fortschritt: Kein Name läuft in seine Kurve (bei 320 px „Alterungstempo“) */
    await page.click('#v-training .subtabs [data-v="fort"]'); await kurz(page);
    const fz = await page.evaluate(() => [...document.querySelectorAll('#v-training .f-z')].map(z => { const s = z.querySelector('span'), g = z.querySelector('svg.f-sp'), r = document.createRange(); r.selectNodeContents(s);
      return s.textContent + ':' + Math.round(g.getBoundingClientRect().left - r.getBoundingClientRect().right); }));
    p.ok('Fortschritt: Namen frei von den Kurven' + B, fz.length >= 3 && fz.every(x => +x.split(':')[1] >= 4), fz.join(' '));
    p.ok('Fortschritt: kleine Kurven enden im Punkt mit Platz rechts' + B, await page.$$eval('#v-training svg.f-sp', bilder => bilder.length >= 3 && bilder.every(s => {
      const l = s.querySelector('path:not(.g-end)'), e = s.querySelector('.g-end'), z = l.getPointAtLength(l.getTotalLength()), punkt = e.getPointAtLength(0);
      const rechts = punkt.matrixTransform(e.getScreenCTM()).x + parseFloat(getComputedStyle(e).strokeWidth) / 2;
      return Math.hypot(z.x - punkt.x, z.y - punkt.y) < .1 && rechts < s.getBoundingClientRect().right;
    })));

    /* 4. Gesundheit → Alter: im Blatt eines Teils steht der Text mit Abstand unter den Kacheln */
    await bereich(page, 'gewicht'); await kurz(page);
    await page.click('#v-gewicht [data-g="sub"]:has-text("Alter")'); await kurz(page);
    await page.click('#v-gewicht ul.entries li button, #v-gewicht .a-liste button'); await kurz(page);
    const al = await page.evaluate(() => { const f = document.querySelector('#al-body .figs'), n = document.querySelector('#al-body .note'); return f && n ? Math.round(n.getBoundingClientRect().top - f.getBoundingClientRect().bottom) : -1; });
    p.ok('Alter, Blatt eines Teils: Abstand zwischen Kacheln und Text' + B, al >= 6, String(al));
    await zu(page);

    /* 5. Gesundheit → Schlaf → Blatt Schlaf → Trend einer Phase: der Graph steht mit Abstand unter der großen Zahl */
    await page.click('#v-gewicht [data-g="sub"]:has-text("Schlaf")'); await kurz(page);
    await page.click('#v-gewicht [data-g="schlaf"]'); await kurz(page);
    await page.click('#sl-body .sl-v'); await kurz(page);
    const sl = await page.evaluate(() => { const h = document.querySelector('#sl-body .sl-hero'), c = h && h.nextElementSibling; return h && c ? Math.round(c.getBoundingClientRect().top - h.getBoundingClientRect().bottom) : -1; });
    p.ok('Schlaf, Trend: Abstand zwischen großer Zahl und Graph' + B, sl >= 10, String(sl));
    await zu(page);

    /* 6. Blatt eines Werts der Nacht, „Letzte 30 Tage“: Der Punkt der letzten Nacht liegt in der Karte (vorher mitten auf ihrem Rand) */
    { const s = await page.$('#v-gewicht [data-g="sub"][data-v="erholung"]'); if (s) await s.click(); await kurz(page); } await page.click('#v-gewicht .gwk[data-g="kurve"][data-v="nv"]'); await kurz(page);
    const pk = await page.evaluate(() => { const s = [...document.querySelectorAll('#ng-body svg.nk')].pop(), c = s.querySelector('.nk-p'), k = s.closest('.card').getBoundingClientRect(), r = c.getBoundingClientRect(); return Math.round((k.right - r.right) * 10) / 10; });
    p.ok('Nacht, letzte 30 Tage: Punkt der letzten Nacht in der Karte' + B, pk >= 2, String(pk));
    /* 6b. v300 (sein Bild 15.12.): Der Hinweis „Dein Bereich …“ steht mit Abstand unter dem Kasten der Kurve (vorher 0 px); Gegenfall: Die Überschrift darüber behält ihren Abstand */
    const hw = await page.evaluate(() => { const n = [...document.querySelectorAll('#ng-body .note')].pop(), c = n.previousElementSibling, h = c.previousElementSibling, r = e => e.getBoundingClientRect();
      return [c.classList.contains('card') ? Math.round(r(n).top - r(c).bottom) : -1, Math.round(r(c).top - r(h).bottom)]; });
    p.ok('Nacht, letzte 30 Tage: Hinweis mit Abstand unter dem Kasten, Überschrift darüber wie bisher' + B, hw[0] >= 8 && hw[1] >= 6 && hw[1] <= 12, hw.join(' / '));
    /* 6b2. v300: Solange die Kurve lädt, steht „Kurve wird geladen …“ mit Abstand über den Kacheln (vorher 2 px) */
    const kl = await page.evaluate(() => { const n = [...document.querySelectorAll('#ng-body .note')].find(e => /geladen/.test(e.textContent)), f = n && n.nextElementSibling; return n && f ? Math.round(f.getBoundingClientRect().top - n.getBoundingClientRect().bottom) : -1; });
    p.ok('Nacht, Kurve lädt: Hinweis mit Abstand über den Kacheln' + B, kl >= 8, String(kl));
    await zu(page);
    /* 6c. v300 (sein Wort 15.12.): Die Erholung steht auf der Schlaf-Seite wieder im eigenen Kasten (v281 bis v299 ohne), mit Abstand zur großen Zahl darunter */
    /* seit 18.12. auf der eigenen Seite „Erholung“: Kasten mit Abstand zum Satz darunter */
    /* seit 19.12. (seine Wahl 2B): Ring als Kopf im eigenen Kasten, darunter mit Abstand die Werte der Nacht */
    const ek = await page.evaluate(() => { const e = document.querySelector('#v-gewicht .er-kopf'), h = document.querySelector('#v-gewicht h2.sec'); if (!e || !h) return null; const c = getComputedStyle(e);
      return [c.boxShadow !== 'none' && !/rgba\(0, 0, 0, 0\)|transparent/.test(c.backgroundColor), parseFloat(c.paddingLeft) >= 14, Math.round(h.getBoundingClientRect().top - e.getBoundingClientRect().bottom) >= 8]; });
    p.ok('Erholung im eigenen Kasten mit Abstand nach unten' + B, !!ek && ek.every(Boolean), JSON.stringify(ek));
    /* 6d. v300: Gym, die Zeile „Zuletzt …“ steht mit Abstand unter dem Startknopf (vorher 6 px) */
    await bereich(page, 'training'); await kurz(page);
    const sub = await page.evaluate(() => (document.querySelector('#v-training .subtabs [aria-pressed="true"]') || {}).dataset.v);
    await page.click('#v-training .subtabs [data-v="kraft"]'); await kurz(page);
    /* G2 (16.12.): Den Startknopf gibt es nicht mehr; die Zeile steht mit Abstand zwischen dem, was über ihr liegt, und der Überschrift des Plans */
    const kz = await page.evaluate(() => { const z = document.querySelector('#v-training .k-zul'), w = z && z.closest('[data-blk]'); if (!w) return null;   // Nachbarn nach der Lage auf der Seite (die Blöcke sind verschiebbar)
      const r = z.getBoundingClientRect(), ge = [...w.parentElement.children].filter(e => e !== w && e.getBoundingClientRect().height > 0).map(e => e.getBoundingClientRect());
      const o = Math.max(...ge.filter(g => g.bottom <= r.top + 1).map(g => g.bottom)), u = Math.min(...ge.filter(g => g.top >= r.bottom - 1).map(g => g.top));
      return [!document.querySelector('#v-training .k-los'), Math.round(r.top - o), Math.round(u - r.bottom)]; });
    p.ok('Gym: „Zuletzt …“ mit Abstand nach oben und unten, kein Startknopf' + B, !!kz && kz[0] && kz[1] >= 9 && kz[2] >= 9, JSON.stringify(kz));
    if (sub && sub !== 'kraft') { await page.click('#v-training .subtabs [data-v="' + sub + '"]'); await kurz(page); }
    await bereich(page, 'gewicht'); await kurz(page);

    /* 7. Finanzen → Ausgabe → neue Kategorie: das Feld in der Textschrift, der Platzhalter passt hinein */
    await bereich(page, 'haushalt'); await kurz(page);
    await page.click('#v-haushalt [data-m="add"]'); await kurz(page); await page.click('#m-cat [data-c="__more"]'); await kurz(page); await page.click('#m-cat [data-c="__new"]'); await kurz(page);
    const kat = await page.evaluate(() => { const i = document.querySelector('#m-catnew'), c = getComputedStyle(i); return { mono: /mono/i.test(c.fontFamily), fs: c.fontSize, passt: i.scrollWidth <= i.clientWidth + 1 || innerWidth < 360 }; });
    p.ok('Neue Kategorie: Textschrift, 16 px, Platzhalter nicht abgeschnitten' + B, !kat.mono && kat.fs === '16px' && kat.passt, JSON.stringify(kat));
    await zu(page);

    /* 8. Einstellungen → Heute → Server: das Feld für den Schlüssel sieht aus wie jedes Feld (16 px, rund, ohne Rahmen des Browsers) */
    await bereich(page, 'heute'); await page.click('#gear'); await kurz(page); await page.click('#es-body [data-h="seite"][data-v="heute"]'); await kurz(page);
    const sk = await page.evaluate(() => { const i = document.querySelector('#es-lpk'); if (!i) return null; const c = getComputedStyle(i); return [c.fontSize, parseFloat(c.borderTopLeftRadius) >= 16, c.borderTopWidth]; });
    p.ok('Server-Schlüssel: Feld wie alle Felder' + B, !!sk && sk[0] === '16px' && sk[1] === true && sk[2] === '0px', JSON.stringify(sk));
    await zu(page);

    /* 9. „Seite anpassen“: Das „–“ liegt unter Kopf und Leiste; gescrollt (kleiner Titel in der Mitte) und bei 320 px steht der Titel nicht unter der Leiste „Seite anpassen“ */
    await bereich(page, 'gewicht'); await kurz(page);
    { const s = await page.$('#v-gewicht [data-g="sub"][data-v="nacht"]'); if (s) { await s.click(); await kurz(page); } }   // seit 18.12. ist die Seite Schlaf die lange (Erholung passt ohne Scrollen)
    await page.evaluate(() => { document.querySelector('#scroll').scrollTop = 0; }); await kurz(page);
    const b = await page.evaluate(() => { const e = [...document.querySelectorAll('#v-gewicht > *')].map(x => x.classList.contains('wrap') ? x.firstElementChild : x).filter(x => x && x.getClientRects().length && x.getBoundingClientRect().top > 160)[0].getBoundingClientRect(); return [e.left + 30, e.top + 12]; });   // .blk.wrap ist display: contents
    await page.mouse.move(b[0], b[1]); await page.mouse.down(); await page.waitForTimeout(900); await page.mouse.up(); await kurz(page);
    await page.evaluate(() => { document.querySelector('#scroll').scrollTop = 200; }); await kurz(page);
    const an = await page.evaluate(() => { const x = document.querySelector('.bb-x'), z = e => +getComputedStyle(e).zIndex; const m = document.querySelector('.top .mark');
      return { an: document.body.classList.contains('bearb'), z: x ? z(x) : -1, kopf: z(document.querySelector('.top')), leiste: z(document.querySelector('.tabs')), titel: getComputedStyle(m).visibility, klein: document.querySelector('.top').classList.contains('klein') }; });
    p.ok('Seite anpassen: „–“ unter Kopf und Leiste, kleiner Titel ausgeblendet' + B, an.an && an.z >= 0 && an.z < an.kopf && an.z < an.leiste && an.klein && an.titel === 'hidden', JSON.stringify(an));
    await page.click('#bb-fertig'); await kurz(page);
    p.ok('… nach „Fertig“ steht der Titel wieder da' + B, await page.evaluate(() => getComputedStyle(document.querySelector('.top .mark')).visibility === 'visible'));

    p.ok('keine Seitenfehler' + B, fehler.length === 0, fehler.join(' | '));
    await browser.close();
  }
  await p.ende();
});
