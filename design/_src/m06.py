"""06-icons.svg — icon sheet + construction rules"""
from svglib import *
from components import *
from editor import logomark

W, H = 1440, 900

GROUPS = [
    ('Actions', ['plus', 'minus', 'close', 'check', 'duplicate', 'trash', 'undo', 'redo', 'reset', 'more', 'settings', 'help', 'keyboard', 'export', 'download', 'folder']),
    ('Navigation', ['chevron-down', 'chevron-up', 'chevron-right', 'chevron-left', 'arrow-up', 'arrow-down']),
    ('Transport', ['play', 'pause', 'skip-back', 'loop']),
    ('Tools', ['move', 'rotate', 'scale', 'eyedropper']),
    ('Layer state', ['eye', 'eye-off', 'lock', 'unlock', 'grip', 'link', 'snap']),
    ('Layer kind', ['text', 'shape', 'image', 'marks', 'object3d', 'type3d', 'background']),
    ('View', ['view-2d', 'view-explode', 'view-orbit', 'camera', 'sun', 'grid', 'sliders']),
    ('Status', ['warning', 'error', 'info', 'success']),
]

def build():
    reset()
    o = []
    o.append(logomark(24, 22, 16))
    o.append(text(48, 34.5, 'STRATA', size=12, weight=600, fill='t1', mono=True, ls='0.18em'))
    o.append(text(112, 34.5, 'Icon set v1', size=12, weight=500, fill='t2'))
    o.append(text(W - 24, 34, '55 icons  \u00b7  16 \u00d7 16 grid  \u00b7  stroke 1.25  \u00b7  round cap / join  \u00b7  currentColor', size=10, fill='t3', mono=True, anchor='end'))
    o.append(hline(24, W - 24, 48, 'b_sub'))

    # ------------------------------------------------ construction (left)
    X0, Y0 = 24, 72
    o.append(overline(X0, Y0 + 10, 'Construction', fill='t2'))
    o.append(hline(X0, X0 + 320, Y0 + 18, 'b_def'))
    gx, gy, gs = X0 + 32, Y0 + 44, 256
    cell = gs / 16
    o.append(rect(gx, gy, gs, gs, fill='#0F0F0F'))
    for i in range(17):
        col = '#FFFFFF@0.16' if i % 4 == 0 else '#FFFFFF@0.06'
        o.append(line(gx + i * cell, gy, gx + i * cell, gy + gs, col, 1))
        o.append(line(gx, gy + i * cell, gx + gs, gy + i * cell, col, 1))
    # live area 12x12 (inset 2)
    o.append(rect(gx + 2 * cell, gy + 2 * cell, 12 * cell, 12 * cell, stroke='#FF4A1C@0.6', sw=1, stroke_dasharray='4 3'))
    o.append(icon('object3d', gx, gy, gs, color='t1', sw=1.25 * 16))
    o.append(text(gx, gy + gs + 16, '16 px grid  \u00b7  live area 12 \u00d7 12 (2 px inset)', size=10, fill='t3', mono=True))
    rules = [('Stroke', '1.25 px, round cap, round join'), ('Fill', 'none (dots only: .01 length path)'),
             ('Corner', 'r 1.5 on boxes, r 0 on strokes'), ('Sizes', '16 (UI)  \u00b7  12 (layer kind)'),
             ('Hit area', '24 \u00d7 24, icon centered'), ('Color', 't2 \u2192 t1 hover/active \u2192 acc selected')]
    ry = gy + gs + 40
    for k, v in rules:
        o.append(text(X0, ry, k, size=10, fill='t3', mono=True))
        o.append(text(X0 + 72, ry, v, size=10, fill='t2', mono=True))
        ry += 18
    # state strip
    ry += 16
    o.append(overline(X0, ry + 10, 'States', fill='t2'))
    o.append(hline(X0, X0 + 320, ry + 18, 'b_def'))
    states = [('default', 'default', False, False), ('hover', 'hover', False, False), ('active', 'active', False, False),
              ('selected', 'default', True, False), ('accent', 'default', True, True), ('disabled', 'disabled', False, False)]
    sy = ry + 32
    for i, (nm, st, sel, acc) in enumerate(states):
        sx = X0 + i * 54
        o.append(icon_btn(sx + 8, sy, 'settings', st, selected=sel, accent=acc))
        o.append(text(sx + 20, sy + 40, nm, size=10, fill='t3', mono=True, anchor='middle'))

    # ------------------------------------------------ icon grid (right)
    GX, GY = 392, 72
    PX = 128
    y = GY
    row_h = 92
    placed_rows = []
    def draw_group(title, names, col0, y):
        o.append(overline(GX + col0 * PX, y + 10, title, fill='t2'))
        o.append(hline(GX + col0 * PX, GX + (col0 + min(len(names), 8 - col0)) * PX - 16, y + 18, 'b_def'))
        for i, n in enumerate(names):
            c = col0 + (i % 8)
            r = i // 8
            cx = GX + c * PX
            cy = y + 30 + r * 72
            o.append(rect(cx, cy, 112, 64, fill='#FFFFFF@0.025', rx=4))
            o.append(icon(n, cx + 20, cy + 8, 32, color='t1', sw=2.5))
            o.append(icon(n, cx + 76, cy + 16, 16, color='t2'))
            o.append(text(cx + 56, cy + 58, n, size=10, fill='t3', mono=True, anchor='middle'))
        return y + 30 + ((len(names) - 1) // 8 + 1) * 72
    g_ = dict(GROUPS)
    y = draw_group('Actions', g_['Actions'], 0, y) + 6
    y = draw_group('Navigation', g_['Navigation'], 0, y) + 6
    # transport + tools share a row
    draw_group('Transport', g_['Transport'], 0, y)
    y2 = draw_group('Tools', g_['Tools'], 4, y) + 6
    y = y2
    y = draw_group('Layer state', g_['Layer state'], 0, y) + 6
    y = draw_group('Layer kind', g_['Layer kind'], 0, y) + 6
    y = draw_group('View', g_['View'], 0, y) + 6
    y = draw_group('Status', g_['Status'], 0, y)
    return document(W, H, ''.join(o), 'STRATA \u2014 Icon set',
                    '1440x900. All 55 UI icons at 32 px and 16 px with construction rules. Mockup 06.', bg='#0A0A0A')

if __name__ == '__main__':
    open('out/06-icons.svg', 'w').write(build())
    print('ok')
