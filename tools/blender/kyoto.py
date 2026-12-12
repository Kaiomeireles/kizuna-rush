"""Kizuna Rush: Kyoto · Fushimi Inari ao entardecer, feito no Blender.

Arena de 80 x 60 unidades (2560 x 1920 px): floresta de bordo e bambu em volta, jardim de cascalho no centro,
o corredor de mil portões torii (as pernas bloqueiam, o meio passa), lagos com carpas, lanternas de pedra,
raposas guardiãs, cedros sagrados e feixes de luz dourada entre as árvores.

Uso (sem janela):
  blender -b -P tools/blender/kyoto.py -- tudo
  blender -b -P tools/blender/kyoto.py -- chao | props [nome ...] | dados
  KIZUNA_PREVIEW=1 blender -b -P tools/blender/kyoto.py -- chao   # render pequeno para conferir rápido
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
FOREST = 6.5  # espessura da floresta em volta (o herói não entra: MARGIN)
MARGIN = 210

VERMILION = '#d9361f'
GOLD = '#ffb347'
LEAF = ['#7a1f1a', '#a83a1f', '#c9632a', '#d98a2e']
GREEN = ['#0d2418', '#12301f', '#184029', '#1f5232']

GATE_HALF = 2.7  # as pernas do torii ficam a esta distância do eixo
GATE_YS = [11.5 + 2.7 * k for k in range(5)]  # y dos portões ao norte (e, espelhados, ao sul)
PONDS = [(23.0, 9.0, 7.0, 4.4), (-24.0, -9.0, 5.0, 3.2)]  # cx, cy, rx, ry


def pond_circles(cx, cy, rx, ry):
    out, n = [], max(2, int(rx * 2 / 2.6))
    for i in range(n):
        t = -1 + (2 * i + 1) / n
        out.append(('lago', cx + t * (rx - 1.2), cy, min(ry - 0.4, 2.4)))
    return out


def build_obstacles():
    ob = []
    for p in PONDS:
        ob += pond_circles(*p)
    # corredor de torii: o portão é só enfeite e as pernas bloqueiam (colisão escondida)
    for sgn in (-1, 1):
        for y in GATE_YS:
            ob.append(('toriiG', 0.0, sgn * y, 0.0, {'solid': False, 'sr': 0}))
            for s in (-1, 1):
                ob.append(('toriiG', s * GATE_HALF, sgn * y, 0.45, {'draw': False}))
    # raposas guardiãs na entrada do corredor
    for sx in (-1, 1):
        for sy in (-1, 1):
            ob.append(('estatua', sx * 3.9, sy * 8.6, 0.55))
    # lanternas de pedra ao longo do caminho leste-oeste
    for sgn in (-1, 1):
        for x in (8.5, 13.5, 18.5, 28.5):
            ob.append(('ishidoro', sgn * x, 3.3 if sgn > 0 else -3.3, 0.5))
    ob += [('ishidoro', -6.5, 6.5, 0.5), ('ishidoro', 6.5, -6.5, 0.5), ('ishidoro', -6.5, -6.5, 0.5), ('ishidoro', 6.5, 6.5, 0.5)]
    # cedros sagrados
    for x, y in ((-17, 14), (14, 18), (-20, -14), (18, -17)):
        ob.append(('cedro', x, y, 1.1))
    rnd = random.Random(1603)

    def free(x, y, r):
        if abs(x) < 5.5 and abs(y) > 7.5:
            return False  # corredor dos portões
        if abs(y) < 5.2 and abs(x) > 6:
            return False  # caminho leste-oeste
        if math.hypot(x, y) < 11.5:
            return False  # jardim central
        for _, ox, oy, orr, *_ in ob:
            if math.hypot(x - ox, y - oy) < r + orr + 1.2:
                return False
        for cx, cy, rx, ry in PONDS:
            if ((x - cx) / (rx + 1.6)) ** 2 + ((y - cy) / (ry + 1.6)) ** 2 < 1:
                return False
        return True

    def scatter(kind, n, r, area):
        placed, tries = 0, 0
        while placed < n and tries < 4000:
            tries += 1
            x, y = rnd.uniform(-area[0], area[0]), rnd.uniform(-area[1], area[1])
            if free(x, y, r):
                ob.append((kind, x, y, r))
                placed += 1

    inner = (HW - FOREST - 1.5, HH - FOREST - 1.5)
    scatter('momiji', 11, 0.7, inner)
    scatter('pedra', 8, 1.2, inner)
    scatter('bambu', 14, 0.8, inner)
    return ob


OBSTACLES = build_obstacles()
SPILL = {'ishidoro': (GOLD, 3.2, 0, -0.3), 'estatua': ('#ff7a3c', 2.8, 0, -0.4), 'cedro': ('#ffd27a', 4.2, 0, -0.5), 'toriiG': ('#ff6a2c', 3.6, 0, -0.5)}


# ---------- Chão ----------

def canopy(root, rnd, x, y, size, kind):
    """Copa de árvore vista de cima: sombra escura, folhas e uma luz dourada no lado do sol."""
    palette = LEAF if kind == 'maple' else GREEN
    disc(root, (x + 0.35, y - 0.35, 0.40), size * 1.04, '#070d09', 0.9, 0.0, 0.02, 28)
    disc(root, (x, y, 0.50), size, rnd.choice(palette[:2]), 0.85, 0.0, 0.02, 28)
    for _ in range(3):
        a = rnd.uniform(0, TAU)
        d = size * rnd.uniform(0.15, 0.5)
        disc(root, (x + math.cos(a) * d, y + math.sin(a) * d, 0.55 + rnd.random() * 0.05), size * rnd.uniform(0.35, 0.6), rnd.choice(palette), 0.85, 0.0, 0.02, 24)
    disc(root, (x - size * 0.22, y + size * 0.26, 0.7), size * 0.3, '#e6b45a' if kind == 'maple' else '#3e7a3a', 0.8, 0.1 if kind == 'maple' else 0.0, 0.02, 20)


def ground():
    rnd = random.Random(1603)
    root = joint('root', None)
    flat(root, 'cube', (0, 0, -0.06), (HW + 1, HH + 1, 0.05), '#22150f', 0.9)

    # terra, musgo e folhas caídas
    for _ in range(140):
        x, y = rnd.uniform(-HW, HW), rnd.uniform(-HH, HH)
        ellipse(root, (x, y, 0.01), rnd.uniform(1.5, 5.5), rnd.uniform(1.0, 3.2), rnd.choice(['#2f3d1d', '#38481f', '#2a1c12', '#3a2416', '#2c4a22']), 0.95, 0.0, rnd.uniform(0, PI))
    for _ in range(420):
        x, y = rnd.uniform(-HW + FOREST, HW - FOREST), rnd.uniform(-HH + FOREST, HH - FOREST)
        ellipse(root, (x, y, 0.03), rnd.uniform(0.12, 0.28), rnd.uniform(0.07, 0.15), rnd.choice(LEAF), 0.9, 0.0, rnd.uniform(0, PI), 0.01)

    # caminhos de cascalho: eixo norte-sul (corredor dos torii) e leste-oeste
    flat(root, 'cube', (0, 0, 0.02), (3.9, HH - FOREST + 0.5, 0.025), '#56463a', 0.95)
    flat(root, 'cube', (0, 0, 0.025), (3.3, HH - FOREST + 0.5, 0.025), '#7a6755', 0.95)
    flat(root, 'cube', (0, 0, 0.02), (HW - FOREST + 0.5, 3.7, 0.025), '#56463a', 0.95)
    flat(root, 'cube', (0, 0, 0.025), (HW - FOREST + 0.5, 3.1, 0.025), '#7a6755', 0.95)
    for _ in range(300):  # pedriscos
        if rnd.random() < 0.5:
            x, y = rnd.uniform(-3.1, 3.1), rnd.uniform(-HH + FOREST, HH - FOREST)
        else:
            x, y = rnd.uniform(-HW + FOREST, HW - FOREST), rnd.uniform(-2.9, 2.9)
        ellipse(root, (x, y, 0.045), rnd.uniform(0.07, 0.17), rnd.uniform(0.05, 0.11), rnd.choice(['#9a8873', '#6a5a4a', '#b09a82']), 0.9, 0.0, rnd.uniform(0, PI), 0.01)
    for sgn in (-1, 1):  # pedras de borda do caminho
        for t in range(-18, 19):
            if math.hypot(sgn * 3.75, t * 1.25 + 0.3) > 11.9:
                ellipse(root, (sgn * 3.75, t * 1.25 + 0.3, 0.05), 0.32, 0.5, '#4a4a54', 0.9, 0.0, 0.0, 0.02)
            if math.hypot(t * 1.6 + 0.4, sgn * 3.55) > 11.9:
                ellipse(root, (t * 1.6 + 0.4, sgn * 3.55, 0.05), 0.5, 0.3, '#4a4a54', 0.9, 0.0, 0.0, 0.02)

    # jardim de cascalho no centro (karesansui): círculos rastelados e pedras
    disc(root, (0, 0, 0.035), 11.2, '#3d3126', 0.95)
    disc(root, (0, 0, 0.04), 10.8, '#a89a84', 0.95)
    for r in (2.2, 3.6, 5.0, 6.4, 7.8, 9.2, 10.4):
        ring_of(root, int(r * 18), r, (0.04, 0.12, 0.012), '#857662', 0.0, z=0.055, rough=0.95)
    disc(root, (0, 0, 0.06), 1.5, '#c9b898', 0.9, 0.0, 0.03)
    ring_of(root, 24, 1.5, (0.08, 0.2, 0.014), '#8a7a63', 0.0, z=0.075, rough=0.95)
    for x, y, s in ((-4.5, 3.3, 0.8), (5.0, -3.0, 0.65), (2.8, 5.2, 0.5), (-3.3, -5.0, 0.55)):
        ellipse(root, (x, y, 0.07), s * 0.9, s * 0.7, '#6d6a72', 0.9, 0.0, rnd.uniform(0, PI), 0.06)
        ellipse(root, (x - s * 0.15, y + s * 0.18, 0.12), s * 0.5, s * 0.38, '#8d8a93', 0.9, 0.0, rnd.uniform(0, PI), 0.03)
    ring_of(root, 56, 11.4, (0.18, 0.3, 0.03), '#3a3a44', 0.0, z=0.07, rough=0.9)  # muretinha de pedra

    # lagos de carpas, com margem de pedra, água, vitórias-régias e peixes
    for cx, cy, rx, ry in PONDS:
        ellipse(root, (cx, cy, 0.03), rx + 0.9, ry + 0.9, '#3a3a44', 0.9, 0.0, 0.0, 0.02)
        ellipse(root, (cx, cy, 0.04), rx + 0.45, ry + 0.45, '#27232e', 0.8, 0.0, 0.0, 0.02)
        ellipse(root, (cx, cy, 0.05), rx, ry, '#0f4a58', 0.15, 0.25, 0.0, 0.02)
        ellipse(root, (cx, cy, 0.06), rx * 0.78, ry * 0.7, '#177687', 0.15, 0.5, 0.0, 0.02)
        ellipse(root, (cx, cy, 0.07), rx * 0.45, ry * 0.4, '#2aa6ad', 0.15, 0.55, 0.0, 0.02)
        for k in range(int(rx * 3)):  # pedras da margem
            a = k * TAU / (rx * 3)
            ellipse(root, (cx + math.cos(a) * (rx + 0.65), cy + math.sin(a) * (ry + 0.65), 0.08), rnd.uniform(0.3, 0.6), rnd.uniform(0.25, 0.45), rnd.choice(['#5a5a66', '#4a4a56', '#6b6b78']), 0.9, 0.0, a, 0.05)
        for _ in range(int(rx * 1.4)):  # vitórias-régias
            a, d = rnd.uniform(0, TAU), rnd.uniform(0.2, 0.85)
            px, py = cx + math.cos(a) * rx * d, cy + math.sin(a) * ry * d
            disc(root, (px, py, 0.09), rnd.uniform(0.35, 0.6), '#2d7a3a', 0.6, 0.0, 0.01, 18)
            if rnd.random() < 0.55:
                disc(root, (px + 0.05, py + 0.05, 0.1), 0.16, '#ffb3d1', 0.5, 0.4, 0.01, 12)
        for _ in range(int(rx * 0.8)):  # carpas
            a, d = rnd.uniform(0, TAU), rnd.uniform(0.15, 0.8)
            px, py = cx + math.cos(a) * rx * d, cy + math.sin(a) * ry * d
            c = rnd.choice(['#ff6a2c', '#f4f0e6', '#ffb347', '#e8442a'])
            ellipse(root, (px, py, 0.1), 0.34, 0.14, c, 0.4, 0.35, a, 0.01)
            ellipse(root, (px - math.cos(a) * 0.4, py - math.sin(a) * 0.4, 0.1), 0.15, 0.09, c, 0.4, 0.3, a + 0.4, 0.01)
        spill(root, cx, cy, rx * 1.3, '#3fe0e6', 0.16, z=0.18, power=2.0, scale_y=ry / rx)

    # luz dourada nas lanternas e nos portões
    for kind, x, y, r, *extra in OBSTACLES:
        if kind in SPILL and not (extra and extra[0].get('draw') is False):
            c, rad, dx, dy = SPILL[kind]
            spill(root, x + dx, y + dy, rad, c, 0.32, z=0.23 + rnd.random() * 0.01, power=2.2)
    spill(root, 0, 0, 11, '#ffd9a0', 0.22, z=0.2, power=2.2)

    # floresta em volta: bordos vermelhos e cedros, em camadas, mais escura nas bordas
    spots = []
    step = 2.3
    x = -HW - 1
    while x < HW + 1:
        y = -HH - 1
        while y < HH + 1:
            if abs(x) > HW - FOREST + 0.2 or abs(y) > HH - FOREST + 0.2:
                spots.append((x + rnd.uniform(-1.0, 1.0), y + rnd.uniform(-1.0, 1.0)))
            y += step
        x += step
    rnd.shuffle(spots)
    spots.sort(key=lambda p: -(max(abs(p[0]) / HW, abs(p[1]) / HH)))  # as de fora primeiro, as de dentro por cima
    for sx, sy in spots:
        kind = 'maple' if rnd.random() < 0.32 else 'cedar'
        canopy(root, rnd, sx, sy, rnd.uniform(1.8, 3.1), kind)

    # feixes de luz dourada entre as árvores, em diagonal
    for sx, sy, ang, ln in ((-26, 18, -0.55, 20), (4, 21, -0.55, 18), (28, 7, -0.55, 17), (-10, -17, -0.55, 18), (22, -14, -0.55, 16)):
        o = spill(root, sx, sy, ln / 2, '#ffe2a8', 0.12, z=1.6, power=1.4, scale_y=0.16)
        o.rotation_euler = (0, 0, ang)

    # névoa baixa de entardecer nos cantos do corredor
    for sgn in (-1, 1):
        spill(root, 0, sgn * 20, 7.5, '#ff8a5c', 0.14, z=0.3, power=1.8, scale_y=0.6)
    return root


# ---------- Obstáculos novos (vista 3/4) ----------

def toriiG():
    """Portão torii grande, com pernas em x = ±GATE_HALF: passa-se por baixo."""
    root = joint('root', None)
    red = mat(VERMILION, 0.42)
    dark = mat('#17100e', 0.5)
    for s in (-1, 1):
        part('cyl', root, (s * GATE_HALF, 0, 0.22), (0.5, 0.5, 0.22), dark)  # base
        part('cyl', root, (s * GATE_HALF, 0, 2.4), (0.36, 0.36, 2.2), red)
        part('cyl', root, (s * GATE_HALF, 0, 0.5), (0.4, 0.4, 0.08), dark)
    part('cube', root, (0, 0, 3.55), (GATE_HALF + 0.55, 0.2, 0.13), red, smooth=False)  # nuki (viga baixa)
    part('cube', root, (0, 0, 4.25), (GATE_HALF + 1.0, 0.27, 0.17), dark, smooth=False)  # kasagi
    for s in (-1, 1):
        part('cube', root, (s * (GATE_HALF + 1.1), 0, 4.4), (0.5, 0.27, 0.17), dark, rot=(0, s * -0.38, 0), smooth=False)
    part('cube', root, (0, 0, 4.0), (GATE_HALF + 0.75, 0.24, 0.1), red, smooth=False)  # shimaki
    part('cube', root, (0, -0.22, 3.8), (0.3, 0.02, 0.2), mat('#f2c75a', 0.4, 0.5), smooth=False)  # placa dourada
    return root


def cedro():
    root = joint('root', None)
    bark = mat('#4a3020', 0.9)
    part('cyl', root, (0, 0, 2.4), (0.8, 0.8, 2.4), bark)
    part('cone', root, (0, 0, 0.35), (1.25, 1.25, 0.35), bark)  # raízes
    rope = mat('#f4ead2', 0.7)
    part('cyl', root, (0, 0, 1.5), (0.86, 0.86, 0.1), rope)  # shimenawa
    for i in range(8):
        a = i * TAU / 8
        part('cube', root, (math.cos(a) * 0.9, math.sin(a) * 0.9, 1.25), (0.1, 0.02, 0.24), rope, rot=(0, 0, a), smooth=False)
    greens = ['#123821', '#1a4a2c', '#215a34', '#2a6b3c']
    for i, (z, r) in enumerate(((3.2, 2.2), (4.3, 1.9), (5.3, 1.55), (6.2, 1.15), (7.0, 0.7))):
        part('sphere', root, (0, 0, z), (r, r, 0.7), mat(greens[i % 4], 0.85))
    part('sphere', root, (0.5, -0.4, 6.0), (0.6, 0.6, 0.35), mat('#3d8a4a', 0.8))
    return root


def bambu():
    root = joint('root', None)
    rnd = random.Random(7)
    stalk = mat('#4f9a3f', 0.55)
    node = mat('#2f6d2a', 0.6)
    leaf = mat('#7fcf5c', 0.7)
    for i in range(7):
        a = i * TAU / 7 + rnd.uniform(-0.3, 0.3)
        d = rnd.uniform(0.15, 0.55)
        x, y, h = math.cos(a) * d, math.sin(a) * d, rnd.uniform(3.2, 4.6)
        part('cyl', root, (x, y, h / 2), (0.1, 0.1, h / 2), stalk)
        for z in (0.8, 1.7, 2.6, 3.4):
            if z < h:
                part('cyl', root, (x, y, z), (0.125, 0.125, 0.03), node)
        for k in range(3):
            part('sphere', root, (x + rnd.uniform(-0.3, 0.3), y + rnd.uniform(-0.3, 0.3), h - 0.3 - k * 0.45), (0.5, 0.3, 0.12), leaf, rot=(0, rnd.uniform(-0.5, 0.5), rnd.uniform(0, PI)))
    return root


PROP_BUILDERS = {'toriiG': toriiG, 'cedro': cedro, 'bambu': bambu}
PROP_PPU = {'toriiG': 24, 'cedro': 20, 'bambu': 42}


# ---------- Render ----------

def render_ground(outdir):
    os.makedirs(outdir, exist_ok=True)
    sc = M.ground_scene(W, H_, world=0.5, sun=0.85, world_color=(1.0, 0.72, 0.5, 1.0))
    ground()
    bpy.context.view_layer.update()
    path = os.path.join(outdir, 'kyoto.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    M.bloom(path, threshold=72, soft=14, tight=4, gain=0.55, colors=200)


def write_data(outdir):
    M.write_data(outdir, 'KYOTO_ARENA', 'kyoto.py', W, H_, 'assets/maps/kyoto.png', OBSTACLES, margin=MARGIN)


if __name__ == '__main__':
    what = ARGS[0]
    if what in ('chao', 'tudo'):
        render_ground(os.environ.get('KIZUNA_OUT', os.path.join(ROOT, 'assets', 'maps')))
    if what in ('props', 'tudo'):
        names = ARGS[1:] if what == 'props' else None
        M.render_props(PROP_BUILDERS, PROP_PPU, os.path.join(ROOT, 'assets', 'sprites', 'props'), names)
    if what in ('dados', 'tudo'):
        write_data(os.path.join(ROOT, 'js', 'data'))
