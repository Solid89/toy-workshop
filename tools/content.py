"""Compile version-1 authoring records and validate static layout constraints."""
import json
import re
from pathlib import Path


def require(ok, message):
    if not ok:
        raise ValueError(message)


def read_record(path):
    def unique_keys(pairs):
        result = {}
        for key, value in pairs:
            require(key not in result, f"duplicate JSON field {key}")
            result[key] = value
        return result

    try:
        value = json.loads(path.read_text(encoding="utf-8"), object_pairs_hook=unique_keys)
        require(isinstance(value, dict), "expected a JSON object")
        require(type(value.get("schemaVersion")) is int and value["schemaVersion"] == 1,
                "unsupported or missing schemaVersion (expected 1)")
        return value
    except ValueError as exc:
        raise ValueError(f"{path.name}: {exc}") from exc


def index(records, where):
    require(isinstance(records, list), f"{where}: expected a list")
    indexed = {}
    for record in records:
        key = record.get("id") if isinstance(record, dict) else None
        require(isinstance(key, str) and re.fullmatch(r"[a-z][a-z0-9-]*", key),
                f"{where}: invalid stable ID {key!r}")
        require(key not in indexed, f"{where}: duplicate ID {key}")
        indexed[key] = record
    return indexed


def number(record, field, minimum, where):
    value = record.get(field)
    require(type(value) is int and value >= minimum, f"{where}.{field}: expected integer >= {minimum}")
    return value


def reference(record, field, table, where):
    key = record.get(field)
    require(isinstance(key, str) and key in table, f"{where}.{field}: unknown reference {key!r}")
    return table[key]


def cells_for(shape):
    rows = shape.get("rows")
    where = shape["id"]
    require(isinstance(rows, list) and rows and all(isinstance(r, str) and re.fullmatch(r"[X.]+", r)
            and len(r) == len(rows[0]) for r in rows), f"{where}: invalid rectangular shape mask")
    cells = {(x, y) for y, row in enumerate(rows) for x, v in enumerate(row) if v == "X"}
    require(cells and all("X" in row for row in (rows[0], rows[-1])) and
            any(row[0] == "X" for row in rows) and any(row[-1] == "X" for row in rows),
            f"{where}: shape mask must be tightly cropped")
    seen = set()
    pending = [next(iter(cells))]
    while pending:
        x, y = pending.pop()
        if (x, y) in seen:
            continue
        seen.add((x, y))
        pending.extend(cells.intersection(((x-1,y), (x+1,y), (x,y-1), (x,y+1))) - seen)
    require(seen == cells, f"{where}: disconnected shape")
    return cells


def validate_level(level, worlds, shapes, colors, board_limits):
    key = level["id"]
    reference(level, "world", worlds, key)
    number(level, "number", 1, key)
    if "countdownSeconds" in level:
        number(level, "countdownSeconds", 1, key)
    columns = number(level, "columns", 1, key)
    rows = number(level, "rows", 1, key)
    require(columns <= board_limits["maxColumns"] and rows <= board_limits["maxRows"], f"{key}: board exceeds 9 × 9 maximum ({columns} × {rows})")
    occupied = {}
    pieces = index(level.get("pieces"), f"{key}.pieces")
    gates = index(level.get("gates"), f"{key}.gates")
    require(pieces and gates, f"{key}: level needs pieces and gates")
    slots = set()
    for gid, gate in gates.items():
        side = gate.get("side")
        require(side in ("left", "right", "top", "bottom"), f"{gid}: invalid gate side")
        reference(gate, "color", colors, gid)
        start = number(gate, "start", 0, gid)
        span = number(gate, "span", 1, gid)
        limit = rows if side in ("left", "right") else columns
        require(start + span <= limit, f"{gid}: gate extends past {side} edge")
        for slot in range(start, start + span):
            require((side, slot) not in slots, f"{gid}: overlapping gate on {side} at {slot}")
            slots.add((side, slot))
    crates = index(level.get("crates", []), f"{key}.crates")
    for cid, crate in crates.items():
        x, y = number(crate, "column", 0, cid), number(crate, "row", 0, cid)
        w, h = number(crate, "width", 1, cid), number(crate, "height", 1, cid)
        number(crate, "open", 1, cid)
        require(x + w <= columns and y + h <= rows, f"{cid}: crate outside board")
        require(sum(p.get("crate") == cid for p in pieces.values()) >= 2, f"{cid}: crate must hide two blocks")
    key_ids, lock_ids = set(), set()
    for pid, piece in pieces.items():
        require(not ("keyId" in piece and "lockId" in piece), f"{pid}: choose one key or lock role")
        for field, links in (("keyId", key_ids), ("lockId", lock_ids)):
            if field not in piece:
                continue
            link = piece[field]
            require(isinstance(link, str) and re.fullmatch(r"[a-z][a-z0-9-]{0,23}", link),
                    f"{pid}: invalid key or lock ID")
            require(field != "keyId" or link not in links, f"{pid}: duplicate key ID")
            links.add(link)
        if "thaw" in piece:
            number(piece, "thaw", 1, pid)
        if "crate" in piece:
            require(piece["crate"] in crates, f"{pid}: invalid crate member")
        for flag in ("screwed", "driver"):
            if flag in piece:
                require(piece[flag] is True and not {"keyId", "lockId"} & set(piece), f"{pid}: invalid screw or screwdriver")
        require(not (piece.get("screwed") and piece.get("driver")), f"{pid}: a screwdriver cannot be screwed down")
        if "inner" in piece:
            reference(piece, "inner", colors, pid)
            require(piece["inner"] != piece.get("color") and "keyId" not in piece and not piece.get("driver"), f"{pid}: invalid nested shell")
        shape = reference(piece, "shape", shapes, pid)
        color = reference(piece, "color", colors, pid)
        if "variant" in piece:
            require(isinstance(piece["variant"], str) and piece["variant"] in color.get("variants", {}),
                    f"{pid}: unknown paint variant")
        x = number(piece, "column", 0, pid)
        y = number(piece, "row", 0, pid)
        for dx, dy in shape["cells"]:
            pos = x + dx, y + dy
            require(pos[0] < columns and pos[1] < rows, f"{pid}: outside board at {pos}")
            require(pos not in occupied, f"{pid}: overlaps {occupied.get(pos)} at {pos}")
            occupied[pos] = pid
        height, width = len(shape["rows"]), len(shape["rows"][0])
        allowed_sides = {
            "horizontal": ("left", "right"), "vertical": ("top", "bottom"),
            "left": ("left",), "right": ("right",), "up": ("top",), "down": ("bottom",)
        }
        restricted = "movement" in piece
        movement = piece.get("movement")
        require(not restricted or isinstance(movement, str) and movement in allowed_sides,
                f"{pid}: invalid movement restriction")
        def compatible(gate):
            side = gate["side"]
            horizontal = side in ("left", "right")
            lane, span = (y, height) if horizontal else (x, width)
            if gate["color"] != wanted or gate["span"] < span:
                return False
            if not restricted:
                return True
            return side in allowed_sides[movement] and gate["start"] <= lane and lane+span <= gate["start"]+gate["span"]
        for wanted in filter(None, (piece["color"], piece.get("inner"))):
            require(any(compatible(gate) for gate in gates.values()),
                    f"{pid}: no matching gate wide enough in a permitted direction and lane")

    require(key_ids == lock_ids, f"{key}: every key and lock ID must be paired")
    drivers = [p["color"] for p in pieces.values() if p.get("driver")]
    require(len(drivers) == len(set(drivers)) and set(drivers) == {p["color"] for p in pieces.values() if p.get("screwed")},
            f"{key}: each screwdriver needs screws of its color")
    tools = set()
    count, have, waiting = 0, set(), list(pieces.values())
    while True:
        ready = next((p for p in waiting
                      if max(p.get("thaw", 0), crates[p["crate"]]["open"] if "crate" in p else 0) <= count
                      and ("lockId" not in p or p["lockId"] in have)
                      and (not p.get("screwed") or p["color"] in tools)), None)
        if ready is None:
            break
        waiting.remove(ready)
        count += 1
        have.add(ready.get("keyId"))
        if ready.get("driver"):
            tools.add(ready["color"])
    require(not waiting, f"{key}: counters and keys can never release every block")


def load_content(root):
    root = Path(root)
    board_limits = read_record(root / "content/manifest.json").get("rectangularBoard", {})
    require(isinstance(board_limits, dict) and all(
        type(board_limits.get(key)) is int and board_limits[key] == 9
        for key in ("maxColumns", "maxRows")), "manifest: rectangular limits must both be 9")
    catalog = read_record(root / "content/catalog.json")
    tables = {k: index(catalog.get(k), k) for k in ("worlds", "shapes", "colors", "tools", "artwork")}
    theme_tokens = set(re.findall(r"(--[\w-]+)\s*:", (root / "settings/theme.css").read_text()))
    for key, art in tables["artwork"].items():
        name = art.get("file")
        require(isinstance(name, str) and re.fullmatch(r"[\w-]+\.png", name)
                and (root / "assets" / name).is_file(), f"{key}: invalid or missing local PNG {name!r}")
    for key, color in tables["colors"].items():
        variants = color.get("variants", {})
        require(isinstance(variants, dict), f"{key}: invalid paint variants")
        for token in [color.get("paint"), *variants.values()]:
            require(isinstance(token, str) and token in theme_tokens, f"{key}: unknown theme color {token!r}")
    for key, shape in tables["shapes"].items():
        shape["cells"] = sorted(cells_for(shape), key=lambda p: (p[1], p[0]))
    for key, world in tables["worlds"].items():
        require(isinstance(world.get("name"), str) and world["name"].strip(), f"{key}: missing world name")
        reference(world, "placardArt", tables["artwork"], key)
    for key, tool in tables["tools"].items():
        require(isinstance(tool.get("label"), str) and tool["label"].strip(), f"{key}: missing label")
        reference(tool, "art", tables["artwork"], key)
    levels = index([read_record(p) for p in sorted((root / "content/levels").glob("*.json"))], "levels")
    numbers = set()
    for level in levels.values():
        validate_level(level, tables["worlds"], tables["shapes"], tables["colors"], board_limits)
        require(level["number"] not in numbers, f"duplicate campaign level number {level['number']}")
        numbers.add(level["number"])
    reference(catalog, "previewLevelId", levels, "catalog")
    # Engineering fixtures are playable but not released campaign level numbers.
    fixtures = index([read_record(p) for p in sorted((root / "content/fixtures").glob("*.json"))], "fixtures")
    for key, fixture in fixtures.items():
        require(key.startswith("fixture-") and key not in levels, f"{key}: fixture ID must be separate from campaign")
        validate_level(fixture, tables["worlds"], tables["shapes"], tables["colors"], board_limits)
    return {"schemaVersion": 1, "previewLevelId": catalog["previewLevelId"], **tables, "levels": levels, "fixtures": fixtures}
