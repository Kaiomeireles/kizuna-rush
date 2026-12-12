"""Kizuna Rush: modela e renderiza as peças de cenário do mapa de Kyoto.

Mesma câmera, luz e contorno dos personagens (herois.py). Cada peça vira um PNG 192x192
com a base no mesmo ponto do quadro (PROPS.baseAt, no config.js).

Uso (sem janela):
  blender -b -P tools/blender/cenario.py -- all saida
  blender -b -P tools/blender/cenario.py -- torii saida
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import herois as H  # noqa: E402
from herois import chain, joint, mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi
FRAME = 192
BASE_AT = 0.84
STONE = '#9a94a8'
RED = '#d63a2e'
DARK = '#1f1a26'


def torii():
    root = joint('root', None)
    red = mat(RED, 0.5)
    dark = mat(DARK, 0.45)
    for s in (-1, 1):
        part('cyl', root, (s * 1.2, 0, 1.25), (0.17, 0.17, 1.25), red)
        part('cyl', root, (s * 1.2, 0, 0.12), (0.23, 0.23, 0.12), dark)  # base preta
    # viga inferior (nuki) e placa do centro
    part('cube', root, (0, 0, 1.95), (1.5, 0.1, 0.11), red, smooth=False)
    part('cube', root, (0, 0, 2.2), (0.18, 0.07, 0.24), dark, smooth=False)
    # viga de cima (kasagi) com pontas erguidas, e o shimaki por baixo
    part('cube', root, (0, 0, 2.55), (1.95, 0.22, 0.07), red, smooth=False)
    part('cube', root, (0, 0, 2.66), (2.05, 0.28, 0.07), dark, smooth=False)
    for s in (-1, 1):
        part('cube', root, (s * 1.9, 0, 2.74), (0.35, 0.28, 0.07), dark, rot=(0, s * -0.32, 0), smooth=False)
    part('cube', root, (0, 0, 2.38), (1.55, 0.15, 0.09), red, smooth=False)
    return root


def ishidoro():
    root = joint('root', None)
    stone = mat(STONE, 0.8)
    light = mat('#b8b2c4', 0.8)
    part('cyl', root, (0, 0, 0.1), (0.5, 0.5, 0.1), stone)
    part('cyl', root, (0, 0, 0.55), (0.16, 0.16, 0.45), light)
    part('cyl', root, (0, 0, 1.05), (0.38, 0.38, 0.09), stone)
    part('cube', root, (0, 0, 1.4), (0.3, 0.3, 0.27), stone, smooth=False)
    for s in (-1, 1):  # janelas acesas
        part('cube', root, (0.305, s * 0.0, 1.4), (0.02, 0.17, 0.17), mat('#ffcc66', 0.4, 2.0), smooth=False)
    part('cone', root, (0, 0, 1.9), (0.62, 0.62, 0.28), light)
    part('sphere', root, (0, 0, 2.2), (0.12, 0.12, 0.14), stone)
    return root


def momiji():
    root = joint('root', None)
    bark = mat('#4a2f22', 0.8)
    part('cyl', root, (0, 0, 0.8), (0.18, 0.18, 0.8), bark)
    part('cyl', root, (0.25, 0.0, 1.6), (0.09, 0.09, 0.55), bark, rot=(0, -0.7, 0))
    part('cyl', root, (-0.25, 0.1, 1.55), (0.09, 0.09, 0.5), bark, rot=(0, 0.7, 0))
    leaves = [('#c9332a', 1.1), ('#e2552d', 0.95), ('#ee6a35', 0.85), ('#d94427', 1.0), ('#f2a03c', 0.7)]
    spots = [(0, 0, 2.7, 0), (-0.9, 0.2, 2.3, 1), (0.95, -0.1, 2.35, 2), (0.1, 0.8, 2.2, 3), (-0.2, -0.7, 2.25, 0),
             (0.5, 0.2, 3.1, 4), (-0.6, 0.1, 3.0, 2)]
    for x, y, z, k in spots:
        col, size = leaves[k]
        part('sphere', root, (x, y, z), (0.75 * size, 0.75 * size, 0.62 * size), mat(col, 0.7))
    for k in range(7):  # folhas caídas
        a = k * 0.9
        part('cyl', root, (0.9 * math.cos(a) + 0.2, 0.7 * math.sin(a), 0.02), (0.1, 0.07, 0.01), mat('#d94427', 0.8), smooth=False)
    return root


def estatua():
    """Raposa de pedra sentada (kitsune de Inari), de frente para a câmera."""
    root = joint('root', None)
    root.rotation_euler = (0, 0, -PI / 2)
    stone = mat(STONE, 0.8)
    red = mat('#d63a2e', 0.6)
    part('cube', root, (0, 0, 0.18), (0.55, 0.6, 0.18), mat('#807a8f', 0.85), smooth=False)  # pedestal
    part('sphere', root, (-0.05, 0, 0.7), (0.34, 0.32, 0.5), stone)  # corpo
    part('sphere', root, (0.05, 0, 1.28), (0.32, 0.3, 0.28), stone)  # cabeça
    part('sphere', root, (0.32, 0, 1.2), (0.2, 0.13, 0.12), stone)  # focinho
    for s in (-1, 1):
        part('cone', root, (-0.02, s * 0.18, 1.62), (0.1, 0.06, 0.24), stone)
        part('sphere', root, (0.14, s * 0.4, 0.42), (0.1, 0.1, 0.24), stone)  # patas
        part('sphere', root, (0.27, s * 0.12, 1.3), (0.03, 0.05, 0.04), mat(DARK, 0.5))
    part('cube', root, (0.33, 0, 0.98), (0.05, 0.28, 0.18), red, smooth=False)  # babador vermelho
    part('sphere', root, (-0.45, 0.0, 0.5), (0.2, 0.17, 0.32), stone, rot=(0, 0.5, 0))  # cauda
    return root


def chochin():
    root = joint('root', None)
    wood = mat('#5a3b24', 0.7)
    part('cyl', root, (0, 0, 0.9), (0.07, 0.07, 0.9), wood)
    part('cube', root, (0.35, 0, 1.75), (0.38, 0.05, 0.05), wood, smooth=False)
    glow = mat('#e8392f', 0.5, 0.9)
    part('sphere', root, (0.65, 0, 1.4), (0.26, 0.26, 0.34), glow)
    for z in (-0.18, 0, 0.18):  # aros escuros
        part('cyl', root, (0.65, 0, 1.4 + z), (0.2 - abs(z) * 0.3, 0.2 - abs(z) * 0.3, 0.012), mat(DARK, 0.5))
    part('cyl', root, (0.65, 0, 1.76), (0.1, 0.1, 0.03), mat(DARK, 0.5))
    part('cyl', root, (0.65, 0, 1.03), (0.1, 0.1, 0.03), mat(DARK, 0.5))
    return root


# Pixels por unidade do Blender de cada peça. O tamanho na tela (PROPS.size) segue 32 px por unidade:
# size = 192 / PPU * 32.
PPU = {'torii': 52, 'ishidoro': 75, 'momiji': 48, 'estatua': 80, 'chochin': 80}
BUILDERS = {'torii': torii, 'ishidoro': ishidoro, 'momiji': momiji, 'estatua': estatua, 'chochin': chochin}


def render_prop(name, outdir):
    os.makedirs(outdir, exist_ok=True)
    H.FRAME = FRAME
    H.FEET_AT = BASE_AT
    H.PPU = PPU[name]  # pixels por unidade: cada peça preenche o quadro
    sc = H.setup_scene()
    BUILDERS[name]()
    bpy.context.view_layer.update()
    sc.render.filepath = os.path.join(outdir, f'{name}.png')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    who, out = ARGS[0], ARGS[1]
    for n in (list(BUILDERS) if who == 'all' else [who]):
        render_prop(n, out)
