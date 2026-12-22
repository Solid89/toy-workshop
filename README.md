# Toy Workshop

A sliding-block puzzle game with 1000 levels in 20 worlds. Start with `HANDOFF.md`: commands, where things are, the rules in numbers, how to release. `docs/REVIEW.md` holds the latest review and ideas, `docs/HISTORY.md` the reasons behind older choices.

```sh
python3 tools/build.py
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Then open http://127.0.0.1:8000/. Building needs Python 3 and Node; the browser tests also need Playwright.

Everything up to checkpoint 35 is in the git history (`checkpoint-02` to `checkpoint-35`), where the older notes in this file can be read too.
