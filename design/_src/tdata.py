"""Template (art direction) data. Single source for spec tables and mockup artwork.

Coordinates: origin = canvas center, +X right, +Y up, +Z toward viewer. px. Rotation in degrees (x, y, z).
Layer index 0 = back (Background). The Layers panel lists front -> back.
"""

def M(preset='none', amp=None, unit='', cycles=1, phase=0.0, axis='-'):
    return dict(preset=preset, amp=amp, unit=unit, cycles=cycles, phase=phase, axis=axis)

def L(name, kind, sub=None, pos=(0, 0), size=None, rot=(0, 0, 0), scale=(1, 1, 1), z=0, opacity=1.0,
      props='', material=None, motion=None, blend='normal', locked=False):
    return dict(name=name, kind=kind, sub=sub, pos=pos, size=size, rot=rot, scale=scale, z=z, opacity=opacity,
                props=props, material=material, motion=motion or M(), blend=blend, locked=locked)

# ------------------------------------------------------------------ (a) ----
A = dict(
    id='a', title='Explode Poster', sub='Key graphic · KŌSŌ', file='explode-poster',
    canvas=dict(aspect='4:5', w=1080, h=1350, color='#000000', env='Night', env_intensity=1.0),
    loop=dict(duration=3.0, fps=15), view=dict(mode='explode', depth=80, breathe_amp=10, breathe_cycles=1),
    camera=dict(motion='orbitSwing', amount=6, unit='°'),
    palette=[('Black', '#000000', 'キャンバス、Background'), ('Signal orange', '#FF4A1C', '見出し、枠、タグ。UI のアクセントと同じ HEX'),
             ('Bone', '#EFEBE3', 'ロゴタイプ、バーコード、十字線'), ('Graphite', '#2E2E2E', 'グリッド線'), ('Smoke', '#9A9A9A', '予備（二次テキスト）')],
    fonts=['漢字・カタカナ: Hiragino Sans → Noto Sans JP → Yu Gothic（ウェイト 800〜900）',
           'ロゴタイプ（Latin）: Inter 900（バンドル）', '技術表記: JetBrains Mono 500（バンドル）'],
    layers=[
        L('Background', 'background', pos=(0, 0), size=(1080, 1350), props='color=#000000', locked=True),
        L('Grid', 'marks', 'grid', size=(960, 1200), props='style=lines; spacing=80; weight=2; color=#2E2E2E'),
        L('Corner Frame', 'marks', 'cornerFrame', size=(1008, 1278), props='arm=56; weight=4; color=#FF4A1C'),
        L('Kanji', 'text', pos=(235, -90), size=('auto', '≈460×846'),
          props='text="積\\n層"; font=Hiragino Sans; weight=900; size=460; leading=0.92; tracking=0; align=center; color=#FF4A1C',
          motion=M('float', 10, 'px', 1, 0.0, 'Y')),
        L('Crosshair', 'marks', 'crosshair', pos=(-60, 150), size=(600, 600), opacity=0.7,
          props='style=circle+ticks; radius=260; weight=3; color=#EFEBE3; tick every 15° (short 10), 90° (long 24)',
          motion=M('sway', 8, '°', 1, 0.0, 'Z')),
        L('Glass Sphere', 'object3d', 'sphere', pos=(-60, 150), size=(420, 420), z=40,
          props='diameter=420',
          material=dict(preset='glass', tint='#FFFFFF', transmission=1.0, ior=1.45, thickness=160, roughness=0.03, dispersion=0.35),
          motion=M('float', 28, 'px', 1, 0.25, 'Y')),
        L('Chrome Ring', 'object3d', 'ring', pos=(-60, 150), size=(540, 540), rot=(-72, 0, 16), z=60,
          props='outer=540; inner=500; depth=16',
          material=dict(preset='chrome', color='#D8D8D8', roughness=0.08, envIntensity=1.2),
          motion=M('spin', 1, 'turn', 1, 0.0, 'Y')),
        L('Logotype', 'text', pos=(-230, -470), size=('auto', '≈497×121'),
          props='text="KŌSŌ"; font=Inter; weight=900; size=168; tracking=-0.02em; align=left; color=#EFEBE3',
          motion=M('depthBreathing', 30, 'px', 1, 0.25, 'Z')),
        L('Studio Line', 'text', pos=(-297, -588), size=('auto', '≈363×64'),
          props='text="CREATIVE TECH STUDIO\\nA NEW LAYER OF DEPTH."; font=JetBrains Mono; weight=500; size=24; tracking=0.12em; leading=1.35; align=left; color=#FF4A1C'),
        L('Barcode', 'marks', 'barcode', pos=(-360, 575), size=(240, 72),
          props='seed=7; bars=52px tall; label="STRATA-0001" (mono 11px, below bars); color=#EFEBE3'),
        L('Tech Block', 'text', pos=(-376, 479), size=('auto', '≈205×72'),
          props='text="LAYERS 12\\nDEPTH 080 PX\\nLOOP 3.0 S / 15 FPS"; font=JetBrains Mono; weight=500; size=15; tracking=0.10em; leading=1.6; align=left; color=#FF4A1C',
          motion=M('blink', 70, '%', 3, 0.0, '-')),
        L('Katakana Tag', 'text', pos=(340, 570), size=('auto', '≈266×64'),
          props='text="ストラタ"; font=Hiragino Sans; weight=800; size=64; tracking=0.04em; align=center; color=#FF4A1C',
          motion=M('drift', 16, 'px', 1, 0.5, 'X')),
    ],
    copy=dict(headline='積層', logotype='KŌSŌ', tagline='A NEW LAYER OF DEPTH.', katakana='ストラタ'),
)

# ------------------------------------------------------------------ (b) ----
B = dict(
    id='b', title='Glass Calibration Chart', sub='Technical chart · MOD. 04', file='calibration-chart',
    canvas=dict(aspect='16:9', w=1920, h=1080, color='#ECE6D6', env='Studio', env_intensity=1.0),
    loop=dict(duration=4.0, fps=15), view=dict(mode='2d', depth=30, breathe_amp=0, breathe_cycles=1),
    camera=dict(motion='parallaxDrift', amount=48, unit='px'),
    palette=[('Cream', '#ECE6D6', 'キャンバス、Background'), ('Ink', '#14130F', 'ストライプ、十字線、ルーラー、ラベル'),
             ('Terracotta', '#C65A3C', 'コーナーフレーム、レジストレーションの弧'), ('Grid', '#D3CCB9', '細かい方眼'), ('Stone', '#8F8A7C', '予備（二次テキスト）')],
    fonts=['すべてのラベルと目盛り数字: JetBrains Mono 500（大文字、字間 0.14em）'],
    layers=[
        L('Background', 'background', size=(1920, 1080), props='color=#ECE6D6', locked=True),
        L('Stripes', 'marks', 'grid', pos=(-595, 0), size=(461, 820),
          props='style=hatch; angle=45°; pitch=64; weight=32; color=#14130F'),
        L('Grid', 'marks', 'grid', size=(1920, 1080), props='style=lines; spacing=60; weight=2; color=#D3CCB9'),
        L('Corner Frame', 'marks', 'cornerFrame', size=(1840, 1000), props='arm=160; weight=3; color=#C65A3C'),
        L('Registration', 'marks', 'registration', pos=(456, 76), size=(820, 820),
          props='ring r=300 weight=2 color=#14130F; arcs r=340 and r=380, span 100° from -10°, weight=4 color=#C65A3C; center tick 24',
          motion=M('spin', 1, 'turn', 1, 0.0, 'Z')),
        L('Crosshair', 'marks', 'crosshair', pos=(0, -30), size=(1500, 800),
          props='style=cross+ticks; weight=2; color=#14130F; center gap=48; ticks: minor every 12 (len 8), major every 60 (len 20)'),
        L('Ruler', 'marks', 'ruler', pos=(250, 480), size=(1300, 36),
          props='orientation=horizontal; minor every 10 (len 8); major every 50 (len 16); numerals every 100 (mono 12); color=#14130F; weight=2',
          motion=M('drift', 40, 'px', 1, 0.0, 'X')),
        L('Label · Title', 'marks', 'label', pos=(-687, -478), size=('auto', '≈277×22'),
          props='text="CALIBRATION CHART"; font=JetBrains Mono; weight=500; size=22; tracking=0.14em; color=#14130F'),
        L('Label · Mod', 'marks', 'label', pos=(558, -478), size=('auto', '≈537×22'),
          props='text="0°    45°    90°          MOD. 04"; font=JetBrains Mono; weight=500; size=22; tracking=0.14em; color=#14130F'),
        L('Glass Prism', 'object3d', 'prism', pos=(36, 248), size=(560, 150), rot=(20, 0, 34), z=40,
          props='length=560; edge=150',
          material=dict(preset='glass', tint='#FFFFFF', transmission=1.0, ior=1.52, thickness=200, roughness=0.02, dispersion=0.8),
          motion=M('sway', 6, '°', 1, 0.0, 'Z')),
        L('Glass Sphere', 'object3d', 'sphere', pos=(456, 76), size=(440, 440), z=20,
          props='diameter=440',
          material=dict(preset='glass', tint='#FFFFFF', transmission=1.0, ior=1.5, thickness=160, roughness=0.02, dispersion=0.3),
          motion=M('float', 18, 'px', 1, 0.33, 'Y')),
        L('Glass Torus', 'object3d', 'torus', pos=(240, -173), size=(560, 412), rot=(-50, 0, 14), z=60,
          props='major radius=200; tube radius=78',
          material=dict(preset='glass', tint='#F4F8F8', transmission=1.0, ior=1.45, thickness=90, roughness=0.05, dispersion=0.5),
          motion=M('spin', 1, 'turn', 1, 0.0, 'Z')),
    ],
    copy=dict(),
)

# ------------------------------------------------------------------ (c) ----
C = dict(
    id='c', title='Glass Type', sub='Sliced extrusion · FIG. 07', file='glass-type',
    canvas=dict(aspect='3:4', w=1080, h=1440, color='#000000', env='Studio', env_intensity=1.2),
    loop=dict(duration=4.0, fps=15), view=dict(mode='explode', depth=60, breathe_amp=0, breathe_cycles=1),
    camera=dict(motion='dollyBreathe', amount=4, unit='%'),
    palette=[('Black', '#000000', 'キャンバス、Background'), ('Cyan', '#2FD0E3', 'ガラスの背後のアクセントバー'),
             ('White', '#F4F4F4', 'ラベル、十字線'), ('Haze', '#6B6B6B', '手続き生成 Haze の平均グレー'), ('Steel', '#9FB4B9', 'ガラスの色味の候補')],
    fonts=['3D Type: Three.js タイプフェース JSON "helvetiker_bold"（バンドル）', 'ラベル: JetBrains Mono 500（字間 0.10em）'],
    layers=[
        L('Background', 'background', size=(1080, 1440), props='color=#000000', locked=True),
        L('Haze', 'image', pos=(0, 0), size=(1080, 1440), opacity=0.9,
          props='source=procedural "silk" (see formula), grayscale; fit=cover; relief=0',
          motion=M('drift', 20, 'px', 1, 0.0, 'X')),
        L('Label · Fig', 'marks', 'label', pos=(-341, 634), size=('auto', '≈277×52'),
          props='text="FIG. 07\\nSLICED GLASS"; font=JetBrains Mono; weight=500; size=18; tracking=0.10em; leading=1.45; color=#F4F4F4'),
        L('Cyan Bar A', 'shape', 'rect', pos=(-20, 160), size=(760, 30),
          props='fill=#2FD0E3; stroke=none; radius=0', opacity=0.92,
          motion=M('drift', 14, 'px', 1, 0.5, 'X')),
        L('Cyan Bar B', 'shape', 'rect', pos=(30, -155), size=(700, 30),
          props='fill=#2FD0E3; stroke=none; radius=0', opacity=0.92,
          motion=M('drift', 14, 'px', 1, 0.0, 'X')),
        L('Type Upper', 'type3d', pos=(0, 230), size=('auto', '≈740×240'), z=30,
          props='text="STR"; typeface=helvetiker_bold; size=330 (cap ≈240); extrude=140; bevel=6; slices=7; sliceGap=6; shifts(px)=[0,+24,-12,+36,-24,+12,0]',
          material=dict(preset='glass', tint='#FFFFFF', transmission=1.0, ior=1.5, thickness=140, roughness=0.02, dispersion=0.4),
          motion=M('wave', 20, 'px', 1, 0.0, 'X')),
        L('Type Lower', 'type3d', pos=(0, -190), size=('auto', '≈740×240'), z=60,
          props='text="ATA"; typeface=helvetiker_bold; size=330; extrude=140; bevel=6; slices=7; sliceGap=6; shifts(px)=[0,-24,+12,-36,+24,-12,0]',
          material=dict(preset='glass', tint='#FFFFFF', transmission=1.0, ior=1.5, thickness=140, roughness=0.02, dispersion=0.4),
          motion=M('wave', 20, 'px', 1, 0.5, 'X')),
        L('Crosshair', 'marks', 'crosshair', pos=(330, 560), size=(96, 96), props='style=cross; gap=16; weight=2; color=#F4F4F4'),
        L('Label · Index', 'marks', 'label', pos=(411, -650), size=('auto', '≈139×18'),
          props='text="STRATA / 07"; font=JetBrains Mono; weight=500; size=18; tracking=0.10em; color=#F4F4F4'),
    ],
    copy=dict(),
)

TEMPLATES = [A, B, C]

def fmt_pos(p):
    return f"({p[0]}, {p[1]})"

def fmt_size(s):
    if s is None:
        return '—'
    if s[0] == 'auto':
        return f"auto {s[1]}"
    return f"{s[0]}×{s[1]}"

def fmt_motion(m):
    if m['preset'] == 'none':
        return 'none'
    a = '' if m['amp'] is None else f" {m['amp']}{(' ' + m['unit']) if m['unit'] in ('px','turn') else m['unit']}"
    ax = '' if m['axis'] == '-' else f" · {m['axis']}"
    return f"{m['preset']}{a}{ax} · cycles {m['cycles']} · phase {m['phase']:.2f}"

def fmt_material(mt):
    if not mt:
        return '—'
    items = [f"{k}={v}" for k, v in mt.items()]
    return ', '.join(items)

def md_tables(T):
    lines = []
    cv, lp, vw, cm = T['canvas'], T['loop'], T['view'], T['camera']
    mode = {'explode': 'Explode', '2d': '2D', 'orbit': 'Orbit'}[vw['mode']]
    lines.append(f"**シーン**: キャンバス {cv['w']}×{cv['h']}（{cv['aspect']}）、色 `{cv['color']}`、環境 {cv['env']}（強さ {cv['env_intensity']}）。"
                 f"ループ {lp['duration']:.1f} s @ {lp['fps']} fps = {round(lp['duration']*lp['fps'])} フレーム。起動時のビュー **{mode}**、Depth {vw['depth']} px"
                 + (f"、Explode 呼吸 {vw['breathe_amp']} px × {vw['breathe_cycles']} 周期" if vw['breathe_amp'] else '')
                 + f"。カメラモーション **{cm['motion']}** amount {cm['amount']}{cm['unit']}。")
    lines.append('')
    lines.append('| 色 | HEX | 用途 |')
    lines.append('|---|---|---|')
    for n, h, u in T['palette']:
        lines.append(f"| {n} | `{h}` | {u} |")
    lines.append('')
    lines.append('フォント: ' + '; '.join(T['fonts']) + '。')
    lines.append('')
    lines.append('レイヤー（# 0 = 最背面。Layers パネルは逆順で表示）:')
    lines.append('')
    lines.append('| # | 名前 | kind · sub | 位置 | サイズ | 回転 | Z オフセット | 不透明度 |')
    lines.append('|---:|---|---|---|---|---|---:|---:|')
    for i, l in enumerate(T['layers']):
        kind = l['kind'] + (f" · {l['sub']}" if l['sub'] else '')
        rot = '—' if l['rot'] == (0, 0, 0) else f"{l['rot'][0]}°, {l['rot'][1]}°, {l['rot'][2]}°"
        lines.append(f"| {i} | {l['name']} | `{kind}` | {fmt_pos(l['pos'])} | {fmt_size(l['size'])} | {rot} | {l['z']} | {l['opacity']} |")
    lines.append('')
    lines.append('プロパティ・材質・モーション:')
    lines.append('')
    lines.append('| # | プロパティ | 材質 | モーション |')
    lines.append('|---:|---|---|---|')
    for i, l in enumerate(T['layers']):
        lines.append(f"| {i} | {l['props'] or '—'} | {fmt_material(l['material'])} | {fmt_motion(l['motion'])} |")
    return '\n'.join(lines)

if __name__ == '__main__':
    for T in TEMPLATES:
        print(md_tables(T))
        print()
