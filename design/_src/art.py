"""Template artwork (vector approximations of what the engine renders) + camera projection for mockups."""
import math
from svglib import *

OR = '#FF4A1C'
BONE = '#EFEBE3'

# ======================================================================
# camera
# ======================================================================
def _norm(v):
    l = math.sqrt(sum(c * c for c in v))
    return tuple(c / l for c in v)

def _cross(a, b):
    return (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0])

def _dot(a, b):
    return sum(x * y for x, y in zip(a, b))

class Cam:
    """World: px, +X right, +Y up, +Z toward the default viewer. Canvas center = world origin."""
    def __init__(self, yaw, pitch, D, S, target, cx, cy):
        self.yaw, self.pitch = math.radians(yaw), math.radians(pitch)
        self.D, self.S, self.T, self.cx, self.cy = D, S, target, cx, cy
        sy, cyw = math.sin(self.yaw), math.cos(self.yaw)
        sp, cp = math.sin(self.pitch), math.cos(self.pitch)
        self.E = (target[0] + D * sy * cp, target[1] + D * sp, target[2] + D * cyw * cp)
        self.f = _norm((target[0] - self.E[0], target[1] - self.E[1], target[2] - self.E[2]))
        self.r = _norm(_cross(self.f, (0, 1, 0)))
        self.u = _cross(self.r, self.f)

    def project(self, p):
        d = (p[0] - self.E[0], p[1] - self.E[1], p[2] - self.E[2])
        x, y, z = _dot(d, self.r), _dot(d, self.u), _dot(d, self.f)
        k = self.S * self.D / z
        return (self.cx + k * x, self.cy - k * y, k)

    def plane_matrix(self, W, H, z, ox=0, oy=0):
        """affine for art drawn in canvas coords (0..W, 0..H, y down) lying on plane Z=z."""
        c = (ox, oy, z)
        s0 = self.project(c)
        sx1 = self.project((c[0] + 100, c[1], z))
        sx0 = self.project((c[0] - 100, c[1], z))
        sy1 = self.project((c[0], c[1] + 100, z))
        sy0 = self.project((c[0], c[1] - 100, z))
        a, b = (sx1[0] - sx0[0]) / 200, (sx1[1] - sx0[1]) / 200
        cc, d = -(sy1[0] - sy0[0]) / 200, -(sy1[1] - sy0[1]) / 200
        # canvas point (W/2,H/2) <-> world (ox,oy)
        e = s0[0] - a * (W / 2) - cc * (H / 2)
        f = s0[1] - b * (W / 2) - d * (H / 2)
        return (a, b, cc, d, e, f)

    def canvas_pt(self, m, px, py):
        a, b, c, d, e, f = m
        return (a * px + c * py + e, b * px + d * py + f)

def mat(m):
    return 'matrix(' + ' '.join(f2(round(v, 5)) for v in m) + ')'

# ======================================================================
# Template (a) Explode Poster — plane layers in canvas coords (1080 x 1350)
# ======================================================================
def lcg(seed):
    s = seed
    while True:
        s = (s * 1103515245 + 12345) & 0x7fffffff
        yield s

def barcode_path(x0, y0, w, h, seed=7):
    r = lcg(seed)
    x = x0
    d = []
    bar = True
    while x < x0 + w:
        v = next(r)
        bw = 2 + (v >> 8) % 6 if bar else 2 + (v >> 8) % 3
        bw = min(bw, x0 + w - x)
        if bar:
            d.append(f'M{x} {y0}h{bw}v{h}h{-bw}z')
        x += bw
        bar = not bar
    return ''.join(d)

def a_plane(name):
    """returns svg in canvas coords for plane-type layers of template (a)"""
    if name == 'Background':
        return rect(0, 0, 1080, 1350, fill='#000000')
    if name == 'Grid':
        gx0, gy0, gw, gh, sp = 60, 75, 960, 1200, 80
        d = ''.join(f'M{gx0 + i * sp} {gy0}v{gh}' for i in range(gw // sp + 1)) + ''.join(f'M{gx0} {gy0 + j * sp}h{gw}' for j in range(gh // sp + 1))
        return path(d, stroke='#2E2E2E', sw=2)
    if name == 'Corner Frame':
        a, x0, y0, x1, y1 = 56, 36, 36, 1044, 1314
        d = f'M{x0} {y0 + a}V{y0}H{x0 + a}M{x1 - a} {y0}H{x1}V{y0 + a}M{x1} {y1 - a}V{y1}H{x1 - a}M{x0 + a} {y1}H{x0}V{y1 - a}'
        return path(d, stroke=OR, sw=4, stroke_linecap='square')
    if name == 'Kanji':
        return text(775, 729, '積', size=460, weight=900, fill=OR, anchor='middle') + text(775, 1151, '層', size=460, weight=900, fill=OR, anchor='middle')
    if name == 'Crosshair':
        cx, cy, R = 480, 525, 260
        d = f'M{cx - 300} {cy}H{cx - 60}M{cx + 60} {cy}H{cx + 300}M{cx} {cy - 300}V{cy - 60}M{cx} {cy + 60}V{cy + 300}'
        for a in range(0, 360, 15):
            ln = 24 if a % 90 == 0 else 10
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            d += f'M{cx + (R - ln) * ca:.1f} {cy + (R - ln) * sa:.1f}L{cx + R * ca:.1f} {cy + R * sa:.1f}'
        return g(circle(cx, cy, R, stroke=BONE, sw=3) + path(d, stroke=BONE, sw=3), op=0.7)
    if name == 'Logotype':
        return text(62, 1205, 'KŌSŌ', size=168, weight=900, fill=BONE, ls='-3.4')
    if name == 'Studio Line':
        return text(62, 1255, 'CREATIVE TECH STUDIO', size=24, weight=500, fill=OR, mono=True, ls='2.88') + \
               text(62, 1287, 'A NEW LAYER OF DEPTH.', size=24, weight=500, fill=OR, mono=True, ls='2.88')
    if name == 'Barcode':
        return path(barcode_path(60, 64, 240, 52), fill=BONE) + text(60, 134, 'STRATA-0001', size=11, weight=500, fill=BONE, mono=True, ls='1.1')
    if name == 'Tech Block':
        return tspans(62, 177, ['LAYERS 12', 'DEPTH 080 PX', 'LOOP 3.0 S / 15 FPS'], 24, size=15, weight=500, fill=OR, mono=True, ls='1.5')
    if name == 'Katakana Tag':
        return text(880, 129, 'ストラタ', size=64, weight=800, fill=OR, anchor='middle', ls='2.56')
    raise KeyError(name)

A_BOUNDS = {  # canvas rect (x,y,w,h) for selection outlines
    'Kanji': (545, 342, 460, 846 - 0), 'Glass Sphere': (270, 315, 420, 420),
    'Logotype': (62, 1084, 497, 121), 'Katakana Tag': (747, 73, 266, 64),
}

def glass_sphere(cx, cy, r, behind, inv=-1.3, bg='#000000', rim_blue=True, light=False, hi_op=0.9):
    """screen-space glass sphere. behind = list of svg strings (already in screen space)."""
    clip = clip_path(circle(cx, cy, r - 1))
    inner = rect(cx - r, cy - r, 2 * r, 2 * r, fill=bg)
    refr = g(*behind, transform=f'translate({f2(cx)} {f2(cy)}) scale({inv}) translate({f2(-cx)} {f2(-cy)})')
    shade = rad_grad([(0, '#000000@0'), (0.55, '#000000@0.0'), (0.86, '#000000@0.45'), (1, '#000000@0.8')], cx=.5, cy=.5, r=.5)
    out = [g(inner, refr, circle(cx, cy, r, fill=url(shade)), clip=clip)]
    if light:
        sh = rad_grad([(0, '#14130F@0.0'), (0.7, '#14130F@0.10'), (1, '#14130F@0.38')])
        out.append(circle(cx, cy, r, fill=url(sh)))
    rim = lin_grad([(0, '#FFFFFF@0.95'), (0.38, '#FFFFFF@0.18'), (0.62, '#FFFFFF@0.10'),
                    (1, ('#5B8CFF@0.85' if rim_blue else '#FFFFFF@0.5'))], 0, 0, 1, 1)
    out.append(circle(cx, cy, r - 0.75, stroke=url(rim), sw=1.5))
    out.append(circle(cx, cy, r - 5, stroke='#FFFFFF@0.10', sw=1))
    # dispersion fringes
    out.append(path(f'M{cx - r * .93:.1f} {cy + r * .22:.1f}A{r * .96:.1f} {r * .96:.1f} 0 0 0 {cx - r * .3:.1f} {cy + r * .91:.1f}', stroke='#FF7A4D@0.55', sw=1.2))
    out.append(path(f'M{cx + r * .93:.1f} {cy - r * .2:.1f}A{r * .96:.1f} {r * .96:.1f} 0 0 1 {cx + r * .35:.1f} {cy + r * .9:.1f}', stroke='#4C9AFF@0.6', sw=1.2))
    # highlights
    f = blur(max(r * 0.03, 0.6))
    out.append(ellipse(cx - r * .42, cy - r * .52, r * .26, r * .11, fill=f'#FFFFFF@{hi_op}', transform=f'rotate(-38 {f2(cx - r * .42)} {f2(cy - r * .52)})', filter=url(f)))
    out.append(path(f'M{cx + r * .38:.1f} {cy + r * .72:.1f}A{r * .85:.1f} {r * .85:.1f} 0 0 0 {cx + r * .72:.1f} {cy + r * .35:.1f}', stroke='#FFFFFF@0.45', sw=max(r * .02, 1.2), stroke_linecap='round'))
    return ''.join(out)

def chrome_ring_pts(cam, c3, R, rot, n=96):
    rx, ry, rz = [math.radians(v) for v in rot]
    pts = []
    for i in range(n):
        t = 2 * math.pi * i / n
        x, y, z = R * math.cos(t), R * math.sin(t), 0
        # Rx
        y, z = y * math.cos(rx) - z * math.sin(rx), y * math.sin(rx) + z * math.cos(rx)
        # Ry
        x, z = x * math.cos(ry) + z * math.sin(ry), -x * math.sin(ry) + z * math.cos(ry)
        # Rz
        x, y = x * math.cos(rz) - y * math.sin(rz), x * math.sin(rz) + y * math.cos(rz)
        s = cam.project((c3[0] + x, c3[1] + y, c3[2] + z))
        pts.append((s[0], s[1], z))
    return pts

def chrome_ring(cam, c3, Ro, Ri, rot):
    Rm = (Ro + Ri) / 2
    pts = chrome_ring_pts(cam, c3, Rm, rot)
    k = cam.project(c3)[2]
    wpx = (Ro - Ri) * k
    d = 'M' + 'L'.join(f'{x:.1f} {y:.1f}' for x, y, _ in pts) + 'Z'
    gr = lin_grad([(0, '#FFFFFF'), (0.35, '#9A9A9A'), (0.55, '#F2F2F2'), (0.8, '#4A4A4A'), (1, '#D8D8D8')], 0, 0, 1, 1)
    out = path(d, stroke=url(gr), sw=max(wpx, 2), stroke_linejoin='round')
    out += path(d, stroke='#FFFFFF@0.55', sw=max(wpx * 0.18, 0.8), stroke_linejoin='round', transform=f'translate(0 {-wpx*0.18:.2f})')
    return out

# ======================================================================
# Template (b) Glass Calibration Chart — canvas coords 1920 x 1080
# ======================================================================
INK, TERRA, CREAM, GRIDC = '#14130F', '#C65A3C', '#ECE6D6', '#D3CCB9'

def b_plane(name):
    W, H = 1920, 1080
    if name == 'Background':
        return rect(0, 0, W, H, fill=CREAM)
    if name == 'Stripes':
        x0, y0, w, h = 134, 130, 461, 820
        cid = clip_rect(x0, y0, w, h)
        d = ''
        step = 64 * math.sqrt(2)
        c = x0 + y0
        while c < x0 + w + y0 + h + step:
            d += f'M{c - y0:.1f} {y0}L{c - y0 - h:.1f} {y0 + h}'
            c += step
        return g(path(d, stroke=INK, sw=32), clip=cid)
    if name == 'Grid':
        d = ''.join(f'M{x} 0V{H}' for x in range(0, W + 1, 60)) + ''.join(f'M0 {y}H{W}' for y in range(0, H + 1, 60))
        return path(d, stroke=GRIDC, sw=2)
    if name == 'Corner Frame':
        a, x0, y0, x1, y1 = 160, 40, 40, 1880, 1040
        d = f'M{x0} {y0 + a}V{y0}H{x0 + a}M{x1 - a} {y0}H{x1}V{y0 + a}M{x1} {y1 - a}V{y1}H{x1 - a}M{x0 + a} {y1}H{x0}V{y1 - a}'
        return path(d, stroke=TERRA, sw=3)
    if name == 'Registration':
        cx, cy = 1416, 464
        d = ''
        for a in range(0, 360, 10):
            ca, sa = math.cos(math.radians(a)), math.sin(math.radians(a))
            ln = 14 if a % 30 == 0 else 6
            d += f'M{cx + 300 * ca:.1f} {cy + 300 * sa:.1f}L{cx + (300 + ln) * ca:.1f} {cy + (300 + ln) * sa:.1f}'
        def arc(R, a0, a1):
            p0 = (cx + R * math.cos(math.radians(a0)), cy + R * math.sin(math.radians(a0)))
            p1 = (cx + R * math.cos(math.radians(a1)), cy + R * math.sin(math.radians(a1)))
            return f'M{p0[0]:.1f} {p0[1]:.1f}A{R} {R} 0 0 1 {p1[0]:.1f} {p1[1]:.1f}'
        return (circle(cx, cy, 300, stroke=INK, sw=2) + path(d, stroke=INK, sw=2) +
                path(arc(340, -10, 90) + arc(380, -10, 90), stroke=TERRA, sw=4) +
                path(f'M{cx - 12} {cy}H{cx + 12}M{cx} {cy - 12}V{cy + 12}', stroke=INK, sw=2))
    if name == 'Crosshair':
        cx, cy = 960, 570
        d = f'M{cx - 750} {cy}H{cx - 24}M{cx + 24} {cy}H{cx + 750}M{cx} {cy - 400}V{cy - 24}M{cx} {cy + 24}V{cy + 400}'
        for i in range(-750, 751, 12):
            if abs(i) < 24:
                continue
            ln = 20 if i % 60 == 0 else 8
            d += f'M{cx + i} {cy - ln / 2}v{ln}'
        for i in range(-400, 401, 12):
            if abs(i) < 24:
                continue
            ln = 20 if i % 60 == 0 else 8
            d += f'M{cx - ln / 2} {cy + i}h{ln}'
        return path(d, stroke=INK, sw=2)
    if name == 'Ruler':
        x0, x1, y = 560, 1860, 60
        d = f'M{x0} {y}H{x1}'
        t = ''
        for i, x in enumerate(range(x0, x1 + 1, 10)):
            ln = 16 if (x - x0) % 50 == 0 else 8
            d += f'M{x} {y}v{-ln}'
            if (x - x0) % 100 == 0:
                t += text(x, y + 24, str((x - x0)), size=12, weight=500, fill=INK, mono=True, anchor='middle')
        return path(d, stroke=INK, sw=2) + t
    if name == 'Label · Title':
        return text(134, 1026, 'CALIBRATION CHART', size=22, weight=500, fill=INK, mono=True, ls='3.08')
    if name == 'Label · Mod':
        return text(1786, 1026, '0°    45°    90°          MOD. 04', size=22, weight=500, fill=INK, mono=True, ls='3.08', anchor='end')
    raise KeyError(name)

def b_glass_sphere(cx, cy, r, behind):
    sh_f = blur(r * 0.07)
    out = [ellipse(cx + 46, cy + r * .95, r * .85, r * .16, fill=INK + '@0.20', filter=url(sh_f))]
    out.append(glass_sphere(cx, cy, r, behind, inv=-1.18, bg=CREAM, rim_blue=False, light=True, hi_op=0.95))
    return ''.join(out)

def b_glass_torus(cx, cy, behind, R=200, r=78, rot_x=50, rot_z=14, scale=1.0):
    Ro_x = (R + r) * scale
    Ro_y = (R * math.cos(math.radians(rot_x)) + r) * scale
    Ri_x = (R - r) * scale
    Ri_y = (R * math.cos(math.radians(rot_x)) - r) * scale
    rot = f'rotate({-rot_z} {f2(cx)} {f2(cy)})'
    def ell(rx, ry, c):
        return f'M{cx - rx:.1f} {cy:.1f}A{rx:.1f} {ry:.1f} 0 1 0 {cx + rx:.1f} {cy:.1f}A{rx:.1f} {ry:.1f} 0 1 0 {cx - rx:.1f} {cy:.1f}Z'
    d = ell(Ro_x, Ro_y, 0) + ell(Ri_x, max(Ri_y, 6), 0)
    cid = uid('c')
    DEFS.append(el('clipPath', el('path', d=d, clip_rule='evenodd', transform=rot), id=cid))
    shf = blur(14)
    out = [ellipse(cx + 40, cy + Ro_y * 0.7, Ro_x * .95, Ro_y * .55, fill=INK + '@0.22', filter=url(shf), transform=rot)]
    refr = g(*behind, transform=f'translate({f2(cx)} {f2(cy)}) scale(1.1) translate({f2(-cx)} {f2(-cy)})')
    body = lin_grad([(0, '#FFFFFF@0.55'), (0.35, '#FFFFFF@0.12'), (0.7, '#14130F@0.10'), (1, '#FFFFFF@0.35')], 0, 0, 0, 1)
    out.append(g(rect(cx - Ro_x - 40, cy - Ro_y - 40, 2 * Ro_x + 80, 2 * Ro_y + 80, fill=CREAM), refr,
                 rect(cx - Ro_x - 40, cy - Ro_y - 40, 2 * Ro_x + 80, 2 * Ro_y + 80, fill=url(body)), clip=cid))
    rimg = lin_grad([(0, '#FFFFFF@0.95'), (0.45, '#FFFFFF@0.35'), (1, '#14130F@0.55')], 0, 0, 1, 1)
    hole = ell(Ri_x, max(Ri_y, 6), 0)
    out.append(path(hole, stroke=url(lin_grad([(0, '#14130F@0.55'), (1, '#FFFFFF@0.9')], 0, 0, 1, 1)), sw=3, transform=rot))
    outline = path(d, stroke=url(rimg), sw=3.5, fill_rule='evenodd', transform=rot)
    outline2 = path(d, stroke=INK + '@0.35', sw=1, fill_rule='evenodd', transform=f'{rot} translate(1.5 2)')
    fring_r = path(d, stroke='#E8503A@0.45', sw=1, fill_rule='evenodd', transform=f'{rot} translate(-1.5 0)')
    fring_b = path(d, stroke='#3A8AE8@0.40', sw=1, fill_rule='evenodd', transform=f'{rot} translate(1.5 0)')
    out += [fring_r, fring_b, outline2, outline]
    # inner highlight arc
    out.append(path(f'M{cx - Ro_x * .8:.1f} {cy - Ro_y * .25:.1f}A{Ro_x * .82:.1f} {Ro_y * .86:.1f} 0 0 1 {cx + Ro_x * .1:.1f} {cy - Ro_y * .86:.1f}', stroke='#FFFFFF@0.9', sw=3, stroke_linecap='round', transform=rot))
    return ''.join(out)

def b_glass_prism(cx, cy, behind, L=560, a=150, rot=-34):
    """triangular prism lying on its side; drawn in local space then rotated"""
    h = a * 0.866
    # local: x along length, y across. facets: top facet (light), bottom facet (darker), end cap triangle at right
    top = lin_grad([(0, '#FFFFFF@0.55'), (0.5, '#FFFFFF@0.18'), (1, '#FFFFFF@0.45')], 0, 0, 1, 0)
    bot = lin_grad([(0, '#14130F@0.14'), (0.5, '#FFFFFF@0.10'), (1, '#14130F@0.20')], 0, 0, 1, 0)
    capg = lin_grad([(0, '#FFFFFF@0.6'), (1, '#FFFFFF@0.15')], 0, 0, 1, 1)
    lx0, lx1 = -L / 2, L / 2
    y0, ym, y1 = -h / 2, h * 0.08, h / 2
    sh = blur(12)
    parts = [ellipse(cx + 30, cy + 70, L * .5, 26, fill=INK + '@0.20', filter=url(sh), transform=f'rotate({rot} {cx} {cy})')]
    loc = []
    cap = [(lx1, y0), (lx1 + a * 0.5, y0 + h * 0.18), (lx1 + a * 0.5, y1 + h * 0.18 - 6), (lx1, y1)]
    loc.append(poly([(lx0, y0), (lx1, y0), (lx1, ym), (lx0, ym)], fill=url(top)))
    loc.append(poly([(lx0, ym), (lx1, ym), (lx1, y1), (lx0, y1)], fill=url(bot)))
    loc.append(poly(cap, fill=url(capg)))
    loc.append(poly([(lx0, y0), (lx1, y0), (lx1 + a * .5, y0 + h * .18), (lx1 + a * .5, y1 + h * .18 - 6), (lx1, y1), (lx0, y1)], stroke='#FFFFFF@0.9', sw=2, stroke_linejoin='round'))
    loc.append(line(lx0, ym, lx1, ym, '#FFFFFF@0.85', 1.5))
    loc.append(line(lx1, y0, lx1, y1, '#FFFFFF@0.8', 1.5))
    # internal refraction streaks (dispersion)
    for i, col in enumerate(['#E8503A', '#E8A33A', '#7AD07A', '#3A8AE8', '#8A5AE8']):
        xx = lx1 - 110 + i * 7
        loc.append(line(xx, y0 + 8, xx - 18, y1 - 8, col + '@0.55', 2))
    loc.append(line(lx0 + 30, y0 + 10, lx1 - 30, y0 + 10, '#FFFFFF@0.8', 1.5))
    parts.append(g(*loc, transform=f'translate({f2(cx)} {f2(cy)}) rotate({rot})'))
    return ''.join(parts)

# ======================================================================
# Template (c) Glass Type — canvas coords 1080 x 1440
# ======================================================================
CY = '#2FD0E3'

def c_haze():
    f = blur(34)
    f2_ = blur(60)
    waves = []
    for i, (base, amp, ph, op, sw_) in enumerate([(380, 150, 0.1, 0.42, 120), (560, 190, 0.5, 0.30, 150), (760, 140, 0.8, 0.46, 110),
                                                  (930, 170, 0.3, 0.26, 140), (1130, 120, 0.65, 0.32, 100)]):
        d = 'M-40 ' + f'{base}'
        pts = []
        for k in range(0, 23):
            x = -40 + k * 52
            y = base + amp * math.sin(2 * math.pi * (x / 1080 * 1.35 + ph)) + 0.4 * amp * math.sin(2 * math.pi * (x / 1080 * 3.1 + ph * 2))
            pts.append((x, y))
        d = 'M' + 'L'.join(f'{x:.0f} {y:.0f}' for x, y in pts)
        waves.append(path(d, stroke=f'#FFFFFF@{op}', sw=sw_, filter=url(f if i % 2 == 0 else f2_), stroke_linecap='round'))
    vg = rad_grad([(0, '#000000@0'), (0.55, '#000000@0.0'), (1, '#000000@0.85')], cx=.55, cy=.5, r=.75)
    return g(rect(0, 0, 1080, 1440, fill='#000000'), g(*waves, op=0.8), rect(0, 0, 1080, 1440, fill=url(vg)))

def c_bar(x, y, w, h):
    return rect(x, y, w, h, fill=CY, op=0.92)

SHIFT_U = [0, 24, -12, 36, -24, 12, 0]
SHIFT_L = [0, -24, 12, -36, 24, -12, 0]

def c_glass_word(word, cx, cy_top, cap=240, size=330, shifts=SHIFT_U, bars=()):
    """sliced glass word. cx = center x, cy_top = canvas y of cap top. 7 slices, gap 6"""
    gap, n = 6, 7
    sh = (cap - gap * (n - 1)) / n
    baseline = cy_top + cap
    fam = "'Helvetica Neue', Helvetica, Arial, sans-serif"
    def T(fill, stroke=None, sw=None, op=None):
        a = dict(x=cx, y=baseline, font_size=size, font_weight=700, text_anchor='middle', font_family=fam)
        if fill: a['fill'] = fill
        if stroke: a['stroke'] = stroke
        if sw: a['stroke_width'] = sw
        return el('text', escape(word), **a)
    gclip = uid('c')
    DEFS.append(el('clipPath', el('text', escape(word), x=cx, y=baseline, font_size=size, font_weight=700, text_anchor='middle', font_family=fam), id=gclip))
    out = []
    for k in range(n):
        top = cy_top + k * (sh + gap)
        bc = clip_rect(cx - 520, top, 1040, sh)
        dx = shifts[k]
        tint = ''
        for (by, bh) in bars:
            if by < top + sh and by + bh > top:
                tint = CY
        inner = [el('text', escape(word), x=cx, y=baseline, font_size=size, font_weight=700, text_anchor='middle', font_family=fam,
                    fill=(f'{CY}' if tint else '#FFFFFF'), fill_opacity=(0.30 if tint else 0.10),
                    stroke='#FFFFFF', stroke_opacity=0.85, stroke_width=2.5)]
        edge = g(rect(cx - 520, top, 1040, 3, fill='#FFFFFF@0.9'), rect(cx - 520, top + sh - 2, 1040, 2, fill='#FFFFFF@0.35'),
                 rect(cx - 520, top + 3, 1040, sh * 0.35, fill='#FFFFFF@0.10'), clip=gclip)
        out.append(g(g(*inner, edge), clip=bc, transform=f'translate({dx} 0)'))
    return ''.join(out)

def c_planes():
    d = {}
    d['Background'] = rect(0, 0, 1080, 1440, fill='#000000')
    d['Haze'] = g(c_haze(), op=0.9)
    d['Label · Fig'] = text(60, 80, 'FIG. 07', size=18, weight=500, fill='#F4F4F4', mono=True, ls='1.8') + text(60, 106, 'SLICED GLASS', size=18, weight=500, fill='#F4F4F4', mono=True, ls='1.8')
    d['Cyan Bar A'] = c_bar(540 - 20 - 380, 720 - 160 - 15, 760, 30)
    d['Cyan Bar B'] = c_bar(540 + 30 - 350, 720 + 155 - 15, 700, 30)
    # bars y in canvas coords
    barsA = [(720 - 160 - 15, 30)]
    barsB = [(720 + 155 - 15, 30)]
    d['Type Upper'] = c_glass_word('STR', 540, 720 - 230 - 120, 240, 330, SHIFT_U, barsA)
    d['Type Lower'] = c_glass_word('ATA', 540, 720 + 190 - 120, 240, 330, SHIFT_L, barsB)
    d['Crosshair'] = path(f'M{540 + 330 - 48} {720 - 560}H{540 + 330 - 16}M{540 + 330 + 16} {720 - 560}H{540 + 330 + 48}M{540 + 330} {720 - 560 - 48}V{720 - 560 - 16}M{540 + 330} {720 - 560 + 16}V{720 - 560 + 48}', stroke='#F4F4F4', sw=2)
    d['Label · Index'] = text(1020, 1380, 'STRATA / 07', size=18, weight=500, fill='#F4F4F4', mono=True, ls='1.8', anchor='end')
    return d

# ======================================================================
# Thumbnails (32x32) for the Layers panel, keyed by layer name
# ======================================================================
def th_text(ch, col, size=20, weight=800, mono=False, y=None):
    return lambda x, y0: text(x + 16, y0 + (y if y else 23), ch, size=size, weight=weight, fill=col, anchor='middle', mono=mono)

def thumbs_a():
    return {
        'Background': lambda x, y: rect(x, y, 32, 32, fill='#000000'),
        'Grid': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(''.join(f'M{x + i * 8} {y}v32M{x} {y + i * 8}h32' for i in range(1, 4)), stroke='#4A4A4A', sw=1),
        'Corner Frame': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 4} {y + 10}V{y + 4}H{x + 10}M{x + 22} {y + 4}H{x + 28}V{y + 10}M{x + 28} {y + 22}V{y + 28}H{x + 22}M{x + 10} {y + 28}H{x + 4}V{y + 22}', stroke=OR, sw=1.5),
        'Kanji': lambda x, y: rect(x, y, 32, 32, fill='#000') + text(x + 16, y + 26, '積', size=26, weight=900, fill=OR, anchor='middle'),
        'Crosshair': lambda x, y: rect(x, y, 32, 32, fill='#000') + circle(x + 16, y + 16, 9, stroke=BONE + '@0.8', sw=1.2) + path(f'M{x + 3} {y + 16}h7M{x + 22} {y + 16}h7M{x + 16} {y + 3}v7M{x + 16} {y + 22}v7', stroke=BONE + '@0.8', sw=1.2),
        'Glass Sphere': lambda x, y: rect(x, y, 32, 32, fill='#000') + circle(x + 16, y + 16, 11, fill=url(rad_grad([(0, '#FFFFFF@0.05'), (0.7, '#FFFFFF@0.12'), (1, '#6A8CFF@0.7')], cx=.4, cy=.35, r=.7))) + circle(x + 16, y + 16, 11, stroke='#FFFFFF@0.6', sw=1) + ellipse(x + 12, y + 11, 3, 1.6, fill='#FFFFFF@0.8', transform=f'rotate(-35 {x+12} {y+11})'),
        'Chrome Ring': lambda x, y: rect(x, y, 32, 32, fill='#000') + ellipse(x + 16, y + 16, 12, 5.5, stroke=url(lin_grad([(0, '#FFFFFF'), (.5, '#6A6A6A'), (1, '#EDEDED')], 0, 0, 1, 1)), sw=2.4, transform=f'rotate(-20 {x+16} {y+16})'),
        'Logotype': lambda x, y: rect(x, y, 32, 32, fill='#000') + text(x + 16, y + 22, 'KŌ', size=15, weight=900, fill=BONE, anchor='middle'),
        'Studio Line': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 5} {y + 11}h22M{x + 5} {y + 17}h17M{x + 5} {y + 23}h20', stroke=OR, sw=1.6),
        'Barcode': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(barcode_path(x + 4, y + 8, 24, 16, 3), fill=BONE),
        'Tech Block': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 5} {y + 9}h12M{x + 5} {y + 15}h18M{x + 5} {y + 21}h14', stroke=OR, sw=1.6),
        'Katakana Tag': lambda x, y: rect(x, y, 32, 32, fill='#000') + text(x + 16, y + 23, 'ス', size=17, weight=800, fill=OR, anchor='middle'),
    }

def thumbs_b():
    return {
        'Background': lambda x, y: rect(x, y, 32, 32, fill=CREAM),
        'Stripes': lambda x, y: g(rect(x, y, 32, 32, fill=CREAM), path(''.join(f'M{x + i * 9 - 4} {y + 32}L{x + i * 9 + 28} {y}' for i in range(0, 5)), stroke=INK, sw=4), clip=clip_rect(x + 5, y + 4, 15, 24)),
        'Grid': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(''.join(f'M{x + i * 8} {y}v32M{x} {y + i * 8}h32' for i in range(1, 4)), stroke=GRIDC, sw=1.2),
        'Corner Frame': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(f'M{x + 4} {y + 11}V{y + 4}H{x + 11}M{x + 21} {y + 4}H{x + 28}V{y + 11}M{x + 28} {y + 21}V{y + 28}H{x + 21}M{x + 11} {y + 28}H{x + 4}V{y + 21}', stroke=TERRA, sw=1.5),
        'Registration': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + circle(x + 16, y + 16, 9, stroke=INK, sw=1.2) + path(f'M{x + 16} {y + 16}m-12 0a12 12 0 0 1 12 12', stroke=TERRA, sw=1.6),
        'Crosshair': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(f'M{x + 3} {y + 16}h11M{x + 18} {y + 16}h11M{x + 16} {y + 3}v11M{x + 16} {y + 18}v11', stroke=INK, sw=1.2),
        'Ruler': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(f'M{x + 3} {y + 18}h26' + ''.join(f'M{x + 3 + i * 3.25:.1f} {y + 18}v{-7 if i % 5 == 0 else -4}' for i in range(9)), stroke=INK, sw=1.2),
        'Label · Title': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(f'M{x + 5} {y + 20}h16', stroke=INK, sw=2) + path(f'M{x + 5} {y + 14}h22', stroke=INK, sw=1),
        'Label · Mod': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + path(f'M{x + 11} {y + 20}h16', stroke=INK, sw=2) + path(f'M{x + 5} {y + 14}h22', stroke=INK, sw=1),
        'Glass Prism': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + poly([(x + 5, y + 21), (x + 21, y + 8), (x + 28, y + 11), (x + 12, y + 25)], fill='#FFFFFF@0.5', stroke=INK + '@0.7', sw=1),
        'Glass Sphere': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + circle(x + 16, y + 16, 11, fill='#FFFFFF@0.35', stroke=INK + '@0.7', sw=1) + ellipse(x + 12, y + 11, 3, 1.6, fill='#FFFFFF', transform=f'rotate(-35 {x+12} {y+11})'),
        'Glass Torus': lambda x, y: rect(x, y, 32, 32, fill=CREAM) + ellipse(x + 16, y + 17, 12, 8, fill='#FFFFFF@0.35', stroke=INK + '@0.7', sw=1) + ellipse(x + 16, y + 17, 5, 2.6, fill=CREAM, stroke=INK + '@0.7', sw=1),
    }

def thumbs_c():
    return {
        'Background': lambda x, y: rect(x, y, 32, 32, fill='#000'),
        'Haze': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x} {y + 12}Q{x + 10} {y + 4} {x + 20} {y + 14}T{x + 32} {y + 10}', stroke='#FFFFFF@0.5', sw=5) + path(f'M{x} {y + 24}Q{x + 12} {y + 16} {x + 22} {y + 26}T{x + 32} {y + 22}', stroke='#FFFFFF@0.28', sw=5),
        'Label · Fig': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 5} {y + 11}h14M{x + 5} {y + 17}h20', stroke='#F4F4F4', sw=1.4),
        'Cyan Bar A': lambda x, y: rect(x, y, 32, 32, fill='#000') + rect(x + 3, y + 12, 26, 8, fill=CY),
        'Cyan Bar B': lambda x, y: rect(x, y, 32, 32, fill='#000') + rect(x + 5, y + 12, 24, 8, fill=CY),
        'Type Upper': lambda x, y: rect(x, y, 32, 32, fill='#000') + text(x + 16, y + 22, 'S', size=24, weight=700, fill='#FFFFFF@0.15', anchor='middle') + text(x + 16, y + 22, 'S', size=24, weight=700, fill='none', stroke='#FFFFFF@0.7', sw=1, anchor='middle'),
        'Type Lower': lambda x, y: rect(x, y, 32, 32, fill='#000') + text(x + 16, y + 22, 'A', size=24, weight=700, fill='#FFFFFF@0.15', anchor='middle') + text(x + 16, y + 22, 'A', size=24, weight=700, fill='none', stroke='#FFFFFF@0.7', sw=1, anchor='middle'),
        'Crosshair': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 6} {y + 16}h7M{x + 19} {y + 16}h7M{x + 16} {y + 6}v7M{x + 16} {y + 19}v7', stroke='#F4F4F4', sw=1.3),
        'Label · Index': lambda x, y: rect(x, y, 32, 32, fill='#000') + path(f'M{x + 9} {y + 16}h18', stroke='#F4F4F4', sw=1.4),
    }
