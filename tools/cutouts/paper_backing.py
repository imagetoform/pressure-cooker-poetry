"""Pick the vector cutouts that work inside a torn-paper box, and draw each a ragged paper backing.

    python3 tools/cutouts/paper_backing.py

Writes library/cutouts-vector/paper.json: {id: {"d": outline path, "w", "h", "role"}}.
site/tools/build.py slips the outline under the artwork, so the traced SVGs stay untouched.
Needs the packages in requirements-vector.txt. The site build itself does not.
"""
import json
from pathlib import Path

import cv2
import numpy as np

REPO = Path(__file__).resolve().parents[2]
LIB = REPO / "library/cutouts-vector"
MARGIN = 34  # room round the art for the paper, in cutout pixels
MAX_BYTES = 260_000

# Left out by eye: empty frames with the figure missing, whole posters, scraps of lettering, duplicates.
SKIP = set("""046-01 133-03 142-01 167-01 168-02 168-00 171-02 173-00 183-03 185-03 189-05 194-05 211-00 211-03 212-00
213-00 219-00 225-00 234-00 239-03 241-03 244-04 247-01 254-00 258-00 262-06 262-07 262-08 265-00 269-00 269-05 270-03
274-06 282-00 285-07 285-09 289-00 292-04 195-00 121-00 132-02 064-03 065-00 028-00 032-03 078-09 099-02 126-01
233-00""".split())
EYES = {"043-03", "232-00", "264-01"}
FACES = {"032-05", "034-02", "041-03", "042-05", "072-06", "160-03", "163-02", "220-06", "261-06", "271-05", "277-06",
         "138-03", "048-03", "102-02", "119-04", "205-05"}


def outline(alpha, rng):
    h, w = alpha.shape
    big = cv2.copyMakeBorder(alpha, MARGIN, MARGIN, MARGIN, MARGIN, cv2.BORDER_CONSTANT)
    k = lambda n: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (n, n))
    reach = max(7, int(min(w, h) * 0.035)) | 1
    big = cv2.morphologyEx(big, cv2.MORPH_CLOSE, k(reach * 3 | 1))
    big = cv2.dilate(big, k(min(reach * 2 + 1, MARGIN * 2 - 14)))
    noise = cv2.resize(rng.normal(0, 1, (big.shape[0] // 9 + 1, big.shape[1] // 9 + 1)).astype("float32"),
                       big.shape[::-1], interpolation=cv2.INTER_CUBIC)
    soft = cv2.GaussianBlur(big.astype("float32"), (0, 0), 6) / 255 + noise * 0.13
    edge = ((soft > 0.5) * 255).astype("uint8")
    found, _ = cv2.findContours(edge, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
    parts = []
    for c in found:
        if cv2.contourArea(c) < 500:
            continue
        pts = cv2.approxPolyDP(c, 1.3, True)[:, 0] - MARGIN
        parts.append("M" + "L".join(f"{x} {y}" for x, y in pts) + "Z")
    return "".join(parts)


def main():
    vectors = {v["id"]: v for v in json.loads((LIB / "manifest.json").read_text())}
    out = {}
    for m in json.loads((REPO / "library/cutouts/manifest.json").read_text()):
        v = vectors.get(m["id"])
        short = m["id"].replace("own-lz-", "")
        if (not v or not m["id"].startswith("own-lz-") or not short[:3].isdigit() or short in SKIP or v["status"] != "kept"
                or m.get("kind") == "lettering" or v["fit"] != "clean" or v["bytes"] > MAX_BYTES):
            continue
        alpha = cv2.imread(str(REPO / m["file"]), cv2.IMREAD_UNCHANGED)[..., 3]
        solid = (alpha > 128).astype("uint8")
        h, w = solid.shape
        areas = cv2.connectedComponentsWithStats(solid)[2][1:, 4]
        if solid.mean() > 0.86 or areas.max() / areas.sum() < 0.8 or min(w, h) < 130 or not 0.3 < w / h < 3:
            continue
        rng = np.random.default_rng(int(short.replace("-", "")))
        role = "eye" if short in EYES else "face" if short in FACES else "any"
        out[m["id"]] = {"w": w, "h": h, "role": role, "d": outline(solid * 255, rng)}
    (LIB / "paper.json").write_text("{\n" + ",\n".join(f'"{k}":' + json.dumps(x, separators=(",", ":")) for k, x in out.items()) + "\n}\n")
    print(len(out), "cutouts,", (LIB / "paper.json").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
