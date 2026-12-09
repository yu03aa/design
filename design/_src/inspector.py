"""Inspector section builders. Each returns (svg, next_y)."""
from editor import *

RP = 28  # row pitch

def sec_transform(y, pos, rot, scl, has_z=True):
    o = [sec(y, 'Transform', right=icon_btn(IX + RIGHT_W - 8 - 24, y + 4, 'link', 'default', selected=True, size=24))]
    yy = y + 36
    o.append(row_nums(yy, 'Pos', pos, labels=('X', 'Y', 'Z')[:len(pos)], units=None)); yy += RP
    o.append(row_nums(yy, 'Rot', rot, units=None)); yy += RP
    o.append(row_nums(yy, 'Scale', scl)); yy += RP
    return ''.join(o), yy + 4

def sec_depth(y, z, order, total, eff, z_range=0.5):
    o = [sec(y, 'Depth')]
    yy = y + 36
    o.append(field_label(IX + IPAD, yy, 'Z'))
    o.append(numfield(FX, yy, 72, None, str(z), unit='px'))
    o.append(slider(FX + 80, yy, FW - 80, z_range, center=True))
    yy += RP
    o.append(field_label(IX + IPAD, yy, 'Order'))
    o.append(text(FX + 8, yy + 16, f'{order} / {total}', size=11, fill='t1', mono=True))
    o.append(text(FX + FW, yy + 16, f'Z {eff} px', size=10, fill='t3', mono=True, anchor='end'))
    yy += RP
    return ''.join(o), yy + 4

def sec_appearance(y, expanded=False, opacity=100, blend='Normal'):
    if not expanded:
        return sec(y, 'Appearance', expanded=False), y + 32
    o = [sec(y, 'Appearance')]
    yy = y + 36
    o.append(row_slider(yy, 'Opacity', opacity / 100, str(opacity), unit='%')); yy += RP
    o.append(row_select(yy, 'Blend', blend)); yy += RP
    return ''.join(o), yy + 4

def sec_collapsed(y, title, summary=None):
    o = sec(y, title, expanded=False)
    if summary:
        o += text(IX + RIGHT_W - 16, y + 20, summary, size=10, fill='t3', mono=True, anchor='end')
    return o, y + 32

def sec_text(y):
    o = [sec(y, 'Text')]
    yy = y + 36
    # content textarea
    o.append(field_label(IX + IPAD, yy, 'Text'))
    o.append(rect(FX, yy, FW, 56, fill='ctl', rx=4)); o.append(hair(FX, yy, FW, 56, 'b_sub', rx=4))
    o.append(text(FX + 8, yy + 21, '積', size=12, fill='t1'))
    o.append(text(FX + 8, yy + 39, '層', size=12, fill='t1'))
    yy += 64
    o.append(row_select(yy, 'Font', 'Hiragino Sans')); yy += RP
    o.append(field_label(IX + IPAD, yy, 'Weight'))
    o.append(select(FX, yy, 108, '900 Black'))
    o.append(numfield(FX + 112, yy, 112, 'Aa', '460', unit='px')); yy += RP
    o.append(row_nums_pair(yy, 'Space', [('Tr', '0.00'), ('Ld', '0.92')])); yy += RP
    o.append(field_label(IX + IPAD, yy, 'Align'))
    s, _ = seg(FX, yy, ['', '', ''], sel=1, item_w=36, icons=['align-l', 'align-c', 'align-r']) if False else seg(FX, yy, ['L', 'C', 'R'], sel=1, item_w=36, mono=True)
    o.append(s); yy += RP
    o.append(row_color(yy, 'Color', '#FF4A1C')); yy += RP
    return ''.join(o), yy + 4

def row_nums_pair(y, label, pairs):
    o = [field_label(IX + IPAD, y, label)]
    for i, (lab, v) in enumerate(pairs):
        o.append(numfield(FX + i * 114, y, 110, lab, v))
    return ''.join(o)

def sec_motion(y, preset='Float', key='float', amp=10, unit='px', cycles=1, phase=0.0, axis=1, playhead=0.4, axis_disabled=False):
    o = [sec(y, 'Motion', right=text(IX + RIGHT_W - 16, y + 20, 'LOOP 3.0 S', size=10, fill='t3', mono=True, anchor='end', ls='0.8'))]
    yy = y + 36
    o.append(field_label(IX + IPAD, yy, 'Preset'))
    o.append(select(FX, yy, FW, preset, lead=lambda x, yv: wave_glyph(x, yv + 4, key, color='t2')))
    yy += RP
    maxv = {'px': 400, '°': 90, '%': 100, 'turn': 4}[unit]
    o.append(row_slider(yy, 'Amp', min(amp / maxv, 1), str(amp), unit=unit)); yy += RP
    o.append(field_label(IX + IPAD, yy, 'Cycles'))
    o.append(stepper(FX, yy, 96, str(cycles)))
    o.append(text(FX + 104, yy + 16, 'per loop · integer', size=10, fill='t3', mono=True))
    yy += RP
    o.append(row_slider(yy, 'Phase', phase, f'{phase:.2f}')); yy += RP
    o.append(field_label(IX + IPAD, yy, 'Axis'))
    s, _ = seg(FX, yy, ['X', 'Y', 'Z'], sel=axis, item_w=40, mono=True, disabled=axis_disabled)
    o.append(s); yy += RP
    o.append(wave_preview(FX - 48 + 0, yy + 2, IW, 36, key, cycles, phase, playhead=playhead))
    yy += 44
    return ''.join(o), yy + 4

def sec_material_glass(y, tint='#FFFFFF', tr=1.0, ior=1.52, th=120, rough=0.04, disp=0.4):
    o = [sec(y, 'Material')]
    yy = y + 36
    # preset tiles 48x48 x5, gap 8 -> 272
    names = ['Glass', 'Chrome', 'Matte', 'Emissive', 'Clay']
    for i, n in enumerate(names):
        tx = IX + IPAD + i * 56
        sel = (i == 0)
        o.append(rect(tx, yy, 48, 48, fill='#0A0A0A', rx=4))
        cx_, cy_ = tx + 24, yy + 24
        if i == 0:
            gg = rad_grad([(0, '#FFFFFF@0.04'), (0.6, '#FFFFFF@0.10'), (0.92, '#8FB4FF@0.55'), (1, '#FFFFFF@0.7')], cx=.4, cy=.35, r=.65)
            o.append(circle(cx_, cy_, 14, fill=url(gg)) + circle(cx_, cy_, 14, stroke='#FFFFFF@0.55', sw=1) + ellipse(cx_ - 5, cy_ - 6, 4, 2, fill='#FFFFFF@0.85', transform=f'rotate(-35 {cx_-5} {cy_-6})'))
        elif i == 1:
            gg = lin_grad([(0, '#F2F2F2'), (0.35, '#7A7A7A'), (0.5, '#E8E8E8'), (0.75, '#3A3A3A'), (1, '#BDBDBD')], 0, 0, 1, 1)
            o.append(circle(cx_, cy_, 14, fill=url(gg)))
        elif i == 2:
            gg = rad_grad([(0, '#8C8C8C'), (1, '#3A3A3A')], cx=.38, cy=.34, r=.8)
            o.append(circle(cx_, cy_, 14, fill=url(gg)))
        elif i == 3:
            gg = rad_grad([(0, '#FFFFFF'), (0.45, '#FF9A7A'), (1, '#FF4A1C')], cx=.5, cy=.5, r=.6)
            f = blur(3)
            o.append(circle(cx_, cy_, 16, fill='#FF4A1C@0.5', filter=url(f)) + circle(cx_, cy_, 12, fill=url(gg)))
        else:
            gg = rad_grad([(0, '#D8B9A4'), (1, '#8A6A58')], cx=.38, cy=.34, r=.8)
            o.append(circle(cx_, cy_, 14, fill=url(gg)))
        o.append(hair(tx, yy, 48, 48, ('acc' if sel else 'b_def'), rx=4, sw=(1.5 if sel else 1)))
        o.append(text(tx + 24, yy + 62, n, size=10, fill=('t1' if sel else 't3'), anchor='middle', weight=(500 if sel else 400)))
    yy += 68
    o.append(row_color(yy, 'Tint', tint)); yy += RP
    o.append(row_slider(yy, 'Trans', tr, f'{tr:.2f}')); yy += RP
    o.append(row_slider(yy, 'IOR', (ior - 1) / 1.5, f'{ior:.2f}')); yy += RP
    o.append(row_slider(yy, 'Thick', th / 400, str(th), unit='px')); yy += RP
    o.append(row_slider(yy, 'Rough', rough, f'{rough:.2f}')); yy += RP
    o.append(row_slider(yy, 'Dispers', disp, f'{disp:.2f}')); yy += RP
    return ''.join(o), yy + 4

def sec_object(y, title='Torus', expanded=False, rows=()):
    if not expanded:
        return sec(y, title, expanded=False), y + 32
    o = [sec(y, title)]
    yy = y + 36
    for r in rows:
        o.append(r(yy)); yy += RP
    return ''.join(o), yy + 4
