// Läuft in der Seite (kein Test): misst den obersten sichtbaren Teil (Blatt oder Bereich) auf Darstellungsfehler und gibt eine Liste von Funden zurück:
// über den Rand, abgeschnitten, gekürzt, Umbruch kurzer Texte, Texte übereinander, vom festen Fuß verdeckt, Graphen (Abstand der Linie zum Rand, Punkt), leere Flächen, Kontrast, Blöcke übereinander, große Zahl klebt.
module.exports = function audit(opt) {
  const out = [], W = innerWidth, H = innerHeight;
  const top = (() => { const o = [...document.querySelectorAll('dialog[open]:not(.zu)')]; if (o.length < 2) return o[0]; for (const [x, y] of [[0.5, 0.94], [0.5, 0.5], [0.5, 0.2]]) { const e = document.elementFromPoint(innerWidth * x, innerHeight * y), d = e && e.closest('dialog'); if (d) return d; } return o[o.length - 1]; })();
  const view = document.querySelector('.view:not([hidden])');
  const root = top || view;
  if (!root) return [{ t: 'kein-root' }];
  const RR = root.getBoundingClientRect();
  const name = el => { let s = el.tagName.toLowerCase(); if (el.id) s += '#' + el.id; else { const c = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).join('.'); if (c) s += '.' + c; } return s; };
  const pfad = el => { const a = []; for (let e = el; e && e !== document.body && a.length < 4; e = e.parentElement) a.unshift(name(e)); return a.join('>'); };
  const txt = el => (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 50);
  const csOf = el => getComputedStyle(el);
  const sichtbar = el => { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) return false; for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const c = csOf(e); if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) return false; } return true; };
  const alle = [...root.querySelectorAll('*')].filter(e => !e.closest('svg') || e.tagName === 'svg');
  const eigText = el => [...el.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim().length > 0);
  const textRect = el => { const rg = document.createRange(), rs = []; el.childNodes.forEach(n => { if (n.nodeType === 3 && n.nodeValue.trim()) { rg.selectNodeContents(n); rs.push(...rg.getClientRects()); } }); rs.filter(r => r.width > 0.5);
    if (!rs.length) return null; const l = Math.min(...rs.map(r => r.left)), t = Math.min(...rs.map(r => r.top)), r = Math.max(...rs.map(r => r.right)), b = Math.max(...rs.map(r => r.bottom));
    const zeilen = new Set(rs.map(r => Math.round(r.top / 4))).size; return { l, t, r, b, w: r - l, h: b - t, zeilen }; };
  const xScroller = el => { for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const c = csOf(e); if ((c.overflowX === 'auto' || c.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) return e; } return null; };
  const fund = (t, el, d) => out.push({ t, p: pfad(el), x: txt(el), d: d || '' });

  /* 1. Über den Bildschirmrand hinaus */
  const raus = [];
  alle.forEach(el => { if (!sichtbar(el)) return; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > H) return;
    if ((r.right > W + 1 || r.left < -1) && !xScroller(el) && !raus.some(p => p.contains(el))) { const c = csOf(el); if (c.position === 'fixed' && r.width >= W) return; raus.push(el); fund('ueber-rand', el, Math.round(r.left) + '..' + Math.round(r.right) + ' von ' + W); } });

  /* 2. Text abgeschnitten, 3. Umbruch kurzer Texte */
  const texte = alle.filter(el => eigText(el) && sichtbar(el));
  const TR = new Map();
  texte.forEach(el => { const tr = textRect(el); if (!tr) return; TR.set(el, tr); const c = csOf(el);
    if (c.overflowX !== 'visible' && el.scrollWidth > el.clientWidth + 1) fund(c.textOverflow === 'ellipsis' ? 'gekuerzt' : 'abgeschnitten', el, el.scrollWidth + ' > ' + el.clientWidth);
    else for (let e = el.parentElement; e && e !== root.parentElement; e = e.parentElement) { const ce = csOf(e); if (ce.overflowX === 'visible' && ce.overflowY === 'visible') continue; const er = e.getBoundingClientRect();
      if (ce.overflowX === 'hidden' || ce.overflowX === 'clip') { if ((tr.r > er.right + 1.5 || tr.l < er.left - 1.5) && tr.l < er.right - 2 && tr.r > er.left + 2 && tr.t < er.bottom && tr.b > er.top) { fund(ce.textOverflow === 'ellipsis' ? 'gekuerzt' : 'abgeschnitten', el, 'durch ' + name(e) + ' ' + Math.round(tr.r - er.right)); break; } }
      if ((ce.overflowY === 'hidden' || ce.overflowY === 'clip') && er.height < 200) { if ((tr.b > er.bottom + 2.5 || tr.t < er.top - 2.5) && tr.t < er.bottom - 2 && tr.b > er.top + 2) { fund('abgeschnitten-hoch', el, 'durch ' + name(e) + ' ' + Math.round(tr.b - er.bottom) + '/' + Math.round(er.top - tr.t)); break; } } }
    const len = txt(el).length; if (tr.zeilen > 1 && len <= 26 && !/\n/.test(el.innerText || '')) fund('umbruch', el, tr.zeilen + ' Zeilen');
  });

  /* 4. Texte übereinander */
  const imBild = texte.filter(el => { const r = TR.get(el); return r && r.b > 0 && r.t < H && r.r > 0 && r.l < W; });
  const getroffen = el => { const r = TR.get(el), e = document.elementFromPoint(Math.min(W - 1, Math.max(0, (r.l + r.r) / 2)), Math.min(H - 1, Math.max(0, (r.t + r.b) / 2))); return e && (e === el || el.contains(e) || e.contains(el)) ? null : e; };
  for (let i = 0; i < imBild.length; i++) for (let j = i + 1; j < imBild.length; j++) { const a = imBild[i], b = imBild[j]; if (a.contains(b) || b.contains(a)) continue; const ra = TR.get(a), rb = TR.get(b);
    const ox = Math.min(ra.r, rb.r) - Math.max(ra.l, rb.l), oy = Math.min(ra.b, rb.b) - Math.max(ra.t, rb.t); if (ox > 3 && oy > 4) { if (xScroller(a) || xScroller(b) || getroffen(a) || getroffen(b)) continue; fund('ueberlappt', a, 'mit ' + pfad(b) + ' „' + txt(b) + '“ ' + Math.round(ox) + '×' + Math.round(oy)); } }

  /* 5. Verdeckt (z. B. vom festen Fuß oder der Leiste): nur Texte ganz im Bild */
  if (opt && opt.verdeckt) imBild.forEach(el => { const r = TR.get(el); if (r.t < 0 || r.b > H) return; const e = getroffen(el); if (!e) return; const c = csOf(e); let fest = null; for (let x = e; x && x !== document.body; x = x.parentElement) { const p = csOf(x).position; if (p === 'fixed' || p === 'sticky') { fest = x; break; } }
    if (fest && !fest.contains(el) && fest.getBoundingClientRect().top > H * 0.45) fund('verdeckt', el, 'von ' + pfad(fest)); });

  /* 6. Graphen: Linie bis zum Rand, Punkt am Ende */
  root.querySelectorAll('svg').forEach(svg => { if (!sichtbar(svg)) return; const vb = svg.viewBox && svg.viewBox.baseVal; if (!vb || vb.width < 100) return; const sr = svg.getBoundingClientRect(); if (sr.bottom < 0 || sr.top > H) return;
    const linien = [...svg.querySelectorAll('path, polyline')].filter(p => { const c = csOf(p); if (c.display === 'none' || c.visibility === 'hidden') return false; if (c.fill !== 'none' && c.fill !== 'rgba(0, 0, 0, 0)') return false; if (c.stroke === 'none') return false; if (c.strokeDasharray && c.strokeDasharray !== 'none' && !/^\d+(\.\d+)?(px)?,? ?\d+(\.\d+)?(px)?$/.test(c.strokeDasharray) ) return false; let bb; try { bb = p.getBBox(); } catch (e) { return false; } return bb.width > vb.width * 0.3 && bb.height >= 0; });
    if (!linien.length) return; const l = linien.sort((a, b) => b.getBBox().width - a.getBBox().width)[0], bb = l.getBBox();
    const karte = svg.closest('.card, .ov, dialog, .view') || svg.parentElement, kr = karte.getBoundingClientRect(), k = sr.width / vb.width;
    const xl = sr.left + (bb.x - vb.x) * k, xr = sr.left + (bb.x + bb.width - vb.x) * k;
    const ende = svg.querySelector('.g-end, .g-dot, circle');
    out.push({ t: 'graph', p: pfad(svg), x: (svg.getAttribute('class') || '') + ' ' + (l.getAttribute('class') || ''), d: 'links ' + Math.round(xl - kr.left) + ' rechts ' + Math.round(kr.right - xr) + ' (svg ' + Math.round(sr.left - kr.left) + '/' + Math.round(kr.right - sr.right) + ') in ' + name(karte) + (ende ? '' : ' KEIN-PUNKT') }); });

  /* 7. Leere Flächen und Überschriften ohne Inhalt */
  root.querySelectorAll('.card, .folds, ul, ol, section, .figs, .list').forEach(el => { if (!sichtbar(el)) return; const r = el.getBoundingClientRect(); if (r.height < 8) return; if (!txt(el) && !el.querySelector('svg, canvas, input, img, textarea, select')) fund('leer', el, Math.round(r.width) + '×' + Math.round(r.height)); });
  root.querySelectorAll('h2, h3').forEach(h => { if (!sichtbar(h) || h.closest('.sh-head')) return; let n = h.nextElementSibling; while (n && !sichtbar(n)) n = n.nextElementSibling; if (!n && h.parentElement && !h.parentElement.matches('.sh-head, header, li')) { let pn = h.parentElement.nextElementSibling; while (pn && !sichtbar(pn)) pn = pn.nextElementSibling; if (!pn) fund('ueberschrift-ohne-inhalt', h); } });

  /* 8. Kontrast */
  const rgba = s => { const m = /rgba?\(([^)]+)\)/.exec(s); if (!m) return null; const p = m[1].split(/[, /]+/).map(parseFloat); return [p[0], p[1], p[2], p.length > 3 && !isNaN(p[3]) ? p[3] : 1]; };
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const ueber = (o, u) => { const a = o[3]; return [o[0] * a + u[0] * (1 - a), o[1] * a + u[1] * (1 - a), o[2] * a + u[2] * (1 - a), 1]; };
  const grund = el => { const st = []; let bild = false; for (let e = el; e; e = e.parentElement) { const c = csOf(e); if (c.backgroundImage && c.backgroundImage !== 'none' && /gradient/.test(c.backgroundImage) && e !== document.body && e !== document.documentElement) bild = true; const b = rgba(c.backgroundColor); if (b && b[3] > 0) { st.push(b); if (b[3] >= 0.99) break; } }
    let g = rgba(csOf(document.body).backgroundColor) || [0, 0, 0, 1]; if (g[3] < 0.5) g = matchMedia('(prefers-color-scheme: dark)').matches ? [10, 10, 11, 1] : [238, 241, 248, 1]; for (let i = st.length - 1; i >= 0; i--) g = ueber(st[i], g); return { g, bild }; };
  imBild.forEach(el => { const c = csOf(el), f = rgba(c.color); if (!f) return; if (c.webkitTextFillColor && /rgba?\(/.test(c.webkitTextFillColor)) { const t = rgba(c.webkitTextFillColor); if (t && t[3] === 0) return; } let op = 1; for (let e = el; e && e !== document.body; e = e.parentElement) op *= +csOf(e).opacity; const { g, bild } = grund(el); if (bild) return; const v = ueber([f[0], f[1], f[2], f[3] * op], g); const a = lum(v), b = lum(g), k = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    if (k < 2.7) fund('kontrast', el, k.toFixed(2) + ' ' + c.color + ' auf ' + g.slice(0, 3).map(Math.round).join(',')); });

  /* 9. Geschwister übereinander (Blöcke) */
  const block = el => { const c = csOf(el); return c.position !== 'absolute' && c.position !== 'fixed' && c.position !== 'sticky' && c.display !== 'inline' && c.display !== 'contents'; };
  const pruefK = (el, t) => { if (t > 5) return; const ks = [...el.children].filter(k => k.tagName !== 'svg' && sichtbar(k) && block(k)); const pc = csOf(el); const reihe = /flex|grid/.test(pc.display) && !(pc.display.includes('flex') && pc.flexDirection.startsWith('column'));
    if (!reihe) for (let i = 1; i < ks.length; i++) { const a = ks[i - 1].getBoundingClientRect(), b = ks[i].getBoundingClientRect(); if (b.top < a.bottom - 3 && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 6 && b.bottom > a.top + 3 && csOf(ks[i]).float === 'none' && csOf(ks[i - 1]).float === 'none') fund('bloecke-uebereinander', ks[i], 'mit ' + name(ks[i - 1]) + ' ' + Math.round(a.bottom - b.top)); }
    ks.forEach(k => pruefK(k, t + 1)); };
  pruefK(root, 0);

  /* 10. Große Zahl klebt am Nächsten */
  root.querySelectorAll('.hero').forEach(h => { if (!sichtbar(h)) return; let n = h.nextElementSibling; while (n && !sichtbar(n)) n = n.nextElementSibling; if (!n) return; const a = h.getBoundingClientRect(), b = n.getBoundingClientRect(); if (b.top - a.bottom < 6) fund('klebt', n, 'unter hero ' + Math.round(b.top - a.bottom)); });

  /* 11. Text klebt außen an einem Kasten, 12. Text klebt innen am Rand eines Kastens, 13. Kästen kleben aneinander (v300, sein Bild 15.12.: Hinweis dicht unter dem Kasten der Kurve) */
  const ENG = (opt && opt.eng) || 0;   // ENG=4 in lauf.js: Schwellen um 4 px weiter, zum Ansehen der Grenzfälle
  const flaeche = el => { const c = csOf(el), b = rgba(c.backgroundColor); return (b && b[3] > 0.02) || (c.boxShadow && c.boxShadow !== 'none') || parseFloat(c.borderTopWidth) > 0 && parseFloat(c.borderBottomWidth) > 0 || (c.backgroundImage && c.backgroundImage !== 'none'); };
  const kaesten = alle.filter(el => { if (el === root || !sichtbar(el) || el.tagName === 'svg') return false; const r = el.getBoundingClientRect(); if (r.width < 100 || r.height < 36 || r.bottom < 0 || r.top > H) return false; for (let e = el; e && e !== root; e = e.parentElement) { const p = csOf(e).position; if (p === 'fixed' || p === 'sticky') return false; } return flaeche(el); });   // fester Fuß: Die Liste läuft darunter durch, das ist kein Kleben
  const KR = new Map(kaesten.map(k => [k, k.getBoundingClientRect()]));
  imBild.forEach(el => { const r = TR.get(el); if (xScroller(el)) return;
    for (const k of kaesten) { if (k.contains(el) || el.contains(k)) continue; const b = KR.get(k);
      const ox = Math.min(r.r, b.right) - Math.max(r.l, b.left), oy = Math.min(r.b, b.bottom) - Math.max(r.t, b.top);
      const unten = r.t - b.bottom, oben = b.top - r.b;
      if (ox > 8 && ((unten > -1 && unten < 9 + ENG) || (oben > -1 && oben < 7 + ENG))) { fund('klebt-kasten', el, (unten > -1 && unten < 9 + ENG ? 'unter ' : 'über ') + name(k) + ' ' + (Math.round(Math.max(unten, oben) * 10) / 10)); break; }
      const li = r.l - b.right, re = b.left - r.r;
      if (oy > 6 && ((li > -1 && li < 5) || (re > -1 && re < 5))) { fund('klebt-kasten', el, 'neben ' + name(k) + ' ' + (Math.round(Math.max(li, re) * 10) / 10)); break; } } });
  const karten = kaesten.filter(k => { const r = KR.get(k); return r.width >= 120 && r.height >= 56 && parseFloat(csOf(k).borderTopLeftRadius) >= 12; });
  imBild.forEach(el => { const r = TR.get(el); let k = null; for (let e = el.parentElement; e && e !== root.parentElement; e = e.parentElement) if (karten.includes(e)) { k = e; break; } if (!k || xScroller(el)) return;
    for (let e = el; e && e !== k; e = e.parentElement) if (kaesten.includes(e) || (e !== el && flaeche(e)) || csOf(e).position === 'absolute') return;   // Text in einem eigenen kleinen Kasten (Knopf, Marke) oder frei gesetzt zählt nicht zur Karte
    const b = KR.get(k), l = r.l - b.left, re = b.right - r.r, o = r.t - b.top, u = b.bottom - r.b;
    if (r.b < b.top || r.t > b.bottom) return;
    const m = []; if (l < 10 + ENG) m.push('links ' + Math.round(l)); if (re < 8 + ENG) m.push('rechts ' + Math.round(re)); if (o < 7 + ENG) m.push('oben ' + Math.round(o)); if (u < 7 + ENG) m.push('unten ' + Math.round(u));
    if (m.length) fund('klebt-innen', el, 'in ' + name(k) + ' ' + m.join(', ')); });
  const pruefG = (el, t) => { if (t > 6) return; const ks = [...el.children].filter(k => k.tagName !== 'svg' && sichtbar(k) && block(k)); const pc = csOf(el); const reihe = /flex|grid/.test(pc.display) && !(pc.display.includes('flex') && pc.flexDirection.startsWith('column')) && !(pc.display.includes('grid') && pc.gridTemplateColumns.split(' ').length < 2);
    if (!reihe) for (let i = 1; i < ks.length; i++) { if (!kaesten.includes(ks[i]) || !kaesten.includes(ks[i - 1])) continue; const a = ks[i - 1].getBoundingClientRect(), b = ks[i].getBoundingClientRect(), g = b.top - a.bottom; if (g > 0.5 && g < 6 + ENG && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 20) fund('kaesten-kleben', ks[i], 'unter ' + name(ks[i - 1]) + ' ' + (Math.round(g * 10) / 10)); }
    ks.forEach(k => pruefG(k, t + 1)); };
  pruefG(root, 0);
  return out;
};
