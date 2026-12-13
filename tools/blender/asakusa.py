"""Kizuna Rush: Neo-Tóquio · Asakusa, o mapa de neon do futuro, feito no Blender.

Uma arena de 80 x 60 unidades (2560 x 1920 px) à noite e na chuva: praça central com mandala de luz,
duas avenidas com neon, canal com pontes ao sul, telhados em volta, e obstáculos de rua
(postes, máquinas de venda, hovercars, barracas yatai, torres holográficas, painéis, lanternas e o portão do trovão).

Uso (sem janela):
  blender -b -P tools/blender/asakusa.py -- tudo
  blender -b -P tools/blender/asakusa.py -- chao
  blender -b -P tools/blender/asakusa.py -- props [nome ...]
  blender -b -P tools/blender/asakusa.py -- dados
  KIZUNA_PREVIEW=1 blender -b -P tools/blender/asakusa.py -- chao   # render pequeno para ver rápido
"""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mundo as M  # noqa: E402
from mundo import ROOT, TAU, PI, disc, ellipse, flat, joint, line, mat, part, polyline, ring_of, spill  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
W, H_ = 80, 60
HW, HH = W / 2, H_ / 2
ROOF = 6.0  # largura da faixa de telhados em volta
MARGIN = 200  # px de folga do herói até a borda da arena (fica nas ruas, longe dos telhados)

CYAN = '#37e6ff'
PINK = '#ff3fa8'
VIOLET = '#8a5cff'
AMBER = '#ffb347'
RED = '#ff3b30'
ASPHALT = '#0f0d24'

# Canal ao sul, com duas pontes.
CANAL_Y = -19.0
CANAL_H = 4.2
BRIDGES = (-22.0, 0.0, 22.0)
BRIDGE_W = 6.0

# (tipo, x, y, raio, extras)
def build_obstacles():
    ob = []
    # torres holográficas em volta da praça
    for sx in (-1, 1):
        for sy in (-1, 1):
            ob.append(('holotorre', sx * 10.6, sy * 10.6, 0.9))
    # portão do trovão, ao norte, com a avenida passando no meio
    ob.append(('portao', 0.0, 17.0, 0.0, {'solid': False, 'sr': 0}))
    ob.append(('portao', -3.3, 17.0, 0.8, {'draw': False}))
    ob.append(('portao', 3.3, 17.0, 0.8, {'draw': False}))
    for sx in (-1, 1):
        ob.append(('lanterna', sx * 8.2, 17.4, 0.7))
        ob.append(('lanterna', sx * 20.5, 12.0, 0.7))
        ob.append(('lanterna', sx * 25.0, -11.0, 0.7))
    # postes de luz nas duas avenidas
    for x in (-32, -26, -20, -14, 14, 20, 26, 32):
        ob.append(('poste', x, 5.9 if x > 0 else -5.9, 0.35))
    for y in (-12, 13, 20):
        ob.append(('poste', 5.9, y, 0.35))
        ob.append(('poste', -5.9, y, 0.35))
    # máquinas de venda nas calçadas
    for x, y in ((-24, 20.5), (-17, 20.5), (17, 20.5), (24, 20.5), (-33, 4), (-33, -9), (33, 4), (33, -9)):
        ob.append(('vending', x, y, 0.6))
    # barracas
    for x, y in ((-20, 11), (21, 11.5), (-23, -9), (24, -9.5), (17, -14)):
        ob.append(('yatai', x, y, 1.4))
    # hovercars estacionados
    for x, y in ((-19, -2.6), (-29, 2.6), (17, -2.6), (29, 2.6), (-9, -13.5), (9, 22.5)):
        ob.append(('hovercar', x, y, 1.3))
    # painéis de neon
    for x, y in ((-30, 17.5), (30, 17.5), (-31, -12.5), (31, -12.5)):
        ob.append(('painel', x, y, 1.2))
    # canal: colisão escondida, com as pontes livres
    x = -35.0
    while x <= 35.0:
        if all(abs(x - b) > BRIDGE_W / 2 + 1.0 for b in BRIDGES):
            ob.append(('canal', x, CANAL_Y, 1.9, {'draw': False}))
        x += 2.4
    return ob


OBSTACLES = build_obstacles()
SPILL = {  # cor, raio e deslocamento (dx, dy) da poça de luz de cada obstáculo
    'holotorre': (CYAN, 5.0, 0, 0),
    'poste': (CYAN, 3.4, 0, 0),
    'vending': ('#4aa8ff', 2.6, 0, -0.9),
    'hovercar': (PINK, 2.8, 0, -0.2),
    'yatai': ('#ff6a3c', 3.4, 0, -0.5),
    'painel': (PINK, 4.4, 0, -2.4),
    'lanterna': ('#ff4a3a', 3.6, 0, -0.3),
}


# ---------- Chão ----------

def ground():
    rnd = random.Random(2087)
    root = joint('root', None)
    flat(root, 'cube', (0, 0, -0.06), (HW + 1, HH + 1, 0.05), ASPHALT, 0.5)

    # manchas de asfalto molhado, para a chuva não parecer chapada
    for _ in range(70):
        x, y = rnd.uniform(-HW + ROOF, HW - ROOF), rnd.uniform(-HH + ROOF, HH - ROOF)
        ellipse(root, (x, y, 0.01), rnd.uniform(1.5, 5), rnd.uniform(0.8, 2.6), rnd.choice(['#14122e', '#181638', '#0c0b1f']), rot=rnd.uniform(0, PI))

    # avenidas: faixas, bordas de neon e faixas de pedestre
    for horizontal in (True, False):
        length = HW if horizontal else HH
        for sgn in (-1, 1):  # bordas de neon
            a = (-length, sgn * 5.2) if horizontal else (sgn * 5.2, -length)
            b = (length, sgn * 5.2) if horizontal else (sgn * 5.2, length)
            line(root, a, b, 0.16, CYAN if sgn > 0 else PINK, emit=2.6, z=0.07)
        n = int(length * 2 / 2.4)
        for k in range(n):  # faixa central tracejada
            t = -length + (k + 0.5) * 2.4
            a = (t - 0.6, 0) if horizontal else (0, t - 0.6)
            b = (t + 0.6, 0) if horizontal else (0, t + 0.6)
            line(root, a, b, 0.16, '#ffd23f', emit=1.6, z=0.07)
    for sgn in (-1, 1):  # faixas de pedestre nas entradas da praça
        for k in range(-4, 5):
            line(root, (sgn * 15.4, k * 1.1 - 0.0), (sgn * 15.4 + sgn * 2.0, k * 1.1), 0.5, '#d9d6ee', emit=0.25, z=0.06)
            line(root, (k * 1.1, sgn * 15.4), (k * 1.1, sgn * 15.4 + sgn * 2.0), 0.5, '#d9d6ee', emit=0.25, z=0.06)

    # praça central: pavimento, anéis e a mandala
    disc(root, (0, 0, 0.03), 14.2, '#1a1642', 0.45, 0.0)
    disc(root, (0, 0, 0.035), 12.6, '#211c52', 0.45, 0.0)
    for r, c, e in ((14.0, PINK, 3.2), (12.4, CYAN, 3.0), (7.4, VIOLET, 2.6), (3.6, CYAN, 2.8)):
        ring_of(root, int(r * 22), r, 0.09, c, e, z=0.08)
    for k in range(48):  # marcas de ré entre os anéis
        a = k * TAU / 48
        for r0, r1, c in ((12.6, 13.9, '#7a6cff'),):
            line(root, (math.cos(a) * r0, math.sin(a) * r0), (math.cos(a) * r1, math.sin(a) * r1), 0.07, c, emit=1.4, z=0.075)
    for k in range(8):  # oito raios de luz
        a = k * TAU / 8 + PI / 8
        line(root, (math.cos(a) * 3.8, math.sin(a) * 3.8), (math.cos(a) * 12.2, math.sin(a) * 12.2), 0.12, '#7a6cff' if k % 2 else CYAN, emit=2.2, z=0.08)
    for k in range(8):  # losangos nas pontas dos raios
        a = k * TAU / 8 + PI / 8
        ellipse(root, (math.cos(a) * 9.6, math.sin(a) * 9.6, 0.085), 0.7, 0.28, PINK if k % 2 else CYAN, emit=2.8, rot=a, height=0.012)
    for k in range(6):  # hexágono interno
        a0, a1 = k * TAU / 6, (k + 1) * TAU / 6
        line(root, (math.cos(a0) * 5.2, math.sin(a0) * 5.2), (math.cos(a1) * 5.2, math.sin(a1) * 5.2), 0.1, PINK, emit=2.6, z=0.08)
    disc(root, (0, 0, 0.09), 2.4, '#0a0820', 0.4)
    disc(root, (0, 0, 0.1), 1.9, CYAN, 0.3, 3.2)
    disc(root, (0, 0, 0.11), 1.1, '#e8fbff', 0.3, 4.0)
    spill(root, 0, 0, 9.0, CYAN, 0.45, z=0.2, power=2.2)
    spill(root, 0, 0, 14.5, VIOLET, 0.2, z=0.18, power=2.2)

    # canal, margens e pontes
    cy, ch = CANAL_Y, CANAL_H
    flat(root, 'cube', (0, cy, 0.0), (HW, ch / 2 + 0.9, 0.03), '#14122e', 0.6)  # margem de concreto
    flat(root, 'cube', (0, cy, 0.04), (HW, ch / 2, 0.03), '#0a3050', 0.2, 0.55)  # água
    flat(root, 'cube', (0, cy, 0.055), (HW, ch / 2 - 1.0, 0.02), '#0f5a8c', 0.2, 0.9)
    for _ in range(46):  # reflexos do neon na água
        x = rnd.uniform(-HW + ROOF, HW - ROOF)
        y = cy + rnd.uniform(-ch / 2 + 0.4, ch / 2 - 0.4)
        c = rnd.choice([CYAN, PINK, AMBER, VIOLET])
        line(root, (x - rnd.uniform(0.4, 1.3), y), (x + rnd.uniform(0.4, 1.3), y), 0.07, c, emit=2.4, z=0.07)
    for side in (-1, 1):  # neon na beira do canal
        line(root, (-HW + ROOF, cy + side * (ch / 2 + 0.55)), (HW - ROOF, cy + side * (ch / 2 + 0.55)), 0.1, CYAN if side > 0 else PINK, emit=2.4, z=0.08)
    for bx in BRIDGES:
        flat(root, 'cube', (bx, cy, 0.12), (BRIDGE_W / 2, ch / 2 + 1.3, 0.05), '#241f55', 0.5)
        for k in range(8):
            line(root, (bx - BRIDGE_W / 2, cy - ch / 2 - 0.9 + k * 0.76), (bx + BRIDGE_W / 2, cy - ch / 2 - 0.9 + k * 0.76), 0.06, '#3a3470', z=0.17)
        for s in (-1, 1):
            line(root, (bx + s * BRIDGE_W / 2, cy - ch / 2 - 1.3), (bx + s * BRIDGE_W / 2, cy + ch / 2 + 1.3), 0.14, PINK, emit=2.8, z=0.2)
        spill(root, bx, cy, 6.0, PINK, 0.3, z=0.22, power=2.2)
    spill(root, 0, cy, 30, '#0f9fd8', 0.28, z=0.12, scale_y=0.25)

    # calçadas e lojas na beira, com neon de vitrine
    sw = 2.2
    inner_w, inner_h = HW - ROOF, HH - ROOF
    for sgn in (-1, 1):
        flat(root, 'cube', (0, sgn * (inner_h - sw / 2), 0.02), (inner_w, sw / 2, 0.03), '#201c48', 0.6)
        flat(root, 'cube', (sgn * (inner_w - sw / 2), 0, 0.02), (sw / 2, inner_h, 0.03), '#201c48', 0.6)
    x = -inner_w + 1.0
    while x < inner_w - 1.5:  # vitrines ao norte e ao sul
        w = rnd.uniform(3.0, 6.0)
        c = rnd.choice([CYAN, PINK, AMBER, VIOLET, '#3dff9c'])
        for ys in (inner_h - 0.25, -inner_h + 0.25):
            if ys < 0 and any(abs(x + w / 2 - b) < BRIDGE_W for b in BRIDGES) and False:
                continue
            line(root, (x, ys), (x + w, ys), 0.2, c, emit=3.0, z=0.08)
            spill(root, x + w / 2, ys + (-1.2 if ys > 0 else 1.2), w * 0.7, c, 0.28, z=0.25, scale_y=0.45)
        x += w + rnd.uniform(0.6, 1.8)

    # telhados em volta: blocos de prédios com antenas e luzes
    def building(x0, x1, y0, y1):
        w, h = x1 - x0, y1 - y0
        cx, cy2 = (x0 + x1) / 2, (y0 + y1) / 2
        tone = rnd.choice(['#17163a', '#1d1b44', '#131230'])
        flat(root, 'cube', (cx, cy2, 0.5), (w / 2, h / 2, 0.45), tone, 0.8)
        flat(root, 'cube', (cx, cy2, 0.97), (w / 2 - 0.25, h / 2 - 0.25, 0.04), '#23205a', 0.7)
        for _ in range(int(w * h / 14)):  # unidades de ar-condicionado e painéis
            ax, ay = rnd.uniform(x0 + 0.8, x1 - 0.8), rnd.uniform(y0 + 0.8, y1 - 0.8)
            flat(root, 'cube', (ax, ay, 1.08), (rnd.uniform(0.25, 0.7), rnd.uniform(0.25, 0.6), 0.1), rnd.choice(['#2e2a66', '#3a3578', '#1a1745']), 0.7)
        edge_c = rnd.choice([CYAN, PINK, VIOLET])
        polyline(root, [(x0 + 0.15, y0 + 0.15), (x1 - 0.15, y0 + 0.15), (x1 - 0.15, y1 - 0.15), (x0 + 0.15, y1 - 0.15)], 0.08, edge_c, emit=2.4, z=1.02, closed=True)
        for _ in range(rnd.randint(1, 3)):  # luzes de aviso das antenas
            ax, ay = rnd.uniform(x0 + 1, x1 - 1), rnd.uniform(y0 + 1, y1 - 1)
            disc(root, (ax, ay, 1.1), 0.16, RED, 0.3, 4.0, 0.03, 16)
        if rnd.random() < 0.3:  # heliponto
            disc(root, (cx, cy2, 1.03), min(w, h) * 0.32, '#232055', 0.6, 0.0, 0.01)
            ring_of(root, 40, min(w, h) * 0.3, 0.07, AMBER, 2.2, z=1.06, cx=cx, cy=cy2)
        return tone

    def row(y0, y1, horizontal=True, span=None):
        lo, hi = (-HW, HW) if span is None else span
        t = lo
        while t < hi - 1:
            ln = rnd.uniform(6, 14)
            t1 = min(hi, t + ln)
            gap = 1.1  # vielas entre prédios
            if horizontal:
                building(t + gap / 2, t1 - gap / 2, y0, y1)
            else:
                building(y0, y1, t + gap / 2, t1 - gap / 2)
            t = t1

    row(HH - ROOF, HH, True)
    row(-HH, -HH + ROOF, True)
    row(-HH + ROOF, HH - ROOF, False, span=(-HH + ROOF, HH - ROOF)) if False else None
    for sgn in (-1, 1):  # laterais
        t = -HH + ROOF
        while t < HH - ROOF - 1:
            ln = rnd.uniform(6, 12)
            t1 = min(HH - ROOF, t + ln)
            x0, x1 = (HW - ROOF, HW) if sgn > 0 else (-HW, -HW + ROOF)
            building(x0, x1, t + 0.55, t1 - 0.55)
            t = t1

    # poças de luz sob cada obstáculo iluminado
    for kind, x, y, r, *extra in OBSTACLES:
        if kind in SPILL:
            c, rad, dx, dy = SPILL[kind]
            spill(root, x + dx, y + dy, rad * 0.8, c, 0.26 if kind != 'holotorre' else 0.4, z=0.23 + rnd.random() * 0.01, power=2.4)
    spill(root, 0, 17, 8.0, '#ff4a3a', 0.28, z=0.21, power=2.4)  # portão do trovão

    # grafismos no chão: setas luminosas que levam à praça
    for sgn in (-1, 1):
        for k in range(3):
            d = 17 + k * 2.3
            for (a, b) in (((sgn * d, 0.9), (sgn * (d - 0.9), 0)), ((sgn * (d - 0.9), 0), (sgn * d, -0.9))):
                line(root, a, b, 0.18, AMBER, emit=2.4, z=0.075)
                line(root, (a[1], a[0]), (b[1], b[0]), 0.18, AMBER, emit=2.4, z=0.075) if False else None
    return root


# ---------- Obstáculos (vista 3/4) ----------

def glow(color, e=3.0, rough=0.4):
    return mat(color, rough, e)


def poste():
    root = joint('root', None)
    dark = mat('#15132c', 0.5)
    part('cyl', root, (0, 0, 0.1), (0.14, 0.14, 0.1), dark)
    part('cyl', root, (0, 0, 1.3), (0.06, 0.06, 1.3), dark)
    part('cube', root, (0.25, 0, 2.5), (0.3, 0.05, 0.05), dark, smooth=False)
    part('sphere', root, (0.5, 0, 2.43), (0.15, 0.15, 0.1), glow('#d8fbff', 4.0))
    part('cyl', root, (0, -0.07, 1.6), (0.11, 0.11, 0.02), glow(CYAN))  # anel de neon
    part('cyl', root, (0, -0.07, 1.25), (0.11, 0.11, 0.02), glow(PINK))
    part('cube', root, (0, -0.08, 1.95), (0.05, 0.015, 0.28), glow(CYAN, 2.5), smooth=False)  # letreiro vertical
    return root


def vending():
    root = joint('root', None)
    body = mat('#243b86', 0.45)
    part('cube', root, (0, 0, 0.75), (0.45, 0.35, 0.75), body, smooth=False)
    part('cube', root, (0, -0.36, 1.35), (0.45, 0.02, 0.08), glow(RED, 2.5), smooth=False)  # faixa vermelha do topo
    part('cube', root, (-0.05, -0.37, 0.85), (0.3, 0.012, 0.5), glow('#bfeaff', 1.6), smooth=False)  # vitrine
    colors = ['#ff3fa8', '#37e6ff', '#ffd23f', '#3dff9c', '#ff6a3c']
    for r in range(4):
        for c in range(4):
            part('cube', root, (-0.2 + c * 0.1, -0.385, 0.5 + r * 0.22), (0.035, 0.012, 0.07), glow(colors[(r + c) % 5], 1.2), smooth=False)
    part('cube', root, (0.34, -0.37, 0.8), (0.07, 0.012, 0.35), mat('#10102a', 0.5), smooth=False)  # painel de moedas
    part('cube', root, (0.34, -0.38, 0.95), (0.04, 0.012, 0.04), glow('#3dff9c', 2.5), smooth=False)
    part('cube', root, (0, -0.37, 0.12), (0.3, 0.01, 0.07), mat('#0a0a1c', 0.5), smooth=False)  # saída
    return root


def hovercar():
    root = joint('root', None)
    root.rotation_euler = (0, 0, -PI / 2 + 0.35)
    body = mat(PINK if True else '#fff', 0.25)
    chrome = mat('#e8e4ff', 0.2)
    dark = mat('#14122c', 0.35)
    part('sphere', root, (0, 0, 0.42), (1.45, 0.7, 0.24), body)  # casco
    part('sphere', root, (-0.1, 0, 0.62), (0.7, 0.5, 0.2), mat('#2a1d5c', 0.15))  # cabine de vidro
    part('sphere', root, (-0.05, 0, 0.66), (0.45, 0.32, 0.1), glow('#7fe8ff', 0.9, 0.1))
    part('cube', root, (-1.3, 0, 0.6), (0.12, 0.75, 0.025), chrome, smooth=False)  # aerofólio
    for s in (-1, 1):
        part('cube', root, (-1.28, s * 0.5, 0.5), (0.05, 0.03, 0.1), dark, smooth=False)
        part('sphere', root, (1.2, s * 0.35, 0.4), (0.12, 0.1, 0.05), glow('#fff6c8', 4.0))  # faróis
        part('sphere', root, (-1.4, s * 0.3, 0.45), (0.07, 0.1, 0.04), glow(RED, 4.0))
        part('cyl', root, (0.7, s * 0.6, 0.18), (0.2, 0.2, 0.025), glow(CYAN, 3.5))  # propulsores
        part('cyl', root, (-0.7, s * 0.6, 0.18), (0.2, 0.2, 0.025), glow(CYAN, 3.5))
    part('cyl', root, (0, 0, 0.1), (1.1, 0.55, 0.02), glow(CYAN, 1.8))  # brilho debaixo
    part('cube', root, (0, 0, 0.5), (1.4, 0.015, 0.025), glow('#ffffff', 2.0), smooth=False)  # faixa de luz lateral
    return root


def yatai():
    root = joint('root', None)
    wood = mat('#6b4528', 0.7)
    part('cube', root, (0, 0, 0.38), (1.0, 0.5, 0.38), wood, smooth=False)  # balcão
    part('cube', root, (0, -0.52, 0.5), (1.0, 0.02, 0.06), glow(AMBER, 1.2), smooth=False)
    part('cube', root, (0, 0, 0.78), (1.05, 0.55, 0.03), mat('#c8aa7a', 0.6), smooth=False)  # tampo
    for s in (-1, 1):
        part('cyl', root, (s * 0.95, 0.45, 1.0), (0.04, 0.04, 1.0), wood)
        part('cyl', root, (s * 0.95, -0.45, 1.0), (0.04, 0.04, 1.0), wood)
    part('cube', root, (0, 0, 2.0), (1.2, 0.68, 0.06), mat('#b8322d', 0.5), smooth=False)  # toldo
    part('cube', root, (0, -0.2, 2.07), (1.2, 0.5, 0.03), mat('#e8dcc0', 0.6), smooth=False)
    for k in range(3):  # noren (cortinas)
        part('cube', root, (-0.6 + k * 0.6, -0.68, 1.7), (0.26, 0.015, 0.28), mat('#1f2a6b', 0.7), smooth=False)
        part('cube', root, (-0.6 + k * 0.6, -0.69, 1.74), (0.07, 0.01, 0.1), mat('#f4ead0', 0.6), smooth=False)
    for s in (-1, 1):
        part('sphere', root, (s * 0.8, -0.55, 1.5), (0.14, 0.14, 0.2), glow('#ff4a3a', 3.0))
    for k in range(3):  # vapor
        part('sphere', root, (0.1 * k, -0.1, 1.0 + k * 0.28), 0.1 + k * 0.03, mat('#f4f0ff', 0.9, 0.4))
    part('sphere', root, (0.4, 0, 0.95), (0.22, 0.22, 0.15), mat('#2a2438', 0.4))  # panela
    return root


def holotorre():
    root = joint('root', None)
    dark = mat('#17153a', 0.45)
    part('cyl', root, (0, 0, 0.12), (0.55, 0.55, 0.12), dark)
    part('cyl', root, (0, 0, 0.3), (0.4, 0.4, 0.06), glow(CYAN, 2.4))
    part('cyl', root, (0, 0, 1.1), (0.16, 0.16, 0.8), glow('#bff6ff', 2.2))
    for k in range(5):  # anéis holográficos subindo
        z = 0.7 + k * 0.42
        ring_r = 0.5 - 0.06 * abs(k - 2)
        for i in range(20):
            a = i * TAU / 20
            part('sphere', root, (math.cos(a) * ring_r, math.sin(a) * ring_r * 0.9, z), 0.035, glow(CYAN if k % 2 else PINK, 3.4), smooth=False)
    part('sphere', root, (0, 0, 2.7), 0.26, glow(PINK, 3.2))
    part('sphere', root, (0, 0, 2.7), 0.36, mat('#ffffff', 0.2, 0.5))
    return root


def painel():
    root = joint('root', None)
    dark = mat('#14122c', 0.5)
    for s in (-1, 1):
        part('cyl', root, (s * 0.9, 0, 0.9), (0.07, 0.07, 0.9), dark)
    part('cube', root, (0, 0, 2.0), (1.15, 0.09, 0.62), dark, smooth=False)
    part('cube', root, (0, -0.1, 2.0), (1.05, 0.012, 0.52), glow('#220b3a', 0.5), smooth=False)
    part('cube', root, (-0.45, -0.11, 2.0), (0.45, 0.012, 0.42), glow(PINK, 2.0), smooth=False)
    part('cube', root, (0.45, -0.11, 2.1), (0.45, 0.012, 0.3), glow(CYAN, 2.0), smooth=False)
    part('cube', root, (0.45, -0.115, 1.75), (0.35, 0.012, 0.05), glow(AMBER, 2.6), smooth=False)
    for i in range(3):  # "texto" do letreiro
        part('cube', root, (-0.45, -0.12, 2.2 - i * 0.2), (0.3 - i * 0.05, 0.012, 0.035), glow('#ffffff', 3.0), smooth=False)
    part('cube', root, (0, 0, 2.7), (1.15, 0.09, 0.05), glow(CYAN, 2.8), smooth=False)
    return root


def lanterna():
    root = joint('root', None)
    dark = mat('#15132c', 0.5)
    part('cyl', root, (0, 0, 1.0), (0.09, 0.09, 1.0), dark)
    part('cube', root, (0.3, 0, 2.0), (0.38, 0.05, 0.05), dark, smooth=False)
    red = glow('#ff4a3a', 2.6)
    part('sphere', root, (0.62, 0, 1.45), (0.4, 0.4, 0.55), red)
    for z in (-0.28, -0.1, 0.1, 0.28):
        part('cyl', root, (0.62, 0, 1.45 + z), (0.36 - abs(z) * 0.2, 0.36 - abs(z) * 0.2, 0.014), mat('#170808', 0.5))
    part('cyl', root, (0.62, 0, 1.98), (0.15, 0.15, 0.04), glow(AMBER, 1.2))
    part('cyl', root, (0.62, 0, 0.93), (0.15, 0.15, 0.04), glow(AMBER, 1.2))
    return root


def portao():
    """Portão do trovão: pilares vermelhos, telhado escuro e a grande lanterna pendurada no meio."""
    root = joint('root', None)
    red = mat('#c42a24', 0.45)
    dark = mat('#17142e', 0.5)
    stone = mat('#7d77a2', 0.8)
    for s in (-1, 1):
        part('cube', root, (s * 3.3, 0, 0.18), (0.75, 0.75, 0.18), stone, smooth=False)
        part('cyl', root, (s * 3.3, 0, 1.9), (0.5, 0.5, 1.7), red)
        part('cyl', root, (s * 3.3, 0, 0.45), (0.56, 0.56, 0.1), dark)
        part('cube', root, (s * 3.3, -0.52, 1.6), (0.04, 0.02, 1.0), glow(CYAN, 2.6), smooth=False)  # neon nos pilares
    part('cube', root, (0, 0, 3.4), (4.2, 0.6, 0.18), red, smooth=False)  # viga
    part('cube', root, (0, -0.62, 3.4), (4.0, 0.02, 0.05), glow(AMBER, 2.4), smooth=False)
    part('cube', root, (0, 0, 3.8), (4.7, 0.95, 0.2), dark, smooth=False)  # telhado
    part('cube', root, (0, 0, 4.1), (4.0, 0.8, 0.18), dark, smooth=False)
    part('cube', root, (0, 0, 4.35), (3.0, 0.62, 0.14), dark, smooth=False)
    for s in (-1, 1):
        part('cube', root, (s * 4.5, 0, 3.95), (0.5, 0.95, 0.07), dark, rot=(0, s * -0.4, 0), smooth=False)
    part('sphere', root, (0, -0.1, 2.35), (0.78, 0.78, 1.0), glow('#ff4a3a', 2.8))  # a grande lanterna
    for z in (-0.6, -0.3, 0.0, 0.3, 0.6):
        part('cyl', root, (0, -0.1, 2.35 + z), (0.74 - abs(z) * 0.25, 0.74 - abs(z) * 0.25, 0.02), mat('#170808', 0.5))
    part('cyl', root, (0, -0.1, 3.3), (0.3, 0.3, 0.07), glow(AMBER, 1.4))
    part('cyl', root, (0, -0.1, 1.35), (0.3, 0.3, 0.07), glow(AMBER, 1.4))
    part('cone', root, (0, -0.1, 1.05), (0.1, 0.1, 0.22), glow(AMBER, 1.0), rot=(PI, 0, 0))
    return root


PROP_BUILDERS = {'poste': poste, 'vending': vending, 'hovercar': hovercar, 'yatai': yatai, 'holotorre': holotorre,
                 'painel': painel, 'lanterna': lanterna, 'portao': portao}
PROP_PPU = {'poste': 50, 'vending': 78, 'hovercar': 52, 'yatai': 52, 'holotorre': 48, 'painel': 44, 'lanterna': 52, 'portao': 25}


# ---------- Render ----------

def render_ground(outdir):
    os.makedirs(outdir, exist_ok=True)
    sc = M.ground_scene(W, H_, world=0.22, sun=0.32)
    ground()
    bpy.context.view_layer.update()
    path = os.path.join(outdir, 'asakusa.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    M.bloom(path, threshold=58, soft=16, tight=4, gain=0.95, colors=200)


def write_data(outdir):
    M.write_data(outdir, 'ASAKUSA_ARENA', 'asakusa.py', W, H_, 'assets/maps/asakusa.png', OBSTACLES, margin=MARGIN)


if __name__ == '__main__':
    what = ARGS[0]
    if what in ('chao', 'tudo'):
        render_ground(os.environ.get('KIZUNA_OUT', os.path.join(ROOT, 'assets', 'maps')))
    if what in ('props', 'tudo'):
        names = ARGS[1:] if what == 'props' else None
        M.render_props(PROP_BUILDERS, PROP_PPU, os.path.join(ROOT, 'assets', 'sprites', 'props'), names)
    if what in ('dados', 'tudo'):
        write_data(os.path.join(ROOT, 'js', 'data'))
