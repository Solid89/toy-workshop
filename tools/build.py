"""Build the standalone workshop preview using only Python's standard library."""
import base64
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def game_html():
    html = (ROOT / "index.html").read_text(encoding="utf-8")

    def embed_css(match):
        return "<style>" + (ROOT / match[1]).read_text(encoding="utf-8") + "</style>"

    scripts = []
    def collect_deferred_script(match):
        scripts.append((ROOT / match[1]).read_text(encoding="utf-8"))
        return ""

    def embed_png(match):
        data = (ROOT / "assets" / match[1]).read_bytes()
        return 'src="data:image/png;base64,' + base64.b64encode(data).decode("ascii") + '"'

    html = re.sub(r'<link rel="stylesheet" href="\./([\w./-]+\.css)">', embed_css, html)
    html = re.sub(r'<script defer src="\./([\w./-]+\.js)"></script>', collect_deferred_script, html)
    html = re.sub(r'src="\./assets/([\w.-]+\.png)"', embed_png, html)
    if not scripts or html.count("</body>") != 1 or re.search(r'(src|href)="\./', html):
        raise ValueError("Standalone build contains a missing entry point or an unresolved local reference")
    inline_scripts = "\n".join("<script>" + script + "</script>" for script in scripts)
    return html.replace("</body>", inline_scripts + "\n</body>")


if __name__ == "__main__":
    content = game_html().encode("utf-8")
    output = ROOT / "dist" / "index.html"
    output.parent.mkdir(exist_ok=True)
    output.write_bytes(content)
    print(f"Built {output.relative_to(ROOT)} ({len(content):,} bytes)")
