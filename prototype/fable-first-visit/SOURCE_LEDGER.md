# Source ledger: Fable first-visit prototype

Checked 2026-12-04 from the hosted workspace. Base: `main` at `0314843`.
"On the page" means the asset is rendered inside the prototype. Everything else is look-only evidence.

## 1. Supplied boards and links (library/atlas/sources.json)

| Source | URL / path | Access result | What I could observe | How it changed the prototype | Reuse status |
|---|---|---|---|---|---|
| Cosmos / Website Design Inspo | https://www.cosmos.so/brandonrhodes/website-design-inspo | **Blocked.** Proxy refuses cosmos.so; WebFetch returns only the header (title, 6 followers), no images | Nothing beyond the collection title | None. **Pending:** needs a browser on Brandon's machine or an export | reference_only |
| Cosmos / Design Inspo | https://www.cosmos.so/brandonrhodes/design-inspo | **Blocked** (same) | Nothing | None. Pending | reference_only |
| Cosmos / PCP Backgrounds | https://www.cosmos.so/brandonrhodes/pcp-backgrounds | **Blocked** (same) | Nothing | None. Pending. The paper grain is our own SVG turbulence, not taken from this board | reference_only |
| Cosmos images 1-4 | cdn.cosmos.so/f14af0fc…, 01a1d77a…, 01a16c65…, 01a0e87c… | **Blocked** (proxy 403; WebFetch server error) | Nothing | None. Pending | reference_only |
| Cosmos image 5 | (URL never fully recorded) | Not fetchable: incomplete link in the atlas | Nothing | None. Needs the full link from Brandon | reference_only |
| Pinterest board A | https://pin.it/2bCrj2p1a | **Blocked** (proxy 403; robots.txt unreachable) | Nothing | None. Pending | reference_only |
| Pinterest board B | https://pin.it/623VzIX0f | **Blocked** (same) | Nothing | None. Pending | reference_only |
| Pinterest link C | https://pin.it/6J8xlIxQH | **Blocked** (same) | Nothing | None. Pending | reference_only |
| Are.na / PCP Design | https://www.are.na/brandon-rhodes/pcp-design | **Partial.** Page shell loads; blocks render by JavaScript and the API refused | Title only; description is placeholder text | None. Pending | reference_only |
| Are.na / Graphic Soup (Mishka) | https://www.are.na/mishka-online/graphic-soup-4chbywtwtfo | **Partial** (same) | Title only | None. Pending | reference_only |
| Met Open Access, LoC Free to Use, NYPL | museum/archive links in sources.json | Not opened: no item was chosen, and no item may be used without checking its own rights | — | None | verify_individual_item |
| GitHub queries (4) | creative coding / collage / SVG / kinetic type | Not run: they are search queries, not references | — | None | verify_before_reuse |

**Gap to close:** every Cosmos, Pinterest and Are.na board Brandon supplied is still unseen by this prototype. The direction choice below rests on the three repo screenshots and on Brandon's own cutouts. Once the boards can be opened (a browser on Brandon's machine, or an export into `docs/intake/`), re-check the composition, type and motion choices against them. I didn't fill the gap with guesses about what those boards contain.

## 2. Repo screenshots (docs/design/reference/, approved 2026-11-19 as a quality bar, not a template)

| File | What I observed | How it changed the prototype | Reuse |
|---|---|---|---|
| `cutup-db-collage-hero.png` | Words set one by one on **individually torn paper strips** (serif and typewriter), sitting over halftone photo cutouts. Hot pink, orange and violet colour blocks have torn edges. A large halftone eye and mouth anchor the corners | The field title is set as torn strips, alternating cream and the accent colour. The answer slips and transition slips are torn paper with typewriter text (Special Elite). The eye is a real cutout, not a glyph | Look only. Nothing copied |
| `cutup-db-light-archive.png` | A quiet layout: a big serif headline, generous whitespace, and **one oversized halftone eye** bleeding off the right edge. Lowercase typewriter strips sit on lavender torn paper | This is the source for the **monument grammar**: one enormous cutout that bleeds off the edge, a serif title with lots of air, and a contents list instead of cards | Look only |
| `cutup-db-dark-grid.png` | A dark ground with a ransom-note title on yellow and pink strips. Cards are torn images with strips on top, plus a checkerboard scrap | Informed Direction B's dark ground, and the night ink's acid-plus-pink accents. I rejected the card grid itself (D-42 forbids a fixed card grid) | Look only |

## 3. Cutouts on the page (owner-supplied, from `library/cutouts/manifest.json`)

Only these 32 records can render. `tools/make_palette.py` copies them out of the manifest and stops if a record isn't `status: kept` and `rights: owner-supplied`. The manifest says each was "reviewed and accepted by Brandon" (2026-11-23 / 2026-11-28).

**Provenance flag (please confirm):** each record also carries a `pinterest_pin` id, so these cutouts were cut from images found on Pinterest. "Owner-supplied" records that Brandon cut and accepted them. It does not prove the original artists' rights. I removed `own-lz-097-04` (labelled as a painting by a named living artist) to be safe. Before anything goes public, Brandon should confirm he is comfortable with the rest.

| Role | IDs | Why these |
|---|---|---|
| Hero (monument, exactly one shown) | own-lz-277-05, 098-01, 096-00, 159-00, 113-00, 202-10, 064-05 | Line engravings and woodcuts hold up at full page height. Each one is tagged with the inks it suits, so one hero always sits right on its paper |
| Crowd (field dividers) | own-lz-240-00, 285-05, 236-01, 194-06, 102-01, 182-02, 003-02, 114-00, 065-00, 128-00, 147-02 | Strong silhouettes that can stand shoulder to shoulder and split the doors. Political pieces ("They got money for war…", "The power of the people…") match the site's aim-up satire |
| Found lettering | own-lz-245-09 "do you want to know", 258-03 "MA-NIF-ESTO", 234-01 "No Masters.", 219-02 "DO NOT PANIC", 262-01 "SILENCE IS DEATH", 224-03 "YOURSELF?", 245-03 "do you want to be", 211-01 "REVOLUTION", 051-02 "Nothing" | Door headers and scraps. Fixed pairings: Brain Candies gets "do you want to know" and Mission Statement gets "MA-NIF-ESTO" (**provisional**) |
| Hidden eye | own-lz-043-02, 043-03, 255-04, 264-01, 297-00 | Real eye cutouts. The seed picks one and places it; every one links to `/the-eye/` |

## 4. Other material reused verbatim

| Material | Source | Use |
|---|---|---|
| Mission text | `site/landing/about/index.html`, first two paragraphs | Shown verbatim and linked to `/about/`. **Flag:** `/about/` is the only mission source in the repo. There is no separate canonical mission document |
| DoubleSpeak phrases and floor rules | `tools/brain-candy-arcade/src/data/soft.ts` (S.O.F.T.), 5 of its chains | Copied verbatim, so the prototype machine makes no new claims |
| Edition titles | `site/landing/mood.js` `combos` | Reused, so no new author prose enters the front door |
| Fonts | `site/landing/brain-candy/fonts/` (Anton, Archivo, IM Fell English, Space Mono, Special Elite; SIL OFL 1.1) | All type. Self-hosted, no CDN |
