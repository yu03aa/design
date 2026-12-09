"""Tiny SVG helper library for STRATA mockups (stdlib only)."""
import math
from xml.sax.saxutils import escape

# ---------------------------------------------------------------- palette --
# Mirrors design/tokens/tokens.json (semantic layer). alpha is written  '#RRGGBB@0.1'
K = dict(
    app='#0A0A0A', panel='#0F0F0F', raised='#141414', overlay='#181818',
    ctl='#FFFFFF@0.05', ctl_h='#FFFFFF@0.08', ctl_p='#FFFFFF@0.04',
    hover='#FFFFFF@0.05', pressed='#FFFFFF@0.10', sel='#FF4A1C@0.12', sel_m='#FFFFFF@0.08',
    b_sub='#FFFFFF@0.06', b_def='#FFFFFF@0.10', b_str='#FFFFFF@0.20',
    t1='#EDEDED', t2='#A8A8A8', t3='#808080', t_dis='#4A4A4A', t_inv='#0A0A0A',
    acc='#FF4A1C', acc_h='#FF6236', acc_p='#E03D12', acc_sub='#FF4A1C@0.12', acc_mut='#FF4A1C@0.32',
    ok='#52CF8A', warn='#F2B84B', err='#F2486B', info='#4C9AFF',
    white='#FFFFFF', black='#000000', focus='#FFFFFF@0.9',
    gx='#F2486B', gy='#52CF8A', gz='#4C9AFF',
)

SANS = ("Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Helvetica Neue', Arial, "
        "'Hiragino Sans', 'Hiragino Kaku Gothic ProN', 'Noto Sans JP', 'Yu Gothic UI', 'Yu Gothic', Meiryo, sans-serif")
MONO = ("'JetBrains Mono', 'SF Mono', ui-monospace, Menlo, Consolas, 'Hiragino Sans', 'Noto Sans JP', monospace")

_uid = [0]
DEFS = []

def reset():
    _uid[0] = 0
    DEFS.clear()

def uid(prefix='i'):
    _uid[0] += 1
    return f"{prefix}{_uid[0]}"

def paint(spec):
    """'#RRGGBB@0.5' -> ('#RRGGBB', 0.5)"""
    if spec is None:
        return None, None
    if spec in K:
        spec = K[spec]
    if '@' in spec:
        c, a = spec.split('@')
        return c, float(a)
    return spec, None

def f2(v):
    if isinstance(v, float):
        s = f"{v:.2f}".rstrip('0').rstrip('.')
        return s if s != '-0' else '0'
    return str(v)

def attrs(d):
    out = []
    for k, v in d.items():
        if v is None:
            continue
        k = k.rstrip('_').replace('_', '-')
        out.append(f'{k}="{f2(v) if isinstance(v,(int,float)) else v}"')
    return ' '.join(out)

def el(tag, inner=None, **kw):
    a = attrs(kw)
    a = (' ' + a) if a else ''
    if inner is None:
        return f'<{tag}{a}/>'
    return f'<{tag}{a}>{inner}</{tag}>'

def _fp(kw, fill, stroke, sw, op):
    fc, fa = paint(fill) if fill not in (None, 'none') else (fill, None)
    sc, sa = paint(stroke) if stroke not in (None, 'none') else (stroke, None)
    if fc is not None:
        kw['fill'] = fc
    if fa is not None:
        kw['fill_opacity'] = fa
    if sc is not None:
        kw['stroke'] = sc
    if sa is not None:
        kw['stroke_opacity'] = sa
    if sw is not None:
        kw['stroke_width'] = sw
    if op is not None:
        kw['opacity'] = op
    return kw

def rect(x, y, w, h, fill=None, stroke=None, sw=None, rx=None, op=None, **kw):
    kw = _fp(kw, fill if fill is not None else ('none' if stroke else None), stroke, sw, op)
    return el('rect', x=x, y=y, width=w, height=h, rx=rx, **kw)

def hair(x, y, w, h, stroke, rx=None, fill=None, op=None, sw=1):
    """1px inside-aligned border rect (crisp)."""
    return rect(x + sw / 2, y + sw / 2, w - sw, h - sw, fill=fill, stroke=stroke, sw=sw,
                rx=(max(rx - sw / 2, 0) if rx else None), op=op)

def line(x1, y1, x2, y2, stroke, sw=1, dash=None, cap=None, op=None, **kw):
    kw = _fp(kw, None, stroke, sw, op)
    if dash:
        kw['stroke_dasharray'] = dash
    if cap:
        kw['stroke_linecap'] = cap
    return el('line', x1=x1, y1=y1, x2=x2, y2=y2, **kw)

def hline(x1, x2, y, stroke, sw=1, **kw):
    """crisp 1px horizontal rule occupying pixel row y"""
    return line(x1, y + .5, x2, y + .5, stroke, sw, **kw)

def vline(x, y1, y2, stroke, sw=1, **kw):
    return line(x + .5, y1, x + .5, y2, stroke, sw, **kw)

def circle(cx, cy, r, fill=None, stroke=None, sw=None, op=None, **kw):
    kw = _fp(kw, fill if fill is not None else ('none' if stroke else None), stroke, sw, op)
    return el('circle', cx=cx, cy=cy, r=r, **kw)

def ellipse(cx, cy, rx, ry, fill=None, stroke=None, sw=None, op=None, **kw):
    kw = _fp(kw, fill if fill is not None else ('none' if stroke else None), stroke, sw, op)
    return el('ellipse', cx=cx, cy=cy, rx=rx, ry=ry, **kw)

def path(d, fill=None, stroke=None, sw=None, op=None, **kw):
    kw = _fp(kw, fill if fill is not None else ('none' if stroke else None), stroke, sw, op)
    return el('path', d=d, **kw)

def poly(pts, fill=None, stroke=None, sw=None, op=None, **kw):
    s = ' '.join(f"{f2(round(x,2))},{f2(round(y,2))}" for x, y in pts)
    kw = _fp(kw, fill if fill is not None else ('none' if stroke else None), stroke, sw, op)
    return el('polygon', points=s, **kw)

def g(*children, transform=None, clip=None, op=None, mask=None, filt=None, **kw):
    inner = ''.join(c for c in children if c)
    if clip:
        kw['clip_path'] = f'url(#{clip})'
    if mask:
        kw['mask'] = f'url(#{mask})'
    if filt:
        kw['filter'] = f'url(#{filt})'
    return el('g', inner, transform=transform, opacity=op, **kw)

def text(x, y, s, size=11, weight=400, fill='t1', anchor=None, mono=False, ls=None, op=None, **kw):
    fc, fa = paint(fill) if fill != 'none' else ('none', None)
    cls = 'm' if mono else 's'
    extra = dict(kw)
    if 'stroke' in extra:
        sc, sa = paint(extra['stroke'])
        extra['stroke'] = sc
        if sa is not None:
            extra['stroke_opacity'] = sa
    if 'sw' in extra:
        extra['stroke_width'] = extra.pop('sw')
    if fa is not None:
        extra['fill_opacity'] = fa
    return el('text', escape(str(s)), x=x, y=y, font_size=size, font_weight=(weight if weight != 400 else None),
              fill=fc, text_anchor=(anchor if anchor not in (None, 'start') else None),
              letter_spacing=ls, opacity=op, **{'class': cls}, **extra)

def tspans(x, y0, lines, lh, **kw):
    """multi-line text helper -> list of text elements"""
    return ''.join(text(x, y0 + i * lh, s, **kw) for i, s in enumerate(lines))

# defs helpers --------------------------------------------------------------
def clip_rect(x, y, w, h, rx=None):
    i = uid('c')
    DEFS.append(el('clipPath', rect(x, y, w, h, rx=rx), id=i))
    return i

def clip_path(inner):
    i = uid('c')
    DEFS.append(el('clipPath', inner, id=i))
    return i

def lin_grad(stops, x1=0, y1=0, x2=0, y2=1, units='objectBoundingBox', transform=None):
    i = uid('lg')
    st = ''.join(el('stop', offset=o, stop_color=paint(c)[0], stop_opacity=paint(c)[1]) for o, c in stops)
    DEFS.append(el('linearGradient', st, id=i, x1=x1, y1=y1, x2=x2, y2=y2, gradientUnits=units, gradientTransform=transform))
    return i

def rad_grad(stops, cx=.5, cy=.5, r=.5, fx=None, fy=None, units='objectBoundingBox', transform=None):
    i = uid('rg')
    st = ''.join(el('stop', offset=o, stop_color=paint(c)[0], stop_opacity=paint(c)[1]) for o, c in stops)
    DEFS.append(el('radialGradient', st, id=i, cx=cx, cy=cy, r=r, fx=fx, fy=fy, gradientUnits=units, gradientTransform=transform))
    return i

def blur(std):
    i = uid('f')
    DEFS.append(el('filter', el('feGaussianBlur', stdDeviation=std), id=i, x='-50%', y='-50%', width='200%', height='200%'))
    return i

def url(i):
    return f'url(#{i})'

def smoothstep(a, b, x):
    t = min(max((x - a) / (b - a), 0), 1)
    return t * t * (3 - 2 * t)

def document(w, h, body, title, desc, bg=None):
    style = (".s{font-family:%s}.m{font-family:%s;font-variant-numeric:tabular-nums}" % (SANS.replace("'", '"'), MONO.replace("'", '"')))
    head = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">'
            f'<title>{escape(title)}</title><desc>{escape(desc)}</desc>'
            f'<style>{escape(style)}</style>')
    defs = '<defs>' + ''.join(DEFS) + '</defs>' if DEFS else ''
    bgr = rect(0, 0, w, h, fill=bg) if bg else ''
    return head + defs + bgr + body + '</svg>\n'

# ------------------------------------------------------------------ icons --
# 16x16 grid, stroke 1.25, round caps/joins, currentColor. Filled bits use fill="currentColor".
ICONS = {
 'plus': '<path d="M8 3.5v9M3.5 8h9"/>',
 'minus': '<path d="M3.5 8h9"/>',
 'close': '<path d="M4 4l8 8M12 4l-8 8"/>',
 'check': '<path d="M3.5 8.5l3 3 6-7"/>',
 'chevron-down': '<path d="M4 6.5l4 4 4-4"/>',
 'chevron-up': '<path d="M4 9.5l4-4 4 4"/>',
 'chevron-right': '<path d="M6.5 4l4 4-4 4"/>',
 'chevron-left': '<path d="M9.5 4l-4 4 4 4"/>',
 'eye': '<path d="M1.5 8s2.3-4.5 6.5-4.5S14.5 8 14.5 8s-2.3 4.5-6.5 4.5S1.5 8 1.5 8z"/><circle cx="8" cy="8" r="2"/>',
 'eye-off': '<path d="M6.2 3.8A6.6 6.6 0 0 1 8 3.5c4.2 0 6.5 4.5 6.5 4.5s-.8 1.5-2.2 2.8M9.7 12.1A6.6 6.6 0 0 1 8 12.5C3.8 12.5 1.5 8 1.5 8s.9-1.7 2.5-3"/><path d="M2.5 2.5l11 11"/><path d="M6.6 6.6a2 2 0 0 0 2.8 2.8"/>',
 'lock': '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 5 0v2"/>',
 'unlock': '<rect x="3.5" y="7" width="9" height="6.5" rx="1.5"/><path d="M5.5 7V5a2.5 2.5 0 0 1 4.8-1"/>',
 'grip': '<g fill="currentColor" stroke="none"><circle cx="6" cy="4" r=".85"/><circle cx="10" cy="4" r=".85"/><circle cx="6" cy="8" r=".85"/><circle cx="10" cy="8" r=".85"/><circle cx="6" cy="12" r=".85"/><circle cx="10" cy="12" r=".85"/></g>',
 'undo': '<path d="M5.5 3.5l-3 3 3 3"/><path d="M2.5 6.5H9a3.5 3.5 0 0 1 0 7H6"/>',
 'redo': '<path d="M10.5 3.5l3 3-3 3"/><path d="M13.5 6.5H7a3.5 3.5 0 0 0 0 7h3"/>',
 'play': '<path d="M5 3.5v9l7.5-4.5z" fill="currentColor"/>',
 'pause': '<g fill="currentColor" stroke="none"><rect x="4.25" y="3.5" width="2.75" height="9" rx=".6"/><rect x="9" y="3.5" width="2.75" height="9" rx=".6"/></g>',
 'skip-back': '<path d="M4 3.5v9"/><path d="M12.5 3.5v9L6.5 8z" fill="currentColor"/>',
 'loop': '<path d="M3 7.5v-1A2.5 2.5 0 0 1 5.5 4h7"/><path d="M10.5 2l2 2-2 2"/><path d="M13 8.5v1a2.5 2.5 0 0 1-2.5 2.5h-7"/><path d="M5.5 14l-2-2 2-2"/>',
 'duplicate': '<rect x="5.5" y="5.5" width="8" height="8" rx="1.5"/><path d="M3.5 10.5H3A1.5 1.5 0 0 1 1.5 9V3A1.5 1.5 0 0 1 3 1.5h6A1.5 1.5 0 0 1 10.5 3v.5"/>',
 'trash': '<path d="M2.5 4.5h11"/><path d="M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5"/><path d="M4 4.5l.6 8a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8"/><path d="M6.75 7v4M9.25 7v4"/>',
 'move': '<path d="M8 1.5v13M1.5 8h13"/><path d="M6 3.5l2-2 2 2M6 12.5l2 2 2-2M3.5 6l-2 2 2 2M12.5 6l2 2-2 2"/>',
 'rotate': '<path d="M13 8a5 5 0 1 1-1.7-3.75"/><path d="M13 2.5v3h-3"/>',
 'scale': '<path d="M9.5 2.5h4v4M13.5 2.5L9 7M6.5 13.5h-4v-4M2.5 13.5L7 9"/>',
 'snap': '<path d="M3.5 2.5v6a4.5 4.5 0 0 0 9 0v-6"/><path d="M3.5 5.5h3M9.5 5.5h3"/>',
 'help': '<circle cx="8" cy="8" r="6.5"/><path d="M6.2 6.3a1.9 1.9 0 1 1 2.7 1.7c-.6.35-.9.7-.9 1.4"/><circle cx="8" cy="11.4" r=".6" fill="currentColor" stroke="none"/>',
 'settings': '<path d="M2.5 5h6M11.5 5h2M2.5 11h2M7.5 11h6"/><circle cx="10" cy="5" r="1.5"/><circle cx="6" cy="11" r="1.5"/>',
 'export': '<path d="M2.5 9.5v3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-3"/><path d="M8 10V2.5M5 5.5l3-3 3 3"/>',
 'download': '<path d="M2.5 9.5v3a1 1 0 0 0 1 1h9a1 1 0 0 0 1-1v-3"/><path d="M8 2.5V10M5 7l3 3 3-3"/>',
 'folder': '<path d="M1.5 4.5a1 1 0 0 1 1-1h3.2l1.5 1.5h6.3a1 1 0 0 1 1 1v6.5a1 1 0 0 1-1 1h-11a1 1 0 0 1-1-1z"/>',
 'text': '<path d="M3 4.5V3h10v1.5M8 3v10M6 13h4"/>',
 'shape': '<rect x="2.5" y="2.5" width="7" height="7" rx="1"/><circle cx="10.5" cy="10.5" r="3"/>',
 'image': '<rect x="2" y="3" width="12" height="10" rx="1.5"/><circle cx="5.5" cy="6.5" r="1"/><path d="M2.5 12l3.5-3.5 2.5 2.5 2-2 3 3"/>',
 'marks': '<circle cx="8" cy="8" r="3.5"/><path d="M8 1.5v3.5M8 11v3.5M1.5 8H5M11 8h3.5"/>',
 'object3d': '<path d="M8 1.5l5.5 3v7L8 14.5l-5.5-3v-7z"/><path d="M2.5 4.5L8 7.5l5.5-3M8 7.5v7"/>',
 'type3d': '<path d="M2.5 6.5h7M6 6.5v7"/><path d="M2.5 6.5l3-3h8M9.5 6.5l4-3M13.5 3.5v3.5l-3.5 3"/>',
 'background': '<rect x="2.5" y="2.5" width="11" height="11" rx="1"/><path d="M2.5 9l6.5-6.5M2.5 13.5l11-11M7 13.5l6.5-6.5"/>',
 'view-2d': '<path d="M2.5 5.5v-2h2M11.5 3.5h2v2M13.5 10.5v2h-2M4.5 12.5h-2v-2"/><circle cx="8" cy="8" r="1.1"/>',
 'view-explode': '<path d="M8 1.5l5.5 2.5L8 6.5 2.5 4z"/><path d="M2.5 7.5L8 10l5.5-2.5"/><path d="M2.5 11L8 13.5 13.5 11"/>',
 'view-orbit': '<ellipse cx="8" cy="8" rx="6.5" ry="2.8" transform="rotate(-30 8 8)"/><circle cx="8" cy="8" r="1.8"/>',
 'camera': '<path d="M2 5.5a1 1 0 0 1 1-1h1.6l1-1.5h4.8l1 1.5H13a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1z"/><circle cx="8" cy="8.5" r="2.25"/>',
 'sun': '<circle cx="8" cy="8" r="2.5"/><path d="M8 1.5v1.8M8 12.7v1.8M1.5 8h1.8M12.7 8h1.8M3.4 3.4l1.3 1.3M11.3 11.3l1.3 1.3M3.4 12.6l1.3-1.3M11.3 4.7l1.3-1.3"/>',
 'eyedropper': '<path d="M12.6 3.4a1.5 1.5 0 0 1 0 2.1l-1.1 1.1-2.1-2.1 1.1-1.1a1.5 1.5 0 0 1 2.1 0z"/><path d="M9.4 4.5l2.1 2.1-5.6 5.6-2.7.6.6-2.7z"/>',
 'more': '<g fill="currentColor" stroke="none"><circle cx="3.5" cy="8" r="1"/><circle cx="8" cy="8" r="1"/><circle cx="12.5" cy="8" r="1"/></g>',
 'reset': '<path d="M2.5 8a5.5 5.5 0 1 0 1.7-4"/><path d="M2.5 2.5v3.5h3.5"/>',
 'link': '<path d="M6.8 9.2l2.4-2.4"/><path d="M7.2 4.8l.9-.9a2.7 2.7 0 0 1 3.9 3.9l-.9.9"/><path d="M8.8 11.2l-.9.9a2.7 2.7 0 0 1-3.9-3.9l.9-.9"/>',
 'arrow-up': '<path d="M8 13V3M4 7l4-4 4 4"/>',
 'arrow-down': '<path d="M8 3v10M4 9l4 4 4-4"/>',
 'warning': '<path d="M8 2l6.5 11.5h-13z"/><path d="M8 6.5v3"/><circle cx="8" cy="11.4" r=".6" fill="currentColor" stroke="none"/>',
 'error': '<circle cx="8" cy="8" r="6.5"/><path d="M8 4.5v4"/><circle cx="8" cy="11" r=".6" fill="currentColor" stroke="none"/>',
 'info': '<circle cx="8" cy="8" r="6.5"/><path d="M8 7.5v4"/><circle cx="8" cy="5" r=".6" fill="currentColor" stroke="none"/>',
 'success': '<circle cx="8" cy="8" r="6.5"/><path d="M5.2 8.3l2 2 3.6-4.3"/>',
 'grid': '<rect x="2.5" y="2.5" width="11" height="11"/><path d="M2.5 6.2h11M2.5 9.8h11M6.2 2.5v11M9.8 2.5v11"/>',
 'sliders': '<path d="M2.5 4h1.8M7.7 4h5.8M2.5 8h6.3M12.2 8h1.3M2.5 12h.8M6.7 12h6.8"/><circle cx="6" cy="4" r="1.7"/><circle cx="10.5" cy="8" r="1.7"/><circle cx="5" cy="12" r="1.7"/>',
 'keyboard': '<rect x="1.5" y="4" width="13" height="8" rx="1.5"/><path d="M4 7h.01M6.5 7h.01M9 7h.01M11.5 7h.01M5 10h6"/>',
}
ICON_ORDER = list(ICONS.keys())

def icon(name, x, y, size=16, color='t2', sw=1.25):
    c, a = paint(color)
    inner = ICONS[name].replace('currentColor', c)
    k = size / 16.0
    tr = f'translate({f2(x)} {f2(y)})' + (f' scale({f2(k)})' if abs(k - 1) > 1e-6 else '')
    return el('g', inner, transform=tr, fill='none', stroke=c, stroke_opacity=a,
              stroke_width=(sw if abs(k - 1) < 1e-6 else f2(sw / k)), stroke_linecap='round', stroke_linejoin='round')

def sprite():
    syms = ''.join(
        f'<symbol id="icon-{n}" viewBox="0 0 16 16"><g fill="none" stroke="currentColor" stroke-width="1.25" '
        f'stroke-linecap="round" stroke-linejoin="round">{ICONS[n]}</g></symbol>\n' for n in ICON_ORDER)
    return ('<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute">\n'
            '<title>STRATA icon sprite. 16x16 grid, stroke 1.25, round caps and joins, currentColor.</title>\n'
            + syms + '</svg>\n')
