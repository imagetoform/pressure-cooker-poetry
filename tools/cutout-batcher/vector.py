"""Trace a transparent cutout into a full-vector SVG: real paths, no picture inside.

The ink finding is the same as tools/cutouts/vectorize.py (PR 21), so new cutouts match that library.
The outlines come from vtracer instead of potrace, because vtracer installs on Windows with pip.
"""
import re

import cv2
import numpy as np
import vtracer

MAX_INKS = 10
MERGE = 17             # two inks closer than this (Lab distance) are one ink
MAX_SHADED = 16
SHADED_AT = 0.10       # share of calm pixels that MAX_INKS can't explain before a picture counts as shaded
PAD = 2
SMOOTH = 1.8           # in enlarged pixels: under half a pixel of the picture
HUE = np.float32([1, 1.5, 1.5])   # a difference in hue counts more than one in lightness
SOLID = 200            # alpha above this has trustworthy colour

def lab(rgb):
    return cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype("float32")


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


def up(x, k):
    return cv2.resize(x, None, fx=k, fy=k, interpolation=cv2.INTER_CUBIC)


def outline(mask, turd):
    """SVG path elements for one ink. They inherit their fill from the group around them."""
    h, w = mask.shape
    m = cv2.GaussianBlur(mask.astype("uint8") * 255, (0, 0), SMOOTH) > 127     # calms the pixel wobble
    px = np.full((h, w, 4), 255, "uint8")
    px[m, :3] = 0
    svg = vtracer.Config(clustering="bw", mode="spline", filter_speckle=max(1, round(turd ** .5)), corner_threshold=60,
                         length_threshold=4.0, splice_threshold=45, simplify=1.0, path_precision=0).convert_pixels(px.tobytes(), w, h)
    out = []
    for tag in re.findall(r"<path[^>]*>", svg):
        d = re.search(r'\sd="([^"]*)"', tag)
        t = re.search(r'\stransform="([^"]*)"', tag)
        if d and d.group(1).strip():
            out.append('<path%s d="%s"/>' % (' transform="%s"' % t.group(1) if t else "", d.group(1).strip()))
    return "".join(out)


def trace(rgba, inks=0, trim_paper=False):
    """rgba: H x W x 4 uint8. inks: 0 picks the number of colours itself, otherwise the most colours to use.
    Returns (svg text, info). info["fit"] is "clean" for flat inked art, "poster" for photos and shaded paintings."""
    H, W = rgba.shape[:2]
    a = cv2.copyMakeBorder(np.ascontiguousarray(rgba), PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=(0, 0, 0, 0))
    if not (a[..., 3] > 127).any():
        raise ValueError("nothing to trace: the cutout is empty")
    rgb, solid = bleed(a)
    big = max(W, H)
    k = 6 if big < 400 else 4 if big < 900 else 3 if big < 1500 else 2
    A = up(a[..., 3], k) > 127
    g = lab(rgb)
    C, miss = find_inks(g, solid, inks or MAX_INKS)
    shaded = miss > SHADED_AT
    if shaded and not inks:
        C, _ = find_inks(g, solid, MAX_SHADED)
    near = nearest(g, C)
    if not inks:
        was = lost(g, near, C, solid)
        if was > .0015:                                 # look again, keeping every colour it can
            C2, _ = find_inks(g, solid, MAX_SHADED, careful=True)
            near2 = nearest(g, C2)
            if lost(g, near2, C2, solid) < was * .7:    # only worth the heavier file if it really helps
                C, near = C2, near2
    fill = np.array([np.median(rgb[solid & (near == j)], 0) if (solid & (near == j)).any() else (0, 0, 0)
                     for j in range(len(C))]).round().astype(int)
    soft = cv2.bilateralFilter(rgb, 9, 45, 3) if shaded else cv2.bilateralFilter(rgb, 7, 28, 3) if len(C) > 2 else rgb
    L = nearest(lab(up(soft, k)), C)
    if trim_paper:
        sl = paper_slivers(near, C, solid)
        if sl and len(sl) < len(C) and (np.isin(near, sl) & solid).sum() <= .3 * solid.sum():
            A = A & ~np.isin(L, sl)
    # light first, darkest ink printed last, each layer lying under the ones after it so no gaps can open
    order = [j for j in sorted(range(len(C)), key=lambda j: -int(sum(fill[j]))) if (A & (L == j)).any()]
    turd = k * k * (18 if shaded else 7 if len(C) > 2 else 2) * min(1, big / 400)
    hexs = ["#%02x%02x%02x" % tuple(int(v) for v in fill[j]) for j in order]
    body = "".join('<g fill="%s">%s</g>' % (hexs[q], outline(A & np.isin(L, order[q:]), turd)) for q in range(len(order)))
    svg = ('<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%d %d %d %d"><g transform="scale(%.6g)">%s</g></svg>\n'
           % (W, H, PAD, PAD, W, H, 1 / k, body))
    return svg, {"fit": "poster" if shaded else "clean", "inks": hexs}
