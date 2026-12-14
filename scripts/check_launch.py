"""Verify first paint and fallback for cold starts in phone browser contexts."""
import asyncio
import os
from urllib.parse import urljoin
from playwright.async_api import async_playwright

base = os.environ.get('SITE_URL', 'http://127.0.0.1:4186/').rstrip('/') + '/'


async def track_launches(p):
    await p.add_init_script("""
        window.launches = [];
        const show = HTMLDialogElement.prototype.showModal;
        HTMLDialogElement.prototype.showModal = function () {
            if (this.id === 'opening') {
                launches.push([...this.querySelectorAll('img')].every(i => i.complete && i.naturalWidth));
            }
            return show.call(this);
        };
    """)


async def check(browser, device, scenario):
    p = await browser.new_page(**device)
    p.set_default_timeout(6500)
    legacy = []
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))

    async def route(request):
        url = request.request.url
        if not url.startswith(base):
            return await request.abort()
        if 'splash.mp4' in url:
            legacy.append(url)
        if 'letter-1-' in url:
            if scenario == 'missing':
                return await request.abort()
            await asyncio.sleep(4.8 if scenario == 'stalled' else 2.55)
        await request.continue_()

    await p.route('**/*', route)
    await track_launches(p)
    try:
        await p.goto(base, wait_until='domcontentloaded')
        if scenario == 'delayed':
            await p.wait_for_selector('#opening[open]')
            assert await p.evaluate('launches') == [True]
            await p.tap('.opening-skip')
            # A browser visit in this session must not replay the intro.
            await p.goto(base)
            await p.wait_for_timeout(300)
            assert await p.evaluate('launches') == []
        else:
            await p.wait_for_selector('.founder', state='visible')
            await p.wait_for_load_state('load')
            await p.wait_for_timeout(300)
            assert await p.evaluate('launches') == []
        assert not await p.locator('#opening').is_visible()
        assert not legacy and not errors, (legacy, errors)
    finally:
        await p.close()


async def check_installed(browser, device, mode):
    p = await browser.new_page(**device)
    p.set_default_timeout(6500)
    requests = []
    p.on('request', lambda request: requests.append(request.url))
    await p.route('https://**/*', lambda r: r.continue_() if r.request.url.startswith(base) else r.abort())
    await p.add_init_script("""
        sessionStorage.setItem('guttie-opening-v1', 'seen');
        Object.defineProperty(navigator, 'connection', {value: {effectiveType: '3g'}});
    """)
    await track_launches(p)
    if mode == 'standalone':
        # Simulate the installed display mode for an older installation that opens /.
        await p.add_init_script("""
            const media = window.matchMedia.bind(window);
            window.matchMedia = q => q.includes('display-mode: standalone') ? media('all') : media(q);
        """)
    elif mode == 'ios':
        await p.add_init_script("Object.defineProperty(navigator, 'standalone', {value:true})")
    manifest = await (await p.request.get(base + 'manifest.json')).json()
    assert manifest['id'] == '/' and manifest['scope'] == '/'
    assert {i['purpose'] for i in manifest['icons']} == {'any', 'maskable'}
    try:
        start = urljoin(base, manifest['start_url']) if mode == 'manifest' else base
        await p.goto(start, wait_until='domcontentloaded')
        await p.wait_for_selector('#opening[open]')
        assert await p.evaluate('launches') == [True]
        await p.wait_for_function("document.querySelector('#opening .peek').currentSrc.includes('/motion/')")
        assert await p.locator('#opening .gold img').count() == 6
        if mode == 'manifest':
            await p.wait_for_selector('#opening', state='hidden')
        else:
            await p.tap('.opening-skip')
        await p.wait_for_selector('.founder', state='visible')
        assert not await p.locator('#opening').is_visible()
        assert not await p.locator('.opening-pending,.intro-active').count()
        assert not any('splash.mp4' in url for url in requests)
        assert await p.evaluate("""async icons => (await Promise.all(icons.map(async icon => {
            const img = new Image();
            img.src = icon.src;
            await img.decode();
            return img.naturalWidth + 'x' + img.naturalHeight === icon.sizes;
        }))).every(Boolean)""", manifest['icons'])
        await p.tap('.replay-opening')
        await p.wait_for_selector('#opening[open]')
        await p.tap('.opening-skip')
        await p.wait_for_selector('#opening', state='hidden')
        assert await p.evaluate('launches') == [True, True]
        await p.goto(base, referer=base + 'gut-health.html')
        assert await p.evaluate('launches') == []
        assert not await p.locator('.opening-pending,.intro-active').count()
        await p.emulate_media(reduced_motion='reduce')
        await p.goto(start)
        assert await p.evaluate('launches') == []
        assert not await p.locator('.opening-pending,.intro-active').count()
    finally:
        await p.close()


async def main():
    async with async_playwright() as pw:
        for engine, name in [(pw.webkit, 'iPhone 13'), (pw.chromium, 'Pixel 5')]:
            browser = await engine.launch()
            await asyncio.gather(*(check(browser, pw.devices[name], scenario)
                                   for scenario in ('delayed', 'missing', 'stalled')))
            print(name, 'passed delayed, missing and stalled artwork checks', flush=True)
            for mode in ('manifest', 'ios' if engine.name == 'webkit' else 'standalone'):
                await check_installed(browser, pw.devices[name], mode)
                print(name, mode, 'passed single launch, icons and replay', flush=True)
            await browser.close()


asyncio.run(main())
