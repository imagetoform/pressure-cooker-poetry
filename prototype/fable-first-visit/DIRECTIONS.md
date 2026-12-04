# Two directions, one journey (PROVISIONAL until Brandon picks)

Both directions use the same four prompts, the same parameter mapping, the same seeds and the same cutout palette. Only the art direction differs.

| | **A · Broadside** (chosen, built through the return visit) | **B · Night Tide** (comparison, questionnaire to reveal) |
|---|---|---|
| Ground | Newsprint paper with grain; ink set by the visitor's ink answer | Near-black, always; the ink answer only tints the accents |
| Questionnaire | A huge Anton question beside torn paper **answer slips** (typewriter text, a number key, a tiny diagram of what the choice does). A found-lettering scrap ("do you want to know") is glued on top | One italic IM Fell question at a time, with answers as a ruled roman-numeral list. A pale tide line rises with each answer |
| Transition | "The press": the visitor's own answers slide in as torn slips, then a red PRESSED stamp lands. It lasts 0.95 to 1.9 s depending on the motion answer | "The eyelid": two black lids open onto light, with the seed in the slit |
| Reveal | Two grammars. **Monument** has one enormous cutout, a serif title with air around it and a contents-page index of the doors. **Field** has a ransom-strip title and a dense grid where figures divide the door cards | A centred lowercase serif title. Then a single hero, or a three-column wall of cutouts, with the doors in a sticky band at the bottom |
| Doors | Always in the masthead, plus the index or field in the body | Sticky band, always visible |
| Margin / return | A left margin column that is blank on the first visit and becomes an annotated strip of the visitor's own line | Not built (comparison only) |

## Why A

1. **The torn-strip voice is the most consistent thing in the evidence we can actually see.** All three reference screenshots set language on individually torn paper strips. A turns that into the interface itself (slips, title strips, the margin strip), so the visitor's own words land in the same material as the site's.
2. **The light-archive screenshot shows that one oversized cutout plus air can carry a page.** That gave A a second grammar (monument) that is structurally different from the dense field, rather than the same layout with a new palette (D-42 forbids palette swaps).
3. **Participation needs a surface.** A's margin is a real part of the layout, so a saved line can change the composition visibly. B's dark spine has nowhere for a visitor's line to live without covering the art.
4. **Brandon's cutouts are mostly print-born** (woodcuts, engravings, posters, lettering). They read best on paper. On B's black ground many of them lose their edges (see `screenshots/desktop-06-b-reveal-dense.jpg`).

B is still worth keeping in view. Its single-question rhythm is calmer and more poetic, and the sticky door band is a strong idea that A could borrow for phones.

## What the answers change (A)

| Answer | Parameter | Visible effect |
|---|---|---|
| Room: breathe / between / elbow | `space` 0.15 / 0.5 / 0.9, giving `gutter` 55 / 35 / 12 px | Space between every module. Pushes the grammar toward monument or field |
| Pictures: alone / edges / crowd | `art`, giving the grammar and `count` (1 / 3 / 5-9) | One hero only, hero plus edge pieces, or a field of figures dividing the doors |
| Arrival: tide / slam / flicker | `motion`: transition 1.9 / 0.95 / 1.4 s, plus an entrance keyframe | Drift-in with a 150 ms stagger, a hard snap with 40 ms, or stepped on-off with 90 ms |
| Ink: bone / press / night | `ink` palette (`INKS` in fable.js) | Paper, ink and accent colours. Also picks which heroes are eligible |

Each edition explains this itself under "How your answers set this page".
