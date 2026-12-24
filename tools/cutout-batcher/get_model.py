"""Download the cutting model (224 MB) into models/, check it is the right file, and rewrite it to need less memory.

Needs: pip install onnx==1.24.0   (only for this step)
"""
import hashlib
import urllib.request
from pathlib import Path

import slim_model

URL = "https://github.com/danielgatis/rembg/releases/download/v0.0.0/BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx"
SHA = "5600024376f572a557870a5eb0afb1e5961636bef4e1e22132025467d0f03333"
f = Path(__file__).parent / "models" / "birefnet-general-lite.onnx"
raw = f.with_name("download.onnx")

if not f.exists():
    f.parent.mkdir(exist_ok=True)
    data = urllib.request.urlopen(URL, timeout=600).read()
    if hashlib.sha256(data).hexdigest() != SHA:
        raise SystemExit("The model download doesn't match its checksum. Not saved.")
    raw.write_bytes(data)
    slim_model.slim(str(raw), str(f))
    raw.unlink()
print("model ready:", f)
