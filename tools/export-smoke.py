"""Local Playwright smoke test for exact standalone HTML exports."""
import argparse
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("exports", nargs="+", type=Path)
args = parser.parse_args()
with sync_playwright() as playwright:
    binary = os.environ.get("WORKSHOP_CHROMIUM")
    if not binary and Path("/usr/lib/chromium/chromium").is_file():
        binary = "/usr/lib/chromium/chromium"
    browser = playwright.chromium.launch(executable_path=binary)
    for path in args.exports:
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(path.resolve(strict=True).as_uri(), wait_until="load")
        page.wait_for_function(
            """() => document.querySelector('#pieces')?.children.length > 0 &&
                document.querySelector('#timer-digits')?.children.length > 0 &&
                document.querySelector('#timer-lenses')?.children.length > 0 &&
                document.querySelector('#robot-back image') &&
                document.querySelector('#robot-front image')""", timeout=5000
        )
        page.evaluate("""async () => {
            const images = [...document.querySelectorAll('#placard, .tool-icon')];
            if (images.length !== 5) throw Error('Missing timer or tool artwork');
            await Promise.all(images.map(image => image.decode()));
            await Promise.all([...document.querySelectorAll('#robot-back image, #robot-front image')]
                .map(sprite => {
                    const image = new Image();
                    image.src = sprite.getAttribute('href');
                    return image.decode();
                }));
        }""")
        for selector in ('#deck', '#placard', '#robot-back', '#freeze', '#hammer', '#sand', '#restart'):
            if not page.locator(selector).is_visible():
                raise AssertionError(f'{path.name}: {selector} is hidden')
        before = page.locator('#pieces').evaluate('node => node.children.length')
        page.locator('#restart').click()
        assert page.locator('#pieces').evaluate('node => node.children.length') == before
        assert not errors, errors
        print(f'PASS {path.name} · browser init, artwork decoding, board and restart')
        page.close()
    browser.close()
