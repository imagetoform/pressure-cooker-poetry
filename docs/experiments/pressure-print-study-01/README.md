# Pressure Print Study 01

Research-only design-code experiment. It is not part of the site build and does not alter the D-42 visitor journey.

## Composition

The study asks **“Who gets to look?”** through four existing owner-selected cutouts:

| Asset | Family | Source | Status |
|---|---|---|---|
| `own-lz-076-00` | Futurism | [Pinterest pin 1019080221975653249](https://www.pinterest.com/pin/1019080221975653249/) | Kept; owner-supplied; creator/rights not independently verified |
| `own-lz-210-00` | Swiss | [Pinterest pin 1019080221975652975](https://www.pinterest.com/pin/1019080221975652975/) | Kept; owner-supplied; creator/rights not independently verified |
| `own-lz-193-01` | Cyberpunk | [Pinterest pin 1019080221975653013](https://www.pinterest.com/pin/1019080221975653013/) | Kept; owner-supplied; creator attribution in the manifest is not independently verified |
| `own-lz-258-00` | Swiss | [Pinterest pin 1019080221975616280](https://www.pinterest.com/pin/1019080221975616280/) | Kept; owner-supplied; creator/rights not independently verified |

No new images were copied into the repository. The experiment references the existing files in `library/cutouts/owner/`.

## Design constraints

- The cutouts are the actual objects. CSS only controls type, flat ink, responsive placement and contrast.
- No code-drawn paper, tape, labels, stickers, geometric props, gradients, SVG stand-ins or external fonts.
- No remote image loads, external code, scripts, tracking, authored poems or production routes.
- Static by default; reduced-motion preference is respected.
- The page is a review artifact only. It does not change the public site.

## Run the source-first test

From the repository root:

```sh
python3 -m unittest tools.atlas.test_scout_batch
```

## Source-led research references added in this branch

All five records are reference-only and pending Cosmos save. Rights are preserved as notes rather than treated as publication clearance:

- [Joost Schmidt, 1923 Bauhaus exhibition poster](https://bauhauskooperation.de/en/knowledge/the-bauhaus/works/graphic-printshop/poster-for-the-1923-bauhaus-exhibition-in-weimar) — source marks public domain / term expired 2018; verify jurisdiction before reuse.
- [Richard Hamilton, 1956 collage](https://www.dacs.org.uk/artwork/just-what-is-it-that-makes-todays-homes-so-different-so-appealing-1956-34574) — © Richard Hamilton; DACS Images.
- [William Gibson, *Neuromancer* (1984)](https://books.google.com/books/about/Neuromancer.html?id=e4MIYgEACAAJ) — cover artist James Warhola per [first-edition reference](https://www.fedpo.com/BookDetail.php/Neuromancer); copyrighted.
- [Emigre #11 (1989)](https://collections.lacma.org/object/246288) — © Emigre Inc.
- [Apple, “Chic. Not geek.” (1998)](https://www.vintageadarchive.net/archive/apple-imac-chic-not-geek) — © original rights holders; original scan preserved by Mac Mothership.

**Cosmos destination:** [PCP Design Scout](https://www.cosmos.so/brandonrhodes/pcp-design-scout). No element permalink exists until the item is actually saved and verified.

## Owner-source backfill from the Visual Atlas run

The Atlas run on the owner-configured Pinterest, Cosmos and Are.na source registry produced 36 records in an automation branch. Its visual artifact and metadata were retained in this review branch because the scheduled run could not open its own PR (GitHub Actions token lacked pull-request write permission).

The merged review registry contains 41 records: the 36 source-discovery records plus PCP-029–PCP-033. It preserves all owner source clusters and channels as source-only entries. The four owner Cosmos image references are queued as pending saves; their images could not be inspected in this run.

### Enriched owner Are.na references

| Stable source ID | Reference | Visual detail / emotional register |
|---|---|---|
| `ARENA-13731812` | [Boot Boyz Biz — Dress to Read](https://boot-boyz.biz/products/dress-to-read) | Terracotta shirt with an archival photo grid, captions and overprinted fragments; wearable archive, solidarity and playful defiance. |
| `ARENA-18581763` | [Ezhishin — Native North American Typography](https://tdc.org/news/tdc-presents-ezhishin-the-first-ever-conference-on-native-north-american-typography/) | Community-led identity with custom letterforms inspired by Cherokee beadwork and colors referencing beadwork, powwow regalia and ribbon skirts; cultural continuity and self-determination. Study the authorship and process; do not extract motifs as decoration. |
| `ARENA-1947831` | [Mark Fisher — Flatline Constructs](https://www.collectiveinkbooks.com/zer0-books/our-books/flatline-constructs) | 2018 cover photograph of concrete overpasses under restrained white type; industrial unease and techno-Gothic dread. The owner attachment's exact edition is unverified; do not redistribute the PDF. |
| `ARENA-40771651` | [Nico Delort — A Girl Walks Home Alone at Night](https://shop.nicolasdelort.com/products/a-girl-walks-home-alone-at-night-ap) | Oil derricks dominate the night landscape beneath dense crosshatching and sparse white type; patient menace, solitude and industrial dread. The owner-saved article describes Delort's subtractive Claybord scratching process. |

The remaining owner Are.na blocks are retained under their original block IDs even where the title is only an Instagram label or filename: `16683342`, `29700793`, `37994090`, `38548205`, `42796093` and `52363617`. Their visual contents and creators are not inferred from filenames; they remain pending Cosmos save.

### Code research

- **`PCP-CODE-001` — [Halftone Mo](https://github.com/artzdesignmo/halftone-mo):** MIT license verified. Static inspection only; no code executed. `app.js` has no external network calls, but `index.html` contains a remote Pro-validation fetch. Do not run the full app. The procedural sample artworks are excluded; the image-based two-ink halftone renderer is a candidate for isolated review on real owner cutouts.
- [Creative UI Lab](https://github.com/Dhruvit2053/creative-ui-lab), [AE Text Animator](https://github.com/YananLee/ae-text-animator), and [Cinematic Motion Engine](https://github.com/roedyrustam/cinematic-motion-engine): MIT license files verified; static review only, not run.
- [css-doodle](https://github.com/css-doodle/css-doodle): MPL-2.0 verified; retained as a reference but not cleared for implementation under the current PCP design-pass license policy.
- [genart-monorepo](https://github.com/MichaelPaulukonis/genart-monorepo), [react-svg-big-plus-filters-plus-color-transitions](https://github.com/tgiachett/react-svg-big-plus-filters-plus-color-transitions), [Soft-Overcomes-Hard](https://github.com/gi-k-glacier-0705/Soft-Overcomes-Hard), [ledger](https://github.com/kyenzamomin/ledger), [generative-art-p5js](https://github.com/rahmakartika01/generative-art-p5js), and [portfolio-react](https://github.com/syubidin/portfolio-react): license not verified; not run or reused.

All code repositories remain research leads. No scraped code was executed or copied.

## Additional print and title-design references from the owner-saved Gothic article

The same owner-saved Are.na article yielded three more distinct references. All are **reference-only** and pending Cosmos save:

- **PCP-038 — Sonny & Biddy, *The Texas Chain Saw Massacre* 50th-anniversary poster (2024), Pop Art.** A skull, cattle imagery and a small human figure collide in saturated orange, violet and cyan; halftone dots and hard color blocks turn horror into a psychedelic editorial cut-up. Emotional register: grotesque carnival, feverish energy, rebellious spectacle. [Original Mutant listing](https://www.madebymutant.com/merch/474458-sonny-biddy-the-texas-chainsaw-massacre-poster) · [Preview](https://m.itsnicethat.com/original_images/MUTANT_print.png?class=w828).
- **PCP-039 — Murugiah, *The Shining* poster (2025), Surrealism.** A giant typewriter dominates the foreground while the Overlook and an axe loom behind; a spot-UV gloss treatment makes the blood spill tactile. Emotional register: claustrophobic dread, feverish fixation, hallucinatory spectacle. Mutant lists a 24 × 36 inch, 10-color screenprint in an edition of 150. [Original Mutant listing](https://madebymutant.com/products/the-shining-poster-murugiah) · [Preview](https://madebymutant.com/cdn/shop/files/MTNT_MURUGIAH_THESHINING_PRODPAGE.png?v=1761153254).
- **PCP-040 — Teddy Blanks / Chips, *Wuthering Heights* title design (2026), Gothic Revival.** Compressed Gothic lettering is filled with lace texture scanned from a physical bra, layering 1920s silent-film letterforms, 1970s romance-paperback mood and contemporary intimate material. Emotional register: intimate tension, desire, obsessive dark romance. [Original article and process account](https://www.itsnicethat.com/features/gothic-resurrection-the-thing-that-wouldnt-die-graphic-design-illustration-271025) · [Preview](https://m.itsnicethat.com/original_images/Wuthering_Heights_HiRes.jpg?class=w1080).

These are separate source records linked to owner Are.na block `40771651`; they are not new owner uploads. No family rename, split or merge is proposed.
