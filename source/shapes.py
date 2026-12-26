"""The drawn parts: one tile shape (an 8-point star), one icon family, the city map and the arch."""
import math
import random
import re

CTA, TUR, INK, WHT = '#FFB81C', '#17BEBB', '#0B1440', '#F6F9FF'


def pts(cx, cy, R, ratio=0.7654):
    return [(cx + (R if k % 2 == 0 else R * ratio) * math.cos(math.radians(k * 22.5)),
             cy + (R if k % 2 == 0 else R * ratio) * math.sin(math.radians(k * 22.5))) for k in range(16)]


def P_(l):
    return 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in l) + 'Z'


def star(cx, cy, R, ratio=0.7654):
    return P_(pts(cx, cy, R, ratio))


def facets(cx, cy, R):
    p = pts(cx, cy, R)
    L = D = ''
    for k in range(16):
        a, b = p[k], p[(k + 1) % 16]
        t = f'M{cx:.1f} {cy:.1f}L{a[0]:.1f} {a[1]:.1f}L{b[0]:.1f} {b[1]:.1f}Z'
        if k % 2 == 0:
            L += t
        else:
            D += t
    return L, D


def wall_pattern(pid, P):
    c = P / 2
    L, D = facets(c, c, c)
    return (f'<pattern id="{pid}" width="{P}" height="{P}" patternUnits="userSpaceOnUse">'
            f'<path class="w1" d="{star(c, c, c)}"></path><path d="{L}" fill="#ffffff" fill-opacity=".045"></path>'
            f'<path d="{D}" fill="#000000" fill-opacity=".08"></path><path class="w2" d="{star(c, c, c)}"></path>'
            f'<path class="w3" d="{star(c, c, c * .6)}"></path></pattern>')


def line_pattern(pid, P, cls):
    c = P / 2
    return (f'<pattern id="{pid}" width="{P}" height="{P}" patternUnits="userSpaceOnUse">'
            f'<path class="{cls}" d="{star(c, c, c)}"></path><path class="{cls}" d="{star(c, c, c * .6)}"></path></pattern>')


def tile_defs(R=40):
    L, D = facets(0, 0, R)
    return (f'<g id="tp"><path d="{star(0, 0, R)}" fill="{TUR}"></path><path d="{L}" fill="#ffffff" fill-opacity=".20"></path>'
            f'<path d="{D}" fill="#06104A" fill-opacity=".10"></path><path class="wc" d="{star(0, 0, R * .62)}"></path>'
            f'<path d="{star(0, 0, R * .36)}" fill="{TUR}"></path></g>'
            f'<g id="tn"><path d="{star(0, 0, R)}" fill="{CTA}"></path><path d="{L}" fill="#ffffff" fill-opacity=".28"></path>'
            f'<path d="{D}" fill="#7A3E00" fill-opacity=".14"></path><path d="{star(0, 0, R * .8)}" fill="{WHT}"></path></g>'
            f'<g id="tq"><path d="{star(0, 0, R)}" fill="{TUR}"></path><path d="{L}" fill="#ffffff" fill-opacity=".22"></path>'
            f'<path d="{D}" fill="#06104A" fill-opacity=".12"></path><path d="{star(0, 0, R * .8)}" fill="{WHT}"></path></g>')


# ---------- icons ----------
class Icons:
    """Phosphor icons in two colours. Only the icons a page really uses go into that page."""

    def __init__(self, folder):
        self.folder, self.used = folder, {}

    def body(self, name):
        b = re.search(r'<svg[^>]*>(.*)</svg>', (self.folder / f'{name}.svg').read_text(), re.S).group(1)
        b = re.sub(r'<path([^>]*?) opacity="0\.2"([^>]*?)/>', r'<path class="tn"\1\2></path>', b)
        return re.sub(r'<(path|circle|rect|line|polyline|polygon)([^>]*?)/>', r'<\1\2></\1>', b)

    def __call__(self, name, cls=''):
        self.used[name] = 1
        return f'<svg class="i{" " + cls if cls else ""}" viewBox="0 0 256 256" aria-hidden="true"><use href="#i-{name}"></use></svg>'

    def sprite(self):
        return ''.join(f'<symbol id="i-{n}" viewBox="0 0 256 256">{self.body(n)}</symbol>' for n in sorted(self.used))


def startile(ic, name, kind='n', cls=''):
    """An icon on a star tile, any size (CSS sets the size)."""
    ic.used[name] = 1
    return (f'<svg class="st{" " + cls if cls else ""}" viewBox="-40 -40 80 80" aria-hidden="true"><use href="#t{kind}"></use>'
            f'<svg x="-19" y="-19" width="38" height="38" viewBox="0 0 256 256"><use href="#i-{name}"></use></svg></svg>')


# ---------- the city map made of tiles ----------
def city(W=800, H=520, P=40, seed=7):
    rnd = random.Random(seed)
    o = ''
    g = 6
    for r in range(-1, H // P + 1):
        for c in range(-1, W // P + 1):
            x, y = c * P + g / 2, r * P + g / 2
            s = P - g
            k = 7
            shade = rnd.choice(['m1', 'm1', 'm1', 'm2', 'm2', 'm3'])
            o += (f'<path class="{shade}" d="M{x + k:.0f} {y:.0f}H{x + s - k:.0f}L{x + s:.0f} {y + k:.0f}V{y + s - k:.0f}L{x + s - k:.0f} {y + s:.0f}'
                  f'H{x + k:.0f}L{x:.0f} {y + s - k:.0f}V{y + k:.0f}Z"></path>')
    o += '<path class="rd" d="M-20 120H200L300 220H520L640 100H820M120 -20V200L240 320V540M-20 400H160L280 280H440L560 400V540M440 -20V100L560 220V300L680 420H820"></path>'
    o += '<path class="rl" d="M-20 120H200L300 220H520L640 100H820M120 -20V200L240 320V540M-20 400H160L280 280H440L560 400V540M440 -20V100L560 220V300L680 420H820"></path>'
    o += '<path class="cn" d="M-20 480L180 280V160L340 0V-20"></path>'
    o += f'<path class="pk" d="{star(360, 400, 62)}"></path><path class="pk2" d="{star(360, 400, 38)}"></path>'
    return o


PIN = 'M0 0C-5 -12 -19 -18 -19 -33C-19 -44 -10.5 -52 0 -52C10.500 -52 19 -44 19 -33C19 -18 5 -12 0 0Z'


def pin(x, y, kind, delay):
    return (f'<g transform="translate({x} {y})"><g class="an pin {kind}" style="animation-delay: {delay}s"><path d="{PIN}"></path>'
            f'<path class="ps" d="{star(0, -33, 10)}"></path></g></g>')


def arch(w, h, x=0, y=0):
    """A pointed Mughal arch: straight sides, soft shoulders, a point on top."""
    s = w * .52
    m = w / 2
    return (f'M{x:.1f} {y + h:.1f}V{y + s:.1f}C{x:.1f} {y + s * .55:.1f} {x + w * .20:.1f} {y + s * .36:.1f} {x + w * .36:.1f} {y + s * .20:.1f}'
            f'C{x + w * .43:.1f} {y + s * .13:.1f} {x + w * .47:.1f} {y + s * .07:.1f} {x + m:.1f} {y:.1f}'
            f'C{x + w * .53:.1f} {y + s * .07:.1f} {x + w * .57:.1f} {y + s * .13:.1f} {x + w * .64:.1f} {y + s * .20:.1f}'
            f'C{x + w * .80:.1f} {y + s * .36:.1f} {x + w:.1f} {y + s * .55:.1f} {x + w:.1f} {y + s:.1f}V{y + h:.1f}Z')
