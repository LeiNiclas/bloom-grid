"""Editing, storage, import and export, screenshot sampling."""
from config import APP
import helpers  # noqa: F401
import base64, json, time
from playwright.sync_api import sync_playwright
URL = APP
errors, fails = [], []
def check(name, cond):
    print(("PASS " if cond else "FAIL ") + name)
    if not cond: fails.append(name)
with sync_playwright() as p:
    b = p.chromium.launch()
    ctx = b.new_context(viewport={"width": 1440, "height": 900}, accept_downloads=True)
    pg = ctx.new_page()
    pg.on("pageerror", lambda e: errors.append(str(e)))
    pg.on("console", lambda m: m.type == "error" and errors.append(m.text))
    pg.on("request", lambda r: r.url.startswith("http") and errors.append("network " + r.url))
    pg.goto(URL); pg.wait_for_timeout(500)
    ev = pg.evaluate
    st = lambda: ev("JSON.parse(JSON.stringify(arr()))")
    def pos(x, y):
        box = pg.locator("#grid").bounding_box(); s = ev("ui.cell")
        return box["x"] + 18 + x*s + s/2, box["y"] + 18 + y*s + s/2
    def click(x, y, **kw):
        pg.locator("#grid").scroll_into_view_if_needed(); pg.mouse.click(*pos(x, y), **kw)
    def drag(a, c, shift=False):
        pg.mouse.move(*pos(*a))
        if shift: pg.keyboard.down("Shift")
        pg.mouse.down(); pg.mouse.move(*pos(*c), steps=3); pg.mouse.up()
        if shift: pg.keyboard.up("Shift")

    check("93 flowers listed", pg.locator(".flower").count() == 93)
    pg.locator('.flower[data-id="teal-lily"]').click(); click(1, 1)
    check("place flower", st()["cells"].get("1,1") == "teal-lily")
    drag((1, 2), (6, 2))
    check("drag paint has no gaps", all(f"{x},2" in st()["cells"] for x in range(1, 7)))
    pg.locator('[data-tool="move"]').click(); drag((1, 1), (9, 5))
    check("move flower", st()["cells"].get("9,5") == "teal-lily" and "1,1" not in st()["cells"])
    click(9, 5, button="right")
    check("right click removes", "9,5" not in st()["cells"])
    pg.click("#undo"); check("undo", st()["cells"].get("9,5") == "teal-lily")
    pg.click("#redo"); check("redo", "9,5" not in st()["cells"])
    pg.locator('[data-tool="paint"]').click(); drag((10, 8), (12, 9), shift=True)
    check("shift rectangle", sum(1 for k in st()["cells"] if int(k.split(",")[1]) >= 8) == 6)
    pg.locator('.flower[data-id="teal-lily"] .own').click()
    check("mark owned", ev("owned.has('teal-lily')"))
    pg.locator('.flower[data-id="teal-lily"]').drag_to(pg.locator("#grid"), target_position={"x": 18+ui_x if False else 18+ev("ui.cell")*0.5, "y": 18+ev("ui.cell")*0.5})
    check("drag from collection", st()["cells"].get("0,0") == "teal-lily")

    # paths
    pg.click("#clear"); pg.locator('.flower[data-id="white-daisy"]').click()
    drag((4, 0), (4, 8), shift=True)
    pg.locator('[data-tool="path"]').click(); click(1, 3); click(8, 3)
    paths = [tuple(map(int, k.split(","))) for k in st()["paths"]]
    cells = st()["cells"]
    check("path routes around flowers", len(paths) > 8 and all(f"{x},{y}" not in cells for x, y in paths))
    check("path is 4-connected", all(any(abs(x-a)+abs(y-c) == 1 for a, c in paths) for x, y in paths))
    # order-independent shortest length: wall covers rows 0-8, so detour goes through row 9
    check("path is shortest", len(paths) == 8 + 2*6)
    pg.click("#undo"); pg.uncheck("#pathAvoid"); click(1, 3); click(8, 5)
    check("L path removes flower in the way", "4,3" not in st()["cells"] and len(st()["paths"]) == 10)
    pg.check("#pathAvoid")

    # arrangements
    pg.click("#arrNew"); pg.fill("#askInput", "Second bed"); pg.press("#askInput", "Enter"); pg.wait_for_timeout(80)
    check("create arrangement", st()["name"] == "Second bed" and not st()["cells"])
    pg.click("#arrRename"); pg.fill("#askInput", "Front <b>bed</b>"); pg.click("#ask button[value=ok]"); pg.wait_for_timeout(80)
    check("rename, no HTML injection", st()["name"] == "Front <b>bed</b>" and pg.locator("#arrSelect b").count() == 0)
    pg.select_option("#arrSelect", label="My garden"); check("switch", st()["name"] == "My garden" and st()["cells"])
    pg.click("#arrCopy"); check("duplicate", st()["name"] == "My garden copy")
    pg.click("#arrDelete"); pg.click("#ask button[value=ok]"); pg.wait_for_timeout(80)
    check("delete", ev("state.arrangements.length") == 2)

    # organiser
    pg.select_option("#arrSelect", label="Front <b>bed</b>")
    pg.evaluate("document.getElementById('clearPicked').click()")
    pg.select_option("#orgSource", "all"); pg.check("#orgOwned")
    check("only owned filter", pg.locator("#preview .chip").count() == 1)
    pg.uncheck("#orgOwned")
    check("compressed to 16 columns", pg.locator("#preview .chip").count() == 16)
    for mode in ["rainbow", "smooth", "light"]:
        ids = ev(f"sortColors(FLOWERS.map(f=>f.id), '{mode}')")
        check(f"sort {mode} is a permutation", len(ids) == 93 and len(set(ids)) == 93)
    pg.select_option("#orgSort", "smooth")
    pg.locator('[data-tool="area"]').click(); drag((0, 0), (15, 5))
    pg.click("#orgApply")
    check("gradient fills selection", len(st()["cells"]) == 16*6)
    pg.click("#undo"); pg.keyboard.press("Escape")
    pg.select_option("#orgPattern", "snake"); pg.uncheck("#orgFill"); pg.click("#orgApply")
    check("snake places each once", len(set(st()["cells"].values())) == 93 and len(st()["cells"]) == 93)

    # own some species for visuals
    ev("setOwned(FLOWERS.filter(f=>['Lily','Daisy','Sunflower','Mooncycle Rose','Amaryllis','Dwarf Dahlia'].includes(f.species)).map(f=>f.id), true)")
    pg.click("#zoomFit")
    pg.screenshot(path="ui_main.png")

    # breeding pairs
    pg.click("#clear")
    ev("edit(a=>{a.cells={'2,2':'teal-lily','3,2':'teal-lily','6,2':'white-lily','7,3':'yellow-lily','9,2':'white-lily','10,2':'white-lily'}})")
    check("breeding pairs orthogonal + valid recipe only", ev("breedingPairs(arr()).length") == 1)
    pg.check("#showPairs"); click(2, 2)

    # resize
    pg.fill("#gridW", "8"); pg.fill("#gridH", "8")
    pg.click("#resize"); pg.click("#ask button[value=cancel]"); pg.wait_for_timeout(80)
    check("resize cancel keeps grid", st()["w"] == 16)
    pg.fill("#gridW", "8"); pg.fill("#gridH", "8")
    pg.click("#resize"); pg.click("#ask button[value=ok]"); pg.wait_for_timeout(80)
    check("resize", st()["w"] == 8 and all(int(k.split(",")[0]) < 8 for k in st()["cells"]))
    pg.click("#undo"); check("undo resize", st()["w"] == 16)

    # persistence
    pg.wait_for_timeout(500); before = ev("JSON.stringify(state)")
    pg.reload(); pg.wait_for_timeout(500)
    check("persists across reload", ev("JSON.stringify(state)") == before)

    # export / import
    with pg.expect_download() as d: pg.click("#exportAll")
    d.value.save_as("backup.json"); data = json.load(open("backup.json"))
    check("JSON export", data["app"] == "bloom-grid" and len(data["arrangements"]) == 2 and data["owned"])
    with pg.expect_download() as d: pg.click("#exportOne")
    d.value.save_as("one.json"); check("export current", len(json.load(open("one.json"))["arrangements"]) == 1)
    with pg.expect_download() as d: pg.click("#exportPng")
    d.value.save_as("export.png"); check("PNG export", open("export.png","rb").read(4) == b"\x89PNG")
    pg.set_input_files("#importFile", "backup.json"); pg.wait_for_timeout(300)
    check("re-import makes no duplicates", ev("state.arrangements.length") == 2)
    pg.evaluate("localStorage.clear()"); pg.close()
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errors.append(str(e))); pg.goto(URL); pg.wait_for_timeout(300); ev = pg.evaluate
    ev("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(300)
    pg.set_input_files("#importFile", "backup.json"); pg.wait_for_timeout(300)
    check("import into fresh browser", ev("state.arrangements.length") == 3 and ev("owned.size") > 20)
    open("bad.json","w").write('{"arrangements":[{"w":1e9,"h":-3,"cells":{"0,0":"nope","x":"teal-lily"},"name":"<img src=x onerror=alert(1)>"}],"colors":{"teal-lily":"javascript:1"}}')
    pg.set_input_files("#importFile", "bad.json"); pg.wait_for_timeout(300)
    a = ev("JSON.parse(JSON.stringify(arr()))")
    check("hostile import sanitised", a["w"] == 64 and a["h"] == 1 and a["cells"] == {} and pg.locator("#arrSelect img").count() == 0)
    open("junk.json","w").write("not json"); pg.set_input_files("#importFile", "junk.json"); pg.wait_for_timeout(300)
    check("broken file rejected", "Import failed" in pg.locator("#toast").inner_text())
    ev("localStorage.setItem('bloomGrid.v1','{broken')"); 
    ev("window.removeEventListener; saveTimer=0"); pg.reload(); pg.wait_for_timeout(400)
    check("corrupt storage recovers with backup", ev("localStorage.getItem('bloomGrid.v1.broken')") == "{broken")

    # screenshot sampler
    pg.locator('.flower[data-id="golden-yellow-lily"]').click()
    pg.click("#shotBtn")
    # A plain test picture in one colour stands in for a game screenshot.
    picture = ev("""(() => { const c = document.createElement('canvas'); c.width = 2532; c.height = 1140;
      const x = c.getContext('2d'); x.fillStyle = '#E8AB3C'; x.fillRect(0, 0, c.width, c.height); return c.toDataURL('image/png').split(',')[1]; })()""")
    pg.set_input_files("#shotFile", {"name": "shot.png", "mimeType": "image/png", "buffer": base64.b64decode(picture)}); pg.wait_for_timeout(800)
    box = pg.locator("#shotCanvas").bounding_box()
    pg.mouse.click(box["x"] + box["width"]*1465/2532, box["y"] + box["height"]*390/1140)
    pg.click("#shotApply")
    check("screenshot sampling", ev("state.colors['golden-yellow-lily']") is not None)
    print("sampled", ev("state.colors['golden-yellow-lily']"), "built-in", ev("BY_ID.get('golden-yellow-lily').hex"))

    b.close()
print("errors:", errors); print("fails:", fails)
