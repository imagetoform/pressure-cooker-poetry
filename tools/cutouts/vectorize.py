#!/usr/bin/env python3
"""Trace every cutout in library/cutouts/manifest.json into a full-vector SVG, kept in its own library.

    apt-get install potrace && pip install -r tools/cutouts/requirements-vector.txt
    python3 tools/cutouts/vectorize.py                 # all cutouts whose source or settings changed
    python3 tools/cutouts/vectorize.py own-lz-113-00   # just these (always redone)

What it writes
  library/cutouts-vector/<batch>/<id>.svg   real paths only, no embedded image, viewBox = the image's pixel size
  library/cutouts-vector/manifest.json      one record per SVG, joined to library/cutouts/manifest.json by id

It never touches library/cutouts/. The site build does not read this folder.

How it traces
  Like a screenprint. It finds up to MAX_INKS flat colours in the calm parts of the picture (never in its blurry
  edges), then runs potrace once per colour on an enlarged copy, stacked light to dark so no gaps can open.
  Photos and shaded paintings get up to MAX_SHADED inks and come out as posters: `fit` is "poster" for those,
  "clean" for the rest. In lettering, slivers of leftover paper around the letters are trimmed off (`trimmed`).
OVERRIDES holds decisions made by eye. They beat the automatic choice.
"""
import hashlib, json, re, subprocess, sys
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

REPO = Path(__file__).resolve().parents[2]
SRC = REPO / "library/cutouts/manifest.json"
OUT = REPO / "library/cutouts-vector"
VERSION = 1            # raise it when the tracing changes, so every file is redone
MAX_INKS = 10
MERGE = 17             # two inks closer than this (Lab distance) are one ink
MAX_SHADED = 16
SHADED_AT = 0.10       # share of calm pixels that MAX_INKS can't explain before a picture counts as shaded
PAD = 2
SMOOTH = 1.8           # in enlarged pixels: under half a pixel of the picture
HUE = np.float32([1, 1.5, 1.5])   # a difference in hue counts more than one in lightness
SOLID = 200            # alpha above this has trustworthy colour

# id -> {"inks": "hex hex ..."} | {"max": n} | {"keep_paper": true}
OVERRIDES = json.loads((Path(__file__).with_name("vectorize_overrides.json")).read_text(encoding="utf-8"))


def lab(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype("float32")


def hexes(s):
    return np.uint8([[int(c[j:j + 2], 16) for j in (0, 2, 4)] for c in s.split()])


def bleed(a):
    """Push solid colours outward, so half-transparent edge pixels don't tint the cut."""
    solid = a[..., 3] > SOLID
    if not solid.any():
        solid = a[..., 3] >= a[..., 3].max()
    _, lb = cv2.distanceTransformWithLabels((~solid).astype("uint8"), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(solid)
    m = np.zeros((lb.max() + 1, 3), "uint8")
    m[lb[ys, xs]] = a[ys, xs, :3]
    return m[lb], solid


def find_inks(g, solid, most, careful=False):
    """Flat colours of the picture as Lab centres, and the share of flat pixels they don't explain."""
    k = np.ones((3, 3), "uint8")
    L = g[..., 0]
    hi, lo = cv2.dilate(L, k), cv2.erode(L, k)
    # flat = calm neighbourhood, or the crest/valley of a thin line (hatching has no calm pixels at all)
    flat = solid & ((hi - lo < 14) | (L >= hi - 1) | (L <= lo + 1))
    px = g[flat] if flat.sum() > 50 else g[solid]
    px = px[np.random.default_rng(1).permutation(len(px))[:30000]]
    _, inv, n = np.unique((px // 12).astype(int), axis=0, return_inverse=True, return_counts=True)
    p = (n ** -.5)[inv.ravel()]                       # flatten the histogram: a small strong colour earns its ink
    s = px[np.random.default_rng(2).choice(len(px), 12000, p=p / p.sum())]
    cv2.setRNGSeed(3)
    _, _, C = cv2.kmeans(s, min(most + 5, len(s)), None, (3, 25, .5), 2, cv2.KMEANS_PP_CENTERS)
    def near(C):
        d = np.sqrt(((px[:, None] - C[None]) ** 2).sum(2))
        return d.argmin(1), d.min(1)
    while len(C) > 1:                                 # merge look-alikes, then drop the least useful
        j, _ = near(C)
        w = np.bincount(j, minlength=len(C)) / len(px)
        D = np.sqrt((((C[:, None] - C[None]) * HUE) ** 2).sum(2)) + np.eye(len(C)) * 1e6
        a, b = np.unravel_index(D.argmin(), D.shape)
        if D[a, b] < MERGE:
            C[a] = (C[a] * (w[a] + 1e-6) + C[b] * (w[b] + 1e-6)) / (w[a] + w[b] + 2e-6)
            C = np.delete(C, b, 0)
            continue
        weak = w * np.minimum(D.min(1), 90) / 60      # a rare colour stays only if it is far from the others
        if weak.min() < (.0006 if careful else .004) or len(C) > most:
            C = np.delete(C, weak.argmin(), 0)
            continue
        if not careful and len(C) > 2:                                # a thin ink halfway between two others is only a blurry edge
            jm = nearest(g, C); gone = None
            for i in np.argsort(w):
                m = ((jm == i) & solid).astype("uint8")
                if m.sum() and cv2.morphologyEx(m, cv2.MORPH_OPEN, k).sum() > .15 * m.sum():
                    continue
                O = np.delete(C, i, 0)
                if min(off_line(C[i], O[x], O[y]) for x in range(len(O)) for y in range(x)) < 9:
                    gone = i
                    break
            if gone is not None:
                C = np.delete(C, gone, 0)
                continue
        break
    return C, float((near(C)[1] > 15).mean())


def off_line(c, a, b):
    """Distance from colour c to the blend a..b, not counting its two ends."""
    t = float(np.dot(c - a, b - a) / max(np.dot(b - a, b - a), 1e-6))
    return float(np.linalg.norm(c - (a + t * (b - a)))) if .05 < t < .95 else 1e6


def nearest(g, C):
    """Nearest ink for every pixel of a Lab picture, through a 64-step lookup table."""
    ax = np.arange(64, dtype="float32") * 4 + 2
    t = np.stack(np.meshgrid(ax, ax, ax, indexing="ij"), -1).reshape(-1, 3)
    t = np.stack([((t - c) ** 2).sum(1) for c in C]).argmin(0).astype("uint8").reshape(64, 64, 64)
    q = g.astype("uint8") >> 2
    return t[q[..., 0], q[..., 1], q[..., 2]]


def paper_slivers(near, C, solid):
    """Which inks are only thin light slivers along the cut: paper the first cut left behind."""
    k5 = np.ones((5, 5), "uint8")
    inside = cv2.distanceTransform(solid.astype("uint8"), cv2.DIST_L2, 5)
    dark = min(c[0] for c in C)
    out = []
    for j, c in enumerate(C):
        m = (near == j) & solid
        if c[0] > dark + 70 and abs(c[1] - 128) < 14 and abs(c[2] - 128) < 18 and m.any() \
                and cv2.morphologyEx(m.astype("uint8"), cv2.MORPH_OPEN, k5).sum() < .35 * m.sum() and (inside[m] < 4).mean() > .7:
            out.append(j)
    return out


def lost(g, near, C, solid):
    """Share of the picture that, seen from a little distance, the inks get plainly wrong: a hue (a red mouth gone
    brown) or a tone (small print gone from a page)."""
    w = cv2.blur(solid.astype("float32"), (7, 7)) + 1e-6
    soft = lambda x: cv2.blur(x * solid[..., None].astype("float32"), (7, 7)) / w[..., None]
    d = soft(g) - soft(C[near].astype("float32"))
    hue, tone = np.hypot(d[..., 1], d[..., 2]) > 14, np.abs(d[..., 0]) > 34
    return float(hue[solid].mean() + tone[solid].mean() / 5)        # hatching always shifts a little in tone


def potrace(mask, k, turd, u):
    h, w = mask.shape
    mask = cv2.GaussianBlur(mask.astype("uint8") * 255, (0, 0), SMOOTH) > 127   # calms the pixel wobble, halves the file
    pbm = b"P4\n%d %d\n" % (w, h) + np.packbits(mask, axis=1).tobytes()
    s = subprocess.run(["potrace", "-s", "--flat", "-t", str(round(turd)), "-a", "1", "-O", "1", "-u", str(u), "-o", "-", "-"],
                       input=pbm, capture_output=True, check=True).stdout.decode()
    d = " ".join(re.findall(r'\sd="([^"]*)"', s)).replace("\n", " ")
    return d, 'translate(0 %g) scale(%.5g %.5g)' % (h / k, 1 / k / u, -1 / k / u)


def up(x, k):
    return cv2.resize(x, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)


def trace(rec):
    cv2.setNumThreads(1)
    o = OVERRIDES.get(rec["id"], {})
    a = np.array(Image.open(REPO / rec["file"]).convert("RGBA"))
    H, W = a.shape[:2]
    a = cv2.copyMakeBorder(a, PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
    rgb, solid = bleed(a)
    k = 6 if max(W, H) < 400 else 4
    A = up(a[..., 3], k) > 127
    g = lab(rgb)
    if "inks" in o:
        fill = hexes(o["inks"]); C = lab(fill[None])[0]; miss = 0.0; fill = fill.astype(int)
    else:
        C, miss = find_inks(g, solid, o.get("max", MAX_INKS)); fill = None
    shaded = miss > SHADED_AT
    if shaded and "max" not in o:
        C, _ = find_inks(g, solid, MAX_SHADED)
    head = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%d %d %d %d">' % (W, H, PAD, PAD, W, H)
    near = nearest(g, C)
    was = lost(g, near, C, solid) if fill is None else 0
    if was > .0015:                                                 # look again, keeping every colour it can
        C2, _ = find_inks(g, solid, MAX_SHADED, careful=True)
        near2 = nearest(g, C2)
        if lost(g, near2, C2, solid) < was * .7:                    # only worth the heavier file if it really helps
            C, near = C2, near2
    if fill is None:
        fill = np.array([np.median(rgb[solid & (near == j)], 0) if (solid & (near == j)).any() else (0, 0, 0)
                         for j in range(len(C))]).round().astype(int)
    big = up(cv2.bilateralFilter(rgb, 9, 45, 3) if shaded else cv2.bilateralFilter(rgb, 7, 28, 3) if len(C) > 2 else rgb, k)
    L = nearest(lab(big), C)
    slivers = paper_slivers(near, C, solid) if rec["kind"] == "lettering" and not o.get("keep_paper") else []
    if len(slivers) == len(C) or (np.isin(near, slivers) & solid).sum() > .3 * solid.sum():
        slivers = []                                                # that much "paper" is really the letters
    if slivers:
        A = A & ~np.isin(L, slivers)
    order = [j for j in sorted(range(len(C)), key=lambda j: -int(sum(fill[j]))) if (A & (L == j)).any()]
    turd = k * k * (18 if shaded else 7 if len(C) > 2 else 2) * min(1, max(W, H) / 400)   # specks smaller than this many image pixels go
    body = "".join('<path fill="#%02x%02x%02x" transform="%s" d="%s"/>' % (*[int(v) for v in fill[j]], t, d)
                   for q, j in enumerate(order) for d, t in [potrace(A & np.isin(L, order[q:]), k, turd, 2 if len(C) > 2 else 3)] if d)
    inks = ["#%02x%02x%02x" % tuple(int(v) for v in fill[j]) for j in order]
    batch = Path(rec["file"]).parent.name
    f = OUT / batch / (rec["id"] + ".svg")
    f.parent.mkdir(parents=True, exist_ok=True)
    f.write_text(head + body + "</svg>\n", encoding="utf-8")
    return {"id": rec["id"], "file": f.relative_to(REPO).as_posix(), "from": rec["file"], "from_sha": sha(rec),
            "fit": "poster" if shaded else "clean", "trimmed": bool(slivers), "inks": inks, "unexplained": round(miss, 3), "bytes": f.stat().st_size,
            "off": round(lost(g, near, C, solid), 4), "by_eye": bool(o), "size": [W, H], "status": rec["status"], "v": VERSION}


def sha(rec):
    o = json.dumps(OVERRIDES.get(rec["id"], {}), sort_keys=True).encode()
    return hashlib.sha256((REPO / rec["file"]).read_bytes() + o).hexdigest()[:16]


def main():
    recs = json.loads(SRC.read_text(encoding="utf-8"))
    mf = OUT / "manifest.json"
    old = {m["id"]: m for m in json.loads(mf.read_text(encoding="utf-8"))} if mf.exists() else {}
    want = set(sys.argv[1:])
    if want - {r["id"] for r in recs}:
        raise SystemExit("not in the cutout manifest: " + ", ".join(sorted(want - {r["id"] for r in recs})))
    fresh = lambda r: (m := old.get(r["id"])) and m["v"] == VERSION and m["from_sha"] == sha(r) and (REPO / m["file"]).exists()
    todo = [r for r in recs if (r["id"] in want if want else not fresh(r))]
    with Pool() as p:
        for m in p.imap_unordered(trace, todo, chunksize=4):
            old[m["id"]] = m
    out = [dict(old[r["id"]], status=r["status"]) for r in recs if r["id"] in old]
    OUT.mkdir(exist_ok=True)
    mf.write_text("[\n" + ",\n".join(json.dumps(m, ensure_ascii=False) for m in out) + "\n]\n", encoding="utf-8")
    print("traced %d, library now %d (%d clean, %d poster), %.1f MB" % (len(todo), len(out),
          sum(m["fit"] == "clean" for m in out), sum(m["fit"] == "poster" for m in out), sum(m["bytes"] for m in out) / 1e6))


if __name__ == "__main__":
    main()
