"""Build the standalone game (dist/index.html) and the offline install folder (dist/offline)."""
import base64, hashlib, json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP = ROOT / "app"
SCRIPTS = ["geometry.js", "session.js", "saves.js", "app/campaign.js", "app/sound.js", "app/draw.js", "app/robot.js", "app/stars.js", "app/hearts.js", "app/glide.js", "app/gears.js", "app/map.js", "app/arcade.js", "app/main.js"]


def uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def campaign():
    files = sorted((ROOT / "content/campaign").glob("*.json"))
    entries = [json.loads(f.read_text()) for f in files]
    if [e["level"]["number"] for e in entries] != list(range(1, 101)):
        raise SystemExit("content/campaign must hold levels 1-100")
    import subprocess
    shapes = json.loads(subprocess.check_output(["node", "-e", "console.log(JSON.stringify(require('./tools/shapes.cjs')))"], cwd=ROOT))
    return {"shapes": shapes, "levels": [{"level": e["level"], "par": e["par"], "intro": e["intro"]} for e in entries]}


def game_html():
    art = {p.stem: uri(p, "image/webp") for p in sorted((APP / "art").glob("*.webp"))}
    for key, name in (("freezeIcon", "Freeze_Timer"), ("hammer", "Hammer"), ("sand", "Sand_Timer"), ("restartIcon", "Restart")):
        art[key] = uri(ROOT / "assets" / (name + ".png"), "image/png")
    fonts = "".join(f"@font-face{{font-family:Toy;font-weight:{w};src:url({uri(APP / f'fonts/baloo-{w}.woff2', 'font/woff2')})}}" for w in (700, 800))
    lit = lambda v: json.dumps(v, separators=(",", ":")).replace("<", "\\u003c")
    scripts = [f"const workshopCampaignData={lit(campaign())};\nconst workshopArt={lit(art)};\nconst workshopFrames={(APP / 'art/frames.json').read_text()};"]
    scripts += [(ROOT / s).read_text(encoding="utf-8") for s in SCRIPTS]
    html = (APP / "index.html").read_text(encoding="utf-8")
    html = html.replace("/*CSS*/", fonts + (APP / "style.css").read_text())
    return html.replace("<!--SCRIPTS-->", "\n".join(f"<script>{s}</script>" for s in scripts))


def build_offline(standalone):
    source, out = ROOT / "offline", ROOT / "dist/offline"
    out.mkdir(parents=True, exist_ok=True)
    html = standalone.replace("</head>", '<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon.png"></head>')
    html = html.replace('<p id="save-status" role="status"></p>', '<p id="save-status" role="status"></p><p id="offline-status" role="status"></p>')
    html = html.replace("</body>", "<script>" + (source / "register.js").read_text() + "</script></body>")
    resources = {"index.html": html.encode("utf-8"), "manifest.webmanifest": (source / "manifest.webmanifest").read_bytes(),
                 "icon-192.png": (source / "icon-192.png").read_bytes(), "icon.png": (ROOT / "assets/Freeze_Timer.png").read_bytes()}
    worker = (source / "worker.js").read_bytes()
    digest = hashlib.sha256(worker)
    for name, data in sorted(resources.items()):
        digest.update(name.encode() + b"\0" + hashlib.sha256(data).digest())
    resources["offline-sw.js"] = worker.replace(b"__REVISION__", digest.hexdigest().encode())
    for name, data in resources.items():
        (out / name).write_bytes(data)
    print(f"Built {out.relative_to(ROOT)} ({digest.hexdigest()[:12]})")


if __name__ == "__main__":
    content = game_html()
    out = ROOT / "dist/index.html"
    out.parent.mkdir(exist_ok=True)
    out.write_text(content, encoding="utf-8")
    print(f"Built {out.relative_to(ROOT)} ({len(content):,} bytes)")
    build_offline(content)
