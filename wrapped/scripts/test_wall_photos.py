import json
import tempfile
import unittest
from pathlib import Path

from PIL import ExifTags, Image, PngImagePlugin

from wall_photos import build


class WallPhotosTest(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.photos = Path(temp.name)
        self.inbox = self.photos / "inbox"
        self.inbox.mkdir()
        self.wall = self.photos / "wall"

    def entries(self):
        js = (self.wall / "photos.js").read_text(encoding="utf-8")
        return json.loads(js.removeprefix("export default ").strip().removesuffix(";"))

    def test_capture_dates_and_public_copies(self):
        exif = Image.Exif()
        exif[ExifTags.IFD.Exif] = {ExifTags.Base.DateTimeOriginal: "2026:03:01 00:01:00"}
        exif[ExifTags.Base.Artist] = "Private Name"
        Image.new("RGB", (2800, 1400), "red").save(
            self.inbox / "2026-04-02 photo.HEIC", "HEIF", exif=exif.tobytes()
        )
        info = PngImagePlugin.PngInfo()
        info.add_text("Creation Time", "Sat, 28 Feb 2026 23:55:00 -0500")
        Image.new("RGBA", (50, 60)).save(self.inbox / "screenshot.png", pnginfo=info)
        Image.new("RGB", (30, 40)).save(self.inbox / "2026-02-30.PNG")
        Image.new("RGB", (60, 50)).save(self.inbox / "IMG_20260120.jpg")

        build(self.photos)
        rows = self.entries()
        self.assertEqual([r["date"] for r in rows], ["2026-01-20", "2026-02-28", "2026-03-01", None])
        for row in rows:
            self.assertNotEqual(row["src"], row["detail"])
            for key, limit in (("src", 480), ("detail", 2400)):
                self.assertRegex(row[key], r"^assets/photos/wall/[a-f0-9]{24}\.webp$")
                with Image.open(self.wall / Path(row[key]).name) as web:
                    web.load()
                    self.assertFalse(web.getexif())
                    self.assertLessEqual(max(web.size), limit)
                    if row["date"] == "2026-03-01":
                        self.assertEqual(web.size, (limit, limit // 2))

    def test_rebuild_and_checkout_without_originals(self):
        source = self.inbox / "untitled.png"
        Image.new("RGB", (40, 30)).save(source)
        build(self.photos)
        self.assertIsNone(self.entries()[0]["date"])
        source.rename(self.inbox / "2026-05-06 untitled.png")
        build(self.photos)
        self.assertEqual(self.entries()[0]["date"], "2026-05-06")
        saved = self.inbox.rename(self.photos / "saved")
        build(self.photos)
        self.assertEqual(len(self.entries()), 1)
        self.inbox.mkdir()
        build(self.photos)
        self.assertEqual(self.entries(), [])
        self.assertEqual(list(self.wall.glob("*.webp")), [])
        self.assertTrue((saved / "2026-05-06 untitled.png").exists())
