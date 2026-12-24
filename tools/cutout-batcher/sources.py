"""Ways pictures come in, and what each site allows.

Pinterest's terms forbid collecting by automated means, and Cosmos sells image downloads as a Premium feature, so
this program never crawls them: the person copies or downloads each picture, and the program catches it. Are.na has a
public API made for this, so whole channels can be pulled.
"""
import html
import json
import re
import time
import urllib.error
import urllib.parse
import urllib.request
import zipfile
from pathlib import Path

ARENA = "https://api.are.na/v3"
AGENT = "CutoutBatcher/1.0"
BY_HAND = ("pinterest.", "pin.it", "pinimg.com", "cosmos.so")
MAX_BYTES = 80_000_000


class Refused(Exception):
    """Something the person can act on. The text is shown as is."""


def host(url):
    return (urllib.parse.urlsplit(url).hostname or "").lower()


def by_hand(url):
    h = "." + host(url)
    return any("." + b in h for b in BY_HAND)


def site(url):
    h = host(url)
    for k, name in (("pinterest.", "Pinterest"), ("pinimg.", "Pinterest"), ("pin.it", "Pinterest"), ("cosmos.so", "Cosmos"),
                    ("are.na", "Are.na")):
        if "." + k in "." + h:
            return name
    return h[4:] if h.startswith("www.") else h


def get(url, most=MAX_BYTES):
    if urllib.parse.urlsplit(url).scheme not in ("http", "https"):
        raise Refused("That isn't a web link: %s" % url[:80])
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": AGENT}), timeout=30) as r:
            data = r.read(most + 1)
            if len(data) > most:
                raise Refused("That file is too big to be a picture.")
            return data, r.headers.get_content_type()
    except urllib.error.HTTPError as e:
        raise Refused({404: "Nothing found at that link.", 401: "That page is private.", 403: "That site refused the download. Copy the picture in your browser instead.",
                       429: "That site asked to slow down. Try again in a minute."}.get(e.code, "The site answered with error %d." % e.code)) from e
    except (urllib.error.URLError, TimeoutError, OSError) as e:
        raise Refused("Couldn't reach %s. Check your connection." % host(url)) from e


def image_at(url):
    data, kind = get(url)
    if kind == "text/html":
        raise Refused("That link is a page, not a picture. Right-click the picture itself and choose Copy image.")
    if kind == "image/svg+xml":
        raise Refused("That one is already a vector (SVG), so it doesn't need this tool.")
    return data


def copied_html(text):
    """Picture address, page address and description from what a browser puts on the clipboard with Copy image."""
    page = re.search(r"^SourceURL:(\S+)", text, re.M)
    img = re.search(r"<img\b[^>]*>", text, re.I | re.S)
    at = lambda k: (m := re.search(r'\b%s\s*=\s*(?:"([^"]*)"|\'([^\']*)\')' % k, img.group(0), re.I)) and html.unescape(m.group(1) or m.group(2) or "")
    src = (at("src") or "") if img else ""
    return {"image_url": src if src.startswith("http") else "", "page_url": page.group(1) if page and page.group(1).startswith("http") else "",
            "title": ((at("alt") or "") if img else "")[:160]}


def arena_slug(url):
    p = [x for x in urllib.parse.urlsplit(url).path.split("/") if x]
    if host(url) in ("are.na", "www.are.na") and len(p) >= 2 and p[0] not in ("block", "editorial", "developers", "settings"):
        return p[2] if p[0] == "channel" and len(p) > 2 else p[1]
    return None


def arena(url, base=ARENA, pause=2.1):
    """Yield {image_url, page_url, title} for every picture in a public channel. Guests get 30 reads a minute."""
    slug = arena_slug(url)
    if not slug:
        raise Refused("Paste a channel link, like are.na/someone/channel-name.")
    page = 1
    while page:
        data, _ = get("%s/channels/%s/contents?per=100&page=%d" % (base, urllib.parse.quote(slug), page))
        try:
            d = json.loads(data)
        except ValueError as e:
            raise Refused("Are.na sent something unreadable. Try again later.") from e
        for b in d.get("data") or []:
            im = b.get("image") or {}
            if b.get("type") == "Image" and im.get("src"):
                yield {"image_url": im["src"], "page_url": "https://www.are.na/block/%s" % b.get("id"),
                       "title": (b.get("title") or im.get("alt_text") or "")[:160], "found_at": (b.get("source") or {}).get("url") or ""}
        page = (d.get("meta") or {}).get("next_page")
        if page:
            time.sleep(pause)


PICTURES = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp", ".tif", ".tiff", ".avif", ".jfif")


def label(filename):
    """Title and credit from a file name. Cosmos export names look like '014-An image uploaded by someone on Aug 07, 2026..png'."""
    s = re.sub(r"^\d{1,4}[-_ ]+", "", Path(filename).stem).strip(" .")
    m = re.match(r'(?:An? (?:image|video)|A website screenshot "(?P<t>.*)")\s*(?:uploaded|added)?(?: by (?P<who>.+?))?(?: (?:uploaded|added))? on \w{3} \d\d?, \d{4}$', s)
    if not m:
        return s[:160], ""
    return (m.group("t") or "")[:160], "uploaded by %s" % m.group("who") if m.group("who") else ""


def files(paths, most=2_000_000_000):
    """Yield (data, file name) for every picture in a mix of files, folders and zips. Zips are read in place, never unpacked."""
    for p in map(Path, paths):
        if p.is_dir():
            yield from files(sorted(x for x in p.iterdir() if x.suffix.lower() in PICTURES))
        elif p.suffix.lower() == ".zip":
            try:
                with zipfile.ZipFile(p) as z:
                    pics = sorted((i for i in z.infolist() if not i.is_dir() and Path(i.filename).suffix.lower() in PICTURES
                                   and not i.filename.startswith("__MACOSX")), key=lambda i: i.filename)
                    if sum(i.file_size for i in pics) > most:
                        raise Refused("%s holds more than 2 GB of pictures. Split it up first." % p.name)
                    for i in pics:
                        if i.file_size <= MAX_BYTES:
                            yield z.read(i), Path(i.filename).name
            except zipfile.BadZipFile as e:
                raise Refused("%s can't be opened. Download it again." % p.name) from e
        elif p.suffix.lower() in PICTURES:
            yield p.read_bytes(), p.name
