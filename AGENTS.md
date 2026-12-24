# PRESSURE COOKER POETRY — AGENT ENTRYPOINT

**Read docs/CANON.md first. It is the active product architecture.**

The owner explicitly reopened the former D-42 questionnaire-first architecture on 2026-12-24. The active product is a content-first independent literary publication with a Gutter Professor voice.

- Homepage: stable editorial publication page. No questionnaire, intake, loading interstitial, seeded homepage, personalization or forced onboarding.
- Mission statement is immutable: "Language Builds Worlds. Poetry Rebuilds Them."
- Writing is the priority. Put authored work and real reading links near the front door.
- Preserve content/poems.json and content/essays.json verbatim, including every poem line, essay body, source, citation and credit.
- Preserve existing routes and working tools: /my-two-cents/, /poems/, /essays/, /brain-candy/, /learning/, /about/, /contact/, /lab/cutup/ and /the-eye/.
- Use the restrained independent-press / punk-zine visual direction. Readability wins over novelty.
- Do not invent asset provenance, delete useful assets, add account walls or visitor tracking, or claim unimported sources are available.
- Work from current main on a dedicated branch. Never force-push or restore an archived branch.
- Update docs/CANON.md and the regression checks together when architecture changes.
- Run the build and browser tests. Verify mobile and desktop, real routes, content integrity and the contact form.
- Never claim a commit or PR is live. Verify the actual public URL after deployment.

Historical documents and retired questionnaire code are provenance only, not production instructions.
