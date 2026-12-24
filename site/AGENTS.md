# WEBSITE RULES — CONTENT-FIRST PUBLICATION

Read /docs/CANON.md first and /AGENTS.md second.

The public homepage is site/landing/index.html with its editorial styles in site/landing/home.css. It is a stable content-first publication page. Do not load mood.js, mood.css, seeded homepage scripts, questionnaires or the retired pressurization flow.

Build: python3 site/tools/build.py -> site/public. The build invokes site/tests/architecture_contract.py. Do not bypass it.

Content:
- content/poems.json and content/essays.json remain verbatim source data.
- Existing poems, essays, citations, receipts and credits must continue to render exactly as authored.
- Preserve the My Two Cents, Brain Candy, Learning Curve, About, Contact, cut-up lab and eye routes.
- Keep the Netlify contact form and its thank-you route functional.
- Keep the mission statement exactly: "Language Builds Worlds. Poetry Rebuilds Them."

Design for comfortable reading, keyboard/touch access, 320px minimum width, and mobile-first responsive layout. Do not add account walls, tracking or forced onboarding. Do not invent asset rights or provenance.

Run the deterministic build and all browser tests. The homepage and all public destinations must be checked at mobile and desktop widths. Verify the actual public URL after deployment.
