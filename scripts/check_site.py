"""Run after npm run build with Python Playwright and Edge or Chromium available."""
import os
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from urllib.parse import urlparse

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass
    def handle(self):
        try: super().handle()
        except ConnectionError: pass

os.chdir(Path(__file__).resolve().parents[1] / 'dist')
server=ThreadingHTTPServer(('127.0.0.1',0),Quiet)
threading.Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_port}/'
issues=[]
targets={}
links=set()
portraits={}
cards={}
shots=os.getenv('SHOTS')
with sync_playwright() as pw:
    browser=pw.chromium.launch(channel=os.getenv('BROWSER','msedge'))
    p=browser.new_page(reduced_motion='reduce')
    p.set_default_timeout(4000)
    p.route('**/*',lambda r:r.continue_() if r.request.url.startswith(base) else r.abort())
    p.on('pageerror',lambda e: issues.append((p.url,str(e))))
    p.on('response',lambda r:issues.append((r.url,r.status)) if r.status>=400 else None)
    for path in sorted(Path('.').glob('*.html')):
        p.goto(base+path.name)
        assert p.locator('h1').count()==1,path
        p.evaluate("""async() => Promise.all(Array.from(document.images, img => {
            img.loading = 'eager';
            return img.decode();
        }))""")
        # Keep each guide's illustration consistent across cards and article headers.
        for card in p.locator('.guide-card').all():
            target=card.get_attribute('href')
            art=card.locator('img[data-motion]').get_attribute('src')
            assert cards.setdefault(target,art)==art, (path,target)
        if p.locator('article .guide-art img').count():
            portraits[path.name]=p.locator('article .guide-art img').get_attribute('src')
        mascots=p.locator('.guide-art img[data-motion],.portrait img[data-motion],.tile img,.duo img,.meet-guttie img,.coach img[data-motion],.crew img,.mini-scene [data-motion],.next-story [data-motion],.sign-off img')
        for src,name,small in mascots.evaluate_all("imgs=>imgs.map(i=>[i.src,i.dataset.motion,!!i.closest('.tile,.mini-scene,.next-story,.meet-guttie')])"):
            assert name and f'/{name}-hero-' in src and src.endswith('.webp'),(path,src)
            for suffix in (['','-small','-touch'] if small else ['','-touch']):
                file=Path('assets/motion') / f'{name}{suffix}.webp'
                with file.open('rb') as asset:
                    assert b'ANIM' in asset.read(100),file
        ids=p.locator('[id]').evaluate_all('list=>list.map(x=>x.id)')
        assert len(set(ids))==len(ids),path
        targets[path.name]=ids
        for href in p.locator('a').evaluate_all('list=>list.map(x=>x.href)'):
            if href.startswith(base):links.add(href)
        assert p.locator('a[href^="mailto:"]').count()
        assert not p.locator('a[href*="my.practicebetter.io"]').count(), path
        assert not p.get_by_text('Client Portal', exact=False).count(), path
        assert not p.locator('a[href*="buy.stripe"]').count()
        for w in [1440,1025,768,390,320]:
            p.set_viewport_size(dict(width=w,height=900))
            width=p.evaluate('document.documentElement.scrollWidth')
            if width>w:issues.append((path.name,'overflow',w,width))
            if path.name=='index.html':
                assert p.locator('.gathering').evaluate("""strip => {
                    const box = strip.getBoundingClientRect();
                    const photos = Array.from(strip.querySelectorAll('img'), img => img.getBoundingClientRect())
                        .filter(r => r.width > 0);
                    return photos.length === (innerWidth <= 760 ? 2 : 3)
                        && Math.abs(photos[0].left - box.left) < 1
                        && Math.abs(photos[photos.length - 1].right - box.right) < 1
                        && photos.every(r => r.top === box.top && r.height === box.height);
                }"""), ('workshop photos', w)
            if path.name=='index.html' and w<=760:
                for selector in ('.events-grid', '.profile'):
                    assert p.locator(selector).evaluate("""grid => {
                        const [first,second] = grid.children;
                        return second.getBoundingClientRect().top >= first.getBoundingClientRect().bottom;
                    }"""), (selector,w)
            if w in [1440,390] and shots:
                p.screenshot(path=f'{shots}/{path.stem}-{w}.png')
            if os.getenv('AXE') and w in [1440,320]:
                if w==1440: p.add_script_tag(path=os.environ['AXE'])
                result=p.evaluate("""async()=> (await axe.run(document, {runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}})).violations.map(v=>[v.id,v.nodes[0].target,v.nodes[0].failureSummary])""")
                if result:issues.append((path.name,w,'axe',result))
    for guide,art in cards.items():
        assert portraits[guide]==art,(guide,art)
    for url in links:
        obj=urlparse(url)
        assert obj.path[1:] in targets and (not obj.fragment or obj.fragment in targets[obj.path[1:]]),url
    print(len(targets),'pages,',len(links),'unique links',issues,flush=True)
    p.goto(base)
    assert p.locator('#opening').is_hidden()  # reduced motion
    p.emulate_media(reduced_motion='no-preference')
    p.goto(base+'index.html#services')
    assert p.locator('#opening').is_hidden()
    p.goto(base)
    p.locator('#opening[open]').wait_for(timeout=3000)
    # The opening bounce starts without a hover, even with a desktop pointer.
    p.wait_for_function("""() => {
        const img = document.querySelector('#opening .peek');
        return img.currentSrc.includes('/motion/splash-water') && img.complete && img.naturalWidth;
    }""", timeout=3000)
    assert p.locator('#opening img').evaluate_all('imgs=>imgs.every(img=>img.complete && img.naturalWidth)')
    assert p.locator('link[rel=manifest]').get_attribute('href')=='/manifest.json'
    p.click('.opening-skip')
    assert p.locator('#opening').is_hidden()
    p.wait_for_function("() => document.querySelector('#opening .peek').src.includes('splash-water-hero-')")
    p.reload()
    assert p.locator('#opening').is_hidden()
    p.click('.replay-opening')
    p.locator('#opening[open]').wait_for(timeout=3000)
    p.keyboard.press('Escape')
    assert p.locator('.replay-opening').evaluate('el => document.activeElement===el')
    p.emulate_media(reduced_motion='reduce')
    p.goto(base)
    # Both homepage entry points should open a captioned film with usable text links.
    for w,trigger in [(320,'.meet-guttie'), (1200,'.crew')]:
        p.set_viewport_size(dict(width=w,height=760))
        p.click(trigger)
        p.wait_for_function("""() => {
            const v = document.querySelector('#welcome video');
            return v.readyState >= 2 && Math.abs(v.duration - 1260/24) < .1;
        }""")
        p.evaluate("document.querySelector('#welcome video').pause()")
        p.click('#welcome summary')
        assert p.locator('#welcome details p').count()==7
        assert p.locator('#welcome details a').count()==7
        assert p.locator('#welcome').evaluate('el => el.scrollWidth <= el.clientWidth')
        assert p.locator('#welcome summary').evaluate("""s =>
            s.getBoundingClientRect().right <= document.querySelector('.film-quiz').getBoundingClientRect().left""")
        p.keyboard.press('Escape')
        p.wait_for_function("""() => !document.querySelector('#welcome details').open
            && document.querySelector('#welcome video').currentTime === 0""")
    p.set_viewport_size(dict(width=320,height=900))
    p.click('#mobile-menu-btn')
    assert p.locator('#mobile-menu a').first.is_visible()
    p.keyboard.press('Escape')
    assert p.locator('#mobile-menu-btn').get_attribute('aria-expanded')=='false'
    p.set_viewport_size(dict(width=1200,height=820))
    p.focus('summary')
    p.keyboard.press('Enter')
    p.keyboard.press('Tab')
    assert p.locator('.dropdown-item').first.evaluate('e=>e===document.activeElement')
    p.keyboard.press('Escape')
    for key in ['privacy','terms','disclaimer']:
        p.click(f'[data-policy={key}]')
        assert p.locator(f'#{key}-modal').is_visible()
        p.keyboard.press('Escape')
    assert not p.inner_text('#events-selected')
    if not p.locator('.schedule-dates').evaluate('e=>e.open'):
        p.click('.schedule-dates summary')
    month=p.inner_text('#events-month')
    p.click('#events-next')
    assert month!=p.inner_text('#events-month')
    p.click('#events-prev')
    p.locator('button.events-day').first.click()
    assert p.locator('[aria-pressed=true]').count()==1
    p.keyboard.press('ArrowRight')
    p.keyboard.press('Enter')
    assert p.locator('[aria-pressed=true]').inner_text()=='2'
    p.keyboard.press('ArrowLeft')
    p.keyboard.press('ArrowLeft')
    assert month!=p.inner_text('#events-month')
    p.keyboard.press('ArrowRight')
    assert month==p.inner_text('#events-month')
    assert p.evaluate('document.activeElement.innerText')=='1'
    p.goto(base+'resources.html')
    for query,slug in [('picky eating','pediatric'), ('fitness','movement'), ('post-partum','fourth-trimester')]:
        p.fill('#topic-search',query)
        assert p.locator('.guide-card:visible').get_attribute('href')==f'blog-{slug}.html'
    p.click('#clear-guides')
    p.click('[data-filter=digestion]')
    assert p.locator('.guide-card:visible').count()==2
    p.fill('#topic-search','bloating')
    assert 0<p.locator('.guide-card:visible').count()<7
    p.fill('#topic-search','zzzzzz')
    assert p.locator('.guide-card:visible').count()==0
    p.click('#clear-guides')
    assert p.locator('#topic-search').evaluate('e=>e===document.activeElement')
    assert p.locator('.guide-card:visible').count()==7
    p.goto(base+'blog-movement.html')
    p.check('[value=Monday]')
    p.check('[value=Friday]')
    p.select_option('#minutes','15')
    assert '30 minutes' in p.inner_text('output')
    assert p.locator('#print-plan').is_visible()
    assert p.locator('#plan-days tr').count()==7
    assert p.locator('#plan-days tr').nth(4).locator('td').nth(1).text_content()=='15'
    p.click('[type=reset]')
    p.locator('#print-plan').wait_for(state='hidden')
    assert 'Choose' in p.inner_text('output')
    p.goto(base+'quiz.html')
    p.click('#start')
    for path in range(8):
        for i in range(5):
            if i==1:
                p.click('#back')
                assert p.locator('input:checked').count()==1
                p.click('#next-btn')
            p.locator('input').nth(path//2 if i==0 else path%2).check()
            p.click('#next-btn')
        assert p.locator('#results').is_visible()
        link=urlparse(p.locator('#pick').get_attribute('href'))
        assert p.locator('[data-guide]:visible').get_attribute('src')==portraits[link.path]
        assert link.path in targets and (not link.fragment or link.fragment in targets[link.path])
        p.click('#restart')
    # The characters are still on arrival, including during normal scrolling.
    p.goto(base+'raising-confident-eaters.html')
    p.hover('.portrait [data-motion=jump]')
    assert not p.locator('img[src*="/motion/"]').count()
    p.emulate_media(reduced_motion='no-preference')
    p.mouse.move(0,0)
    assert not p.locator('img[src*="/motion/"]').count()
    assert p.locator('.audio-toggle').get_attribute('aria-pressed')=='false'
    p.click('.audio-toggle')
    assert p.locator('footer .effects').get_attribute('aria-pressed')=='true'
    p.click('.audio-toggle')
    p.hover('[data-motion=perch]')
    p.wait_for_function("document.querySelector('[data-motion=perch]').currentSrc.endsWith('/motion/perch.webp')")
    p.mouse.move(0,0)
    original=p.locator('.strand path').get_attribute('d')
    p.hover('.portrait [data-motion=jump]')
    p.wait_for_function("document.querySelector('.portrait [data-motion=jump]').currentSrc.endsWith('/motion/jump.webp')")
    p.wait_for_function("d=>document.querySelector('.strand path').getAttribute('d')!==d",arg=original)
    p.mouse.move(0,0)
    p.wait_for_function("document.querySelector('.portrait [data-motion=jump]').currentSrc.includes('jump-hero-')")
    p.wait_for_function("d=>document.querySelector('.strand path').getAttribute('d')===d",arg=original)
    p.click('#motion-switch')
    p.goto(base+'gut-health.html')
    assert p.locator('#motion-switch').get_attribute('aria-label')=='Enable Guttie hover animations'
    p.hover('.portrait [data-motion=spaghetti]')
    assert not p.locator('img[src*="/motion/"]').count()
    p.click('#motion-switch')
    p.hover('.portrait [data-motion=spaghetti]')
    p.wait_for_function("document.querySelector('.portrait [data-motion=spaghetti]').currentSrc.endsWith('/motion/spaghetti.webp')")
    p.emulate_media(reduced_motion='reduce')
    p.wait_for_function("!document.querySelector('img[src*=\"/motion/\"]')")
    browser.close()
server.shutdown()
assert not issues,issues
print('Interaction checks passed')
