"""Keep Apple Calendar event files in sync with the public event data."""
import argparse
import json
import re
from datetime import datetime, timedelta, timezone
from pathlib import Path

ID = re.compile(r"[a-z0-9-]{1,60}")
TIME = re.compile(r"(?:[01]\d|2[0-3]):[0-5]\d")
STAMP = "20261221T000000Z"  # Revision stamp for these published calendar files.


def escaped(value):
    return (value.replace("\\", "\\\\").replace("\r\n", "\n")
            .replace("\r", "\n").replace("\n", "\\n").replace(",", "\\,").replace(";", "\\;"))


def folded(line):
    lines = [""]
    for char in line:
        if len((lines[-1] + char).encode("utf8")) > 75:
            stripped = lines[-1].rstrip(" ")
            carry = lines[-1][len(stripped):]
            lines[-1] = stripped
            lines.append(" " + carry)
        lines[-1] += char
    return "\r\n".join(lines)


def event_calendars(root, write=False):
    source = (root / "content-data.js").read_text(encoding="utf8")
    events = json.loads(source.split("window.__SITE_EVENTS__ = ", 1)[1].strip().removesuffix(";"))
    expected = {}
    for e in events:
        if e["status"] not in {"planned", "on_sale"} or not TIME.fullmatch(e.get("time", "")):
            continue
        ident = e["id"]
        assert ID.fullmatch(ident) and ident not in expected, ident
        msk = datetime.fromisoformat(e["date"] + "T" + e["time"]).replace(tzinfo=timezone(timedelta(hours=3)))
        start = msk.astimezone(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
        fields = [
            "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Andrey Kirienko//Concert Calendar//RU",
            "BEGIN:VEVENT", f"UID:{ident}@andreykirmusic", f"DTSTAMP:{STAMP}", f"DTSTART:{start}",
            "SUMMARY:" + escaped(e["title"]),
            "LOCATION:" + escaped(", ".join(filter(None, (e.get("city"), e.get("venue"))))),
            "DESCRIPTION:" + escaped(e.get("description", "")),
            "END:VEVENT", "END:VCALENDAR", "",
        ]
        expected[ident] = "\r\n".join(map(folded, fields)).encode("utf8")
    assets = root / "assets"
    for ident, body in expected.items():
        path = assets / f"calendar-{ident}.ics"
        if write:
            path.write_bytes(body)
        assert path.is_file() and path.read_bytes() == body, (path, "regenerate event calendar asset")
    assert {p.name for p in assets.glob("*.ics")} == {f"calendar-{ident}.ics" for ident in expected}
    print(f"PASS: {len(expected)} matched, correctly escaped UTF-8 calendar files with UTC starts and no false end time")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--write", action="store_true")
    args = parser.parse_args()
    event_calendars(Path(__file__).resolve().parents[1] / "preview-public", args.write)
