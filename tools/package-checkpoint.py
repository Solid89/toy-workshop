"""Package an already built, committed checkpoint and check the ZIP and Git bundle."""
import argparse
from hashlib import sha256
from pathlib import Path
import shutil
import subprocess
import tempfile
import tarfile
from zipfile import ZipFile, ZIP_DEFLATED

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("revision", help="Git branch or tag to package")
parser.add_argument("output", type=Path)
parser.add_argument("--evidence", type=Path, help="Directory with test logs and handoff notes")
args = parser.parse_args()
output = args.output.resolve()
if output.exists():
    parser.error("Choose a new output file")
if subprocess.check_output(["git", "status", "--porcelain"]).strip():
    parser.error("Commit the intended checkpoint before packaging")
head = subprocess.check_output(["git", "rev-parse", "HEAD"], text=True).strip()
if subprocess.check_output(["git", "rev-parse", args.revision], text=True).strip() != head:
    parser.error("Build and package the currently checked-out revision")
with tempfile.TemporaryDirectory(dir=output.parent) as directory:
    stage = Path(directory) / "files"
    stage.mkdir()
    bundle = stage / "Toy_Workshop.bundle"
    subprocess.run(["git", "bundle", "create", bundle, "--all"], check=True)
    subprocess.run(["git", "bundle", "verify", bundle], check=True, stdout=subprocess.DEVNULL)
    shutil.copy2("dist/index.html", stage / "Toy_Workshop_Baseline.html")
    shutil.copytree("dist/offline", stage / "Offline_App")
    if args.evidence:
        shutil.copytree(args.evidence, stage / "Evidence")
    source = Path(directory) / "source.tar"
    subprocess.run(["git", "archive", "--format=tar", "-o", source, head], check=True)
    (stage / "SOURCE_REVISION.txt").write_text(head + "\n")
    package = Path(directory) / "checkpoint.zip"
    with ZipFile(package, "w", ZIP_DEFLATED, compresslevel=3) as archive:
        with tarfile.open(source) as source_archive:
            for member in source_archive:
                if member.isfile():
                    archive.writestr("toy-workshop/" + member.name, source_archive.extractfile(member).read())
        for path in sorted(stage.rglob("*")):
            if path.is_file():
                archive.write(path, path.relative_to(stage).as_posix())
    with ZipFile(package) as archive:
        if damaged := archive.testzip():
            raise RuntimeError(f"Damaged ZIP member {damaged}")
    with package.open("rb") as stream:
        digest = sha256()
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    package.rename(output)
    print(f"{digest.hexdigest()}  {output.name}")
