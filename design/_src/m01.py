"""01-editor-explode.svg  —  main screen, template (a) in Explode view"""
import math
from svglib import *
from components import *
from editor import *
from inspector import *
import art
from art import Cam, mat
import tdata

A = tdata.A
CW, CH = 1080, 1350

def a_stack(cam, depth, explode=1.0, edges=True, sel_name=None, hover_name=None, flat=False):
    """returns dict(planes=[svg...], overlay=svg, centers={name:(x,y,z)}, quads={name:pts})"""
    layers = A['layers']
    out = []
    behind = []
    quads = {}
    c3 = {}
    sphere_idx = None
    for i, L in enumerate(layers):
        z = i * depth * explode + L['z']
        nm = L['name']
        px, py = L['pos']
        c3[nm] = (px, py, z)
        if L['kind'] in ('background', 'marks', 'text'):
            m = cam.plane_matrix(CW, CH, z)
            s = g(art.a_plane(nm), transform=mat(m))
            out.append(s)
            behind.append(s)
            q = [cam.canvas_pt(m, 0, 0), cam.canvas_pt(m, CW, 0), cam.canvas_pt(m, CW, CH), cam.canvas_pt(m, 0, CH)]
            quads[nm] = q
            if edges and explode > 0.01:
                out.append(poly(q, stroke='#FFFFFF@0.10', sw=1))
            # tight bounds for selection (canvas rect)
            if nm in art.A_BOUNDS:
                x, y, w, h = art.A_BOUNDS[nm]
                quads[nm + ':tight'] = [cam.canvas_pt(m, x, y), cam.canvas_pt(m, x + w, y), cam.canvas_pt(m, x + w, y + h), cam.canvas_pt(m, x, y + h)]
        elif nm == 'Glass Sphere':
            s0 = cam.project((px, py, z))
            r = 210 * s0[2]
            out.append(art.glass_sphere(s0[0], s0[1], r, behind[1:], inv=-1.3))
            quads[nm + ':tight'] = [(s0[0] - r, s0[1] - r), (s0[0] + r, s0[1] - r), (s0[0] + r, s0[1] + r), (s0[0] - r, s0[1] + r)]
        elif nm == 'Chrome Ring':
            out.append(art.chrome_ring(cam, (px, py, z), 270, 250, (-72, 0, 16)))
    return out, quads, c3

def make_cam():
    fx, fy, fw, fh, fit = frame_rect(CW, CH)
    depth = A['view']['depth']
    cam0 = Cam(-38, 14, 3200, 1.0, (0, 0, 245), VCX, VCY)
    # fit stack: compute bbox of projected plane corners at S=1
    pts = []
    for i, L in enumerate(A['layers']):
        z = i * depth + L['z']
        for (x, y) in [(-540, 675), (540, 675), (540, -675), (-540, -675)]:
            pts.append(cam0.project((x, y, z)))
    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
    bw, bh = max(xs) - min(xs), max(ys) - min(ys)
    S = 1.22 * min(fw / bw, fh / bh)
    cam = Cam(-38, 14, 3200, S, (0, 0, 245), VCX, VCY)
    # recenter on the bbox
    pts = [cam.project((x, y, i * depth + L['z'])) for i, L in enumerate(A['layers']) for (x, y) in [(-540, 675), (540, 675), (540, -675), (-540, -675)]]
    bx = (min(p[0] for p in pts) + max(p[0] for p in pts)) / 2
    by = (min(p[1] for p in pts) + max(p[1] for p in pts)) / 2
    cam = Cam(-38, 14, 3200, S, (0, 0, 245), VCX + (VCX - bx), VCY + (VCY - by))
    return cam, (fx, fy, fw, fh, fit), depth

def body_svg():
    cam, (fx, fy, fw, fh, fit), depth = make_cam()
    vclip = clip_rect(VX0, VY0, VW, VH)
    vp = [rect(VX0, VY0, VW, VH, fill='#0A0A0A')]
    vp.append(draw_grid(cam, vclip))
    stack, quads, c3 = a_stack(cam, depth)
    vp.extend(stack)
    vp.append(scrim(fx, fy, fw, fh))
    vp.append(frame_overlay(fx, fy, fw, fh, CW, CH, '4:5', fit))
    # hover (Logotype) + selection (Kanji)
    vp.append(hover_outline(quads['Logotype:tight']))
    sel = quads['Kanji:tight']
    vp.append(sel_outline(sel))
    vp.append(gizmo_move(cam, c3['Kanji']))
    # selection readout
    chip, cwid = readout_chip(sel[2][0] + 8, sel[2][1] + 8, 'Kanji', '460 \u00d7 846')
    vp.append(chip)
    body = [g(*vp, clip=vclip)]

    rows = [  # front -> back
        dict(name='Katakana Tag', dims='266 \u00d7 64', kind='text', thumb=art.thumbs_a()['Katakana Tag']),
        dict(name='Tech Block', dims='205 \u00d7 72', kind='text', thumb=art.thumbs_a()['Tech Block']),
        dict(name='Barcode', dims='240 \u00d7 72', kind='marks', thumb=art.thumbs_a()['Barcode']),
        dict(name='Studio Line', dims='363 \u00d7 64', kind='text', thumb=art.thumbs_a()['Studio Line']),
        dict(name='Logotype', dims='497 \u00d7 121', kind='text', thumb=art.thumbs_a()['Logotype']),
        dict(name='Chrome Ring', dims='540 \u00d7 540', kind='object3d', thumb=art.thumbs_a()['Chrome Ring']),
        dict(name='Glass Sphere', dims='420 \u00d7 420', kind='object3d', thumb=art.thumbs_a()['Glass Sphere']),
        dict(name='Crosshair', dims='600 \u00d7 600', kind='marks', thumb=art.thumbs_a()['Crosshair']),
        dict(name='Kanji', dims='460 \u00d7 846', kind='text', thumb=art.thumbs_a()['Kanji']),
        dict(name='Corner Frame', dims='1008 \u00d7 1278', kind='marks', thumb=art.thumbs_a()['Corner Frame']),
        dict(name='Grid', dims='960 \u00d7 1200', kind='marks', thumb=art.thumbs_a()['Grid']),
        dict(name='Background', dims='1080 \u00d7 1350', kind='background', thumb=art.thumbs_a()['Background'], locked=True),
    ]
    body.append(layers_panel(rows, dict(ratio=0, w=1080, h=1350, color='#000000', env='Night', intensity='1.0'), sel=8, hover=4))

    # inspector
    body.append(insp_panel_bg())
    hdr, y = insp_header('Kanji', 'Text \u00b7 460 \u00d7 846', 'text')
    body.append(hdr)
    s, y = sec_transform(y, ['235', '-90'], ['0', '0', '0'], ['1', '1', '1']); body.append(s)
    s, y = sec_depth(y, 0, 4, 12, 135); body.append(s)
    s, y = sec_appearance(y, expanded=False); body.append(s)
    s, y = sec_text(y); body.append(s)
    s, y = sec_motion(y, 'Float', 'float', 10, 'px', 1, 0.0, axis=1, playhead=1.2 / 3.0); body.append(s)
    assert y <= H + 0, ('inspector overflow', y)

    # timeline
    lanes = [
        dict(icon='camera', name='Camera', label='\u00b16\u00b0', preset='sway', cycles=1, phase=0.0),
        dict(icon='view-explode', name='Depth', label='\u00b110 px', preset='float', cycles=1, phase=0.0),
        dict(icon='text', name='Kanji', label='Float 10 px', preset='float', cycles=1, phase=0.0),
        dict(icon='object3d', name='Glass Sphere', label='Float 28 px', preset='float', cycles=1, phase=0.25),
        dict(icon='object3d', name='Chrome Ring', label='Spin 1 turn', preset='spin', cycles=1, phase=0.0),
        dict(icon='text', name='Tech Block', label='Blink 70 %', preset='blink', cycles=3, phase=0.0),
    ]
    body.append(timeline(1.2, 3.0, 15, lanes, sel_lane=2, camera='Orbit Swing'))
    # floating controls
    body.append(tool_bar('move', snap=False))
    body.append(help_button())
    body.append(zoom_chip('32%'))
    body.append(view_control('explode', 80))
    body.append(axis_triad(cam))
    body.append(topbar('Explode Poster', 'Saved'))
    return ''.join(body)

def build():
    reset()
    return document(W, H, body_svg(), 'STRATA — Editor, Explode view (template a)',
                    '1440x900. Explode Poster in Explode view, Kanji layer selected. Mockup 01.', bg='#0A0A0A')

if __name__ == '__main__':
    open('out/01-editor-explode.svg', 'w').write(build())
    print('ok')
