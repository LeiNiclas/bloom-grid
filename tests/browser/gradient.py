"""Gradient algorithms and the phone gradient workflow."""
from config import APP
import helpers  # noqa: F401
from playwright.sync_api import sync_playwright
URL = APP
errors, fails = [], []
def check(name, cond, extra=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else "  " + str(extra)))
    if not cond: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch()
    # ---------- gradient logic ----------
    pg = b.new_page(viewport={"width": 1440, "height": 900}); pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.goto(URL); pg.wait_for_timeout(300); ev = pg.evaluate
    bad = ev("""(() => {
      const bad = [];
      const all = FLOWERS.map(f => f.id);
      for (const mode of ['rainbow','smooth','light']) for (const rev of [false,true]) {
        const s = sortColors(all, mode); if (rev) s.reverse();
        for (const k of [2,3,5,8,13,16,40,92,93,200]) {
          const c = compressIds(s, k, mode);
          const order = c.map(id => s.indexOf(id));
          if (c.length !== Math.min(k, 93) || c[0] !== s[0] || c[c.length-1] !== s[92] || order.some((v,i) => i && v <= order[i-1])) bad.push([mode, rev, k, c.length]);
        }
      }
      return bad; })()""")
    check("compression keeps both ends, size and order", not bad, bad[:5])
    bad = ev("""(() => {
      const bad = []; ui.picked = new Set(FLOWERS.map(f => f.id)); $('orgSource').value = 'picked';
      for (const pat of ['columns','rows','diagonal','rings','snake']) for (const [w,h] of [[2,1],[1,2],[3,3],[5,2],[8,4],[16,12],[64,64]]) for (const fill of [true,false]) {
        ui.area = null; arr().w = w; arr().h = h; arr().cells = {}; $('orgPattern').value = pat; $('orgFill').checked = fill;
        const plan = gradientPlan(), used = new Set(Object.values(plan.cells));
        if (plan.k < 2) continue;
        const clean = sortColors(FLOWERS.map(f => f.id), 'spectrum'), full = compressIds(clean, 20, 'spectrum');
        const s = plan.k < clean.length ? full : clean;
        if (!used.has(s[0]) || !used.has(s[s.length - 1])) bad.push([pat,w,h,fill,plan.k]);
      }
      return bad; })()""")
    check("first and last colour are in every layout and size", not bad, bad[:6])
    r = ev("""(() => { arr().w = 6; arr().h = 2; arr().cells = {}; arr().paths = ['0,0','0,1','5,0','5,1']; ui.area = null; $('orgPattern').value='columns';
      const plan = gradientPlan(), s = compressIds(sortColors(FLOWERS.map(f=>f.id), 'spectrum'), 20, 'spectrum');
      return [plan.k, plan.cells['1,0'] === s[0], plan.cells['4,0'] === s[s.length - 1], Object.keys(plan.cells).length]; })()""")
    check("ends stay visible when paths block the edges", r == [4, True, True, 8], r)
    ev("arr().paths=[]; arr().w=16; arr().h=12")
    r = ev("""(() => { const out = []; for (const [a,z] of [['red-amaryllis','blue-agapanthus'],['yellow-lily','black-velvet-lily'],['baby-blue-agapanthus','nightstar-stock'],['white-lily','white-lily']])
        out.push([a, z, blendIds(a, z, 8, FLOWERS.map(f=>f.id))]); return out; })()""")
    for a, z, ids in r:
        ok = ids[0] == a and ids[-1] == z and len(ids) <= 8 and len(set(ids)) == len(ids)
        check(f"blend {a} -> {z}", ok, ids); print("     ", " > ".join(ids))
    r = ev("blendIds('red-amaryllis','blue-agapanthus',6,['yellow-canna','green-sunflower'])")
    check("blend ignores flowers far off the line", r == ['red-amaryllis','blue-agapanthus'], r)
    ev("arr().w=16; arr().h=12; renderAll()")
    pg.select_option("#orgMode", "blend"); pg.check("#orgFill"); pg.select_option("#orgPattern", "columns")
    check("blend UI", pg.locator("#blendOptions").is_visible() and not pg.locator("#sortOptions").is_visible())
    pg.click("#orgApply")
    check("blend placed", ev("arr().cells['0,0']") == "red-amaryllis" and ev("arr().cells['15,0']") == "blue-agapanthus")
    pg.screenshot(path="v2_desktop.png"); pg.close()

    # ---------- phone, touch ----------
    ctx = b.new_context(viewport={"width": 390, "height": 760}, device_scale_factor=3, is_mobile=True, has_touch=True)
    m = ctx.new_page(); m.on("pageerror", lambda e: errors.append(str(e))); m.goto(URL); m.wait_for_timeout(500)
    ev = m.evaluate; cdp = ctx.new_cdp_session(m)
    def touch(kind, *pts): cdp.send("Input.dispatchTouchEvent", {"type": kind, "touchPoints": [{"x": x, "y": y, "id": i} for i, (x, y) in enumerate(pts)]})
    def pos(x, y):
        box = m.locator("#grid").bounding_box(); s = ev("ui.cell"); return (box["x"] + 18 + x*s + s/2, box["y"] + 18 + y*s + s/2)
    def tap(x, y): m.touchscreen.tap(*pos(x, y)); m.wait_for_timeout(60)
    def swipe(a, z):
        (x1, y1), (x2, y2) = pos(*a), pos(*z); touch("touchStart", (x1, y1))
        for i in range(1, 9): touch("touchMove", (x1 + (x2-x1)*i/8, y1 + (y2-y1)*i/8))
        touch("touchEnd"); m.wait_for_timeout(450)
    cells = lambda: ev("arr().cells")
    check("phone layout active", ev("phone.matches") and m.locator("#panelBtn").is_visible())
    check("no page scroll", ev("document.documentElement.scrollWidth <= 390 && document.documentElement.scrollHeight <= 760"))
    check("cells are finger sized", ev("ui.cell") >= 30, ev("ui.cell"))
    small = ev("""[...document.querySelectorAll('#toolBtn, #actions button, #menuBtn, #arrSelect')].filter(n => n.offsetParent && n.getBoundingClientRect().height < 40).map(n => n.id || n.textContent)""")
    check("touch targets >= 40px", not small, small)
    m.screenshot(path="m_start.png")
    m.tap("#brushChip"); check("flower sheet opens", m.locator("#left").is_visible())
    m.screenshot(path="m_flowers.png")
    m.tap('.flower[data-id="teal-lily"]')
    check("picking closes sheet, sets brush", not m.locator("#left").is_visible() and ev("ui.brush") == "teal-lily")
    tap(1, 1); check("tap paints", cells().get("1,1") == "teal-lily", cells())
    swipe((1, 3), (5, 3)); check("swipe paints a line", all(f"{x},3" in cells() for x in range(1, 6)), cells())
    m.tap("#undo"); check("one undo per stroke", not any(k.endswith(",3") for k in cells()), cells())
    m.tap("#redo")

    # two fingers: no painting, zoom and pan
    before, size = dict(cells()), ev("ui.cell")
    a, z = pos(2, 6), pos(5, 6)
    touch("touchStart", a); touch("touchStart", a, z)
    for i in range(1, 8): touch("touchMove", (a[0] - 8*i, a[1]), (z[0] + 8*i, z[1]))
    touch("touchEnd"); m.wait_for_timeout(450)
    check("pinch zooms in", ev("ui.cell") > size * 1.3, (size, ev("ui.cell")))
    check("pinch paints nothing", cells() == before, cells())
    # stroke that becomes a gesture is rolled back
    a = pos(1, 6); touch("touchStart", a); touch("touchMove", (a[0]+40, a[1])); touch("touchMove", (a[0]+80, a[1]))
    touch("touchStart", (a[0]+80, a[1]), (a[0]+80, a[1]+90))
    for i in range(1, 6): touch("touchMove", (a[0]+80-20*i, a[1]), (a[0]+80-20*i, a[1]+90))
    touch("touchEnd"); m.wait_for_timeout(450)
    check("second finger cancels the stroke", cells() == before, cells())
    check("two fingers pan", ev("$('stage').scrollLeft") > 30, ev("$('stage').scrollLeft"))
    tap(3, 5); check("input works again after gesture", cells().get("3,5") == "teal-lily", cells())
    m.tap("#menuBtn"); m.tap("#zoomFit"); m.wait_for_timeout(50)
    check("Fit shows the whole grid", ev("$('grid').getBoundingClientRect().width <= $('stage').clientWidth"))

    # inspect
    m.tap('[data-tool="inspect"]'); tap(1, 1)
    card = m.locator("#inspectCard")
    check("inspect card shows the flower", card.is_visible() and "Teal Lily" in card.inner_text(), card.inner_text() if card.is_visible() else "hidden")
    check("inspect does not edit", len(cells()) == len(before) + 1)
    m.screenshot(path="m_inspect.png")
    a, z = pos(1, 3), pos(4, 3); touch("touchStart", a); touch("touchMove", ((a[0]+z[0])/2, a[1])); touch("touchMove", z)
    check("callout follows the finger", m.locator("#callout").is_visible() and "Teal Lily" in m.locator("#callout").inner_text())
    check("callout sits above the finger", m.locator("#callout").bounding_box()["y"] + m.locator("#callout").bounding_box()["height"] < z[1] - 20)
    m.screenshot(path="m_scrub.png"); touch("touchEnd"); m.wait_for_timeout(450)
    check("callout hides on release", not m.locator("#callout").is_visible())
    m.locator("#highlightSame").check(); check("highlight same", ev("ui.highlight") == "teal-lily")
    m.tap("#inspectCard >> text=Mark owned"); check("own from card", ev("owned.has('teal-lily')"))
    m.tap("#inspectCard .close"); check("card closes", not card.is_visible() and ev("ui.highlight") is None)

    # long press inspects without painting
    m.tap('[data-tool="paint"]'); ev("ui.brush='red-canna'")
    touch("touchStart", pos(1, 1)); m.wait_for_timeout(650); touch("touchEnd"); m.wait_for_timeout(450)
    check("long press inspects, keeps flower", card.is_visible() and cells()["1,1"] == "teal-lily")
    m.tap("#inspectCard .close")

    # tap-to-move and drag-move
    m.tap('[data-tool="move"]'); tap(1, 1); tap(6, 1)
    check("tap, tap moves", cells().get("6,1") == "teal-lily" and "1,1" not in cells(), cells())
    swipe((6, 1), (2, 1)); check("drag moves", cells().get("2,1") == "teal-lily" and "6,1" not in cells(), cells())

    # path by dragging
    m.tap('[data-tool="ground"]'); swipe((0, 7), (6, 7))
    check("path by drag", len(ev("arr().paths")) == 7, ev("arr().paths"))

    # area bar and gradient flow
    m.tap('[data-tool="area"]'); swipe((0, 8), (7, 9))
    check("area bar appears", m.locator("#areaBar").is_visible())
    m.screenshot(path="m_area.png")
    check("fill follows the ground tool", ev("material()") == "path"); ev("ui.material = 'flower'")
    m.tap("#areaFill"); check("fill area", sum(1 for k in cells() if int(k.split(",")[1]) >= 8) == 16, cells())
    m.tap("#areaErase"); check("erase area", not any(int(k.split(",")[1]) >= 8 for k in cells()))
    m.tap("#areaGradient"); check("gradient sheet opens", m.locator("#gradientPanel").is_visible())
    m.select_option("#orgSource", "all"); m.evaluate("$('orgOwnedAll').checked=false; renderOrganiser()"); m.wait_for_timeout(50)
    check("panel reports compression", "8 of 37" in m.locator("#orgTarget").inner_text(), m.locator("#orgTarget").inner_text())
    m.screenshot(path="m_gradient.png")
    m.locator("#orgApply").scroll_into_view_if_needed(); m.tap("#orgApply")
    check("apply closes sheet and fills 8x2", not m.locator("#right").is_visible() and sum(1 for k in cells() if int(k.split(",")[1]) >= 8) == 16)
    m.tap("#toast button"); check("toast undo", not any(int(k.split(",")[1]) >= 8 for k in cells()))
    m.tap('#panelBtn'); m.tap('[data-panel="gradient"]'); m.tap("#orgSelect")
    swipe((0, 9), (3, 9)); m.wait_for_timeout(100)
    check("select area from sheet returns to it", m.locator("#gradientPanel").is_visible() and "4x1" in m.locator("#orgTarget").inner_text(), m.locator("#orgTarget").inner_text())
    m.tap("#right .sheet-close")

    # menu
    m.tap("#menuBtn"); check("menu has clear and pairs", m.locator("#menu #clear").is_visible() and m.locator("#menu #showPairs").is_visible())
    m.screenshot(path="m_menu.png")
    m.tap("#arrNew"); m.fill("#askInput", "Phone bed"); m.tap("#ask button[value=ok]"); m.wait_for_timeout(100)
    check("new arrangement on phone", ev("arr().name") == "Phone bed")
    m.tap('#panelBtn'); m.tap('[data-panel="info"]'); m.wait_for_timeout(100); check("info sheet", m.locator("#tally").is_visible())
    m.mouse.click(195, 120); check("tap outside closes sheet", not m.locator("#right").is_visible())

    # big grid stays within the canvas limit
    ev("arr().w=64; arr().h=64; ui.cell=72; renderGrid()")
    area = "[...document.querySelectorAll('#grid canvas')].reduce((n, c) => n + c.width * c.height, 0)"
    check("canvas below mobile limit", ev(area) <= 16e6, ev(area))

    # landscape and small phone, then back to desktop
    for w, h in [(844, 390), (320, 568)]:
        m.set_viewport_size({"width": w, "height": h}); ev("arr().w=16; arr().h=12; renderAll(); zoomToFit(false)"); m.wait_for_timeout(200)
        sb = m.locator("#stageBox").bounding_box()
        check(f"{w}x{h}: grid gets room", sb["height"] >= 250 and sb["width"] >= 300, sb)
        check(f"{w}x{h}: no page overflow", ev(f"document.documentElement.scrollWidth <= {w} && document.documentElement.scrollHeight <= {h}"))
        m.screenshot(path=f"m_{w}.png")
    b.close()
print("errors:", errors); print("fails:", fails)
