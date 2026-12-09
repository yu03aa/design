"""Regenerate tokens, mockups and the icon sprite.  Python 3 standard library only.

    python3 design/_src/build_all.py            # writes into design/{tokens,mockups,spec}
    python3 design/_src/build_all.py <design>   # or into another design/ directory

Then validate:  xmllint --noout design/mockups/*.svg design/spec/icons.svg
"""
import os, sys, subprocess, importlib

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
os.chdir(HERE)

def main(design):
    for d in ('tokens', 'mockups', 'spec'):
        os.makedirs(os.path.join(design, d), exist_ok=True)
    # tokens (css + json come from one source)
    subprocess.check_call([sys.executable, 'gen_tokens.py', os.path.join(design, 'tokens')], cwd=HERE)
    # mockups
    jobs = [('m01', '01-editor-explode.svg'), ('m02', '02-editor-2d.svg'), ('m03', '03-export-gif.svg'),
            ('m04', '04-components.svg'), ('m05', '05-template-picker.svg'), ('m06', '06-icons.svg')]
    for mod, fn in jobs:
        m = importlib.import_module(mod)
        res = m.build()
        svg = res[0] if isinstance(res, tuple) else res
        with open(os.path.join(design, 'mockups', fn), 'w') as f:
            f.write(svg)
        print('wrote', fn)
    # icon sprite
    import svglib
    with open(os.path.join(design, 'spec', 'icons.svg'), 'w') as f:
        f.write(svglib.sprite())
    print('wrote spec/icons.svg')

if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.dirname(HERE))
