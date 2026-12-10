# E2E for the "make any kind of project" features (desktop). See smoke.py for how to run.
import zipfile, io, re
from playwright.sync_api import sync_playwright
errs = []
def ok(n, c): print(("PASS " if c else "FAIL ") + n)
def fresh(pg):
    pg.goto("http://localhost:4173/"); pg.wait_for_timeout(300)
def tpl(pg, title):
    pg.click('.tab[data-tab="templates"]')
    pg.locator(".tpl-card", has_text=title).locator("button").click(); pg.wait_for_timeout(400)
def play(pg):
    pg.click("#btnPlay"); pg.wait_for_timeout(600); return pg.frame_locator("#viewportFrame")

with sync_playwright() as p:
    b = p.chromium.launch()
    pg = b.new_page(viewport={"width": 1280, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append("CONSOLE " + m.text) if m.type == "error" else None)
    alerts = []
    pg.on("dialog", lambda d: (alerts.append(d.message), d.accept()))
    fresh(pg)

    # --- every template inserts without errors ---
    n = pg.evaluate("document.querySelectorAll('.tpl-card').length")
    ok(f"{n} templates listed", n >= 19)
    for i in range(n):
        fresh(pg); pg.click('.tab[data-tab="templates"]')
        pg.locator(".tpl-card button").nth(i).click(); pg.wait_for_timeout(250)
    ok("all templates insert (no page errors)", not [e for e in errs if "PAGEERR" in e])

    # --- To-Do app ---
    fresh(pg); tpl(pg, "Lista de tareas")
    fr = play(pg)
    fr.locator("input").fill("Comprar pan"); fr.locator("button", has_text="Añadir").click()
    fr.locator("input").fill("Estudiar");     fr.locator("button", has_text="Añadir").click()
    ok("todo adds items", fr.locator("li").count() == 2)
    fr.locator("li").first.click()
    ok("todo click removes item", fr.locator("li").count() == 1 and fr.locator("li").inner_text() == "Estudiar")
    pg.click("#btnStop")

    # --- Calculator ---
    fresh(pg); tpl(pg, "Calculadora")
    fr = play(pg)
    fr.locator("select").select_option("*"); fr.locator("button", has_text="=").click()
    ok("calculator 6*3=18", fr.locator("h2").last.inner_text() == "18")
    fr.locator("select").select_option("/"); fr.locator("button", has_text="=").click()
    ok("calculator 6/3=2", fr.locator("h2").last.inner_text() == "2")
    pg.click("#btnStop")

    # --- Stopwatch ---
    fresh(pg); tpl(pg, "Cronómetro")
    fr = play(pg)
    fr.locator("button", has_text="▶").click(); pg.wait_for_timeout(2300)
    t = int(fr.locator("h2").first.inner_text())
    ok(f"stopwatch counts ({t}s)", 1 <= t <= 3)
    fr.locator("button", has_text="Reiniciar").click()
    ok("stopwatch reset", fr.locator("h2").first.inner_text() == "0")
    pg.click("#btnStop")

    # --- Guess game ---
    fresh(pg); tpl(pg, "adivina")
    fr = play(pg)
    fr.locator("input").fill("0"); fr.locator("button", has_text="Probar").click()
    ok("guess: lower than secret → 'Más alto'", "alto" in fr.locator("p").inner_text())
    fr.locator("input").fill("101"); fr.locator("button", has_text="Probar").click()
    ok("guess: higher → 'Más bajo'", "bajo" in fr.locator("p").inner_text())
    pg.click("#btnStop")

    # --- Canvas ball animates ---
    fresh(pg); tpl(pg, "pelota")
    fr = play(pg)
    def px():
        return fr.locator("canvas").evaluate("c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>200&&d[i+1]>150&&d[i+2]<80)n++;return n}")
    a = px(); pg.wait_for_timeout(500)
    ok(f"canvas draws a yellow ball ({a}px)", a > 100)
    pg.click("#btnStop")

    # --- Contact form submit alert ---
    fresh(pg); tpl(pg, "Formulario de contacto"); alerts.clear()
    fr = play(pg)
    fr.locator('input[name="nombre"]').fill("Ana"); fr.locator('input[name="email"]').fill("a@b.co")
    fr.locator("button[type=submit]").click(); pg.wait_for_timeout(300)
    ok("form submit → alert with name", any("Ana" in m for m in alerts))
    pg.click("#btnStop")

    # --- FAQ accordion ---
    fresh(pg); tpl(pg, "Preguntas frecuentes")
    fr = play(pg)
    ok("faq answers hidden", not fr.locator("p").first.is_visible())
    fr.locator("button").first.click()
    ok("faq toggles open", fr.locator("p").first.is_visible())
    pg.click("#btnStop")

    # --- API fetch (offline-safe: shows either result or error text) ---
    fresh(pg); tpl(pg, "Datos desde una API")
    fr = play(pg); fr.locator("button", has_text="Obtener").click(); pg.wait_for_timeout(1500)
    ok("fetch block updates text", fr.locator("p").inner_text() != "Pulsa el botón…")
    pg.click("#btnStop")

    # --- Multi-page site: 2 pages, link navigation in Play, zip export ---
    fresh(pg); tpl(pg, "Sitio de 2 páginas")
    ok("page selector has 2 pages", pg.locator("#pageSelect option").count() == 2)
    fr = play(pg)
    fr.locator("a", has_text="Contacto").first.click(); pg.wait_for_timeout(700)
    ok("play follows link to page 2", pg.locator("#pageSelect").input_value() != "p1" and "Escríbenos" in pg.frame_locator("#viewportFrame").locator("body").inner_text())
    pg.click("#btnStop")
    pg.select_option("#pageSelect", index=0); pg.wait_for_timeout(300)
    with pg.expect_download() as d: pg.click("#btnExportZip")
    z = zipfile.ZipFile(d.value.path()); names = sorted(z.namelist())
    ok(f"zip has all files {names}", names == ["contacto.css", "contacto.html", "contacto.js", "index.html", "script.js", "style.css"])
    ok("zip index links contacto.html", 'href="contacto.html"' in z.read("index.html").decode())

    # --- code viewer ---
    pg.click("#btnCode"); pg.wait_for_timeout(200)
    ok("code viewer shows html", "<!DOCTYPE html>" in pg.locator("#codeText").input_value())
    pg.click("#btnCodeClose")

    # --- page delete ---
    pg.select_option("#pageSelect", index=1); pg.wait_for_timeout(200)
    pg.click("#btnDeletePage"); pg.wait_for_timeout(300)
    ok("delete page", pg.locator("#pageSelect option").count() == 1)

    # --- hover + responsive variants ---
    fresh(pg)
    pg.select_option("#newElTag", "button"); pg.click("#btnAddEl")
    pg.frame_locator("#viewportFrame").locator("body").click(position={"x": 100, "y": 100}); pg.wait_for_timeout(400)
    pg.select_option("#styleTab .variant-bar select", "hover"); pg.wait_for_timeout(200)
    pg.locator("#styleTab .field-row", has_text="Text Color").locator("input").fill("#ff0000"); pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    pg.select_option("#styleTab .variant-bar select", "mobile"); pg.wait_for_timeout(200)
    pg.locator("#styleTab .field-row", has_text="Font Size").locator("input").fill("40px"); pg.keyboard.press("Tab"); pg.wait_for_timeout(300)
    pg.click("#btnCode"); pg.wait_for_timeout(200)
    code = pg.locator("#codeText").input_value()
    ok("hover rule exported", re.search(r"#el_\d+:hover\{\s*color: #ff0000", code) is not None)
    ok("mobile media rule exported", "@media (max-width: 480px)" in code and "font-size: 40px" in code)
    pg.click("#btnCodeClose")

    # --- custom attribute + html tag override + block menu groups ---
    pg.click('.tab[data-tab="attrs"]') if pg.locator('.tab[data-tab="attrs"]').count() else None
    pg.locator('#right .tab', has_text="ATTRIBUTES").click()
    pg.locator("#attrsTab input[placeholder='attribute (e.g. title)']").fill("data-x")
    pg.locator("#attrsTab input[placeholder='value']").fill("42"); pg.locator("#attrsTab button", has_text="+").click(); pg.wait_for_timeout(200)
    pg.click("#btnAddStack"); pg.wait_for_timeout(200)
    groups = pg.evaluate("[...document.querySelectorAll('.add-blk-row select optgroup')].map(o=>o.label)")
    ok(f"block menu grouped {groups}", len(groups) >= 5)
    pg.click("#btnCode"); pg.wait_for_timeout(200)
    ok("custom attribute in html", 'data-x="42"' in pg.locator("#codeText").input_value())
    pg.click("#btnCodeClose")

    # --- undo of a block field edit takes ONE step ---
    pg.click("#btnAddStack")
    sel = pg.locator(".stack").last.locator(".add-blk-row select"); sel.select_option("alert"); pg.wait_for_timeout(200)
    inp = pg.locator(".stack").last.locator(".blk input[type=text]").first
    inp.click(); inp.fill("Hola mundo"); pg.keyboard.press("Tab"); pg.wait_for_timeout(200)
    pg.click("#btnUndo"); pg.wait_for_timeout(300)
    val = pg.locator(".stack").last.locator(".blk input[type=text]").first.input_value()
    ok(f"undo reverts block field edit in one step ({val!r})", val == "Hello")
    b.close()
print("ERRORS", errs)
