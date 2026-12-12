"""Build the static photo wall without publishing the iPhone originals."""

import hashlib
import json
import re
import time
from datetime import date
from email.utils import parsedate_to_datetime
from pathlib import Path

from PIL import ExifTags, Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()
FORMATS = {".heic", ".heif", ".png", ".jpg", ".jpeg"}
VERSIONS = {"src": (480, 84), "detail": (2400, 95)}
DATE = re.compile(r"(?<!\d)((?:19|20)\d\d)[-:_.]?(\d\d)[-:_.]?(\d\d)(?!\d)")


def local_day(value):
    # Keep the camera's calendar day, even near midnight or on a trip.
    match = DATE.search(str(value))
    if match:
        try:
            return date(*map(int, match.groups())).isoformat()
        except ValueError:
            return None


def capture_day(image, path):
    exif = image.getexif()
    camera = exif.get_ifd(ExifTags.IFD.Exif)
    for tag in (ExifTags.Base.DateTimeOriginal, ExifTags.Base.DateTimeDigitized):
        for fields in (camera, exif):
            if day := local_day(fields.get(tag)):
                return day

    # Some PNGs store creation time as text, including RFC 822 timestamps.
    if image.format == "PNG":
        for key, value in image.text.items():
            if key.lower() not in {"creation time", "date:create", "datetimeoriginal"}:
                continue
            if day := local_day(value):
                return day
            try:
                return parsedate_to_datetime(value).date().isoformat()
            except ValueError:
                pass
    # File creation/modification times often reflect the Drive download.
    return local_day(path.stem)


def save_webp(original, target, edge, quality):
    web = original.copy()
    web.thumbnail((edge, edge), Image.Resampling.LANCZOS)
    web.info.clear()
    temp = target.with_suffix(".tmp")
    try:
        web.save(temp, "WEBP", quality=quality)
        # Windows can briefly lock a newly written image while indexing it.
        for attempt in range(5):
            try:
                temp.replace(target)
                break
            except PermissionError as error:
                if getattr(error, "winerror", None) != 32 or attempt == 4:
                    raise
                time.sleep(0.1 * (attempt + 1))
    finally:
        temp.unlink(missing_ok=True)


def build(photos):
    inbox = photos / "inbox"
    output = photos / "wall"
    if not inbox.exists():
        # A checkout without the private originals must retain the published wall.
        return
    output.mkdir(exist_ok=True)
    entries = []
    keep = set()
    for path in sorted(inbox.iterdir()):
        if not path.is_file() or path.suffix.lower() not in FORMATS:
            continue
        with path.open("rb") as source:
            digest = hashlib.file_digest(source, "sha256").hexdigest()
        entry = {}
        with Image.open(path) as image:
            day = capture_day(image, path)
            oriented = None
            for key, (edge, quality) in VERSIONS.items():
                # Include encoding settings in the cache key, not just the original.
                version = hashlib.sha256(f"{digest}:{edge}:{quality}".encode()).hexdigest()[:24]
                target = output / f"{version}.webp"
                if not target.exists():
                    if oriented is None:
                        oriented = ImageOps.exif_transpose(image)
                    save_webp(oriented, target, edge, quality)
                keep.add(target)
                entry[key] = f"assets/photos/wall/{target.name}"
        if day is None:
            print(f"No capture date: {path.name} (shown under Memories)")
        entries.append({**entry, "date": day})

    entries.sort(key=lambda item: item["date"] or "9999-12-31")
    manifest = output / "photos.js"
    manifest.write_text(f"export default {json.dumps(entries, indent=2)};\n", encoding="utf-8")
    for old in output.glob("*.webp"):
        if old not in keep and re.fullmatch(r"[0-9a-f]{24}", old.stem):
            old.unlink()
    print(f"Photo wall: {len(entries)} photos.")


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[1] / "assets" / "photos")
