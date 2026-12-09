"""STRATA UI components rendered as SVG fragments. Coordinates: x,y = top-left."""
from svglib import *

def tw(s, size=11, mono=False, weight=400):
    """rough text width estimate"""
    if mono:
        return len(s) * size * 0.6
    w = 0
    for ch in s:
        if ord(ch) > 0x2E80:
            w += size
        elif ch in 'iljtfI.,:;|!\' ':
            w += size * 0.32
        elif ch in 'mwMW':
            w += size * 0.86
        elif ch.isupper():
            w += size * 0.68
        else:
            w += size * 0.55
    return w * (1.04 if weight >= 600 else 1)

def ring(x, y, w, h, rx=4):
    """focus-visible ring: 2px, 1px offset"""
    return rect(x - 2, y - 2, w + 4, h + 4, stroke='focus', sw=2, rx=rx + 2)

def shadow(x, y, w, h, rx=8, blur_std=10, dy=8, op=0.5):
    f = blur(blur_std)
    return rect(x, y + dy, w, h, fill='#000000', rx=rx, op=op, filter=url(f))

# ----------------------------------------------------------------- Button --
def btn(x, y, w, label, variant='secondary', state='default', ic=None, h=24, fs=11, selected=False, kbd=None):
    tcol = {'primary': 't_inv', 'secondary': 't1', 'ghost': 't2', 'danger': 'err'}[variant]
    fill = stroke = None
    if variant == 'primary':
        fill = {'default': 'acc', 'hover': 'acc_h', 'active': 'acc_p', 'focus': 'acc', 'disabled': '#FFFFFF@0.06'}[state]
        if state == 'disabled':
            tcol = 't_dis'
    elif variant == 'secondary':
        fill, stroke = {'default': ('ctl', 'b_def'), 'hover': ('ctl_h', 'b_str'), 'active': ('ctl_p', 'b_def'),
                        'focus': ('ctl', 'b_def'), 'disabled': (None, 'b_sub')}[state]
        if state == 'disabled':
            tcol = 't_dis'
        if selected:
            fill, stroke = '#FFFFFF@0.12', 'b_str'
    elif variant == 'danger':
        fill, stroke = {'default': ('ctl', 'b_def'), 'hover': ('#F2486B@0.12', '#F2486B@0.5'), 'active': ('#F2486B@0.20', '#F2486B@0.5'),
                        'focus': ('ctl', 'b_def'), 'disabled': (None, 'b_sub')}[state]
        if state == 'disabled':
            tcol = 't_dis'
    else:
        fill = {'default': None, 'hover': 'hover', 'active': 'pressed', 'focus': None, 'disabled': None}[state]
        if state in ('hover', 'active'):
            tcol = 't1'
        if state == 'disabled':
            tcol = 't_dis'
        if selected:
            fill, tcol = '#FFFFFF@0.10', 't1'
    out = []
    if stroke and fill:
        out.append(rect(x, y, w, h, fill=fill, rx=4))
        out.append(hair(x, y, w, h, stroke, rx=4))
    elif stroke:
        out.append(hair(x, y, w, h, stroke, rx=4))
    elif fill:
        out.append(rect(x, y, w, h, fill=fill, rx=4))
    iw = 16 if ic else 0
    gap = 6 if (ic and label) else 0
    tw_ = tw(label, fs, weight=500)
    total = iw + gap + tw_
    sx = x + (w - total) / 2
    if ic:
        out.append(icon(ic, sx, y + (h - 16) / 2, 16, color=tcol))
        sx += iw + gap
    if label:
        out.append(text(sx, y + h / 2 + fs * 0.36, label, size=fs, weight=500, fill=tcol))
    if state == 'focus':
        out.append(ring(x, y, w, h))
    return ''.join(out)

def icon_btn(x, y, name, state='default', size=24, selected=False, color=None, accent=False):
    fill = None
    col = 't2'
    if state == 'hover':
        fill, col = 'hover', 't1'
    elif state == 'active':
        fill, col = 'pressed', 't1'
    elif state == 'disabled':
        col = 't_dis'
    if selected:
        fill, col = ('acc_sub', 'acc') if accent else ('#FFFFFF@0.10', 't1')
    if color:
        col = color
    out = []
    if fill:
        out.append(rect(x, y, size, size, fill=fill, rx=4))
    out.append(icon(name, x + (size - 16) / 2, y + (size - 16) / 2, 16, color=col))
    if state == 'focus':
        out.append(ring(x, y, size, size))
    return ''.join(out)

# -------------------------------------------------------------- Segmented --
def seg(x, y, labels, sel=0, item_w=None, h=24, widths=None, state=None, icons=None, disabled=False, mono=False):
    """state: dict idx -> 'hover'|'focus'|'disabled'"""
    state = state or {}
    n = len(labels)
    widths = widths or [item_w or 48] * n
    W = sum(widths) + 4
    out = [rect(x, y, W, h, fill='ctl', rx=4), hair(x, y, W, h, 'b_def', rx=4)]
    cx = x + 2
    for i, lab in enumerate(labels):
        iw = widths[i]
        st = state.get(i, 'default')
        if disabled:
            st = 'disabled'
        ih = h - 4
        if i == sel and st != 'disabled':
            out.append(rect(cx, y + 2, iw, ih, fill='#2E2E2E', rx=2))
            col = '#FFFFFF'
        elif st == 'hover':
            out.append(rect(cx, y + 2, iw, ih, fill='#FFFFFF@0.06', rx=2))
            col = 't1'
        elif st == 'disabled':
            col = 't_dis'
        else:
            col = 't2'
        if icons and icons[i]:
            out.append(icon(icons[i], cx + (iw - 16) / 2, y + (h - 16) / 2, 16, color=col))
        else:
            out.append(text(cx + iw / 2, y + h / 2 + 4, lab, size=(10 if mono else 11), weight=500, fill=col, anchor='middle', mono=mono))
        if st == 'focus':
            out.append(ring(cx, y + 2, iw, ih, rx=2))
        cx += iw
    return ''.join(out), W

# ----------------------------------------------------------------- Slider --
def slider(x, y, w, v, state='default', center=False, mixed=False, h=24):
    """v in 0..1. y = top of 24px hit area. returns svg"""
    cy = y + h / 2
    tx = x + 6 + (w - 12) * v
    out = []
    track = '#FFFFFF@0.14'
    fillc = 'acc'
    thumb = 'white'
    if state == 'disabled':
        track, fillc, thumb = '#FFFFFF@0.08', '#4A4A4A', '#4A4A4A'
    out.append(rect(x, cy - 1, w, 2, fill=track, rx=1))
    if not mixed:
        if center:
            c0 = x + w / 2
            a, b = min(c0, tx), max(c0, tx)
            out.append(rect(a, cy - 1, b - a, 2, fill=fillc, rx=1))
            out.append(rect(c0 - .5, cy - 4, 1, 8, fill='#FFFFFF@0.3'))
        else:
            out.append(rect(x, cy - 1, tx - x, 2, fill=fillc, rx=1))
    if state == 'hover':
        out.append(circle(tx, cy, 10, fill='#FFFFFF@0.10'))
    if state == 'active':
        out.append(circle(tx, cy, 12, fill='#FF4A1C@0.24'))
    if mixed:
        out.append(circle(tx, cy, 5.25, fill='panel', stroke='t2', sw=1.5))
    else:
        out.append(circle(tx, cy, 6, fill=thumb))
    if state == 'focus':
        out.append(circle(tx, cy, 9, stroke='focus', sw=2))
    return ''.join(out)

# ------------------------------------------------------------ NumberField --
def numfield(x, y, w, label, value, state='default', unit=None, h=24, lab_w=18):
    fill = 'ctl'
    stroke = 'b_sub'
    lcol = 't3'
    vcol = 't1'
    if state == 'hover':
        stroke, fill = 'b_def', 'ctl_h'
    elif state == 'scrub':
        stroke, lcol = 'acc_mut', 'acc'
    elif state == 'editing':
        stroke, fill = 'acc', '#0A0A0A'
    elif state == 'disabled':
        stroke, lcol, vcol = None, 't_dis', 't_dis'
        fill = '#FFFFFF@0.03'
    elif state == 'mixed':
        vcol = 't3'
    out = [rect(x, y, w, h, fill=fill, rx=4)]
    if stroke:
        out.append(hair(x, y, w, h, stroke, rx=4))
    tx = x + 8
    if label:
        out.append(text(tx, y + h / 2 + 3.5, label, size=10, weight=500, fill=lcol, mono=True))
        tx += lab_w
    val = '\u2014' if state == 'mixed' else value
    out.append(text(tx, y + h / 2 + 4, val, size=11, fill=vcol, mono=True))
    if state == 'editing':
        cw = len(val) * 6.6
        out.append(rect(tx + cw + 1, y + 5, 1, h - 10, fill='acc'))
    if unit:
        out.append(text(x + w - 8, y + h / 2 + 3.5, unit, size=10, fill=('t_dis' if state == 'disabled' else 't3'), anchor='end', mono=True))
    if state == 'focus':
        out.append(ring(x, y, w, h))
    return ''.join(out)

# ------------------------------------------------------------- ColorField --
def checker(x, y, w, h, size=4, rx=None):
    cid = clip_rect(x, y, w, h, rx=rx)
    out = [rect(x, y, w, h, fill='#1A1A1A')]
    for j in range(int(h // size) + 1):
        for i in range(int(w // size) + 1):
            if (i + j) % 2 == 0:
                out.append(rect(x + i * size, y + j * size, size, size, fill='#262626'))
    return g(''.join(out), clip=cid)

def colorfield(x, y, w, hexv, state='default', alpha=None, h=24):
    fill, stroke = 'ctl', 'b_sub'
    if state == 'hover':
        fill, stroke = 'ctl_h', 'b_def'
    elif state == 'open':
        stroke = 'b_str'
    elif state == 'disabled':
        fill, stroke = '#FFFFFF@0.03', None
    out = [rect(x, y, w, h, fill=fill, rx=4)]
    if stroke:
        out.append(hair(x, y, w, h, stroke, rx=4))
    sx, sy = x + 4, y + 4
    if state == 'mixed':
        out.append(rect(sx, sy, 16, 16, fill='#262626', rx=2))
        out.append(path(f'M{sx+16} {sy}L{sx} {sy+16}H{sx+16}z', fill='#8A8A8A'))
        out.append(hair(sx, sy, 16, 16, 'b_str', rx=2))
        out.append(text(x + 28, y + h / 2 + 4, 'Mixed', size=11, fill='t3', mono=False))
    else:
        if alpha is not None and alpha < 1:
            out.append(checker(sx, sy, 16, 16, 4, rx=2))
        sw_fill = hexv if alpha is None else f'{hexv}@{alpha}'
        dis = state == 'disabled'
        out.append(rect(sx, sy, 16, 16, fill=sw_fill, rx=2, op=(0.35 if dis else None)))
        out.append(hair(sx, sy, 16, 16, 'b_str', rx=2))
        out.append(text(x + 28, y + h / 2 + 4, hexv.upper(), size=11, fill=('t_dis' if dis else 't1'), mono=True))
        if alpha is not None and w >= 120:
            out.append(text(x + w - 8, y + h / 2 + 4, f'{int(alpha*100)}%', size=11, fill='t3', anchor='end', mono=True))
    if state == 'focus':
        out.append(ring(x, y, w, h))
    return ''.join(out)

# ----------------------------------------------------------------- Select --
def select(x, y, w, value, state='default', lead=None, h=24, mono=False):
    fill, stroke = 'ctl', 'b_sub'
    tcol = 't1'
    chev = 'chevron-down'
    if state == 'hover':
        fill, stroke = 'ctl_h', 'b_def'
    elif state == 'open':
        fill, stroke = 'ctl_h', 'b_str'
        chev = 'chevron-up'
    elif state == 'disabled':
        fill, stroke, tcol = '#FFFFFF@0.03', None, 't_dis'
    elif state == 'mixed':
        tcol = 't3'
        value = 'Mixed'
    out = [rect(x, y, w, h, fill=fill, rx=4)]
    if stroke:
        out.append(hair(x, y, w, h, stroke, rx=4))
    tx = x + 8
    if lead:
        out.append(lead(tx, y))
        tx += 22
    out.append(text(tx, y + h / 2 + 4, value, size=11, fill=tcol, mono=mono))
    out.append(icon(chev, x + w - 20, y + 4, 16, color=('t_dis' if state == 'disabled' else 't2')))
    if state == 'focus':
        out.append(ring(x, y, w, h))
    return ''.join(out)

# ----------------------------------------------------------------- Toggle --
def toggle(x, y, on=False, state='default', mixed=False):
    """28x16"""
    out = []
    if state == 'disabled':
        track, tstroke, thumb = ('#4A4A4A@0.5' if on else '#FFFFFF@0.06'), None, '#4A4A4A'
    elif mixed:
        track, tstroke, thumb = '#FF4A1C@0.4', None, '#EDEDED'
    elif on:
        track, tstroke, thumb = ('acc_h' if state == 'hover' else 'acc'), None, '#FFFFFF'
    else:
        track, tstroke, thumb = ('#FFFFFF@0.20' if state == 'hover' else '#FFFFFF@0.14'), None, '#A8A8A8'
    out.append(rect(x, y, 28, 16, fill=track, rx=8))
    tx = x + 8 if not on else x + 20
    if mixed:
        tx = x + 14
    out.append(circle(tx, y + 8, 6, fill=thumb))
    if state == 'active':
        out.append(circle(tx, y + 8, 9, fill='#FFFFFF@0.12'))
    if state == 'focus':
        out.append(ring(x, y, 28, 16, rx=8))
    return ''.join(out)

# ------------------------------------------------------------------- Tabs --
def tabs(x, y, labels, active=0, gap=24, h=40, states=None, line_w=None, badge=None, fs=11):
    states = states or {}
    out = []
    cx = x
    widths = []
    for i, lab in enumerate(labels):
        w = tw(lab, fs, weight=500)
        widths.append(w)
    total = sum(widths) + gap * (len(labels) - 1)
    if line_w:
        out.append(hline(x, x + line_w, y + h - 1, 'b_def'))
    for i, lab in enumerate(labels):
        st = states.get(i, 'default')
        col = 't1' if i == active else 't2'
        if st == 'hover':
            col = 't1'
        if st == 'disabled':
            col = 't_dis'
        out.append(text(cx, y + h / 2 + 3.5, lab, size=fs, weight=500, fill=col))
        if i == active:
            out.append(rect(cx - 0, y + h - 2, widths[i], 2, fill='acc'))
        if st == 'focus':
            out.append(rect(cx - 6, y + 6, widths[i] + 12, h - 14, stroke='focus', sw=2, rx=4))
        if badge and i in badge:
            out.append(text(cx + widths[i] + 6, y + h / 2 + 3, badge[i], size=10, fill='t3', mono=True, ls='0.04em'))
            widths_extra = tw(badge[i], 10, True) + 6
            cx += widths_extra
        cx += widths[i] + gap
    return ''.join(out)

# ---------------------------------------------------------------- Tooltip --
def kbd(x, y, s, mono=True, h=16):
    w = 8 + tw(s, 10, True)
    out = rect(x, y, w, h, fill='#FFFFFF@0.10', rx=3)
    out += text(x + w / 2, y + 11.2, s, size=10, fill='t2', anchor='middle', mono=True)
    return out, w

def tooltip(x, y, label, key=None, sub=None):
    w = 16 + max(tw(label, 11, weight=500), tw(sub, 10) if sub else 0)
    kw = 0
    if key:
        kw = 8 + 8 + tw(key, 10, True)
        w += kw
    h = 24 if not sub else 40
    out = [shadow(x, y, w, h, rx=4, blur_std=6, dy=4, op=0.45), rect(x, y, w, h, fill='#1F1F1F', rx=4), hair(x, y, w, h, 'b_def', rx=4)]
    out.append(text(x + 8, y + 16 if not sub else y + 17, label, size=11, weight=500, fill='t1'))
    if sub:
        out.append(text(x + 8, y + 31, sub, size=10, fill='t3'))
    if key:
        k, kw2 = kbd(x + w - 8 - (8 + tw(key, 10, True)), y + 4, key)
        out.append(k)
    return ''.join(out), w, h

# ------------------------------------------------------------------- Menu --
def menu(x, y, w, items, shadow_on=True):
    """items: dict(label, ic, kbd, state(hover/disabled), danger, sep, chevron, check, section)"""
    h = 8
    for it in items:
        h += (9 if it.get('sep') else 24)
    out = []
    if shadow_on:
        out.append(shadow(x, y, w, h, rx=8, blur_std=12, dy=8, op=0.55))
    out.append(rect(x, y, w, h, fill='overlay', rx=8))
    out.append(hair(x, y, w, h, 'b_def', rx=8))
    cy = y + 4
    for it in items:
        if it.get('sep'):
            out.append(hline(x + 8, x + w - 8, cy + 4, 'b_def'))
            cy += 9
            continue
        st = it.get('state')
        if it.get('section'):
            out.append(text(x + 12, cy + 15.5, it['label'].upper(), size=10, weight=500, fill='t3', mono=True, ls='0.08em'))
            cy += 24
            continue
        if st == 'hover':
            out.append(rect(x + 4, cy, w - 8, 24, fill='#FFFFFF@0.08', rx=4))
        col = 't1'
        icol = 't2'
        if st == 'disabled':
            col = icol = 't_dis'
        if it.get('danger'):
            col = icol = 'err'
        if it.get('ic'):
            out.append(icon(it['ic'], x + 12, cy + 4, 16, color=icol))
        if it.get('check'):
            out.append(icon('check', x + 12, cy + 4, 16, color='t1'))
        out.append(text(x + 36, cy + 16, it['label'], size=11, fill=col))
        if it.get('kbd'):
            out.append(text(x + w - 12, cy + 15.5, it['kbd'], size=10, fill=('t_dis' if st == 'disabled' else 't3'), anchor='end', mono=True))
        if it.get('chevron'):
            out.append(icon('chevron-right', x + w - 28, cy + 4, 16, color='t2'))
        cy += 24
    return ''.join(out), h

# --------------------------------------------------------------- Progress --
def progress(x, y, w, pct, variant='default', h=4):
    out = [rect(x, y, w, h, fill='#FFFFFF@0.10', rx=h / 2)]
    col = {'default': 'acc', 'complete': 'ok', 'error': 'err', 'indeterminate': 'acc'}[variant]
    if variant == 'indeterminate':
        sw_ = w * 0.3
        cid = clip_rect(x, y, w, h, rx=h / 2)
        out.append(g(rect(x + w * 0.32, y, sw_, h, fill=col, rx=h / 2), clip=cid))
    else:
        out.append(rect(x, y, max(w * pct, h), h, fill=col, rx=h / 2))
    return ''.join(out)

# ------------------------------------------------------------------ Toast --
def toast(x, y, w, kind, title, desc=None, action=None):
    h = 40 if not desc else 56
    col, ic = {'success': ('ok', 'success'), 'error': ('err', 'error'), 'info': ('info', 'info'), 'warning': ('warn', 'warning')}[kind]
    out = [shadow(x, y, w, h, rx=8, blur_std=10, dy=6, op=0.5), rect(x, y, w, h, fill='overlay', rx=8), hair(x, y, w, h, 'b_def', rx=8)]
    out.append(icon(ic, x + 12, y + (h - 16) / 2 if not desc else y + 12, 16, color=col))
    out.append(text(x + 36, y + 24.5 if not desc else y + 20.5, title, size=12, weight=500, fill='t1'))
    if desc:
        out.append(text(x + 36, y + 38, desc, size=11, fill='t2'))
    rx_ = x + w - 12
    if action:
        aw = tw(action, 11, weight=500)
        out.append(text(rx_ - 24 - aw + 4, (y + h / 2 + 4) if not desc else (y + 20.5), action, size=11, weight=500, fill='t1'))
    out.append(icon('close', x + w - 28, y + (h - 16) / 2 if not desc else y + 12, 16, color='t3'))
    return ''.join(out), h

# ------------------------------------------------------- section / labels --
def overline(x, y, s, fill='t2'):
    return text(x, y, s.upper(), size=10, weight=500, fill=fill, mono=True, ls='0.08em')

def section_header(x, y, w, title, expanded=True, right=None, top_border=True, hover=False):
    out = []
    if hover:
        out.append(rect(x, y, w, 32, fill='#FFFFFF@0.03'))
    if top_border:
        out.append(hline(x, x + w, y, 'b_sub'))
    out.append(icon('chevron-down' if expanded else 'chevron-right', x + 12, y + 8, 16, color='t3'))
    out.append(overline(x + 32, y + 20, title, fill='t2'))
    if right:
        out.append(right)
    return ''.join(out)

def field_label(x, y, s, color='t2'):
    return text(x, y + 15.5, s, size=11, fill=color)

# ------------------------------------------------------------- Layer row --
def layer_row(x, y, w, name, dims, kind, thumb=None, state='default', hidden=False, locked=False,
              depth=0, editing=False, always_actions=False, drag_dim=False):
    """state: default|hover|selected|selected-hover|multi|dragging. h = 48"""
    h = 48
    out = []
    ind = 16 * depth
    sel = state.startswith('selected')
    if state == 'dragging':
        out.append(shadow(x, y, w, h, rx=4, blur_std=8, dy=6, op=0.5))
        out.append(rect(x, y, w, h, fill='#1F1F1F', rx=4))
        out.append(hair(x, y, w, h, 'b_str', rx=4))
    elif sel:
        out.append(rect(x, y, w, h, fill='#FF4A1C@0.12' if state == 'selected' else '#FF4A1C@0.16', rx=4))
        out.append(rect(x, y + 6, 2, h - 12, fill='acc', rx=1))
    elif state == 'multi':
        out.append(rect(x, y, w, h, fill='sel_m', rx=4))
    elif state == 'hover':
        out.append(rect(x, y, w, h, fill='hover', rx=4))
    if depth:
        for d in range(depth):
            out.append(vline(x + 12 + 16 * d, y, y + h, 'b_def'))
    show_actions = state in ('hover', 'selected-hover', 'dragging') or always_actions
    grip_col = 't2' if state in ('hover', 'selected-hover', 'dragging') else 't_dis'
    out.append(icon('grip', x + 4 + ind, y + 16, 16, color=grip_col))
    tx0 = x + 24 + ind
    # thumbnail
    out.append(checker(tx0, y + 8, 32, 32, 4, rx=4))
    if thumb:
        out.append(g(thumb(tx0, y + 8), op=(0.4 if hidden else None)))
    out.append(hair(tx0, y + 8, 32, 32, 'b_def', rx=4))
    nx = tx0 + 40
    ncol = 't1'
    if hidden:
        ncol = 't_dis'
    if editing:
        out.append(rect(nx - 4, y + 7, w - (nx - x) - 12, 20, fill='#0A0A0A', rx=3))
        out.append(hair(nx - 4, y + 7, w - (nx - x) - 12, 20, 'acc', rx=3))
        out.append(text(nx, y + 21, name, size=12, weight=500, fill='t1'))
        out.append(rect(nx + tw(name, 12, weight=500) + 1, y + 11, 1, 12, fill='acc'))
    else:
        out.append(text(nx, y + 21, name, size=12, weight=500, fill=ncol))
    kcol = 't3' if not hidden else 't_dis'
    out.append(icon(kind, nx - 1, y + 27, 12, color=kcol, sw=1.25))
    out.append(text(nx + 16, y + 37, dims, size=10, fill=kcol, mono=True))
    # actions
    ex = x + w - 52
    lx = x + w - 28
    if hidden:
        out.append(icon('eye-off', ex, y + 16, 16, color='t2'))
    elif show_actions:
        out.append(icon('eye', ex, y + 16, 16, color='t3'))
    if locked:
        out.append(icon('lock', lx, y + 16, 16, color='t2'))
    elif show_actions:
        out.append(icon('unlock', lx, y + 16, 16, color='t3'))
    return ''.join(out)

def drop_indicator(x, y, w):
    return circle(x + 3, y, 3, fill='acc') + rect(x + 6, y - 1, w - 6, 2, fill='acc', rx=1)

def panel_header(x, y, w, title, count=None, right_icons=(), h=40):
    out = [text(x + 16, y + 24, title, size=12, weight=600, fill='t1')]
    if count is not None:
        out.append(text(x + 16 + tw(title, 12, weight=600) + 8, y + 23.5, str(count), size=10, fill='t3', mono=True))
    rx_ = x + w - 8
    for nm, st in reversed(list(right_icons)):
        rx_ -= 24
        out.append(icon_btn(rx_, y + 8, nm, st))
    out.append(hline(x, x + w, y + h - 1, 'b_def'))
    return ''.join(out)

def stepper(x, y, w, value, state='default', h=24):
    fill, stroke = 'ctl', 'b_sub'
    if state == 'hover':
        fill, stroke = 'ctl_h', 'b_def'
    o = [rect(x, y, w, h, fill=fill, rx=4), hair(x, y, w, h, stroke, rx=4)]
    o.append(icon('minus', x + 2, y + 4, 16, color='t2'))
    o.append(icon('plus', x + w - 18, y + 4, 16, color='t2'))
    o.append(text(x + w / 2, y + h / 2 + 4, value, size=11, fill='t1', mono=True, anchor='middle'))
    o.append(vline(x + 22, y + 5, y + h - 5, 'b_sub'))
    o.append(vline(x + w - 23, y + 5, y + h - 5, 'b_sub'))
    return ''.join(o)

def wave_glyph(x, y, preset, color='t2', w=16, h=16):
    """16x16 waveform glyph for the motion preset"""
    import math
    pts = []
    n = 24
    for i in range(n + 1):
        t = i / n
        if preset == 'spin':
            v = (t * 2 - 1)
        elif preset == 'blink':
            v = 1 if (t % 0.5) < 0.25 else -1
            v = max(-1, min(1, math.sin(2 * math.pi * t) * 3))
        elif preset == 'pulse':
            v = abs(math.sin(math.pi * t * 2)) * 2 - 1
        elif preset == 'none':
            v = 0
        else:
            v = math.sin(2 * math.pi * t)
        pts.append((x + 1 + t * (w - 2), y + h / 2 - v * (h / 2 - 3.5)))
    d = 'M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
    return path(d, stroke=color, sw=1.25, stroke_linejoin='round', stroke_linecap='round')
