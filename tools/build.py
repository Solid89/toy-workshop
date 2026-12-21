"""Build the standalone workshop preview using only Python's standard library."""
import base64
import hashlib
import re
import json
from content import load_content
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def game_html(content):
    html = (ROOT / "index.html").read_text(encoding="utf-8")

    def embed_css(match):
        source = ROOT / match[1]
        css = source.read_text(encoding="utf-8")
        def embed_asset(asset):
            path = (source.parent / asset[1]).resolve()
            if path.parent != ROOT / "assets" or path.suffix != ".png":
                raise ValueError("Unsupported stylesheet asset: " + asset[1])
            return 'url("data:image/png;base64,' + base64.b64encode(path.read_bytes()).decode("ascii") + '")'
        css = re.sub(r'url\("([.\w/-]+\.png)"\)', embed_asset, css)
        return "<style>" + css + "</style>"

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


def build_offline(standalone):
    source = ROOT / "offline"
    out = ROOT / "dist" / "offline"
    out.mkdir(exist_ok=True)
    html = standalone.decode("utf-8").replace(
        "</head>", '<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon.png"></head>'
    ).replace(
        '<p id="save-status" role="status"></p>',
        '<p id="save-status" role="status"></p><p id="offline-status" role="status"></p>'
    ).replace("</body>", "<script>" + (source / "register.js").read_text() + "</script></body>")
    resources = {
        "index.html": html.encode("utf-8"),
        "manifest.webmanifest": (source / "manifest.webmanifest").read_bytes(),
        "icon-192.png": (source / "icon-192.png").read_bytes(),
        "icon.png": (ROOT / "assets" / "Freeze_Timer.png").read_bytes(),
    }
    worker = (source / "worker.js").read_bytes()
    digest = hashlib.sha256(worker)
    for name, data in sorted(resources.items()):
        digest.update(name.encode() + b"\0" + hashlib.sha256(data).digest())
    resources["offline-sw.js"] = worker.replace(b"__REVISION__", digest.hexdigest().encode())
    for name, data in resources.items():
        (out / name).write_bytes(data)
    print(f"Built {out.relative_to(ROOT)} ({digest.hexdigest()[:12]})")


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
    build_offline(content)
