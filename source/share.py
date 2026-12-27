#!/usr/bin/env python3
"""Draws the ready pictures: the 3D things for phones without a graphics chip, the picture that WhatsApp
and LinkedIn show for each page, and the small icon in the browser tab.

    pip install playwright pillow
    python3 source/share.py            (needs Google Chrome)
"""
import base64
import html
import io
import shutil
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

import words as w

HERE = Path(__file__).parent
OUT = HERE.parent / 'assets'
CHROME = next(filter(None, map(shutil.which, ('google-chrome', 'chromium', 'chrome'))), None)
FLAGS = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']
SHAPES = 'robot pin letter bubble phone paper film box heart burger cap server store cloud'.split()
FACE = '''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 18V9" stroke="#8a90a2" stroke-width="3.4"/><circle cx="32" cy="7" r="5" fill="#ff7a24"/>
<rect x="1" y="29" width="8" height="16" rx="4" fill="#245cff"/><rect x="55" y="29" width="8" height="16" rx="4" fill="#245cff"/>
<rect x="5" y="16" width="54" height="42" rx="16" fill="#f3f5fb" stroke="#c9cfdf"/><rect x="11" y="23" width="42" height="28" rx="11" fill="#06070d"/>
<rect x="20" y="30" width="7" height="13" rx="3.5" fill="#6ee2ff"/><rect x="37" y="30" width="7" height="13" rx="3.5" fill="#6ee2ff"/></svg>'''
CSS = '''@font-face{font-family:B;src:url(big.woff2);font-weight:700 900;font-stretch:75% 125%}@font-face{font-family:T;src:url(text.woff2);font-weight:400 700}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;overflow:hidden;background:#000;color:#fff;font:500 31px/1.35 T;position:relative}
.glow{position:absolute;right:-60px;top:-40px;width:720px;height:720px;background:radial-gradient(closest-side,rgba(44,92,255,.5),rgba(70,60,220,.2) 60%,transparent)}
img{position:absolute;right:26px;top:40px;width:560px;height:560px}.who{position:absolute;left:64px;top:54px;font:800 32px B;letter-spacing:-.03em}
.say{position:absolute;left:64px;bottom:62px;width:600px}h1{font:850 104px/.93 B;letter-spacing:-.045em}p{margin-top:24px;color:#c4c4cc;text-wrap:balance}'''


def main():
    (OUT / 'share').mkdir(exist_ok=True)
    (OUT / 'shape').mkdir(exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=CHROME, args=FLAGS)
        g = b.new_page(viewport={'width': 1200, 'height': 630})
        blank = OUT / '_blank.html'
        blank.write_text('<!doctype html><meta charset="utf-8">')
        g.goto(blank.as_uri())
        g.add_script_tag(path=str(HERE / 'object.js'))
        g.evaluate("()=>new Promise(ok=>{const c=document.createElement('canvas');c.width=c.height=1100;Thing.make(c,{keep:true,any:true},t=>{window.T=t;window.C=c;ok(!!t)})})")
        draw = lambda n, light, yaw=-.3: Image.open(io.BytesIO(base64.b64decode(g.evaluate(
            "([n,l,y])=>{T.draw({a:n,b:n,t:0,time:3.4,light:l,yaw:y,pitch:.17,mood:l?4:0});return C.toDataURL('image/png')}", [n, light, yaw]).split(',')[1]))).convert('RGBA')
        big = {}
        for n in SHAPES:
            draw(n, 0 if n in ('phone', 'robot') else 1, -.5 if n == 'box' else -.3).resize((620, 620), Image.LANCZOS).save(OUT / f'shape/{n}.webp', quality=78, method=6)
            big[n] = draw(n, 0, -.5 if n == 'box' else -.34)
        pages = {'home': ('I build AI that talks.', 'AI and backend engineer in Lahore', 'robot', 112)}
        for q in w.PAGES:
            longest = max(map(len, q['n'].split()))
            pages[q['slug']] = (q['n'], q['tag'], w.SHAPE[q['slug']], 104 if longest < 10 else 92)
        for name, (t, d, shape, size) in pages.items():
            f = io.BytesIO()
            big[shape].save(f, 'PNG')
            blank.write_text(f'<!doctype html><meta charset="utf-8"><style>{CSS}</style><i class="glow"></i><img src="data:image/png;base64,{base64.b64encode(f.getvalue()).decode()}">'
                             f'<div class="who">Hafiz Muhammad</div><div class="say"><h1 style="font-size:{size}px">{html.escape(t)}</h1><p>{html.escape(d)}</p></div>', encoding='utf-8')
            g.goto(blank.as_uri())
            g.evaluate('document.fonts.ready')
            g.wait_for_timeout(200)
            Image.open(io.BytesIO(g.screenshot())).convert('RGB').save(OUT / f'share/{name}.jpg', quality=86, optimize=True, progressive=True)
        (OUT / 'icon.svg').write_text(FACE)
        for size, back in ((32, 'transparent'), (180, '#000')):
            c = b.new_page(viewport={'width': size, 'height': size})
            pad = 0 if size == 32 else 26
            c.set_content(f'<body style="margin:0;background:{back}"><div style="padding:{pad}px">{FACE.replace("<svg ", f"<svg width={size - 2 * pad} height={size - 2 * pad} ")}</div>')
            c.screenshot(path=str(OUT / f'icon-{size}.png'), omit_background=size == 32)
        blank.unlink()
        b.close()


if __name__ == '__main__':
    main()
