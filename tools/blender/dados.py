"""Kizuna Rush: gera js/data/<mapa>.js com a arena e os obstáculos, sem depender do Blender.

Fica fora de mundo.py (que importa o bpy) para um mapa poder gerar os seus dados com o Python comum:
  python3 tools/blender/dotonbori.py dados
"""
import os

UNIT = 32  # pixels do jogo por unidade do Blender


def write_data(outdir, const, script, w_units, h_units, image, obstacles, margin=None, ambient=None, rects=None):
    """Gera js/data/<arquivo>.js: a arena e os obstáculos em pixels do jogo (+y para baixo).

    Cada obstáculo: (tipo, x, y, raio) ou (tipo, x, y, raio, {extras}); extras aceitos: solid=False
    (só enfeite), draw=False (só colisão), sr=raio da sombra (0 desliga). x e y em unidades do Blender,
    com +y para cima (norte). `rects` é opcional: listas nomeadas de retângulos (x, y, w, h), como a água
    de um canal e as pontes, que o jogo usa na regra do mapa."""
    os.makedirs(outdir, exist_ok=True)
    rows = []
    for ob in obstacles:
        kind, x, y, r = ob[:4]
        extra = ob[4] if len(ob) > 4 else {}
        parts = [f"type: '{kind}'", f'x: {round(x * UNIT)}', f'y: {round(-y * UNIT)}', f'r: {round(r * UNIT)}']
        for key in ('solid', 'draw'):
            if key in extra:
                parts.append(f'{key}: {str(extra[key]).lower()}')
        if 'sr' in extra:
            parts.append(f"sr: {round(extra['sr'] * UNIT)}")
        rows.append('    { ' + ', '.join(parts) + ' },')
    lines = [
        f'// Gerado por tools/blender/{script}. Não edite à mão: mude o script e rode de novo.',
        '// Coordenadas em pixels do jogo, com o centro da arena em (0, 0) e y para baixo.',
        '',
        f'export const {const} = {{',
        f'  width: {w_units * UNIT},',
        f'  height: {h_units * UNIT},',
        f"  image: '{image}',",
    ]
    if margin is not None:
        lines.append(f'  margin: {margin},')
    for name, items in (rects or {}).items():
        if len(items) == 1:  # do jeito que o Prettier escreve
            lines.append(f'  {name}: [{js_rect(*items[0])}],')
        else:
            lines += [f'  {name}: [', *[f'    {js_rect(*r)},' for r in items], '  ],']
    lines += ['  obstacles: [', *rows, '  ],', '};', '']
    fname = const.split('_')[0].lower() + '.js'
    with open(os.path.join(outdir, fname), 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines))


def js_rect(x, y, w, h):
    """Retângulo em unidades do Blender (centro, +y para o norte) em texto JS, em pixels do jogo (+y para baixo)."""
    return f'{{ x: {round(x * UNIT)}, y: {round(-y * UNIT)}, w: {round(w * UNIT)}, h: {round(h * UNIT)} }}'
