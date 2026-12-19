// Übungskatalog und „Übung wählen“ (Nacht 12./13.12., P1): der Block im Code, die Suche, das Anlegen aus dem Katalog, das Blatt der Übung mit Muskeln und Hinweis,
// „Übung bearbeiten“ (Gruppe, Bereich, Schritt), die geratene Gruppe und der rote Knopf im Fuß. Seine 15 Übungen und drei Einheiten kommen aus tests/start-gym.json (bis v302 der Block start-gym, sein Ja),
// die Einheiten der letzten Wochen sind ausgedacht.
// P2 (Ausbau auf über 500): Abschnitt „Abnahme P2“ im Block-Teil (Menge, Muskeln, Geräte, Bausteine je Ort, Plausibilität, die 213 aus P1 eingefroren) und am Ende im Browser.
const fs = require('fs'), path = require('path');
const { oeffnen, text, bereich, gespeichert, pruefer, lauf, tag } = require('./lib');

const HTML = fs.readFileSync(path.resolve(__dirname, '..', 'index.html'), 'utf8');
const BLOCK = (HTML.match(/<script type="text\/plain" id="katalog"[^>]*>([\s\S]*?)<\/script>/) || [])[1] || '';
const START = JSON.parse(fs.readFileSync(path.resolve(__dirname, 'start-gym.json'), 'utf8'));   // seine drei Pläne mit 15 Übungen (bis v302 als Block start-gym in index.html)
const SEINE = Object.values(START.ex).map(x => x.n);
const MUSKELN = ['brust', 'lat', 'ruecken_oben', 'schulter_vorne', 'schulter_seite', 'schulter_hinten', 'bizeps', 'trizeps', 'unterarm', 'quadrizeps', 'beinbeuger', 'gesaess', 'waden', 'adduktoren', 'abduktoren', 'bauch', 'unterer_ruecken', 'nacken'];
/* Gruppe aus dem Namen bis P1 (Stand v282), zum Vergleich: Seine 15 Übungen müssen dieselbe Gruppe behalten */
const altGruppe = n => { n = n.toLowerCase(); return /bauch|crunch|beinheben|neck|nacken|schulter|seitheben/.test(n) ? '' : /bein|knie|waden|ausfallschritt|kreuzheben|abdukt|addukt/.test(n) ? 'beine' : /rudern|latzug|klimmz|pull|reverse/.test(n) ? 'ruecken'
  : /curl|trizeps|bizeps|stirnpress|dips/.test(n) ? 'arme' : /bank|brust|butterfly|liegest/.test(n) ? 'brust' : ''; };
/* Vergleich ohne Reihenfolge der Schlüssel */
const ordne = x => Array.isArray(x) ? x.map(ordne) : x && typeof x === 'object' ? Object.keys(x).sort().reduce((o, k) => (o[k] = ordne(x[k]), o), {}) : x;
const gleich = (a, b) => JSON.stringify(ordne(a)) === JSON.stringify(ordne(b));
const GNAME = { ruecken: 'Rücken', brust: 'Brust', arme: 'Arme', beine: 'Beine', '': 'Sonstige' };
/* Die 213 Einträge aus P1 (Stand 13.12. vor P2), eingefroren: Kennung und Name bleiben für immer (ex.c zeigt auf die Kennung, der Name verknüpft seine Übungen) */
const P1 = [
  'bankdruecken=Bankdrücken;bank_kh=Bankdrücken Kurzhantel;bank_mp=Bankdrücken Multipresse;bodendruecken_kh=Bodendrücken Kurzhantel;schraegbank=Schrägbankdrücken;schraegbank_kh=Schrägbankdrücken Kurzhantel;schraegbank_mp=Schrägbankdrücken Multipresse;negativbank=Negativbankdrücken',
  'negativbank_kh=Negativbankdrücken Kurzhantel;brustpresse=Brustpresse;brustpresse_schraeg=Schräge Brustpresse;brustpresse_neg=Negative Brustpresse;brustdruecken_kabel=Brustdrücken Kabel stehend;butterfly=Butterfly;butterfly_weit=Butterfly weit;fliegende_kh=Fliegende Kurzhantel',
  'fliegende_kh_schraeg=Fliegende Kurzhantel schräg;fliegende_kabel=Fliegende Kabel;fliegende_kabel_unten=Fliegende Kabel von unten;fliegende_kabel_oben=Fliegende Kabel von oben;liegestuetze=Liegestütze;liegestuetze_haende=Liegestütze Hände erhöht;liegestuetze_fuesse=Liegestütze Füße erhöht;dips_vor=Dips vorgebeugt',
  'pullover_kh=Pullover Kurzhantel;klimmzuege=Klimmzüge;klimmzuege_weit=Klimmzüge weit mit Obergriff;klimmzuege_ug=Klimmzüge mit Untergriff;klimmzuege_neutral=Klimmzüge neutral;klimmzuege_neg=Klimmzüge negativ;latzug_weit=Latzug weit mit Obergriff;latzug_eng=Latzug eng',
  'latzug_ug=Latzug mit Untergriff;latzug_einarmig=Latzug einarmig;latzug_maschine=Latzug Maschine;rudern_oben_brust=Rudern von oben mit Brustauflage;pullover_kabel=Pullover Kabel;pullover_maschine=Pullover Maschine;rudern_lh=Rudern Langhantel;rudern_lh_ug=Rudern Langhantel Untergriff',
  'pendlay=Pendlay Rudern;rudern_liegend=Rudern liegend Langhantel;rudern_kh=Rudern Kurzhantel einarmig;rudern_kh_vor=Rudern Kurzhantel vorgebeugt;rudern_kh_brust=Rudern Kurzhantel mit Brustauflage;rudern_brust_weit=Rudern mit Brustauflage weit;rudern_brust_eng=Rudern mit Brustauflage eng;rudern_maschine_einarmig=Rudern Maschine einarmig',
  'tbar=T-Bar Rudern;tbar_brust_weit=T-Bar Rudern mit Brustauflage weit;rudern_kabel=Rudern Kabel sitzend;rudern_kabel_weit=Rudern Kabel sitzend weit;rudern_kabel_einarmig=Rudern Kabel einarmig;rudern_mp=Rudern Multipresse;rudern_hang=Rudern im Hang;rudern_band=Rudern Band',
  'muscle_up=Muscle-up;rack_pulls=Rack Pulls;face_pulls=Face Pulls;face_pulls_band=Face Pulls Band;butterfly_reverse=Butterfly Reverse;butterfly_reverse_kabel=Butterfly Reverse Kabel;seitheben_vor=Seitheben vorgebeugt;band_pull_apart=Band Pull-Aparts',
  'hyperextension=Hyperextensions;rueckenstrecker_maschine=Rückenstrecker Maschine;superman=Superman;shrugs_lh=Shrugs Langhantel;shrugs_kh=Shrugs Kurzhantel;shrugs_mp=Shrugs Multipresse;nackenmaschine=Nackenmaschine;schulter_lh=Schulterdrücken Langhantel',
  'schulter_kh=Schulterdrücken Kurzhantel;schulter_maschine=Schulterdrücken Maschine;schulter_mp=Schulterdrücken Multipresse;schulter_kb=Schulterdrücken Kettlebell;arnold=Arnold Press;push_press=Push Press;landmine_press=Landmine Press;pike_pushups=Pike Push-ups',
  'handstand_pushups=Handstand Push-ups;seitheben_kh=Seitheben Kurzhantel;seitheben_kabel=Seitheben Kabel;seitheben_maschine=Seitheben Maschine;seitheben_band=Seitheben Band;aufrechtes_rudern=Aufrechtes Rudern;aufrechtes_rudern_kabel=Aufrechtes Rudern Kabel;frontheben_kh=Frontheben Kurzhantel',
  'frontheben_kabel=Frontheben Kabel;frontheben_scheibe=Frontheben Scheibe;aussenrotation_kabel=Außenrotation Kabel;aussenrotation_band=Außenrotation Band;curls_lh=Curls Langhantel;curls_sz=Curls SZ;curls_kh=Curls Kurzhantel;curls_schraegbank=Curls Schrägbank',
  'hammer_curls=Hammer Curls;hammer_curls_kabel=Hammer Curls Kabel;konzentrationscurls=Konzentrationscurls;scott_sz=Scott Curls SZ;scott_kh=Scott Curls Kurzhantel;curls_maschine=Curls Maschine;curls_kabel=Curls Kabel;curls_kabel_hinten=Curls Kabel hinter dem Körper',
  'spider_curls=Spider Curls;curls_band=Curls Band;dips=Dips;dips_bank=Dips an der Bank;dips_maschine=Dips Maschine;bank_eng=Bankdrücken eng;liegestuetze_eng=Liegestütze eng;trizepsdruecken_kabel=Trizepsdrücken Kabel',
  'trizepsdruecken_seil=Trizepsdrücken Seil;trizepsdruecken_ug=Trizepsdrücken Kabel Untergriff;trizepsdruecken_einarmig=Trizepsdrücken Kabel einarmig;trizeps_ueberkopf=Trizepsdrücken über dem Kopf;trizeps_ueberkopf_kh=Trizepsdrücken über dem Kopf Kurzhantel;trizeps_ueberkopf_sz=Trizepsdrücken über dem Kopf SZ;stirndruecken_sz=Stirndrücken SZ;stirndruecken_kh=Stirndrücken Kurzhantel',
  'kickbacks_kh=Trizeps-Kickbacks Kurzhantel;kickbacks_kabel=Trizeps-Kickbacks Kabel;trizeps_maschine=Trizeps Maschine;trizepsdruecken_band=Trizepsdrücken Band;curls_obergriff=Curls Obergriff SZ;handgelenkcurls=Handgelenkcurls;handgelenkcurls_og=Handgelenkcurls Obergriff;haengen=Hängen an der Stange',
  'farmers_walk=Farmer\'s Walk;koffertragen=Koffertragen;kniebeuge=Kniebeuge;frontkniebeuge=Frontkniebeuge;kniebeuge_ssb=Kniebeuge Safety Bar;kniebeuge_mp=Kniebeuge Multipresse;hackenschmidt=Hackenschmidt;pendelkniebeuge=Pendelkniebeuge',
  'belt_squat=Belt Squat;beinpresse=Beinpresse;beinpresse_einbeinig=Beinpresse einbeinig;goblet_squat=Goblet Squat;goblet_squat_kb=Goblet Squat Kettlebell;sumo_squat=Sumo Kniebeuge Kurzhantel;kniebeuge_kg=Kniebeuge Körpergewicht;kniebeuge_einbeinig=Einbeinige Kniebeuge',
  'sissy_squat=Sissy Squat;wandsitzen=Wandsitzen;beinstrecken=Beinstrecken;beinstrecken_einbeinig=Beinstrecken einbeinig;ausfallschritte_kh=Ausfallschritte Kurzhantel;ausfallschritte_lh=Ausfallschritte Langhantel;ausfallschritte_mp=Ausfallschritte Multipresse;ausfallschritte_gehend=Ausfallschritte gehend',
  'ausfallschritte_rueck=Ausfallschritte rückwärts;ausfallschritte_kg=Ausfallschritte Körpergewicht;bulgarische=Bulgarische Kniebeuge;step_ups=Step-ups Kurzhantel;ausfallschritte_seit=Seitliche Ausfallschritte;kreuzheben=Kreuzheben;kreuzheben_rum=Rumänisches Kreuzheben;kreuzheben_rum_kh=Rumänisches Kreuzheben Kurzhantel',
  'kreuzheben_rum_einbeinig=Rumänisches Kreuzheben einbeinig;kreuzheben_gestreckt=Kreuzheben mit gestreckten Beinen;kreuzheben_sumo=Sumo-Kreuzheben;kreuzheben_trap=Kreuzheben Trap Bar;kreuzheben_kb=Kreuzheben Kettlebell;good_mornings=Good Mornings;umsetzen=Umsetzen;hip_thrust=Hip Thrust',
  'hip_thrust_maschine=Hip Thrust Maschine;hip_thrust_mp=Hip Thrust Multipresse;beckenheben=Beckenheben;beckenheben_einbeinig=Beckenheben einbeinig;pull_through=Pull-Through Kabel;kb_swing=Kettlebell Swing;glute_kickback_kabel=Gesäß-Kickbacks Kabel;glute_kickback_maschine=Gesäß-Kickbacks Maschine',
  'beinbeugen_sitzend=Beinbeugen im Sitzen;beinbeugen_liegend=Beinbeugen im Liegen;beinbeugen_stehend=Beinbeugen im Stehen;nordic_curls=Nordic Curls;glute_ham_raise=Glute Ham Raise;adduktoren_maschine=Adduktoren Maschine;abduktoren_maschine=Abduktoren Maschine;adduktion_kabel=Adduktion Kabel',
  'abduktion_kabel=Abduktion Kabel;seitgehen_band=Seitgehen mit Band;copenhagen=Copenhagen Plank;wadenheben_stehend=Wadenheben im Stehen;wadenheben_sitzend=Wadenheben im Sitzen;wadenheben_beinpresse=Wadenheben an der Beinpresse;wadenheben_mp=Wadenheben Multipresse;wadenheben_kh=Wadenheben einbeinig Kurzhantel',
  'crunches=Crunches;crunches_kabel=Crunches Kabel;bauchmaschine=Bauchmaschine;reverse_crunches=Reverse Crunches;schraege_crunches=Schräge Crunches;sit_ups=Sit-ups;beinheben_haengend=Hängendes Beinheben;beinheben_barren=Beinheben am Barren',
  'beinheben_liegend=Beinheben im Liegen;toes_to_bar=Toes to Bar;bauchroller=Bauchroller;unterarmstuetz=Unterarmstütz;seitstuetz=Seitstütz;hollow_hold=Hollow Hold;dead_bug=Dead Bug;russian_twist=Russian Twist',
  'pallof=Pallof Press;holzhacker=Holzhacker Kabel;seitbeugen_kh=Seitbeugen Kurzhantel;rotation_maschine=Rotationsmaschine;landmine_rotation=Landmine Rotation'
].join(';').split(';').map(x => x.split('='));
/* Bausteine des Generators (P4) und die Geräte je Ort: Studio alles, Zuhause Kurzhantel, Körper und Band (auch ohne Band), Körper nur Körper und Band.
   Runde 2: Baustein Hip Thrust = Gesäß einziger Hauptmuskel (sonst zählte Kreuzheben, dort ist Gesäß erster von drei; es gehört zur Hüftbeuge) */
const BAUSTEINE = { kniebeuge: k => k.mu === 'kniebeuge', druecken_horizontal: k => k.mu === 'druecken_horizontal', ziehen_vertikal: k => k.mu === 'ziehen_vertikal', hueftbeuge: k => k.mu === 'hueftbeuge',
  isolation_schulter_seite: k => k.mu === 'isolation_schulter_seite', isolation_trizeps: k => k.mu === 'isolation_trizeps',
  druecken_schraeg_vertikal: k => k.mu === 'druecken_vertikal' || (k.mu === 'druecken_horizontal' && k.m.includes('schulter_vorne')),
  ziehen_horizontal: k => k.mu === 'ziehen_horizontal', ausfallschritt: k => k.mu === 'ausfallschritt', isolation_beinbeuger: k => k.mu === 'isolation_beinbeuger', isolation_bizeps: k => k.mu === 'isolation_bizeps',
  hip_thrust: k => k.mu === 'hueftbeuge' && k.m[0] === 'gesaess' && k.m.length === 1, isolation_schulter_hinten: k => k.mu === 'isolation_schulter_hinten', isolation_waden: k => k.mu === 'isolation_waden',
  isolation_quadrizeps: k => k.mu === 'isolation_quadrizeps', rumpf: k => k.mu === 'rumpf' };
const ORTE = { Studio: null, Zuhause: ['kurzhantel', 'koerper', 'band'], 'Zuhause ohne Band': ['kurzhantel', 'koerper'], 'Körper': ['koerper', 'band'] };   // ohne Band: Runde 1 (sonst trugen Band-Übungen die Bausteine)
const KMU = { dh: 'druecken_horizontal', dv: 'druecken_vertikal', zh: 'ziehen_horizontal', zv: 'ziehen_vertikal', kb: 'kniebeuge', hb: 'hueftbeuge', as: 'ausfallschritt', r: 'rumpf', t: 'tragen' };

/* Seine Übungen und Einheiten, dazu drei selbst getippte Namen (eine mit gespeicherter Gruppe), ein fester Schritt am Latzug und zwölf Einheiten im Wechsel A, Extremitäten, B.
   Latzug zuletzt 60×12, 60×12, 60×11: im Standard 8–12 oben angekommen, in 10–15 noch nicht. Klimmzüge und Dips ohne Zusatzgewicht. */
function daten() {
  const K = JSON.parse(JSON.stringify(START)); K.live = null; K.meta = {};
  Object.assign(K.ex, { x1: { n: 'Aufrechtes Rudern' }, x2: { n: 'Nordic Curls' }, x3: { n: 'Seitheben Maschine', g: 'brust' }, x4: { n: 'Curls Kabel', g: 'arme' } });
  K.ex.ap13.st = 5;
  K.plans.app2.items.push({ id: 'x3', sets: 3 });
  const W = { ap1: 40, ap2: 140, ap3: 0, ap4: 35, ap5: 25, ap6: 16, ap7: 80, ap8: 0, ap9: 60, ap10: 50, ap11: 45, ap12: 55, ap13: 60, ap14: 80, ap15: 50, x3: 20 }, P = ['app1', 'app2', 'app3'];
  for (let j = 12; j >= 1; j--) {
    const d = tag(j * 2), p = P[(12 - j) % 3];
    K.log[d] = {}; K.plans[p].items.forEach(it => { const w = W[it.id]; K.log[d][it.id] = it.id === 'ap13' ? [[w, 12], [w, 12], [w, 11]] : [[w, 10], [w, 9], [w, 8]]; });
    K.meta[d] = { plan: p, dur: 3600 };
  }
  return { S: { routines: [], running: null }, LY: {}, K };
}

lauf(async () => {
  const P = pruefer('Katalog');

  /* 1. Der Block selbst (ohne Browser) */
  const zeilen = BLOCK.split('\n').map(z => z.trim()).filter(z => z && z[0] !== '#'), L = zeilen.map(z => z.split('|'));
  const ids = L.map(f => f[0]), namen = L.map(f => f[1].trim().toLowerCase()), flags = f => f[11].split(/\s+/).filter(Boolean), wert = (f, k) => { const q = flags(f).find(x => x.startsWith(k + '=')); return q ? q.slice(k.length + 1) : null; };
  P.ok('Katalog: mindestens 213 Einträge, jede Zeile mit 12 Feldern', L.length >= 213 && L.every(f => f.length === 12), L.length + ' · ' + L.filter(f => f.length !== 12).map(f => f[0]).join(' '));
  P.ok('Kennungen eindeutig und in der Form a–z, 0–9, _', new Set(ids).size === ids.length && ids.every(i => /^[a-z0-9_]{1,40}$/.test(i)));
  P.ok('Namen eindeutig (ohne Groß und klein, ohne Leerzeichen am Rand)', new Set(namen).size === namen.length, namen.filter((n, i) => namen.indexOf(n) !== i).join(', '));
  const altFalsch = L.filter(f => { const a = (wert(f, 'alt') || '').split(',').filter(Boolean); return a.length < 2 || a.length > 4 || a.some(x => x === f[0] || ids.indexOf(x) < 0); });
  P.ok('Ersatz: je 2–4, jeder vorhanden, keiner zeigt auf sich selbst', !altFalsch.length, altFalsch.map(f => f[0]).join(' '));
  const muFalsch = L.filter(f => !f[3] || f[3].split(',').concat(f[4] ? f[4].split(',') : []).some(m => MUSKELN.indexOf(m) < 0));
  P.ok('Muskeln nur aus den 18, jeder Eintrag mit Hauptmuskel', !muFalsch.length, muFalsch.map(f => f[0]).join(' '));
  P.ok('Gruppe r, b, a, l oder leer (-)', L.every(f => ['r', 'b', 'a', 'l', '-'].indexOf(f[5]) >= 0));
  const wFalsch = L.filter(f => { if (flags(f).indexOf('sek') >= 0) return false; const w = f[9].split('-').map(Number); return !(w.length === 2 && w[0] >= 1 && w[1] <= 30 && w[0] < w[1]); });
  P.ok('Bereich 1–30 Wiederholungen (außer Zeitübungen)', !wFalsch.length, wFalsch.map(f => f[0] + ':' + f[9]).join(' '));
  const sFalsch = L.filter(f => { const s = Number(wert(f, 's')); return wert(f, 's') === null || !(s === 0 || (s >= 0.25 && s <= 25)); });
  P.ok('Schritt 0 oder 0,25–25 kg', !sFalsch.length, sFalsch.map(f => f[0]).join(' '));
  P.ok('Namen höchstens 39 Zeichen, Hinweise höchstens 75', L.every(f => f[1].length <= 39 && f[10].length <= 75), L.filter(f => f[1].length > 39 || f[10].length > 75).map(f => f[0]).join(' '));
  P.ok('seine 15 Übungen stehen wörtlich darin', SEINE.length === 15 && SEINE.every(n => L.some(f => f[1] === n)), SEINE.filter(n => !L.some(f => f[1] === n)).join(', '));

  /* Abnahme P2: Menge ohne Füllmasse. Der Bauplan nannte 550 (Ziel 600–700). Runde 1: zwei doppelte Zeilen gestrichen (gleiche Übung unter zweitem Namen), dazu, was wirklich
     fehlte (Thruster, Nackendrücken, Latzug zum Nacken, Bergsteiger u. a.): 535. Runde 2: Klimmzüge mit Band gestrichen (wie eine Gegengewicht-Maschine: stärkeres Band = mehr
     Wiederholungen, sieht wie Fortschritt aus): 534. Griffe stehen eigens, wo die Last je Griff eine andere ist (Seil, V-Griff, Stange über dem Kopf); darüber hinaus wäre es
     Füllmasse: derselbe Griff unter zweitem Namen (Latzug V-Griff = Latzug eng), Marken (Hammer Strength), Methoden (21er), Olympia, Cardio, Muskeln außerhalb der 18.
     Notiz in PROGRESS.md, „Für morgen“ */
  const KL = L.map(f => { const m = f[3].split(',').filter(Boolean); return { id: f[0], n: f[1], m, m2: f[4].split(',').filter(Boolean), ger: f[6], art: f[7], mk: f[8], mu: f[8] === 'i' ? 'isolation_' + m[0] : KMU[f[8]],
    sek: flags(f).includes('sek'), top: flags(f).includes('top'), heim: flags(f).includes('heim'), bw: flags(f).includes('bw'), alt: (wert(f, 'alt') || '').split(',').filter(Boolean) }; }), KB = {};
  KL.forEach(k => { KB[k.id] = k; });
  const sichtbar = KL.filter(k => !k.sek);
  P.ok('P2: mindestens 530 Einträge (gezählt: ' + KL.length + ', davon ' + sichtbar.length + ' in „Übung wählen“)', KL.length >= 530);
  /* Runde 1: keine Übung zweimal unter anderem Namen (Split Squats Multipresse = Ausfallschritte Multipresse): Jeder englische Name, auch jedes Suchwort nach Komma, nur einmal */
  const enAlle = {}; L.forEach(f => f[2].split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(e => { (enAlle[e] = enAlle[e] || []).push(f[0]); }));
  const enDoppelt = Object.keys(enAlle).filter(e => enAlle[e].length > 1);
  P.ok('P2: jeder englische Name nur einmal (keine Übung doppelt)', !enDoppelt.length, enDoppelt.map(e => e + ': ' + enAlle[e].join(' ')).join(' · '));
  const p1Weg = P1.filter(([id, n]) => !KB[id] || KB[id].n !== n);
  P.ok('P2: alle 213 Kennungen aus P1 da, jede mit gleichem Namen', P1.length === 213 && !p1Weg.length, p1Weg.map(x => x.join('=')).join(' '));
  const jeMuskel = MUSKELN.map(q => [q, sichtbar.filter(k => k.m[0] === q).length]).filter(x => x[1] < 10);
  P.ok('P2: jeder der 18 Muskeln ist bei mindestens 10 Übungen erster Hauptmuskel', !jeMuskel.length, JSON.stringify(jeMuskel));
  const jeGeraet = ['langhantel', 'kurzhantel', 'maschine', 'kabel', 'smith', 'sz', 'kettlebell', 'band', 'koerper', 'sonst'].map(g => [g, sichtbar.filter(k => k.ger === g).length]).filter(x => x[1] < 15);
  P.ok('P2: jedes der 10 Geräte hat mindestens 15 Übungen', !jeGeraet.length, JSON.stringify(jeGeraet));
  const zuWenig = [];
  for (const b in BAUSTEINE) for (const o in ORTE) { const n = sichtbar.filter(k => k.top && BAUSTEINE[b](k) && (!ORTE[o] || ORTE[o].includes(k.ger))).length; if (n < 2) zuWenig.push(b + '/' + o + ':' + n); }
  P.ok('P2: jeder Baustein hat je Ort (Studio, Zuhause, Körper) mindestens zwei Kernübungen (top)', !zuWenig.length, zuWenig.join(' '));
  const zuWenigStudio = Object.keys(BAUSTEINE).filter(b => sichtbar.filter(k => k.top && !k.heim && BAUSTEINE[b](k)).length < 2);
  P.ok('P2: … im Studio auch ohne die Kernübungen für zu Hause (heim)', !zuWenigStudio.length, zuWenigStudio.join(' '));
  P.ok('P2: heim nur zusammen mit top, nur an Band, eigenem Körper oder Kurzhantel', KL.every(k => !k.heim || (k.top && ['band', 'koerper', 'kurzhantel'].includes(k.ger))), KL.filter(k => k.heim && !(k.top && ['band', 'koerper', 'kurzhantel'].includes(k.ger))).map(k => k.id).join(' '));
  /* Plausibilität: Pflicht-Hauptmuskeln je Muster; Isolation mit genau einem Hauptmuskel (wissenschaft.md 4.2: Haupt zählt 1, Neben 0,5) */
  const hat = (k, l) => l.some(q => k.m.includes(q));
  const PFLICHT = { druecken_horizontal: k => hat(k, ['brust', 'trizeps']), druecken_vertikal: k => hat(k, ['schulter_vorne']), ziehen_vertikal: k => hat(k, ['lat']), ziehen_horizontal: k => hat(k, ['ruecken_oben', 'lat']),
    kniebeuge: k => k.m.concat(k.m2).includes('quadrizeps') && hat(k, ['quadrizeps', 'gesaess', 'adduktoren']), hueftbeuge: k => hat(k, ['gesaess', 'beinbeuger', 'unterer_ruecken']),
    ausfallschritt: k => hat(k, ['quadrizeps', 'gesaess', 'adduktoren']), rumpf: k => k.m.concat(k.m2).includes('bauch') };
  const unplausibel = KL.filter(k => (PFLICHT[k.mu] && !PFLICHT[k.mu](k)) || ((k.mk === 'i' || k.art === 'i') && k.m.length !== 1) || k.m.some(q => k.m2.includes(q)));   // Isolation nach Art oder Muster (Runde 1: Hyperextensions)
  P.ok('P2: Pflicht-Hauptmuskeln je Muster, Isolation mit genau einem Hauptmuskel, kein Muskel doppelt', !unplausibel.length, unplausibel.map(k => k.id + ':' + k.mu + ':' + k.m).join(' '));
  const altSek = KL.filter(k => !k.sek && !P1.some(x => x[0] === k.id) && k.alt.some(a => KB[a] && KB[a].sek));
  P.ok('P2: neue Übungen mit Wiederholungen haben keine Zeitübung als Ersatz', !altSek.length, altSek.map(k => k.id).join(' '));
  /* Runde 1: Ersatz der neuen Zeilen je Gerät höchstens einmal (ist eines besetzt, hilft dasselbe nicht); Körpergewicht darf mehrfach. Bauch, Unterarm, Nacken und Zeitübungen
     sind von Hand gesetzt (dort unterscheiden die Muskeln nicht) */
  const gerDoppelt = KL.filter(k => !P1.some(x => x[0] === k.id) && !k.sek && !['bauch', 'unterarm', 'nacken'].includes(k.m[0])).filter(k => { const g = k.alt.map(a => KB[a] && KB[a].ger).filter(x => x !== 'koerper'); return new Set(g).size !== g.length; });
  P.ok('P2: Ersatz der neuen Zeilen je Gerät höchstens einmal (außer Körpergewicht)', !gerDoppelt.length, gerDoppelt.map(k => k.id + ':' + k.alt.map(a => KB[a].ger).join(',')).join(' '));
  /* Runde 2: Sondergeräte (Schlinge, Ball, Trap Bar, Ringe, Safety Bar) im Ersatz der neuen Zeilen nur, wenn es dieselbe Bewegung (gleiches Muster, gleicher erster Hauptmuskel)
     mit keinem anderen, noch nicht belegten Gerät gibt (Klimmzüge eng hatte Klimmzüge, mit Band, an Ringen: alle an der Stange, kein Latzug). Bauch, Unterarm, Nacken wie oben von Hand
     (Rollout Langhantel → Bauchroller: das einzige andere Rollen) */
  const sonderStatt = KL.filter(k => !P1.some(x => x[0] === k.id) && !k.sek && k.ger !== 'sonst' && !['bauch', 'unterarm', 'nacken'].includes(k.m[0]) && k.alt.some(a => KB[a] && KB[a].ger === 'sonst')).filter(k => {
    const belegt = k.alt.map(a => KB[a].ger).concat(k.ger);
    return sichtbar.some(b => b !== k && b.mk === k.mk && b.m[0] === k.m[0] && !['koerper', 'sonst'].includes(b.ger) && !belegt.includes(b.ger));
  });
  P.ok('P2: Ersatz der neuen Zeilen nimmt ein Sondergerät nur, wenn kein anderes Gerät dieselbe Bewegung hat', !sonderStatt.length, sonderStatt.map(k => k.id + ':' + k.alt.join(',')).join(' '));
  /* Runde 2: keine Hilfe, die mit mehr Last leichter macht (Gegengewicht-Maschine, Klimmzüge oder Dips mit Band): verfälscht 1RM und Rekord */
  const hilfe = L.filter(f => /assist/i.test(f[2]) || (/desto leichter/.test(f[10]) && !flags(f).includes('bw')));
  P.ok('P2: keine Übung mit Hilfe (Gegengewicht, Band zur Entlastung)', !hilfe.length, hilfe.map(f => f[0]).join(' '));
  /* Runde 2: Bauch zu Hause auch ohne Stange (Hängendes Beinheben braucht eine; die Geräte kennen weder Stange noch Bank): je Ort mindestens zwei Kernübungen am Boden */
  const bauchHeim = o => sichtbar.filter(k => k.top && k.mu === 'rumpf' && ORTE[o].includes(k.ger) && !['beinheben_haengend', 'toes_to_bar', 'beinheben_barren'].includes(k.id)).length;
  const bauchFehlt = Object.keys(ORTE).filter(o => ORTE[o] && bauchHeim(o) < 2);
  P.ok('P2: Bauch an jedem Ort zu Hause mit mindestens zwei Kernübungen ohne Stange', !bauchFehlt.length, bauchFehlt.map(o => o + ':' + bauchHeim(o)).join(' '));
  /* Runde 1: bw (eigener Körper zählt ins 1RM) einheitlich: jede Körpergewicht-Übung, die den ganzen Körper bewegt (drücken, ziehen, Kniebeuge, Ausfallschritt), außer an der Wand, kniend, Dips an der Bank */
  const bwFehlt = KL.filter(k => k.ger === 'koerper' && ['dh', 'dv', 'zh', 'zv', 'kb', 'as'].includes(k.mk) && !k.bw && !['liegestuetze_wand', 'liegestuetze_kniend', 'dips_bank'].includes(k.id));
  P.ok('P2: bw an jeder Körpergewicht-Übung, die den ganzen Körper bewegt', !bwFehlt.length, bwFehlt.map(k => k.id).join(' '));
  P.ok('P2: Kennungen höchstens 24 Zeichen, beginnen mit einem Buchstaben', KL.every(k => /^[a-z][a-z0-9_]{1,23}$/.test(k.id)), KL.filter(k => !/^[a-z][a-z0-9_]{1,23}$/.test(k.id)).map(k => k.id).join(' '));

  /* 2. Übung wählen im Blatt „Einheit im Plan“ */
  const D = daten();
  const o = await oeffnen({ daten: D }), p = o.page;
  await bereich(p, 'training'); if (await p.$('#v-training .subtabs [data-v="kraft"]')) await p.click('#v-training .subtabs [data-v="kraft"]');
  await p.waitForTimeout(150);
  const zu = () => p.evaluate(() => document.querySelectorAll('dialog[open]').forEach(d => d.close()));
  const offen = sel => p.evaluate(q => { const d = document.querySelector(q); return d.open && !d.classList.contains('zu'); }, sel);
  const reihe = () => p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]')].map(b => b.querySelector('.l>span').textContent));
  const vorher = JSON.stringify((await gespeichert(p)).K);
  await p.click('#v-training [data-k="plan"][data-id="app1"]'); await p.waitForTimeout(150);
  await p.click('#p-add'); await p.waitForTimeout(120);
  P.ok('„Übung hinzufügen“ öffnet „Übung wählen“, der Fokus liegt in der Suche', await offen('#uwsheet') && await p.evaluate(() => document.activeElement.id === 'uw-q') && (await text(p, '#uw-title')) === 'Übung hinzufügen');
  P.ok('ohne Text: zuerst „Deine Übungen“, dann „Katalog“', (await text(p, '#uw-list h2.sec')) === 'Deine Übungen | Katalog', await text(p, '#uw-list h2.sec'));
  P.ok('seine Zeile zeigt rechts das Gewicht der letzten Einheit (unter „Brust“ darunter nur das Gerät)', /^Bankdrücken Langhantel 80 kg$/.test(await text(p, '#uw-list [data-uw="ex"][data-id="ap14"]')), await text(p, '#uw-list [data-uw="ex"][data-id="ap14"]'));
  await p.fill('#uw-q', 'bank'); const rBank = await reihe();
  P.ok('„bank“: zuerst seine „Bankdrücken“, dann „Bankdrücken Kurzhantel“', rBank[0] === 'Bankdrücken' && rBank[1] === 'Bankdrücken Kurzhantel', rBank.slice(0, 4).join(' · '));
  await p.fill('#uw-q', 'bench'); const rBench = await reihe();
  P.ok('„bench“ (englisch): dieselben beiden vorn', rBench[0] === 'Bankdrücken' && rBench[1] === 'Bankdrücken Kurzhantel', rBench.slice(0, 4).join(' · '));
  await p.fill('#uw-q', 'ruecken'); const rUe = await reihe(); await p.fill('#uw-q', 'rücken'); const rU = await reihe();
  P.ok('„ruecken“ findet dasselbe wie „rücken“', rU.length > 0 && JSON.stringify(rUe) === JSON.stringify(rU), rUe.length + ' / ' + rU.length);
  await p.fill('#uw-q', 'schraegbank');
  P.ok('„schraegbank“ findet „Schrägbankdrücken“', (await reihe()).indexOf('Schrägbankdrücken') >= 0, (await reihe()).join(' · '));
  await p.fill('#uw-q', 'brust rudern');
  P.ok('Wörter in beliebiger Reihenfolge: „brust rudern“ findet seine „T-Bar Rudern mit Brustauflage weit“ und „Rudern mit Brustauflage eng“', (await reihe()).indexOf('T-Bar Rudern mit Brustauflage weit') >= 0 && (await reihe()).indexOf('Rudern mit Brustauflage eng') >= 0, (await reihe()).join(' · '));
  const ms = await p.evaluate(() => { const q = document.querySelector('#uw-q'); let max = 0; ['r', 'ru', 'rud', 'rude', 'ruder', 'rudern', 'rudern k'].forEach(v => { const t = performance.now(); q.value = v; q.dispatchEvent(new Event('input', { bubbles: true })); max = Math.max(max, performance.now() - t); }); return max; });
  P.ok('unter 30 ms je Tastendruck (gemessen: ' + ms.toFixed(1) + ' ms)', ms < 30);
  await p.fill('#uw-q', 'xyzq');
  P.ok('nichts gefunden: Hinweis und „neu anlegen“', (await text(p, '#uw-list .uw-leer')) === 'Nichts gefunden.' && (await text(p, '#uw-list [data-uw="neu"]')).includes('xyzq'));
  /* Prüfer N2 Runde 2: Die Zeile „„…“ neu anlegen“ wird nie mit … abgeschnitten (sie bricht um), auch bei 320 px und langem Suchtext */
  await p.setViewportSize({ width: 320, height: 700 }); await p.fill('#uw-q', 'Bulgarian Split Squat Kurzhanteln xyzq'); await p.waitForTimeout(80);
  const neuZ = await p.evaluate(() => { const s = document.querySelector('#uw-list [data-uw="neu"] .l>span'), b = s.closest('button'); return { ganz: s.scrollWidth <= s.clientWidth + 1, umbruch: getComputedStyle(s).whiteSpace !== 'nowrap', passt: b.scrollWidth <= b.clientWidth + 1, zeilen: Math.round(s.getBoundingClientRect().height / parseFloat(getComputedStyle(s).lineHeight || '20')) }; });
  P.ok('„neu anlegen“ bei 320 px mit langem Text: ganz lesbar, bricht um statt …, nichts läuft über', neuZ.ganz && neuZ.umbruch && neuZ.passt, JSON.stringify(neuZ));
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(80);
  /* Muskel als Filter, „Gerät“ als zweite Reihe */
  await p.fill('#uw-q', ''); await p.click('#uw-f [data-v="schultern"]');
  const schulter = await reihe();
  P.ok('Filter „Schultern“: nur Schulterübungen (Seitheben, Schulterdrücken …)', schulter.length > 5 && schulter.some(n => /^Seitheben/.test(n)) && !schulter.some(n => /Bankdrücken|Latzug/.test(n)), schulter.slice(0, 6).join(' · '));
  P.ok('„Gerät“ zeigt seine Reihe erst auf Tipp', await p.evaluate(() => document.querySelector('#uw-g').hidden));
  await p.click('#uw-gb'); await p.click('#uw-g [data-v="kabel"]');
  const kabel = await reihe();
  P.ok('Gerät „Kabelzug“ mit „Schultern“: nur Kabelübungen der Schulter', kabel.length > 0 && kabel.every(n => /Kabel|Face Pull|Seil/i.test(n)), kabel.join(' · '));
  await p.click('#uw-f [data-v="bauch"]'); await p.click('#uw-g [data-v="sz"]');
  P.ok('Muskel und Gerät ohne Treffer (Bauch mit SZ-Stange): „Nichts gefunden.“ statt leerem Blatt', (await text(p, '#uw-list .uw-leer')) === 'Nichts gefunden.', await text(p, '#uw-list'));
  await p.click('#uw-g [data-v="kabel"]'); await p.click('#uw-f [data-v="schultern"]');
  await p.click('#uw-g [data-v="kabel"]'); await p.click('#uw-f [data-v=""]');
  /* Chip-Reihen (Runde 2): Rechts steht ein Chip angeschnitten (sonst endet die Muskelreihe bei 390 px genau vor „Arme“), der gewählte steht ganz im Bild, auch nach „Alle n ›“ unter Bauch */
  const chips = sel => p.evaluate(q => { const f = document.querySelector(q), r = f.getBoundingClientRect(), W = r.width;
    const cs = [...f.children].map(c => { const b = c.getBoundingClientRect(); return { t: c.textContent, l: b.left - r.left, r: b.right - r.left, an: c.getAttribute('aria-pressed') === 'true' }; }), a = cs.find(c => c.an);
    return { schnitt: (cs.find(c => c.l <= W - 30 && c.r >= W + 8) || {}).t || '', an: a ? a.t : '', ganz: !!a && a.l >= 14 && a.r <= W - 23 }; }, sel);
  await p.click('#uw-gb'); await p.click('#uw-gb');   // Gerätreihe frisch (ungerollt), wie beim ersten Tipp auf „Gerät“
  const c390 = await chips('#uw-f'), g390 = await chips('#uw-g');
  P.ok('Muskel- und Gerätreihe bei 390 px: rechts ein Chip angeschnitten, „Alle“ ganz im Bild', c390.schnitt && g390.schnitt && c390.an === 'Alle' && c390.ganz, JSON.stringify([c390, g390]));
  await p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="mus"]')].pop().click());
  const cBauch = await chips('#uw-f');
  P.ok('„Alle n ›“ unter Bauch: Der Chip „Bauch“ ist gedrückt und rollt ganz ins Bild', cBauch.an === 'Bauch' && cBauch.ganz, JSON.stringify(cBauch));
  await p.click('#uw-f [data-v=""]'); await p.setViewportSize({ width: 320, height: 700 }); await p.waitForTimeout(80);
  await p.click('#uw-gb'); await p.click('#uw-gb');
  const c320 = await chips('#uw-f'), g320 = await chips('#uw-g');
  P.ok('… bei 320 px ebenso angeschnitten, „Alle“ ganz im Bild', c320.schnitt && g320.schnitt && c320.an === 'Alle' && c320.ganz, JSON.stringify([c320, g320]));
  await p.setViewportSize({ width: 390, height: 844 }); await p.waitForTimeout(80);

  /* 3. Aus dem Katalog anlegen; seine gleichnamige Übung wird nicht neu angelegt */
  await p.fill('#uw-q', 'seitheben kurz');
  await p.click('#uw-list [data-uw="kat"][data-c="seitheben_kh"]'); await p.waitForTimeout(150);
  let K1 = (await gespeichert(p)).K, neu = Object.keys(K1.ex).filter(id => !D.K.ex[id]);
  P.ok('„Seitheben Kurzhantel“ gewählt: genau eine neue Übung { n, c: seitheben_kh, st: 2 }, ohne Gruppe und Bereich', neu.length === 1 && gleich(K1.ex[neu[0]], { n: 'Seitheben Kurzhantel', c: 'seitheben_kh', st: 2 }), JSON.stringify(neu.map(i => K1.ex[i])));
  P.ok('das Blatt ist zu, die Übung steht in der Einheit', !(await offen('#uwsheet')) && (await text(p, '#p-items .prow b')).includes('Seitheben Kurzhantel'), await text(p, '#p-items .prow b'));
  await p.click('#p-add'); await p.waitForTimeout(100);
  P.ok('was schon in der Einheit steht, fehlt in der Liste', !(await reihe()).includes('Seitheben Kurzhantel') && !(await reihe()).includes('Butterfly weit'));
  await p.fill('#uw-q', 'Bankdrücken'); await p.press('#uw-q', 'Enter'); await p.waitForTimeout(150);
  K1 = (await gespeichert(p)).K;
  P.ok('„Bankdrücken“ gewählt: keine neue Übung, seine steht in der Einheit', Object.keys(K1.ex).length === Object.keys(D.K.ex).length + 1 && (await text(p, '#p-items .prow b')).endsWith('Bankdrücken'), await text(p, '#p-items .prow b'));
  /* „i“ zeigt die Katalogübung, „Hinzufügen“ übernimmt sie */
  await p.click('#p-add'); await p.waitForTimeout(100); await p.fill('#uw-q', 'face pull');
  await p.click('#uw-list [data-uw="info"][data-c="face_pulls"]'); await p.waitForTimeout(150);
  /* G4 (16.12.): das Blatt zeigt die Anleitung (Figur, Muskeln, Gerät, Vorbereitung, Ausführung), ohne Umschalter, weil es keinen Verlauf gibt; der kurze Hinweis entfällt neben der Ausführung */
  P.ok('„i“: Blatt der Katalogübung mit Figur, Muskeln, Gerät, Vorbereitung und Ausführung, „Hinzufügen“ unten, ohne „…“ und ohne Umschalter', await offen('#xsheet') && (await text(p, '#xs-title')) === 'Face Pulls' && (await text(p, '#x-kat .xk-m')).startsWith('Hintere Schulter') && (await text(p, '#x-kat .xk-g')) === 'Kabelzug' &&
    (await p.$$('#x-kat .xk svg.mf')).length === 2 && (await p.$$('#x-kat ul.xa-l li')).length === 2 && (await p.$$('#x-kat ol.xa-l li')).length === 3 && !(await p.$('#x-kat .xk-t')) && !(await p.$('#x-stats [data-x="tab"]')) && await p.isVisible('#x-add') && !(await p.isVisible('#xs-mehr')), await text(p, '#x-kat'));
  await p.click('#x-add'); await p.waitForTimeout(150);
  P.ok('„Hinzufügen“: beide Blätter zu, Face Pulls steht in der Einheit', !(await offen('#xsheet')) && !(await offen('#uwsheet')) && (await text(p, '#p-items .prow b')).endsWith('Face Pulls'), await text(p, '#p-items .prow b'));
  await p.click('#p-save'); await p.waitForTimeout(150);
  K1 = (await gespeichert(p)).K;
  const fp = Object.keys(K1.ex).find(id => K1.ex[id] && K1.ex[id].c === 'face_pulls');
  P.ok('gespeichert: Torso A mit den drei neuen am Ende, seine Übungen unverändert', K1.plans.app1.items.map(it => K1.ex[it.id].n).slice(-3).join(',') === 'Seitheben Kurzhantel,Bankdrücken,Face Pulls' && Object.keys(D.K.ex).every(id => gleich(K1.ex[id], D.K.ex[id])) && !!fp);

  /* 4. c übersteht Neuladen und Sicherung; eine Sicherung ohne c lädt unverändert */
  await p.reload(); await p.waitForTimeout(300);
  P.ok('nach dem Neuladen: c bleibt', (await gespeichert(p)).K.ex[neu[0]].c === 'seitheben_kh');
  const o2 = await oeffnen({}), q = o2.page;
  const mitC = { app: 'takt', v: 1, K: Object.assign({}, D.K, { ex: Object.assign({}, D.K.ex, { k1: { n: 'Face Pulls', c: 'face_pulls', st: 2.5 }, k2: { n: 'Kaputt', c: 'Nicht Gültig!' } }) }) };
  await bereich(q, 'heute'); await q.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(mitC)) }); await q.waitForTimeout(400);
  const K2 = (await gespeichert(q)).K;
  P.ok('Sicherung mit c eingelesen: c bleibt, eine ungültige Kennung fällt weg', K2.ex.k1 && K2.ex.k1.c === 'face_pulls' && K2.ex.k2 && !('c' in K2.ex.k2), JSON.stringify([K2.ex.k1, K2.ex.k2]));
  const ohneC = { app: 'takt', v: 1, K: D.K };
  const o3 = await oeffnen({}), r = o3.page;
  await bereich(r, 'heute'); await r.setInputFiles('#bk-file', { name: 's.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(ohneC)) }); await r.waitForTimeout(400);
  P.ok('Sicherung ohne c (wie bis v282): Übungen tief gleich', gleich((await gespeichert(r)).K.ex, D.K.ex), JSON.stringify((await gespeichert(r)).K.ex).slice(0, 200));
  await o2.browser.close(); await o3.browser.close();

  /* 5. Blatt der Übung: seine „Bankdrücken“ (ohne c) zeigt Muskeln und Hinweis aus dem Katalog, ohne etwas zu speichern */
  await zu(); await bereich(p, 'training');
  const anl = async () => { if (await p.$('#xsheet[open] #x-stats [data-x="tab"][data-v="a"]')) { await p.click('#x-stats [data-x="tab"][data-v="a"]'); await p.waitForTimeout(80); } };   // G4: Muskeln und Gerät stehen in der Anleitung
  const xAuf = async id => { await zu(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-o="uebungen"]'); await p.waitForTimeout(40);
    if (!(await p.isVisible('#osheet [data-k="ex"][data-id="' + id + '"]'))) { await p.click('#osheet [data-fold="uebungenAlt"]'); await p.waitForTimeout(80); }   // nicht in einem Plan: hinter „Weitere Übungen“
    await p.click('#osheet [data-k="ex"][data-id="' + id + '"]'); await p.waitForTimeout(150); await p.evaluate(() => document.querySelector('#osheet').close()); await p.waitForTimeout(50); };
  const st5 = await p.evaluate(() => localStorage.getItem('takt.v1'));
  await xAuf('ap14');
  /* G4: Mit Verlauf steht oben „Verlauf | Anleitung“; der Verlauf zeigt Kacheln, Kurve und Einheiten ohne die Karte der Muskeln, die Anleitung Figur, Muskeln, Gerät und die Schritte */
  const tabs = () => p.$$eval('#x-stats .x-tab [data-x="tab"]', l => l.map(b => b.textContent + ':' + b.getAttribute('aria-pressed')).join(' '));
  P.ok('Bankdrücken: oben „Verlauf | Anleitung“, Verlauf gewählt, keine Karte der Muskeln im Verlauf', (await tabs()) === 'Verlauf:true Anleitung:false' && !(await p.$('#x-kat .xk')) && !!(await p.$('#x-stats .figs')) && !!(await p.$('#x-recap .lastx')), await tabs());
  await anl();
  P.ok('Anleitung: „Brust · Trizeps, vordere Schulter“, Langhantel, zwei Figuren, 2 + 3 Schritte; Kacheln und Einheiten sind weg', (await tabs()) === 'Verlauf:false Anleitung:true' && (await text(p, '#x-kat .xk-m')) === 'Brust · Trizeps, vordere Schulter' && (await text(p, '#x-kat .xk-g')) === 'Langhantel' &&
    (await p.$$('#x-kat svg.mf')).length === 2 && (await p.$$('#x-kat ul.xa-l li')).length === 2 && (await p.$$('#x-kat ol.xa-l li')).length === 3 && !(await p.$('#x-stats .figs')) && !(await p.$('#x-recap .lastx')), await text(p, '#x-kat'));
  /* Figur: Brust vorn als Hauptmuskel (zwei Flächen, links und rechts), vordere Schulter vorn und Trizeps hinten als Nebenmuskeln; hinten kein Hauptmuskel */
  const farben = await p.$$eval('#x-kat svg.mf', l => l.map(f => f.querySelectorAll('.m1').length + '/' + f.querySelectorAll('.m2').length).join(' '));
  P.ok('Figur Bankdrücken: vorn 2 Flächen Hauptmuskel und 2 Nebenmuskel, hinten 0 und 2', farben === '2/2 0/2', farben);
  const mfF = await p.evaluate(() => { const m = document.querySelector('#x-kat .mf .m1'), n = document.querySelector('#x-kat .mf path:not(.m1):not(.m2):not(.k)'); return getComputedStyle(m).fill !== getComputedStyle(n).fill; });
  P.ok('… der Hauptmuskel hat eine andere Farbe als der Rest', mfF);
  await p.click('#x-stats [data-x="tab"][data-v="v"]'); await p.waitForTimeout(80);
  P.ok('zurück auf „Verlauf“: Kacheln und Einheiten wieder da', (await tabs()) === 'Verlauf:true Anleitung:false' && !!(await p.$('#x-stats .figs')) && !!(await p.$('#x-recap .lastx')), await tabs());
  P.ok('… und es wird nichts gespeichert (takt.v1 unverändert)', (await p.evaluate(() => localStorage.getItem('takt.v1'))) === st5);
  P.ok('Bearbeiten über „…“ oben rechts; unten kein Name, keine Gruppe, kein Löschen mehr', await p.isVisible('#xs-mehr') && !(await p.$('#xsheet input')) && !(await p.isVisible('#x-add')));
  await xAuf('ap8');
  P.ok('Klimmzüge ohne Gewicht: keine Spalte kg, oben keine „Kraft“, im Verlauf keine Kacheln (17.12.)', !!(await p.$('#x-recap .lt.okg')) && !(await p.$('#x-recap .lt:not(.okg)')) && !(await text(p, '#x-stats .fig')).includes('Kraft') && !(await p.$('#x-recap .figs')), await text(p, '#x-stats .fig'));
  P.ok('Spalten der Karte ohne kg: #, Wdh, 1RM', /^# Wdh/.test((await text(p, '#x-recap .lastx .lt-h')).split(' | ')[0]) && !(await text(p, '#x-recap .lastx .lt-h')).includes('kg'), await text(p, '#x-recap .lastx .lt-h'));

  /* 7. Gruppe: „Aufrechtes Rudern“ → Sonstige, „Nordic Curls“ → Beine, seine 15 wie bisher (Liste „Deine Übungen“ in einer neuen Einheit) */
  await zu(); await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#o-add'); await p.waitForTimeout(100); await p.click('#p-add'); await p.waitForTimeout(100);
  const gruppen = await p.evaluate(() => { const h = [...document.querySelectorAll('#uw-list h2.sec')].find(x => x.textContent.startsWith('Deine')), m = {}; let g = '';
    [...h.nextElementSibling.children].forEach(li => { if (li.classList.contains('grp')) g = li.textContent; else m[li.querySelector('.l>span').textContent] = g; }); return m; });
  const seineFalsch = SEINE.filter(n => gruppen[n] !== GNAME[altGruppe(n)]);
  P.ok('seine 15 Übungen in derselben Gruppe wie bis v282', !seineFalsch.length, seineFalsch.map(n => n + ':' + gruppen[n]).join(', '));
  P.ok('„Aufrechtes Rudern“ unter Sonstige, „Nordic Curls“ unter Beine, gespeicherte Gruppe gilt (Seitheben Maschine: Brust)', gruppen['Aufrechtes Rudern'] === 'Sonstige' && gruppen['Nordic Curls'] === 'Beine' && gruppen['Seitheben Maschine'] === 'Brust' && gruppen['Seitheben Kurzhantel'] === 'Sonstige', JSON.stringify(gruppen));
  await zu();

  /* 6. Übung bearbeiten */
  const ex = async id => (await gespeichert(p)).K.ex[id];
  const ubAuf = async id => { await xAuf(id); await p.click('#xs-mehr'); await p.waitForTimeout(120); };
  await ubAuf('x3');
  P.ok('„…“ öffnet „Übung bearbeiten“: Name, Gruppe (5), Wiederholungen, Schritt, Katalog', await offen('#ubsheet') && (await p.inputValue('#ub-name')) === 'Seitheben Maschine' && (await text(p, '#ub-grp .chip')) === 'Rücken | Brust | Arme | Beine | Sonstige' &&
    (await text(p, '#ub-wdh .chip')) === 'Standard | 3–6 | 5–8 | 6–10 | 8–12 | 10–15 | 12–20 | 15–20' && (await text(p, '#ub-st .chip')).startsWith('Automatisch | 0,5 | 1 | 1,25 | 2 | 2,5 | 5 | 10') && (await text(p, '#ub-mehr')).includes('Katalog'), await text(p, '#ub-wdh .chip'));
  P.ok('Gruppe vorgewählt: die gespeicherte (Brust); Katalog: Seitheben Maschine', (await text(p, '#ub-grp [aria-pressed="true"]')) === 'Brust' && (await text(p, '#ub-mehr [data-ub="kat"]')).includes('Seitheben Maschine'), await text(p, '#ub-mehr'));
  P.ok('mit Sätzen: Schalter „Körpergewicht zählt mit“ steht da (v302: immer zu schalten)', !!(await p.$('#ub-mehr [data-ub="bw"]')));
  await p.click('#ub-grp [data-v=""]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('Gruppe → Sonstige: g fällt weg (geraten wäre ohnehin keine)', gleich(await ex('x3'), { n: 'Seitheben Maschine' }), JSON.stringify(await ex('x3')));
  P.ok('„Übung bearbeiten“ zu, das Blatt der Übung bleibt', !(await offen('#ubsheet')) && await offen('#xsheet'));
  await ubAuf('ap6'); await p.click('#ub-grp [data-v=""]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('Hammer Curls → Sonstige: g „sonst“ (sonst würde Arme geraten)', (await ex('ap6')).g === 'sonst', JSON.stringify(await ex('ap6')));
  const st6 = JSON.stringify((await gespeichert(p)).K.ex);
  await ubAuf('ap14');
  await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('Speichern ohne Änderung ändert nichts', JSON.stringify((await gespeichert(p)).K.ex) === st6);
  await ubAuf('ap13');
  P.ok('Latzug: Schritt 5 vorgewählt, Wiederholungen „Standard“', (await text(p, '#ub-st [aria-pressed="true"]')) === '5' && (await text(p, '#ub-wdh [aria-pressed="true"]')) === 'Standard');
  await p.click('#ub-wdh [data-v="1015"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  let lz = await ex('ap13');
  P.ok('Wiederholungen 10–15: zu 10, z 15', lz.zu === 10 && lz.z === 15 && lz.st === 5, JSON.stringify(lz));
  await zu(); await p.click('#v-training [data-k="start"][aria-label^="Torso B"]'); await p.waitForTimeout(300);
  const emp = await text(p, '#l-emp');
  P.ok('im Training: Empfehlung im neuen Bereich (60 kg, 10–15 Wdh statt mehr Gewicht)', /^Empfehlung 60 kg × 1[0-5]$/.test(emp) && +emp.split('× ')[1] > 12, emp);
  await p.click('#l-del'); await p.click('#l-del'); await p.waitForTimeout(150);
  await ubAuf('ap13'); P.ok('Bereich 10–15 vorgewählt', (await text(p, '#ub-wdh [aria-pressed="true"]')) === '10–15');
  await p.click('#ub-wdh [data-v="0"]'); await p.click('#ub-st [data-v="0"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  lz = await ex('ap13');
  P.ok('„Standard“ entfernt zu und z, „Automatisch“ entfernt st (sn: neuer Bereich, der Stillstand zählt ab der letzten Einheit neu, P5)', gleich(Object.assign({}, lz, { sn: undefined }), { n: 'Latzug weit mit Obergriff' }) && /^\d{4}-\d\d-\d\d$/.test(lz.sn), JSON.stringify(lz));
  /* Umbenennen hält die Verbindung zum Katalog fest; ein schon vergebener Name geht nicht */
  await ubAuf('ap14'); await p.fill('#ub-name', 'Latzug weit mit Obergriff'); await p.click('#ub-save'); await p.waitForTimeout(100);
  P.ok('Name einer anderen Übung: Hinweis, nichts gespeichert', (await text(p, '#ub-err')) === 'Eine Übung mit diesem Namen gibt es schon.' && (await ex('ap14')).n === 'Bankdrücken');
  await p.fill('#ub-name', 'Bankdrücken schwer'); await p.click('#ub-save'); await p.waitForTimeout(150);
  await anl();
  P.ok('umbenannt: c hält den Katalog fest, Muskeln bleiben', gleich(await ex('ap14'), { n: 'Bankdrücken schwer', c: 'bankdruecken' }) && (await text(p, '#xs-title')) === 'Bankdrücken schwer' && (await text(p, '#x-kat .xk-m')).startsWith('Brust'), JSON.stringify(await ex('ap14')));
  /* Derselbe Eintrag noch einmal (Runde 2): Beinpresse hängt über den Namen am Katalog; der Eintrag mit Haken ändert nichts, hin und zurück schreibt kein c */
  await ubAuf('ap2'); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120); await p.fill('#uw-q', 'beinpresse');
  P.ok('Katalog: der zugeordnete Eintrag trägt den Haken', !!(await p.$('#uw-list [data-uw="kat"][data-c="beinpresse"][aria-current="true"]')));
  await p.click('#uw-list [data-uw="kat"][data-c="beinpresse"]'); await p.waitForTimeout(120); await p.click('#ub-close'); await p.waitForTimeout(120);
  P.ok('… ihn noch einmal getippt: Das Kreuz schließt ohne „Noch nicht gespeichert“, nichts geschrieben', !(await offen('#ubsheet')) && gleich(await ex('ap2'), { n: 'Beinpresse' }), JSON.stringify(await ex('ap2')));
  await p.click('#xs-mehr'); await p.waitForTimeout(120); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120); await p.fill('#uw-q', 'hackenschmidt');
  await p.click('#uw-list [data-uw="kat"][data-c="hackenschmidt"]'); await p.waitForTimeout(120);
  await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120); await p.fill('#uw-q', 'beinpresse'); await p.click('#uw-list [data-uw="kat"][data-c="beinpresse"]'); await p.waitForTimeout(120);
  await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('… zu „Hackenschmidt“ und zurück, gespeichert: kein c', gleich(await ex('ap2'), { n: 'Beinpresse' }), JSON.stringify(await ex('ap2')));
  await zu();
  /* Katalog wechseln und lösen */
  await ubAuf('x1'); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120);
  P.ok('Katalog: „Übung wählen“ nur mit dem Katalog, oben „Ohne Katalog“', await offen('#uwsheet') && (await text(p, '#uw-title')) === 'Katalog' && !(await p.$('#uw-list [data-uw="ex"]')) && !!(await p.$('#uw-list [data-uw="ohne"]')));
  await p.fill('#uw-q', 'aufrechtes rudern kabel'); await p.click('#uw-list [data-uw="kat"][data-c="aufrechtes_rudern_kabel"]'); await p.waitForTimeout(120);
  P.ok('Eintrag gewählt: steht in der Zeile, Gruppe folgt (Sonstige)', (await text(p, '#ub-mehr [data-ub="kat"]')).includes('Aufrechtes Rudern Kabel') && (await text(p, '#ub-grp [aria-pressed="true"]')) === 'Sonstige', await text(p, '#ub-mehr'));
  await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('gespeichert: c aufrechtes_rudern_kabel, keine Gruppe', gleich(await ex('x1'), { n: 'Aufrechtes Rudern', c: 'aufrechtes_rudern_kabel' }), JSON.stringify(await ex('x1')));
  await ubAuf('x1'); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120); await p.click('#uw-list [data-uw="ohne"]'); await p.waitForTimeout(100); await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('„Ohne Katalog“: c „_“ (sonst fände der Name den Eintrag wieder), keine Muskeln im Blatt', gleich(await ex('x1'), { n: 'Aufrechtes Rudern', c: '_' }) && !(await text(p, '#x-kat .xk-m')), JSON.stringify(await ex('x1')));
  /* Ungespeichertes: das Kreuz warnt einmal */
  await ubAuf('x2'); await p.click('#ub-grp [data-v="arme"]'); await p.click('#ub-close'); await p.waitForTimeout(80);
  P.ok('geändert und Kreuz: Blatt bleibt mit Hinweis, zweites Kreuz verwirft', await offen('#ubsheet') && (await text(p, '#ub-err')).startsWith('Noch nicht gespeichert'));
  await p.click('#ub-close'); await p.waitForTimeout(120);
  P.ok('verworfen: nichts gespeichert', gleich(await ex('x2'), { n: 'Nordic Curls' }) && !(await offen('#ubsheet')));
  /* Noch ohne Sätze: „Körpergewicht zählt mit“ einschalten */
  await ubAuf('x2'); await p.click('#ub-mehr [data-ub="bw"]');
  P.ok('ohne Sätze: Schalter „Körpergewicht zählt mit“ da und schaltbar', (await p.getAttribute('#ub-mehr [data-ub="bw"]', 'aria-checked')) === 'true');
  await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('gespeichert: bw 1', gleich(await ex('x2'), { n: 'Nordic Curls', bw: 1 }), JSON.stringify(await ex('x2')));
  /* Löschen mit zweitem Tipp */
  await ubAuf('x2'); await p.click('#ub-del');
  P.ok('„Übung löschen“ fragt nach', (await text(p, '#ub-del')) === 'Wirklich löschen? Noch einmal tippen.' && !!(await ex('x2')));
  await p.click('#ub-del'); await p.waitForTimeout(150);
  P.ok('zweiter Tipp: gelöscht (null), beide Blätter zu', (await gespeichert(p)).K.ex.x2 === null && !(await offen('#ubsheet')) && !(await offen('#xsheet')));

  /* Abnahme P1, Runde 1: Suche mit ü als u, englisch ohne Leerzeichen, Kürzel; genauer Name trotz Filter; „neu anlegen“ für ausgeblendete Katalognamen; „Schon in dieser Einheit.“ */
  await zu(); await p.click('#v-training [data-k="plan"][data-id="app1"]'); await p.waitForTimeout(150); await p.click('#p-add'); await p.waitForTimeout(100);
  await p.fill('#uw-q', 'Klimmzug');
  P.ok('„Klimmzug“ findet „Klimmzüge“ (ü auch als u)', (await reihe()).indexOf('Klimmzüge') >= 0, (await reihe()).slice(0, 4).join(' · '));
  await p.fill('#uw-q', 'pullup');
  P.ok('„pullup“ findet „Klimmzüge“ (englischer Name ohne Leerzeichen)', (await reihe()).indexOf('Klimmzüge') >= 0, (await reihe()).slice(0, 4).join(' · '));
  await p.fill('#uw-q', 'kh'); const rKh = await reihe();
  P.ok('„kh“ findet Kurzhantel-Übungen, keine mit Langhantel', rKh.indexOf('Bankdrücken Kurzhantel') >= 0 && rKh.indexOf('Schrägbankdrücken') < 0, rKh.slice(0, 4).join(' · '));
  await p.fill('#uw-q', 'Schräge Brustpresse');
  P.ok('Name einer Übung, die schon in der Einheit steht: „Schon in dieser Einheit.“, kein „neu anlegen“', (await text(p, '#uw-list .uw-leer')) === 'Schon in dieser Einheit.' && !(await p.$('#uw-list [data-uw="neu"]')), await text(p, '#uw-list'));
  await p.click('#uw-f [data-v="beine"]'); await p.fill('#uw-q', 'Latzug eng');
  P.ok('genauer Katalogname trotz Filter „Beine“: die Zeile steht da, kein „neu anlegen“', (await reihe())[0] === 'Latzug eng' && !(await p.$('#uw-list [data-uw="neu"]')) && !(await p.$('#uw-list .uw-leer')), await text(p, '#uw-list'));
  await p.click('#uw-f [data-v=""]'); await p.fill('#uw-q', 'Unterarmstütz');
  P.ok('ausgeblendete Zeitübung „Unterarmstütz“: „neu anlegen“ ist da', (await text(p, '#uw-list [data-uw="neu"]')).includes('Unterarmstütz'), await text(p, '#uw-list'));
  const nEx = Object.keys((await gespeichert(p)).K.ex).length;
  await p.click('#uw-list [data-uw="neu"]'); await p.waitForTimeout(150);
  let Kp = (await gespeichert(p)).K; const ua = Object.keys(Kp.ex).find(id => Kp.ex[id] && Kp.ex[id].n === 'Unterarmstütz');
  P.ok('… legt genau eine Übung { n } an, ohne Katalog-Kennung, das Blatt geht zu', Object.keys(Kp.ex).length === nEx + 1 && !!ua && gleich(Kp.ex[ua], { n: 'Unterarmstütz' }) && !(await offen('#uwsheet')), JSON.stringify(Kp.ex[ua]));
  await zu();
  /* Gruppe: erneuter Tipp auf die schon gewählte (gespeicherte) Gruppe ändert nichts, auch nicht über einen Umweg */
  await ubAuf('x4'); await p.click('#ub-grp [data-v="arme"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('gespeicherte Gruppe Arme, noch einmal „Arme“ getippt: g bleibt', gleich(await ex('x4'), { n: 'Curls Kabel', g: 'arme' }), JSON.stringify(await ex('x4')));
  await ubAuf('x4'); await p.click('#ub-grp [data-v="brust"]'); await p.click('#ub-grp [data-v="arme"]'); await p.click('#ub-save'); await p.waitForTimeout(150);
  P.ok('… über „Brust“ zurück zu „Arme“: g bleibt', gleich(await ex('x4'), { n: 'Curls Kabel', g: 'arme' }), JSON.stringify(await ex('x4')));
  /* Umbenennen auf einen Katalognamen: die Zuordnung folgt dem neuen Namen */
  await ubAuf('ap10'); await p.fill('#ub-name', 'Rudern Kabel sitzend'); await p.click('#ub-save'); await p.waitForTimeout(150);
  await anl();
  P.ok('über den Namen verknüpft, umbenannt in einen Katalognamen: kein c, das Blatt zeigt den neuen Eintrag', gleich(await ex('ap10'), { n: 'Rudern Kabel sitzend' }) && (await text(p, '#x-kat .xk-g')) === 'Kabelzug', JSON.stringify(await ex('ap10')) + ' · ' + await text(p, '#x-kat'));
  await ubAuf(neu[0]); await p.fill('#ub-name', 'Seitheben Kabel'); await p.click('#ub-save'); await p.waitForTimeout(150);
  await anl();
  P.ok('aus dem Katalog angelegt (c), umbenannt in einen anderen Katalognamen: c fällt weg, der Name verknüpft', gleich(await ex(neu[0]), { n: 'Seitheben Kabel', st: 2 }) && (await text(p, '#x-kat .xk-g')).startsWith('Kabelzug'), JSON.stringify(await ex(neu[0])));
  /* Zeile „Katalog“ bei 320 px mit dem längsten Namen: nichts läuft über, „Katalog“ bleibt ganz lesbar */
  await p.setViewportSize({ width: 320, height: 700 });
  await ubAuf('x4'); await p.click('#ub-mehr [data-ub="kat"]'); await p.waitForTimeout(120);
  await p.fill('#uw-q', 'trizepsdrücken über dem kopf kurzhantel'); await p.click('#uw-list [data-uw="kat"][data-c="trizeps_ueberkopf_kh"]'); await p.waitForTimeout(120);
  const katZeile = await p.evaluate(() => { const b = document.querySelector('#ub-mehr [data-ub="kat"]'), l = b.querySelector('.l'), v = b.querySelector('b'), s = v.querySelector('span');
    return { passt: b.scrollWidth <= b.clientWidth, frei: l.getBoundingClientRect().right <= v.getBoundingClientRect().left, ganz: l.scrollWidth <= l.clientWidth + 1, kurz: s.scrollWidth > s.clientWidth, schrift: getComputedStyle(v).fontFamily === getComputedStyle(l).fontFamily }; });
  P.ok('Zeile „Katalog“ bei 320 px: nichts läuft über, Beschriftung frei, langer Name endet mit …, Schrift des Texts', katZeile.passt && katZeile.frei && katZeile.ganz && katZeile.kurz && katZeile.schrift, JSON.stringify(katZeile));
  await p.click('#ub-close'); await p.click('#ub-close'); await p.waitForTimeout(120);
  await p.setViewportSize({ width: 390, height: 844 });

  /* 8. Roter Knopf im Fuß (H1): Die Mitte trifft den Knopf, nichts liegt darüber */
  await zu(); await p.click('#v-training [data-k="plan"][data-id="app2"]'); await p.waitForTimeout(150);
  const trifft = sel => p.evaluate(q => { const b = document.querySelector(q); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(), e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && (e === b || b.contains(e)) && !!b.closest('.fuss'); }, sel);
  P.ok('Einheit im Plan: „Aus dem Plan löschen“ im Fuß unter „Speichern“, die Mitte trifft den Knopf', await trifft('#p-del'));
  P.ok('ein Blatt direkt über der Seite trägt nicht „oben“ (N10)', await p.evaluate(() => !document.querySelector('#psheet').classList.contains('oben')));
  /* Die Liste zeigt die Einheiten des Monats, den Gym gerade zeigt; die jüngste liegt vor zwei Tagen, am 1. und 2. also im Vormonat (Grenztage) */
  await zu(); if (tag(2).slice(0, 7) < tag(0).slice(0, 7)) { await p.click('#v-training .mnav [data-m="prev"]'); await p.waitForTimeout(80); }
  await p.click('#v-training h2.sec [data-k="ordnen"]'); await p.waitForTimeout(80); await p.click('#osheet [data-o="einheiten"]'); await p.waitForTimeout(40);
  await p.click('#osheet [data-k="day"]'); await p.click('#rs-edit'); await p.waitForTimeout(200); await p.evaluate(() => document.querySelector('#osheet').close());
  P.ok('Einheit ändern: „Einheit löschen“ im Fuß, die Mitte trifft den Knopf', await trifft('#k-del'));
  P.ok('… „Weiter trainieren“ steht im Blatt, nicht im Fuß (der Fuß hat höchstens zwei Knöpfe)', await p.evaluate(() => !document.querySelector('#k-weiter').closest('.fuss') && document.querySelectorAll('#ksheet .fuss button').length === 2));
  /* Gestapelte Blätter hell (N10): das obere trägt die Klasse „oben“ */
  await p.click('#k-add'); await p.waitForTimeout(100);
  P.ok('… „Übung wählen“ über „Einheit ändern“ trägt „oben“', await p.evaluate(() => document.querySelector('#uwsheet').classList.contains('oben')));

  /* 9. Verworfen (Runde 2): Eine Katalogübung, die nur angetippt wurde, fällt mit dem Verwerfen wieder weg (Plan und Training); seine Übungen bleiben, wie sie sind */
  /* Vorher einmal Plan auf und zu: Was frühere Schritte angelegt und über close() von außen (zu) stehen ließen, räumt das Schließen jetzt weg (Unterarmstütz) */
  await zu(); await p.click('#v-training [data-k="plan"][data-id="app3"]'); await p.waitForTimeout(150); await p.click('#ps-close'); await p.waitForTimeout(200);
  const exVor = JSON.stringify((await gespeichert(p)).K.ex), hip = async () => { await p.fill('#uw-q', 'hip thrust'); await p.click('#uw-list [data-uw="kat"][data-c="hip_thrust"]'); await p.waitForTimeout(120); };
  const nurWerte = ex => JSON.stringify(Object.keys(ex).filter(id => ex[id]).sort().map(id => [id, ex[id]]));
  await p.click('#v-training [data-k="plan"][data-id="app3"]'); await p.waitForTimeout(150); await p.click('#p-add'); await p.waitForTimeout(100); await hip();
  const exMit = (await gespeichert(p)).K.ex, hipId = Object.keys(exMit).find(id => exMit[id] && exMit[id].n === 'Hip Thrust');
  await p.click('#ps-close'); await p.click('#ps-close'); await p.waitForTimeout(200);
  let exNach = (await gespeichert(p)).K.ex;
  P.ok('Einheit im Plan: Hip Thrust angetippt, dann verworfen: Die Übung ist wieder weg, alle anderen tief gleich', !!hipId && !exNach[hipId] && nurWerte(exNach) === nurWerte(JSON.parse(exVor)), hipId + ' · ' + JSON.stringify(exNach[hipId]));
  await p.click('#v-training [data-k="start"][aria-label^="Torso B"]'); await p.waitForTimeout(300);
  await p.click('#lsheet .lx-tab[data-la="addx"]'); await p.waitForTimeout(100); await hip();
  await p.click('#ls-close'); await p.waitForTimeout(200);
  const exLive = (await gespeichert(p)).K.ex, hipL = Object.keys(exLive).find(id => exLive[id] && exLive[id].n === 'Hip Thrust');
  P.ok('im Training angelegt, Training nur zugeklappt: Die Übung bleibt', !!hipL);
  await p.click('#v-training [data-k="live"]'); await p.waitForTimeout(200);
  await p.click('#l-del'); await p.click('#l-del'); await p.waitForTimeout(250);
  exNach = (await gespeichert(p)).K.ex;
  P.ok('… Training verworfen: Die Übung ist wieder weg, alle anderen tief gleich', !!hipL && !exNach[hipL] && nurWerte(exNach) === nurWerte(JSON.parse(exVor)), JSON.stringify(exNach[hipL]));
  const Kende = (await gespeichert(p)).K;
  P.ok('seine Pläne und ihre Reihenfolge blieben (außer den drei Übungen in Torso A)', ['app2', 'app3'].every(id => JSON.stringify(JSON.parse(vorher).plans[id].items) === JSON.stringify(Kende.plans[id].items)));

  /* 10. Abnahme P2 im Browser: Übersicht wie in P1 (Kernübungen fürs Studio), „curl“ schnell, Rücken mit Kabelzug, alle Namen bei 320 px höchstens zwei Zeilen, nichts seitlich */
  await zu(); await p.click('#v-training [data-k="plan"][data-id="app3"]'); await p.waitForTimeout(150); await p.click('#p-add'); await p.waitForTimeout(100);
  const katC = () => p.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="kat"]')].map(b => b.dataset.c));
  const ueber = await katC(), ueberHeim = ueber.filter(c => KB[c] && KB[c].heim), ueberNicht = ueber.filter(c => !KB[c] || !KB[c].top || KB[c].heim);
  P.ok('Übersicht ohne Filter: nur Kernübungen fürs Studio (top ohne heim), kein Band', ueber.length > 30 && !ueberNicht.length && !ueber.some(c => KB[c].ger === 'band'), ueber.length + ' · ' + ueberHeim.join(' '));
  const msCurl = await p.evaluate(() => { const q = document.querySelector('#uw-q'); let max = 0; ['c', 'cu', 'cur', 'curl'].forEach(v => { const t = performance.now(); q.value = v; q.dispatchEvent(new Event('input', { bubbles: true })); max = Math.max(max, performance.now() - t); }); return max; });
  const rCurl = await reihe();
  P.ok('„curl“ bei ' + KL.length + ' Einträgen unter 30 ms je Tastendruck (gemessen: ' + msCurl.toFixed(1) + ' ms), 40 Zeilen und „Weitere“', msCurl < 30 && rCurl.length >= 40 && !!(await p.$('#uw-list [data-uw="mehr"]')), rCurl.length + '');
  /* Runde 1: deutscher Treffer vor nur englischem (Beinbeugen heißt englisch Leg Curl): im Katalog alle Kern-Curls vor den Beinbeugern */
  const kCurl = await katC(), iBein = kCurl.findIndex(c => /^Beinbeugen/.test(KB[c].n)), kernCurl = c => KB[c].top && !KB[c].heim && /curl/i.test(KB[c].n);
  P.ok('„curl“: Kern-Curls vor Beinbeugen (deutscher Name vor englischem)', iBein > 0 && kCurl.slice(0, iBein).every(kernCurl) && !kCurl.slice(iBein).some(kernCurl), kCurl.slice(0, 8).map(c => KB[c].n).join(' · '));
  const deVorn = [];
  for (const q of ['squat', 'press']) {
    await p.fill('#uw-q', q); await p.waitForTimeout(40);
    const kc = await katC(), kern = kc.filter(c => KB[c].top && !KB[c].heim), de = c => KB[c].n.toLowerCase().includes(q), i = kern.findIndex(c => !de(c));
    if (kern.slice(0, kc.length).some((c, j) => kc[j] !== c) || i < 1 || kern.slice(i).some(de)) deVorn.push(q + ': ' + kern.map(c => KB[c].n).join(' · '));
  }
  P.ok('„squat“, „press“: Kernübungen mit dem Wort im deutschen Namen vor denen, die nur englisch passen (Goblet Squat vor Bulgarische Kniebeuge)', !deVorn.length, deVorn.join(' / '));
  const sucheErst = async q => { await p.fill('#uw-q', q); await p.waitForTimeout(40); return (await reihe())[0] || ''; };
  const neuSuche = [['crossover', 'Fliegende Kabel'], ['thruster', 'Thruster Kurzhantel'], ['nackendrücken', 'Nackendrücken Langhantel'], ['bergsteiger', 'Bergsteiger'], ['french press', 'Stirndrücken SZ'], ['latzug nacken', 'Latzug zum Nacken']], neuFalsch = [];
  for (const [q, n] of neuSuche) { const r = await sucheErst(q); if (r !== n) neuFalsch.push(q + ' → ' + r); }
  P.ok('Runde 1: „crossover“, „thruster“, „nackendrücken“, „bergsteiger“, „french press“ finden die Übung zuerst', !neuFalsch.length, neuFalsch.join(' · '));
  await p.fill('#uw-q', ''); await p.click('#uw-f [data-v="ruecken"]');
  const rRue = await katC();
  P.ok('Filter „Rücken“: Kernübungen fürs Studio zuerst, dann A–Z (die für zu Hause ohne Vorrang)', rRue.findIndex(c => !(KB[c].top && !KB[c].heim)) >= 5 && rRue.slice(rRue.findIndex(c => !(KB[c].top && !KB[c].heim))).every(c => !(KB[c].top && !KB[c].heim)), rRue.slice(0, 12).join(' '));
  await p.click('#uw-gb'); await p.click('#uw-g [data-v="kabel"]');
  const rKab = await katC();
  P.ok('Rücken mit Kabelzug: nur Kabel, nur Rücken (Latissimus, oberer und unterer Rücken, Nacken), mindestens 15', rKab.length >= 15 && rKab.every(c => KB[c].ger === 'kabel' && ['lat', 'ruecken_oben', 'unterer_ruecken', 'nacken'].includes(KB[c].m[0])), rKab.length + ' · ' + rKab.filter(c => KB[c].ger !== 'kabel').join(' '));
  await p.click('#uw-g [data-v="kabel"]'); await p.click('#uw-g [data-v="band"]');
  const rBand = await katC();
  P.ok('Rücken mit Band: die Kernübungen für zu Hause stehen vorn (Gerätfilter)', rBand.length >= 3 && KB[rBand[0]].heim && KB[rBand[1]].heim, rBand.join(' '));
  await p.click('#uw-g [data-v="band"]'); await p.click('#uw-gb');
  /* 320 px: jede Muskelgruppe ganz (mit „Weitere“), jeder Name höchstens zwei Zeilen, nichts ragt seitlich heraus */
  await p.setViewportSize({ width: 320, height: 700 }); await p.waitForTimeout(80);
  const Kjetzt = (await gespeichert(p)).K, ihre = new Set(), ihreC = new Set();
  Object.values(Kjetzt.ex).forEach(x => { if (x) { ihre.add(x.n.trim().toLowerCase()); if (x.c) ihreC.add(x.c); } });
  const erwartet = sichtbar.filter(k => !ihre.has(k.n.trim().toLowerCase()) && !ihreC.has(k.id)).length;   // was er schon hat, zeigt der Katalog nicht noch einmal
  let gesehen = 0; const zuLang = [], seitlich = [];
  for (const g of ['brust', 'ruecken', 'schultern', 'arme', 'beine', 'gesaess', 'bauch']) {
    await p.click('#uw-f [data-v="' + g + '"]'); await p.waitForTimeout(40);
    if (await p.$('#uw-list [data-uw="mehr"]')) { await p.click('#uw-list [data-uw="mehr"]'); await p.waitForTimeout(40); }
    const m = await p.evaluate(() => { const d = document.querySelector('#uwsheet'), lang = [], aus = [];
      const rows = [...document.querySelectorAll('#uw-list [data-uw="kat"]')];
      rows.forEach(b => { const s = b.querySelector('.l>span'), r = document.createRange(); r.selectNodeContents(s);
        const zeilen = new Set([...r.getClientRects()].map(x => Math.round(x.top))).size, z2 = b.querySelector('.l>small');   // N2: Name eine Zeile (…), darunter „Muskel · Gerät“ eine Zeile
        if (zeilen > 1 || !z2 || !z2.textContent.trim() || z2.offsetHeight > 20 || z2.scrollHeight > z2.clientHeight + 1) lang.push(s.textContent);
        const li = b.closest('li'), rb = li.getBoundingClientRect(), rd = d.getBoundingClientRect(); if (rb.right > rd.right + 0.5 || li.scrollWidth > li.clientWidth + 1 || b.scrollWidth > b.clientWidth + 1) aus.push(s.textContent); });
      return { n: rows.length, lang, aus, breit: d.scrollWidth > d.clientWidth + 1 || document.querySelector('#uw-list').scrollWidth > document.querySelector('#uw-list').clientWidth + 1 }; });
    gesehen += m.n; zuLang.push(...m.lang); seitlich.push(...m.aus); if (m.breit) seitlich.push('Blatt ' + g);
  }
  P.ok('320 px: alle ' + gesehen + ' Katalogzeilen gesehen, je Zeile Name und „Muskel · Gerät“ auf je einer Zeile (N2)', gesehen === erwartet && !zuLang.length, gesehen + ' / ' + erwartet + ' · ' + zuLang.join(', '));
  P.ok('… nichts ragt seitlich heraus', !seitlich.length, seitlich.join(', '));
  await p.setViewportSize({ width: 390, height: 844 }); await p.click('#uw-f [data-v=""]'); await zu();

  /* N2 (seine Wahl C): Zeilen zweizeilig, darunter „Hauptmuskel · Gerät“ aus denselben Namen wie Chips und Blatt der Übung; seine Übung ohne Katalog mit ihrer Gruppe, ohne beides
     nur der Name (keine leere zweite Zeile, kein „–“); lange Namen enden mit … auch bei 320 px */
  await o.browser.close();
  const oN = await oeffnen({ breite: 320, daten: { S: { routines: [], running: null }, K: { ex: { y1: { n: 'Meine Spezialübung mit sehr langem Namen über die Zeile' }, y2: { n: 'Zugübung im Garten', g: 'ruecken' }, y3: { n: 'Bankdrücken' }, y4: { n: 'Liegestütze' } },
    plans: { q1: { n: 'Probe', o: 1, items: [{ id: 'y4', sets: 3 }] } }, log: {}, meta: {} } } }), pN = oN.page;
  await bereich(pN, 'training'); if (await pN.$('#v-training .subtabs [data-v="kraft"]')) await pN.click('#v-training .subtabs [data-v="kraft"]');
  await pN.click('#v-training [data-k="plan"][data-id="q1"]'); await pN.waitForTimeout(150); await pN.click('#p-add'); await pN.waitForTimeout(150);
  const z2 = () => pN.evaluate(() => [...document.querySelectorAll('#uw-list [data-uw="ex"], #uw-list [data-uw="kat"]')].map(b => { const n = b.querySelector('.l>span'), s = b.querySelector('.l>small');
    return { id: b.dataset.id || b.dataset.c, n: n.textContent, z: s ? s.textContent : null, eins: n.offsetHeight < 26 && n.scrollWidth >= n.clientWidth, cut: n.scrollWidth > n.clientWidth + 1 }; }));
  const r2 = await z2(), by = id => r2.find(x => x.id === id) || {};
  /* Unter einer Überschrift, die den Muskel schon nennt („Brust“), steht nur das Gerät (Abnahme N2: „Brust · Maschine“ unter „Brust“ sagte den Muskel zweimal); unter „Rücken“ bleibt
     „Latissimus“ oder „Oberer Rücken“ (sagt Neues) */
  P.ok('N2: seine „Bankdrücken“ (Katalog über den Namen) unter „Brust“: zweite Zeile nur „Langhantel“', by('y3').z === 'Langhantel', JSON.stringify(by('y3')));
  P.ok('N2: seine Übung ohne Katalog mit Gruppe unter ihrer Überschrift „Rücken“: keine zweite Zeile', by('y2').n && by('y2').z === null, JSON.stringify(by('y2')));
  P.ok('N2: seine Übung ohne Katalog und Gruppe: nur der Name, keine zweite Zeile', by('y1').n && by('y1').z === null, JSON.stringify(by('y1')));
  const kz2 = r2.filter(x => !/^y/.test(x.id)), ueb2 = await pN.evaluate(() => { const o = {}; let g = ''; document.querySelectorAll('#uw-list li').forEach(li => { if (li.classList.contains('grp')) g = li.textContent; const b = li.querySelector('[data-uw="kat"]'); if (b) o[b.dataset.c] = g; }); return o; });
  const gl = x => /^(Brust|Gesäß|Bauch)$/.test(ueb2[x.id]), z2ok = x => gl(x) ? !x.z || (!/ · /.test(x.z) && x.z !== ueb2[x.id]) : !!x.z && / · /.test(x.z);
  P.ok('N2: unter „Brust“, „Gesäß“ und „Bauch“ nur das Gerät, sonst „Muskel · Gerät“; kein „–“', kz2.length > 20 && kz2.some(gl) && kz2.every(x => z2ok(x) && !/–|undefined/.test(x.z || '')),
    kz2.filter(x => !z2ok(x)).map(x => ueb2[x.id] + ' / ' + x.n + ':' + x.z).slice(0, 5).join(', '));
  P.ok('N2: unter „Rücken“ steht der Muskel weiter („Latissimus · …“ oder „Oberer Rücken · …“)', kz2.some(x => ueb2[x.id] === 'Rücken' && /^(Latissimus|Oberer Rücken) · /.test(x.z)), kz2.filter(x => ueb2[x.id] === 'Rücken').map(x => x.z).slice(0, 3).join(', '));
  P.ok('N2: 320 px: der lange Name bleibt eine Zeile und endet mit …', by('y1').eins && by('y1').cut, JSON.stringify(by('y1')));
  await pN.fill('#uw-q', 'seitheben kurz'); await pN.waitForTimeout(60);
  P.ok('N2: auch mit Suchtext zweizeilig („Seitheben Kurzhantel“ → „Seitliche Schulter · Kurzhantel“)', (await z2()).some(x => x.n === 'Seitheben Kurzhantel' && x.z === 'Seitliche Schulter · Kurzhantel'), JSON.stringify((await z2()).slice(0, 2)));
  await P.ende(oN.browser, o.fehler.concat(oN.fehler));
});
