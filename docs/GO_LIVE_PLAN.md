# RELEASE PLAN — PRESSURE COOKER POETRY

The active product architecture is in docs/CANON.md. The former D-42 questionnaire-first homepage has been explicitly reopened and retired. Its original canon is preserved under docs/history/.

## Safe release path
1. Work from the current main branch on a dedicated feature branch.
2. Preserve authored content stores and all existing destinations.
3. Run `python3 site/tools/build.py`; the build itself runs the architecture contract.
4. Run the GitHub Actions browser suite. It checks the content-first homepage at mobile and desktop widths, every built route, poem text integrity, essay citations, the contact form, Brain Candy and existing tools.
5. Review the resulting build before merge. A passing CI run is necessary, not a substitute for visual review.
6. Merge only after the owner has reviewed the change and all required checks pass.
7. Confirm the existing Netlify project has deployed the current main commit.
8. Open https://pressurecookerpoetry.com and verify the actual public homepage and key destinations.

## Status reporting
Report these separately:
- SOURCE CHANGED: the repository contains the intended commit.
- DEPLOY READY: build and required checks pass.
- PUBLIC SITE VERIFIED: the production deployment is confirmed and the actual public URL has been inspected.

A branch, pull request, commit, artifact or green check is not proof that the public site changed. Never force-push, overwrite concurrent work or deploy a different Netlify project.
