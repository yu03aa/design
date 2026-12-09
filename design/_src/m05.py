"""05-template-picker.svg — startup template picker"""
from svglib import *
from components import *
from editor import logomark
import art
from art import Cam
import m01, m02

W, H = 1440, 900
CX0, CWD, CGAP = 168, 352, 24
CY0, CHT = 208, 464
PH = 368

def tpl_a(px, py, pw, ph):
    S = min((pw - 48) / 1080, (ph - 48) / 1350)
    cam = Cam(0, 0, 5500, S, (0, 0, 0), px + pw / 2, py + ph / 2)
    stack, quads, c3 = m01.a_stack(cam, 0, explode=0.0, edges=False)
    return g(*stack, clip=clip_rect(px + (pw - 1080 * S) / 2, py + (ph - 1350 * S) / 2, 1080 * S, 1350 * S)), (1080 * S, 1350 * S)

def tpl_b(px, py, pw, ph):
    k = (pw - 48) / 1920
    planes, objs = m02.b_flat()
    x0, y0 = px + 24, py + (ph - 1080 * k) / 2
    return g(g(*planes, *objs, transform=f'translate({f2(x0)} {f2(y0)}) scale({f2(round(k, 5))})'),
             clip=clip_rect(x0, y0, 1920 * k, 1080 * k)), (1920 * k, 1080 * k)

def tpl_c(px, py, pw, ph):
    k = min((pw - 48) / 1080, (ph - 48) / 1440)
    d = art.c_planes()
    order = ['Background', 'Haze', 'Label \u00b7 Fig', 'Cyan Bar A', 'Cyan Bar B', 'Type Upper', 'Type Lower', 'Crosshair', 'Label \u00b7 Index']
    x0, y0 = px + (pw - 1080 * k) / 2, py + (ph - 1440 * k) / 2
    return g(g(*[d[n] for n in order], transform=f'translate({f2(x0)} {f2(y0)}) scale({f2(round(k, 5))})'),
             clip=clip_rect(x0, y0, 1080 * k, 1440 * k)), (1080 * k, 1440 * k)

def corner_marks(x, y, w, h, col='b_str', L=8, inset=12):
    xs, ys = x + inset, y + inset
    xe, ye = x + w - inset, y + h - inset
    d = (f'M{xs} {ys + L}V{ys}H{xs + L}M{xe - L} {ys}H{xe}V{ys + L}M{xe} {ye - L}V{ye}H{xe - L}M{xs + L} {ye}H{xs}V{ye - L}')
    return path(d, stroke=col, sw=1)

def card(i, x, name, sub, desc, meta, art_fn, hover=False):
    y = CY0
    o = []
    # preview well
    o.append(rect(x, y, CWD, PH, fill='#0F0F0F', rx=8))
    a, (aw, ah) = art_fn(x, y, CWD, PH)
    o.append(a)
    o.append(hair(x + (CWD - aw) / 2, y + (PH - ah) / 2, aw, ah, '#FFFFFF@0.14'))
    o.append(corner_marks(x, y, CWD, PH, col=('#FFFFFF@0.45' if hover else '#FFFFFF@0.18')))
    # meta
    my = y + PH
    o.append(hline(x, x + CWD, my, 'b_sub'))
    o.append(text(x + 16, my + 28, f'{i:02d}', size=10, fill='t3', mono=True))
    o.append(text(x + 40, my + 28, name, size=14, weight=600, fill='t1'))
    o.append(text(x + CWD - 16, my + 27.5, sub, size=10, fill='t3', mono=True, anchor='end'))
    o.append(text(x + 16, my + 52, desc, size=11, fill='t2'))
    o.append(text(x + 16, my + 76, meta, size=10, fill='t3', mono=True))
    # border
    if hover:
        o.append(hair(x, y, CWD, CHT, 'b_str', rx=8))
        # hover affordance
        o.append(rect(x + 8, y + 8, 76, 20, fill='#000000@0.7', rx=4))
        o.append(circle(x + 18, y + 18, 3, fill='acc'))
        o.append(text(x + 28, y + 21.5, 'PLAYING', size=10, weight=500, fill='t1', mono=True, ls='0.4'))
        bw = 120
        o.append(btn(x + CWD - 16 - bw, my + 56, bw, 'Use template', 'primary', 'default', h=24, fs=11))
        ks, kw = kbd(x + CWD - 16 - bw - 8 - 20, my + 60, '1')
        o.append(ks)
    else:
        o.append(hair(x, y, CWD, CHT, 'b_def', rx=8))
    return ''.join(o)

def build():
    reset()
    o = []
    o.append(rect(0, 0, W, H, fill='#0A0A0A'))
    # top bar
    o.append(logomark(24, 16, 16))
    o.append(text(48, 29, 'STRATA', size=12, weight=600, fill='t1', mono=True, ls='0.18em'))
    o.append(btn(W - 24 - 24 - 8 - 112, 12, 112, 'Open project', 'ghost', 'default', ic='folder', h=24, fs=11))
    o.append(icon_btn(W - 24 - 24, 12, 'help'))
    o.append(hline(0, W, 48, 'b_sub'))
    # title block
    o.append(circle(CX0 + 3, 106, 3, fill='acc'))
    o.append(text(CX0 + 14, 110, 'NEW PROJECT', size=10, weight=500, fill='t2', mono=True, ls='0.8'))
    o.append(text(CX0, 150, 'Start from a template', size=28, weight=600, fill='t1', ls='-0.28'))
    o.append(text(CX0, 178, 'Layered scenes you can take apart. Change anything, then export a seamless loop.', size=12, fill='t2'))
    # technical flourish (right of title)
    fx = CX0 + 3 * CWD + 2 * CGAP
    o.append(text(fx, 110, 'TPL 01\u201303  /  8 PX GRID', size=10, fill='t3', mono=True, anchor='end', ls='0.4'))
    o.append(path(f'M{fx - 56} {150}h-14M{fx - 70 + 7} {143}v14', stroke='#FFFFFF@0.3', sw=1))
    # cards
    xs = [CX0 + i * (CWD + CGAP) for i in range(3)]
    o.append(card(1, xs[0], 'Explode Poster', '4:5 \u00b7 1080 \u00d7 1350', 'Layers pulled apart in depth. Orange on black.', 'Loop 3.0 s \u00b7 15 fps', tpl_a, hover=True))
    o.append(card(2, xs[1], 'Glass Calibration Chart', '16:9 \u00b7 1920 \u00d7 1080', 'Glass solids on a technical drawing.', 'Loop 4.0 s \u00b7 15 fps', tpl_b))
    o.append(card(3, xs[2], 'Glass Type', '3:4 \u00b7 1080 \u00d7 1440', 'Sliced, extruded glass lettering.', 'Loop 4.0 s \u00b7 15 fps', tpl_c))
    # blank canvas row
    by = CY0 + CHT + 24
    bw_ = 3 * CWD + 2 * CGAP
    o.append(hair(CX0, by, bw_, 64, 'b_def', rx=8))
    o.append(icon('plus', CX0 + 16, by + 24, 16, color='t2'))
    o.append(text(CX0 + 44, by + 28, 'Blank canvas', size=12, weight=500, fill='t1'))
    o.append(text(CX0 + 44, by + 46, 'Pick an aspect ratio and start from nothing.', size=11, fill='t2'))
    sg, sgw = seg(CX0 + bw_ - 16 - 96 - 12 - 4 * 0 - 196, by + 20, ['4:5', '1:1', '9:16', '16:9', '3:4'], sel=0, widths=[34, 34, 36, 38, 34], mono=True)
    o.append(sg)
    o.append(btn(CX0 + bw_ - 16 - 96, by + 20, 96, 'Create', 'secondary', 'default', h=24, fs=11))
    # drop zone
    dy = by + 64 + 16
    o.append(rect(CX0, dy, bw_, 56, fill=None, stroke='#FFFFFF@0.16', sw=1, rx=8, stroke_dasharray='4 4'))
    o.append(icon('image', CX0 + bw_ / 2 - 150, dy + 20, 16, color='t3'))
    o.append(text(CX0 + bw_ / 2 - 126, dy + 33, 'Drop an image or a .strata project anywhere to begin', size=11, fill='t3'))
    # footer
    o.append(text(CX0, H - 24, 'Runs entirely in your browser. Nothing is uploaded.', size=10, fill='t3', mono=True))
    kx = CX0 + bw_
    items = [('1 2 3', 'template'), ('\u21b5', 'open'), ('B', 'blank'), ('?', 'shortcuts')]
    cur = kx
    for k, lab in reversed(items):
        lw = tw(lab, 10, True)
        o.append(text(cur, H - 24, lab, size=10, fill='t3', mono=True, anchor='end'))
        ks, kw = kbd(cur - lw - 6 - (8 + tw(k, 10, True)), H - 36, k)
        o.append(ks)
        cur = cur - lw - 6 - kw - 16
    return document(W, H, ''.join(o), 'STRATA \u2014 Template picker',
                    '1440x900. Startup screen: three template cards (Explode Poster hovered), blank canvas row, drop zone. Mockup 05.', bg='#0A0A0A')

if __name__ == '__main__':
    open('out/05-template-picker.svg', 'w').write(build())
    print('ok')
