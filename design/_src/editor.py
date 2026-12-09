"""Editor chrome builders: TopBar, Layers panel, Timeline, Viewport overlays, Inspector."""
import math
from svglib import *
from components import *
from art import Cam

W, H = 1440, 900
TOP_H = 48
LEFT_W = 272
RIGHT_W = 304
TL_H = 168
VX0, VY0 = LEFT_W, TOP_H
VW, VH = W - LEFT_W - RIGHT_W, H - TOP_H - TL_H
VX1, VY1 = VX0 + VW, VY0 + VH
VCX, VCY = VX0 + VW / 2, VY0 + VH / 2

def frame_rect(cw, ch):
    fit = min(0.64 * VH / ch, 0.72 * VW / cw)
    fw, fh = cw * fit, ch * fit
    return VCX - fw / 2, VCY - fh / 2, fw, fh, fit

# ------------------------------------------------------------------ TopBar --
def logomark(x, y, s=16):
    k = s / 16
    return (rect(x + 1 * k, y + 2.5 * k, 11 * k, 3 * k, fill='acc', rx=0.8 * k) +
            rect(x + 3 * k, y + 6.5 * k, 11 * k, 3 * k, fill='#EDEDED@0.9', rx=0.8 * k) +
            rect(x + 5 * k, y + 10.5 * k, 10 * k, 3 * k, fill='#EDEDED@0.45', rx=0.8 * k))

def topbar(title='Explode Poster', saved='Saved', undo_state='default', redo_state='disabled'):
    o = [rect(0, 0, W, TOP_H, fill='panel'), hline(0, W, TOP_H - 1, 'b_def')]
    o.append(logomark(16, 16))
    o.append(text(40, 28.5, 'STRATA', size=11, weight=600, fill='t1', ls='2.64'))
    o.append(vline(112, 16, 32, 'b_def'))
    o.append(btn(124, 12, 44, 'File', 'ghost', 'default', h=24))
    o.append(icon('chevron-down', 152, 16, 16, color='t3'))
    o.append(text(720, 27.5, title, size=12, weight=500, fill='t1', anchor='middle'))
    o.append(text(720 + tw(title, 12, weight=500) / 2 + 10, 27.5, saved, size=10, fill='t3', mono=True))
    o.append(icon_btn(1256, 12, 'undo', undo_state))
    o.append(icon_btn(1284, 12, 'redo', redo_state))
    o.append(vline(1316, 16, 32, 'b_def'))
    o.append(btn(1328, 8, 96, 'Export', 'primary', 'default', ic='export', h=32, fs=12))
    return ''.join(o)

# ----------------------------------------------------------- Layers panel --
def layers_panel(rows, canvas, sel=None, hover=None, row_states=None):
    """rows: list of dict(name,dims,kind,thumb,hidden,locked). canvas: dict(ratio_idx,w,h,color,env,intensity)"""
    o = [rect(0, TOP_H, LEFT_W, H - TOP_H, fill='panel'), vline(LEFT_W - 1, TOP_H, H, 'b_def')]
    o.append(panel_header(0, TOP_H, LEFT_W - 1, 'Layers', count=len(rows), right_icons=[('plus', 'default'), ('duplicate', 'default'), ('trash', 'default')]))
    y = TOP_H + 40 + 4
    for i, r in enumerate(rows):
        st = 'default'
        if i == sel:
            st = 'selected'
        elif i == hover:
            st = 'hover'
        if row_states and i in row_states:
            st = row_states[i]
        o.append(layer_row(8, y, 256, r['name'], r['dims'], r['kind'], thumb=r.get('thumb'), state=st,
                           hidden=r.get('hidden', False), locked=r.get('locked', False)))
        y += 48
    # canvas section
    cy0 = H - 152
    o.append(hline(0, LEFT_W - 1, cy0, 'b_def'))
    o.append(icon('chevron-down', 12, cy0 + 8, 16, color='t3'))
    o.append(overline(32, cy0 + 20, 'Canvas'))
    fx = 16 + 56
    rowy = cy0 + 36
    o.append(field_label(16, rowy, 'Ratio'))
    s, _ = seg(fx, rowy, ['4:5', '1:1', '9:16', '16:9', '3:4'], sel=canvas['ratio'], widths=[34, 34, 36, 38, 34], mono=True)
    o.append(s)
    rowy += 28
    o.append(field_label(16, rowy, 'Size'))
    o.append(numfield(fx, rowy, 76, 'W', str(canvas['w'])))
    o.append(icon_btn(fx + 80, rowy, 'link', 'default', selected=True))
    o.append(numfield(fx + 108, rowy, 76, 'H', str(canvas['h'])))
    rowy += 28
    o.append(field_label(16, rowy, 'Color'))
    o.append(colorfield(fx, rowy, 184, canvas['color']))
    rowy += 28
    o.append(field_label(16, rowy, 'Light'))
    o.append(select(fx, rowy, 108, canvas['env'], lead=lambda x, y: icon('sun', x, y + 4, 16, color='t2')))
    o.append(numfield(fx + 112, rowy, 72, 'I', canvas['intensity']))
    return ''.join(o)

# --------------------------------------------------------------- Timeline --
def wave_pts(preset, cycles, phase, x0, x1, cy, amp=7, n=160):
    pts = []
    for i in range(n + 1):
        t = i / n
        p = (cycles * t + phase) % 1.0 if preset != 'blink' else (cycles * t + phase)
        if preset == 'spin':
            v = ((cycles * t + phase) % 1.0) * 2 - 1
        elif preset == 'blink':
            s = math.sin(2 * math.pi * (cycles * t + phase))
            v = 1 if s > -0.2 else -1
            v = max(-1, min(1, s * 3))
        elif preset == 'pulse':
            v = abs(math.sin(math.pi * (cycles * t + phase))) * 2 - 1
        else:
            v = math.sin(2 * math.pi * (cycles * t + phase))
        pts.append((x0 + (x1 - x0) * t, cy - v * amp))
    return pts

def timeline(t_sec, duration, fps, lanes, sel_lane=None, camera='Orbit Swing', playing=False):
    X0, Y0 = LEFT_W, H - TL_H
    o = [rect(X0, Y0, VW, TL_H, fill='panel'), hline(X0, X0 + VW, Y0, 'b_def')]
    # header
    hy = Y0
    o.append(icon_btn(X0 + 8, hy + 8, 'skip-back', 'default'))
    o.append(rect(X0 + 36, hy + 8, 24, 24, fill='#FFFFFF@0.10', rx=4))
    o.append(icon('pause' if playing else 'play', X0 + 40, hy + 12, 16, color='t1'))
    frame_i = int(round(t_sec * fps))
    nfr = int(round(duration * fps))
    o.append(text(X0 + 72, hy + 24.5, f'{int(t_sec // 60)}:{t_sec % 60:05.2f}', size=12, fill='t1', mono=True))
    o.append(text(X0 + 72 + 56, hy + 24.5, f'/ {int(duration // 60)}:{duration % 60:05.2f}', size=12, fill='t3', mono=True))
    o.append(text(X0 + 72 + 56 + 76, hy + 24, f'F {frame_i:02d}/{nfr}', size=10, fill='t3', mono=True))
    # right group (right aligned)
    rx_ = X0 + VW - 12
    cam_w = 148
    o.append(select(rx_ - cam_w, hy + 8, cam_w, camera, lead=lambda x, y: icon('camera', x, y + 4, 16, color='t2')))
    rx_ -= cam_w + 8
    s, sw_ = seg(0, 0, ['12', '15', '24', '30'], sel=[12, 15, 24, 30].index(fps), item_w=30, mono=True)
    o.append(g(s, transform=f'translate({f2(rx_ - sw_)} {hy + 8})'))
    rx_ -= sw_ + 4
    o.append(text(rx_ - 4, hy + 24, 'FPS', size=10, weight=500, fill='t3', mono=True, ls='0.8', anchor='end'))
    rx_ -= 36
    o.append(numfield(rx_ - 72, hy + 8, 72, None, f'{duration:.1f}', unit='s'))
    o.append(text(rx_ - 72 - 8, hy + 24, 'LOOP', size=10, weight=500, fill='t3', mono=True, ls='0.8', anchor='end'))
    o.append(hline(X0, X0 + VW, hy + 39, 'b_def'))
    # ruler
    ry = hy + 40
    lx0, lx1 = X0 + 200, X0 + VW - 8
    pps = (lx1 - lx0) / duration
    o.append(rect(lx0, ry, lx1 - lx0, 24, fill='#FF4A1C@0.08'))
    o.append(text(X0 + 16, ry + 15.5, f'LOOP {duration:.1f} S · {nfr} F', size=10, weight=500, fill='t3', mono=True, ls='0.8'))
    nt = int(round(duration * 10))
    d = ''
    for i in range(nt + 1):
        x = lx0 + i * pps / 10
        major = (i % 5 == 0)
        d += f'M{x:.1f} {ry + 24}v{-(8 if major else 4)}'
        if major:
            o.append(text(x + 3, ry + 11, f'{i / 10:.1f}', size=10, fill='t3', mono=True))
    o.append(path(d, stroke='#FFFFFF@0.28', sw=1))
    o.append(rect(lx0 - 1, ry, 2, 24, fill='acc'))
    o.append(rect(lx1 - 1, ry, 2, 24, fill='acc'))
    # loop seam marker at end (dashed) + loop icon
    o.append(hline(X0, X0 + VW, ry + 23, 'b_def'))
    # lanes
    ly = ry + 24
    cid = clip_rect(X0, ly, VW, H - ly)
    lane_svg = []
    for i, ln in enumerate(lanes):
        yy = ly + i * 24
        sel = (sel_lane == i)
        if sel:
            lane_svg.append(rect(X0, yy, VW, 24, fill='#FF4A1C@0.08'))
        lane_svg.append(hline(X0, X0 + VW, yy + 23, 'b_sub'))
        lane_svg.append(icon(ln['icon'], X0 + 16, yy + 6, 12, color=('t1' if sel else 't3')))
        lane_svg.append(text(X0 + 34, yy + 16, ln['name'], size=11, fill=('t1' if sel else 't2')))
        lane_svg.append(text(lx0 - 8, yy + 15.5, ln['label'], size=10, fill='t3', mono=True, anchor='end'))
        pts = wave_pts(ln['preset'], ln['cycles'], ln['phase'], lx0, lx1, yy + 12, amp=6)
        dd = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y in pts)
        lane_svg.append(path(dd, stroke=('acc' if sel else '#A8A8A8@0.8'), sw=1.25, stroke_linejoin='round'))
    o.append(g(''.join(lane_svg), clip=cid))
    # label col divider
    o.append(vline(lx0 - 1, ly, H, 'b_sub'))
    # playhead
    px = lx0 + t_sec * pps
    o.append(rect(px - 0.5, ry, 1, H - ry, fill='acc'))
    o.append(path(f'M{px - 5:.1f} {ry}h10v8l-5 5l-5 -5z', fill='acc'))
    return ''.join(o)

# ------------------------------------------------------------- viewport --
def draw_grid(cam, clip_id, plane_z=-2, extent=3600, minor=60, major=300):
    """perspective-correct workspace grid, faded radially around the camera target"""
    d_minor, d_major, d_axx, d_axy = '', '', '', ''
    def P(x, y):
        s = cam.project((x, y, plane_z))
        return f'{s[0]:.1f} {s[1]:.1f}'
    for i in range(-extent, extent + 1, minor):
        seg_ = f'M{P(i, -extent)}L{P(i, extent)}'
        seg2 = f'M{P(-extent, i)}L{P(extent, i)}'
        if i == 0:
            d_axy = seg_
            d_axx = seg2
        elif i % major == 0:
            d_major += seg_ + seg2
        else:
            d_minor += seg_ + seg2
    # radial fade mask around target projected on grid plane
    tc = cam.project((0, 0, plane_z))
    k = tc[2]
    R = 2400 * k
    stops = []
    for t in [0, 800 / 2400, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92, 1.0]:
        a = 1 - smoothstep(800 / 2400, 1.0, t)
        stops.append((round(t, 3), f'#FFFFFF@{a:.3f}'))
    gid = rad_grad(stops, cx=tc[0], cy=tc[1], r=R, units='userSpaceOnUse')
    mid = uid('mk')
    DEFS.append(el('mask', rect(VX0, VY0, VW, VH, fill=url(gid)), id=mid, maskUnits='userSpaceOnUse', x=VX0, y=VY0, width=VW, height=VH))
    lod = smoothstep(6, 12, minor * k)
    body = (path(d_minor, stroke=f'#FFFFFF@{0.10 * lod:.3f}', sw=1) + path(d_major, stroke='#FFFFFF@0.20', sw=1) +
            path(d_axx, stroke='#F2486B@0.45', sw=1) + path(d_axy, stroke='#52CF8A@0.45', sw=1))
    return g(g(body, mask=mid), clip=clip_id)

def scrim(fx, fy, fw, fh):
    d = f'M{VX0} {VY0}H{VX1}V{VY1}H{VX0}ZM{fx:.2f} {fy:.2f}h{fw:.2f}v{fh:.2f}h{-fw:.2f}z'
    return path(d, fill='#0A0A0A@0.6', fill_rule='evenodd')

def frame_overlay(fx, fy, fw, fh, cw, ch, aspect, fit):
    o = []
    o.append(rect(fx, fy, fw, fh, stroke='#FFFFFF@0.4', sw=1))
    a = 16
    x0, y0, x1, y1 = fx - 0.75, fy - 0.75, fx + fw + 0.75, fy + fh + 0.75
    d = (f'M{x0:.2f} {y0 + a:.2f}V{y0:.2f}H{x0 + a:.2f}M{x1 - a:.2f} {y0:.2f}H{x1:.2f}V{y0 + a:.2f}'
         f'M{x1:.2f} {y1 - a:.2f}V{y1:.2f}H{x1 - a:.2f}M{x0 + a:.2f} {y1:.2f}H{x0:.2f}V{y1 - a:.2f}')
    o.append(path(d, stroke='#FFFFFF@0.9', sw=1.5))
    # ticks top / left (export px)
    d = ''
    for v in range(0, cw + 1, 100):
        x = fx + v * fit
        ln = 8 if v % 500 == 0 else 4
        d += f'M{x:.1f} {fy - 6:.1f}v{-ln}'
    for v in range(0, ch + 1, 100):
        y = fy + v * fit
        ln = 8 if v % 500 == 0 else 4
        d += f'M{fx - 6:.1f} {y:.1f}h{-ln}'
    o.append(path(d, stroke='#FFFFFF@0.32', sw=1))
    # registration crosses at right / bottom mid edges
    cxm, cym = fx + fw / 2, fy + fh / 2
    o.append(path(f'M{fx + fw + 16:.1f} {cym - 5:.1f}v10M{fx + fw + 11:.1f} {cym:.1f}h10M{cxm - 5:.1f} {fy + fh + 16:.1f}h10M{cxm:.1f} {fy + fh + 11:.1f}v10', stroke='#FFFFFF@0.32', sw=1))
    # labels
    o.append(text(fx, fy - 22, f'{cw} \u00d7 {ch}', size=10, fill='#A8A8A8', mono=True, ls='0.4'))
    o.append(text(fx + fw, fy - 22, aspect, size=10, fill='#A8A8A8', mono=True, ls='0.4', anchor='end'))
    return ''.join(o)

def tool_bar(active='move', snap=False):
    x, y = VX0 + 16, VY0 + 16
    w, h = 144, 32
    o = [shadow(x, y, w, h, rx=8, blur_std=8, dy=4, op=0.4), rect(x, y, w, h, fill='raised', rx=8), hair(x, y, w, h, 'b_def', rx=8)]
    cx = x + 4
    for nm in ['move', 'rotate', 'scale']:
        o.append(icon_btn(cx, y + 4, nm, 'default', selected=(nm == active), accent=True))
        cx += 28
    o.append(vline(cx + 2, y + 8, y + 24, 'b_def'))
    cx += 8
    o.append(icon_btn(cx, y + 4, 'snap', 'default', selected=snap, accent=True))
    cx += 28
    o.append(icon_btn(cx, y + 4, 'grid', 'default', selected=True))
    return ''.join(o)

def help_button():
    x, y = VX1 - 16 - 24, VY0 + 16
    return circle(x + 12, y + 12, 12, fill='raised', stroke='b_def', sw=1) + icon('help', x + 4, y + 4, 16, color='t2')

def view_control(mode='explode', depth=80, dmax=240):
    w, h = 320, 80
    x, y = VCX - w / 2, VY1 - 16 - h
    o = [shadow(x, y, w, h, rx=8, blur_std=10, dy=6, op=0.5), rect(x, y, w, h, fill='raised', rx=8), hair(x, y, w, h, 'b_def', rx=8)]
    dis = mode == '2d'
    o.append(text(x + 16, y + 28, 'Depth', size=11, fill=('t_dis' if dis else 't2')))
    o.append(slider(x + 64, y + 16, 184, depth / dmax, state=('disabled' if dis else 'default')))
    o.append(text(x + w - 16, y + 28, f'{depth} px', size=11, fill=('t_dis' if dis else 't1'), mono=True, anchor='end'))
    idx = {'2d': 0, 'explode': 1, 'orbit': 2}[mode]
    items = ['2D', 'Explode', 'Orbit']
    icons = ['view-2d', 'view-explode', 'view-orbit']
    # segmented with icon + label
    sx, sy, sw_, sh = x + 12, y + 44, w - 24, 24
    o.append(rect(sx, sy, sw_, sh, fill='ctl', rx=4)); o.append(hair(sx, sy, sw_, sh, 'b_def', rx=4))
    iw = (sw_ - 4) / 3
    for i, (lab, ic) in enumerate(zip(items, icons)):
        ix = sx + 2 + i * iw
        if i == idx:
            o.append(rect(ix, sy + 2, iw, sh - 4, fill='#2E2E2E', rx=2))
            col = '#FFFFFF'
        else:
            col = 't2'
        tw_ = tw(lab, 11, weight=500) + 22
        o.append(icon(ic, ix + (iw - tw_) / 2, sy + 4, 16, color=col))
        o.append(text(ix + (iw - tw_) / 2 + 22, sy + 16, lab, size=11, weight=500, fill=col))
    return ''.join(o)

def zoom_chip(pct='32%'):
    w, h = 64, 24
    x, y = VX1 - 16 - w, VY1 - 16 - h
    return (shadow(x, y, w, h, rx=8, blur_std=8, dy=4, op=0.4) + rect(x, y, w, h, fill='raised', rx=8) + hair(x, y, w, h, 'b_def', rx=8) +
            text(x + 12, y + 16, pct, size=11, fill='t1', mono=True) + icon('chevron-down', x + w - 24, y + 4, 16, color='t3'))

def axis_triad(cam):
    ox, oy = VX0 + 44, VY1 - 44
    o = []
    for nm, vec, col in [('X', (1, 0, 0), 'gx'), ('Y', (0, 1, 0), 'gy'), ('Z', (0, 0, 1), 'gz')]:
        dx = (vec[0] * cam.r[0] + vec[1] * cam.r[1] + vec[2] * cam.r[2])
        dy = -(vec[0] * cam.u[0] + vec[1] * cam.u[1] + vec[2] * cam.u[2])
        ex, ey = ox + dx * 20, oy + dy * 20
        o.append((ex, ey, nm, col))
    o.sort(key=lambda t: 0)
    out = []
    for ex, ey, nm, col in o:
        L = math.hypot(ex - ox, ey - oy)
        if L < 4:   # axis points at the viewer: ring + offset label
            out.append(circle(ox, oy, 5, stroke=col, sw=1.5))
            out.append(text(ox + 12, oy + 14, nm, size=10, weight=500, fill=col, anchor='middle', mono=True))
            continue
        out.append(line(ox, oy, ex, ey, col, 2, cap='round'))
        out.append(text(ex + (ex - ox) / L * 8, ey + (ey - oy) / L * 8 + 3.5, nm, size=10, weight=500, fill=col, anchor='middle', mono=True))
    out.append(circle(ox, oy, 2.5, fill='t1'))
    return ''.join(out)

# --------------------------------------------------- selection / gizmo ----
def sel_outline(pts, handles=True, color='acc'):
    o = [poly(pts, stroke='#000000@0.55', sw=3.5, stroke_linejoin='round'), poly(pts, stroke=color, sw=1.5, stroke_linejoin='round')]
    if handles:
        for (x, y) in pts:
            o.append(rect(x - 3, y - 3, 6, 6, fill='#FFFFFF', stroke='acc', sw=1.5))
    return ''.join(o)

def hover_outline(pts):
    return poly(pts, stroke='#FFFFFF@0.72', sw=1, stroke_linejoin='round')

def gizmo_move(cam, c3, planes=True):
    """translate gizmo: constant 64px axes, arrow heads, XY plane handle"""
    s0 = cam.project(c3)
    o = []
    dirs = {'x': (1, 0, 0), 'y': (0, 1, 0), 'z': (0, 0, 1)}
    cols = {'x': 'gx', 'y': 'gy', 'z': 'gz'}
    ends = {}
    for k, v in dirs.items():
        p = cam.project((c3[0] + v[0] * 100, c3[1] + v[1] * 100, c3[2] + v[2] * 100))
        dx, dy = p[0] - s0[0], p[1] - s0[1]
        L = math.hypot(dx, dy) or 1
        ends[k] = (dx / L, dy / L, L)
    def ex(k, length):
        ux, uy, _ = ends[k]
        return s0[0] + ux * length, s0[1] + uy * length
    if planes:
        # XY plane handle between x and y axes
        a = ex('x', 20); b = ex('x', 34); c = (b[0] + (ex('y', 34)[0] - s0[0]), b[1] + (ex('y', 34)[1] - s0[1])); d = ex('y', 20)
        a2 = (s0[0] + ends['x'][0] * 20 + ends['y'][0] * 20, s0[1] + ends['x'][1] * 20 + ends['y'][1] * 20)
        b2 = (s0[0] + ends['x'][0] * 38 + ends['y'][0] * 20, s0[1] + ends['x'][1] * 38 + ends['y'][1] * 20)
        c2 = (s0[0] + ends['x'][0] * 38 + ends['y'][0] * 38, s0[1] + ends['x'][1] * 38 + ends['y'][1] * 38)
        d2 = (s0[0] + ends['x'][0] * 20 + ends['y'][0] * 38, s0[1] + ends['x'][1] * 20 + ends['y'][1] * 38)
        o.append(poly([a2, b2, c2, d2], fill='#4C9AFF@0.30', stroke='gz', sw=1))
    for k in ['z', 'x', 'y']:
        col = cols[k]
        if ends[k][2] < 6.0:   # axis points at the viewer: draw a ring handle instead of an arrow
            o.append(circle(s0[0], s0[1], 9, stroke=col, sw=2))
            continue
        e = ex(k, 64)
        o.append(line(s0[0], s0[1], e[0], e[1], '#000000@0.5', 4, cap='round'))
        o.append(line(s0[0], s0[1], e[0], e[1], col, 2, cap='round'))
        ux, uy, _ = ends[k]
        tip = ex(k, 74)
        base = ex(k, 62)
        nx, ny = -uy, ux
        o.append(poly([tip, (base[0] + nx * 4.5, base[1] + ny * 4.5), (base[0] - nx * 4.5, base[1] - ny * 4.5)], fill=col))
    o.append(circle(s0[0], s0[1], 3.5, fill='#FFFFFF', stroke='#000000@0.5', sw=1))
    return ''.join(o)

def readout_chip(x, y, label, dims):
    w = 16 + tw(label, 10, True) + 12 + tw(dims, 10, True)
    return (rect(x, y, w, 20, fill='raised', rx=4) + hair(x, y, w, 20, 'b_def', rx=4) +
            text(x + 8, y + 13.5, label, size=10, weight=500, fill='t1', mono=True) +
            text(x + 8 + tw(label, 10, True) + 12, y + 13.5, dims, size=10, fill='t3', mono=True)), w

# ------------------------------------------------------------- Inspector --
IX = W - RIGHT_W
IPAD = 16
IW = RIGHT_W - 2 * IPAD
FX = IX + IPAD + 48
FW = IW - 48

def insp_panel_bg():
    return rect(IX, TOP_H, RIGHT_W, H - TOP_H, fill='panel') + vline(IX, TOP_H, H, 'b_def')

def insp_header(name, sub, kind_icon):
    y = TOP_H
    o = [rect(IX + 16, y + 12, 32, 32, fill='ctl', rx=4), hair(IX + 16, y + 12, 32, 32, 'b_sub', rx=4),
         icon(kind_icon, IX + 24, y + 20, 16, color='t1'),
         text(IX + 60, y + 26, name, size=12, weight=600, fill='t1'),
         text(IX + 60, y + 41, sub.upper(), size=10, fill='t3', mono=True, ls='0.8'),
         icon_btn(IX + RIGHT_W - 8 - 24, y + 16, 'more', 'default')]
    o.append(hline(IX, IX + RIGHT_W, y + 55, 'b_def'))
    return ''.join(o), y + 56

def row_nums(y, label, vals, labels=('X', 'Y', 'Z'), states=None, units=None):
    o = [field_label(IX + IPAD, y, label)]
    for i, v in enumerate(vals):
        st = (states or {}).get(i, 'default')
        o.append(numfield(FX + i * 76, y, 72, labels[i], v, state=st, unit=(units[i] if units else None)))
    return ''.join(o)

def row_slider(y, label, v, shown, unit=None, center=False, state='default'):
    o = [field_label(IX + IPAD, y, label), slider(FX, y, FW - 64, v, center=center, state=state)]
    o.append(numfield(FX + FW - 56, y, 56, None, shown, unit=unit))
    return ''.join(o)

def row_select(y, label, value, w=None, lead=None, state='default'):
    return field_label(IX + IPAD, y, label) + select(FX, y, w or FW, value, state=state, lead=lead)

def row_color(y, label, hexv, alpha=None, w=None):
    return field_label(IX + IPAD, y, label) + colorfield(FX, y, w or FW, hexv, alpha=alpha)

def sec(y, title, expanded=True, right=None):
    return section_header(IX, y, RIGHT_W, title, expanded, right=right)

def wave_preview(x, y, w, h, preset, cycles, phase, playhead=None):
    o = [rect(x, y, w, h, fill='#0A0A0A', rx=4), hair(x, y, w, h, 'b_sub', rx=4)]
    o.append(hline(x + 1, x + w - 1, y + h // 2, 'b_sub'))
    for c in range(cycles + 1):
        xx = x + w * c / cycles
        if 0 < c < cycles:
            o.append(vline(int(xx), y + 1, y + h - 1, '#FFFFFF@0.04'))
    pts = wave_pts(preset, cycles, phase, x + 4, x + w - 4, y + h / 2, amp=h / 2 - 8)
    d = 'M' + 'L'.join(f'{a:.1f} {b:.1f}' for a, b in pts)
    o.append(path(d, stroke='acc', sw=1.5, stroke_linejoin='round'))
    if playhead is not None:
        px = x + 4 + (w - 8) * playhead
        o.append(rect(px - .5, y + 1, 1, h - 2, fill='#FFFFFF@0.6'))
    return ''.join(o)
