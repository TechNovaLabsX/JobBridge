from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
import os, sys
from playwright.sync_api import sync_playwright, expect
class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=Path(__file__).resolve().parent)) as s:
    Thread(target=s.serve_forever,daemon=True).start()
    origin=f'http://127.0.0.1:{s.server_port}'
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.getenv('CHROMIUM_EXECUTABLE'),headless=True)
        for w in (390,1280):
            page=b.new_page(viewport={'width':w,'height':920})
            req,err=[],[]
            page.on('request',lambda r:req.append(r.url))
            page.on('pageerror',lambda e:err.append(str(e)))
            page.goto(origin)
            assert page.evaluate('document.documentElement.scrollWidth===innerWidth')
            page.locator('#skills').fill('html, CSS, HTML, Java')
            page.get_by_role('button',name='Save and compare').click()
            front=page.locator('#roles article').filter(has=page.get_by_role('heading',name='Frontend intern'))
            expect(front).to_contain_text('2 of 4 example keywords matched')
            expect(front).to_contain_text('To explore: JavaScript, Git')
            page.locator('#query').fill('unmatched qqq')
            expect(page.locator('#no-roles')).to_be_visible()
            page.locator('#query').fill('Frontend')
            expect(page.locator('#roles article')).to_have_count(1)
            front.get_by_role('button',name='Track this example').click()
            expect(page.locator('#role')).to_have_value('Frontend intern (example)')
            page.locator('#stage').select_option('Applied')
            page.locator('#date').fill('2027-01-22')
            page.get_by_role('button',name='Save entry').click()
            page.reload()
            expect(page.locator('#entries')).to_contain_text('Applied · Next check-in: 2027-01-22')
            expect(page.locator('#skills')).to_have_value('html, CSS, HTML, Java')
            page.locator('#filter').select_option('Interview')
            expect(page.locator('#empty')).to_be_visible()
            page.locator('#filter').select_option('All')
            page.get_by_role('button',name='Edit entry').click()
            page.locator('#stage').select_option('Interview')
            page.get_by_role('button',name='Save changes').click()
            expect(page.locator('#entries')).to_contain_text('Interview')
            if len(sys.argv)>1:page.screenshot(path=sys.argv[1]+f'/interface-{w}.png',full_page=True)
            page.on('dialog',lambda d:d.accept())
            page.get_by_role('button',name='Delete entry').click()
            expect(page.locator('#empty')).to_be_visible()
            assert not err and all(x.startswith(origin) for x in req),(err,req)
            print(f'PASS {w}px: exact skill matching, filters, sample tracking, local date/stage, reload, edit/delete, no external requests')
            page.close()
        b.close()

