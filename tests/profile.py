"""Run python tests/profile.py http://localhost:4381 against a production server."""
from pathlib import Path
from sys import argv
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright, expect


ROOT = Path(__file__).resolve().parent.parent
URL = argv[1] if len(argv) > 1 else "http://localhost:4381"
PDFS = {
    "Software Engineering": "Loganth_Technical_Resume.pdf",
    "Cybersecurity & Networks": "Loganth_Cyber_Resume.pdf",
    "AI & Machine Learning": "Loganth_AIML_Resume.pdf",
}
INTERNSHIP = "LRDE, DRDO · Radar digital signal processing"


def check_documents(page):
    button = page.locator(".documents")
    button.focus()
    page.keyboard.press("Enter")
    for role, filename in PDFS.items():
        page.get_by_role("radio", name=role, exact=True).check()
        expect(page.locator("iframe")).to_have_count(0)
        url = "/resumes/" + filename
        page.get_by_role("button", name="Preview", exact=True).tap()
        expect(page.locator("iframe")).to_have_attribute("src", url + "#view=FitH")
        external = page.get_by_role("link", name="Open in new tab")
        expect(external).to_have_attribute("href", url)
        expect(external).to_have_attribute("target", "_blank")
        with page.expect_download() as download:
            page.get_by_role("link", name="Download").tap()
        assert download.value.suggested_filename == filename
        assert download.value.path().read_bytes() == (ROOT / "public/resumes" / filename).read_bytes()
    page.keyboard.press("Escape")
    expect(button).to_be_focused()


def check_projects(page):
    page.locator(".projectLink").get_by_text("TEJAS-CV", exact=True).tap()
    expect(page.locator(".projectSheet h2")).to_have_text("TEJAS-CV")
    page.get_by_role("button", name="Copy project link").click()
    expect(page.get_by_text("Copied!", exact=True)).to_be_visible()
    link = page.evaluate("navigator.clipboard.readText()")
    assert link == urljoin(URL, "/#project/TEJAS-CV")
    page.reload()
    expect(page.locator(".projectSheet h2")).to_have_text("TEJAS-CV")
    page.go_back()
    expect(page.locator(".documents")).to_be_visible()
    page.goto(urljoin(URL, "/#projects"))
    page.get_by_label("Technologies", exact=True).fill("PyTorch")
    page.get_by_label("Subjects", exact=True).fill("academic research")
    expect(page.get_by_text("No matching projects.")).to_be_visible()
    page.get_by_role("button", name="Clear filters").tap()
    page.get_by_label("Technologies", exact=True).fill("torch")
    page.get_by_label("Search projects").fill("TEJAS")
    page.locator("[data-project=TEJAS-CV]").tap()
    page.get_by_role("button", name="Contact", exact=True).tap()
    expect(page.locator(".email a")).to_have_attribute("href", "mailto:loganthp55@gmail.com")


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--disable-webgl"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.set_default_timeout(12000)
    page.goto(URL)
    page.get_by_role("button", name="View profile").tap()
    expect(page.locator("dialog")).to_contain_text(INTERNSHIP)
    check_documents(page)
    check_projects(page)
    page.emulate_media(reduced_motion="reduce", color_scheme="dark")
    expect(page.locator("main")).to_have_attribute("data-theme", "dark")
    page.goto(urljoin(URL, "/#experience"))
    expect(page.locator("dialog")).to_contain_text(INTERNSHIP)
    page.keyboard.press("Escape")
    profile = page.get_by_role("button", name="View profile")
    profile.focus()
    page.keyboard.press("Enter")
    expect(page.locator(".documents")).to_be_visible()
    page.keyboard.press("Escape")
    expect(profile).to_be_focused()
    browser.close()
    print("PASS profile, documents, projects, contact, keyboard and reduced motion")
