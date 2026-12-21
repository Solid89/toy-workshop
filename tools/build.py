"""Build the standalone workshop preview using only Python's standard library."""
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def game_html():
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    css = (ROOT / "workshop.css").read_text(encoding="utf-8")
    script = (ROOT / "workshop.js").read_text(encoding="utf-8")
    stylesheet = '<link rel="stylesheet" href="./workshop.css">'
    script_tag = '<script defer src="./workshop.js"></script>'
    for marker in (stylesheet, script_tag, "</body>"):
        if html.count(marker) != 1:
            raise ValueError(f"Expected exactly one {marker} in index.html")
    html = html.replace(stylesheet, "<style>" + css + "</style>")
    html = html.replace(script_tag, "")
    html = html.replace("</body>", "<script>" + script + "</script>\n</body>")

    def embed_png(match):
        data = (ROOT / "assets" / match[1]).read_bytes()
        return 'src="data:image/png;base64,' + base64.b64encode(data).decode("ascii") + '"'

    return re.sub(r'src="\./assets/([\w.-]+\.png)"', embed_png, html)


if __name__ == "__main__":
    content = game_html().encode("utf-8")
    output = ROOT / "dist" / "index.html"
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(content)
    print(f"Built {output.relative_to(ROOT)} ({len(content):,} bytes)")
