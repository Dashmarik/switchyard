"""Screenshot every page and state, light and dark. Fails if any page throws a script error.

Usage: python scripts/screens.py            -> screens/<theme>/<NN-page>.png
"""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from shot import setup, ROOT

PAGES = [('overview', '#overview', ''), ('payments', '#payments', ''), ('payment', 'HERO', ''),
         ('routing', '#routing', ''), ('rule', '#rule-uk-cards', ''), ('rule-new', '#rule-new', ''),
         ('providers', '#providers', ''), ('checkout', '#methods', ''), ('approvals', '#approvals', ''),
         ('invoices', '#invoices', ''), ('inbox', '#inbox', ''), ('settings', '#settings-general', ''),
         ('settings-approvals', '#settings-approvals', ''),
         ('payments-loading', '#payments-loading', ''), ('payments-error', '#payments-error', ''),
         ('signin', '#signin', ''), ('verify', '#verify', ''), ('not-found', '#nope', '')]

async def run(theme):
    out = ROOT / 'screens' / theme
    out.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as p:
        b, pg, errs = await setup(p, 1440, theme)
        await pg.evaluate(f"try{{localStorage.setItem('sy-theme','{theme}')}}catch(e){{}}")
        await pg.reload(); await pg.wait_for_timeout(700)
        hero = await pg.evaluate("window.HERO1||''")
        for i, (name, h, js) in enumerate(PAGES, 1):
            if h == 'HERO': h = '#pay-' + hero[4:]
            await pg.evaluate("location.hash='#overview'"); await pg.wait_for_timeout(100)
            await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(1100)
            if js: await pg.evaluate(js); await pg.wait_for_timeout(400)
            await pg.screenshot(path=str(out / f'{i:02d}-{name}.png'), full_page=True)
        await b.close()
        return errs

async def main():
    errs = []
    for t in ('light', 'dark'):
        errs += await run(t)
    if errs:
        print('\n'.join(errs)); sys.exit(1)
    print('screens ok')

asyncio.run(main())
