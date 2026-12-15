#!/usr/bin/env python3
"""Renderiza as skins dos heróis no Blender e monta as folhas de sprites.

Uso:
  python3 tools/gerar-skins.py                  # todas as skins de skins_data.py
  python3 tools/gerar-skins.py akari-oni        # só uma
  python3 tools/gerar-skins.py --emotes         # só os emotes (emotes.png) de todas as skins e dos uniformes originais

Para cada skin gera, em assets/sprites/heroes/<herói>/skins/<skin>/:
  idle.png (4 quadros x 8 direções), run.png (6 x 8) e menu.webp (versão de 288 px para o menu).
Precisa do Blender (BLENDER=/caminho/blender) e do ImageMagick (magick).
"""
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.join(RAIZ, 'tools', 'blender'))
import skins_data  # noqa: E402

BLENDER = os.environ.get('BLENDER', '/opt/homebrew/bin/blender')
SCRIPT = os.path.join(RAIZ, 'tools', 'blender', 'herois.py')


def rodar(cmd):
    subprocess.run(cmd, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def zoom_de(skin):
    """Épicas e lendárias têm asas, caudas e halos que passam do quadro normal: ganham um quadro 1,5x maior (o herói segue do mesmo tamanho)."""
    return 1.5 if skins_data.SKINS.get(skin, {}).get('rarity') in ('epica', 'lendaria') else 1


def gerar_emotes(alvo):
    """emotes.png: 6 quadros x 4 emotes (aceno, comemorar, reverência, desafio), de frente. `alvo` é uma skin ou um herói."""
    heroi = alvo.split('-')[0]
    saida = os.path.join(RAIZ, 'assets', 'sprites', 'heroes', heroi) if alvo == heroi else os.path.join(RAIZ, 'assets', 'sprites', 'heroes', heroi, 'skins', alvo)
    os.makedirs(saida, exist_ok=True)
    extra = [] if alvo == heroi else [f'--skin={alvo}']
    with tempfile.TemporaryDirectory() as tmp:
        z = zoom_de(alvo)
        rodar([BLENDER, '-b', '-P', SCRIPT, '--', heroi, tmp, '--only=emotes', f'--size={round(128 * z)}', f'--zoom={z}', *extra])
        ordem = [f'{nome}_f{i}.png' for nome in EMOTES for i in range(6)]
        rodar(['bash', '-c', f'set -o pipefail; cd {tmp} && magick montage {" ".join(ordem)} -tile 6x4 -geometry {round(128 * z)}x{round(128 * z)}+0+0 -background none miff:- | magick - -dither None -colors 256 -strip PNG8:{saida}/emotes.png'])
    return alvo


EMOTES = ['aceno', 'comemorar', 'reverencia', 'desafio']


def gerar(skin):
    heroi = skin.split('-')[0]
    saida = os.path.join(RAIZ, 'assets', 'sprites', 'heroes', heroi, 'skins', skin)
    os.makedirs(saida, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        jogo, menu = os.path.join(tmp, 'jogo'), os.path.join(tmp, 'menu')
        z = zoom_de(skin)
        rodar([BLENDER, '-b', '-P', SCRIPT, '--', heroi, jogo, f'--skin={skin}', f'--size={round(128 * z)}', f'--zoom={z}'])
        rodar([BLENDER, '-b', '-P', SCRIPT, '--', heroi, menu, f'--skin={skin}', f'--size={round(288 * z)}', f'--zoom={z}', '--only=idle'])
        for anim, colunas in (('idle', 4), ('run', 6)):
            rodar(['bash', '-c', f'set -o pipefail; cd {jogo} && magick montage {anim}_d*_f*.png -tile {colunas}x8 -geometry {round(128 * z)}x{round(128 * z)}+0+0 -background none miff:- | magick - -dither None -colors 256 -strip PNG8:{saida}/{anim}.png'])
        rodar(['bash', '-c', f'cd {menu} && magick montage idle_d*_f*.png -tile 4x8 -geometry {round(288 * z)}x{round(288 * z)}+0+0 -background none -quality 90 {saida}/menu.webp'])
    gerar_emotes(skin)
    return skin


if __name__ == '__main__':
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if '--emotes' in sys.argv:
        alvos = args or ['akari', 'daichi', 'yumi', *skins_data.SKINS]
        with ThreadPoolExecutor(max_workers=4) as pool:
            for pronto in pool.map(gerar_emotes, alvos):
                print('emotes ok', pronto, flush=True)
        sys.exit(0)
    skins = args or list(skins_data.SKINS)
    with ThreadPoolExecutor(max_workers=4) as pool:
        for pronto in pool.map(gerar, skins):
            print('ok', pronto, flush=True)
