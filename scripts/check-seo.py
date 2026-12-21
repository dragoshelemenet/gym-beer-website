#!/usr/bin/env python3
"""Verify canonical URLs, sitemap coverage, reciprocal hreflang, JSON-LD and FAQ visibility."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
DOMAIN = "https://gymbeermd.site/"
NS = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9", "x": "http://www.w3.org/1999/xhtml"}
errors = []


def normalized(text):
    return " ".join(re.sub(r"[^\w]+", " ", text.casefold()).split())


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__(convert_charrefs=True)
        self.path = path
        self.lang = ""
        self.canonical = []
        self.alternates = []
        self.robots = ""
        self.scripts = []
        self.body = []
        self.in_body = False
        self.script = None
        self.style = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "html":
            self.lang = a.get("lang", "")
        if tag == "body":
            self.in_body = True
        if tag == "link":
            if a.get("rel") == "canonical":
                self.canonical.append(a.get("href"))
            if a.get("rel") == "alternate" and a.get("hreflang"):
                self.alternates.append((a["hreflang"], a.get("href")))
        if tag == "meta" and a.get("name") == "robots":
            self.robots = a.get("content", "")
        if tag == "script":
            self.script = [] if a.get("type") == "application/ld+json" else False
        if tag == "style":
            self.style = True
        if tag == "img" and "alt" not in a:
            errors.append(f"{self.path}: image without alt")

    def handle_endtag(self, tag):
        if tag == "body":
            self.in_body = False
        if tag == "style":
            self.style = False
        if tag == "script":
            if isinstance(self.script, list):
                try:
                    self.scripts.append(json.loads("".join(self.script)))
                except ValueError as exc:
                    errors.append(f"{self.path}: invalid JSON-LD: {exc}")
            self.script = None

    def handle_data(self, data):
        if isinstance(self.script, list):
            self.script.append(data)
        elif self.script is None and self.in_body and not self.style:
            self.body.append(data)


def graph(data):
    if isinstance(data, list):
        for node in data:
            yield from graph(node)
    elif isinstance(data, dict):
        yield data
        yield from graph(data.get("@graph", []))


pages = {}
faq_count = 0
for path in ROOT.rglob("index.html"):
    if ".git" in path.parts:
        continue
    page = Page(path)
    if "noindex" in page.robots:
        continue
    expected = DOMAIN + path.parent.relative_to(ROOT).as_posix() + "/"
    if path.parent == ROOT:
        expected = DOMAIN
    if page.canonical != [expected]:
        errors.append(f"{path}: expected canonical {expected}, found {page.canonical}")
        continue
    if expected in pages:
        errors.append(f"{path}: duplicate canonical {expected}")
    pages[expected] = page
    if len(page.alternates) != len(set(page.alternates)):
        errors.append(f"{path}: duplicate hreflang")
    body = normalized(" ".join(page.body))
    for script in page.scripts:
        for node in graph(script):
            if node.get("@type") != "FAQPage":
                continue
            faq_count += 1
            for question in node.get("mainEntity", []):
                name = normalized(question.get("name", ""))
                if not name or name not in body:
                    errors.append(f"{path}: FAQ question not visible: {question.get('name')}")

for url, page in pages.items():
    if (page.lang, url) not in page.alternates:
        errors.append(f"{page.path}: missing self hreflang")
    for lang, link in page.alternates:
        other = pages.get(link)
        if not other:
            errors.append(f"{page.path}: alternate not canonical: {link}")
        elif lang != "x-default" and other.lang != lang:
            errors.append(f"{page.path}: alternate language mismatch {lang}: {link}")
        elif url not in {target for _, target in other.alternates}:
            errors.append(f"{page.path}: missing reciprocal alternate {link}")

xml = ET.parse(ROOT / "sitemap.xml")
entries = xml.findall("s:url", NS)
counts = Counter(e.find("s:loc", NS).text for e in entries)
for url, count in counts.items():
    if count != 1:
        errors.append(f"Sitemap duplicate: {url}")
    if url not in pages:
        errors.append(f"Sitemap URL missing indexable page: {url}")
for url in pages.keys() - counts.keys():
    errors.append(f"Sitemap missing canonical URL: {url}")
for entry in entries:
    url = entry.find("s:loc", NS).text
    if url in pages:
        alt = {(e.get("hreflang"), e.get("href")) for e in entry.findall("x:link", NS)}
        if alt != set(pages[url].alternates):
            errors.append(f"Sitemap hreflang differs from HTML: {url}")

for folder in (ROOT / "meniu", ROOT / "ru/meniu"):
    for path in folder.glob("*/index.html"):
        if path.parent.name == "fresh-mango-ipa":
            continue
        if any(phrase in path.read_text(encoding="utf-8") for phrase in
               ("Mango tropical proaspăt, fructul pasiunii și citrice.", "Свежее тропическое манго, маракуйя и цитрусы.")):
            errors.append(f"{path}: misplaced generic mango description")

if errors:
    print("FAILED:\n" + "\n".join(errors))
    raise SystemExit(1)
print(f"PASS: {len(pages)} canonical pages, {len(entries)} sitemap URLs, reciprocal hreflang, {faq_count} visible FAQ schemas.")
