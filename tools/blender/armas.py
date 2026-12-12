"""Kizuna Rush: modela e renderiza as armas.

Dois tipos de arquivo, os dois com a mesma luz e contorno dos personagens (herois.py):
  - ícones:    vista 3/4 de cada arma e evolução, 128x128 (cartas, pausa e enciclopédia)
  - projéteis: vista de cima, 64x64 (o que voa na tela: shuriken, ofuda, foice, kunai)

Uso (sem janela):
  blender -b -P tools/blender/armas.py -- icones saida      # todos os ícones
  blender -b -P tools/blender/armas.py -- projeteis saida   # todos os projéteis
  blender -b -P tools/blender/armas.py -- icone katana saida
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import herois as H  # noqa: E402
from herois import joint, mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi
TAU = PI * 2

STEEL = '#dfe6f2'
STEEL_DARK = '#8f9ab0'
GOLD = '#d4a73a'
WOOD = '#6b4528'
WOOD_LIGHT = '#b98a52'
RED = '#d63a2e'
PAPER = '#fff1d0'
DARK = '#23202e'


# ---------- Peças reutilizáveis ----------

def star(root, blades=4, length=0.9, width=0.2, thick=0.05, color=STEEL, rot0=0.0, z=0.0, rough=0.3, emit=0.0):
    """Estrela chata deitada no plano XY: cada ponta é uma pirâmide achatada com a base no centro."""
    m = mat(color, rough, emit)
    for i in range(blades):
        a = rot0 + i * TAU / blades
        sz = length / 2
        part('cone', root, (math.cos(a) * sz, math.sin(a) * sz, z), (thick, width, sz), m, rot=(0, PI / 2, a), smooth=False)


def ring_of(root, n, radius, size, color, emit, plane='xz', y=0.0, z=0.0, kind='cube'):
    """Anel feito de pecinhas, no plano XZ (de frente para a câmera) ou XY (deitado)."""
    m = mat(color, 0.5, emit)
    for i in range(n):
        a = i * TAU / n
        if plane == 'xz':
            part(kind, root, (math.cos(a) * radius, y, math.sin(a) * radius + z), size, m, rot=(0, -a, 0), smooth=False)
        else:
            part(kind, root, (math.cos(a) * radius, math.sin(a) * radius, z), size, m, rot=(0, 0, a), smooth=False)


def flame(root, loc, size, color, emit=0.9, face=False):
    """Chama de raposa: gota (esfera e ponta) brilhante."""
    x, y, z = loc
    m = mat(color, 0.4, emit)
    part('sphere', root, (x, y, z), (0.32 * size, 0.32 * size, 0.34 * size), m)
    part('cone', root, (x, y, z + 0.45 * size), (0.26 * size, 0.26 * size, 0.5 * size), m, rot=(0, 0.06, 0))
    if face:
        eye = mat(DARK, 0.5)
        for s in (-1, 1):
            part('sphere', root, (x + s * 0.1 * size, y - 0.28 * size, z + 0.03 * size), (0.045 * size, 0.03 * size, 0.07 * size), eye)


def bolt(root, x, z, size, rot, color='#ffe45a', emit=3.0):
    """Raio em zigue-zague de frente para a câmera."""
    m = mat(color, 0.4, emit)
    pts = [(0, 0.6), (-0.2, 0.15), (0.12, 0.12), (-0.1, -0.35), (0.04, -0.6)]
    for (x1, z1), (x2, z2) in zip(pts, pts[1:]):
        dx, dz = x2 - x1, z2 - z1
        ln = math.hypot(dx, dz)
        part('cube', root, (x + (x1 + x2) / 2 * size, 0.0, z + (z1 + z2) / 2 * size), (0.05 * size, 0.03, ln / 2 * size * 1.05), m,
             rot=(0, math.atan2(dx, dz) * -1 + rot, 0), smooth=False)


# ---------- Armas (ícones, vista 3/4) ----------

def shuriken(big=False):
    root = joint('root', None)
    root.rotation_euler = (PI / 2 - 0.45, 0, 0.35)
    star(root, 4, 1.7, 0.34, 0.07, STEEL)
    star(root, 4, 1.15, 0.2, 0.1, STEEL_DARK, rot0=PI / 4, z=0.015)
    part('cyl', root, (0, 0, 0), (0.2, 0.2, 0.11), mat(GOLD, 0.35), smooth=True)
    part('cyl', root, (0, 0, 0.0), (0.09, 0.09, 0.13), mat(DARK, 0.5))
    return root


def katana(glow=False):
    root = joint('root', None)
    root.rotation_euler = (0, 0.7, 0)
    blade = mat('#ffc15a' if glow else STEEL, 0.25, 0.7 if glow else 0.0)
    edge = mat('#fff0c0' if glow else '#ffffff', 0.15, 1.0 if glow else 0.0)
    part('cube', root, (0, 0, 0.62), (0.085, 0.03, 0.68), blade, smooth=False)  # lâmina
    part('cube', root, (0.07, -0.03, 0.62), (0.018, 0.012, 0.68), edge, smooth=False)  # fio
    part('cone', root, (0, 0, 1.36), (0.085, 0.03, 0.1), blade, smooth=False)  # ponta
    part('cyl', root, (0, 0, -0.02), (0.26, 0.26, 0.03), mat(GOLD, 0.35))  # tsuba
    part('cyl', root, (0, 0, -0.34), (0.07, 0.07, 0.3), mat(DARK, 0.6))  # cabo
    for z in (-0.22, -0.36, -0.5):  # fitas vermelhas
        part('cyl', root, (0, 0, z), (0.08, 0.08, 0.025), mat(RED, 0.6))
    part('sphere', root, (0, 0, -0.66), 0.085, mat(GOLD, 0.35))  # kashira
    if glow:
        sun = mat('#ff9a3c', 0.5, 0.6)
        part('cyl', root, (0.0, 0.3, 0.5), (0.55, 0.55, 0.015), sun, rot=(PI / 2, 0, 0))
        part('cyl', root, (0.0, 0.25, 0.5), (0.4, 0.4, 0.015), mat('#ffd36a', 0.5, 0.8), rot=(PI / 2, 0, 0))
    return root


def ofuda(grande=False):
    root = joint('root', None)
    root.rotation_euler = (0, 0.12, 0.1)
    paper = mat(PAPER, 0.8)
    red = mat(RED, 0.6, 0.15)
    part('cube', root, (0, 0, 0), (0.42, 0.025, 0.95), paper, smooth=False)
    part('cube', root, (0, -0.03, 0.78), (0.42, 0.01, 0.1), red, smooth=False)  # faixa de cima
    part('cube', root, (0, -0.03, 0.12), (0.035, 0.01, 0.5), red, smooth=False)  # traço central
    for z, w in ((0.35, 0.2), (0.12, 0.24), (-0.1, 0.18)):
        part('cube', root, (0, -0.03, z), (w, 0.01, 0.025), red, smooth=False)
    part('cyl', root, (0, -0.03, -0.55), (0.14, 0.14, 0.006), red, rot=(PI / 2, 0, 0))  # carimbo
    if grande:
        paper_glow = mat('#e4d4ff', 0.7, 0.35)
        part('cube', root, (0, 0.001, 0), (0.42, 0.024, 0.95), paper_glow, smooth=False)
        ring_of(root, 30, 1.05, 0.035, '#b99bff', 2.2, 'xz', y=0.25)
        ring_of(root, 22, 0.8, 0.03, '#d9c7ff', 2.0, 'xz', y=0.25)
    return root


def kitsunebi():
    root = joint('root', None)
    flame(root, (0, 0, -0.35), 1.7, '#78c8ff', face=True)
    flame(root, (-0.62, 0.05, -0.45), 0.7, '#a8e0ff')
    flame(root, (0.62, 0.05, -0.4), 0.6, '#a8e0ff')
    return root


def novechamas():
    root = joint('root', None)
    flame(root, (0, 0, -0.3), 1.5, '#c58bff', face=True)
    for i in range(8):
        a = i * TAU / 8 + 0.2
        flame(root, (math.cos(a) * 0.95, 0.0, math.sin(a) * 0.85 - 0.2), 0.5, '#e0b8ff' if i % 2 else '#ff9ad0')
    return root


def taiko(raijin=False):
    root = joint('root', None)
    root.rotation_euler = (-0.12, 0, 0)
    body = mat('#2d3a6b' if raijin else '#a8402e', 0.55)
    skin = mat('#bfe0ff' if raijin else '#f3e4c0', 0.7, 0.5 if raijin else 0.0)
    gold = mat(GOLD, 0.35)
    part('cyl', root, (0, 0, 0), (0.82, 0.82, 0.5), body)
    part('cyl', root, (0, 0, 0.52), (0.86, 0.86, 0.07), gold)  # aro de cima
    part('cyl', root, (0, 0, 0.58), (0.76, 0.76, 0.012), skin)  # pele
    part('cyl', root, (0, 0, -0.52), (0.86, 0.86, 0.07), gold)
    for i in range(14):  # tachas
        a = i * TAU / 14
        part('sphere', root, (math.cos(a) * 0.84, math.sin(a) * 0.84 - 0.0, 0.3), 0.045, gold)
    if raijin:
        part('cyl', root, (0, 0, 0.6), (0.44, 0.44, 0.01), mat('#ffe45a', 0.4, 1.5))
    else:
        part('cyl', root, (0, 0, 0.6), (0.4, 0.4, 0.01), mat(RED, 0.6))  # tomoe simples
    wood = mat(WOOD_LIGHT, 0.6)
    for s in (-1, 1):  # baquetas
        part('cyl', root, (0.1 * s, 0.25, 0.85), (0.045, 0.045, 0.75), wood, rot=(0.9, s * 0.5, 0))
    if raijin:
        bolt(root, -1.05, 0.3, 0.75, 0.25)
        bolt(root, 1.05, 0.2, 0.75, -0.25)
        bolt(root, 0.0, 1.3, 0.6, 0.0)
    return root


def kusarigama():
    root = joint('root', None)
    wood = mat(WOOD, 0.6)
    steel = mat(STEEL, 0.28)
    part('cyl', root, (-0.55, 0, 0.1), (0.09, 0.09, 0.85), wood)  # cabo
    for z in (-0.4, -0.2, 0.0):
        part('cyl', root, (-0.55, 0, z), (0.085, 0.085, 0.03), mat(DARK, 0.6))
    # lâmina curva: arco de segmentos
    cx, cz, r = -0.05, 0.85, 0.62
    n = 9
    for k in range(n):
        th = math.radians(150 - k * (150 + 10) / (n - 1))
        w = 0.13 - 0.1 * (k / (n - 1))
        part('cube', root, (cx + r * math.cos(th), 0, cz + r * math.sin(th)), (0.12, 0.04, w * 1.5), steel, rot=(0, PI / 2 - th, 0), smooth=False)
    # corrente com elos e peso na ponta
    links = 7
    for k in range(links):
        t = k / (links - 1)
        x = -0.55 + 1.35 * t
        z = -0.85 - 0.25 * math.sin(PI * t) + 0.4 * t
        part('sphere', root, (x, 0, z), (0.1, 0.04, 0.08), mat(STEEL_DARK, 0.4), rot=(0, (PI / 2 if k % 2 else 0), 0))
    part('sphere', root, (0.84, 0, -0.45), 0.2, mat('#3a3f52', 0.35))
    root.rotation_euler = (0, 0, 0)
    return root


def fuma():
    root = joint('root', None)
    root.rotation_euler = (PI / 2 - 0.45, 0, 0.35)
    star(root, 4, 1.9, 0.4, 0.07, '#7fa7ff', rough=0.25)
    star(root, 4, 1.9, 0.18, 0.1, '#e8f1ff', rot0=PI / 4, z=0.02)
    star(root, 4, 1.3, 0.3, 0.08, GOLD, rot0=PI / 4, z=-0.02, rough=0.3)
    part('cyl', root, (0, 0, 0), (0.24, 0.24, 0.12), mat(GOLD, 0.35))
    part('cyl', root, (0, 0, 0), (0.1, 0.1, 0.14), mat(DARK, 0.5))
    ring_of(root, 24, 1.12, 0.04, '#7be6ff', 1.2, 'xy', z=0.06, kind='sphere')  # vento girando
    return root


ICONS = {
    # id: (builder, pixels por unidade)
    'shuriken': (shuriken, 46),
    'katana': (katana, 58),
    'ofuda': (ofuda, 56),
    'kitsunebi': (kitsunebi, 60),
    'taiko': (taiko, 56),
    'kusarigama': (kusarigama, 52),
    'fuma': (fuma, 38),
    'aurora': (lambda: katana(glow=True), 56),
    'granselo': (lambda: ofuda(grande=True), 48),
    'novechamas': (novechamas, 52),
    'trovao': (lambda: taiko(raijin=True), 46),
}


# ---------- Projéteis (vista de cima) ----------

def p_shuriken():
    root = joint('root', None)
    star(root, 4, 1.5, 0.3, 0.06, '#aeb8cc')
    star(root, 4, 1.0, 0.18, 0.08, '#7e8aa3', rot0=PI / 4, z=0.01)
    part('cyl', root, (0, 0, 0.02), (0.17, 0.17, 0.08), mat(GOLD, 0.35))
    part('cyl', root, (0, 0, 0.02), (0.07, 0.07, 0.1), mat(DARK, 0.5))
    return root


def p_fuma():
    root = joint('root', None)
    star(root, 4, 1.7, 0.36, 0.06, '#7fa7ff', rough=0.25)
    star(root, 4, 1.7, 0.16, 0.09, '#b8cdf5', rot0=PI / 4, z=0.01)
    star(root, 4, 1.1, 0.26, 0.07, GOLD, rot0=PI / 4, z=-0.01)
    part('cyl', root, (0, 0, 0.02), (0.2, 0.2, 0.1), mat(GOLD, 0.35))
    part('cyl', root, (0, 0, 0.02), (0.08, 0.08, 0.12), mat(DARK, 0.5))
    return root


def p_ofuda(grande=False):
    root = joint('root', None)
    part('cube', root, (0, 0, 0), (0.42, 0.95, 0.025), mat('#cdb8f5' if grande else '#efdcae', 0.8, 0.15 if grande else 0.0), smooth=False)
    red = mat(RED, 0.6, 0.15)
    part('cube', root, (0, 0.78, 0.03), (0.42, 0.1, 0.01), red, smooth=False)
    part('cube', root, (0, 0.12, 0.03), (0.035, 0.5, 0.01), red, smooth=False)
    for y, w in ((0.35, 0.2), (0.12, 0.24), (-0.1, 0.18)):
        part('cube', root, (0, y, 0.03), (w, 0.025, 0.01), red, smooth=False)
    part('cyl', root, (0, -0.55, 0.03), (0.14, 0.14, 0.006), red)
    if grande:
        ring_of(root, 26, 1.0, 0.04, '#b99bff', 1.2, 'xy', z=-0.02)
    return root


def p_foice():
    """Lâmina curva da kusarigama, com a ponta para cima (+Y) e o cabo curto embaixo."""
    root = joint('root', None)
    steel = mat('#aeb8cc', 0.28)
    n = 10
    cx, cy, r = -0.05, -0.1, 0.5
    for k in range(n):
        th = math.radians(-40 + k * 150 / (n - 1))
        w = 0.15 - 0.12 * (k / (n - 1))
        part('cube', root, (cx + r * math.cos(th), cy + r * math.sin(th), 0), (0.12, w, 0.04), steel, rot=(0, 0, th + PI / 2), smooth=False)
    part('cyl', root, (0.34, -0.85, 0), (0.07, 0.4, 0.05), mat(WOOD, 0.6), rot=(0, 0, 0))
    return root


def p_kunai():
    """Kunai com a ponta para cima (+Y): lâmina em folha, cabo enrolado e anel."""
    root = joint('root', None)
    steel = mat('#aeb8cc', 0.25)
    part('cone', root, (0, 0.28, 0), (0.17, 0.045, 0.62), steel, rot=(-PI / 2, 0, 0), smooth=False)
    part('cone', root, (0, -0.17, 0), (0.12, 0.04, 0.12), steel, rot=(PI / 2, 0, 0), smooth=False)
    part('cyl', root, (0, -0.55, 0), (0.06, 0.06, 0.3), mat(DARK, 0.6), rot=(PI / 2, 0, 0))
    for y in (-0.38, -0.5, -0.62, -0.74):
        part('cyl', root, (0, y, 0), (0.075, 0.075, 0.02), mat(RED, 0.6), rot=(PI / 2, 0, 0))
    for i in range(14):  # anel do pomo
        a = i * TAU / 14
        part('sphere', root, (math.cos(a) * 0.14, -0.9 + math.sin(a) * 0.14, 0), 0.035, mat(STEEL_DARK, 0.4))
    return root


PROJECTILES = {
    'shuriken': (p_shuriken, 38),
    'fuma': (p_fuma, 34),
    'ofuda': (p_ofuda, 32),
    'granselo': (lambda: p_ofuda(True), 30),
    'foice': (p_foice, 40),
    'kunai': (p_kunai, 44),
}


# ---------- Render ----------

def render_one(name, builder, ppu, outdir, frame, tilt, kind):
    os.makedirs(outdir, exist_ok=True)
    H.FRAME = frame
    H.CAM_TILT = tilt
    H.FEET_AT = 0.5
    H.PPU = ppu
    sc = H.setup_scene()
    builder()
    bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(outdir, f'{name}.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    what = ARGS[0]
    if what == 'icones':
        for n, (b, ppu) in ICONS.items():
            render_one(n, b, ppu, ARGS[1], 128, 35, 'icone')
    elif what == 'icone':
        b, ppu = ICONS[ARGS[1]]
        render_one(ARGS[1], b, ppu, ARGS[2], 128, 35, 'icone')
    elif what == 'projeteis':
        for n, (b, ppu) in PROJECTILES.items():
            render_one(n, b, ppu, ARGS[1], 64, 0, 'projetil')
    elif what == 'projetil':
        b, ppu = PROJECTILES[ARGS[1]]
        render_one(ARGS[1], b, ppu, ARGS[2], 64, 0, 'projetil')
