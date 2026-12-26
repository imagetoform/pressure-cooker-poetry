# Cutout vector library

An SVG of every cutout in `../cutouts/manifest.json`, asked for by Brandon on 2026-12-24, so a cutout can be drawn at
any size. This is a separate library: Only the /lab/collage/ sandbox reads it and nothing in `../cutouts/` was changed.

| | |
|---|---|
| `<batch>/<id>.svg` | Real paths, no embedded image. Same id and pixel size as the image version. |
| `manifest.json` | One record per SVG. Join to `../cutouts/manifest.json` by `id` for labels, tags, traits and source. |

Fields worth knowing:

- `fit`: `clean` means flat inks explain the picture well. `poster` means it had more shading or grain than flat inks can
  carry, so it comes out like a screenprint. For a faithful photo, use the image version.
- `trimmed`: slivers of leftover paper around lettering were removed.
- `inks`: the flat colours, light to dark. `off`: rough share of the picture whose colour is still off.
- `status`: copied from the image library. **`held` cutouts stay off the site here too.**
- `bytes`: uncompressed. Detailed pieces can be heavier than their image version, so check before shipping one.

Vectors add no detail. They are traced from the 720 px web copies; bigger masters would give better traces.

## Rebuild

```sh
apt-get install potrace
pip install -r tools/cutouts/requirements-vector.txt
python3 tools/cutouts/vectorize.py                # only what changed
python3 tools/cutouts/vectorize.py own-lz-113-00  # one cutout
```

If the automatic colours are wrong for a piece, set its inks by eye in `tools/cutouts/vectorize_overrides.json`.
After changing the tracing itself, raise `VERSION` in `vectorize.py` so everything is redone.
