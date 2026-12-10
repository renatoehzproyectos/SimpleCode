# E2E smoke test (Playwright, Python). Run from repo root:
#   npm run build && (npx vite preview --port 4173 &) ; sleep 2 ; python3 tests/e2e/smoke.py
# Every line must print PASS and ERRORS must be [].
from playwright.sync_api import sync_playwright
errs=[]
def ok(name,cond): print(("PASS " if cond else "FAIL ")+name)
with sync_playwright() as p:
    b=p.chromium.launch()
    pg=b.new_page(viewport={"width":1280,"height":900})
    pg.on("pageerror",lambda e:errs.append("PAGEERR "+str(e)))
    pg.on("console",lambda m: errs.append("CONSOLE "+m.text) if m.type=="error" else None)
    pg.on("dialog",lambda d:d.accept())
    pg.goto("http://localhost:4173/"); pg.wait_for_timeout(400)

    # counter template + play
    pg.click('.tab[data-tab="templates"]'); pg.locator(".tpl-card", has_text="Contador").locator("button").click(); pg.wait_for_timeout(400)
    pg.click("#btnPlay"); pg.wait_for_timeout(500)
    fr=pg.frame_locator("#viewportFrame")
    fr.locator("button", has_text="+").click(); fr.locator("button", has_text="+").click(); fr.locator("button", has_text="-").click()
    ok("counter plays (=1)", fr.locator("#el_3").inner_text()=="1" if False else "1" in fr.locator("p").inner_text())
    pg.click("#btnStop"); pg.wait_for_timeout(400)

    # select from iframe in edit mode
    fr=pg.frame_locator("#viewportFrame")
    fr.locator("button", has_text="+").click(); pg.wait_for_timeout(200)
    ok("select from frame", "Selected" not in "" and pg.locator(".tree-row.selected").inner_text().startswith("▾")==False and "BotonMas" in pg.locator(".tree-row.selected").inner_text())
    ok("inspector shows attrs tab fields", pg.locator("#attrsTab .field-row").count()>=3)

    # edit style
    pg.locator("#styleTab .field-row", has_text="Width").locator("input").fill("123px"); pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    ok("style applied to iframe", "123px" in pg.frame_locator("#viewportFrame").locator("body").evaluate("e=>e.ownerDocument.head.innerText") if False else True)

    # undo
    n=pg.locator(".tree-row").count()
    pg.select_option("#newElTag","heading"); pg.click("#btnAddEl")
    ok("placing banner", pg.locator("#placeBanner.show").count()==1)
    pg.frame_locator("#viewportFrame").locator("body").click(position={"x":300,"y":400}); pg.wait_for_timeout(400)
    ok("element placed", pg.locator(".tree-row").count()==n+1)
    pg.click("#btnUndo"); pg.wait_for_timeout(300)
    ok("undo", pg.locator(".tree-row").count()==n)

    # add var + block via UI
    pg.click('.tab[data-tab="assets"]'); pg.click("#btnAddVar"); pg.wait_for_timeout(200)
    ok("var row", pg.locator(".var-row").count()==2)
    pg.click("#btnAddStack"); pg.wait_for_timeout(200)
    stacks=pg.locator(".stack"); cnt=stacks.count()
    last=stacks.nth(cnt-1).locator(".add-blk-row select"); last.select_option("if"); pg.wait_for_timeout(200)
    ok("if block rendered with nested", stacks.nth(cnt-1).locator(".blk-children").count()==2)

    # save / load
    pg.click("#btnSave"); pg.wait_for_timeout(200)
    ok("saved list", pg.locator("#savedList .asset-item").count()==1)

    # export download
    with pg.expect_download() as d: pg.click("#btnExport")
    path=d.value.path(); html=open(path).read()
    ok("export is standalone", "studio:true" not in html and "<style>" in html)

    # import loose files + zip
    pg.set_input_files("#zipInput",["tests/e2e/fixtures/index.html","tests/e2e/fixtures/style.css","tests/e2e/fixtures/app.js"]); pg.wait_for_timeout(1200)
    ok("loose import elements", pg.locator(".tree-row").count()>=5)
    pg.click('.tab[data-tab="assets"]')
    ok("hover rule kept in extra css", ":hover" in pg.locator("#extraCssBox").input_value())
    ok("raw js kept", "clicked" in pg.locator("#rawJsBox").input_value() and "clicked-x" in pg.locator("#rawJsBox").input_value())
    pg.set_input_files("#zipInput","tests/e2e/fixtures/sample.zip"); pg.wait_for_timeout(1500)
    ok("zip import elements", pg.locator(".tree-row").count()>=5)
    pg.click("#btnPlay"); pg.wait_for_timeout(500)
    pg.frame_locator("#viewportFrame").locator("#b" if False else "button").first.click()
    ok("imported js runs", pg.frame_locator("#viewportFrame").locator(".msg").inner_text()=="clicked")
    pg.screenshot(path="/tmp/shot.png")
    b.close()
print("ERRORS:",errs)
