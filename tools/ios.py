"""Put the finished game into the iPhone and iPad app: dist/ -> ios/Game. Then open ios/ToyWorkshop.xcodeproj in Xcode, or let GitHub's Mac build it.
    python3 tools/build.py && python3 tools/ios.py"""
import shutil
from pathlib import Path

from build import FOLDERS

ROOT = Path(__file__).resolve().parent.parent
DIST, GAME = ROOT / "dist", ROOT / "ios/Game"
shutil.rmtree(GAME, ignore_errors=True)
GAME.mkdir(parents=True)
page = (DIST / "index.html").read_text(encoding="utf-8")
note = "<script>globalThis.workshopOffline={text:'The whole game is on this device. No internet needed.',ready:true}</script>"
(GAME / "index.html").write_text(page.replace("</head>", note + "</head>", 1), encoding="utf-8")
for folder in FOLDERS:
    shutil.copytree(DIST / folder, GAME / folder)
print(f"ios/Game: {sum(1 for p in GAME.rglob('*') if p.is_file())} files, {sum(p.stat().st_size for p in GAME.rglob('*') if p.is_file()) / 1e6:.1f} MB")
