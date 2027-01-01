"""Layouts survive reloads."""
from config import APP
import helpers  # noqa: F401
import random
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(); bad = 0
    pg.goto(APP)
    for i in range(60):
        pg.evaluate("([x,y,n])=>{edit(a=>{a.cells[x+','+y]=FLOWERS[n].id}); setOwned([FLOWERS[(n+1)%93].id], n%2===0)}",
                    [random.randrange(16), random.randrange(12), random.randrange(93)])
        before = pg.evaluate("JSON.stringify(state)")
        if i % 2: pg.wait_for_timeout(350)   # odd runs: debounced save; even runs: reload immediately
        pg.reload()
        bad += pg.evaluate("JSON.stringify(state)") != before
    print("mismatches after 60 reloads:", bad); b.close()
    assert bad == 0
