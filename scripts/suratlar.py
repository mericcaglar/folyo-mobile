#!/usr/bin/env python3
"""Karakter atlaslarını tek tek surat dosyalarına böler ve haritasını yazar.

Atlas ya da karakter listesi değişince mobile klasöründe çalıştır: python3 scripts/suratlar.py
Neden: bir atlas açılınca 14 MB tutar. Aynı ekranda birkaç surat olunca Android'in
doku belleği taşıyor, her kare baştan yükleniyordu.
"""
import os
import re
from concurrent.futures import ProcessPoolExecutor

from PIL import Image

SRC, OUT, MAP = 'assets/karakter', 'assets/surat', 'src/shared/character-faces.ts'
GRID, CELL = 8, 240


def cut(job):
    face, ids = job
    atlas = Image.open(f'{SRC}/{face}.webp').convert('RGBA')
    for i, name in enumerate(ids):
        x, y = i % GRID * CELL, i // GRID * CELL
        os.makedirs(f'{OUT}/{name}', exist_ok=True)
        atlas.crop((x, y, x + CELL, y + CELL)).save(f'{OUT}/{name}/{face}.webp', quality=90, alpha_quality=95, method=6)


if __name__ == '__main__':
    source = open('src/shared/characters.ts', encoding='utf8').read()
    ids = re.findall(r"^  \{ id: '([a-z]+)'", source, re.M)
    faces = re.findall(r"'([a-z]+)'", re.search(r'FACE_IDS = \[(.*?)\]', source, re.S)[1])
    with ProcessPoolExecutor(4) as pool:
        list(pool.map(cut, [(face, ids) for face in faces]))
    lines = ['// scripts/suratlar.py yazar, elle değiştirme.', 'export const CHARACTER_FACES = {']
    for name in ids:
        lines.append(f'  {name}: {{')
        lines += [f"    {face}: require('@/assets/surat/{name}/{face}.webp')," for face in faces]
        lines.append('  },')
    open(MAP, 'w', encoding='utf8').write('\n'.join(lines + ['};', '']))
    print(len(ids), 'karakter,', len(faces), 'surat')
