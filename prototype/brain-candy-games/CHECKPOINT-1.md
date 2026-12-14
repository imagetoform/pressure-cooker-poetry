# Brain Candy as finished games: checkpoint 1 (PROVISIONAL)

Base: main @ 0314843. Prototype only; nothing here touches site/ or production.
Run: `python3 -m http.server 8770 --directory prototype/brain-candy-games/checkpoint-1` then open http://localhost:8770/

## Survey (main, 2026-12-14)
Arcade at /brain-candy/ (React bundle, source tools/brain-candy-arcade): 01 Spin Cycle, 02 S.O.F.T., 03 Bias Factory, 04 Cut-Up Bench, Department Zero File 001; 05 Red-String and 06 Hall of Mirrors are blueprints only.
Shared problem: every machine renders inside one generic `Screen` card (colour header + Play/Reveal/Learn tabs) with form-like buttons. No title screen, no goal line, no HUD, no end card. On a 390px phone the actual toy (elevator, washer) sits below the fold.

## Three directions, one game (S.O.F.T., "fired" chain, floor 4/6)
- A Cabinet: the machine is the screen. Floor dial, elevator doors that close and reopen on each word, brass up button, "pain left" meter, inspection tag with the floor's rule. HUD on top; Play/X-ray/Learn become lights.
- B Paste-up: collage on newsprint. Each softening rule lays a strip of tape (labelled with the rule) over a face from the owner's cutout library; the word is a ransom-note. Past floors are struck-through slips.
- C Pocket toy: one handheld object, one LCD, one big SOFTEN button. Phone-first.

Cutouts used (owner-supplied, library/cutouts/manifest.json): own-lz-254-05 (face, B), own-lz-024-02 (DON'T, B), own-lz-121-01 and own-lz-194-02 (C background). Fonts: the arcade's self-hosted OFL set.

## Checkpoint 2 (2026-12-14): Paste-up chosen; S.O.F.T. full loop
`prototype/brain-candy-games/checkpoint-2/index.html` (vanilla JS; data.js generated verbatim from the arcade's soft.ts).
Loop: Pick (word slips, clock toggle) -> Up (tape strip per rule, ransom word, penthouse stamp) -> Down (5 memos, 15s fuse, keys 1-3; each plain answer tears a strip off) -> X-ray (floors with their rules; memos mush -> plain) -> Learn (who does it protect, spot-it, sources, jar, reset).
Jar in localStorage `pcp-bc-proto-soft-v1`; corrupt data falls back to empty. Faces: own-lz-254-05 (workers/victims), own-lz-002-00 (he lied, we raised prices), title own-lz-251-03.
Checked (Playwright): full playthrough at 1280, 390 and 320 with no page errors and no horizontal overflow; reduced motion on phone runs; clock timeout path; bad storage.
