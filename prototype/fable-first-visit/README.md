# Fable first-visit prototype (PROVISIONAL, not production)

A working prototype of D-42's first visit. It's art-directed, and you can replay it.
Not built into `site/public`, never deployed. Base: `main` @ `0314843`.

    python3 site/tools/build.py
    python3 prototype/fable-first-visit/serve.py   # http://127.0.0.1:8766/prototype/fable-first-visit/
    node prototype/fable-first-visit/check.cjs     # browser review + screenshots/

- `FREEBUFF_HANDOFF.md`: implementation brief, fixtures, rules, checks, open decisions
- `DIRECTIONS.md`: Direction A (chosen) vs B, and why
- `SOURCE_LEDGER.md`: every reference, what was seen, what's still blocked, and which assets may appear
