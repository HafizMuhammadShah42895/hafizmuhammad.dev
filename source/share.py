#!/usr/bin/env python3
"""Draws the picture that WhatsApp and LinkedIn show for each page, and the small icon in the browser tab.

    pip install playwright pillow
    python3 source/share.py            (needs Google Chrome)
"""
import io
import shutil
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

import words as w
from shapes import Icons, star, tile_defs, wall_pattern

HERE = Path(__file__).parent
OUT = HERE.parent / 'assets'
LOGO = f'<path d="{star(17, 17, 17)}" fill="#FFB81C"/><path d="{star(17, 17, 10.2)}" fill="#0B1440"/>'
CHROME = next(filter(None, map(shutil.which, ('google-chrome', 'chromium', 'chrome'))), None)

CSS = '''@font-face{font-family:H;src:url(head.woff2)}@font-face{font-family:T;src:url(text.woff2);font-weight:400 750}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#1C39BB;color:#fff;font:600 30px/1.4 T;position:relative}
.w1{fill:#1831A6}.w2{fill:none;stroke:#5F7BF5;stroke-opacity:.46}.w3{fill:#1C39BB;fill-opacity:.55;stroke:#5F7BF5;stroke-opacity:.32}.wc{fill:#1C39BB}.tn{fill:#FFB81C}
svg.wall,svg.art{position:absolute;left:0;top:0}.veil{position:absolute;inset:0;background:linear-gradient(90deg,#1C39BB 46%,transparent 66%)}
.brand{position:absolute;left:64px;top:54px;display:flex;align-items:center;gap:18px;font:800 32px H}
.say{position:absolute;left:64px;bottom:58px;width:690px}h1{font:800 84px/1 H;letter-spacing:-.022em;text-wrap:balance}p{margin-top:24px;color:#DDE5FF;font-weight:500;font-size:31px;text-wrap:balance}'''


def art(ic, middle, four, size=96, x=930, y=315):
    """13 tiles: the icon of the page in the middle, four more at the ends."""
    o = ''
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            k = abs(dx) + abs(dy)
            if k <= 2:
                kind = 'tn' if k == 0 or (k == 2 and dx * dy == 0) else 'tp'
                o += f'<g transform="translate({x + dx * size} {y + dy * size}) scale({size / 80})"><use href="#{kind}"/></g>'
    for (dx, dy), name in zip(((0, 0), (0, -2), (2, 0), (0, 2), (-2, 0)), (middle, *four)):
        ic.used[name] = 1
        o += f'<svg x="{x + dx * size - 24}" y="{y + dy * size - 24}" width="48" height="48" viewBox="0 0 256 256" fill="#0B1440"><use href="#i-{name}"/></svg>'
    return o


def sheet(title, text, middle, four, big, wide=690):
    ic = Icons(HERE / 'icons')
    drawing = art(ic, middle, four)
    return (f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><svg width="0" height="0"><defs>{wall_pattern("wall", 96)}{tile_defs(40)}{ic.sprite()}</defs></svg>'
            f'<svg class="wall" width="1200" height="630"><rect x="-78" y="-21" width="1300" height="700" fill="url(#wall)" transform="translate(18 27)"/></svg><div class="veil"></div>'
            f'<svg class="art" width="1200" height="630">{drawing}</svg><div class="brand"><svg width="46" height="46" viewBox="0 0 34 34">{LOGO}</svg>Hafiz Muhammad</div>'
            f'<div class="say" style="width:{wide}px"><h1 style="font-size:{big}px">{title}</h1><p>{text}</p></div>')


def main():
    (OUT / 'share').mkdir(exist_ok=True)
    (OUT / 'icon.svg').write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34">{LOGO}</svg>')
    pages = {'home': sheet('I build AI agents that call, answer and follow up.', 'AI and backend engineer in Lahore', 'robot', ('phone-call', 'chat-circle-text', 'code', 'books'), 70, 590)}
    for p in w.PAGES:
        four = [f[0] for f in p['flow'] if f[0] != p['icon']][:4]
        pages[p['slug']] = sheet(p['n'], p['tag'], p['icon'], four, 84 if len(p['n']) < 16 else 78)
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        tab = b.new_page(viewport={'width': 1200, 'height': 630})
        f = OUT / '_share.html'
        for name, text in pages.items():
            f.write_text(text, encoding='utf-8')
            tab.goto(f.as_uri())
            tab.wait_for_function('document.fonts.status === "loaded"')
            tab.wait_for_timeout(150)
            Image.open(io.BytesIO(tab.screenshot())).convert('RGB').save(OUT / 'share' / f'{name}.jpg', quality=86, optimize=True, progressive=True)
        for size, pad, back in ((32, 0, 'transparent'), (180, 22, '#1C39BB')):
            f.write_text(f'<body style="margin:0;background:{back}"><svg width="{size - 2 * pad}" height="{size - 2 * pad}" style="display:block;margin:{pad}px" viewBox="0 0 34 34">{LOGO}</svg>')
            tab.set_viewport_size({'width': size, 'height': size})
            tab.goto(f.as_uri())
            tab.screenshot(path=OUT / f'icon-{size}.png', omit_background=True)
        f.unlink()
        b.close()


if __name__ == '__main__':
    main()
