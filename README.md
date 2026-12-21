# Toy Workshop

Checkpoint 3 protects the runnable layout from Checkpoint 2. The board and tools are a static layout fixture. The info dialog is interactive.

## Build and check

Run these commands from the project directory with Python 3 installed.

```sh
python3 tools/build.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open http://127.0.0.1:8000/dist/ to see the standalone build. It can also be opened directly as a file. For the browser smoke check, visit http://127.0.0.1:8000/tools/smoke.html and wait for both PASS lines. The test uses a same-origin HTTP server and checks the sample pieces, artwork, viewport fit, info dialog and idle board position at phone and iPad sizes.

## Restore history

Extract the checkpoint ZIP. In the extracted directory, run:

```sh
git clone Toy_Workshop.bundle workshop-restored
cd workshop-restored
git switch --detach checkpoint-03
python3 tools/build.py
```

The checkpoint-02 tag contains the baseline source. The checkpoint-03 tag adds the repeatable build and smoke check. To continue development after a restore, switch back to main. Compare the resulting dist/index.html with the standalone file in the archive; their SHA-256 digests should match the receipt in CHECKPOINT.md.
