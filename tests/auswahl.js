// Aussehen von „ausgewählt“ (17.12., seine Wahl A nach seinem Bildschirmfoto: „Hintergrund völlig transparent“, Linie „auf den kleinsten Pixel“ wie im Bild).
// Seit 17.12. abends (sein Wort: „man sieht nicht genug, was ausgewählt ist“, seine Wahl B aus Tafel 22): Die Linie bleibt, darunter liegt die Fläche Stufe 3 (--sel);
// nicht Gewähltes ist überall leise (Fläche Stufe 1 mit Kante, Schrift --muted). Linie und Schein werden deshalb auf der Fläche gemessen (gegenBild(…, innen)).
// Nur erfundene Daten. Gemessen wird am Bildschirmfoto des Test-Browsers, Pixel für Pixel.
/* Von Hand festgelegt, aus seinem Bild (Grauwerte auf dem Grund 25, ein Wert je Gerätepixel):
   oben von außen nach innen: 48 (ein Pixel außen), 117 (die Linie), 75, 59 (zwei Pixel Schein), danach läuft es aus;
   unten von außen nach innen: 45, 109, 71, 57; an der Seite in halber Höhe: 14 (dunkles Pixel außen), dann leise, Linie 50, innen sofort der Grund.
   Auf einem anderen Grund g gilt dieselbe Deckkraft: Wert = g + (Bild − 25) / 230 × (Linienfarbe − g); Linienfarbe dunkel Weiß (255), hell die Tinte (11, 18, 32).
   Bis 17.12. abends war die Fläche durchsichtig; jetzt trägt sie Stufe 3 und ist klar heller (hell: dunkler) als eine nicht gewählte Kapsel daneben.
   Gegenfall: eine nicht gewählte Kapsel behält Fläche und Kante, Lage und Größe aller Kapseln bleiben, die Tippfläche bleibt; Schalter und Chips ohne Zustand ändern sich nicht. */
const { oeffnen, bereich, pruefer, lauf, blaetterZu, einstSeite } = require('./lib');
const { BILD, profil, gegenBild, hell3 } = require('./ring');

const daten = () => ({ S: { routines: [], running: null }, LY: {}, E: { kz: ['kraft', 'tempo'] }, K: {
  ex: { a: { n: 'Kniebeuge' }, b: { n: 'Bankdrücken' }, c: { n: 'Klimmzüge' } }, live: null, log: {}, meta: {},
  plans: { p: { n: 'Ganzkörper', o: 1, items: [{ id: 'a', sets: 2 }, { id: 'b', sets: 2 }, { id: 'c', sets: 1 }] } } } });
const gym = async p => { await bereich(p, 'training'); await p.waitForTimeout(150); if (await p.$('#v-training .subtabs [data-v="kraft"]')) { await p.click('#v-training .subtabs [data-v="kraft"]'); await p.waitForTimeout(100); } };
const start = async p => { await gym(p); await blaetterZu(p); await p.click('#v-training [data-k="start"]'); await p.waitForTimeout(400); };

lauf(async () => {
  const P = pruefer('Auswahl: Linie wie Glas'), fehler = [];
  const SEL = '#l-tabs .lx-tab[aria-pressed="true"]';

  // 1 · Training, dunkel, in drei Schärfen: die Linie ist immer genau ein Gerätepixel
  for (const s of [3, 2, 1]) {
    const o = await oeffnen({ daten: daten(), schaerfe: s }), p = o.page, hp = await o.ctx.newPage();
    await p.bringToFront(); await start(p); await p.click('#l-tabs .lx-tab:nth-child(2)'); await p.waitForTimeout(300);
    const pr = await profil(o, hp, SEL, s);
    P.ok('Reiter der gewählten Übung, dunkel, Schärfe ' + s + ': Linie, Schein und Seite wie in seinem Bild, auf eigener Fläche', gegenBild(pr, s, true, 0, true) === '', gegenBild(pr, s, true, 0, true));
    if (s === 3) {
      // Auslauf: viertes Pixel noch leicht hell, nach 8 pt ist nichts mehr da
      const g = pr.sp[2 * s], k = pr.sp.findIndex((v, i) => i > 3 * s && hell3(v) - hell3(g) > 200);
      const gi = pr.sp[k + 30];   // die Fläche der Kapsel, 10 Punkte hinter der Linie
      P.ok('Auslauf nach innen: viertes Pixel rund 6 % heller als die Fläche, 8 Punkte hinter der Linie genau die Fläche', Math.abs(pr.sp[k + 3][0] - (gi[0] + .061 * (255 - gi[0]))) <= 3 && pr.sp[k + 24].every((v, i) => Math.abs(v - gi[i]) <= 1), pr.sp[k + 3] + ' / ' + pr.sp[k + 24] + ' / Fläche ' + gi + ' / Grund ' + g);
      const st = await p.evaluate(q => { const e = document.querySelector(q), c = getComputedStyle(e), v = getComputedStyle(e, '::before'), n = document.querySelector('#l-tabs .lx-tab[aria-pressed="false"]'), cn = getComputedStyle(n);
        return { farbe: c.color, tinte: getComputedStyle(document.documentElement).getPropertyValue('--ink').trim(), grund: c.backgroundColor, ring: v.content, zeiger: v.pointerEvents,
          nGrund: cn.backgroundColor, nBild: cn.backgroundImage, nRing: getComputedStyle(n, '::before').content, nKante: cn.boxShadow !== 'none' }; }, SEL);
      P.ok('Schrift in der Tinte, Fläche Stufe 3 (im Blatt 18 % Weiß), der Ring fängt keine Tipps', st.farbe === 'rgb(245, 245, 247)' && st.tinte.toUpperCase() === '#F5F5F7' && st.grund === 'rgba(255, 255, 255, 0.18)' && st.ring !== 'none' && st.zeiger === 'none', JSON.stringify(st));
      P.ok('Gegenfall: nicht gewählter Reiter behält seine Fläche (Stufe 1) und Kante, ohne Ring', st.nGrund === 'rgba(255, 255, 255, 0.07)' && st.nBild === 'none' && st.nRing === 'none' && st.nKante, JSON.stringify(st));
      // Lage: alle Reiter gleich hoch und auf einer Linie, die Zeile schneidet das äußere Pixel nicht ab, nichts rollt quer mit
      const lage = await p.evaluate(() => { const t = document.querySelector('#l-tabs'), r = t.getBoundingClientRect(), k = [...t.querySelectorAll('.lx-tab')].map(e => e.getBoundingClientRect());
        return { oben: k.map(b => Math.round((b.top - r.top) * 100) / 100).join(','), hoch: k.map(b => b.height).join(','), zeile: r.height, doc: document.documentElement.scrollWidth - innerWidth,
          vor: Math.round((r.top - t.previousElementSibling.getBoundingClientRect().bottom) * 100) / 100 }; });
      P.ok('Reiter liegen wie vorher: 44 hoch, 16 unter dem Kopf (seit 17.12., Leiter aus DESIGN.md; vorher 14), 1 Punkt Luft in der Zeile für das äußere Pixel', /^(1,)+1$/.test(lage.oben) && /^(44,)+44$/.test(lage.hoch) && lage.zeile === 46 && lage.doc === 0 && lage.vor === 15, JSON.stringify(lage));
      // wechseln: der neue Reiter trägt die Linie, der alte hat wieder seine Fläche
      await p.click('#l-tabs .lx-tab:nth-child(1)'); await p.waitForTimeout(300);
      const pr2 = await profil(o, hp, SEL, s), alt = await p.evaluate(() => { const e = document.querySelectorAll('#l-tabs .lx-tab')[1]; return getComputedStyle(e).backgroundColor + ' ' + getComputedStyle(e, '::before').content; });
      P.ok('nach dem Wechsel: neuer Reiter mit Linie auf Stufe 3, der alte wieder leise (Stufe 1, ohne Ring)', gegenBild(pr2, s, true, 0, true) === '' && alt === 'rgba(255, 255, 255, 0.07) none', gegenBild(pr2, s, true, 0, true) + ' / ' + alt);
    }
    fehler.push(...o.fehler); await o.browser.close();
  }

  // 2 · Einstellungen → Statistik (Chips auf einer Karte), dunkel und hell, auch 320 breit
  for (const [hell, breite] of [[false, 390], [true, 390], [false, 320]]) {
    const o = await oeffnen({ daten: daten(), schaerfe: 3, hell, breite }), p = o.page, hp = await o.ctx.newPage(), B = (hell ? ', hell' : ', dunkel') + ', ' + breite;
    await p.bringToFront(); await einstSeite(p, 'gstat'); await p.waitForTimeout(400);
    const C = '#es-body .chip[aria-pressed="true"]';
    const pr = await profil(o, hp, C, 3);
    P.ok('gewählter Chip auf der Karte' + B + ': Linie wie im Bild, auf eigener Fläche', gegenBild(pr, 3, !hell, 0, true) === '', gegenBild(pr, 3, !hell, 0, true));
    const m = await p.evaluate(q => { const c = document.querySelector(q), b = c.getBoundingClientRect(), n = (x, y) => document.elementFromPoint(x, y) === c, box = c.closest('.chips'), alle = [...box.querySelectorAll('.chip')].map(e => e.getBoundingClientRect());
      return { mitte: n(b.x + b.width / 2, b.y + b.height / 2), drueber: n(b.x + b.width / 2, b.y - 3), drunter: n(b.x + b.width / 2, b.y + b.height + 3), weit: n(b.x + b.width / 2, b.y - 5),
        quer: box.scrollWidth - box.clientWidth, doc: document.documentElement.scrollWidth - innerWidth, hoch: [...new Set(alle.map(r => r.height))].join(','), raus: alle.filter(r => r.right > innerWidth - 8 || r.left < 8).length }; }, C);
    P.ok('Tippfläche und Lage wie vorher' + B + ': 4 px über und unter dem Chip gehören dazu, 5 px nicht; alle 36 hoch, nichts ragt hinaus', m.mitte && m.drueber && m.drunter && !m.weit && m.quer === 0 && m.doc === 0 && m.hoch === '36' && m.raus === 0, JSON.stringify(m));
    if (!hell && breite === 390) {
      // abwählen und wieder wählen: gespeichert wird wie bisher, das Aussehen folgt
      const vor = await p.evaluate(() => JSON.parse(localStorage.getItem('takt.v1')).E.kz.join(','));
      await p.click('#es-body .chip[aria-pressed="false"]'); await p.waitForTimeout(250);
      const nach = await p.evaluate(() => ({ kz: JSON.parse(localStorage.getItem('takt.v1')).E.kz.join(','), an: document.querySelector('#es-body .chips').querySelectorAll('.chip[aria-pressed="true"]').length }));
      P.ok('ein dritter Chip gewählt: gespeichert, drei tragen die Linie', vor === 'kraft,tempo' && nach.kz.split(',').length === 3 && nach.an === 3, vor + ' → ' + JSON.stringify(nach));
      // Gegenfall: Mit drei gewählten sind die übrigen gesperrt und bleiben lesbar wie vorher (40 % von der Tinte, nicht von der leisen Schrift)
      const zu = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#es-body .chip[aria-pressed="false"][aria-disabled="true"]')); return c.color + ' ' + c.opacity; });
      // dasselbe für den Chip, der über „disabled“ gesperrt ist (Erinnerung im Blatt eines Termins, der nur zu lesen ist)
      const zu2 = await p.evaluate(() => { const b = document.createElement('button'); b.className = 'chip'; b.setAttribute('aria-pressed', 'false'); b.disabled = true; b.textContent = 'Am Tag';
        document.querySelector('#es-body .chips').appendChild(b); const c = getComputedStyle(b), r = c.color + ' ' + c.opacity; b.remove(); return r; });
      P.ok('Gegenfall: gesperrter, nicht gewählter Chip wie vorher (Tinte, 40 %), auch über „disabled“', zu === 'rgb(245, 245, 247) 0.4' && zu2 === zu, zu + ' · ' + zu2);
      await p.reload(); await p.waitForTimeout(400); await einstSeite(p, 'gstat'); await p.waitForTimeout(400);
      const pr3 = await profil(o, hp, C, 3), an = await p.evaluate(() => document.querySelector('#es-body .chips').querySelectorAll('.chip[aria-pressed="true"]').length);
      P.ok('nach Neuladen: weiter drei gewählt, Linie wie im Bild', an === 3 && gegenBild(pr3, 3, true, 0, true) === '', an + ' ' + gegenBild(pr3, 3, true, 0, true));
    }
    fehler.push(...o.fehler); await o.browser.close();
  }

  // 3 · Ausstattung: da = Kapsel mit Linie auf Stufe 3, nicht da = leise Kapsel wie jeder nicht gewählte Chip (bis 17.12. abends: nur Schrift ohne Kapsel)
  {
    const d = daten(); d.E.ger = ['kurzhantel', 'langhantel'];
    const o = await oeffnen({ daten: d, schaerfe: 3 }), p = o.page, hp = await o.ctx.newPage();
    await p.bringToFront(); await einstSeite(p, 'gger'); await p.waitForTimeout(400);
    const an = await p.evaluate(() => [...document.querySelectorAll('#es-body .es-ger .chip')].map(c => c.getAttribute('aria-pressed')).join(','));
    const da = await profil(o, hp, '#es-body .es-ger .chip[aria-pressed="true"]', 3), weg = await profil(o, hp, '#es-body .es-ger .chip[aria-pressed="false"]', 3);
    const mi = pr => pr.ze[14 * 3][0], klar = mi(da) - mi(weg);   // Fläche 8 Punkte hinter der linken Kante, vor dem Wort: gewählt gegen nicht gewählt
    const st = await p.evaluate(() => { const c = getComputedStyle(document.querySelector('#es-body .es-ger .chip[aria-pressed="false"]')); return c.boxShadow + ' ' + c.backgroundColor + ' ' + c.color; });
    P.ok('Ausstattung: zwei Geräte da (Linie wie im Bild, Fläche Stufe 3), die übrigen als leise Kapsel (Stufe 1, Kante, leise Schrift), gewählt klar heller', an.split(',').filter(x => x === 'true').length === 2 && gegenBild(da, 3, true, 0, true) === '' && klar >= 15 && st === 'rgba(255, 255, 255, 0.07) 0px 0px 0px 1px inset rgba(255, 255, 255, 0.07) rgb(161, 161, 166)', an + ' / ' + gegenBild(da, 3, true, 0, true) + ' / heller um ' + klar + ' / ' + st);
    fehler.push(...o.fehler); await o.browser.close();
  }

  // 4 · die übrigen gewählten Knöpfe (Tag im Wochenplan, Dropsatz im Plan, Reserve): dieselbe Regel
  {
    const o = await oeffnen({ daten: daten(), schaerfe: 3 }), p = o.page;
    const r = await p.evaluate(() => {
      const wirt = document.querySelector('#es-body') || document.body, kiste = document.createElement('div');
      kiste.innerHTML = '<button class="pf-d" aria-pressed="true">Mo</button><div class="lx-akt"><button aria-pressed="true">Dropsatz</button></div><button class="rv-b an">2</button><button class="pf-d" aria-pressed="false">Di</button>';
      document.body.appendChild(kiste);
      const aus = [...kiste.querySelectorAll('button')].map(e => { const c = getComputedStyle(e), v = getComputedStyle(e, '::before'); return [c.backgroundColor, c.color, v.content !== 'none', v.pointerEvents, c.position].join(' '); });
      kiste.remove(); return aus; });
    const gut = 'rgba(255, 255, 255, 0.16) rgb(245, 245, 247) true none relative';
    P.ok('Tag im Wochenplan, Dropsatz und Reserve: gewählt mit Fläche Stufe 3, Schrift in der Tinte, mit Ring; nicht gewählt ohne Ring', r[0] === gut && r[1] === gut && r[2] === gut && / false /.test(r[3]), r.join(' | '));
    fehler.push(...o.fehler); await o.browser.close();
  }

  // 5 · Sein Bild vom 17.12. abends: Einstellungen → Gesundheit (Mann | Frau, 7 | 14 Tage) und „Plan erstellen“. Gewähltes ist klar zu sehen, nicht Gewähltes überall gleich leise.
  for (const hell of [false, true]) {
    const o = await oeffnen({ daten: daten(), schaerfe: 1, hell }), p = o.page, hp = await o.ctx.newPage(), B = hell ? ', hell' : ', dunkel';
    await p.bringToFront(); await einstSeite(p, 'gewicht'); await p.waitForTimeout(400);
    const J = '#es-body .chip[data-h="sex"][aria-pressed="true"]', N = '#es-body .chip[data-h="sex"][aria-pressed="false"]';
    const mi = async sel => { const pr = await profil(o, hp, sel, 1); return pr.ze[14][0]; };   // 8 px hinter der linken Kante, vor dem Wort
    const ja = await mi(J), nein = await mi(N), unt = hell ? nein - ja : ja - nein;
    P.ok('Mann | Frau' + B + ': die gewählte Kapsel ist klar ' + (hell ? 'dunkler' : 'heller') + ' als die nicht gewählte (mindestens 15 Stufen)', unt >= 15, 'gewählt ' + ja + ', nicht gewählt ' + nein);
    const st = await p.evaluate(([J, N]) => { const c = q => getComputedStyle(document.querySelector(q)), w = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim().toUpperCase();
      const f = k => { const t = document.createElement('i'); t.style.color = 'var(' + k + ')'; document.querySelector('#es-body').appendChild(t); const v = getComputedStyle(t).color; t.remove(); return v; };
      return { jF: c(J).color, nF: c(N).color, jG: c(J).fontWeight, nG: c(N).fontWeight, ink: f('--ink'), muted: f('--muted'), nK: c(N).boxShadow !== 'none', nB: c(N).backgroundColor, jB: c(J).backgroundColor }; }, [J, N]);
    P.ok('Mann | Frau' + B + ': gewählt in der Tinte und 600, nicht gewählt in leiser Schrift und 500, mit Kante', st.jF === st.ink && st.nF === st.muted && st.jG === '600' && st.nG === '500' && st.nK && st.jB !== st.nB, JSON.stringify(st));
    if (!hell) {
      // überall gleich: „Plan erstellen“ und Ausstattung haben keine eigene Regel mehr
      const stil = q => p.evaluate(q => { const c = getComputedStyle(document.querySelector(q)); return [c.backgroundColor, c.boxShadow, c.color, c.fontWeight].join(' | '); }, q);
      const ges = [await stil(N), await stil(J)];
      await blaetterZu(p); await gym(p); await p.click('#v-training [data-k="ordnen"]'); await p.waitForTimeout(200); await p.click('#o-gen [data-og="gen"]'); await p.waitForTimeout(300);
      const plan = [await stil('#g-body .chip[aria-pressed="false"]'), await stil('#g-body .chip[aria-pressed="true"]')];
      P.ok('„Plan erstellen“: gewählt und nicht gewählt genau wie in den Einstellungen', plan[0] === ges[0] && plan[1] === ges[1], plan.join(' / ') + ' gegen ' + ges.join(' / '));
      // wählen: gespeichert wird die Antwort wie bisher, das Aussehen folgt
      const vor = await p.evaluate(() => [...document.querySelectorAll('#g-body .chips')][0].querySelector('[aria-pressed="true"]').textContent.trim());
      await p.evaluate(() => { const b = [...[...document.querySelectorAll('#g-body .chips')][0].querySelectorAll('.chip')].find(x => x.getAttribute('aria-pressed') === 'false'); b.click(); }); await p.waitForTimeout(200);
      const nach = await p.evaluate(() => { const l = [...[...document.querySelectorAll('#g-body .chips')][0].querySelectorAll('.chip')]; return { an: l.filter(x => x.getAttribute('aria-pressed') === 'true').map(x => x.textContent.trim()).join(','), n: l.length }; });
      P.ok('„Plan erstellen“: ein Tipp wählt um, genau eine Antwort trägt die Fläche', nach.an !== vor && nach.an.split(',').length === 1, vor + ' → ' + JSON.stringify(nach));
      // Gegenfälle: Schalter mit Bahn und Chip ohne Zustand ändern sich nicht
      await blaetterZu(p); await p.waitForTimeout(200);
      const geg = await p.evaluate(() => { const k = document.createElement('div'); k.className = 'card';
        k.innerHTML = '<div class="seg2"><button aria-pressed="true">Monat</button><button aria-pressed="false">Jahr</button></div><button class="chip more">+</button>'; document.querySelector('.view:not([hidden])').appendChild(k);
        const c = e => getComputedStyle(e), s = k.querySelector('.seg2 [aria-pressed="true"]'), m = k.querySelector('.chip.more'), f = v => { const t = document.createElement('i'); t.style.cssText = v; k.appendChild(t); const r = getComputedStyle(t); const o = [r.backgroundColor, r.color]; t.remove(); return o; };
        const aus = { seg: c(s).backgroundColor, mehrB: c(m).backgroundColor, mehrF: c(m).color, fill: f('background:var(--fill)')[0], ink: f('color:var(--ink)')[1] }; k.remove(); return aus; });
      P.ok('Gegenfall: gewählte Seite im Schalter weiter ohne Fläche; Chip ohne Zustand („+“) in der Karte behält Stufe 2 und die Tinte', geg.seg === 'rgba(0, 0, 0, 0)' && geg.mehrB === geg.fill && geg.mehrF === geg.ink, JSON.stringify(geg));
    }
    fehler.push(...o.fehler); await o.browser.close();
  }
  await P.ende(null, fehler);
});
