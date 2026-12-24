# PRESSURE COOKER POETRY — CANONICAL ARCHITECTURE
## D-42 REOPENED · CONTENT-FIRST PUBLICATION · 2026-12-24

> OWNER AUTHORIZATION: D-42 is explicitly reopened. The questionnaire-driven, seed-generated homepage is retired. This document replaces the prior D-42 visitor architecture. The previous canon is preserved at docs/history/CANON-D42-questionnaire-retired-2026-11-19.md for provenance only.

## Product direction
Pressure Cooker Poetry is an independent literary publication and participatory intellectual playground. It exists to publish poems, essays, visual work and approachable learning experiments without academic gatekeeping, commercial polish or algorithmic theatre.

The site should help visitors read, discover, think, play with language and return. The owner's priority is writing and timely self-publishing, not maintaining an elaborate design system.

The voice is the Gutter Professor: punk, curious, funny when useful, intellectually serious without credential worship. The site is anti-elitist and anti-gatekeeping. Learning happens through curiosity, essays, experiments, sources and conversation, not a compulsory course funnel.

## The front door
- The homepage is a stable, readable editorial publication page. No questionnaire, mood intake, pressurization interstitial, seeded edition, personalization flow or generated homepage.
- Show the mission statement verbatim: "Language Builds Worlds. Poetry Rebuilds Them."
- Put actual authored work and clear reading links near the top. The visitor should immediately encounter writing, not a product demo.
- Core destinations remain real, visible routes: Writing / My Two Cents (/my-two-cents/), Poems (/poems/), Essays (/essays/), Brain Candies (/brain-candy/), Learning Curve (/learning/), About / Mission (/about/), Contact (/contact/).
- Navigation must be consistent, keyboard accessible, touch accessible, responsive from 320px upward and free of dead links.
- No account wall, visitor profiling, behavioral tracking or forced onboarding.

## Editorial and visual direction
- Content first. Typography, hierarchy, spacing and navigation serve reading.
- Visual language: independent press, punk zine, marginalia, print culture and the Gutter Professor sensibility. Expressive but restrained enough that long-form writing stays comfortable.
- Use a coherent small design system across the homepage and reading pages. Mobile is a deliberate layout, not a shrunken desktop.
- Interactions are optional and subordinate to reading. Do not add motion, sound, personalization or novelty controls unless they materially help the content.
- Do not use generic SaaS/blog templates, filler cards, fabricated copy, invented image provenance or placeholder links.
- Existing approved assets may be reused with provenance intact. Do not silently delete or replace the owner's useful assets. Do not claim unimported Cosmos, Pinterest or Are.na material has been ingested.

## Content preservation
- Preserve content/poems.json and content/essays.json verbatim. Every poem line, essay body, citation, receipt, author credit and source URL remains accessible.
- Preserve existing functional destinations and tools, including Brain Candy, Learning Curve, Contact form, /lab/cutup/, and /the-eye/. They may be redesigned later, but do not remove their content or functionality during the homepage reset.
- Keep the exact mission statement unchanged everywhere it is displayed.
- Historical design and code may remain in the repository for recovery and provenance, but retired questionnaire code must not be loaded by the public homepage.

## Release and safety rules
- One public site: https://pressurecookerpoetry.com, one Netlify project: pressurecookerpoetry, one deployment source: current GitHub main branch of imagetoform/pressure-cooker-poetry.
- Work on a dedicated branch from the current main. Never force-push, overwrite concurrent work or restore an archived branch.
- Update this CANON and the architecture regression checks together whenever the product architecture changes.
- Run the build and CI tests. Verify key routes at 320px and desktop, authored writing integrity, links, contact form, and the exact mission statement.
- After any production deployment report three separate states: SOURCE CHANGED, DEPLOY READY, PUBLIC SITE VERIFIED. A commit or PR is not a live site.
- Preview and test before merging. Do not publish merely because source code has changed.

## Current state and known gaps
This reset changes the front-door architecture first. It does not claim that every interior destination has received a full visual redesign. Brain Candy and other specialist tools may retain their current visual systems until reviewed separately. The existing poem and essay content stores remain the source of truth.
