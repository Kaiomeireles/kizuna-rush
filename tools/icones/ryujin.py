"""Kizuna Rush: ícone da Corrente de Ryūjin, feito a partir da Kusarigama.

A lâmina vira jade, a corrente e o peso ficam dourados e um brilho verde envolve tudo,
no mesmo espírito das outras evoluções (arma de origem com acentos dourados e luz).

Uso: python3 tools/icones/ryujin.py assets/sprites/armas/kusarigama.png assets/sprites/armas/ryujin.png
"""
import colorsys
import sys

from PIL import Image, ImageFilter

src, out = sys.argv[1], sys.argv[2]
a = Image.open(src).convert('RGBA')
px = a.load()
W, H = a.size
for y in range(H):
    for x in range(W):
        r, g, b, al = px[x, y]
        if al == 0:
            continue
        h, l, s = colorsys.rgb_to_hls(r / 255, g / 255, b / 255)
        if y < H * 0.55 and l > 0.45 and s < 0.6:  # lâmina clara, em cima: jade
            nr, ng, nb = colorsys.hls_to_rgb(0.42, min(0.85, l * 0.92), 0.6)
        elif y >= H * 0.55 and x > W * 0.25 and s < 0.4:  # corrente e peso, embaixo: dourado
            nr, ng, nb = colorsys.hls_to_rgb(0.12, min(0.75, l * 1.25 + 0.12), 0.7)
        else:
            continue
        px[x, y] = (round(nr * 255), round(ng * 255), round(nb * 255), al)
glow = a.copy().filter(ImageFilter.GaussianBlur(5))
gp = glow.load()
for y in range(H):
    for x in range(W):
        gp[x, y] = (110, 255, 190, int(gp[x, y][3] * 0.6))
base = Image.new('RGBA', (W, H), (0, 0, 0, 0))
base.alpha_composite(glow)
base.alpha_composite(a)
base.save(out)
