# Tafeln „Vorher | Nachher“ (17.12.) aus den Fotos von vorher-nachher.js.
# python3 tests/werkzeug/vorher-nachher.py <ordner mit den Fotos> <ordner für die Tafeln> <texte.json>
# texte.json: [[schlüssel, titel, [zeile, …]], …]; je Eintrag eine Tafel VN-<nr>-<schlüssel>.png. Geänderte Stellen bekommen rechts am Rand einen kleinen Strich.
import sys, json, os
import numpy as np
from PIL import Image, ImageDraw, ImageFont
EIN, AUS, TEXTE = sys.argv[1].rstrip('/') + '/', sys.argv[2].rstrip('/') + '/', json.load(open(sys.argv[3])); os.makedirs(AUS, exist_ok=True)
F = '/usr/share/fonts/opentype/inter/Inter-'; fett = lambda g: ImageFont.truetype(F + 'Bold.otf', g); normal = lambda g: ImageFont.truetype(F + 'Regular.otf', g)
BG, INK, LEISE, BLAU = (10, 10, 11), (245, 245, 247), (161, 161, 166), (96, 165, 250)
for nr, (key, titel, zeilen) in enumerate(TEXTE, 1):
    a, b = Image.open(EIN + 'vorher-' + key + '.png').convert('RGB'), Image.open(EIN + 'nachher-' + key + '.png').convert('RGB')
    w, h = a.size; L, M, KOPF = 40, 56, 250; FUSS = 70 + 62 * len(zeilen) + 40
    t = Image.new('RGB', (2 * w + 2 * L + M, KOPF + h + FUSS), BG); d = ImageDraw.Draw(t)
    d.text((L, 36), titel, font=fett(60), fill=INK)
    for i, (name, bild) in enumerate((('VORHER', a), ('NACHHER', b))):
        x = L + i * (w + M); d.text((x, 138), name, font=fett(76), fill=LEISE if i == 0 else BLAU)
        t.paste(bild, (x, KOPF)); d.rounded_rectangle((x - 2, KOPF - 2, x + w + 1, KOPF + h + 1), radius=6, outline=(60, 60, 64), width=2)
    # geänderte Zeilen als Strich zwischen den Bildern
    da = np.abs(np.asarray(a).astype(int) - np.asarray(b).astype(int)).max(axis=2) > 28; zl = da.sum(axis=1) > 6; y = 0
    while y < h:
        if zl[y]:
            e = y
            while e < h and (zl[e] or zl[e:e + 14].any()): e += 1
            d.rounded_rectangle((L + w + M // 2 - 5, KOPF + y, L + w + M // 2 + 5, KOPF + max(e, y + 8)), radius=5, fill=BLAU); y = e
        else: y += 1
    for i, z in enumerate(zeilen): d.text((L, KOPF + h + 52 + 62 * i), '•  ' + z, font=normal(44), fill=INK)
    t.save(AUS + 'VN-%d-%s.png' % (nr, key)); print(AUS + 'VN-%d-%s.png' % (nr, key), t.size)
