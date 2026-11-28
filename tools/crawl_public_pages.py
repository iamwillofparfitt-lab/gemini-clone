#!/usr/bin/env python3
"""Polite, same-origin inventory crawler for public gemini.com pages.

This is for documenting public page structure only. It does not authenticate,
submit forms, bypass controls, execute page scripts, or crawl external hosts.
"""
from __future__ import annotations

import argparse
import json
import time
import urllib.parse
import urllib.robotparser
import xml.etree.ElementTree as ET
from collections import deque
from datetime import datetime, timezone
from html import unescape
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from bs4 import BeautifulSoup

ROOT = "https://www.gemini.com"
SEEDS = ["/", "/products", "/prices", "/exchange", "/activetrader", "/institutions", "/credit-card", "/staking", "/dollar", "/mobile", "/security", "/about", "/cryptopedia", "/blog", "/legal"]
UA = "GeminiCloneResearchBot/1.0 (+public-page inventory; configure contact in tools/crawl_public_pages.py)"
DENY_PARTS = ("/signin", "/sign-in", "/login", "/register", "/account", "/oauth", "/api/", "/checkout")


def clean_url(raw: str) -> str | None:
    absolute = urllib.parse.urljoin(ROOT, raw)
    u = urllib.parse.urlsplit(absolute)
    if u.scheme != "https" or u.hostname not in {"gemini.com", "www.gemini.com"}:
        return None
    path = u.path or "/"
    if any(part in path.lower() for part in DENY_PARTS):
        return None
    # Drop tracking/query parameters and fragments; keep canonical path only.
    normalized = urllib.parse.urlunsplit(("https", "www.gemini.com", path.rstrip("/") or "/", "", ""))
    return normalized


def fetch(url: str, timeout: int = 20, limit: int = 2_500_000) -> tuple[bytes, str, int] | None:
    request = Request(url, headers={"User-Agent": UA, "Accept": "text/html,application/xml;q=0.9,*/*;q=0.5"})
    try:
        with urlopen(request, timeout=timeout) as response:
            data = response.read(limit + 1)
            if len(data) > limit:
                return None
            return data, response.headers.get_content_type(), response.status
    except (HTTPError, URLError, TimeoutError, OSError) as exc:
        print(f"skip {url}: {exc}")
        return None


def read_sitemaps(robot_text: str) -> list[str]:
    maps = [line.split(":", 1)[1].strip() for line in robot_text.splitlines() if line.lower().startswith("sitemap:")]
    if not maps:
        maps = [ROOT + "/sitemap.xml"]
    return maps[:10]


def sitemap_urls(url: str, depth: int = 0) -> set[str]:
    if depth > 2:
        return set()
    result = fetch(url)
    if not result:
        return set()
    data, content_type, _ = result
    if "xml" not in content_type and not data.lstrip().startswith(b"<?xml"):
        return set()
    try:
        root = ET.fromstring(data)
    except ET.ParseError:
        return set()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    locs = [node.text for node in root.findall(".//sm:loc", ns) if node.text]
    if root.tag.endswith("sitemapindex"):
        collected: set[str] = set()
        for child in locs[:20]:
            collected.update(sitemap_urls(child, depth + 1))
        return collected
    return {clean_url(loc) for loc in locs if clean_url(loc)}


def extract_page(url: str, html: bytes) -> dict:
    soup = BeautifulSoup(html, "html.parser")
    for node in soup(["script", "style", "noscript", "svg"]):
        node.decompose()
    title = soup.title.get_text(" ", strip=True) if soup.title else ""
    description_tag = soup.find("meta", attrs={"name": "description"})
    canonical_tag = soup.find("link", rel="canonical")
    headings = [{"level": int(tag.name[1]), "text": tag.get_text(" ", strip=True)} for tag in soup.find_all(["h1", "h2", "h3"]) if tag.get_text(strip=True)]
    nav = []
    for region in soup.find_all(["nav", "header"]):
        for a in region.find_all("a", href=True):
            text = " ".join(a.get_text(" ", strip=True).split())
            if text:
                nav.append({"text": text, "url": clean_url(a["href"]) or urllib.parse.urljoin(url, a["href"])})
    links = sorted({target for a in soup.find_all("a", href=True) if (target := clean_url(a["href"]))})
    sections = []
    for section in soup.find_all(["main", "section", "article"]):
        heading = section.find(["h1", "h2", "h3"])
        text = " ".join(section.get_text(" ", strip=True).split())
        if text:
            sections.append({"heading": heading.get_text(" ", strip=True) if heading else "", "text": text[:1200]})
    return {
        "url": url,
        "canonical": urllib.parse.urljoin(url, canonical_tag["href"]) if canonical_tag and canonical_tag.get("href") else None,
        "title": unescape(title),
        "description": description_tag.get("content", "") if description_tag else "",
        "headings": headings,
        "navigation": nav,
        "sections": sections,
        "internal_links": links,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-pages", type=int, default=80)
    parser.add_argument("--delay", type=float, default=1.5, help="seconds between HTML requests (minimum 1 second)")
    parser.add_argument("--output", default="crawl-results.json")
    args = parser.parse_args()
    delay = max(1.0, args.delay)

    robots_url = ROOT + "/robots.txt"
    robots_result = fetch(robots_url)
    robots_text = robots_result[0].decode("utf-8", "replace") if robots_result else ""
    robot_parser = urllib.robotparser.RobotFileParser()
    robot_parser.set_url(robots_url)
    robot_parser.parse(robots_text.splitlines())
    if not robots_result:
        print("Could not read robots.txt; stopping rather than crawling without policy.")
        return

    allowed = lambda url: robot_parser.can_fetch(UA, url)
    seeds = {clean_url(ROOT + path) for path in SEEDS}
    queue = deque(sorted(url for url in seeds if url and allowed(url)))
    sitemap_page_urls: set[str] = set()
    for sitemap in read_sitemaps(robots_text):
        sitemap_page_urls.update(sitemap_urls(sitemap))
        time.sleep(delay)
    for url in sorted(sitemap_page_urls):
        if url not in queue and allowed(url):
            queue.append(url)

    visited: set[str] = set()
    pages: list[dict] = []
    while queue and len(pages) < max(1, args.max_pages):
        url = queue.popleft()
        if url in visited:
            continue
        visited.add(url)
        if not allowed(url):
            continue
        result = fetch(url)
        if not result:
            time.sleep(delay)
            continue
        body, content_type, status = result
        time.sleep(delay)
        if "html" not in content_type:
            continue
        page = extract_page(url, body)
        page["http_status"] = status
        pages.append(page)
        for link in page["internal_links"]:
            if link not in visited and allowed(link):
                queue.append(link)
        print(f"[{len(pages)}/{args.max_pages}] {url} — {page['title'][:90]}")

    output = {"source": ROOT, "generated_at": datetime.now(timezone.utc).isoformat(), "robots_respected": True, "page_count": len(pages), "pages": pages}
    Path(args.output).write_text(json.dumps(output, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"Wrote {len(pages)} public page records to {args.output}")

if __name__ == "__main__":
    main()
