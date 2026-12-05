# Implementation of the Fable prototype into `/` (for review, not deployed)

Branch `claude/project-thread-lzpugi`, built on Fable's `claude/project-thread-r5aqeu` @ `4073861` (base `main` @ `0314843`).
Nothing is merged or deployed. Status: **SOURCE CHANGED on a branch only.** Not DEPLOY READY, not PUBLIC SITE VERIFIED.

## Run it

```
python3 site/tools/build.py                                   # runs the D-42 contract, writes site/public (+ front-palette.js)
python3 -m http.server 8765 --directory site/public           # http://127.0.0.1:8765/
node site/tests/mood.cjs                                      # 210 checks + shots/front-*.png (needs playwright)
```

Fixture replays (production has no drawer; a `#world=` link replays any edition):

| Fixture | Link |
|---|---|
| A airy | `http://127.0.0.1:8765/#world=breathe.alone.tide.bone~fx-airy-0001~0` |
| B dense | `http://127.0.0.1:8765/#world=elbow.crowd.slam.press~fx-dense-0002~0` |

Both reproduce Fable's signatures exactly (grammar, title, cutout ids in DOM order, eye position, gutter), checked
side by side against the prototype preview and asserted in `site/tests/mood.cjs`.

## What changed

| Slice | Files |
|---|---|
| 1. Palette at build time | `site/tools/front_palette.py` (roles moved from `tools/make_palette.py`), `site/tools/build.py` writes `/front-palette.js` and refuses any cutout that is not `kept` + `owner-supplied` |
| 2. Front door | `site/landing/mood.js` (Fable's Direction A: prompts, `paramsOf`, seed, the press, both grammars, DoubleSpeak, margin, local persistence, reset), `site/landing/mood.css` (Direction A styles), `site/landing/index.html` |
| 3. Checks | `site/tests/mood.cjs` rewritten for the new journey (port of `check.cjs` plus the old D-42 diversity check) |

Contract names kept as real functions: `const questions=[`, `renderQ`, `renderLoading` (the press, `pressure-transition`),
`renderWorld`, `scoreFamilies`, `chooseArt`, `restore`, `if(!restore())renderQ()`, `data-layout`, `composition-*`.
`architecture_contract.py` and `docs/CANON.md` are unchanged.

## Discrepancies against the preview

1. No prototype drawer and no `?fixture=`; fixtures replay with the `#world=` links above. Direction B is not ported.
2. Share format is `#world=<answers>~<seed>~<rev>` (Fable used `#e=`). Old front-door links (base64 `#world=`) can't be reproduced by the new renderer; they open the saved edition or the questionnaire.
3. Added "Copy the link to this one" (D-42 share). The action row wraps to one more line.
4. Added a quiet row of the five doors in the questionnaire footer, so nobody has to answer to reach them. **Provisional.**
5. Each answer also carries emotional tags and family affinities (CANON step 2). They show in "How your answers set this page". `EMO_BIAS = 0` in `mood.js`, so they do not yet steer the cutouts and the fixtures stay exact. **Pending Brandon.**
6. Fixes: "Hold still" could not be switched off once on (the `no-motion` class stuck); the eye could hang 5 px past the right edge of a field cell; at ≤420px the "do you want to know" scrap overlapped the first line of the lede.
7. DoubleSpeak kicker reads "Brain Candy · a new machine" instead of "prototype machine".
8. `/` no longer loads `cutup/data.js` or `paste-up.js/css` (files kept; `/lab/cutup/` still uses its own).

## Checks actually run (2026-12-05)

- `python3 site/tools/build.py` → D-42 contract PASS; second build byte-identical.
- `node site/tests/mood.cjs` → PASS, 210 checks at 1280, 390 and 320: questionnaire first, Tab/Enter/number keys, the press, both fixture signatures, reload reproducibility, remix, five doors (masthead and body), eye, mic and hold-still present, only palette cutouts, no overflow, DoubleSpeak saves only on click, return margin + welcome, reset, five kinds of bad saved data, markup shown as text, bad links, motion timing, reduced motion, ten-variant diversity, no page errors, no 404s.
- `site.cjs`, `alive.cjs`, `spin-cycle.cjs`, `cutup.cjs`, `cutup-bench.cjs`, `wall.cjs` → all PASS.
- Six extra seeds at 320/390/768/1280: no overflow, no clipped links or text (after fix 6). Viewed 768 and 1280 by eye.
- Fable's own `check.cjs` against the prototype → 137 PASS (reproduction before editing).

## Not checked; needs a human

Safari and Firefox, real touch drag on a phone, the microphone path, screen-reader reading order, and artistic quality across many more seeds.

## Remaining, in order

1. Brandon's calls: the open decisions in `FREEBUFF_HANDOFF.md` (prompts framing, return skips the questionnaire, A over B, the 32-cutout palette, DoubleSpeak name and placement), plus `EMO_BIAS` and the footer doors row.
2. Then a PR from this branch to `main`, CI, merge, Netlify deploy, and public-URL verification (three statuses).
3. Later: move the DoubleSpeak Engine into the arcade (`tools/brain-candy-arcade`) writing the same `pcp-fable-line-v1` record, if Brandon wants it there.
