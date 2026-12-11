"""Build Switchyard v4: tokens -> contrast check -> Tailwind v4 -> one HTML file."""
import pathlib, subprocess, sys
d = pathlib.Path(__file__).resolve().parent
r = subprocess.run([sys.executable, str(d / 'tokens' / 'tokens.py')], capture_output=True, text=True)
print(r.stdout.strip())
if r.returncode: sys.exit('contrast check failed')
subprocess.run(['npx', '@tailwindcss/cli', '-i', 'src/app.css', '-o', 'out/app.css', '--minify'], cwd=d, check=True,
               capture_output=True)
css = (d / 'out' / 'app.css').read_text()
FILES = ['core.js', 'data.js', 'kit.js', 'table.js', 'overview.js', 'builder.js', 'pages.js', 'ui.js', 'pages2.js']
js = ''.join((d / 'src' / f).read_text() + '\n' for f in FILES if (d / 'src' / f).exists())
# Lucide: inline every icon the source names (directly or through ALIAS)
import re, json
ldir = d / 'node_modules' / 'lucide-static' / 'icons'
avail = {f.stem for f in ldir.glob('*.svg')}
names = set(re.findall(r"'([a-z0-9-]+)'", js)) | set(re.findall(r":'([a-z0-9-]+)'", js))
names &= avail
lucide = {}
for n in sorted(names):
    t = (ldir / f'{n}.svg').read_text()
    lucide[n] = re.sub(r'\s+', ' ', t[t.index('>', t.index('<svg')) + 1:t.rindex('</svg>')]).replace(' />', '/>').strip()
js = js.replace('const LUCIDE=/*LUCIDE*/{};', 'const LUCIDE=' + json.dumps(lucide, ensure_ascii=False) + ';')
missing = sorted(set(re.findall(r"ALIAS=\{[^}]*\}", js)[0] and re.findall(r":'([a-z0-9-]+)'", re.findall(r"ALIAS=\{[^}]*\}", js)[0])) - avail)
if missing: print('missing lucide icons:', missing)
html = f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Switchyard v5 · Payments console</title>
<script>try{{var t=localStorage.getItem('sy-theme');if(t&&t!=='system')document.documentElement.dataset.theme=t}}catch(e){{}};document.documentElement.dataset.actions='brand'</script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=IBM+Plex+Sans:wght@300;400;500;600&display=swap" rel="stylesheet">
<style>{css}</style></head>
<body><div id="app"></div>
<script>{js}</script>
</body></html>'''
(d / 'out' / 'switchyard-v5.html').write_text(html)
print(f'css {len(css)//1024} KB · html {len(html)//1024} KB')
