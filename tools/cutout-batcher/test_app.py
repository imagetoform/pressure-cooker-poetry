"""Run with: python test_app.py   (needs the model in models/, see README). Uses only made-up pictures."""
import functools, http.server, io, json, os, sys, tempfile, threading, time, unittest, zipfile
from pathlib import Path

if sys.platform != "win32":
    os.environ.setdefault("QT_QPA_PLATFORM", "offscreen")
import cv2
import numpy as np
from PIL import Image
from PySide6 import QtCore, QtGui, QtWidgets

import app, batch, cutter, sources, vector

qa = QtWidgets.QApplication.instance() or QtWidgets.QApplication([])


def sheet(n=3, tint=0):
    a = np.full((400, 200 + 300 * n, 3), 244, "uint8")
    for i in range(n):
        cv2.circle(a, (200 + 300 * i, 200), 90, (20 + tint, 20, 30), 14)
        cv2.line(a, (200 + 300 * i, 120), (200 + 300 * i, 280), (200, 40, 30), 10)
    return a


def enc(a):
    b = io.BytesIO(); Image.fromarray(a).save(b, "PNG"); return b.getvalue()


class Core(unittest.TestCase):
    def test_flash_sheet_splits(self):
        c, how = cutter.cut(cutter.load(enc(sheet())))
        self.assertEqual((how, len(cutter.pieces(c)), len(cutter.pieces(c, split=False))), ("paper", 3, 1))

    def test_paper_inside_stays_unless_asked(self):
        a = cutter.load(enc(sheet(1)))
        self.assertEqual(cutter.cut(a, "paper")[0][200, 230, 3], 255)
        self.assertEqual(cutter.cut(a, "paper", holes=True)[0][200, 230, 3], 0)

    def test_transparent_input_kept(self):
        a = np.zeros((100, 100, 4), "uint8"); a[30:70, 30:70] = (200, 0, 0, 255)
        self.assertEqual(cutter.cut(a)[1], "already transparent")

    def test_blank_gives_nothing(self):
        s = type("S", (), {"alpha": lambda _, x: np.zeros(x.shape[:2], "float32")})()
        self.assertEqual(cutter.pieces(cutter.cut(cutter.load(enc(np.full((80, 80, 3), 90, "uint8"))), subject=s)[0]), [])

    def test_vector_is_real_paths(self):
        c, _ = cutter.cut(cutter.load(enc(sheet(1))))
        svg, about = vector.trace(cutter.pieces(c)[0])
        self.assertIn("<path", svg); self.assertNotIn("<image", svg); self.assertEqual(about["fit"], "clean")

    def test_copied_html(self):
        h = 'Version:0.9\r\nSourceURL:https://www.pinterest.com/pin/1/\r\n<html><img src="https://i.pinimg.com/a.jpg?x=1&amp;y=2" alt="wolf &quot;hand&quot;"></html>'
        self.assertEqual(sources.copied_html(h), {"image_url": "https://i.pinimg.com/a.jpg?x=1&y=2", "page_url": "https://www.pinterest.com/pin/1/", "title": 'wolf "hand"'})
        self.assertEqual(sources.copied_html(""), {"image_url": "", "page_url": "", "title": ""})

    def test_sites(self):
        for u in ("https://www.pinterest.com/x/y", "https://pinterest.co.uk/x", "https://pin.it/3", "https://i.pinimg.com/a.jpg", "https://www.cosmos.so/e/1", "https://cdn.cosmos.so/x"):
            self.assertTrue(sources.by_hand(u), u)
        self.assertFalse(sources.by_hand("https://www.are.na/a/b")); self.assertFalse(sources.by_hand("https://notcosmos.so.example.com/"))
        self.assertEqual(sources.arena_slug("https://www.are.na/some-one/my-channel"), "my-channel"); self.assertIsNone(sources.arena_slug("https://www.are.na/block/12"))

    def test_cosmos_names(self):
        self.assertEqual(sources.label("014-An image uploaded by songder_tsai on Aug 07, 2026..png"), ("", "uploaded by songder_tsai"))
        self.assertEqual(sources.label("003-An image uploaded on Nov 13, 2026..png"), ("", ""))
        self.assertEqual(sources.label('040-A website screenshot "Iris on Threads" added on Mar 02, 2025..png'), ("Iris on Threads", ""))
        self.assertEqual(sources.label("wolf hand.png"), ("wolf hand", ""))

    def test_arena(self):
        pic = enc(sheet(1))

        class H(http.server.BaseHTTPRequestHandler):
            def do_GET(self):
                p = "http://127.0.0.1:%d" % self.server.server_port
                two = "page=2" in self.path
                body = pic if self.path.endswith(".png") else json.dumps({"data": [{"id": 7 + two, "type": "Image", "title": None, "image": {"src": p + "/a.png", "alt_text": "x"}, "source": None},
                        {"id": 9, "type": "Text"}], "meta": {"next_page": None if two else 2}}).encode()
                self.send_response(200); self.send_header("Content-Type", "image/png" if body is pic else "application/json"); self.end_headers(); self.wfile.write(body)
            def log_message(self, *a): pass
        s = http.server.ThreadingHTTPServer(("127.0.0.1", 0), H); threading.Thread(target=s.serve_forever, daemon=True).start()
        r = list(sources.arena("https://www.are.na/a/b", "http://127.0.0.1:%d/v3" % s.server_port, pause=0)); s.shutdown(); s.server_close()
        self.assertEqual([x["page_url"] for x in r], ["https://www.are.na/block/7", "https://www.are.na/block/8"])

    def test_model(self):
        a = np.random.default_rng(1).integers(90, 130, (500, 500, 3)).astype("uint8")
        cv2.circle(a, (250, 250), 130, (220, 60, 40), -1)
        c, how = cutter.cut(cutter.load(enc(a)), "subject", subject=cutter.Subject())
        self.assertTrue(c[250, 250, 3] > 240 and c[20, 20, 3] < 10)


class Win(unittest.TestCase):
    def setUp(self):
        self.t = tempfile.TemporaryDirectory(); self.w = app.Window(self.t.name, QtCore.QSettings(self.t.name + "/s.ini", QtCore.QSettings.IniFormat))
        for c in (self.w.how, self.w.split, self.w.vec): c.setCurrentIndex(0)
        self.w.show(); self.pics = self.w.batch.d["images"]

    def tearDown(self):
        self.wait(); self.w.close(); self.t.cleanup()

    def wait(self, more=lambda: True, s=60):
        end = time.time() + s
        while time.time() < end:
            qa.processEvents(); time.sleep(.01)
            if more() and not (self.w.cutting.busy + self.w.tracing.busy + self.w.fetching.busy): return
        self.fail("timed out")

    def test_copy_toss_edit_reopen(self):
        w, cb = self.w, QtWidgets.QApplication.clipboard()
        def copy(a, html):
            m = QtCore.QMimeData(); m.setImageData(QtGui.QImage.fromData(enc(a))); m.setHtml(html); cb.setMimeData(m); qa.processEvents()
        copy(sheet(1), ""); self.assertEqual(self.pics, [])                       # catching is off
        w.catch.click()
        copy(sheet(2), '<img src="https://i.pinimg.com/z.jpg" alt="two rings">')
        copy(sheet(2), '<img src="https://i.pinimg.com/z.jpg" alt="two rings">')  # the same copy twice
        self.wait(lambda: self.pics and self.pics[0]["pieces"])
        self.assertEqual((len(self.pics), len(self.pics[0]["pieces"]), w.list.count()), (1, 2, 2))
        self.assertEqual((self.pics[0]["title"], self.pics[0]["image_url"]), ("two rings", "https://i.pinimg.com/z.jpg"))
        p = self.pics[0]["pieces"][0]; f = w.batch.path(p); self.assertTrue(w.batch.svg_path(p).exists())
        w.list.setCurrentRow(0); w.toss(); self.assertFalse(f.exists()); self.assertTrue(w.batch.path(p).exists() and w.batch.svg_path(p).exists())
        w.list.setCurrentRow(0); w.toss(); self.assertTrue(f.exists())
        a = np.array(Image.open(f)); a[:40] = 0; Image.fromarray(a).save(f); os.utime(f, (1, 1)); before = w.batch.svg_path(p).read_text()
        w.look_for_edits(); self.wait(); self.assertNotEqual(before, w.batch.svg_path(p).read_text())
        d = w.batch.dir; w.batch.contact_sheet(); w.open_batch(d); self.assertEqual(w.list.count(), 2)
        self.assertIn("two rings", (d / "_contact-sheet.html").read_text(encoding="utf-8"))

    def test_zip_recut_box(self):
        w, z = self.w, Path(self.t.name) / "x.zip"
        with zipfile.ZipFile(z, "w") as q:
            q.writestr("b/001-An image uploaded by Ann on Apr 11, 2026..png", enc(sheet(3))); q.writestr("b/notes.txt", "no"); q.writestr("b/2.png", b"broken")
        w.bring([str(z)]); self.wait(lambda: self.pics and self.pics[0]["pieces"])
        rec = self.pics[0]; self.assertEqual((len(self.pics), len(rec["pieces"]), rec["credit"]), (1, 3, "uploaded by Ann"))
        w.split.setCurrentIndex(2); w.recut(); self.wait(lambda: rec["pieces"])
        self.assertEqual(len(rec["pieces"]), 1); self.assertEqual(len(list((w.batch.dir / "_tossed").glob("*.png"))), 3)
        w.cut_box(QtCore.QRectF(0, 0, .35, 1)); self.wait(lambda: len(rec["pieces"]) == 2)
        self.assertEqual(len({p["file"] for p in rec["pieces"]}), 2)

    def test_folder_and_batch_switch(self):
        w, d = self.w, Path(self.t.name) / "dl"; d.mkdir(); (d / "old.png").write_bytes(enc(sheet(1)))
        w.watch.setInterval(50); w.watch_folder(d); (d / "new.png").write_bytes(enc(sheet(1, 50)))
        self.wait(lambda: self.pics and self.pics[0]["pieces"]); self.assertEqual([r["title"] for r in self.pics], ["new"])
        first = w.batch; w.bring([str(d / "old.png")]); w.open_batch(Path(self.t.name) / "second")
        self.wait(lambda: len(first.d["images"]) == 2 and first.d["images"][1]["pieces"]); self.assertEqual(w.batch.d["images"], [])


if __name__ == "__main__":
    r = unittest.main(verbosity=1, exit=False).result
    sys.stdout.flush(); sys.stderr.flush()
    os._exit(0 if r.wasSuccessful() else 1)
