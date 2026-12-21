"""Build the standalone workshop preview using only Python's standard library."""
import base64
import re
import json
from content import load_content
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def game_html(content):
    html = (ROOT / "index.html").read_text(encoding="utf-8")

    def embed_css(match):
        return "<style>" + (ROOT / match[1]).read_text(encoding="utf-8") + "</style>"

    scripts = []
    def collect_deferred_script(match):
        if match[1] == "dist/content.js":
            scripts.append(content_script(content, embed=True))
        else:
            scripts.append((ROOT / match[1]).read_text(encoding="utf-8"))
        return ""

    html = re.sub(r'<link rel="stylesheet" href="\./([\w./-]+\.css)">', embed_css, html)
    html = re.sub(r'<script defer src="\./([\w./-]+\.js)"></script>', collect_deferred_script, html)
    if not scripts or html.count("</body>") != 1 or re.search(r'(src|href)="\./', html):
        raise ValueError("Standalone build contains a missing entry point or an unresolved local reference")
    inline_scripts = "\n".join("<script>" + script + "</script>" for script in scripts)
    return html.replace("</body>", inline_scripts + "\n</body>")


def content_script(content, *, embed=False):
    artwork = {}
    for record in content["artwork"].values():
        name = record["file"]
        artwork[name] = "./assets/" + name
        if embed:
            data = (ROOT / "assets" / name).read_bytes()
            artwork[name] = "data:image/png;base64," + base64.b64encode(data).decode("ascii")
    def literal(value):
        return json.dumps(value, separators=(",", ":")).replace("<", "\\u003c")
    return f"const workshopContent = {literal(content)};\nconst workshopArtwork = {literal(artwork)};"


if __name__ == "__main__":
    try:
        catalog = load_content(ROOT)
    except (ValueError, OSError) as error:
        raise SystemExit(f"Content validation failed: {error}") from error
    content = game_html(catalog).encode("utf-8")
    output = ROOT / "dist" / "index.html"
    output.parent.mkdir(exist_ok=True)
    output.with_name("content.js").write_text(content_script(catalog), encoding="utf-8")
    output.write_bytes(content)
    print(f"Built {output.relative_to(ROOT)} ({len(content):,} bytes)")
