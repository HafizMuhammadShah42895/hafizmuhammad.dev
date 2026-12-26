#!/usr/bin/env python3
"""Builds the website: 1 home page and 10 project pages, plain HTML with no framework.

    pip install jinja2
    python3 source/build.py

words.py      all the text            shapes.py     the tiles, the map and the icons
page-*.html   the page templates      site.css/js   the look and the small animations
"""
import html
import json
import math
import random
import re
from pathlib import Path
from urllib.parse import quote

from jinja2 import Environment, FileSystemLoader

import words as w
from shapes import Icons, arch, city, line_pattern, pin, star, startile, tile_defs, wall_pattern

HERE = Path(__file__).parent
OUT = HERE.parent
env = Environment(loader=FileSystemLoader(HERE), autoescape=False)
LETTERS = json.loads((HERE / 'lettering.json').read_text())
CV = quote(w.CV)


# ---------- the sample run on the first screen ----------
def tiles(route, nodes, delays, size):
    at = lambda c: (size * c[0] + size // 2, size * c[1] + size // 2)
    return [dict(k='tn' if i in nodes else 'tp', x=at(c)[0], y=at(c)[1], d=delays[i]) for i, c in enumerate(route)]


def laptop_run(size=80):
    route = [(0, 1), (1, 1), (2, 1), (3, 1), (3, 2), (3, 3), (4, 3), (5, 3), (6, 3), (6, 4), (6, 5), (5, 5), (4, 5), (3, 5)]
    nodes = [0, 3, 5, 8, 10, 13]
    delays = [.80, 1.15, 1.30, 1.50, 1.95, 2.15, 2.60, 2.75, 2.95, 3.40, 3.60, 4.20, 4.35, 4.55]
    path = tiles(route, nodes, delays, size)
    # where the label sits: below, right, left, above (right aligned), below (right aligned), below
    place = ['b', 'r', 'l', 'e', 'f', 'b']
    runs = {}
    for r in w.RUNS:
        runs[r['k']] = []
        for j, (icon, name, what, _) in enumerate(r['n']):
            t = path[nodes[j]]
            x, y, d = t['x'], t['y'], t['d'] + .12
            left, top = {'b': (x - 95, y + 45), 'e': (x - 150, y - 84), 'f': (x - 150, y + 45), 'r': (x + 50, y - 20), 'l': (x - 240, y - 20)}[place[j]]
            runs[r['k']].append(dict(icon=icon, t=name, s=what, x=x, y=y, d=round(d, 2), d2=round(d + .1, 2),
                                     p=place[j].replace('f', 'e'), box=f'left: {left}px; top: {top}px'))
    return path, runs


def phone_run(size=58):
    route = [(0, 0), (1, 0), (2, 0), (3, 0), (4, 0), (5, 0), (5, 1), (5, 2), (4, 2), (3, 2), (2, 2), (1, 2), (0, 2)]
    nodes = [0, 2, 5, 7, 9, 12]
    delays = [.80, 1.15, 1.45, 1.90, 2.05, 2.25, 2.70, 2.90, 3.35, 3.60, 4.15, 4.30, 4.50]
    path = tiles(route, nodes, delays, size)
    runs = {}
    for r in w.RUNS:
        runs[r['k']] = []
        for j, (icon, _, _, name) in enumerate(r['n']):
            t = path[nodes[j]]
            x, y, d = t['x'], t['y'], t['d'] + .12
            top = y - 49 if j == 2 else y + 31
            runs[r['k']].append(dict(icon=icon, t=name, x=x, y=y, d=round(d, 2), d2=round(d + .1, 2), box=f'left: {x - 52}px; top: {top}px'))
    return path, runs


# ---------- small drawn parts ----------
def edge(cls):
    """The row of half tiles between two parts of the page."""
    return f'<svg class="edge" aria-hidden="true"><rect width="100%" height="41" fill="url(#edge-{cls})"></rect></svg>'


def edge_shape(cls, size=80):
    return (f'<pattern id="edge-{cls}" width="{size}" height="{size}" patternUnits="userSpaceOnUse" y="-40">'
            f'<path class="{cls}" d="{star(size / 2, size / 2, size / 2)}"></path></pattern>')


def rosette(ic, size=76):
    """13 tiles around one envelope: the last picture on every page."""
    o, n = '', 0
    for dy in range(-2, 3):
        for dx in range(-2, 3):
            k = abs(dx) + abs(dy)
            if k > 2:
                continue
            kind = 'tn' if k == 0 or (k == 2 and dx * dy == 0) else 'tp'
            delay = .15 + k * .28 + (n % 4) * .05
            n += 1
            o += (f'<g class="an t" style="animation-delay: {delay:.2f}s"><g transform="translate({190 + dx * size} {190 + dy * size}) scale(.95)">'
                  f'<use href="#{kind}"></use></g></g>')
    for (dx, dy), name in {(0, 0): 'envelope-simple', (0, -2): 'phone-call', (2, 0): 'chat-circle-text', (0, 2): 'code', (-2, 0): 'robot'}.items():
        ic.used[name] = 1
        o += (f'<svg x="{171 + dx * size}" y="{171 + dy * size}" width="38" height="38" viewBox="0 0 256 256" color="#0B1440" fill="#0B1440">'
              f'<use href="#i-{name}"></use></svg>')
    return f'<svg class="ros" viewBox="0 0 380 380" aria-hidden="true">{o}</svg>'


def bars(n, low, high, seed):
    """A sound wave: heights and start times."""
    r, o = random.Random(seed), []
    for i in range(n):
        e = .35 + .65 * abs(math.sin(i * .23 + .4)) * (.55 + .45 * abs(math.sin(i * .071 + 1)))
        o.append(dict(h=round(low + (high - low) * e * r.uniform(.55, 1)), d=round(r.uniform(0, 2.1), 2)))
    return o


def arch_box():
    """The arch as a 0 to 1 shape, so it can cut the photo at any size."""
    out = ''
    for cmd, nums in re.findall(r'([MVCZ])([^MVCZ]*)', arch(332, 440)):
        v = [float(x) for x in re.findall(r'-?[\d.]+', nums)]
        if cmd == 'V':
            out += f'V{v[0] / 440:.4f}'
        elif cmd == 'Z':
            out += 'Z'
        else:
            out += cmd + ' '.join(f'{(a / 332 if i % 2 == 0 else a / 440):.4f}' for i, a in enumerate(v))
    return out


# ---------- the page ----------
SIZES = {'@wide': 1400, '@tablet': 1239, '@stack': 999, '@phone': 760}


def styles():
    s = (HERE / 'site.css').read_text()
    for name, px in SIZES.items():
        s = s.replace(name + '{', f'@media (max-width:{px}px){{')
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    s = re.sub(r'\s*\n\s*', '', s)
    return s


def person():
    return json.dumps({
        '@context': 'https://schema.org', '@type': 'Person', 'name': 'Hafiz Muhammad', 'jobTitle': 'AI and backend engineer',
        'url': w.SITE, 'image': w.SITE + 'assets/hafiz.jpg', 'email': 'mailto:' + w.EMAIL,
        'address': {'@type': 'PostalAddress', 'addressLocality': 'Lahore', 'addressCountry': 'PK'},
        'sameAs': [w.LINKEDIN, w.GITHUB]}, ensure_ascii=False)


def head(title, about, url, share):
    e = lambda s: html.escape(s, quote=True)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(about)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#1C39BB">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hafiz Muhammad">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(about)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{w.SITE}assets/share/{share}.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/icon.svg" type="image/svg+xml">
<link rel="icon" href="assets/icon-32.png" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="assets/icon-180.png">
<link rel="preload" href="assets/head.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/text.woff2" as="font" type="font/woff2" crossorigin>
<script>try{{if(localStorage.getItem('theme')==='night')document.documentElement.className='night'}}catch(e){{}}</script>
<style>{styles()}</style>
<noscript><style>@media (max-width:1239px){{.menu{{display:none}}.sheet{{display:block;position:static}}}}</style></noscript>
<script src="assets/site.js" defer></script>
<script type="speculationrules">{{"prefetch":[{{"where":{{"href_matches":"*.html"}},"eagerness":"moderate"}}]}}</script>
'''


def page(template, title, about, url, share, contact, up='', ec='e2', extra='', **data):
    ic = Icons(HERE / 'icons')
    st = lambda name, kind='n': startile(ic, name, kind)
    parts = env.get_template('parts.html').module
    top = parts.header(ic, star, w.NAV, up, CV)
    body = env.get_template(template).render(ic=ic, st=st, star=star, arch=arch, edge=edge, city=city(), nikah=LETTERS['nikah'], name=LETTERS['name'],
                                             pins=[pin(120, 120, '', .3), pin(300, 220, '', .5), pin(240, 330, 't', .7), pin(400, 60, 'x', .9),
                                                   pin(520, 222, '', 1.1), pin(160, 400, 'x', 1.3), pin(440, 282, 't', 1.5)],
                                             bars=bars(64, 16, 104, 3), wave=bars(58, 8, 54, 8),
                                             typed='Let’s move the meeting to Friday, and share the designs before then.'.split(), **data)
    foot = parts.contact(ic, st, w, contact, edge, rosette(ic), ec, CV)
    used = body + foot
    shapes = {'wall': wall_pattern('wall', 80), 'wallp': wall_pattern('wallp', 58), 'lat2': line_pattern('lat2', 80, 'k2'),
              'lat3': line_pattern('lat3', 80, 'k2'), 'lat4': line_pattern('lat4', 80, 'k4'), 'lat5': line_pattern('lat5', 40, 'k5')}
    defs = ''.join(v for k, v in shapes.items() if f'url(#{k})' in used) + tile_defs(40)
    defs += ''.join(edge_shape(k) for k in ('wc', 'wc2', 'e1', 'e2', 'e3') if f'url(#edge-{k})' in used)
    if 'archbox' in used or template == 'page-home.html':
        defs += f'<clipPath id="archbox" clipPathUnits="objectBoundingBox"><path d="{arch_box()}"></path></clipPath>'
    return (head(title, about, url, share) + extra + '</head>\n<body>\n<div class="site">\n'
            + f'<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>{defs}{ic.sprite()}</defs></svg>\n'
            + top + '\n' + body + '\n' + foot + '\n</div>\n</body>\n</html>\n')


def build():
    lap_tiles, lap_runs = laptop_run()
    pho_tiles, pho_runs = phone_run()
    first = dict((s, k.split()) for g in w.SKILLS for s, k in g[2])[w.FIRST_SKILL]
    out = {'index.html': page(
        'page-home.html', w.HOME['title'], w.HOME['about'], w.SITE, 'home', w.HOME['contact'],
        extra=f'<script type="application/ld+json">{person()}</script>\n',
        runs=[dict(r, lap=lap_runs[r['k']], pho=pho_runs[r['k']]) for r in w.RUNS], lap_tiles=lap_tiles, pho_tiles=pho_tiles,
        more=[p for p in w.PAGES if 'row' in p], jobs=w.JOBS, certs=w.CERTS, skills=w.SKILLS, proj=w.PROJ,
        first_skill=w.FIRST_SKILL, first_list=first, photo='assets/hafiz.webp')}
    for i, p in enumerate(w.PAGES):
        out[p['slug'] + '.html'] = page(
            'page-project.html', f'{p["n"]}: {p["tag"][0].lower() + p["tag"][1:]} | Hafiz Muhammad', p['lead'], f'{w.SITE}{p["slug"]}.html', p['slug'],
            p['contact'], up='./', ec='e3', p=p, nxt=w.PAGES[(i + 1) % len(w.PAGES)])
    for name, text in out.items():
        (OUT / name).write_text(text, encoding='utf-8')
    (OUT / 'assets').mkdir(exist_ok=True)
    (OUT / 'assets' / 'site.js').write_text((HERE / 'site.js').read_text(encoding='utf-8'), encoding='utf-8')
    return out


if __name__ == '__main__':
    for name, text in build().items():
        print(f'{name:26}{len(text) / 1024:7.0f} KB')
