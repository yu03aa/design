"""04-components.svg — component sheet (all components x all states)"""
from svglib import *
from components import *
from editor import logomark
import art

W, H = 1440, 900
C1, C2, C3, C4 = 24, 400, 720, 1064
W1, W2, W3, W4 = 352, 296, 320, 352
TOP = 64

def cap(x, y, s, anchor=None, fill='t3', size=10):
    return text(x, y, s, size=size, fill=fill, mono=True, anchor=anchor)

def blk(x, y, w, title, note=None):
    o = [overline(x, y + 10, title, fill='t2'), hline(x, x + w, y + 18, 'b_def')]
    if note:
        o.append(cap(x + w, y + 10, note, anchor='end'))
    return ''.join(o), y + 30

def build():
    reset()
    o = []
    # ------------------------------------------------------------ header
    o.append(logomark(24, 22, 16))
    o.append(text(48, 34.5, 'STRATA', size=12, weight=600, fill='t1', mono=True, ls='0.18em'))
    o.append(text(112, 34.5, 'Component sheet v1', size=12, weight=500, fill='t2'))
    o.append(cap(W - 24, 34, '1440 \u00d7 900  \u00b7  8 px grid / 4 px sub-grid  \u00b7  states: default \u00b7 hover \u00b7 active \u00b7 focus-visible \u00b7 disabled \u00b7 selected \u00b7 mixed', anchor='end'))
    o.append(hline(24, W - 24, 48, 'b_sub'))

    # =================================================================== C1
    y = TOP
    s, y0 = blk(C1, y, W1, 'Button', '24 px / r4')
    o.append(s)
    pitch = 49
    bx0 = C1 + 58
    states = ['default', 'hover', 'active', 'focus', 'disabled', 'selected']
    for i, st in enumerate(states):
        o.append(cap(bx0 + i * pitch + 22, y0 + 4, ('selected' if st != 'selected' else 'on'), anchor='middle') if False else cap(bx0 + i * pitch + 22, y0 + 4, ('on' if st == 'selected' else st), anchor='middle'))
    ry = y0 + 12
    rows = [('primary', 'primary'), ('secondary', 'secondary'), ('ghost', 'ghost'), ('danger', 'danger'), ('icon', 'icon')]
    for name, var in rows:
        o.append(cap(C1, ry + 16, name))
        for i, st in enumerate(states):
            bx = bx0 + i * pitch
            if var == 'icon':
                stt = 'default' if st == 'selected' else st
                o.append(icon_btn(bx + 10, ry, 'settings', stt, selected=(st == 'selected')))
            elif st == 'selected':
                if var in ('primary', 'danger'):
                    o.append(cap(bx + 22, ry + 16, '\u2014', anchor='middle'))
                else:
                    lab = {'secondary': 'Cancel', 'ghost': 'Reset'}[var]
                    o.append(btn(bx, ry, 44, lab, var, 'default', selected=True))
            else:
                lab = {'primary': 'Export', 'secondary': 'Cancel', 'ghost': 'Reset', 'danger': 'Delete'}[var]
                o.append(btn(bx, ry, 44, lab, var, st))
        ry += 32
    y = ry + 8

    # ---- segmented
    s, y0 = blk(C1, y, W1, 'Segmented', '24 px / item r2')
    o.append(s)
    s1, w1 = seg(C1, y0, ['2D', 'Explode', 'Orbit'], sel=1, widths=[40, 64, 56])
    o.append(s1); o.append(cap(C1, y0 + 38, 'default \u00b7 selected'))
    s1, w1 = seg(C1 + 176, y0, ['2D', 'Explode', 'Orbit'], sel=1, widths=[40, 64, 56], state={2: 'hover'})
    o.append(s1); o.append(cap(C1 + 176, y0 + 38, 'hover (item)'))
    y1 = y0 + 52
    s1, w1 = seg(C1, y1, ['2D', 'Explode', 'Orbit'], sel=1, widths=[40, 64, 56], state={0: 'focus'})
    o.append(s1); o.append(cap(C1, y1 + 38, 'focus-visible'))
    s1, w1 = seg(C1 + 176, y1, ['2D', 'Explode', 'Orbit'], sel=None, widths=[40, 64, 56])
    o.append(s1); o.append(cap(C1 + 176, y1 + 38, 'mixed (none selected)'))
    y2 = y1 + 52
    s1, w1 = seg(C1, y2, ['2D', 'Explode', 'Orbit'], sel=1, widths=[40, 64, 56], disabled=True)
    o.append(s1); o.append(cap(C1, y2 + 38, 'disabled'))
    s1, w1 = seg(C1 + 176, y2, ['', '', ''], sel=0, widths=[32, 32, 32], icons=['move', 'rotate', 'scale'])
    o.append(s1); o.append(cap(C1 + 176, y2 + 38, 'icon-only'))
    y = y2 + 52 + 8

    # ---- toggle
    s, y0 = blk(C1, y, W1, 'Toggle', '28 \u00d7 16')
    o.append(s)
    tg = [('off', False, 'default', False), ('on', True, 'default', False), ('hover', False, 'hover', False), ('hover on', True, 'hover', False),
          ('focus-visible', True, 'focus', False), ('disabled', False, 'disabled', False), ('disabled on', True, 'disabled', False), ('mixed', False, 'default', True)]
    for i, (nm, on, st, mx) in enumerate(tg):
        cx = C1 + (i % 4) * 88
        cy = y0 + (i // 4) * 40
        o.append(toggle(cx, cy, on, st, mixed=mx))
        o.append(cap(cx, cy + 30, nm))
    y = y0 + 80 + 4

    # ---- tabs
    s, y0 = blk(C1, y, W1, 'Tabs', '40 px / 2 px accent underline')
    o.append(s)
    o.append(tabs(C1, y0, ['GIF', 'PNG', 'WebM'], 0, gap=20, h=32))
    o.append(cap(C1, y0 + 44, 'default \u00b7 active = GIF'))
    o.append(tabs(C1 + 176, y0, ['GIF', 'PNG', 'WebM'], 0, gap=20, h=32, states={1: 'hover'}))
    o.append(cap(C1 + 176, y0 + 44, 'hover (PNG)'))
    y0b = y0 + 60
    o.append(tabs(C1, y0b, ['GIF', 'PNG', 'WebM'], 0, gap=20, h=32, states={2: 'focus'}))
    o.append(cap(C1, y0b + 44, 'focus-visible (WebM)'))
    o.append(tabs(C1 + 176, y0b, ['GIF', 'PNG', 'WebM'], 0, gap=20, h=32, states={2: 'disabled'}))
    o.append(cap(C1 + 176, y0b + 44, 'disabled (WebM)'))
    y = y0b + 60 + 4

    # ---- tooltip
    s, y0 = blk(C1, y, W1, 'Tooltip', 'delay 500 ms')
    o.append(s)
    t1, tw1, th1 = tooltip(C1, y0, 'Duplicate', key='\u2318D')
    o.append(t1)
    t2, tw2, th2 = tooltip(C1 + 152, y0, 'Depth', sub='Disabled in 2D view')
    o.append(t2)
    o.append(cap(C1, y0 + 50, 'name + shortcut'))
    o.append(cap(C1 + 152, y0 + 50, 'name + reason (disabled)'))
    y = y0 + 62 + 4

    c1_end = y - 4
    # =================================================================== C2
    y = TOP
    s, y0 = blk(C2, y, W2, 'NumberField (drag-scrub)', '24 px')
    o.append(s)
    nf = [('default', 'default'), ('hover', 'hover'), ('scrub', 'scrub'), ('editing', 'editing'),
          ('focus-visible', 'focus'), ('disabled', 'disabled'), ('mixed', 'mixed'), ('with unit', 'unit')]
    for i, (nm, st) in enumerate(nf):
        cx = C2 + (i % 4) * 76
        cy = y0 + (i // 4) * 48
        if st == 'unit':
            o.append(numfield(cx, cy, 68, 'Y', '80', 'default', unit='px'))
        else:
            o.append(numfield(cx, cy, 68, 'X', '235' if st != 'editing' else '23', st))
        o.append(cap(cx, cy + 36, nm if nm != 'focus-visible' else 'focus'))
    y = y0 + 96 + 4

    s, y0 = blk(C2, y, W2, 'Slider', 'track 2 px / thumb 12')
    o.append(s)
    sl = [('default', dict(v=.45)), ('hover', dict(v=.45, state='hover')), ('active (drag)', dict(v=.45, state='active')),
          ('focus-visible', dict(v=.45, state='focus')), ('disabled', dict(v=.45, state='disabled')),
          ('mixed', dict(v=.5, mixed=True)), ('center origin', dict(v=.75, center=True))]
    for i, (nm, kw) in enumerate(sl):
        cx = C2 + (i % 2) * 156
        cy = y0 + (i // 2) * 38
        o.append(slider(cx, cy, 136, **kw))
        o.append(cap(cx, cy + 32, nm))
    y = y0 + 4 * 38 + 4

    s, y0 = blk(C2, y, W2, 'ColorField', '24 px / swatch 16')
    o.append(s)
    cf = [('default', dict(hexv='#FF4A1C')), ('hover', dict(hexv='#FF4A1C', state='hover')), ('open', dict(hexv='#FF4A1C', state='open')),
          ('mixed', dict(hexv='#FF4A1C', state='mixed')), ('alpha', dict(hexv='#4C9AFF', alpha=0.6)), ('disabled', dict(hexv='#FF4A1C', state='disabled'))]
    for i, (nm, kw) in enumerate(cf):
        cx = C2 + (i % 3) * 100
        cy = y0 + (i // 3) * 48
        o.append(colorfield(cx, cy, 92, **kw))
        o.append(cap(cx, cy + 36, nm))
    y = y0 + 96 + 4

    s, y0 = blk(C2, y, W2, 'Select', '24 px / menu r8')
    o.append(s)
    sel_ = [('default', 'default'), ('hover', 'hover'), ('open', 'open'), ('focus-visible', 'focus'), ('mixed', 'mixed'), ('disabled', 'disabled')]
    for i, (nm, st) in enumerate(sel_):
        cx = C2 + (i % 4) * 76
        cy = y0 + (i // 4) * 56
        o.append(cap(cx, cy + 8, nm if nm != 'focus-visible' else 'focus'))
        o.append(select(cx, cy + 14, 68, 'Night', st))
    o.append(menu(C2 + 152, y0 + 40, 68, [dict(label='Studio'), dict(label='Night', check=True, state='hover'), dict(label='Sunset')])[0])
    y = y0 + 124

    s, y0 = blk(C2, y, W2, 'Toast', 'default 320 (min 280), shown 296')
    o.append(s)
    t, h1 = toast(C2, y0 + 2, W2, 'success', 'Export complete', action='Download')
    o.append(t)
    t, h2 = toast(C2, y0 + 2 + h1 + 8, W2, 'error', 'Export failed', desc='WebGL context lost. Try again.', action='Retry')
    o.append(t)
    t, h3 = toast(C2, y0 + 2 + h1 + 8 + h2 + 8, W2, 'info', 'Saved to this browser')
    o.append(t)
    c2_end = y0 + 2 + h1 + h2 + h3 + 16

    # =================================================================== C3
    y = TOP
    s, y0 = blk(C3, y, W3, 'LayerRow', '48 px / w 256')
    o.append(s)
    th = art.thumbs_a()
    rows = [('Kanji', '460 \u00d7 846', 'text', 'Kanji', 'default', {}, 'default'),
            ('Kanji', '460 \u00d7 846', 'text', 'Kanji', 'hover', {}, 'hover'),
            ('Kanji', '460 \u00d7 846', 'text', 'Kanji', 'selected', {}, 'selected'),
            ('Kanji', '460 \u00d7 846', 'text', 'Kanji', 'selected-hover', {}, 'sel+hover'),
            ('Glass Sphere', '420 \u00d7 420', 'object3d', 'Glass Sphere', 'multi', {}, 'multi-select'),
            ('Crosshair', '600 \u00d7 600', 'marks', 'Crosshair', 'default', dict(hidden=True), 'hidden'),
            ('Background', '1080 \u00d7 1350', 'background', 'Background', 'default', dict(locked=True), 'locked'),
            ('Chrome Ring', '540 \u00d7 540', 'object3d', 'Chrome Ring', 'dragging', {}, 'dragging'),
            ('Logotype', '497 \u00d7 121', 'text', 'Logotype', 'selected', dict(editing=True), 'rename'),
            ('Studio Line', '363 \u00d7 64', 'text', 'Studio Line', 'default', dict(depth=1), 'nested')]
    ly = y0
    for i, (nm, dm, kd, tk, st, kw, label) in enumerate(rows):
        if label == 'dragging':
            o.append(drop_indicator(C3, ly + 52 - 2, 256))
        o.append(layer_row(C3, ly, 256, nm, dm, kd, thumb=th[tk], state=st, **kw))
        o.append(cap(C3 + 264, ly + 27, label))
        ly += 52
    y = ly + 8

    s, y0 = blk(C3, y, W3, 'Modal (sm)', 'w 320 / header 48 / footer 56')
    o.append(s)
    mx, my, mw, mh_ = C3, y0 + 4, 320, 168
    o.append(shadow(mx, my, mw, mh_, rx=12, blur_std=18, dy=16, op=0.6))
    o.append(rect(mx, my, mw, mh_, fill='raised', rx=12))
    o.append(hair(mx, my, mw, mh_, 'b_def', rx=12))
    o.append(text(mx + 20, my + 29, 'Delete 3 layers?', size=14, weight=600, fill='t1'))
    o.append(icon_btn(mx + mw - 12 - 24, my + 12, 'close'))
    o.append(text(mx + 20, my + 72, 'The layers will be removed from this project.', size=11, fill='t2'))
    o.append(text(mx + 20, my + 90, 'You can undo this with \u2318Z.', size=11, fill='t2'))
    o.append(hline(mx, mx + mw, my + mh_ - 56, 'b_def'))
    o.append(btn(mx + mw - 20 - 72, my + mh_ - 44, 72, 'Delete', 'danger', 'default', h=32, fs=12))
    o.append(btn(mx + mw - 20 - 72 - 8 - 72, my + mh_ - 44, 72, 'Cancel', 'secondary', 'default', h=32, fs=12))
    c3_end = my + mh_

    # =================================================================== C4
    y = TOP
    s, y0 = blk(C4, y, W4, 'ContextMenu \u00b7 Add layer', 'w 200 / item 24 / sub 144')
    o.append(s)
    items = [dict(label='Text', ic='text', kbd='T'), dict(label='Shape', ic='shape', chevron=True, state='hover'),
             dict(label='Image\u2026', ic='image', kbd='\u2318I'), dict(label='Marks', ic='marks', chevron=True),
             dict(sep=True), dict(label='3D Object', ic='object3d', chevron=True), dict(label='3D Type', ic='type3d')]
    m1, mh1 = menu(C4, y0 + 4, 200, items)
    o.append(m1)
    sub = [dict(label='Rectangle'), dict(label='Ellipse'), dict(label='Line'), dict(label='Polygon'), dict(label='Star')]
    m2, mh2 = menu(C4 + 204, y0 + 4 + 4 + 24, 144, sub)
    o.append(m2)
    y = y0 + 4 + max(mh1, mh2 + 28) + 12

    s, y0 = blk(C4, y, W4, 'ContextMenu \u00b7 Layer', 'danger = #F2486B')
    o.append(s)
    items = [dict(label='Rename', kbd='F2'), dict(label='Duplicate', kbd='\u2318D'), dict(sep=True),
             dict(label='Bring Forward', kbd=']', state='hover'), dict(label='Send Backward', kbd='['), dict(sep=True),
             dict(label='Hide', kbd='H'), dict(label='Lock', kbd='L'), dict(label='Paste Style', state='disabled'), dict(sep=True),
             dict(label='Delete', kbd='\u232b', danger=True)]
    m3, mh3 = menu(C4, y0 + 4, 200, items)
    o.append(m3)
    # annotations
    o.append(cap(C4 + 216, y0 + 4 + 16, 'hover'))
    o.append(cap(C4 + 216, y0 + 4 + 100 + 6, 'row hover = white 8%'))
    o.append(cap(C4 + 216, y0 + 4 + 100 + 20, 'disabled = #4A4A4A'))
    y = y0 + 4 + mh3 + 12

    s, y0 = blk(C4, y, W4, 'ColorPopover', 'w 232 / r8')
    o.append(s)
    px, py = C4, y0 + 4
    pw, ph = 232, 216
    o.append(shadow(px, py, pw, ph, rx=8, blur_std=12, dy=8, op=0.55))
    o.append(rect(px, py, pw, ph, fill='overlay', rx=8))
    o.append(hair(px, py, pw, ph, 'b_def', rx=8))
    # SV square
    sv_id = clip_rect(px + 8, py + 8, 216, 112, rx=4)
    hue = '#FF4A1C'
    gh = lin_grad([(0, '#FFFFFF'), (1, hue)], 0, 0, 1, 0)
    gv = lin_grad([(0, '#000000@0'), (1, '#000000')], 0, 0, 0, 1)
    o.append(g(rect(px + 8, py + 8, 216, 112, fill=url(gh)), rect(px + 8, py + 8, 216, 112, fill=url(gv)), clip=sv_id))
    o.append(hair(px + 8, py + 8, 216, 112, 'b_def', rx=4))
    o.append(circle(px + 8 + 216 * 0.92, py + 8 + 112 * 0.10, 6, stroke='#FFFFFF', sw=1.5))
    o.append(circle(px + 8 + 216 * 0.92, py + 8 + 112 * 0.10, 7.5, stroke='#000000@0.5', sw=1))
    # hue slider
    hg = lin_grad([(i / 6, c) for i, c in enumerate(['#FF0000', '#FFFF00', '#00FF00', '#00FFFF', '#0000FF', '#FF00FF', '#FF0000'])], 0, 0, 1, 0)
    o.append(rect(px + 8, py + 130, 216, 10, fill=url(hg), rx=5))
    o.append(circle(px + 8 + 216 * 0.03, py + 135, 7, fill='#FF4A1C', stroke='#FFFFFF', sw=2))
    # alpha slider
    o.append(checker(px + 8, py + 146, 216, 10, 4, rx=5))
    ag = lin_grad([(0, '#FF4A1C@0'), (1, '#FF4A1C')], 0, 0, 1, 0)
    o.append(rect(px + 8, py + 146, 216, 10, fill=url(ag), rx=5))
    o.append(circle(px + 8 + 216, py + 151, 7, fill='#FF4A1C', stroke='#FFFFFF', sw=2))
    # hex + eyedropper
    o.append(icon_btn(px + 8, py + 164, 'eyedropper'))
    o.append(numfield(px + 36, py + 164, 100, 'HEX', 'FF4A1C', lab_w=30))
    o.append(numfield(px + 144, py + 164, 80, 'A', '100', unit='%'))
    # swatches
    for i, cc in enumerate(['#0A0A0A', '#EDEDED', '#FF4A1C', '#E8DFC9', '#00E5FF', '#C6502E', '#4C9AFF', '#52CF8A']):
        sx = px + 8 + i * 28
        o.append(rect(sx, py + 192, 20, 16, fill=cc, rx=3))
        o.append(hair(sx, py + 192, 20, 16, 'b_str', rx=3))
    c4_end = py + ph
    # ---- progress
    y = c4_end + 12
    s, y0 = blk(C4, y, W4, 'ProgressBar', '4 px / r2')
    o.append(s)
    pv = [('determinate 62%', 0.62, 'default'), ('indeterminate', 0, 'indeterminate'), ('complete', 1, 'complete'), ('error', 0.44, 'error')]
    for i, (nm, v, var) in enumerate(pv):
        cx = C4 + (i % 2) * 176
        cy = y0 + (i // 2) * 28
        o.append(progress(cx, cy + 2, 160, v, var))
        o.append(cap(cx, cy + 20, nm))
    c4_end = y0 + 56
    return document(W, H, ''.join(o), 'STRATA \u2014 Component sheet',
                    '1440x900. Buttons, segmented, toggle, tabs, tooltip, progress, number field, slider, color field, select, toast, layer row, modal, context menus and color popover in every state. Mockup 04.',
                    bg='#0A0A0A'), (c1_end, c2_end, c3_end, c4_end)

if __name__ == '__main__':
    svg, ends = build()
    open('out/04-components.svg', 'w').write(svg)
    print('ok', ends)
