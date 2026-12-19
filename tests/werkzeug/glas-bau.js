// Baut den Block „Glas“ (Fassung B, seine Wahl 17.12.) in index.html ein: node tests/werkzeug/glas-bau.js
// Der Ring ist der an seinem Bild der Eingabeleiste gemessene (Werte unverändert aus der Auswahl vom 17.12.); hier nur als ein Baustein für alle Teile.
const fs = require('fs'); const P = require('path').join(__dirname, '..', '..', 'index.html'); let s = fs.readFileSync(P, 'utf8');
const a = Math.max(s.indexOf('/* Auswahl (v303'), s.indexOf('/* ---------- Glas (v303) ----------')), e0 = Math.max(s.indexOf('.tabs-in.zieht .tab[aria-current="page"]::before', a), s.indexOf('/* ---------- Glas (v303)') < 0 ? s.indexOf('.chip[aria-pressed="true"]::before', a) : -1), e = s.indexOf('\n', e0);
if (a < 0 || e0 < 0) throw new Error('Anker fehlt');
const alt = s.slice(a, e);
const { bg: BG, bs: BS } = require('./glas-auslauf.json');   // Auslauf und äußere Pixel: unverändert aus der Auswahl vom 17.12. (Stand edbeb85); liegt seit 17.12. abends im Repo statt im Arbeitsordner der Sitzung
const g = x => 'rgba(var(--gl),' + x + ')', k = x => 'rgba(0,0,0,' + x + ')';
const D = 'var(--gd,100%)', o = p => 'calc(' + D + '*' + p + ')', u = p => 'calc(100% - ' + D + '*' + p + ')', N = 'var(--hn)';
const LINIE = 'linear-gradient(180deg,' + [g(.4) + ' 3px', g(.36) + ' calc(3px + ' + D + '*.012)', g(.28) + ' max(' + o(.067) + ',calc(3px + ' + D + '*.012))', g(.215) + ' ' + o(.146), g(.19) + ' ' + o(.25), g(.135) + ' ' + o(.37), g(.125) + ' ' + o(.5),
  g(.125) + ' ' + u(.5), g(.135) + ' ' + u(.37), g(.18) + ' ' + u(.25), g(.2) + ' ' + u(.146), g(.26) + ' min(' + u(.067) + ',calc(100% - 3px - ' + D + '*.012))', g(.33) + ' calc(100% - 3px - ' + D + '*.012)', g(.369) + ' calc(100% - 3px)'].join(',') + ') border-box';
const SCHEIN = 'linear-gradient(180deg,' + [k(.451) + ' 0', k(.451) + ' 1px', k(.629) + ' 1px', k(.629) + ' 2px', k(.53) + ' 2px', k(.53) + ' ' + o(.07), k(.62) + ' ' + o(.15), k(.74) + ' ' + o(.25), k(.9) + ' ' + o(.37), k(1) + ' ' + o(.5),
  k(1) + ' ' + u(.5), k(.9) + ' ' + u(.37), k(.74) + ' ' + u(.25), k(.62) + ' ' + u(.15), k(.53) + ' ' + u(.07), k(.53) + ' calc(100% - 2px)', k(.614) + ' calc(100% - 2px)', k(.614) + ' calc(100% - 1px)', k(.451) + ' calc(100% - 1px)', k(.451) + ' 100%'].join(',') + ') padding-box';
const MASKE = 'linear-gradient(#000 0 0) border-box,' + SCHEIN + ',linear-gradient(#000 0 0) content-box';
const BILD = 'content:"";box-sizing:border-box;border:1px solid transparent;padding:2px;border-radius:inherit;pointer-events:none;background:' + LINIE + ';-webkit-mask:' + MASKE + ';-webkit-mask-composite:source-out,source-over;mask:' + MASKE + ';mask-composite:subtract,add';
const LAGE = 'position:absolute;left:0;top:0;right:auto;bottom:auto;width:calc(100%*' + N + ');height:calc(100%*' + N + ');transform:scale(calc(1/' + N + '));transform-origin:0 0';
const BLUR = '-webkit-backdrop-filter:blur(24px) saturate(1.2);backdrop-filter:blur(24px) saturate(1.2)';
const WAHL = ['.chip[aria-pressed="true"]', '.lx-tab[aria-pressed="true"]', '.pf-d[aria-pressed="true"]', '.lx-akt button[aria-pressed="true"]', '.rv-b.an'];
const KNOPF = ['.x', '.x.sm', '.add', '.lx-m'];
const SCHWEB = ['.toast', '.lx-pm', '.pull-m', '#bb-bar'];
const W1 = '100%/' + N;   // Breite der Linse, wie sie zu sehen ist
const block = `/* ---------- Glas (v303) ----------
   Sein Weg 17.12.: Auswahl als Linie wie Glas („genauso die Linien“ nach seinem Bild der Eingabeleiste, Fläche „völlig transparent“, „auf den kleinsten Pixel“), dann Glas auf allem („zu viel“),
   dann seine Wahl B: Glas nur, wo sich etwas ändert oder schwebt, „so wie iOS das macht“. Karten, Kacheln, Felder und nicht gewählte Knöpfe bleiben einfarbige Flächen.
   Glas tragen: 1. Gewähltes (Chips, Reiter der Übung, Tage im Wochenplan, Dropsatz, Reserve, Markierung der Schalter .seg2, heute in der Wochenleiste, gewählter Bereich in der Leiste unten;
   ohne Bereichsfarbe. Seit 17.12. abends, seine Wahl B aus Tafel 22 („man sieht nicht genug, was ausgewählt ist“): Eine gewählte Kapsel unter anderen Kapseln trägt unter dem Ring die Fläche Stufe 3 (--sel),
   denn durchsichtig war sie dunkler als die nicht gewählten daneben. Wandernde Markierungen und der heutige Tag bleiben ohne Fläche: Dort gibt es keine gefüllten Nachbarn), 2. Schwebendes (Leiste unten, Hinweis, Menüs, Balken beim Anpassen; durchscheinend mit Unschärfe), 3. die Knöpfe am Rand einer Seite oder eines Blatts
   (rund: Zahnrad, „+“, Schließen; „…“; ohne Fläche).
   Überall derselbe Ring, an seinem Bild Pixel für Pixel gemessen: eine Linie von einem Gerätepixel, oben und unten hell (40 % und 37 %), um die Ecke abfallend bis rund 12 % an den Seiten;
   dahinter zwei Pixel Schein, ein Auslauf von rund 7 pt nach innen (--g-aus), außen ein Pixel und an den Seiten ein dunkles (--g-pix).
   --hn = Gerätepixel je Punkt, --hp = ein Gerätepixel, --gl = Farbe der Linie, --gk = Gegenkante außen, --gd = Durchmesser der Ecke in Gerätepixeln (ohne Angabe die ganze Höhe: Kapsel und Kreis).
   Der Ring liegt in ::before (::after trägt meist die Tippfläche; an der Leiste unten umgekehrt): in --hn-facher Größe gebaut und verkleinert, darin ist 1px genau ein Gerätepixel
   (Rahmen = Linie, Innenabstand = die zwei Pixel dahinter); drei Masken schneiden die Mitte frei. Bei festen Ecken braucht der Ring die Ecke mal --hn.
   Wandernde Markierungen (.seg2, Leiste unten) sind selbst der Ring: Ihr transform endet deshalb mit der Verkleinerung. Werte und Messung: BEREICHE.md, „Design im Einzelnen“; tests/auswahl.js, tests/glas.js. */
:root{--hn:1;--hp:calc(1px/var(--hn));--gl:11,18,32;--gk:255,255,255;
  --g-aus:${BG};
  --g-pix:${BS}}
@media (-webkit-min-device-pixel-ratio:2),(min-resolution:2dppx){:root{--hn:2}}
@media (-webkit-min-device-pixel-ratio:3),(min-resolution:3dppx){:root{--hn:3}}
@media (prefers-color-scheme:dark){:root{--gl:255,255,255;--gk:0,0,0}}
/* 1. Gewähltes */
${WAHL.join(',')}{position:relative;background:var(--g-aus),var(--sel);color:var(--ink);box-shadow:var(--g-pix)}
.seg2 button[aria-pressed="true"]{background:var(--g-aus);box-shadow:var(--g-pix)}
.wd.now{background:var(--g-aus);box-shadow:var(--g-pix);--gd:calc(32px*${N})}
/* 3. Knöpfe am Rand (aufgeklappt behält „…“ seine Fläche) */
${KNOPF.join(',')}{background:var(--g-aus);box-shadow:var(--g-pix)}
.lx-m[aria-expanded="true"]{background:var(--g-aus),var(--fill)}
/* 2. Schwebendes: durchscheinend, der Ring ist die Kante */
.tabs-in{background:var(--g-aus),var(--glass);box-shadow:var(--g-pix),0 14px 40px -10px rgba(0,0,0,.5);--f:1;--sx:1;--sy:1}
.toast{background:var(--g-aus),var(--glass);box-shadow:var(--g-pix),0 6px 24px rgba(0,0,0,.3)}
.lx-pm,.pull-m{background:var(--g-aus),color-mix(in srgb,var(--schild) 84%,transparent);${BLUR};box-shadow:var(--g-pix),0 14px 36px rgba(0,0,0,.4);--gd:calc(32px*${N})}
#bb-bar{background:var(--g-aus),color-mix(in srgb,var(--schild) 84%,transparent);${BLUR};box-shadow:var(--g-pix)}
/* der Ring */
${WAHL.concat(['.seg2 button[aria-pressed="true"]', '.wd.now'], KNOPF, SCHWEB).map(x => x + '::before').join(',')},.tabs-in::after{${LAGE};${BILD}}
.wd.now::before{border-radius:calc(16px*${N})}
.lx-pm::before,.pull-m::before{border-radius:calc(16px*${N})}
#bb-bar::before{border-radius:calc(22px*${N})}
.seg2 button[aria-pressed="true"]::before{z-index:-1;box-shadow:none}
/* Leiste unten: Der gewählte Bereich ist ein Ring, der wandert (--i), bei „Gesundheit“ breiter ist (--f) und unter dem Finger größer wird (--sx, --sy);
   Auslauf und äußere Pixel liegen am Knopf des Bereichs, in derselben Breite */
.tabs-in.breit{--f:1.13}
@media (max-width:350px){.tabs-in.breit{--f:1.24}}
.tabs-in.zieht{--f:1;--sx:1.07;--sy:1.12}
.tabs-in::before,.tabs-in.breit::before,.tabs-in.zieht::before{${BILD};background-color:transparent;box-shadow:none;bottom:auto;width:calc((100% - 8px - var(--n,5)*2px)/var(--n,5)*var(--f)*${N});height:calc((100% - 10px)*${N});transform-origin:0 0;
  transform:translate(calc(var(--i,0)*(${W1}/var(--f) + 2px) - ${W1}*(var(--f) - 1)/(2*var(--f)) - ${W1}*(var(--sx) - 1)/2),calc(-100%/${N}*(var(--sy) - 1)/2)) scale(calc(var(--sx)/${N}),calc(var(--sy)/${N}))}
@media (max-width:350px){.tabs-in.breit::before{transform:translate(calc(var(--i,0)*(${W1}/var(--f) + 2px) - ${W1}*(var(--f) - 1)/(2*var(--f)) - ${W1}*(var(--sx) - 1)/2),calc(-100%/${N}*(var(--sy) - 1)/2)) scale(calc(var(--sx)/${N}),calc(var(--sy)/${N}))}}
.tab[aria-current="page"]{position:relative}
.tab[aria-current="page"]::before{content:"";position:absolute;z-index:-1;top:0;bottom:0;left:calc(50% - 50%*var(--f));width:calc(100%*var(--f));border-radius:999px;background:var(--g-aus);box-shadow:var(--g-pix);pointer-events:none}
.tabs-in.zieht .tab[aria-current="page"]::before{display:none}`;
s = s.slice(0, a) + block + s.slice(e);
const gl = '@keyframes gleit{from{transform:translateX(var(--von,0))}}';
if (s.includes(gl)) s = s.replace(gl, '@keyframes gleit{from{transform:translateX(var(--von,0)) scale(calc(1/var(--hn)))}}   /* seit dem Glas ist die Markierung der Ring: in --hn-facher Größe, darum endet jede Bewegung mit der Verkleinerung */');
else if (!s.includes('@keyframes gleit{from{transform:translateX(var(--von,0)) scale(calc(1/var(--hn)))}}')) throw new Error('gleit fehlt');
fs.writeFileSync(P, s); console.log('ok', block.length);
