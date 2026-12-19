# Tafeln 17–19: links „Heute“, daneben A, B, C; Buchstaben groß über jeder Spalte. Nur Beispieldaten.
# python3 tafel.py <nr> <kurz S|V|F> <titel> <modus> <foto:y0:y1> [<foto:y0:y1> …]
import sys
from PIL import Image, ImageDraw, ImageFont
nr, kurz, titel, M = sys.argv[1:5]; teile = [t.split(':') for t in sys.argv[5:]]
D = '/tmp/claude-0/s/905674329350/scratchpad/t17/'; AUS = '/tmp/claude-0/s/905674329350/scratchpad/bild/'
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
gross, klein = ImageFont.truetype(F, 120), ImageFont.truetype(F, 44)
dunkel = M == 'dunkel'
bg, ink, mut = ((10, 10, 12), (245, 245, 247), (140, 140, 148)) if dunkel else ((228, 231, 240), (20, 22, 30), (100, 104, 116))
sp = [('jetzt', 'Heute')] + [(kurz + '-' + b, b) for b in 'ABC']
W, L, KOPF = 1170, 50, 260
hoehen = [(int(y1) - int(y0)) * 3 for _, y0, y1 in teile]
t = Image.new('RGB', (len(sp) * (W + L) + L, KOPF + sum(hoehen) + 30 * len(teile) + 20), bg); z = ImageDraw.Draw(t)
z.text((L, 24), 'Tafel ' + nr + ' · ' + titel, font=klein, fill=mut)
for k, (ordner, name) in enumerate(sp):
    x = L + k * (W + L)
    f = gross if k else ImageFont.truetype(F, 84)
    z.text((x + W // 2 - z.textlength(name, font=f) // 2, 100 if k else 126), name, font=f, fill=ink if k else mut)
    y = KOPF
    for (foto, y0, y1), h in zip(teile, hoehen):
        b = Image.open(f'{D}f-{ordner}-{M}-{foto}.png').convert('RGB').crop((0, int(y0) * 3, W, int(y1) * 3))
        t.paste(b, (x, y)); y += h + 30
t = t.resize((t.width // 2, t.height // 2), Image.LANCZOS)
p = f'{AUS}TAFEL-{nr}-{M}.png'; t.save(p); print(p, t.size)
