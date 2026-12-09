"""03-export-gif.svg — Export dialog, GIF tab, rendering in progress"""
from svglib import *
from components import *
from editor import *
import art
import m01
from art import mat

DX, DY, DW, DH = 280, 126, 880, 648

def preview_art(px, py, pw, ph):
    """frame contents of the Explode view, scaled into a pw x ph box (no grid / gizmo / dim)"""
    cam, (fx, fy, fw, fh, fit), depth = m01.make_cam()
    stack, quads, c3 = m01.a_stack(cam, depth, edges=False)
    k = pw / fw
    cid = clip_rect(px, py, pw, ph)
    return g(g(rect(fx - 40, fy - 40, fw + 80, fh + 80, fill='#000000'), *stack,
               transform=f'translate({f2(px)} {f2(py)}) scale({f2(round(k,5))}) translate({f2(-fx)} {f2(-fy)})'), clip=cid)

def label(x, y, s, dis=False):
    return text(x, y + 15.5, s, size=11, fill=('t_dis' if dis else 't2'))

def build():
    reset()
    o = [m01.body_svg()]
    o.append(rect(0, 0, W, H, fill='#000000@0.6'))
    o.append(shadow(DX, DY, DW, DH, rx=12, blur_std=24, dy=24, op=0.7))
    o.append(rect(DX, DY, DW, DH, fill='raised', rx=12))
    o.append(hair(DX, DY, DW, DH, 'b_def', rx=12))
    # header
    o.append(text(DX + 24, DY + 34, 'Export', size=14, weight=600, fill='t1'))
    o.append(text(DX + 24 + 62, DY + 33.5, 'Explode Poster \u00b7 1080 \u00d7 1350', size=10, fill='t3', mono=True))
    o.append(icon_btn(DX + DW - 16 - 24, DY + 16, 'close', 'default'))
    o.append(hline(DX, DX + DW, DY + 55, 'b_def'))
    # tabs
    o.append(tabs(DX + 24, DY + 56, ['GIF', 'PNG', 'WebM'], 0, gap=24, h=40, line_w=0, badge={2: 'BETA'}))
    o.append(hline(DX, DX + DW, DY + 95, 'b_def'))
    # left pane
    LP = 384
    o.append(rect(DX, DY + 96, LP, 480, fill='#0A0A0A'))
    o.append(vline(DX + LP, DY + 96, DY + 576, 'b_def'))
    pw, ph = 336, 420
    px, py = DX + 24, DY + 120
    # checker-less preview with frame marks
    o.append(preview_art(px, py, pw, ph))
    o.append(rect(px, py, pw, ph, stroke='#FFFFFF@0.20', sw=1))
    # live frame chip
    o.append(rect(px + 8, py + 8, 112, 20, fill='#000000@0.7', rx=4))
    o.append(circle(px + 18, py + 18, 3, fill='acc'))
    o.append(text(px + 28, py + 21.5, 'FRAME 28 / 45', size=10, weight=500, fill='t1', mono=True, ls='0.4'))
    o.append(text(px, py + ph + 18, '800 \u00d7 1000 px \u00b7 45 frames \u00b7 3.00 s \u00b7 15 fps', size=10, fill='t3', mono=True))
    # right pane
    RX = DX + LP + 24
    RW = DW - LP - 48
    FXc = RX + 112
    FWc = RW - 112
    y = DY + 120
    # lock banner
    o.append(rect(RX, y, RW, 32, fill='#FFFFFF@0.04', rx=4))
    o.append(icon('lock', RX + 8, y + 8, 16, color='t2'))
    o.append(text(RX + 32, y + 20.5, 'Settings are locked while rendering.', size=11, fill='t2'))
    y += 48
    rows = []
    def lab(s):
        return label(RX, y + 4, s, dis=True)
    # name
    o.append(lab('File name'))
    o.append(rect(FXc, y, FWc, 24, fill='#FFFFFF@0.03', rx=4))
    o.append(text(FXc + 8, y + 16, 'explode-poster', size=11, fill='t_dis', mono=True))
    o.append(text(FXc + FWc - 8, y + 16, '.gif', size=11, fill='t_dis', mono=True, anchor='end'))
    y += 36
    o.append(lab('Size'))
    s, _ = seg(FXc, y, ['480', '640', '800', '1080'], sel=2, item_w=52, mono=True, disabled=True)
    o.append(s)
    o.append(text(FXc + 4 * 52 + 12, y + 16, '\u2192 800 \u00d7 1000', size=10, fill='t_dis', mono=True))
    y += 36
    o.append(lab('FPS'))
    s, _ = seg(FXc, y, ['12', '15', '24', '30'], sel=1, item_w=52, mono=True, disabled=True)
    o.append(s)
    y += 36
    o.append(lab('Duration'))
    o.append(numfield(FXc, y, 96, None, '3.0', state='disabled', unit='s'))
    o.append(icon('link', FXc + 104, y + 4, 16, color='t_dis'))
    o.append(text(FXc + 126, y + 16, 'Linked to timeline \u00b7 45 frames', size=10, fill='t_dis', mono=True))
    y += 36
    o.append(lab('Colors'))
    o.append(slider(FXc, y, FWc - 72, (128 - 32) / 224, state='disabled'))
    o.append(numfield(FXc + FWc - 64, y, 64, None, '128', state='disabled'))
    y += 36
    o.append(lab('Palette'))
    s, _ = seg(FXc, y, ['Global', 'Per frame'], sel=0, widths=[72, 84], disabled=True)
    o.append(s)
    y += 36
    o.append(lab('Dither'))
    o.append(select(FXc, y, 176, 'Floyd\u2013Steinberg', state='disabled'))
    y += 36
    o.append(lab('Quality'))
    o.append(toggle(FXc, y + 4, True, 'disabled'))
    o.append(text(FXc + 40, y + 16, 'Render at 2\u00d7, then downscale', size=11, fill='t_dis'))
    y += 36
    o.append(hline(RX, RX + RW, y + 2, 'b_sub'))
    y += 14
    o.append(text(RX, y + 12, 'ESTIMATED', size=10, weight=500, fill='t3', mono=True, ls='0.8'))
    o.append(text(RX + RW, y + 12, '\u2248 4.2 MB \u00b7 loops forever', size=11, fill='t2', mono=True, anchor='end'))
    # footer
    FY = DY + 576
    o.append(hline(DX, DX + DW, FY, 'b_def'))
    o.append(text(DX + 24, FY + 26, 'Rendering frames', size=11, weight=500, fill='t1'))
    o.append(text(DX + 24 + 560, FY + 26, '28 / 45  \u00b7  62%', size=11, fill='t1', mono=True, anchor='end'))
    o.append(progress(DX + 24, FY + 34, 560, 28 / 45))
    # stage chips
    sx = DX + 24
    for i, (nm, st) in enumerate([('RENDER', 'on'), ('QUANTIZE', 'off'), ('ENCODE', 'off')]):
        col = 'acc' if st == 'on' else 't3'
        o.append(circle(sx + 3, FY + 56, 3, fill=(col if st == 'on' else None), stroke=(None if st == 'on' else 't3'), sw=1))
        o.append(text(sx + 12, FY + 59.5, f'{i + 1} {nm}', size=10, weight=500, fill=('t1' if st == 'on' else 't3'), mono=True, ls='0.8'))
        sx += 12 + tw(f'{i + 1} {nm}', 10, True) + 16
    o.append(text(DX + 24 + 560, FY + 59.5, '~9 s left', size=10, fill='t3', mono=True, anchor='end'))
    o.append(btn(DX + DW - 24 - 88, FY + 20, 88, 'Cancel', 'secondary', 'default', h=32, fs=12))
    o.append(btn(DX + DW - 24 - 88 - 8 - 112, FY + 20, 112, 'Download', 'primary', 'disabled', ic='download', h=32, fs=12))
    return document(W, H, ''.join(o), 'STRATA — Export dialog (GIF, rendering)',
                    '1440x900. Export modal over the editor, GIF tab, rendering frame 28 of 45. Mockup 03.', bg='#0A0A0A')

if __name__ == '__main__':
    open('out/03-export-gif.svg', 'w').write(build())
    print('ok')
