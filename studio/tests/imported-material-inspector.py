"""Edit an imported model material using a served Sparkle build. Requires Playwright."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory

from playwright.sync_api import expect, sync_playwright


def check(page, url, project, material, control, before, after, directory):
    def open_project(path):
        page.goto(url, wait_until="domcontentloaded")
        page.locator("#welcome-project-file").set_input_files(path)
        page.get_by_title(material, exact=True).click()
        field = page.locator("#material-controls").get_by_role("spinbutton", name=control, exact=True, include_hidden=True)
        details = field.locator("xpath=ancestor::details[not(@open)]")
        while details.count():
            details.first.locator(":scope > summary").click()
        return field

    field = open_project(project)
    expect(field).to_have_value(before)
    field.fill(after)
    field.press("Tab")
    with page.expect_download() as result:
        page.keyboard.press("Control+s")
    saved = directory / result.value.suggested_filename
    result.value.save_as(saved)
    expect(open_project(saved)).to_have_value(after)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url")
    parser.add_argument("project", type=Path)
    parser.add_argument("material", help="Full title of the material in the Assets panel")
    parser.add_argument("control")
    parser.add_argument("before")
    parser.add_argument("after")
    parser.add_argument("--chromium", type=Path)
    args = parser.parse_args()
    with sync_playwright() as pw, TemporaryDirectory() as tmp:
        browser = pw.chromium.launch(executable_path=args.chromium, headless=True, args=["--mute-audio"])
        page = browser.new_page(accept_downloads=True)
        page.set_default_timeout(45000)
        check(page, args.url, args.project, args.material, args.control, args.before, args.after, Path(tmp))
        browser.close()
