"""Kizuna Rush: ícone da Armadura de Bambu, feito a partir do omamori do Vigor.

Uso: python3 tools/icones/bambu.py assets/sprites/habilidades/vigor.png assets/sprites/habilidades/bambu.png
"""
import colorsys, sys
from PIL import Image, ImageDraw, ImageFilter
src = sys.argv[1]; out = sys.argv[2]
a = Image.open(src).convert('RGBA')
px = a.load()
W, H = a.size
# 1) apaga o coração: pinta a caixa do emblema com a cor do pano ao lado
cloth = px[50, 66]
for y in range(50, 82):
    for x in range(48, 82):
        r, g, b, al = px[x, y]
        if al > 0 and (min(r, g, b) > 120 or (g > r and g > b)):
            px[x, y] = cloth
# 2) troca o verde do pano por verde-bambu (mais amarelado)
for y in range(H):
    for x in range(W):
        r, g, b, al = px[x, y]
        if al == 0:
            continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if 0.22 < h < 0.5 and s > 0.08:
            h = 0.19
            s = min(1, s * 1.05)
            nr, ng, nb = colorsys.hls_to_rgb(h, l, s)
            px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), al)
# 3) emblema: três colmos de bambu com nós e uma folha, em creme brilhante
S = 4
em = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
d = ImageDraw.Draw(em)
cream = (250, 244, 214, 255)
cx, cy = 65 * S, 65 * S
for dx, top, bot in ((-8, -12, 12), (0, -15, 13), (8, -10, 12)):
    x0 = cx + dx * S - 2.2 * S
    x1 = cx + dx * S + 2.2 * S
    d.rounded_rectangle((x0, cy + top * S, x1, cy + bot * S), radius=1.5 * S, fill=cream)
    for k in range(top + 6, bot - 2, 7):
        d.rectangle((x0 - 0.7 * S, cy + k * S - 0.5 * S, x1 + 0.7 * S, cy + k * S + 0.5 * S), fill=(214, 200, 140, 255))
d.polygon([(cx + 2 * S, cy - 6 * S), (cx + 13 * S, cy - 13 * S), (cx + 6 * S, cy - 4 * S)], fill=cream)
em = em.rotate(-7, resample=Image.BICUBIC, center=(cx, cy)).resize((W, H), Image.LANCZOS)
glow = em.copy().filter(ImageFilter.GaussianBlur(2.2))
gp = glow.load()
for y in range(H):
    for x in range(W):
        r, g, b, al = gp[x, y]
        gp[x, y] = (255, 236, 150, int(al * 0.55))
a.alpha_composite(glow)
a.alpha_composite(em)
a.save(out)
