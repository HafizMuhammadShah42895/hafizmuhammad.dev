#!/usr/bin/env python3
"""Builds the website: 1 home page and 10 project pages, plain HTML with no framework.

    pip install jinja2 pillow
    python3 source/build.py

words.py      all the text              object.js     the 3D things (robot, map pin, letter ...)
page-*.html   the page templates        site.css/js   the look and the movement
"""
import hashlib
import html
import json
import re
from pathlib import Path
from urllib.parse import quote
from jinja2 import Environment, FileSystemLoader
from PIL import Image
import words as w

HERE = Path(__file__).parent
OUT = HERE.parent
env = Environment(loader=FileSystemLoader(HERE), autoescape=False)
env.globals['logos'] = json.loads((HERE / 'logos.json').read_text())
parts = env.get_template('parts.html').module
REACH = [(k, n, quote(h) if k == 'cv' else h, t) for k, n, h, t in w.REACH]


def css():
    s = (HERE / 'site.css').read_text()
    s = re.sub(r'/\*.*?\*/', '', s, flags=re.S)
    return re.sub(r'\s*\n\s*', '', s)


def person():
    return json.dumps({'@context': 'https://schema.org', '@type': 'Person', 'name': 'Hafiz Muhammad', 'jobTitle': 'AI and backend engineer', 'url': w.SITE,
                       'email': 'mailto:' + w.EMAIL, 'address': {'@type': 'PostalAddress', 'addressLocality': 'Lahore', 'addressCountry': 'PK'},
                       'sameAs': [w.LINKEDIN, w.GITHUB]}, ensure_ascii=False)


def head(title, about, url, share, extra=''):
    e = lambda s: html.escape(s, quote=True)
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(about)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#000000">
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
<link rel="preload" href="assets/big.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="assets/text.woff2" as="font" type="font/woff2" crossorigin>
<style>{css()}</style>
<script src="assets/site.js" defer></script>
<script type="speculationrules">{{"prefetch":[{{"where":{{"href_matches":"*.html"}},"eagerness":"moderate"}}]}}</script>
{extra}</head>
'''


def bodies():
    talk = parts.talk(REACH, w.EMAIL)
    out = {'index': env.get_template('page-home.html').render(roll=w.ROLL, belt=w.BELT, live=w.LIVE, more=w.MORE, story=w.STORY, story2=w.STORY2, nums=w.NUMS, jobs=w.JOBS, cards=w.CARDS, shapes=w.SHAPE, codes={p['slug']: p.get('code', '') for p in w.PAGES},
                                                               certs=w.CERTS, talk=talk)}
    live = {p['slug'] for p in w.LIVE}
    for i, p in enumerate(w.PAGES):
        shot = OUT / f'assets/{p["slug"]}.webp'
        out[p['slug']] = env.get_template('page-project.html').render(p=p, shape=w.SHAPE[p['slug']], live=p['slug'] in live, shot=Image.open(shot).size if shot.exists() else None,
                                                                      nxt=w.PAGES[(i + 1) % len(w.PAGES)], talk=talk)
    return out


def build():
    # a short mark of the content in the address, so that nobody keeps an old script after a change
    mark = lambda t: hashlib.sha256(t.encode()).hexdigest()[:8]
    thing = (HERE / 'object.js').read_text(encoding='utf-8')
    site = (HERE / 'site.js').read_text(encoding='utf-8').replace('CHAT_HOST', w.CHAT[0]).replace('CHAT_ID', w.CHAT[1]).replace('assets/object.js', f'assets/object.js?v={mark(thing)}')
    (OUT / 'assets/object.js').write_text(thing, encoding='utf-8')
    (OUT / 'assets/site.js').write_text(site, encoding='utf-8')
    names = {p['slug']: p for p in w.PAGES}
    for slug, body in bodies().items():
        home = slug == 'index'
        p = names.get(slug)
        title = w.TITLE if home else f'{p["n"]}: {p["tag"][0].lower() + p["tag"][1:]} | Hafiz Muhammad'
        h = head(title, w.ABOUT if home else p['lead'], w.SITE if home else f'{w.SITE}{slug}.html', 'home' if home else slug,
                 f'<script type="application/ld+json">{person()}</script>\n' if home else '')
        text = h + '<body>\n' + parts.header(w.NAV, REACH, '' if home else './') + parts.thing() + body + '\n</body>\n</html>\n'
        text = re.sub(r'\n\s*\n+', '\n', text).replace('assets/site.js', f'assets/site.js?v={mark(site)}')
        (OUT / f'{slug}.html').write_text(text, encoding='utf-8')
        print(f'{slug}.html', round(len(text) / 1024), 'KB')


if __name__ == '__main__':
    build()
