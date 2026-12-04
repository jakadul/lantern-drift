"""Plays the real game with synthetic keys and checks that flight, scanning, docking and the log respond."""
import subprocess, time, pathlib, sys
from playwright.sync_api import sync_playwright

root = pathlib.Path(__file__).resolve().parent.parent
srv = subprocess.Popen(['node', str(root / 'serve.ts'), '--port', '8098'], cwd=root, stdout=subprocess.DEVNULL)
time.sleep(1.5)
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        page = b.new_page(viewport={'width': 1280, 'height': 720})
        errs = []
        page.on('pageerror', lambda e: errs.append(str(e)))
        page.goto('http://localhost:8098/')
        page.wait_for_timeout(500)
        st = lambda expr: page.evaluate(f'(() => {{ const s = window.__lantern.state; return {expr}; }})()')
        page.keyboard.press('Enter'); page.wait_for_timeout(300)
        print('mode', st('s.mode'))
        page.mouse.move(900, 300)
        page.keyboard.down('KeyW'); page.wait_for_timeout(1500); page.keyboard.up('KeyW')
        print('speed', st('Math.hypot(s.ship.vx, s.ship.vy)'), 'fuel', st('s.res.fuel'), st('JSON.stringify(s.ending)'), st('[s.ship.x,s.ship.y,s.ship.a]'))
        page.keyboard.press('Space'); page.wait_for_timeout(2200)
        print('scans', st('s.stats.scans'), 'log', st('s.log.length'))
        page.keyboard.press('KeyM'); page.wait_for_timeout(200); print('mode', st('s.mode'))
        page.mouse.click(600, 300); page.keyboard.press('KeyM'); page.wait_for_timeout(200)
        print('waypoint', st('!!s.waypoint'), 'mode', st('s.mode'))
        page.screenshot(path='/tmp/play1.jpg', type='jpeg')
        # teleport next to the dock and slow down, then dock and buy
        page.evaluate("(() => { const s = window.__lantern.state; const d = s.world.sites.find(x => x.kind === 'station'); s.ship.x = d.x + 60; s.ship.y = d.y; s.ship.vx = 0; s.ship.vy = 0; })()")
        page.wait_for_timeout(200)
        page.keyboard.press('KeyE'); page.wait_for_timeout(200)
        print('mode', st('s.mode'), 'data', st('s.res.data'))
        page.keyboard.press('Digit1'); page.keyboard.press('Digit5'); page.wait_for_timeout(200)
        print('fuelMax', st('s.res.fuelMax'), 'data', st('s.res.data'))
        page.keyboard.press('Escape'); page.wait_for_timeout(200)
        print('mode', st('s.mode'))
        print('errors', errs)
        b.close()
finally:
    srv.terminate()
