# Wendet die Design-Regeln (DESIGN.md) auf eine Kopie von index.html an (17.12.): für Vorher/Nachher und später als Vorlage für den echten Umbau.
# python3 tests/werkzeug/regeln-anwenden.py <ziel-ordner> [ohne=knopf,komma,schrift,rund]     Ändert die App nicht; schreibt <ziel-ordner>/index.html und nennt, was es ersetzt hat.
import re, sys, os, base64, io, collections
ZIEL = sys.argv[1]; OHNE = set((sys.argv[2].split('=')[1] if len(sys.argv) > 2 else '').split(','))
QUELLE = os.path.join(os.path.dirname(__file__), '..', '..', 'index.html')
h = open(QUELLE, encoding='utf-8').read(); a = h.index('<style>'); b = h.index('</style>'); css = h[a:b]; zaehl = collections.Counter()

# ---- Schrift: jede feste Größe wird eine der Stufen (Variable). Name = Aufgabe, Wert steht nur einmal in :root.
STUFEN = [('mini', 10), ('etikett', 11), ('neben', 12), ('klein', 13), ('text', 14), ('wert', 15), ('feld', 16), ('reiter', 17), ('blatt', 20), ('mittel', 24), ('titel', 30), ('gross', 46)]
NAME = {v: n for n, v in STUFEN}
ZU = {9.5: 10, 10: 10, 10.5: 11, 11: 11, 11.5: 12, 12: 12, 12.5: 13, 13: 13, 13.5: 14, 14: 14, 14.5: 15, 15: 15, 16: 16, 17: 17, 18: 17, 19: 20, 20: 20, 22: 20, 24: 24, 25: 24, 28: 30, 30: 30, 32: 30, 34: 30, 46: 46, 52: 46}
# Ausnahmen nach Aufgabe: Nebentext und Achsen fallen auf die kleinere Stufe, nicht auf die nächste
NEBEN = re.compile(r'\.sub\b|\.delta|small|\.e-leise|\.cm p|\.ins span|\.lx-su|\.tl-e\b|\.ph-l span|\.gv-k span|\.wp-k span|\.nw-n')      # 12,5 → 12
ACHSE = re.compile(r' text\b|\.legend|\.al-sl')                                                                                         # 11,5 → 11
def schrift(m):
    kopf, rumpf = m.group(1), m.group(2)
    sel = kopf.strip().split('\n')[-1]
    def ers(f):
        px = float(f.group(1)); z = ZU.get(px)
        if z is None: return f.group(0)
        if px == 12.5 and NEBEN.search(sel): z = 12
        if px == 11.5 and ACHSE.search(sel): z = 11
        zaehl['Schrift %g → %d' % (px, z) if px != z else 'Schrift bleibt'] += 1
        return 'font-size:var(--t-' + NAME[z] + ')'
    return kopf + '{' + re.sub(r'font-size:([0-9.]+)px(?![0-9a-z%])', ers, rumpf) + '}'
if 'schrift' not in OHNE:
    css = re.sub(r'([^{}]+)\{([^{}]*)\}', schrift, css)
    for alt, neu in [('clamp(15px,4.2vw,17px)', 'clamp(15px,4.2vw,16px)'), ('font-size:clamp(20px,5.4vw,22px)', 'font-size:var(--t-blatt)'), ('27px),6.6vw)', '24px),6.6vw)'), ('.21),32px)', '.21),30px)')]:
        assert alt in css, alt; css = css.replace(alt, neu); zaehl['Schrift fließend → Stufe'] += 1

# ---- Rundung: Leiter 32 → 24 → 16 → 10, jede Stufe ist die äußere minus ihr Abstand. 14 und 12 werden 16, 9 wird 10.
def rund(m):
    kopf, rumpf = m.group(1), m.group(2)
    if re.search(r'\.sw\b', kopf): return m.group(0)                       # der Schieber ist eine Kapsel
    def ers(f):
        px = f.group(1); z = {'14': 'var(--r-teil)', '12': 'var(--r-teil)', '9': 'var(--r-klein)', '10': 'var(--r-klein)'}[px]
        zaehl['Rundung %s → %s' % (px, '16' if 'teil' in z else '10')] += 1; return 'border-radius:' + z
    return kopf + '{' + re.sub(r'border-radius:(14|12|9|10)px(?![0-9 ])', ers, rumpf) + '}'
if 'rund' not in OHNE: css = re.sub(r'([^{}]+)\{([^{}]*)\}', rund, css)

neu = '\n/* ---------- Regeln (DESIGN.md): Grundwerte ---------- */\n:root{' + ''.join('--t-%s:%dpx;' % s for s in STUFEN) + '--r-klein:10px}\n'
# ---- Hauptknopf: derselbe Verlauf, aber ohne Schein nach außen (der Knopf leuchtet nicht mehr in die Seite)
if 'knopf' not in OHNE:
    neu += '.primary,#lsheet .primary{box-shadow:inset 0 1px 0 rgba(255,255,255,.3),inset 0 0 0 .5px rgba(255,255,255,.14)}\n'; zaehl['Hauptknopf ohne Schein'] += 1
css += neu

# ---- Zahlenschrift: Komma und Punkt halb so breit, Ziffern bleiben gleich breit (Spalten stehen weiter untereinander)
if 'komma' not in OHNE:
    from fontTools.ttLib import TTFont
    m = re.search(r'(@font-face\{font-family:"Track Mono";[^}]*?base64,)([A-Za-z0-9+/=]+)(\))', css); assert m
    f = TTFont(io.BytesIO(base64.b64decode(m.group(2)))); hm = f['hmtx']; gl = f['glyf'] if 'glyf' in f else None
    for name in ('comma', 'period'):
        w, lsb = hm[name]; nw = int(w * .56); ver = (w - nw) // 2
        if gl is not None:
            g = gl[name]; g.coordinates.translate((-ver, 0)); g.recalcBounds(gl) if hasattr(g, 'recalcBounds') else None
        hm[name] = (nw, lsb - ver); zaehl['Zahlenschrift: %s %d → %d' % (name, w, nw)] += 1
        if gl is not None:      # Doppelpunkt und Strichpunkt sind aus Punkt und Komma gebaut: dort wieder zurückschieben, sonst rutscht „5:28“ nach links (Fund 17.12.)
            for z in ('colon', 'semicolon'):
                for c in (gl[z].components if gl[z].isComposite() else []):
                    if c.glyphName == name: c.x += ver
    aus = io.BytesIO(); f.flavor = 'woff2'; f.save(aus)
    css = css[:m.start(2)] + base64.b64encode(aus.getvalue()).decode() + css[m.end(2):]

os.makedirs(ZIEL, exist_ok=True); open(os.path.join(ZIEL, 'index.html'), 'w', encoding='utf-8').write(h[:a] + css + h[b:])
for k, n in sorted(zaehl.items()): print('%4d  %s' % (n, k))
