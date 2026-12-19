# Lupe-Tafel (17.12.): vergrößerte Ausschnitte „Vorher | Nachher“ aus den Fotos von vorher-nachher.js, für Änderungen, die auf der ganzen Seite kaum auffallen.
# python3 tests/werkzeug/lupe.py <ordner mit den Fotos> <bild.png> <lupe.json> [titel]
# lupe.json: [[schlüssel, x, y, breite, höhe, überschrift, satz], …]; Maße in CSS-Pixeln der Seite (390 breit), die Fotos haben Schärfe 2.
import sys, json
import numpy as np
from PIL import Image, ImageDraw, ImageFont
EIN, AUS, L = sys.argv[1].rstrip('/') + '/', sys.argv[2], json.load(open(sys.argv[3])); TITEL = sys.argv[4] if len(sys.argv) > 4 else 'Unter der Lupe'
F = '/usr/share/fonts/opentype/inter/Inter-'; fett = lambda g: ImageFont.truetype(F + 'Bold.otf', g); normal = lambda g: ImageFont.truetype(F + 'Regular.otf', g)
BG, INK, LEISE, BLAU = (10, 10, 11), (245, 245, 247), (161, 161, 166), (96, 165, 250)
RAND, MITTE, BREIT, S = 40, 56, 780, 2
teile = []
for key, x, y, w, h, kopf, satz in L:
    paar = [Image.open(EIN + n + '-' + key + '.png').convert('RGB').crop((x * S, y * S, (x + w) * S, (y + h) * S)) for n in ('vorher', 'nachher')]
    f = BREIT / (w * S); paar = [p.resize((BREIT, round(h * S * f)), Image.LANCZOS) for p in paar]
    anders = (np.abs(np.asarray(paar[0]).astype(int) - np.asarray(paar[1]).astype(int)).max(axis=2) > 28).mean() * 100
    print('%-12s %-28s %.1f-fach, %.1f %% anders' % (key, kopf, f * S, anders)); teile.append((paar, kopf, satz))
H = 250 + sum(70 + p[0].height + 78 + 50 for p, _, _ in teile) + 20
t = Image.new('RGB', (2 * BREIT + 2 * RAND + MITTE, H), BG); d = ImageDraw.Draw(t)
d.text((RAND, 36), TITEL, font=fett(60), fill=INK)
for i, name in enumerate(('VORHER', 'NACHHER')): d.text((RAND + i * (BREIT + MITTE), 138), name, font=fett(76), fill=LEISE if i == 0 else BLAU)
y = 250
for paar, kopf, satz in teile:
    d.text((RAND, y), kopf, font=fett(44), fill=INK); y += 70
    for i, p in enumerate(paar):
        x = RAND + i * (BREIT + MITTE); t.paste(p, (x, y)); d.rounded_rectangle((x - 2, y - 2, x + BREIT + 1, y + p.height + 1), radius=6, outline=(60, 60, 64), width=2)
    y += paar[0].height + 22; d.text((RAND, y), satz, font=normal(40), fill=LEISE); y += 56 + 50
t.save(AUS); print(AUS, t.size)
