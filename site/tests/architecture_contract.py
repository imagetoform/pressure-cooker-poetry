"""Content-first publication architecture gate.
Runs locally and as part of the Netlify build. Protects the new front door,
locked mission statement, authored content stores and real destinations.
"""
from pathlib import Path
import json
import re

REPO = Path(__file__).resolve().parents[2]
SITE = REPO / "site"

def txt(path):
    file = REPO / path
    assert file.is_file(), f"Missing required publication file: {path}"
    return file.read_text(encoding="utf-8")

def require(check, label):
    if not check:
        raise AssertionError("Publication architecture blocked: " + label)

canon = txt("docs/CANON.md")
index = txt("site/landing/index.html")
css = txt("site/landing/home.css")
about = txt("site/landing/about/index.html")
build = txt("site/tools/build.py")
poems = json.loads(txt("content/poems.json"))
essays = json.loads(txt("content/essays.json"))
mission = "Language Builds Worlds. Poetry Rebuilds Them."

require("D-42 REOPENED" in canon and "questionnaire" in canon.lower(), "reopened architecture decision missing")
require(mission in canon and mission in index and mission in about, "locked mission statement changed or missing")
require('id="main"' in index and 'href="/my-two-cents/"' in index, "homepage is not a readable publication front door")
require("home.css" in index and "mood.js" not in index and "mood.css" not in index, "retired questionnaire renderer is still loaded")
require("data-answer" not in index and "pressure-transition" not in index and "show-questions" not in index, "retired intake/pressurization UI returned")
require("Gutter" in index and "Professor" in index, "publication voice missing")
require("First Mark" in index and "/poems/arsonist-01-first-mark/" in index, "authored poem is not featured")
require("Grimoire, Grammar, Glamour" in index and "/essays/grimoire-grammar-glamour/" in index, "authored essay is not featured")
for title, route in [
    ("Writing", "/my-two-cents/"), ("Brain Candies", "/brain-candy/"),
    ("Learning Curve", "/learning/"), ("About", "/about/"), ("Contact", "/contact/"),
    ("Poems", "/poems/"), ("Essays", "/essays/")
]:
    require(route in index, f"homepage destination missing: {title}")
require("@media" in css and "max-width" in css and "prefers-reduced-motion" in css, "responsive/reduced-motion stylesheet missing")
for path in [
    "site/landing/my-two-cents/index.html", "site/landing/brain-candy/index.html",
    "site/landing/contact/index.html", "site/landing/about/index.html",
    "site/landing/learning/index.html", "site/landing/the-eye/index.html",
    "site/landing/lab/cutup/index.html"
]:
    require((REPO / path).is_file(), f"existing destination missing: {path}")
require("architecture_contract" in build, "build must invoke its regression gate")
require(len(poems) > 0 and len(essays) > 0, "authored content stores must not be empty")
require(all(p.get("stanzas") for p in poems), "poem source data missing stanzas")
require(all(e.get("body") and e.get("receipts") is not None for e in essays), "essay source data missing body or receipts")
print(f"Publication architecture: PASS ({len(poems)} poems, {len(essays)} essays, mission, homepage and destinations)")
