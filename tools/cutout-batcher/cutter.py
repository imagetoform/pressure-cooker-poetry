"""Turn one picture into one or more transparent cutouts."""
import io
import sys
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageCms, ImageOps

MODEL = "birefnet-general-lite.onnx"      # BiRefNet swin-tiny, MIT licence, runs on the processor
MAX_SIDE = 6000
Image.MAX_IMAGE_PIXELS = 200_000_000


def here():
    return Path(getattr(sys, "_MEIPASS", Path(__file__).parent))


def load(src):
    """Path or bytes to an RGBA array, the right way up and in sRGB."""
    im = Image.open(io.BytesIO(src) if isinstance(src, (bytes, bytearray)) else src)
    icc = im.info.get("icc_profile")
    im = ImageOps.exif_transpose(im)
    if icc and im.mode in ("RGB", "RGBA", "CMYK", "L"):
        try:
            alpha = im.getchannel("A") if im.mode == "RGBA" else None
            base = im.convert("RGB") if im.mode == "RGBA" else im
            im = ImageCms.profileToProfile(base, ImageCms.ImageCmsProfile(io.BytesIO(icc)), ImageCms.createProfile("sRGB"), outputMode="RGB")
            if alpha is not None:
                im.putalpha(alpha)
        except (ImageCms.PyCMSError, OSError):
            pass                                        # a broken profile: use the plain colours
    im = im.convert("RGBA")
    if max(im.size) > MAX_SIDE:
        im.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return np.array(im)


# ---- three ways to find the subject -------------------------------------------------------------------

def border_colour(rgb):
    """The paper colour if the picture's border is one flat colour, else None."""
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype("float32")
    b = max(2, min(rgb.shape[:2]) // 100)
    edge = np.concatenate([g[:b].reshape(-1, 3), g[-b:].reshape(-1, 3), g[:, :b].reshape(-1, 3), g[:, -b:].reshape(-1, 3)])
    c = np.median(edge, 0)
    return c if (np.linalg.norm(edge - c, axis=1) < 14).mean() > .85 else None


def paper_alpha(rgb, holes=False, paper=None):
    """Remove flat paper that touches the border. holes=True also removes paper closed in by the art (inside an O)."""
    g = cv2.cvtColor(rgb, cv2.COLOR_RGB2LAB).astype("float32")
    if paper is None:
        paper = border_colour(rgb)
    if paper is None:                                   # asked for on a busy picture: take the commonest border colour
        edge = np.concatenate([g[0], g[-1], g[:, 0], g[:, -1]])
        paper = np.median(edge, 0)
    d = np.linalg.norm(g - paper, axis=2)
    bg = (cv2.GaussianBlur(d, (0, 0), .8) < 18).astype("uint8")
    n, lb, st, _ = cv2.connectedComponentsWithStats(bg, connectivity=4)
    touch = np.unique(np.concatenate([lb[0], lb[-1], lb[:, 0], lb[:, -1]]))
    keep = np.zeros(n, bool)
    keep[touch] = True
    if holes:
        keep |= st[:, cv2.CC_STAT_AREA] > max(12, bg.size * .00002)
    keep[0] = False
    out = keep[lb]
    # soft edge: pixels next to the paper are part paper, in proportion to how close they are to its colour
    near = cv2.dilate(out.astype("uint8"), np.ones((3, 3), "uint8"), iterations=2).astype(bool) & ~out
    a = np.where(out, 0, 1).astype("float32")
    a[near] = np.clip((d[near] - 8) / 45, 0, 1)
    return a


def guided(grey, a, r, eps=1e-3):
    """Pull a soft enlarged matte onto the real edges of the full-size picture."""
    box = lambda x: cv2.boxFilter(x, -1, (2 * r + 1, 2 * r + 1))
    mi, ma = box(grey), box(a)
    k = (box(grey * a) - mi * ma) / (box(grey * grey) - mi * mi + eps)
    return np.clip(box(k) * grey + box(ma - k * mi), 0, 1)


class Subject:
    """The AI cutter. Loads on first use, because loading takes a few seconds."""
    def __init__(self, path=None):
        self.path, self.s = Path(path or here() / "models" / MODEL), None

    def alpha(self, rgb):
        if self.s is None:
            import onnxruntime as ort
            if not self.path.exists():
                raise FileNotFoundError("The cutting model is missing: %s" % self.path)
            o = ort.SessionOptions()
            o.enable_cpu_mem_arena = False              # give memory back between pictures (about 2 GB at the peak)
            self.s = ort.InferenceSession(str(self.path), o, providers=["CPUExecutionProvider"])
        x = cv2.resize(rgb, (1024, 1024), interpolation=cv2.INTER_AREA).astype("float32") / 255
        x = ((x - np.float32([.485, .456, .406])) / np.float32([.229, .224, .225])).transpose(2, 0, 1)[None]
        y = self.s.run(None, {self.s.get_inputs()[0].name: x})[0][0, 0].astype("float32")
        y = 1 / (1 + np.exp(-np.clip(y, -30, 30)))
        h, w = rgb.shape[:2]
        a = cv2.resize(y, (w, h), interpolation=cv2.INTER_LINEAR)
        scale = max(w, h) / 1024
        if scale > 1.2:
            a = guided(cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY).astype("float32") / 255, a, max(2, round(2 * scale)))
        return np.clip((a - .08) / .84, 0, 1)


def usable(a):
    return .004 < float((a > .5).mean()) < .985


def cut(rgba, how="auto", holes=False, subject=None):
    """how: auto | subject | paper | whole. Returns (RGBA picture, the way it was really cut)."""
    rgb, a0 = rgba[..., :3], rgba[..., 3]
    done = None
    if how == "whole":
        a, done = a0.astype("float32") / 255, "whole"
    elif how == "auto" and (a0 < 10).mean() > .03:
        a, done = a0.astype("float32") / 255, "already transparent"
    if done is None:
        if (a0 < 255).any():                            # flatten onto white before looking for a subject
            f = a0[..., None].astype("float32") / 255
            rgb = (rgb * f + 255 * (1 - f)).astype("uint8")
        paper = border_colour(rgb) if how == "auto" else None
        if how == "paper" or paper is not None:
            a, done = paper_alpha(rgb, holes, paper), "paper"
        if how == "subject" or (how == "auto" and (done is None or not usable(a))):
            a, done = subject.alpha(rgb), "subject"
    a8 = (a * 255).round().astype("uint8")
    return np.dstack([clean_colour(rgb, a8), a8]), done


def clean_colour(rgb, a8):
    """Give half-transparent edge pixels the colour of the art beside them, so no halo of old background shows."""
    solid = a8 > 235
    if not solid.any() or solid.all():
        return rgb
    dist, lb = cv2.distanceTransformWithLabels((~solid).astype("uint8"), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    ys, xs = np.where(solid)
    m = np.zeros((lb.max() + 1, 3), "uint8")
    m[lb[ys, xs]] = rgb[ys, xs]
    out = np.where((dist < 6)[..., None], m[lb], rgb)
    out[a8 == 0] = 0
    return out


def pieces(rgba, split=True, join=.012):
    """Trim, and with split=True give each separate thing its own cutout, in reading order."""
    a = rgba[..., 3]
    mask = (a > 40).astype("uint8")
    if not mask.any():
        return []
    H, W = mask.shape
    join = max(3, round(max(H, W) * join))              # bits closer than this belong together
    lb = np.where(mask, 1, 0).astype("int32")
    keep = [1]
    if split:
        small = 4 if max(H, W) > 1600 else 1            # find the groups on a small copy, it's much faster
        m = cv2.resize(mask, (max(1, W // small), max(1, H // small)), interpolation=cv2.INTER_AREA) if small > 1 else mask
        r = max(1, join // (2 * small))
        grown = cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1)))
        n, l2 = cv2.connectedComponents(grown)
        lb = cv2.resize(l2.astype("float32"), (W, H), interpolation=cv2.INTER_NEAREST).astype("int32") * mask
        size = np.bincount(lb.ravel(), minlength=n)
        size[0] = 0
        keep = [i for i in range(1, n) if size[i] > max(150, size.max() * .02, mask.size * .0006)] or [int(size.argmax())]
    found = []
    for i in keep:
        ys, xs = np.where(lb == i)
        y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        p = rgba[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2].copy()
        if len(keep) > 1 or split:
            mine = cv2.dilate((lb[max(0, y0 - 2):y1 + 2, max(0, x0 - 2):x1 + 2] == i).astype("uint8"), np.ones((5, 5), "uint8"))
            p[mine == 0] = 0
        found.append((y0, y1, x0, p))
    rows = []
    for f in sorted(found, key=lambda f: (f[0] + f[1]) / 2):
        mid = (f[0] + f[1]) / 2
        if rows and rows[-1][0][0] <= mid <= rows[-1][0][1]:
            rows[-1].append(f)
        else:
            rows.append([f])
    return [f[3] for r in rows for f in sorted(r, key=lambda f: f[2])]


def palette(rgba, n=5):
    px = rgba[..., :3][rgba[..., 3] > 160]
    if len(px) == 0:
        return ["#000000"]
    px = px[:: max(1, len(px) // 9000)]
    q = Image.fromarray(px[None]).quantize(colors=n, method=Image.Quantize.MEDIANCUT)
    pal = q.getpalette()
    return ["#%02x%02x%02x" % tuple(pal[i * 3:i * 3 + 3]) for _, i in sorted(q.getcolors(), reverse=True)]
