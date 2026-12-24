"""Pack dist/index.html and the files beside it into an Android app that needs no internet: dist/toy-workshop.apk.
    python3 tools/build.py && python3 tools/android.py path/to/android.jar path/to/dx.jar
Needs a JDK and Ubuntu's aapt, zipalign and apksigner. From Maven Central: android.jar is org.robolectric:android-all:14-robolectric-10818077 (the
framework to compile against) and dx.jar is com.jakewharton.android.repackaged:dalvik-dx:9.0.0_r3 (turns Java classes into Android's own).
The app is signed with android/test.keystore, a test key kept with the project: only an app signed with the same key can replace one that is already
installed without losing her progress."""
import os, shutil, subprocess, sys, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ANDROID, DIST = ROOT / "android", ROOT / "dist"
VERSION, NAME = 17, "1.17"                                          # raise both with every release
ENV = {**os.environ, "JAVA_TOOL_OPTIONS": "", "_JAVA_OPTIONS": ""}
STORED = ("mp3", "webp", "png")                                   # already compressed


def run(*args, **more):
    done = subprocess.run([str(a) for a in args], capture_output=True, text=True, env=ENV, **more)
    if done.returncode:
        raise SystemExit(f"{args[0]} failed:\n{done.stdout[-3000:]}\n{done.stderr[-3000:]}")
    return done.stdout


def main(framework, dx):
    work = Path(tempfile.mkdtemp(prefix="apk-"))
    game = work / "assets/game"
    game.mkdir(parents=True)
    page = (DIST / "index.html").read_text(encoding="utf-8")
    note = "<script>globalThis.workshopOffline={text:'The whole game is on this phone. No internet needed.',ready:true}</script>"
    (game / "index.html").write_text(page.replace("</head>", note + "</head>", 1), encoding="utf-8")
    for folder in ("art", "audio", "toys", "avatar", "scenes", "cars"):
        shutil.copytree(DIST / folder, game / folder)

    run("aapt2", "compile", "--dir", ANDROID / "res", "-o", work / "res.zip")
    plain = [a for kind in STORED for a in ("-0", kind)]
    run("aapt2", "link", "-I", framework, "--manifest", ANDROID / "AndroidManifest.xml", "-A", work / "assets", "--min-sdk-version", 26, "--target-sdk-version", 34,
        "--version-code", VERSION, "--version-name", NAME, *plain, "-o", work / "bare.apk", work / "res.zip")

    classes = work / "classes"
    classes.mkdir()
    run("javac", "-nowarn", "--release", "8", "-Xlint:-options", "-classpath", framework, "-d", classes, *ANDROID.glob("src/**/*.java"))
    run("java", "-cp", dx, "com.android.dx.command.Main" if has(dx, "com/android/dx/command/Main.class") else main_class(dx), "--dex", "--min-sdk-version=26", f"--output={work / 'classes.dex'}", classes)
    with zipfile.ZipFile(work / "bare.apk", "a", zipfile.ZIP_DEFLATED) as apk:
        apk.write(work / "classes.dex", "classes.dex")

    out = DIST / "toy-workshop.apk"
    run("zipalign", "-f", "-p", "4", work / "bare.apk", work / "even.apk")
    key = ANDROID / "test.keystore"
    if not key.exists():
        run("keytool", "-genkeypair", "-keystore", key, "-storetype", "PKCS12", "-storepass", "android", "-alias", "workshop", "-keyalg", "RSA", "-keysize", "3072",
            "-validity", "20000", "-dname", "CN=Toy Workshop test key")
    run("apksigner", "sign", "--ks", key, "--ks-pass", "pass:android", "--ks-key-alias", "workshop", "--min-sdk-version", "26", "--out", out, work / "even.apk")
    run("apksigner", "verify", "--min-sdk-version", "26", out)
    shutil.rmtree(work)
    Path(str(out) + ".idsig").unlink(missing_ok=True)
    print(f"Built dist/toy-workshop.apk ({out.stat().st_size / 1e6:.1f} MB, version {NAME})")


def has(jar, name):
    with zipfile.ZipFile(jar) as z:
        return name in z.namelist()


def main_class(jar):
    with zipfile.ZipFile(jar) as z:
        return next(n for n in z.namelist() if n.endswith("dx/command/Main.class"))[:-6].replace("/", ".")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
