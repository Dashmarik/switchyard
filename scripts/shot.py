"""Playwright setup with local IBM Plex, so screenshots match on any machine."""
import pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
FS = ROOT / 'node_modules' / '@fontsource'

def fontcss():
    out = []
    for fam, dirn, ws in [('IBM Plex Sans', 'ibm-plex-sans', [300, 400, 500, 600]), ('IBM Plex Mono', 'ibm-plex-mono', [400, 500])]:
        for w in ws:
            out.append(f"@font-face{{font-family:'{fam}';font-weight:{w};src:url('file://{FS}/{dirn}/files/{dirn}-latin-{w}-normal.woff2') format('woff2')}}")
    return '\n'.join(out)

async def setup(p, w=1440, theme='light', h=900, page='out/switchyard-v5.html'):
    b = await p.chromium.launch(args=['--allow-file-access-from-files'])
    ctx = await b.new_context(viewport={'width': w, 'height': h}, color_scheme=theme)
    await ctx.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(status=200, content_type='text/css', body=fontcss()))
    await ctx.route('https://fonts.gstatic.com/**', lambda r: r.abort())
    pg = await ctx.new_page()
    errs = []
    pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(f'file://{ROOT / page}#overview')
    await pg.wait_for_timeout(700)
    return b, pg, errs
