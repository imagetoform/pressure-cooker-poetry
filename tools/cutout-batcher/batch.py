"""One batch on disk.

    <batch>/2612240836-003-wolf-hand__00.png    kept cutouts, transparent. tools/cutouts/owner_import.py reads these
    <batch>/vectors/<same name>.svg
    <batch>/_originals/                         what came in, untouched
    <batch>/_tossed/                            rejects. Nothing is ever deleted
    <batch>/_contact-sheet.html                 every keeper at a glance, with where it came from
    <batch>/batch.json                          the record: source links, settings, what was kept
"""
import hashlib
import html
import json
import os
import re
import time
from pathlib import Path

import numpy as np
from PIL import Image

import cutter


def slug(s, n=28):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:n].strip("-")


def safe_name(s):
    s = re.sub(r'[<>:"/\\|?*\x00-\x1f]', " ", s).strip(" .")[:80]
    return s or time.strftime("loose %Y-%m-%d")


class Batch:
    def __init__(self, folder):
        self.dir = Path(folder)
        f = self.dir / "batch.json"
        if f.exists():
            self.d = json.loads(f.read_text(encoding="utf-8"))
        else:
            self.d = {"name": self.dir.name, "code": time.strftime("%y%m%d%H%M"), "made": time.strftime("%Y-%m-%d %H:%M"), "images": []}
        self.seen = {i["sha"] for i in self.d["images"]}

    def add(self, data, title="", image_url="", page_url="", found_at="", credit="", ext=".png"):
        """Store one incoming picture. Returns its record, or None when this batch already has it."""
        a = cutter.load(data)                           # raises if it isn't a picture
        sha = hashlib.sha256(np.ascontiguousarray(a).tobytes() + str(a.shape).encode()).hexdigest()[:20]
        if sha in self.seen:
            return None
        n = 1 + max([i["n"] for i in self.d["images"]], default=0)
        name = "-".join(x for x in ("%s-%03d" % (self.d["code"], n), slug(title)) if x)
        (self.dir / "_originals").mkdir(parents=True, exist_ok=True)
        f = self.dir / "_originals" / (name + ext)
        f.write_bytes(data)
        rec = {"n": n, "name": name, "sha": sha, "original": f.relative_to(self.dir).as_posix(), "size": [a.shape[1], a.shape[0]], "title": title,
               "image_url": image_url, "page_url": page_url, "found_at": found_at, "credit": credit, "rights": "not checked",
               "added": time.strftime("%Y-%m-%d %H:%M"), "cut": None, "pieces": []}
        self.seen.add(sha)
        self.d["images"].append(rec)
        self.save()
        return rec

    def write_pieces(self, name, arts, start=0):
        """Save cutouts as PNG. Safe to call from a worker thread: it touches no records."""
        out = []
        for i, p in enumerate(arts):
            f = self.dir / ("%s__%02d.png" % (name, start + i))
            Image.fromarray(p).save(f, compress_level=4)
            out.append({"file": f.name, "size": [p.shape[1], p.shape[0]], "palette": cutter.palette(p), "keep": True, "svg": "", "fit": "", "stamp": f.stat().st_mtime})
        return out

    def path(self, piece):
        return self.dir / ("" if piece["keep"] else "_tossed") / piece["file"]

    def svg_path(self, piece):
        return self.dir / ("vectors" if piece["keep"] else "_tossed") / (piece["file"][:-4] + ".svg")

    def set_keep(self, piece, keep):
        if piece["keep"] == keep:
            return
        was = [self.path(piece), self.svg_path(piece)]
        piece["keep"] = keep
        for a, b in zip(was, [self.path(piece), self.svg_path(piece)]):
            if a.exists():
                b.parent.mkdir(exist_ok=True)
                os.replace(a, b)

    def retire(self, rec):
        """Before a recut: the old pieces go to _tossed. Returns the next free piece number, so no name is reused."""
        for p in rec["pieces"]:
            self.set_keep(p, False)
        last = max([int(p["file"][-6:-4]) for p in rec["pieces"]] + [rec.get("last", -1)], default=-1)
        rec["last"], rec["pieces"] = last, []
        return last + 1

    def save(self):
        self.dir.mkdir(parents=True, exist_ok=True)
        t = self.dir / "batch.json.tmp"
        t.write_text(json.dumps(self.d, indent=1, ensure_ascii=False), encoding="utf-8")
        os.replace(t, self.dir / "batch.json")

    def contact_sheet(self):
        e = lambda s: html.escape(str(s), quote=True)
        figs = []
        for r in self.d["images"]:
            for p in r["pieces"]:
                if not p["keep"]:
                    continue
                # the shape of this markup is what owner_import.py --sheet reads
                sw = "".join('<b style="background:%s" title="%s"></b>' % (c, c) for c in p["palette"])
                link = r["page_url"] or r["image_url"]
                who = e(r.get("credit") or "")
                src = '<a href="%s">source</a>' % e(link) if link.startswith("http") else "no source link"
                svg = ' · <a href="vectors/%s">vector (%s)</a>' % (e(p["svg"]), e(p["fit"])) if p["svg"] else ""
                figs.append('<figure><img loading="lazy" src="%s" alt=""><figcaption><strong>%s</strong><p>%s</p><div>%s</div><i>%s</i><span>%s%s%s</span></figcaption></figure>'
                            % (e(p["file"]), e(p["file"]), e(r["title"]), sw, e(self.d["name"]), who + " · " if who else "", src, svg))
        page = """<!doctype html><meta charset="utf-8"><title>%s</title><style>body{font:14px/1.4 system-ui;margin:24px;background:#8d918c;color:#111}
main{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:20px}figure{margin:0}img{width:100%%;height:210px;object-fit:contain}
strong{font-size:11px;word-break:break-all}p{margin:2px 0}b{display:inline-block;width:18px;height:18px}i{display:block;font-size:12px}a{color:#111}</style>
<h1>%s</h1><p>%d cutouts</p><main>%s</main>""" % (e(self.d["name"]), e(self.d["name"]), len(figs), "\n".join(figs))
        f = self.dir / "_contact-sheet.html"
        f.write_text(page, encoding="utf-8")
        return f
