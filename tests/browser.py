from playwright.sync_api import sync_playwright, expect
from pathlib import Path
from urllib.parse import urlsplit
import os, re

failures = []
root = Path(__file__).resolve().parent.parent
build = root / "demo-build"
out = root / "test-results"
out.mkdir(exist_ok=True)


def serve(route):
    u = urlsplit(route.request.url)
    if u.hostname != "local.test":
        return route.abort()
    if u.path == "/admin" or u.path.startswith("/admin/"):
        return route.fulfill(path=build / "admin.html")
    f = build / u.path.lstrip("/")
    return route.fulfill(path=f if f.is_file() else build / "index.html")


def init(b, w=1440, h=1040, cookies=False):
    p = b.new_page(
        viewport={"width": w, "height": h},
        is_mobile=w < 700,
        has_touch=w < 700,
        locale="en-GB",
        timezone_id="Europe/London",
        reduced_motion="reduce",
    )
    p.route("**/*", serve)
    p.set_default_timeout(4000)
    p.on("pageerror", lambda exc: failures.append(str(exc)))
    p.on("console", lambda m: print(m.text[:120]) if m.type == "error" else None)
    if not cookies:
        p.add_init_script(
            """if(!localStorage.getItem('laa_uk_gdpr_prefs_v2'))localStorage.setItem('laa_uk_gdpr_prefs_v2',JSON.stringify({decidedAt:'2027-01-01',essential:true}))"""
        )
    return p


def load(p, path="/"):
    p.goto("https://local.test" + path)
    p.wait_for_timeout(300)
    p.evaluate("document.fonts.ready")


def shot(p, name):
    p.evaluate("document.fonts.ready")
    p.wait_for_timeout(170)
    p.screenshot(path=out / (name + ".png"), animations="disabled")


def run(b, w, h):
    p = init(b, w, h, True)
    p.set_default_timeout(4500)
    p.set_default_navigation_timeout(10000)

    def btn(t):
        return p.get_by_role("button", name=t, exact=True).first

    def text(t):
        return p.get_by_text(t, exact=True).first

    def wait(t):
        text(t).wait_for()

    def buyer_only():
        assert not p.locator(
            'a[href^="/admin"], #admin-email, .office, .sign-in'
        ).count()
        assert not re.search(
            r"dealer (admin|sign in|workspace)|admin (panel|login)",
            p.locator("body").inner_text(),
            re.I,
        )
        assert not p.evaluate(
            r"""performance.getEntriesByType('resource').some(e=>/\/assets\/(admin-|DealerWorkspace-)/.test(e.name))"""
        )

    def overflow():
        buyer_only()
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth"), (
            w,
            p.url,
            p.evaluate("document.documentElement.scrollWidth"),
        )

    def axe(name):
        if w not in (390, 1440):
            return
        if not p.evaluate("!!window.axe"):
            p.add_script_tag(path=root / "node_modules/axe-core/axe.min.js")
        r = p.evaluate(
            """async()=> (await axe.run(document,{runOnly:{type:"tag",values:["wcag2a","wcag2aa","wcag21a","wcag21aa","wcag22aa"]}})).violations.map(v=>[v.id,v.nodes.length,v.nodes.map(n=>n.html.slice(0,145)),v.nodes[0].failureSummary?.slice(0,140)])"""
        )
        print("AXE", name, r)
        if r:
            failures.append((name, r))

    load(p)
    wait("2023 Land Rover Defender 110")
    s = p.get_by_role("searchbox")
    print(
        "Search top, card, consent",
        w,
        round(s.bounding_box()["y"]),
        round(p.locator("article").first.bounding_box()["y"]),
        round(p.locator("aside.cookies").bounding_box()["y"]),
    )
    assert s.bounding_box()["y"] + s.bounding_box()["height"] < h
    overflow()
    btn("Accept all").click()
    if w in (1440, 390, 320, 768):
        shot(p, "Catalogue-" + str(w))
    if btn("Menu").is_visible():
        btn("Menu").click()
        expect(p.get_by_role("dialog", name="Menu")).to_be_visible()
        buyer_only()
        p.keyboard.press("Escape")
    btn("Cookie preferences").click()
    expect(p.locator("dialog input:checked")).to_have_count(2)
    p.keyboard.press("Escape")
    expect(p.locator("dialog")).to_have_count(0)
    btn("Cookie preferences").click()
    p.get_by_role("checkbox", name="Advertising").uncheck()
    btn("Save preferences").click()
    p.reload()
    btn("Cookie preferences").click()
    expect(p.locator("dialog input:checked")).to_have_count(1)
    btn("Reject optional").click()
    p.wait_for_timeout(350)
    wait("2023 Land Rover Defender 110")
    p.evaluate("scrollTo(0,0)")
    axe("catalogue")
    btn("Filters").click()
    p.locator("dialog select").first.select_option(label="Land Rover")
    if w == 1440:
        shot(p, "Filters")
    p.get_by_role("button", name="Show 1 vehicle").first.click()
    expect(p.locator("article")).to_have_count(1)
    btn("Clear all").click()
    s.fill("LB23XTR")
    expect(p.locator("article")).to_have_count(1)
    s.fill("LB23 XTR")
    expect(p.locator("article")).to_have_count(1)
    p.locator("article").first.get_by_role(
        "link", name="View lot"
    ).scroll_into_view_if_needed()
    y = p.evaluate("scrollY")
    p.locator("article").first.get_by_role("link", name="View lot").click()
    p.locator("#estimator-price").wait_for()
    overflow()
    assert p.get_by_role("button", name="Request a viewing").count() == 0
    assert p.locator("#estimator-price").evaluate("e=>e.validity.valid")
    wait("£55,344")
    if w in [390, 1440]:
        shot(p, "Detail-" + str(w))
    axe("detail")
    for val in ["0", "99", "", "125.5"]:
        p.locator("#estimator-price").fill(val)
        assert text("Estimated total").count() == 0
    p.locator("#estimator-price").fill("20000")
    wait("£21,194")
    p.get_by_role("button", name=re.compile("Open full-screen gallery")).click()
    btn("Zoom in").click()
    wait("150%")
    p.keyboard.press("Escape")
    p.go_back()
    expect(s).to_have_value("LB23 XTR")
    p.wait_for_function("y=>Math.abs(scrollY-y)<3", arg=y)
    s.fill("")
    btn("Sold").click()
    btn("Filters").click()
    p.locator("dialog").get_by_label("HPI status").select_option("Cat S")
    btn("Show 0 vehicles").click()
    wait("No matching vehicles")
    btn("Reset filters").click()
    p.get_by_role("link", name="Sold results", exact=True).last.click()
    p.get_by_role("link", name="View lot", exact=True).first.click()
    wait("View similar cars")
    assert p.locator("main form").count() == 0
    p.get_by_role("main").get_by_role("link", name="Sold results", exact=True).click()
    p.wait_for_url("**/sold")
    p.locator(".wordmark").first.click()
    p.locator("article").first.get_by_role("button", name="Save to watchlist").click()
    for i in range(2):
        p.locator("article").nth(i).get_by_role(
            "button", name="Compare", exact=True
        ).click()
    p.reload()
    p.get_by_role("link", name="Compare 2", exact=True).first.click()
    wait("Compare vehicles")
    overflow()
    axe("comparison")
    if w == 1440:
        shot(p, "Compare")
    p.get_by_role("link", name="Watchlist 1").first.click()
    expect(p.locator("article")).to_have_count(1)
    btn("List view").click()
    wait("2023 Land Rover Defender 110")
    overflow()
    for link in ["calendar", "contact", "terms", "privacy", "guides"]:
        load(p, "/" + link)
        p.locator("main h1").first.wait_for()
        assert (
            "PLACEHOLDER" not in p.locator("body").inner_text()
            and "[COMPANY" not in p.locator("body").inner_text()
        )
        overflow()
        if w == 1440 and link in ["calendar", "guides"]:
            shot(p, link.capitalize())
        if link in ["calendar", "contact"]:
            axe(link)
        if link == "calendar":
            with p.expect_download() as file:
                p.get_by_text("Add to calendar", exact=True).first.click()
            assert "BEGIN:VEVENT" in file.value.path().read_text()
    for url in ["/admin", "/admin/", "/admin/settings"]:
        load(p, url)
        expect(p.get_by_role("heading", name="Dealer sign in")).to_be_visible()
        expect(p.locator("#admin-password")).to_be_visible()
        assert "noindex" in p.locator('meta[name="robots"]').get_attribute("content")
        assert not p.locator("footer, .office, .mast, .cookies, .desk").count()
        assert not p.evaluate(
            "performance.getEntriesByType('resource').some(e=>e.name.includes('DealerWorkspace-') || e.name.includes('/api/'))"
        )
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
    btn("Back to catalogue").click()
    wait("2023 Land Rover Defender 110")
    buyer_only()
    print(
        "PASS",
        w,
        "cookies, search, filters, reset, prices, history, sold, zoom, lists, navigation, calendar export, layout and dealer separation",
    )
    p.close()


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH") or None)
    for w, h in [(390, 844), (1440, 1070), (320, 568), (360, 800), (768, 1024)]:
        try:
            run(b, w, h)
        except Exception as e:
            failures.append((w, repr(e)))
            print("FAIL", w, repr(e))
            shot(b.contexts[-1].pages[-1], "fail" + str(w))
    b.close()

if failures:
    raise AssertionError(failures)
