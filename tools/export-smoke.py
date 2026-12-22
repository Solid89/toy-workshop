"""Browser smoke test of the built game (needs Node and Playwright): tools, pause, shop, world transition."""
import subprocess, sys, tempfile
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) > 1 and Path(sys.argv[1]).resolve() != ROOT / "dist/index.html":
    raise SystemExit("This smoke test runs against dist/index.html")
with tempfile.TemporaryDirectory() as shots:
    raise SystemExit(subprocess.call(["node", str(ROOT / "tests/browser/features.js"), shots]))
