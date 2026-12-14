"""Browser checks for direct entry, WebGL fallback and the retired plot."""
from pathlib import Path
from sys import argv
from playwright.sync_api import sync_playwright, expect
import pymupdf

url = argv[1].rstrip("/")
out = Path("docs/pavilion")
out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--disable-webgl"])
    p = browser.new_page(viewport={"width": 390, "height": 844})
    p.route("**/api/projects", lambda route: route.abort())
    for path, selector in [("#profile", ".resume"), ("#earvan", ".interestsExhibit"),
                           ("#project/EarVan", ".projectSheet"), ("#achievements", ".awards")]:
        p.goto(url + "/" + path)
        for _ in range(2):
            expect(p.locator(selector)).to_be_visible(timeout=15000)
            assert "Research paper on EarVan" not in p.locator("dialog").inner_text()
            p.reload()
        expect(p.locator(selector)).to_be_visible()
        if path == "#profile":
            expect(p.locator(".headshot img")).to_have_attribute("src", "/loganth.webp")
            p.locator(".headshot img").evaluate("img=>img.decode()")
            p.screenshot(path=out/"profile.jpg")
            doc = pymupdf.open(stream=p.pdf(prefer_css_page_size=True), filetype="pdf")
            assert len(doc) == 1
            content = doc[0].get_text()
            assert "Published" not in content and "Research paper" not in content
            assert "Radar digital signal processing" in content and "EarVan" in content
            doc[0].get_pixmap().save(out/"print.png")
        elif path == "#earvan":
            assert p.url.endswith("#interests")
            expect(p.get_by_role("heading", name="Interests Pavilion")).to_be_visible()
        elif path == "#project/EarVan":
            expect(p.locator(".projectSheet h2")).to_have_text("EarVan")
            expect(p.locator('.projectSheet a[href="https://github.com/LoganthP/EarVan"]')).to_be_visible()
        else:
            assert p.locator(".awards li").count()==4
            assert "Read about EarVan" not in p.locator("dialog").inner_text()
    p.goto(url + "/#map")
    p.locator(".entry button:first-child").nth(3).click()
    expect(p.locator(".interestsExhibit")).to_be_visible()
    cards = p.locator(".interestsExhibit section")
    expect(cards).to_have_count(4)
    link = cards.first.get_by_role("link", name="Instagram @maiyraandi.editz")
    expect(link).to_have_attribute("href", "https://www.instagram.com/maiyraandi.editz/")
    expect(link).to_have_attribute("target", "_blank")
    post = cards.nth(1).get_by_role("link", name="GDG lead announcement")
    expect(post).to_have_attribute("href", "https://www.instagram.com/p/DfrLfPeoLC7/")
    expect(post).to_have_attribute("target", "_blank")
    expect(cards.nth(2)).to_contain_text("reading books, listening to music and travelling")
    expect(cards.nth(3)).to_contain_text("badminton and swimming")
    print("PASS profile, one-page print, achievements, direct links, legacy plot, guide and offline EarVan project")
    browser.close()
