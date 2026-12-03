import ipaddress
import socket
from collections import deque
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urldefrag, urljoin, urlparse

import httpx
import pymupdf  # PyMuPDF
from bs4 import BeautifulSoup
from docx import Document as Docx
from ..config import settings


@dataclass
class Section:
    text: str
    title: str = ""
    url: str = ""
    page: int = 0


# ---------- documents ----------
def read_document(path: str, filename: str) -> list[Section]:
    ext = Path(filename).suffix.lower()
    if ext == ".pdf":
        with pymupdf.open(path) as pdf:
            return [Section(p.get_text(), filename, page=i + 1) for i, p in enumerate(pdf) if p.get_text().strip()]
    if ext == ".docx":
        d = Docx(path)
        parts = [p.text for p in d.paragraphs if p.text.strip()]
        for t in d.tables:
            parts += [" | ".join(c.text.strip() for c in row.cells) for row in t.rows]
        return [Section("\n".join(parts), filename)]
    return [Section(Path(path).read_text(encoding="utf-8", errors="ignore"), filename)]  # txt, md


# ---------- websites ----------
def assert_public(url: str) -> None:
    """SSRF guard: only http(s), and never an internal/private address."""
    p = urlparse(url)
    if p.scheme not in ("http", "https") or not p.hostname:
        raise ValueError("Only http(s) URLs are allowed")
    for info in socket.getaddrinfo(p.hostname, None):
        ip = ipaddress.ip_address(info[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved or ip.is_multicast:
            raise ValueError("That address is not allowed")


def _fetch(client: httpx.Client, url: str) -> str | None:
    for _ in range(4):  # follow redirects by hand so every hop is checked
        assert_public(url)
        r = client.get(url)
        if r.is_redirect:
            url = urljoin(url, r.headers["location"])
            continue
        r.raise_for_status()
        return r.text if "text/html" in r.headers.get("content-type", "") else None
    raise ValueError("Too many redirects")


def _clean(html: str) -> tuple[str, str, list[str]]:
    soup = BeautifulSoup(html, "html.parser")
    links = [a["href"] for a in soup.find_all("a", href=True)]  # collect BEFORE removing nav
    for t in soup(["script", "style", "nav", "footer", "header", "aside", "noscript", "form", "svg"]):
        t.decompose()
    title = soup.title.get_text(strip=True) if soup.title else ""
    root = soup.find("main") or soup.find("article") or soup.body or soup
    lines = []
    for el in root.find_all(["h1", "h2", "h3", "h4", "p", "li", "pre", "tr"]):
        if el.name == "p" and el.find_parent("li"):
            continue
        if el.name == "tr":
            txt = " | ".join(c.get_text(" ", strip=True) for c in el.find_all(["td", "th"]))
        else:
            txt = el.get_text(" ", strip=True)
        if not txt:
            continue
        lines.append(f"\n## {txt}" if el.name[0] == "h" and len(el.name) == 2 else f"- {txt}" if el.name == "li" else txt)
    return title, "\n".join(lines), links


def crawl(start_url: str, max_pages: int) -> list[Section]:
    start = urlparse(start_url)
    prefix = start.path.rsplit("/", 1)[0] + "/" if not start.path.endswith("/") else start.path
    queue, seen, out = deque([start_url]), {start_url}, []
    with httpx.Client(timeout=10, follow_redirects=False, headers={"User-Agent": settings.CRAWLER_USER_AGENT}) as client:
        while queue and len(out) < max_pages:
            url = queue.popleft()
            try:
                html = _fetch(client, url)
            except Exception:
                if url == start_url:
                    raise  # the first page must work
                continue
            if not html:
                continue
            title, text, links = _clean(html)
            if text.strip():
                out.append(Section(text, title or url, url))
            for href in links:
                nxt = urldefrag(urljoin(url, href))[0]
                u = urlparse(nxt)
                if u.hostname == start.hostname and u.path.startswith(prefix) and nxt not in seen:
                    seen.add(nxt)
                    queue.append(nxt)
    return out