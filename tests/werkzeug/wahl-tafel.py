# Tafel: links „Heute“, daneben A, B, C; Buchstaben groß über jeder Spalte. Nur Beispieldaten.
# AUS=<arbeitsordner mit den Fotos> python3 tests/werkzeug/wahl-tafel.py <modus> <aus.png> <titel> <foto:y0:y1> …
import sys, os
from PIL import Image, ImageDraw, ImageFont
M, AUS, titel = sys.argv[1:4]; teile = [t.split(':') for t in sys.argv[4:]]
D = os.environ.get('AUS', '.') + '/'
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
gross, klein = ImageFont.truetype(F, 120), ImageFont.truetype(F, 44)
dunkel = M == 'dunkel'
bg, ink, mut = ((10, 10, 12), (245, 245, 247), (140, 140, 148)) if dunkel else ((228, 231, 240), (20, 22, 30), (100, 104, 116))
sp = [('heute', 'Heute'), ('A', 'A'), ('B', 'B'), ('C', 'C')]
W, L, KOPF = 1170, 50, 260
hoehen = [(int(y1) - int(y0)) * 3 for _, y0, y1 in teile]
t = Image.new('RGB', (len(sp) * (W + L) + L, KOPF + sum(hoehen) + 30 * len(teile) + 20), bg); z = ImageDraw.Draw(t)
z.text((L, 24), titel, font=klein, fill=mut)
for k, (v, name) in enumerate(sp):
    x = L + k * (W + L)
    f = gross if k else ImageFont.truetype(F, 84)
    z.text((x + W // 2 - z.textlength(name, font=f) // 2, 100 if k else 126), name, font=f, fill=ink if k else mut)
    y = KOPF
    for (foto, y0, y1), h in zip(teile, hoehen):
        b = Image.open(f'{D}f-{v}-{M}-{foto}.png').convert('RGB').crop((0, int(y0) * 3, W, int(y1) * 3))
        t.paste(b, (x, y)); y += h + 30
t = t.resize((t.width // 2, t.height // 2), Image.LANCZOS)
t.save(AUS); print(AUS, t.size)
