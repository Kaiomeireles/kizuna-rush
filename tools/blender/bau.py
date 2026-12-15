"""Kizuna Rush: modela e renderiza o baú dourado que cai dos chefes.

Um baú laqueado em vermelho, com tampa arredondada, faixas e cantos de ouro, trava no centro e argolas
nas laterais. Dois arquivos, no mesmo estilo e luz dos outros itens (herois.py):
  - bau.png:         fechado, é o que fica no chão do mapa (128x128)
  - bau-aberto.png:  aberto, com luz e moedas, para a tela de escolha do baú (128x128)

Uso (sem janela):
  blender -b -P tools/blender/bau.py -- all saida
  blender -b -P tools/blender/bau.py -- um bau saida
"""
import math
import os
import sys

import bpy  # noqa: F401  (o Blender precisa estar carregado para os módulos abaixo)

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import armas as A  # noqa: E402
import habilidades as HB  # noqa: E402
from herois import joint, mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi

LACQUER = '#9c1f2b'  # corpo laqueado
LACQUER_LIGHT = '#c0303a'  # tampa
GOLD = '#f2c230'
GOLD_DARK = '#b8871a'
WOOD = '#4a2a18'
DARK = '#23140c'

W, D, H = 0.82, 0.52, 0.5  # meia-largura (X), meia-profundidade (Y) e altura do corpo


def gold():
    return mat(GOLD, 0.28)


def body(root, open_top=False):
    """Base de madeira, corpo laqueado, faixas e cantos de ouro."""
    part('cube', root, (0, 0, 0.06), (W + 0.05, D + 0.05, 0.06), mat(WOOD, 0.7), smooth=False)  # rodapé
    part('cube', root, (0, 0, 0.06 + 0.06 + H / 2), (W, D, H / 2), mat(LACQUER, 0.32), smooth=False)
    z0 = 0.12
    for sx in (-1, 1):
        # faixa vertical de ouro, um pouco maior que o corpo
        part('cube', root, (sx * 0.55, 0, z0 + H / 2), (0.075, D + 0.02, H / 2 + 0.01), gold(), smooth=False)
        for sy in (-1, 1):  # cantos
            part('cube', root, (sx * (W - 0.02), sy * (D - 0.02), z0 + H / 2), (0.075, 0.075, H / 2 + 0.03), mat(GOLD_DARK, 0.3), smooth=False)
        # argolas nas laterais
        part('sphere', root, (sx * (W + 0.06), 0, z0 + H * 0.62), (0.05, 0.1, 0.1), gold())
    if open_top:  # aberto: só uma borda de ouro em volta do vão
        for sy in (-1, 1):
            part('cube', root, (0, sy * (D - 0.03), z0 + H + 0.01), (W + 0.01, 0.05, 0.03), gold(), smooth=False)
        for sx in (-1, 1):
            part('cube', root, (sx * (W - 0.03), 0, z0 + H + 0.01), (0.05, D + 0.01, 0.03), gold(), smooth=False)
    else:
        part('cube', root, (0, 0, z0 + H + 0.01), (W + 0.01, D + 0.01, 0.03), gold(), smooth=False)  # friso no alto


def lock(root, z):
    """Fecho de ouro com o buraco da chave, de frente para a câmera."""
    part('cube', root, (0, -D - 0.01, z), (0.16, 0.03, 0.2), gold(), smooth=False)
    part('cyl', root, (0, -D - 0.045, z + 0.02), (0.045, 0.02, 0.045), mat(DARK, 0.5), rot=(PI / 2, 0, 0))
    part('cube', root, (0, -D - 0.045, z - 0.05), (0.014, 0.02, 0.05), mat(DARK, 0.5), smooth=False)


def lid(parent):
    """Tampa em meia-lua, deitada ao longo de X, com as faixas de ouro."""
    part('cyl', parent, (0, 0, 0), (0.4, D + 0.01, W), mat(LACQUER_LIGHT, 0.3), rot=(0, PI / 2, 0))
    for sx in (-1, 1):
        part('cyl', parent, (sx * 0.55, 0, 0), (0.425, D + 0.03, 0.075), gold(), rot=(0, PI / 2, 0))


def chest_closed():
    root = joint('root', None, (0, 0, -0.42))
    body(root)
    z_top = 0.12 + H
    pivot = joint('pivot', root, (0, 0, z_top))
    lid(pivot)
    lock(root, z_top - 0.08)
    return root


def chest_open():
    root = joint('root', None, (0, 0, -0.55))
    body(root, open_top=True)
    z_top = 0.12 + H
    # interior brilhando e moedas
    part('cube', root, (0, 0, z_top - 0.01), (W - 0.06, D - 0.06, 0.02), mat('#3a1209', 0.7), smooth=False)
    part('sphere', root, (0, -0.02, z_top + 0.02), (W - 0.22, D - 0.2, 0.07), mat(GOLD, 0.25, 0.6))
    coin = mat('#ffe27a', 0.25, 0.9)
    for x, y, z, s in ((-0.4, -0.12, 0.2, 0.1), (0.0, 0.05, 0.27, 0.11), (0.38, -0.05, 0.21, 0.1), (-0.12, -0.18, 0.25, 0.09), (0.2, 0.15, 0.22, 0.09)):
        part('cyl', root, (x, y, z_top + z), (s, s, 0.02), coin, rot=(PI / 2.6, 0.3, 0.0))
    glow = mat('#fff2b0', 0.4, 2.4)
    for x, y, z, s in ((-0.45, -0.1, 0.42, 0.05), (0.05, 0.0, 0.6, 0.07), (0.42, -0.05, 0.45, 0.05), (-0.18, 0.1, 0.75, 0.04), (0.28, 0.12, 0.8, 0.035)):  # faíscas subindo
        part('sphere', root, (x, y, z_top + z), s, glow)
    # tampa aberta para trás, presa na dobradiça do fundo
    pivot = joint('pivot', root, (0, D, z_top))
    pivot.rotation_euler = (-math.radians(128), 0, 0)
    inner = joint('inner', pivot, (0, -D, 0))
    part('cube', inner, (0, 0, 0.0), (W, D, 0.06), mat(LACQUER_LIGHT, 0.3), smooth=False)  # tampa vista de lado: placa
    for sx in (-1, 1):
        part('cube', inner, (sx * 0.55, 0, 0.0), (0.075, D + 0.02, 0.075), gold(), smooth=False)
    lock(root, z_top - 0.08)
    return root


# nome: (modelo, pixels por unidade): o aberto é mais alto, então recebe menos zoom
CHESTS = {'bau': (chest_closed, 50), 'bau-aberto': (chest_open, 38)}


if __name__ == '__main__':
    what = ARGS[0]
    names = list(CHESTS) if what == 'all' else [ARGS[1]]
    out = ARGS[1] if what == 'all' else ARGS[2]
    for n in names:
        builder, ppu = CHESTS[n]
        HB.render_one(n, builder, ppu, out, 128, 55)
