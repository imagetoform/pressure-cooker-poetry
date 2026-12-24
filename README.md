# Pressure Cooker Poetry

**An independent literary publication and participatory language playground.**

[Open the live site](https://pressurecookerpoetry.com/) · [Canonical architecture](docs/CANON.md) · [Design direction](DESIGN.md) · [Agent instructions](AGENTS.md)

## The publication

Pressure Cooker Poetry puts writing first. The homepage is a stable editorial front door: visitors can read poems and essays, explore Brain Candies, follow the Learning Curve, and find the mission and contact page without completing a questionnaire or waiting for a generated experience.

**Language Builds Worlds. Poetry Rebuilds Them.**

The voice is the Gutter Professor: independent, punk, curious, anti-elitist and intellectually serious without academic gatekeeping. Learning is woven into the writing, sources, language experiments and things worth investigating. No compulsory courses, accounts or visitor profiling.

## Core destinations

- [My Two Cents](https://pressurecookerpoetry.com/my-two-cents/) — the writing hub
- [Poems](https://pressurecookerpoetry.com/poems/) — authored poems
- [Essays](https://pressurecookerpoetry.com/essays/) — arguments with receipts
- [Brain Candies](https://pressurecookerpoetry.com/brain-candy/) — playful language and thinking tools
- [Learning Curve](https://pressurecookerpoetry.com/learning/) — an open-ended path through ideas and resources
- [Mission](https://pressurecookerpoetry.com/about/) and [Contact](https://pressurecookerpoetry.com/contact/)

## Preservation rules

- `content/poems.json` and `content/essays.json` are the source of truth. Preserve all authored words, poem lines, credits, citations and receipts verbatim.
- Keep existing routes and useful tools, including the cut-up lab and Brain Candy.
- Keep the mission statement exactly as written.
- Do not invent asset provenance or claim that unimported reference collections have been ingested.

## Build and verification

Build locally with `python3 site/tools/build.py`. The build runs `site/tests/architecture_contract.py` as a blocker. GitHub Actions runs the deterministic build and browser tests. The production source remains the current `main` branch of this repository and the existing Netlify project.

A source change, a deploy-ready build and a verified public site are three different things. Check the actual public URL after deployment.
