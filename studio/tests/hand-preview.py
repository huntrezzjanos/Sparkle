"""Check a blank project, hand motion and the saved project on a local Sparkle server."""
import argparse
from io import BytesIO
from pathlib import Path
from tempfile import TemporaryDirectory

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright


def check(page, url):
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(30000)

    def add(group, name):
        page.get_by_role("button", name="Add", exact=True).first.click()
        section = page.locator(".menu-pop summary").filter(has_text=group).first
        section.hover()
        item = page.locator(f'.menu-pop [data-insert="{name}"]').first
        if not item.is_visible():
            section.click()
        item.click()

    def ready():
        page.wait_for_function("""() => {
            const status = document.querySelector('#face-motion-status');
            return status?.textContent.startsWith('Hand alphabet') &&
                !document.querySelector('#device-play').disabled &&
                document.querySelector('#device-view').dataset.loading === 'false';
        }""")

    def frame(index):
        page.locator("#face-motion-frame").evaluate("""(e,i) => {
            e.value = i;
            e.dispatchEvent(new Event('input', {bubbles:true}));
        }""", index)
        page.wait_for_function("""i => document.querySelector('#face-motion-status')
            .textContent.includes('· '+(i+1)+' / 960') &&
            document.querySelector('#device-play').textContent === 'Play'""", arg=index)
        page.evaluate("() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)))")
        data = page.locator("#device-view").screenshot()
        return Image.open(BytesIO(data)).convert("RGB")

    page.goto(url, wait_until="domcontentloaded")
    page.locator('[data-welcome-action="create"]').click()
    page.locator('#device-play[aria-label="Pause"]').wait_for()
    add("Scene Understanding", "Hand Tracker")
    ready()
    assert page.locator("#preview-message").is_hidden()
    plain = [frame(i) for i in (24, 94)]
    add("3D Object", "Plane")
    page.locator("#tree").get_by_text("plane0", exact=True).first.wait_for(state="attached")
    ready()
    attached = [frame(i) for i in (24, 94)]
    regions = [ImageChops.difference(a,b).getbbox() for a,b in zip(plain,attached)]
    for box in regions:
        assert box and 0 < box[0] < box[2] < plain[0].width, regions
        assert 0 < box[1] < box[3] < plain[0].height, regions
    assert regions[0][1] - regions[1][1] > plain[0].height * 0.05, regions
    with TemporaryDirectory() as path:
        with page.expect_download() as saved:
            page.keyboard.press("Control+s")
        project = Path(path) / "Test.arproj"
        saved.value.save_as(project)
        page.goto(url, wait_until="domcontentloaded")
        page.locator("#welcome-project-file").set_input_files(str(project))
        ready()
        for index, expected in zip((24, 94), attached):
            assert ImageChops.difference(frame(index), expected).getbbox() is None, index
    assert not errors, errors
    print("Hand attachment and reopen matched", regions)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=4173)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--mute-audio", "--use-angle=swiftshader",
                                                          "--enable-unsafe-swiftshader"])
        try:
            check(browser.new_page(viewport={"width": 1480, "height": 960}),
                  f"http://127.0.0.1:{args.port}/sparkle/")
        finally:
            browser.close()
