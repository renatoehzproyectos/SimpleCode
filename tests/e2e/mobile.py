# Phone-layout E2E (Playwright, Python). Same run instructions as smoke.py. Writes screenshots to /tmp/*.png for visual review.
from playwright.sync_api import sync_playwright
errs=[]
def ok(n,c): print(("PASS " if c else "FAIL ")+n)
def shot(pg,name): pg.screenshot(path=f"/tmp/{name}.png")
with sync_playwright() as p:
    b=p.chromium.launch()
    for tag,vp in (("port",{"width":390,"height":780}),("land",{"width":932,"height":420})):
        ctx=b.new_context(viewport=vp,device_scale_factor=2,is_mobile=True,has_touch=True)
        pg=ctx.new_page()
        pg.on("pageerror",lambda e:errs.append(str(e))); pg.on("dialog",lambda d:d.accept())
        pg.goto("http://localhost:4173/"); pg.wait_for_timeout(500)
        lay=pg.evaluate("[document.documentElement.dataset.layout,document.documentElement.dataset.orient]")
        ok(f"{tag} layout {lay}", lay[0]=="compact" and lay[1]==("rail" if tag=="land" else "bottom"))
        ok(f"{tag} dock visible", pg.locator("#dock").is_visible())
        ok(f"{tag} no horizontal overflow", pg.evaluate("document.documentElement.scrollWidth<=innerWidth+1"))
        shot(pg,f"{tag}_1_home")
        # add element via palette
        pg.tap("#dock .fab"); pg.wait_for_timeout(350); shot(pg,f"{tag}_2_palette")
        pg.locator(".pal-item", has_text="Heading").first.tap(); pg.wait_for_timeout(300)
        ok(f"{tag} placing banner", pg.locator("#placeBanner.show").count()==1 and pg.evaluate("!document.getElementById('app').dataset.sheet"))
        pg.frame_locator("#viewportFrame").locator("body").tap(position={"x":120,"y":160}); pg.wait_for_timeout(400)
        ok(f"{tag} element placed", pg.locator(".tree-row").count()==2)
        # templates -> counter, then hierarchy sheet
        pg.tap('#dock button[data-tab="templates"]'); pg.wait_for_timeout(350); shot(pg,f"{tag}_3_templates")
        pg.locator(".tpl-card", has_text="Contador").locator("button").tap(); pg.wait_for_timeout(500)
        pg.tap('#dock button[data-tab="hierarchy"]'); pg.wait_for_timeout(350)
        ok(f"{tag} hierarchy shows", pg.locator(".tree-row").count()>=6); shot(pg,f"{tag}_4_hier")
        # move buttons: select 'BotonMenos' and move up/out
        pg.locator(".tree-row", has_text="BotonMenos").tap(); pg.tap("#treeOut"); pg.wait_for_timeout(300)
        ok(f"{tag} move out works", pg.evaluate("document.querySelector('.tree-row.selected')?.closest('.tree-children')?.parentElement?.parentElement?.closest('.tree-children')===null") )
        # style sheet
        pg.tap('#dock button[data-sheet="right"]'); pg.wait_for_timeout(350); shot(pg,f"{tag}_5_style")
        ok(f"{tag} style fields", pg.locator("#styleTab .field-row").count()>10)
        # blocks sheet
        pg.tap('#dock button[data-sheet="script"]'); pg.wait_for_timeout(350); shot(pg,f"{tag}_6_blocks")
        ok(f"{tag} stacks", pg.locator(".stack").count()>=2)
        pg.tap("#scriptPanel .sheet-close"); pg.wait_for_timeout(300)
        ok(f"{tag} closed", pg.evaluate("!document.getElementById('app').dataset.sheet"))
        # menu + play
        pg.tap("#btnMenu"); pg.wait_for_timeout(200); shot(pg,f"{tag}_7_menu")
        ok(f"{tag} menu open", pg.locator("#fileMenu").is_visible())
        pg.tap("#btnMenu"); pg.tap("#btnPlay"); pg.wait_for_timeout(500)
        fr=pg.frame_locator("#viewportFrame"); fr.locator("button",has_text="+").tap(); fr.locator("button",has_text="+").tap()
        ok(f"{tag} play counter", "2" in fr.locator("p").inner_text()); shot(pg,f"{tag}_8_play")
        ctx.close()
    b.close()
print("ERRORS",errs)
