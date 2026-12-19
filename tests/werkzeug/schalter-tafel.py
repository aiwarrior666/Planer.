# Tafel 20: jeder Schalter je Bereich als Zeile; links „Heute“, daneben A, B, C. python3 tafel2.py <modus>
import sys, json
from PIL import Image, ImageDraw, ImageFont
M = sys.argv[1]; D = '/tmp/claude-0/s/905674329350/scratchpad/t17/s2/'; AUS = '/tmp/claude-0/s/905674329350/scratchpad/bild/'
F = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
gross, klein, mini = ImageFont.truetype(F, 120), ImageFont.truetype(F, 44), ImageFont.truetype(F, 40)
dunkel = M == 'dunkel'
bg, ink, mut = ((10, 10, 12), (245, 245, 247), (150, 150, 158)) if dunkel else ((228, 231, 240), (20, 22, 30), (90, 94, 106))
zeilen = [z for z in json.load(open(D + 'liste-jetzt.json')) if z[0] != 'training-cardio-0']
sp = [('jetzt', 'Heute'), ('S-A', 'A'), ('S-B', 'B'), ('S-C', 'C')]
W, H, L, KOPF, BAND = 1170, 570, 50, 260, 86
t = Image.new('RGB', (len(sp) * (W + L) + L, KOPF + len(zeilen) * (H + BAND) + 30), bg); z = ImageDraw.Draw(t)
z.text((L, 24), 'Tafel 20 · Schalter in jedem Bereich (' + M + ')', font=klein, fill=mut)
for k, (ordner, name) in enumerate(sp):
    x = L + k * (W + L); f = gross if k else ImageFont.truetype(F, 84)
    z.text((x + W // 2 - z.textlength(name, font=f) // 2, 100 if k else 126), name, font=f, fill=ink if k else mut)
    for i, (key, titel) in enumerate(zeilen):
        y = KOPF + i * (H + BAND)
        if not k: z.text((L, y + 22), titel, font=mini, fill=mut)
        t.paste(Image.open(f'{D}{ordner}-{M}-{key}.png').convert('RGB'), (x, y + BAND))
t = t.resize((t.width // 2, t.height // 2), Image.LANCZOS)
p = f'{AUS}TAFEL-20-{M}.png'; t.save(p); print(p, t.size)
