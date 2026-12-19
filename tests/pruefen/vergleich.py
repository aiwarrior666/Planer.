# Vorher/Nachher über alle Zustände des Durchgangs: findet jede Stelle, an der sich das Bild geändert hat, fasst gleiche Stellen zusammen und legt je Art einen Ausschnitt (alt | neu) auf Bögen.
# python3 tests/pruefen/vergleich.py <alt-ordner> <neu-ordner> <aus-ordner> <cfg> [<cfg> …]
#   alt/neu: je der Ordner „bilder“ eines Laufs von lauf.js (messen) am alten und am neuen Stand, mit denselben Zustandsdateien; cfg z. B. dunkel-390-gewicht.
#   Ergebnis im aus-Ordner: arten.json und bogen-NN.png. Jeden Bogen ansehen: Was dort steht und nicht gewollt ist, ist ein Fund.
import sys, os, json, hashlib
import numpy as np
from PIL import Image, ImageDraw
ALT, NEU, AUS = [os.path.join(os.path.abspath(p), '') for p in sys.argv[1:4]]; os.makedirs(AUS, exist_ok=True)
Z = 6   # Zellgröße beim Zusammenfassen
def stellen(a, b):
    d = np.abs(a.astype(int) - b.astype(int)).max(axis=2) > 5
    H, W = d.shape; h, w = H // Z + 1, W // Z + 1
    g = np.zeros((h, w), bool)
    ys, xs = np.nonzero(d); g[ys // Z, xs // Z] = True
    # benachbarte Zellen (auch über eine Lücke von einer Zelle) zu Stellen verbinden
    seen = np.zeros_like(g); out = []
    for y0, x0 in zip(*np.nonzero(g)):
        if seen[y0, x0]: continue
        st = [(y0, x0)]; seen[y0, x0] = True; box = [x0, y0, x0, y0]
        while st:
            y, x = st.pop(); box = [min(box[0], x), min(box[1], y), max(box[2], x), max(box[3], y)]
            for dy in (-2, -1, 0, 1, 2):
                for dx in (-2, -1, 0, 1, 2):
                    yy, xx = y + dy, x + dx
                    if 0 <= yy < h and 0 <= xx < w and g[yy, xx] and not seen[yy, xx]: seen[yy, xx] = True; st.append((yy, xx))
        out.append((box[0] * Z, box[1] * Z, min(W, (box[2] + 1) * Z), min(H, (box[3] + 1) * Z)))
    return out
arten = {}; ohne = 0; fehlt = []; gesamt = 0
for cfg in sys.argv[4:]:
    for f in sorted(os.listdir(NEU + cfg)):
        if not f.endswith('.png'): continue
        if not os.path.exists(ALT + cfg + '/' + f): fehlt.append(cfg + '/' + f); continue
        a = np.asarray(Image.open(ALT + cfg + '/' + f).convert('RGB')); b = np.asarray(Image.open(NEU + cfg + '/' + f).convert('RGB')); gesamt += 1
        if a.shape != b.shape: fehlt.append(cfg + '/' + f + ' (Größe)'); continue
        s = stellen(a, b)
        if not s: ohne += 1
        for (x0, y0, x1, y1) in s:
            teil = b[y0:y1, x0:x1]
            key = (x1 - x0, y1 - y0, hashlib.md5(np.asarray(Image.fromarray(teil).resize((16, 16))).tobytes() // 1 if False else (np.asarray(Image.fromarray(teil).convert('L').resize((12, 12))) // 24).tobytes()).hexdigest()[:8])
            e = arten.setdefault(key, {'n': 0, 'bsp': (cfg, f, x0, y0, x1, y1), 'wo': set()}); e['n'] += 1; e['wo'].add(cfg.split('-')[-1] + '/' + f[:3])
print(gesamt, 'Bilder verglichen,', ohne, 'ohne jeden Unterschied,', len(arten), 'Arten von Stellen;', 'ohne Gegenstück:', len(fehlt))
L = sorted(arten.items(), key=lambda kv: -kv[1]['n'])
json.dump([{'gr': [int(q) for q in k[:2]], 'n': v['n'], 'bsp': [v['bsp'][0], v['bsp'][1]] + [int(q) for q in v['bsp'][2:]], 'wo': sorted(v['wo'])[:6]} for k, v in L], open(AUS + 'arten.json', 'w'), ensure_ascii=False, indent=0)
# Bögen: je Art alt | neu, doppelt groß, mit 12 px Umgebung
kacheln = []
for i, (k, v) in enumerate(L):
    cfg, f, x0, y0, x1, y1 = v['bsp']; a = Image.open(ALT + cfg + '/' + f).convert('RGB'); b = Image.open(NEU + cfg + '/' + f).convert('RGB')
    R = 14; box = (max(0, x0 - R), max(0, y0 - R), min(a.width, x1 + R), min(a.height, y1 + R)); w, h = box[2] - box[0], box[3] - box[1]
    z = 2 if w <= 200 else 1
    t = Image.new('RGB', (w * z * 2 + 6, h * z + 16), (90, 0, 0)); t.paste(a.crop(box).resize((w * z, h * z), Image.LANCZOS), (0, 16)); t.paste(b.crop(box).resize((w * z, h * z), Image.LANCZOS), (w * z + 6, 16))
    ImageDraw.Draw(t).text((2, 2), '#%d  x%d  %s/%s' % (i, v['n'], cfg.split('-')[-1], f[:5]), fill=(255, 255, 255)); kacheln.append(t)
# auf Bögen von 1600 Breite setzen
bogen = []; x = y = zh = 0; B = Image.new('RGB', (1600, 1700), (20, 20, 20)); nr = 0
for t in kacheln:
    if t.width > 1600: t = t.resize((1600, int(t.height * 1600 / t.width)))
    if x + t.width > 1600: x = 0; y += zh + 8; zh = 0
    if y + t.height > 1700: B.crop((0, 0, 1600, y)).save(AUS + 'bogen-%02d.png' % nr); nr += 1; B = Image.new('RGB', (1600, 1700), (20, 20, 20)); x = y = zh = 0
    B.paste(t, (x, y)); x += t.width + 8; zh = max(zh, t.height)
B.crop((0, 0, 1600, y + zh)).save(AUS + 'bogen-%02d.png' % nr); print(nr + 1, 'Bögen')
