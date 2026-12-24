"""Builds the single-file game.

  python tools/build.py

Outputs:
  dist/index.html                  standalone browser build (play on PC: open it, or serve dist/)
  app/src/main/assets/index.html   Android copy (WebView)
"""
import glob
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
tpl = open(os.path.join(ROOT, 'src', 'template.html'), encoding='utf-8').read()
js = '\n'.join(open(f, encoding='utf-8').read() for f in sorted(glob.glob(os.path.join(ROOT, 'src', 'js', '*.js'))))
js = js.replace('</script>', '<\\/script>')
html = tpl.replace('/*@@JS@@*/', js)
for out in (os.path.join(ROOT, 'dist', 'index.html'), os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'index.html')):
    os.makedirs(os.path.dirname(out), exist_ok=True)
    with open(out, 'w', encoding='utf-8', newline='\n') as f:
        f.write(html)
    print('wrote', os.path.relpath(out, ROOT), len(html) // 1024, 'KB')

# pictures rendered with the path tracer (src/img) are served next to the page
import shutil
def sync(a, b):
    os.makedirs(b, exist_ok=True); have = set(os.listdir(a))
    for n in os.listdir(b):
        if n not in have: os.remove(os.path.join(b, n))
    for n in have:
        s, d = os.path.join(a, n), os.path.join(b, n)
        if not os.path.exists(d) or os.path.getmtime(d) < os.path.getmtime(s) or os.path.getsize(d) != os.path.getsize(s): shutil.copy2(s, d)
IMG = os.path.join(ROOT, 'src', 'img')
if os.path.isdir(IMG):
    for out in (os.path.join(ROOT, 'dist', 'img'), os.path.join(ROOT, 'app', 'src', 'main', 'assets', 'img')):
        sync(IMG, out)
