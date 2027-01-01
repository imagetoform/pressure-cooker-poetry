import hashlib
import json
from html.parser import HTMLParser
from pathlib import Path
import unittest

ROOT = Path(__file__).resolve().parents[2]
DISCOVERIES = ROOT / "library" / "atlas" / "discoveries.json"
MANIFEST = ROOT / "library" / "cutouts" / "manifest.json"
CATALOG = ROOT / "library" / "catalog.json"
EXPERIMENT = ROOT / "docs" / "experiments" / "pressure-print-study-01" / "index.html"
EXPECTED_PUBLIC_ITEMS = {"PCP-029", "PCP-030", "PCP-031", "PCP-032", "PCP-033", "PCP-038", "PCP-039", "PCP-040", "PCP-041", "PCP-042", "PCP-043", "PCP-044", "PCP-045", "PCP-046", "PCP-047", "PCP-048"}
EXPECTED_ASSETS = {"own-lz-076-00", "own-lz-193-01", "own-lz-210-00", "own-lz-258-00"}
EXPECTED_ARENA_BLOCKS = {"10441322", "13731812", "13838358", "16561788", "16683342", "18581763", "1947831", "21927450", "25546194", "29700793", "3033469", "30475905", "32743495", "35588796", "35631966", "36811232", "37994090", "38548205", "40771651", "42796093", "44152688", "44536321", "44991129", "49266114", "51664611", "5187323", "52363617", "5485461", "5680962", "5806574", "5845613", "6049712", "6529316"}
EXPECTED_PCP_DESIGN_BLOCKS = {"10441322", "13731812", "13838358", "16561788", "18581763", "1947831", "21927450", "25546194", "3033469", "30475905", "32743495", "35588796", "35631966", "36811232", "44152688", "44536321", "44991129", "49266114", "51664611", "5187323", "52363617", "5485461", "5680962", "5806574", "5845613", "6049712", "6529316", "40771651"}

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
        cls.catalog = json.loads(CATALOG.read_text(encoding="utf-8"))
        cls.html = EXPERIMENT.read_text(encoding="utf-8")
        cls.parser = ImageParser()
        cls.parser.feed(cls.html)

    def test_discovery_ids_and_urls_are_stable(self):
        self.assertEqual(len({r["id"] for r in self.discoveries}), len(self.discoveries))
        self.assertEqual(len({r["url"] for r in self.discoveries}), len(self.discoveries))
        for record in self.discoveries:
            self.assertEqual(record["id"], hashlib.sha256(record["url"].encode("utf-8")).hexdigest()[:16])
            self.assertTrue(record["url"].startswith("https://"))

    def test_new_public_references_are_complete_and_pending(self):
        records = {r.get("item_id"): r for r in self.discoveries if r.get("item_id")}
        for item_id in EXPECTED_PUBLIC_ITEMS:
            record = records[item_id]
            self.assertEqual(record["status"], "research")
            self.assertEqual(record["rights"], "reference_only")
            self.assertEqual(record["cosmos_status"], "pending Cosmos save")
            self.assertIsNone(record["cosmos_element_url"])
            self.assertTrue(record["creator"])
            self.assertTrue(record["rights_note"])
            self.assertTrue(record["editorial_detail"])
            self.assertTrue(record["emotional_register"])
            self.assertTrue(record["preview_url"].startswith("https://"))
            self.assertIn(record["family"], {m["id"] for m in self.catalog["movements"]})

    def test_owner_arena_blocks_and_cosmos_images_are_preserved(self):
        arena = {r["block_id"]: r for r in self.discoveries if r.get("platform") == "are.na" and r.get("block_id")}
        self.assertEqual(set(arena), EXPECTED_ARENA_BLOCKS)
        for block_id, record in arena.items():
            self.assertEqual(record["item_id"], f"ARENA-{block_id}")
            self.assertEqual(record["cosmos_status"], "pending Cosmos save")
            self.assertIsNone(record["cosmos_element_url"])
        cosmos = [r for r in self.discoveries if r.get("source_id", "").startswith("cosmos-image-")]
        self.assertEqual(len(cosmos), 4)
        for record in cosmos:
            self.assertEqual(record["cosmos_status"], "pending Cosmos save")
            self.assertIsNone(record["cosmos_element_url"])

    def test_owner_pcp_design_channel_is_complete_and_owner_connected(self):
        pcp = {r["block_id"]: r for r in self.discoveries if r.get("source_id") == "arena-pcp-design" and r.get("block_id")}
        self.assertEqual(set(pcp), EXPECTED_PCP_DESIGN_BLOCKS)
        for block_id, record in pcp.items():
            self.assertEqual(record["item_id"], f"ARENA-{block_id}")
            self.assertEqual(record["owner_connected_by"], "Brandon Rhodes")
            self.assertTrue(record["owner_connected_at"])
            self.assertEqual(record["cosmos_status"], "pending Cosmos save")
            self.assertIsNone(record["cosmos_element_url"])
            self.assertTrue(record["creator"])
            self.assertTrue(record["rights_note"])

    def test_code_references_are_not_executed(self):
        code = [r for r in self.discoveries if r.get("kind") == "code-repository"]
        self.assertGreaterEqual(len(code), 12)
        for record in code:
            self.assertEqual(record["execution_status"], "not executed")
            if record.get("cosmos_status") == "pending Cosmos save":
                self.assertIsNone(record.get("cosmos_element_url"))
            else:
                self.assertEqual(record["cosmos_status"], "not_applicable_code_reference")
        halftone = next(r for r in code if r["url"] == "https://github.com/artzdesignmo/halftone-mo")
        self.assertEqual(halftone["license_spdx"], "MIT")
        self.assertTrue(halftone["license_verified"])
        self.assertIn("Do not run the full app", halftone["static_review_note"])
        svg = next(r for r in code if r["url"] == "https://github.com/evestera/svg-halftone")
        self.assertEqual(svg["license_spdx"], "MIT")
        self.assertTrue(svg["license_verified"])
        self.assertEqual(svg["cosmos_status"], "not_applicable_code_reference")
        self.assertIn("no network request appears", svg["static_review_note"])
        opentype = next(r for r in code if r["url"] == "https://github.com/opentypejs/opentype.js")
        self.assertEqual(opentype["license_spdx"], "MIT")
        self.assertTrue(opentype["license_verified"])
        self.assertEqual(opentype["execution_status"], "not executed")
        self.assertIn("Font.getPath", opentype["description"])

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
