"""Kizuna Rush: ícones dos emotes (balões que sobem sobre a cabeça do herói).

Quatro ícones vistos de frente, um por emote: coração (aceno), estrela (comemorar), sakura (reverência), chama (desafio).

Uso (sem janela):
  blender -b -P tools/blender/emotes.py -- saida
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import habilidades as HB  # noqa: E402
from herois import joint, mat, part  # noqa: E402

ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
PI = math.pi


def coracao():
    root = joint('root', None)
    m = mat('#ff3d6e', 0.3, 0.25)
    for s in (-1, 1):
        part('sphere', root, (s * 0.33, 0, 0.22), (0.42, 0.25, 0.42), m)
    part('cone', root, (0, 0, -0.24), (0.72, 0.25, 0.62), m, rot=(PI, 0, 0))
    return root


def estrela():
    root = joint('root', None)
    gold = mat('#ffd23f', 0.3, 0.5)
    for k in range(5):
        a = k * 2 * PI / 5
        part('cone', root, (math.sin(a) * 0.4, 0, math.cos(a) * 0.4), (0.3, 0.16, 0.62), gold, rot=(0, a, 0))
    part('sphere', root, (0, 0, 0), (0.46, 0.17, 0.46), gold)
    return root


def sakura():
    root = joint('root', None)
    petal = mat('#ffb7d0', 0.5, 0.25)
    deep = mat('#ff7fa8', 0.5, 0.2)
    for k in range(5):
        a = k * 2 * PI / 5
        part('sphere', root, (math.sin(a) * 0.4, 0, math.cos(a) * 0.4), (0.34, 0.1, 0.36), petal, rot=(0, a, 0))
        part('sphere', root, (math.sin(a) * 0.12, -0.08, math.cos(a) * 0.12), (0.06, 0.03, 0.12), deep, rot=(0, a, 0))
    part('sphere', root, (0, -0.1, 0), (0.11, 0.07, 0.11), mat('#ffe27a', 0.4, 0.6))
    return root


def chama():
    root = joint('root', None)
    red = mat('#ff4a1c', 0.3, 0.9)
    orange = mat('#ff9f1c', 0.3, 1.1)
    yellow = mat('#ffe27a', 0.3, 1.6)
    part('sphere', root, (0, 0, -0.2), (0.5, 0.2, 0.55), red)
    part('cone', root, (0, 0, 0.45), (0.4, 0.2, 0.7), red)
    part('sphere', root, (0, -0.08, -0.22), (0.34, 0.15, 0.4), orange)
    part('cone', root, (0.02, -0.08, 0.28), (0.26, 0.14, 0.5), orange)
    part('sphere', root, (0, -0.16, -0.24), (0.18, 0.1, 0.24), yellow)
    return root


ICONS = {'coracao': coracao, 'estrela': estrela, 'sakura': sakura, 'chama': chama}

if __name__ == '__main__':
    for name, builder in ICONS.items():
        HB.render_one(name, builder, 50, ARGS[0], 128, 90)
