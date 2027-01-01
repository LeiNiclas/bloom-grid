"""The 64 x 64 maximum."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright
import pathlib
import struct
u=APP
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,kw in [('desktop',dict(viewport={'width':1400,'height':900})),('phone',dict(viewport={'width':390,'height':844},device_scale_factor=3,has_touch=True,is_mobile=True))]:
        c=b.new_context(accept_downloads=True,**kw); pg=c.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.goto(u)
        if name=='phone': pg.locator('#menuBtn').click() if pg.locator('#menuBtn').count() else pg.get_by_role('button',name='Menu').click()
        pg.fill('#gridW','65'); pg.fill('#gridH','64'); pg.click('#resize'); pg.wait_for_timeout(300)
        print(name,'65 rejected', pg.evaluate('arr().w')!=65)
        pg.fill('#gridW','64'); pg.click('#resize'); pg.wait_for_timeout(300)
        print(name,'size',pg.evaluate('[arr().w,arr().h]'))
        pg.evaluate("$('orgMode').value='blend'; $('orgFill').checked=true; renderOrganiser(); $('orgApply').click()"); pg.wait_for_timeout(500)
        print(' cells',pg.evaluate('Object.keys(arr().cells).length'))
        pg.reload(); print(' after reload',pg.evaluate('[arr().w,arr().h,Object.keys(arr().cells).length]'))
        with pg.expect_download() as d: pg.evaluate("$('exportPng').click()")
        d.value.save_as('max.png'); print(' png',struct.unpack('>II',open('max.png','rb').read(24)[16:]))
        print(' errors',errs)
        assert pg.evaluate('arr().w')==64 and pg.evaluate('Object.keys(arr().cells).length')==4096 and not errs
