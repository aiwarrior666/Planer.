// Regelblatt (17.12.): die Design-Regeln aus DESIGN.md als Bilder im Format des Handys, mit echten Ausschnitten aus der App (design-muster.js).
// node tests/werkzeug/regelblatt.js <ordner mit den Mustern> <ordner für die Bilder>     Texte stehen hier; wer DESIGN.md ändert, zieht sie nach.
const fs = require('fs'); const { chromium } = require('playwright');
const MU = (process.argv[2] || '.').replace(/\/?$/, '/'), AUS = (process.argv[3] || '.').replace(/\/?$/, '/'); fs.mkdirSync(AUS, { recursive: true });
const bild = (n, b) => { const d = fs.readFileSync(MU + n + '.png'); const w = d.readUInt32BE(16) / 2; return '<img src="data:image/png;base64,' + d.toString('base64') + '" style="width:' + Math.min(w, b || 398) + 'px">'; };
const IM_BLATT = ['blatt', 'feld', 'kreuz', 'menue', 'textfeld', 'rot', 'einst', 'satz', 'uebreiter'];   // Ausschnitte aus einem Blatt: mit Rahmen, damit der hellere Grund nicht wie ein Fehler aussieht
const teil = (n, name, regel, b) => '<div class="t' + (b ? ' n' : '') + '"><span class="' + (IM_BLATT.includes(n) ? 'b' : '') + '">' + bild(n, b) + '</span>' + (name || regel ? '<p><b>' + name + '</b>' + regel + '</p>' : '') + '</div>';
const gruppe = (marke, titel, satz, inhalt) => '<section><h2><i class="m ' + marke[0] + '">' + marke[1] + '</i>' + titel + '</h2><p class="s">' + satz + '</p>' + inhalt + '</section>';
const zwei = l => l.join('');
const farbe = (f, name, sinn) => '<div class="f"><u style="background:' + f + '"></u><p><b>' + name + '</b>' + sinn + '</p></div>';
const SEITEN = [
  ['1', 'Was ist fest, was ist Glas', 'Festes ist eine ruhige Fläche. Glas trägt nur, was gewählt ist oder schwebt. Nie zwei Linien nebeneinander.',
    gruppe(['fest', 'Fest'], 'Fläche mit einer Linie', 'Steht fest auf der Seite. Eine Farbe, eine feine Kante, kein Glas, kein Schatten.',
      teil('karte', 'Karte', 'Rundung 24. Auch jede Liste ist eine Karte.') + zwei([teil('kachel', 'Kachel', 'Rundung 16, im Raster.', 135), teil('feld', 'Feld', 'Fast eine Kapsel, Schrift 16.', 234)])) +
    gruppe(['deck', 'Deckend'], 'Blatt', 'Alles, was sich öffnet. Nichts scheint durch, dahinter wird es dunkel und unscharf. Rundung 32.', teil('blatt', '', '')) +
    gruppe(['glas', 'Glas'], 'Schwebt über dem Inhalt', 'Durchscheinend, dahinter unscharf, außen der Ring.',
      teil('leiste', 'Leiste unten', '') + zwei([teil('hinweis', 'Hinweis', 'Über der Leiste, höchstens eine Aktion.', 260), teil('menue', 'Menü', 'Löschen rot und zuletzt.', 230)])) +
    gruppe(['glas', 'Glas'], 'Ist gewählt', 'Nur der Ring. Keine Fläche, keine Farbe.',
      teil('chips', 'Chip', '') + teil('wochenleiste', 'Heute in der Wochenleiste', '') + zwei([teil('schalter', 'Schalter', 'Die Bahn hat keine Kante.', 143), teil('uebreiter', 'Reiter der Übung', '')])) +
    gruppe(['glas', 'Glas'], 'Knopf am Rand', 'Runde Knöpfe oben auf einer Seite oder im Kopf eines Blatts: nur der Ring.', zwei([teil('rund', 'Zahnrad, „+“', '', 54), teil('kreuz', 'Schließen', '', 56)])) +
    gruppe(['ohne', 'Ohne'], 'Keine Fläche', 'Text, Überschriften und Reiter der Seite stehen frei.', teil('reiter', 'Reiter der Seite', 'Gewählt: heller, kurzer Strich in der Farbe des Bereichs.') + teil('abschnitt', 'Abschnittstitel', 'Rechts höchstens eine Aktion als blaue Schrift.'))],
  ['2', 'Knöpfe, Auswahl, Felder', 'Jede Art sieht überall gleich aus. Alle Tippflächen mindestens 44 × 44.',
    gruppe(['blau', 'Aktion'], 'Hauptknopf', 'Der einzige voll blaue Knopf. Höchstens einer je Ansicht. Kapsel, 44 hoch, Schrift 15 fett.', teil('haupt', '', '')) +
    gruppe(['fest', 'Fest'], 'Nebenknopf', 'Kapsel, 44 hoch, helle Fläche mit einer Kante, Schrift 13,5. Löschen: dieselbe Kapsel mit roter Schrift, immer unter dem Hauptknopf.', teil('neben', '', '') + teil('rot', '', '')) +
    gruppe(['fest', 'Fest'], 'Chip', 'Kapsel, 32 hoch. Nicht gewählt: Fläche mit Kante. Gewählt: Glas-Ring.', teil('chips', '', '')) +
    gruppe(['fest', 'Fest'], 'Schalter', 'Zwei oder drei Seiten in einer Bahn. Die gewählte Seite ist ein Ring, der gleitet.', teil('schalter', '', '')) +
    gruppe(['fest', 'Fest'], 'Feld', 'Schrift 16 (sonst zoomt das iPhone). Beim Tippen eine graue Kante, kein blauer Rahmen.', teil('feld', '', '') + teil('textfeld', '', '')) +
    gruppe(['fest', 'Fest'], 'Zeilen', 'Eine Liste ist eine Karte, die Zeilen trennt eine Haarlinie. Ein Tipp auf die Zeile öffnet, kein eigener Knopf. 44 hoch, mit zweiter Zeile 52.', teil('zeilen', '', '') + teil('klapp', 'Klappzeile', 'Anzahl rechts, klappt in derselben Karte auf.')) +
    gruppe(['fest', 'Fest'], 'Satz im Training', 'Kästchen für Zahlen, Zahl in der Zahlenschrift.', teil('satz', '', ''))],
  ['3', 'Farben, Schrift, Rundung, Maße', 'Farbe heißt immer etwas. Drei Schriften, feste Stufen.',
    '<section><h2>Farben</h2><div class="fs">' + farbe('linear-gradient(180deg,#5B95F7,#2563EB)', 'Blau', 'Aktion. Voll nur am Hauptknopf, sonst als Schrift.') + farbe('#34D399', 'Grün', 'Besser, erledigt.') + farbe('#FF736A', 'Rot', 'Schlechter, löschen.') + farbe('#F5C451', 'Gold', 'Rekord.') +
      farbe('linear-gradient(90deg,#3B82F6 25%,#C084FC 25% 50%,#FB923C 50% 75%,#34D399 75%)', 'Kennfarben', 'Planer, Gesundheit, Finanzen, Training: nur Symbol, Punkt im Titel, Strich am Reiter, Graph.') +
      farbe('linear-gradient(90deg,#F5F5F7 33%,#A1A1A6 33% 66%,#8A8A90 66%)', 'Text', 'Inhalt, Nebentext, das Leiseste.') + farbe('linear-gradient(90deg,#131314 33%,#222223 33% 66%,#313132 66%)', 'Flächen', 'Karte, Bedienteil, gedrückt. Im Blatt je eine Stufe heller.') + '</div></section>' +
    '<section><h2>Schrift</h2>' + teil('kopf', 'Titelschrift', 'Titel, Abschnittstitel, Reiter, die eine große Zahl.') + teil('zahl', 'Große Zahl', 'Zuerst die Zahl, darunter der Vergleich.') + teil('karte-heute', 'Zahlenschrift', 'Jede Zahl in Karten, Listen, Kacheln, Feldern.') +
      '<p class="stufen"><b>Stufen</b>46 große Zahl · 32 Zahl in der Karte · 30 Titel · 20 Titel im Blatt · 17 Reiter · 16 Abschnitt und Eingabe · 15 Wert und Knopf · 13,5 Listentext · 13 Chip und Schalter · 12 Nebentext · 11 Etikett</p></section>' +
    '<section><h2>Rundung</h2><div class="rs"><div><u style="border-radius:999px;width:74px"></u>Kapsel<small>Knopf, Chip, Schalter, Leiste</small></div><div><u style="border-radius:50%;width:34px"></u>Kreis<small>runder Knopf</small></div><div><u style="border-radius:16px 16px 0 0;width:60px"></u>32<small>Blatt</small></div><div><u style="border-radius:12px;width:60px"></u>24<small>Karte, Liste</small></div><div><u style="border-radius:8px;width:60px"></u>16<small>Kachel, Menü</small></div></div></section>' +
    '<section><h2>Maße</h2><p class="stufen">Seitenrand 16 · Abstand zwischen Blöcken 12 · vor einem Abschnitt 24 · Karte innen 12 · Zeile 44 oder 52 · Knopf 44 · Chip 32 · Tippfläche mindestens 44 × 44</p></section>' +
    '<section><h2>Zustände</h2><p class="stufen"><b>Gewählt</b>Glas-Ring, Schrift hell und fett. Nie Fläche, nie Farbe.<br><b>Gedrückt</b>Zeile wird heller, Knopf gibt nach, Schrift wird halb durchsichtig.<br><b>Gesperrt</b>40 % Deckkraft.<br><b>Leer</b>Ein Satz und die eine Aktion, die füllt.</p></section>'],
];
const CSS = 'body{margin:0;background:#0A0A0B;color:#F5F5F7;font:14px/1.4 Inter,sans-serif;width:430px}main{padding:22px 16px 26px}h1{font:700 25px/1.15 "Inter Display",Inter;margin:0 0 6px;letter-spacing:-.02em}h1 span{color:#3B82F6}.e{color:#A1A1A6;margin:0 0 4px;font-size:14.5px}' +
  'section{margin-top:22px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1)}h2{font:700 17px/1.2 "Inter Display",Inter;margin:0 0 4px;display:flex;align-items:center;gap:8px}.s{color:#A1A1A6;margin:0 0 6px}' +
  '.m{font:600 10.5px/1 Inter;font-style:normal;letter-spacing:.06em;text-transform:uppercase;padding:5px 7px;border-radius:6px}.m.fest{background:rgba(255,255,255,.1);color:#D6D6DA}.m.glas{background:rgba(96,165,250,.18);color:#93C5FD}.m.deck{background:rgba(245,196,81,.16);color:#F5C451}.m.ohne{background:none;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);color:#A1A1A6}.m.blau{background:#2563EB;color:#fff}' +
  '.t{margin:8px 0 0}.t>span{display:block;margin-left:-8px;width:max-content;max-width:calc(100% + 16px)}.t>span.b{margin-left:0;border-radius:14px;overflow:hidden;box-shadow:0 0 0 1px rgba(255,255,255,.08)}.t img{display:block;max-width:100%}.t.n{display:flex;align-items:center;gap:12px}.t.n>span{flex:none}.t.n p{margin:0}.t p{margin:2px 0 0;color:#A1A1A6;font-size:13px}.t p b{color:#F5F5F7;font-weight:600;margin-right:6px}.zwei{display:grid;grid-template-columns:1fr 1fr;gap:6px;align-items:end}' +
  '.fs{display:grid;gap:10px;margin-top:10px}.f{display:flex;gap:12px;align-items:center}.f u{flex:none;width:54px;height:30px;border-radius:9px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}.f p{margin:0;color:#A1A1A6;font-size:13px}.f b{color:#F5F5F7;font-weight:600;margin-right:6px}' +
  '.stufen{color:#C9C9CE;font-size:13.5px;line-height:1.6;margin:8px 0 0}.stufen b{color:#F5F5F7;margin-right:6px}' +
  '.rs{display:flex;gap:12px;align-items:flex-end;margin-top:12px;font-size:12.5px;text-align:center}.rs div{display:flex;flex-direction:column;align-items:center;gap:5px}.rs u{display:block;height:34px;background:rgba(255,255,255,.1);box-shadow:inset 0 0 0 1px rgba(255,255,255,.28)}.rs small{color:#A1A1A6;font-size:10.5px;max-width:86px}';
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 430, height: 900 }, deviceScaleFactor: 3 }), p = await c.newPage();
  for (const [nr, titel, satz, inhalt] of SEITEN) {
    await p.setContent('<!doctype html><meta charset="utf-8"><style>' + CSS + '</style><main><h1><span>' + nr + '</span> · ' + titel + '</h1><p class="e">' + satz + '</p>' + inhalt + '</main>');
    await p.screenshot({ path: AUS + 'REGELN-' + nr + '.png', fullPage: true });
  }
  console.log('fertig:', SEITEN.map(s => AUS + 'REGELN-' + s[0] + '.png').join(' ')); await b.close();
})();
