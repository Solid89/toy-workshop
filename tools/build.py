"""Build the game. dist/index.html holds the program and the levels; the folders beside it hold the art that is always on screen and what is
only fetched when it is needed: music and sounds, toys, avatar parts, scenes, cars and stations. dist/offline is the same game as an installable web app."""
import hashlib, json, re, shutil, subprocess, base64
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
APP, DIST = ROOT / "app", ROOT / "dist"
SCRIPTS = ["geometry.js", "session.js", "saves.js", *(f"app/{n}.js" for n in (
    "route files levels events deeds campaign sound draw look mech fittings robot stars hearts glide gears worlds sheets avatar stage land map arcade unpack toyplay bookcase love letters calendar portrait shop store party gates jar guide backup settings frost game main").split())]
FOLDERS = {"art": "*.webp", "audio": "*.mp3", "toys": "*.webp", "avatar": "*.webp", "scenes": "*.webp", "cars": "*.webp"}


def uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode("ascii")


def node(code):
    return subprocess.check_output(["node", "-e", code], cwd=ROOT, text=True)


def campaign():
    lines = subprocess.check_output(["node", "tools/pack-levels.cjs"], cwd=ROOT, text=True).rstrip("\n").split("\n")
    if len(lines) != 1000:
        raise SystemExit("content/campaign must hold levels 1-1000")
    return {"shapes": json.loads(node("console.log(JSON.stringify(require('./tools/shapes.cjs')))")), "lines": lines,
            "daily": json.loads(subprocess.check_output(["node", "tools/pack-levels.cjs", "daily"], cwd=ROOT, text=True)),
            "routes": json.loads(subprocess.check_output(["node", "tools/pack-levels.cjs", "routes"], cwd=ROOT, text=True))}


def game_html():
    # small pictures travel inside the page; the others lie beside it, so an update of the program does not bring them all again
    art = {p.stem: uri(p, "image/webp") if tiny(p) else f"art/{p.name}" for p in sorted((APP / "art").glob("*.webp"))}
    fonts = "".join(f"@font-face{{font-family:Toy;font-weight:{w};src:url({uri(APP / f'fonts/baloo-{w}.woff2', 'font/woff2')})}}" for w in (700, 800))
    lit = lambda v: json.dumps(v, separators=(",", ":"), ensure_ascii=False).replace("<", "\\u003c")
    table = lambda name: lit(json.loads((APP / name).read_text(encoding="utf-8")))
    data = {"workshopCampaignData": lit(campaign()), "workshopFrames": table("art/frames.json"), "workshopToys": table("toys/shelves.json"),
            "workshopWardrobe": table("avatar/avatar.json"), "workshopArt": lit(art), "workshopFileMarks": lit({k: mark(v) for k, v in beside().items()}),
            "workshopScenes": lit(sorted(p.stem for p in (APP / "scenes").glob("*.webp")))}
    scripts = ["\n".join(f"const {k}={v};" for k, v in data.items())]
    for name in SCRIPTS:
        code = (ROOT / name).read_text(encoding="utf-8")
        for word, source in (("EFFECTS", "audio/effects.json"), ("TUNES", "audio/tunes.json")):
            code = re.sub(rf"/\*{word}\*/.*?/\*END\*/", lambda _: table(source), code, count=1)
        scripts.append(code)
    html = (APP / "index.html").read_text(encoding="utf-8")
    html = html.replace("/*CSS*/", fonts + (APP / "style.css").read_text())
    return html.replace("<!--SCRIPTS-->", "\n".join(f"<script>{s}</script>" for s in scripts))


def tiny(path):
    return path.parent.name == "art" and path.stat().st_size < 8000


def mark(data):
    return hashlib.sha256(data).hexdigest()[:16]


def beside():
    """Every file that lies beside the page: {served path: bytes}."""
    return {f"{folder}/{p.name}": p.read_bytes() for folder, pattern in FOLDERS.items() for p in sorted((APP / folder).glob(pattern)) if not tiny(p)}


def copy_folders(out):
    files = beside()
    for folder in FOLDERS:
        shutil.rmtree(out / folder, ignore_errors=True)
        (out / folder).mkdir(parents=True)
    for name, data in files.items():
        (out / name).write_bytes(data)
    return files


def build_offline(standalone):
    source, out = ROOT / "offline", DIST / "offline"
    out.mkdir(parents=True, exist_ok=True)
    html = standalone.replace('<html lang="en">', '<html lang="en" data-kept="worker">').replace("</head>", '<meta name="robots" content="noindex"><link rel="manifest" href="./manifest.webmanifest"><link rel="icon" href="./icon-192.png"><link rel="apple-touch-icon" href="./icon-180.png"></head>')
    html = html.replace("</body>", "<script>" + (source / "register.js").read_text() + "</script></body>")
    files = copy_folders(out)
    # CORE is the program, NEED what it cannot open without, EXTRA what may follow while she plays
    core, need, extra = {"index.html": html.encode("utf-8")}, {p.name: p.read_bytes() for p in (source / "manifest.webmanifest", *sorted(source.glob("icon-*.png")))}, {}
    for name, data in files.items():
        (need if name.startswith("art/") else extra)[name] = data
    worker = (source / "worker.js").read_text()
    lists = {"/*CORE*/": {k: mark(v) for k, v in core.items()}, "/*NEED*/": {k: mark(v) for k, v in need.items()}, "/*EXTRA*/": {k: mark(v) for k, v in extra.items()}}
    for key, table in lists.items():
        worker = worker.replace(key + "{}", json.dumps(table, separators=(",", ":")))
    worker = worker.replace("__REVISION__", mark(json.dumps(lists, sort_keys=True).encode()))
    for old in out.glob("*"):
        if old.is_file():
            old.unlink()
    for name, data in {**core, **{k: v for k, v in need.items() if "/" not in k}, "offline-sw.js": worker.encode()}.items():
        (out / name).write_bytes(data)
    print(f"Built {out.relative_to(ROOT)} ({len(core) + len(need) + len(extra) + 1} files, {sum(len(v) for t in (core, need, extra) for v in t.values()) / 1e6:.1f} MB)")


if __name__ == "__main__":
    DIST.mkdir(exist_ok=True)
    if shutil.which("node"):                                     # a slip of the pen must not reach anyone
        for path in sorted(APP.glob("*.js")):
            subprocess.run(["node", "--check", str(path)], check=True)
    content = game_html()
    (DIST / "index.html").write_text(content, encoding="utf-8")
    files = copy_folders(DIST)
    print(f"Built dist/index.html ({len(content.encode()):,} bytes) and {len(files)} files beside it ({sum(map(len, files.values())) / 1e6:.1f} MB)")
    build_offline(content)
