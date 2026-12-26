import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
DISCOVERIES = ROOT / "library" / "atlas" / "discoveries.json"
MANIFEST = ROOT / "library" / "cutouts" / "manifest.json"
EXPERIMENT = ROOT / "docs" / "experiments" / "pressure-print-study-01" / "index.html"
EXPECTED_ITEMS = {"PCP-029", "PCP-030", "PCP-031", "PCP-032", "PCP-033"}
EXPECTED_ASSETS = {
    "own-lz-076-00",
    "own-lz-193-01",
    "own-lz-210-00",
    "own-lz-258-00",
}

class ImageParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.images = []
        self.scripts = 0
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "img":
            self.images.append(values)
        if tag == "script":
            self.scripts += 1

class ScoutBatchTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.discoveries = json.loads(DISCOVERIES.read_text(encoding="utf-8"))
        cls.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        cls.catalog = json.loads((ROOT / "library" / "catalog.json").read_text(encoding="utf-8"))
        cls.html = EXPERIMENT.read_text(encoding="utf-8")
        cls.parser = ImageParser()
        cls.parser.feed(cls.html)

    def test_discovery_ids_are_stable_and_pending(self):
        self.assertEqual({r["item_id"] for r in self.discoveries}, EXPECTED_ITEMS)
        self.assertEqual(len({r["url"] for r in self.discoveries}), 5)
        family_ids = {movement["id"] for movement in self.catalog["movements"]}
        for record in self.discoveries:
            self.assertIn(record["family"], family_ids)
            self.assertEqual(record["id"], hashlib.sha256(record["url"].encode("utf-8")).hexdigest()[:16])
            self.assertTrue(record["url"].startswith("https://"))
            self.assertTrue(record["preview_url"].startswith("https://"))
            self.assertEqual(record["status"], "research")
            self.assertEqual(record["rights"], "reference_only")
            self.assertEqual(record["cosmos_status"], "pending Cosmos save")
            self.assertIsNone(record["cosmos_element_url"])
            self.assertTrue(record["creator"])
            self.assertTrue(record["rights_note"])
            self.assertTrue(record["editorial_detail"])
            self.assertTrue(record["emotional_register"])

    def test_experiment_uses_only_kept_owner_cutouts(self):
        by_file = {r["file"]: r for r in self.manifest}
        seen = set()
        base = EXPERIMENT.parent
        for image in self.parser.images:
            src = image.get("src", "")
            self.assertTrue(src)
            self.assertFalse(src.startswith(("http:", "https:", "//", "data:")))
            self.assertTrue(image.get("alt", "").strip())
            path = (base / src).resolve()
            relative = path.relative_to(ROOT).as_posix()
            record = by_file[relative]
            self.assertEqual(record["status"], "kept")
            self.assertEqual(record["source"]["owner"], "Brandon")
            self.assertEqual(record["source"]["rights"], "owner-supplied")
            seen.add(record["id"])
        self.assertEqual(seen, EXPECTED_ASSETS)

    def test_no_external_code_or_drawn_standins(self):
        lowered = self.html.lower()
        self.assertEqual(self.parser.scripts, 0)
        for banned in ("@import", "url(", "linear-gradient", "radial-gradient", "conic-gradient",
                       "clip-path", "::before", "::after", "<svg", "fonts.googleapis.com"):
            self.assertNotIn(banned, lowered)
        self.assertIn("prefers-reduced-motion: reduce", lowered)
        self.assertIn("research-only composition", lowered)

if __name__ == "__main__":
    unittest.main()
