"""Build the static photo wall without publishing the iPhone originals."""

import hashlib
import json
import re
from datetime import date
from email.utils import parsedate_to_datetime
from pathlib import Path

from PIL import ExifTags, Image, ImageOps
from pillow_heif import register_heif_opener

register_heif_opener()
FORMATS = {".heic", ".heif", ".png", ".jpg", ".jpeg"}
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
            digest = hashlib.file_digest(source, "sha256").hexdigest()[:24]
        target = output / f"{digest}.webp"
        with Image.open(path) as image:
            day = capture_day(image, path)
            if not target.exists():
                image.thumbnail((1280, 1280), Image.Resampling.LANCZOS)
                web = ImageOps.exif_transpose(image)
                web.info.clear()
                temp = target.with_suffix(".tmp")
                web.save(temp, "WEBP", quality=85)
                temp.replace(target)
        if day is None:
            print(f"No capture date: {path.name} (shown under Memories)")
        keep.add(target)
        entries.append({"src": f"assets/photos/wall/{target.name}", "date": day})

    entries.sort(key=lambda item: item["date"] or "9999-12-31")
    manifest = output / "photos.js"
    manifest.write_text(f"export default {json.dumps(entries, indent=2)};\n", encoding="utf-8")
    for old in output.glob("*.webp"):
        if old not in keep and re.fullmatch(r"[0-9a-f]{24}", old.stem):
            old.unlink()
    print(f"Photo wall: {len(entries)} photos.")


if __name__ == "__main__":
    build(Path(__file__).resolve().parents[1] / "assets" / "photos")
