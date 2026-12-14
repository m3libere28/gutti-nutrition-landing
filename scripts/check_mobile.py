"""Exercise a running build in phone-sized WebKit and Chromium touch contexts."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.environ.get('SITE_URL', 'http://127.0.0.1:4186/').rstrip('/') + '/'
shots = os.environ.get('PHONE_SHOTS')


def screenshot(page, name):
    if shots:
        page.screenshot(path=str(Path(shots) / (name + '.jpg')), quality=90, scale='css')


def playing(page, selector, expected=True):
    page.wait_for_function("""([selector, expected]) => {
        const img = document.querySelector(selector);
        return img.complete && img.naturalWidth && img.currentSrc.includes('/motion/') === expected;
    }""", arg=[selector, expected])


def exercise(browser, profile, name):
    p = browser.new_page(**profile)
    p.set_default_timeout(10000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    p.route('https://**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    p.goto(base + '?intro=1')
    p.wait_for_selector('#opening[open]')
    p.wait_for_timeout(1450)
    playing(p, '#opening .peek')
    assert not p.locator('main img[src*="/motion/"]').count()
    screenshot(p, name + '-intro')
    p.tap('.opening-skip')
    p.wait_for_selector('#opening', state='hidden')
    p.evaluate('document.fonts.ready')
    p.wait_for_function('document.querySelector(".founder").naturalWidth === (innerWidth <= 1024 ? 640 : 890)')
    p.locator('.meet-guttie').scroll_into_view_if_needed()
    playing(p, '.meet-guttie img')
    screenshot(p, name + '-home')
    assert not p.evaluate('performance.getEntriesByType("resource").some(r=>r.name.endsWith(".mp4"))')
    assert p.locator('.gathering img:visible').count() == (2 if profile['viewport']['width'] <= 760 else 3)
    has_sound = p.evaluate('!!window.AudioContext')
    assert p.locator('.audio-toggle').is_visible() == has_sound
    for w in [320, 350, 351, 375, 390, 410, 411, 430, 600, 760, 844, 1024]:
        p.set_viewport_size(dict(width=w, height=800 if w < 760 else 390))
        sizes = p.evaluate("""() => {
          const buttons = ['.nav-content .brand','#motion-switch','.audio-toggle','#mobile-menu-btn']
              .map(s => document.querySelector(s).getBoundingClientRect())
          return buttons.filter((r,i)=>i!==2 || window.AudioContext).map(r=>[r.x,r.right,r.width,r.height])
        }""")
        assert all(wd >= 44 and ht >= 44 for _, _, wd, ht in sizes[1:]), (w, sizes)
        assert all(a[1] <= b[0] + .1 for a, b in zip(sizes,sizes[1:])), (w, sizes)
        assert sizes[-1][1] <= w and p.evaluate('document.documentElement.scrollWidth <= innerWidth'), (w, sizes)
    p.set_viewport_size(profile['viewport'])
    if has_sound:
        p.tap('.audio-toggle')
        p.wait_for_selector('.audio-toggle[aria-pressed=true]')
        p.tap('.audio-toggle')
        p.wait_for_selector('.audio-toggle[aria-pressed=false]')
    p.tap('#motion-switch')
    assert p.locator('body.motion-off').count()
    p.tap('#motion-switch')
    if p.locator('#mobile-menu-btn').is_visible():
        p.tap('#mobile-menu-btn')
        p.wait_for_function("!document.querySelector('img[src*=\"/motion/\"]')")
        p.tap('#mobile-menu a[href="#events-workshops"]')
    else:
        p.tap('.site-links a[href="#events-workshops"]')
    assert p.locator('#mobile-menu').is_hidden()
    p.goto(base + 'gut-health.html')
    p.wait_for_function('document.querySelector(".setting").naturalWidth === (innerWidth <= 1024 ? 1600 : 2560)')
    hero = '.portrait [data-motion=spaghetti]'
    playing(p, hero)
    path = p.locator('.strand path').get_attribute('d')
    p.wait_for_function('d => document.querySelector(".strand path").getAttribute("d") !== d', arg=path)
    screenshot(p, name + '-service')
    p.tap(hero)
    playing(p, hero, False)
    p.tap(hero)
    playing(p, hero)
    p.evaluate('window.scrollTo(0,document.documentElement.scrollHeight)')
    playing(p, hero, False)
    playing(p, '.sign-off img')
    p.evaluate('window.scrollTo(0,0)')
    playing(p, hero)
    p.tap('#motion-switch')
    playing(p, hero, False)
    p.goto(base + 'raising-confident-eaters.html')
    p.wait_for_timeout(350)
    assert p.locator('body.motion-off').count() and not p.locator('img[src*="/motion/"]').count()
    p.tap('#motion-switch')
    playing(p, '.portrait img')
    p.emulate_media(reduced_motion='reduce')
    playing(p, '.portrait img', False)
    p.emulate_media(reduced_motion='no-preference')
    playing(p, '.portrait img')
    p.goto(base + 'quiz.html')
    p.tap('#start')
    assert p.locator('input').count() == 4
    assert not errors, errors
    p.close()
    print(name, 'passed', 'Web Audio tested' if has_sound else 'Web Audio unavailable', flush=True)


with sync_playwright() as pw:
    for engine, devices in [
        (pw.webkit, ['iPhone SE', 'iPhone 13', 'iPad Mini', 'iPad Pro 11 landscape']),
        (pw.chromium, ['Pixel 5', 'Galaxy S9+', 'Galaxy Tab S9', 'Galaxy Tab S4 landscape']),
    ]:
        browser = engine.launch()
        for device in devices:
            exercise(browser, pw.devices[device], device)
        browser.close()
