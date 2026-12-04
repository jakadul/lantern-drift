"""Takes the game's screenshots with Playwright: python3 tools/shoot.py <outdir> [shot=file ...]"""
import subprocess, sys, time, pathlib
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
shots = [a.split('=') for a in sys.argv[2:]] or [['play', '1-explore.jpg'], ['map', '2-chart.jpg'], ['dock', '3-dock.jpg'], ['mine', '4-mining.jpg']]
srv = subprocess.Popen(['node', str(root / 'serve.ts'), '--port', '8099'], cwd=root, stdout=subprocess.DEVNULL)
time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.on('console', lambda m: errs.append(m.text) if m.type == 'error' else None)
        for name, file in shots:
            page.goto(f'http://localhost:8099/?shot={name}')
            page.wait_for_function('window.__shotReady === true', timeout=8000)
            page.wait_for_timeout(300)
            page.screenshot(path=str(out / file), type='jpeg', quality=82)
        print('errors:', errs)
        b.close()
finally:
    srv.terminate()
