"""Kizuna Rush: mapa de teste "Pátio da Academia", feito no Blender.

Três partes, todas com a mesma câmera, luz e contorno do resto da arte:
  chao      o chão do pátio visto de cima, 2048 x 1536 px (32 px por unidade do Blender)
  props     os obstáculos: pilar, pedra, sino, sakura e boneco de treino (192 x 192 cada)
  dados     js/data/patio.js com o tamanho da arena e a posição de cada obstáculo,
            para o jogo e o Blender nunca discordarem sobre onde as coisas estão

Uso (sem janela):
  blender -b -P tools/blender/patio.py -- chao assets/maps
  blender -b -P tools/blender/patio.py -- props assets/sprites/props
  blender -b -P tools/blender/patio.py -- dados js/data
  blender -b -P tools/blender/patio.py -- tudo
"""
import math
import os
import random
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import herois as H  # noqa: E402
from herois import joint, mat, part  # noqa: E402
import mundo as M  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi
TAU = PI * 2
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

UNIT = 32  # pixels do jogo por unidade do Blender
W_UNITS, H_UNITS = 64, 48  # arena: 2048 x 1536 px
STONE = '#9a94a8'
DARK = '#1f1a26'
RED = '#b8322d'

# Obstáculos: (tipo, x, y, raio de colisão), em unidades do Blender. +y é para cima (norte) na imagem.
POND = (-17.0, 9.0, 5.0)
OBSTACLES = [
    ('lago', POND[0], POND[1], 4.5),
    # pilares formando um anel largo em volta do dojo
    ('pilar', 11.0, 0.0, 0.55), ('pilar', 7.8, 7.8, 0.55), ('pilar', 0.0, 11.0, 0.55),
    ('pilar', -7.8, -7.8, 0.55), ('pilar', 0.0, -11.0, 0.55), ('pilar', 7.8, -7.8, 0.55),
    # pedras grandes
    ('pedra', 18.0, 8.0, 1.5), ('pedra', -20.0, -10.0, 1.5), ('pedra', 22.0, -14.0, 1.5),
    ('pedra', -4.0, 18.0, 1.5), ('pedra', 5.0, -18.0, 1.5),
    # sino do templo
    ('sino', 15.0, -5.0, 1.2),
    # sakuras
    ('sakura', 24.0, 14.0, 0.9), ('sakura', -24.0, 16.0, 0.9), ('sakura', -22.0, -18.0, 0.9), ('sakura', 12.0, 17.0, 0.9),
    # bonecos de treino
    ('boneco', 5.0, 4.5, 0.55), ('boneco', 7.0, 2.0, 0.55), ('boneco', -6.0, -4.0, 0.55), ('boneco', -4.0, -6.5, 0.55),
    # lanternas de pedra ao longo dos caminhos
    ('ishidoro', 0.0, 19.0, 0.6), ('ishidoro', 0.0, -20.5, 0.6), ('ishidoro', -17.0, 0.0, 0.6), ('ishidoro', 26.0, 0.0, 0.6),
]
# Largura do quadro de cada peça e pixels por unidade (tamanho na tela = 192 / PPU * 32).
PROP_PPU = {'pilar': 62, 'pedra': 40, 'sino': 44, 'sakura': 44, 'boneco': 68}
PROP_FRAME = 192
BASE_AT = 0.84


# ---------- Chão (vista de cima) ----------

class A:
    @staticmethod
    def ring_of(root, n, radius, size, color, emit, plane='xy', y=0.0, z=0.0, kind='cube'):
        """Anel de pecinhas deitado no plano XY."""
        m = mat(color, 0.85, emit)
        for i in range(n):
            a = i * TAU / n
            part(kind, root, (math.cos(a) * radius, math.sin(a) * radius, z), size, m, rot=(0, 0, a), smooth=False)


def flat(root, kind, loc, scale, color, rough=0.85, emit=0.0):
    return part(kind, root, loc, scale, mat(color, rough, emit), smooth=False)


def disc(root, loc, radius, color, rough=0.85, emit=0.0, height=0.02):
    """Disco liso (96 lados) para areia, lago e margens."""
    bpy.ops.mesh.primitive_cylinder_add(vertices=96, radius=radius, depth=height * 2)
    o = bpy.context.active_object
    o.parent = root
    o.location = loc
    o.data.materials.append(mat(color, rough, emit))
    bpy.ops.object.shade_smooth()
    return o


def ground():
    root = joint('root', None)
    rnd = random.Random(7)
    hw, hh = W_UNITS / 2, H_UNITS / 2

    flat(root, 'cube', (0, 0, -0.06), (hw + 1, hh + 1, 0.05), '#46425f')  # chão de pedra
    for gx in range(-int(hw), int(hw) + 1, 2):  # junção das lajes
        flat(root, 'cube', (gx, 0, 0.0), (0.04, hh, 0.02), '#34304f')
    for gy in range(-int(hh), int(hh) + 1, 2):
        flat(root, 'cube', (0, gy, 0.0), (hw, 0.04, 0.02), '#34304f')
    for _ in range(26):  # lajes mais claras e mais escuras, para não ficar chapado
        x, y = rnd.randrange(-int(hw) + 1, int(hw), 2), rnd.randrange(-int(hh) + 1, int(hh), 2)
        flat(root, 'cube', (x, y, 0.0), (0.95, 0.95, 0.025), rnd.choice(['#57527a', '#3f3b5d', '#4d4870']))

    # caminhos de pedra clara, em cruz
    flat(root, 'cube', (0, 0, 0.02), (hw, 1.6, 0.025), '#736d9a')
    flat(root, 'cube', (0, 0, 0.02), (1.6, hh, 0.025), '#736d9a')
    for gx in range(-int(hw), int(hw) + 1, 2):
        flat(root, 'cube', (gx, 0, 0.04), (0.035, 1.6, 0.01), '#58537d')
    for gy in range(-int(hh), int(hh) + 1, 2):
        flat(root, 'cube', (0, gy, 0.04), (1.6, 0.035, 0.01), '#58537d')

    # areia do dojo, com ancinho desenhado
    disc(root, (0, 0, 0.06), 8.4, '#d7c79c', 0.95)
    for r in (7.2, 5.4, 3.6, 1.8):
        A.ring_of(root, int(r * 14), r, 0.05, '#bba97c', 0, 'xy', z=0.085, kind='cube')
    # moldura do dojo: anel de madeira, filete vermelho e dourado e os oito braseiros
    disc(root, (0, 0, 0.055), 10.0, '#3a2a1e', 0.85)
    for k in range(64):
        a = k * TAU / 64
        flat(root, 'cube', (math.cos(a) * 9.35, math.sin(a) * 9.35, 0.08), (0.62, 0.17, 0.018), '#6b4528' if k % 2 else '#7a5230', 0.7).rotation_euler = (0, 0, a)
    A.ring_of(root, 150, 8.75, 0.07, '#d4a73a', 0, 'xy', z=0.1, kind='cube')
    A.ring_of(root, 150, 8.55, 0.07, '#b8322d', 0, 'xy', z=0.1, kind='cube')
    for k in range(8):
        a = k * TAU / 8 + PI / 8
        bx, by = math.cos(a) * 9.7, math.sin(a) * 9.7
        part('cyl', root, (bx, by, 0.18), (0.32, 0.32, 0.18), mat('#2a2236', 0.5))
        M.disc(root, (bx, by, 0.4), 0.22, '#ffb347', 0.3, 4.5, 0.05, 20)
        M.spill(root, bx, by, 2.6, '#ff9a3c', 0.55, z=0.5, power=2.0)
    disc(root, (0, 0, 0.09), 0.9, '#b8322d', 0.6)  # marca de onde o herói começa
    disc(root, (0, 0, 0.1), 0.5, '#f4ead0', 0.6)

    # lago de carpas
    px, py, pr = POND
    disc(root, (px, py, 0.05), pr + 0.9, '#3b3a50', height=0.04)  # margem escura
    disc(root, (px, py, 0.08), pr, '#2f6fa8', 0.2, 0.2, 0.03)
    disc(root, (px, py, 0.1), pr * 0.7, '#4a8fc8', 0.2, 0.25)
    for i in range(30):  # pedras da borda
        a = i * TAU / 30 + rnd.uniform(-0.05, 0.05)
        r = pr + 0.55 + rnd.uniform(-0.1, 0.15)
        s = rnd.uniform(0.38, 0.62)
        part('sphere', root, (px + math.cos(a) * r, py + math.sin(a) * r, 0.2), (s, s * 0.85, 0.28), mat(rnd.choice(['#9a94a8', '#85809a', '#a8a2b8']), 0.85), smooth=True)
    for _ in range(9):  # vitórias-régias
        a, r = rnd.uniform(0, TAU), rnd.uniform(0.5, pr - 0.8)
        s = rnd.uniform(0.4, 0.7)
        flat(root, 'cyl', (px + math.cos(a) * r, py + math.sin(a) * r, 0.14), (s, s, 0.015), '#4fa860', 0.6)
    for _ in range(3):  # flores de lótus
        a, r = rnd.uniform(0, TAU), rnd.uniform(0.8, pr - 1.2)
        part('sphere', root, (px + math.cos(a) * r, py + math.sin(a) * r, 0.2), (0.24, 0.24, 0.12), mat('#f7a8c4', 0.6), smooth=True)
    for k, (cx, cy, rot) in enumerate(((-1.5, 1.2, 0.5), (1.6, -1.4, 2.3), (0.3, 2.6, 4.0))):  # carpas
        flat(root, 'sphere', (px + cx, py + cy, 0.14), (0.6, 0.2, 0.05), '#ff8a3c' if k != 1 else '#f4f0e6', 0.5).rotation_euler = (0, 0, rot)

    # musgo e pétalas pelo chão
    for _ in range(14):
        x, y = rnd.uniform(-hw + 2, hw - 2), rnd.uniform(-hh + 2, hh - 2)
        if math.hypot(x, y) < 9 or math.hypot(x - px, y - py) < pr + 2:
            continue
        s = rnd.uniform(0.6, 1.4)
        flat(root, 'sphere', (x, y, 0.03), (s, s * rnd.uniform(0.5, 0.9), 0.02), '#566f5a', 0.9)
    for _ in range(90):
        x, y = rnd.uniform(-hw + 1, hw - 1), rnd.uniform(-hh + 1, hh - 1)
        if math.hypot(x - px, y - py) < pr + 0.6:
            continue
        flat(root, 'cube', (x, y, 0.1), (0.13, 0.08, 0.01), '#f4a6c0', 0.7).rotation_euler = (0, 0, rnd.uniform(0, PI))

    # rachaduras e lajes gastas
    for _ in range(46):
        x, y = rnd.uniform(-hw + 2, hw - 2), rnd.uniform(-hh + 2, hh - 2)
        if math.hypot(x, y) < 9 or math.hypot(x - px, y - py) < pr + 1.5:
            continue
        a = rnd.uniform(0, TAU)
        d = rnd.uniform(0.4, 1.1)
        M.line(root, (x, y), (x + math.cos(a) * d, y + math.sin(a) * d), 0.04, '#2a2742', z=0.05)
        M.line(root, (x + math.cos(a) * d, y + math.sin(a) * d), (x + math.cos(a + 0.7) * d * 1.5, y + math.sin(a + 0.7) * d * 1.5), 0.03, '#2a2742', z=0.05)

    # tapetes de pétalas caídas embaixo das sakuras
    for kind, sx, sy, sr in OBSTACLES:
        if kind != 'sakura':
            continue
        for _ in range(140):
            a, d = rnd.uniform(0, TAU), abs(rnd.gauss(0, 1.9))
            M.ellipse(root, (sx + math.cos(a) * d, sy + math.sin(a) * d, 0.11), rnd.uniform(0.07, 0.15), rnd.uniform(0.045, 0.09),
                      rnd.choice(['#f4a6c0', '#ffc2d6', '#ee8fb0', '#ffd3e1']), 0.7, 0.0, rnd.uniform(0, PI), 0.01)
        M.spill(root, sx, sy, 5.2, '#ffa8c8', 0.2, z=0.25, power=2.0)

    # ondas na água do lago
    for k in range(3):
        M.ellipse(root, (px + [-1.0, 1.4, 0.2][k], py + [0.8, -0.6, 2.0][k], 0.115), 0.5 + 0.3 * k, 0.5 + 0.3 * k, '#9fe0f0', 0.2, 0.5, 0.0, 0.004)
    M.spill(root, px, py, pr * 1.6, '#5fd8ee', 0.3, z=0.3, power=2.0)

    # luz de fim de tarde: poças douradas, e o sino brilhando
    glow = {'ishidoro': ('#ffc66a', 4.2, 0.6), 'sino': ('#ffb347', 6.5, 0.38), 'pilar': ('#ff7a4a', 3.4, 0.45), 'boneco': ('#ffd9a0', 1.8, 0.2)}
    for kind, gx, gy, gr in OBSTACLES:
        if kind in glow:
            c, rad, st = glow[kind]
            M.spill(root, gx, gy - 0.3, rad, c, st, z=0.26 + rnd.random() * 0.01, power=2.2)
    M.spill(root, 0, 0, 10.5, '#ffe0a8', 0.3, z=0.2, power=2.2)

    # muro de pedra em volta e a borda escura de fora
    for side in (-1, 1):
        flat(root, 'cube', (0, side * (hh - 0.5), 0.12), (hw, 0.5, 0.1), '#59527a', 0.8)
        flat(root, 'cube', (side * (hw - 0.5), 0, 0.12), (0.5, hh, 0.1), '#59527a', 0.8)
        flat(root, 'cube', (0, side * (hh + 0.4), 0.1), (hw + 1, 0.7, 0.08), '#2a2640', 0.9)
        flat(root, 'cube', (side * (hw + 0.4), 0, 0.1), (0.7, hh + 1, 0.08), '#2a2640', 0.9)
    return root


# ---------- Obstáculos (vista 3/4, como o cenário de Kyoto) ----------

def pilar():
    root = joint('root', None)
    stone = mat('#8f89aa', 0.8)
    red = mat('#b8322d', 0.5)
    dark = mat(DARK, 0.5)
    part('cube', root, (0, 0, 0.14), (0.52, 0.52, 0.14), stone, smooth=False)
    part('cyl', root, (0, 0, 0.9), (0.3, 0.3, 0.8), red)
    part('cyl', root, (0, 0, 0.35), (0.34, 0.34, 0.06), dark)
    part('cyl', root, (0, 0, 1.5), (0.35, 0.35, 0.07), mat('#d4a73a', 0.35))  # faixa dourada
    part('cube', root, (0, 0, 1.78), (0.5, 0.5, 0.1), dark, smooth=False)
    part('cube', root, (0, 0, 1.92), (0.38, 0.38, 0.05), red, smooth=False)
    return root


def pedra():
    root = joint('root', None)
    rock = mat('#8d8aa0', 0.9)
    light = mat('#a6a3b8', 0.9)
    moss = mat('#56795c', 0.9)
    part('sphere', root, (0, 0, 0.55), (1.3, 1.05, 0.75), rock)
    part('sphere', root, (-0.9, 0.25, 0.4), (0.7, 0.65, 0.5), light)
    part('sphere', root, (0.85, -0.2, 0.35), (0.6, 0.55, 0.42), rock)
    part('sphere', root, (0.1, 0.1, 1.0), (0.7, 0.55, 0.3), moss)
    part('sphere', root, (-0.7, 0.3, 0.78), (0.35, 0.3, 0.12), moss)
    return root


def sino():
    root = joint('root', None)
    wood = mat('#5a3b24', 0.7)
    roof = mat('#3a3550', 0.6)
    bronze = mat('#6c8f6a', 0.4)
    for s in (-1, 1):
        part('cube', root, (s * 0.85, 0, 0.9), (0.1, 0.1, 0.9), wood, smooth=False)
    part('cube', root, (0, 0, 1.75), (1.0, 0.12, 0.1), wood, smooth=False)
    part('cube', root, (0, 0, 1.95), (1.25, 0.55, 0.08), roof, smooth=False)
    part('cube', root, (0, 0, 2.08), (0.9, 0.4, 0.07), roof, smooth=False)
    part('cyl', root, (0, 0, 1.55), (0.04, 0.04, 0.12), wood)
    part('frustum', root, (0, 0, 1.0), (0.5, 0.5, 0.5), bronze, rot=(PI, 0, 0))
    part('sphere', root, (0, 0, 1.5), (0.35, 0.35, 0.12), bronze)
    part('cyl', root, (0.0, 0.0, 0.5), (0.52, 0.52, 0.05), mat('#4e6e4d', 0.5))  # boca do sino
    part('cyl', root, (0.1, -0.78, 1.0), (0.05, 0.05, 0.55), wood, rot=(1.45, 0, 0))  # trave de badalar
    return root


def sakura():
    root = joint('root', None)
    bark = mat('#4a2f22', 0.8)
    part('cyl', root, (0, 0, 0.8), (0.17, 0.17, 0.8), bark)
    part('cyl', root, (0.3, 0.0, 1.6), (0.09, 0.09, 0.5), bark, rot=(0, -0.7, 0))
    part('cyl', root, (-0.3, 0.1, 1.55), (0.09, 0.09, 0.45), bark, rot=(0, 0.7, 0))
    leaves = [('#f4a6c0', 1.1), ('#ffc2d6', 0.95), ('#ee8fb0', 0.85), ('#f9b5cc', 1.0), ('#ffd3e1', 0.7)]
    spots = [(0, 0, 2.7, 0), (-0.95, 0.2, 2.3, 1), (1.0, -0.1, 2.35, 2), (0.1, 0.85, 2.2, 3), (-0.2, -0.75, 2.25, 0),
             (0.5, 0.2, 3.15, 4), (-0.6, 0.1, 3.0, 1)]
    for x, y, z, k in spots:
        col, size = leaves[k]
        part('sphere', root, (x, y, z), (0.78 * size, 0.78 * size, 0.64 * size), mat(col, 0.7))
    return root


def boneco():
    """Boneco de treino de madeira com alvo e braços de feixe de palha."""
    root = joint('root', None)
    wood = mat('#6b4528', 0.7)
    straw = mat('#d9b66a', 0.9)
    part('cube', root, (0, 0, 0.1), (0.5, 0.18, 0.08), wood, smooth=False)  # base
    part('cube', root, (0, 0, 0.1), (0.18, 0.5, 0.08), wood, smooth=False)
    part('cyl', root, (0, 0, 0.9), (0.09, 0.09, 0.8), wood)  # poste
    part('cyl', root, (0, 0, 1.15), (0.16, 0.16, 0.38), straw)  # tronco de palha
    part('cyl', root, (0, 0, 1.15), (0.18, 0.18, 0.04), mat('#8b5a2b', 0.8))
    part('cyl', root, (0, 0, 1.3), (0.18, 0.18, 0.04), mat('#8b5a2b', 0.8))
    part('cube', root, (0, 0, 1.35), (0.65, 0.07, 0.06), wood, smooth=False)  # braços
    part('sphere', root, (0, 0, 1.78), (0.2, 0.2, 0.22), straw)  # cabeça
    part('cyl', root, (0, -0.17, 1.12), (0.12, 0.012, 0.12), mat(RED, 0.6), rot=(PI / 2, 0, 0))  # alvo
    part('cyl', root, (0, -0.175, 1.12), (0.06, 0.012, 0.06), mat('#f4ead0', 0.6), rot=(PI / 2, 0, 0))
    return root


PROP_BUILDERS = {'pilar': pilar, 'pedra': pedra, 'sino': sino, 'sakura': sakura, 'boneco': boneco}


# ---------- Render e dados ----------

def render_ground(outdir):
    os.makedirs(outdir, exist_ok=True)
    H.FRAME = 128
    H.CAM_TILT = 0
    H.FEET_AT = 0.5
    H.PPU = 1
    sc = H.setup_scene()
    sc.render.use_freestyle = False
    bg = sc.world.node_tree.nodes['Background']
    bg.inputs['Strength'].default_value = 0.5  # entardecer
    bg.inputs['Color'].default_value = (1.0, 0.78, 0.6, 1.0)
    for o in bpy.data.objects:
        if o.type == 'LIGHT':
            o.data.energy *= 0.7
    sc.render.resolution_x = W_UNITS * UNIT
    sc.render.resolution_y = H_UNITS * UNIT
    cam = sc.camera
    cam.data.ortho_scale = W_UNITS
    cam.data.shift_y = 0
    ground()
    bpy.context.view_layer.update()
    sc.render.resolution_percentage = 35 if M.PREVIEW else 100
    sc.render.filepath = os.path.join(outdir, 'patio.png')
    bpy.ops.render.render(write_still=True)
    M.bloom(sc.render.filepath, threshold=72, soft=14, tight=4, gain=0.5, colors=200)


def render_props(outdir):
    os.makedirs(outdir, exist_ok=True)
    for name, build in PROP_BUILDERS.items():
        H.FRAME = PROP_FRAME
        H.CAM_TILT = 60
        H.FEET_AT = BASE_AT
        H.PPU = PROP_PPU[name]
        sc = H.setup_scene()
        build()
        bpy.context.view_layer.update()
        sc.render.filepath = os.path.join(outdir, f'{name}.png')
        bpy.ops.render.render(write_still=True)


def write_data(outdir):
    """Gera js/data/patio.js: a arena e os obstáculos em pixels do jogo (+y para baixo)."""
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for kind, x, y, r in OBSTACLES:
        rows.append(f"    {{ type: '{kind}', x: {round(x * UNIT)}, y: {round(-y * UNIT)}, r: {round(r * UNIT)} }},")
    text = (
        '// Gerado por tools/blender/patio.py. Não edite à mão: mude o script e rode de novo.\n'
        '// Coordenadas em pixels do jogo, com o centro da arena em (0, 0) e y para baixo.\n\n'
        'export const PATIO_ARENA = {\n'
        f'  width: {W_UNITS * UNIT},\n'
        f'  height: {H_UNITS * UNIT},\n'
        "  image: 'assets/maps/patio.png',\n"
        '  obstacles: [\n' + '\n'.join(rows) + '\n  ],\n'
        '};\n'
    )
    with open(os.path.join(outdir, 'patio.js'), 'w', encoding='utf-8') as f:
        f.write(text)


if __name__ == '__main__':
    what = ARGS[0]
    if what == 'chao':
        render_ground(ARGS[1])
    elif what == 'props':
        render_props(ARGS[1])
    elif what == 'dados':
        write_data(ARGS[1])
    elif what == 'tudo':
        render_ground(os.path.join(ROOT, 'assets', 'maps'))
        render_props(os.path.join(ROOT, 'assets', 'sprites', 'props'))
        write_data(os.path.join(ROOT, 'js', 'data'))
