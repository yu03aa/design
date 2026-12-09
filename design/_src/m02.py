"""02-editor-2d.svg — 2D view, template (b), Glass Torus selected (Material + Motion visible)"""
import math
from svglib import *
from components import *
from editor import *
from inspector import *
import art
from art import Cam, mat
import tdata

B = tdata.B
CW, CH = 1920, 1080

def b_flat(include_objects=True, only=None):
    """flat 2D composition in canvas coords. returns (svg, behind_planes_list)"""
    planes = []
    for L in B['layers']:
        if L['kind'] in ('background', 'marks'):
            planes.append(art.b_plane(L['name']))
    objs = []
    if include_objects:
        objs.append(art.b_glass_prism(960 + 36, 540 - 248, planes, L=560, a=150, rot=-34))
        objs.append(art.b_glass_sphere(960 + 456, 540 - 76, 220, planes))
        objs.append(art.b_glass_torus(960 + 240, 540 + 173, planes, R=200, r=78, rot_x=50, rot_z=14))
    return planes, objs

def torus_bounds():
    R, r, rx, rz = 200, 78, 50, 14
    a = R + r
    b = R * math.cos(math.radians(rx)) + r
    t = math.radians(rz)
    hw = math.sqrt((a * math.cos(t)) ** 2 + (b * math.sin(t)) ** 2)
    hh = math.sqrt((a * math.sin(t)) ** 2 + (b * math.cos(t)) ** 2)
    return hw, hh

def build():
    reset()
    fx, fy, fw, fh, fit = frame_rect(CW, CH)
    cam = Cam(0, 0, 5500, fit, (0, 0, 0), VCX, VCY)
    vclip = clip_rect(VX0, VY0, VW, VH)
    vp = [rect(VX0, VY0, VW, VH, fill='#0A0A0A')]
    vp.append(draw_grid(cam, vclip))
    planes, objs = b_flat()
    vp.append(g(*planes, *objs, transform=f'translate({f2(fx)} {f2(fy)}) scale({f2(round(fit,5))})'))
    vp.append(scrim(fx, fy, fw, fh))
    vp.append(frame_overlay(fx, fy, fw, fh, CW, CH, '16:9', fit))

    def C(x, y):  # canvas -> screen
        return (fx + x * fit, fy + y * fit)
    # hover: prism bbox (rotated rect of 560x150 at -34deg)
    cxp, cyp = 960 + 36, 540 - 248
    th = math.radians(34)
    hw = (560 / 2) * math.cos(th) + (130 / 2) * math.sin(th) + 24
    hh = (560 / 2) * math.sin(th) + (130 / 2) * math.cos(th) + 4
    hp = [C(cxp - hw, cyp - hh), C(cxp + hw, cyp - hh), C(cxp + hw, cyp + hh), C(cxp - hw, cyp + hh)]
    vp.append(hover_outline(hp))
    # selection: torus
    thw, thh = torus_bounds()
    tcx, tcy = 960 + 240, 540 + 173
    sp = [C(tcx - thw, tcy - thh), C(tcx + thw, tcy - thh), C(tcx + thw, tcy + thh), C(tcx - thw, tcy + thh)]
    vp.append(sel_outline(sp))
    vp.append(gizmo_move(cam, (240, -173, 60)))
    chip, _ = readout_chip(sp[2][0] + 8, sp[2][1] + 8, 'Glass Torus', '560 \u00d7 412')
    vp.append(chip)
    body = [g(*vp, clip=vclip)]

    T = art.thumbs_b()
    rows = [
        dict(name='Glass Torus', dims='560 \u00d7 412', kind='object3d', thumb=T['Glass Torus']),
        dict(name='Glass Sphere', dims='440 \u00d7 440', kind='object3d', thumb=T['Glass Sphere']),
        dict(name='Glass Prism', dims='560 \u00d7 150', kind='object3d', thumb=T['Glass Prism']),
        dict(name='Label \u00b7 Mod', dims='537 \u00d7 22', kind='marks', thumb=T['Label · Mod']),
        dict(name='Label \u00b7 Title', dims='277 \u00d7 22', kind='marks', thumb=T['Label · Title']),
        dict(name='Ruler', dims='1300 \u00d7 36', kind='marks', thumb=T['Ruler']),
        dict(name='Crosshair', dims='1500 \u00d7 800', kind='marks', thumb=T['Crosshair']),
        dict(name='Registration', dims='820 \u00d7 820', kind='marks', thumb=T['Registration']),
        dict(name='Corner Frame', dims='1840 \u00d7 1000', kind='marks', thumb=T['Corner Frame']),
        dict(name='Grid', dims='1920 \u00d7 1080', kind='marks', thumb=T['Grid']),
        dict(name='Stripes', dims='461 \u00d7 820', kind='marks', thumb=T['Stripes']),
        dict(name='Background', dims='1920 \u00d7 1080', kind='background', thumb=T['Background'], locked=True),
    ]
    body.append(layers_panel(rows, dict(ratio=3, w=1920, h=1080, color='#ECE6D6', env='Studio', intensity='1.0'), sel=0, hover=2))

    body.append(insp_panel_bg())
    hdr, y = insp_header('Glass Torus', '3D Object \u00b7 Torus', 'object3d')
    body.append(hdr)
    s, y = sec_transform(y, ['240', '-173'], ['-50', '0', '14'], ['1', '1', '1']); body.append(s)
    s, y = sec_depth(y, 60, 12, 12, 60); body.append(s)
    s, y = sec_appearance(y, expanded=False); body.append(s)
    s, y = sec_collapsed(y, 'Torus', 'R 200 \u00b7 r 78'); body.append(s)
    s, y = sec_material_glass(y, tint='#F4F8F8', tr=1.0, ior=1.45, th=90, rough=0.05, disp=0.5); body.append(s)
    s, y = sec_motion(y, 'Spin', 'spin', 1, 'turn', 1, 0.0, axis=2, playhead=1.6 / 4.0); body.append(s)
    assert y <= H, ('inspector overflow', y)

    lanes = [
        dict(icon='camera', name='Camera', label='\u00b148 px', preset='sway', cycles=1, phase=0.0),
        dict(icon='marks', name='Registration', label='Spin 1 turn', preset='spin', cycles=1, phase=0.0),
        dict(icon='marks', name='Ruler', label='Drift 40 px', preset='drift', cycles=1, phase=0.0),
        dict(icon='object3d', name='Glass Prism', label='Sway 6\u00b0', preset='sway', cycles=1, phase=0.0),
        dict(icon='object3d', name='Glass Sphere', label='Float 18 px', preset='float', cycles=1, phase=0.33),
        dict(icon='object3d', name='Glass Torus', label='Spin 1 turn', preset='spin', cycles=1, phase=0.0),
    ]
    body.append(timeline(1.6, 4.0, 15, lanes, sel_lane=5, camera='Parallax Drift'))
    body.append(tool_bar('move', snap=True))
    body.append(help_button())
    body.append(zoom_chip('32%'))
    body.append(view_control('2d', 30))
    body.append(axis_triad(cam))
    body.append(topbar('Glass Calibration Chart', 'Saved'))
    return document(W, H, ''.join(body), 'STRATA — Editor, 2D view (template b)',
                    '1440x900. Glass Calibration Chart in 2D view, Glass Torus selected; Inspector shows Material and Motion. Mockup 02.', bg='#0A0A0A')

if __name__ == '__main__':
    open('out/02-editor-2d.svg', 'w').write(build())
    print('ok')
