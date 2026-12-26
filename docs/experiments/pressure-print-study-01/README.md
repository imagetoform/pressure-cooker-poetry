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
