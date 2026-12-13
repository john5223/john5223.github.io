#!/usr/bin/env python3
"""Find potentially relevant job emails without modifying the mailbox."""

from __future__ import annotations

import argparse
import getpass
import imaplib
import json
import os
import re
import sys
from dataclasses import asdict, dataclass
from datetime import date, timedelta
from email import policy
from email.message import Message
from email.parser import BytesParser
from html.parser import HTMLParser
from pathlib import Path
from typing import Sequence
from urllib.parse import urlparse


# These are search hints, not claims about qualifications or preferences. They
# reflect the portfolio's platform, backend, infrastructure and security work.
ROLE_TERMS = (
    "platform engineer", "platform engineering", "software engineer", "backend engineer",
    "back-end engineer", "devops engineer", "devsecops", "site reliability",
    "infrastructure engineer", "cloud engineer", "systems engineer", "data engineer",
    "software developer", "engineering manager", "principal engineer", "staff engineer",
    "founding engineer", "sre", "devops architect", "software architect",
)
JOB_TERMS = (
    "job", "jobs", "hiring", "career", "careers", "recruiter", "recruiting",
    "opportunity", "position", "apply", "application", "opening", "vacancy",
    "role", "engineer", "developer", "resume", "résumé",
)
SKILLS = {
    "Python": ("python",),
    "Go": ("golang",),
    "Kubernetes": ("kubernetes", "k8s", "rke2"),
    "Cloud": ("aws", "amazon web services", "gcp", "google cloud", "azure"),
    "Infrastructure as code": ("terraform", "ansible", "helm", "gitops", "argo cd", "flux"),
    "Containers": ("docker", "containers", "containerization"),
    "Backend APIs": ("flask", "django", "rest api", "restful api", "microservices"),
    "Databases and data": ("postgresql", "postgres", "mysql", "redis", "celery", "kafka", "etl"),
    "Security and identity": ("keycloak", "oauth", "openid", "jwt", "devsecops", "cybersecurity"),
    "Linux and networking": ("linux", "openstack", "networking", "bare metal"),
    "CI/CD and observability": ("ci/cd", "github actions", "gitlab", "observability", "grafana", "datadog"),
}
REVIEW_FLAGS = {
    "Location or remote restrictions": ("on-site", "onsite", "on site", "hybrid", "relocation", "remote only", "us only", "u.s. only"),
    "Clearance or citizenship requirement": ("security clearance", "clearance required", "citizenship required", "u.s. citizen", "us citizen"),
    "Work authorization or sponsorship": ("work authorization", "work authorisation", "sponsorship", "visa sponsorship"),
    "AI application restriction": ("no ai", "without ai", "do not use ai", "refrain from using ai", "ai-generated"),
}
MAX_MESSAGE_BYTES = 2_000_000
URL_RE = re.compile(r'https?://[^\s<>"\']+', re.IGNORECASE)


def contains_term(text: str, term: str) -> bool:
    """Match a whole phrase without treating substrings as skills."""
    return bool(re.search(r"(?<!\w)" + re.escape(term) + r"(?!\w)", text, re.IGNORECASE))


class HTMLText(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.chunks: list[str] = []
        self.links: list[tuple[str, str]] = []
        self.href: str | None = None
        self.label: list[str] = []
        self.hidden = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag in ("script", "style"):
            self.hidden += 1
        if tag in ("p", "div", "br", "li", "tr", "h1", "h2", "h3"):
            self.chunks.append("\n")
        if tag == "a":
            self.href = dict(attrs).get("href")
            self.label = []

    def handle_endtag(self, tag: str) -> None:
        if tag in ("script", "style") and self.hidden:
            self.hidden -= 1
        if tag == "a" and self.href:
            self.links.append((" ".join(self.label).strip(), self.href))
            self.href = None
            self.label = []

    def handle_data(self, data: str) -> None:
        if not self.hidden:
            self.chunks.append(data)
            if self.href:
                self.label.append(data)


def message_content(message: Message) -> tuple[str, list[tuple[str, str]]]:
    """Decode text and HTML alternatives, ignoring attachments and images."""
    plain: list[str] = []
    html: list[str] = []
    links: list[tuple[str, str]] = []
    for part in message.walk():
        if part.is_multipart() or part.get_content_disposition() == "attachment" or part.get_filename():
            continue
        kind = part.get_content_type()
        if kind not in ("text/plain", "text/html"):
            continue
        payload = part.get_payload(decode=True)
        if not isinstance(payload, bytes):
            continue
        try:
            text = payload.decode(part.get_content_charset() or "utf-8", errors="replace")
        except LookupError:
            text = payload.decode("utf-8", errors="replace")
        if kind == "text/plain":
            plain.append(text)
        else:
            parser = HTMLText()
            parser.feed(text)
            html.append("".join(parser.chunks))
            links.extend(parser.links)
    text = "\n".join(plain + html)
    # HTML is also useful for extracting links from multipart/alternative mail.
    for url in URL_RE.findall(text):
        links.append(("", url.rstrip(".,;:!?)]}")))
    return text, links


def useful_links(links: list[tuple[str, str]]) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    seen: set[str] = set()
    for label, url in links:
        url = url.strip()
        parsed = urlparse(url)
        if parsed.scheme.lower() not in ("http", "https") or not parsed.netloc:
            continue
        if re.search(r"unsubscribe|privacy|preferences|opt.out", label + " " + url, re.IGNORECASE):
            continue
        if url in seen:
            continue
        seen.add(url)
        result.append({"label": re.sub(r"\s+", " ", label).strip()[:160], "url": url})
    return result[:20]


@dataclass
class Match:
    subject: str
    sender: str
    date: str
    score: int
    reasons: list[str]
    review_flags: list[str]
    excerpt: str
    links: list[dict[str, str]]
    source: str


def assess_message(message: Message, source: str = "", min_score: int = 4) -> Match | None:
    subject = str(message.get("Subject", "(no subject)"))
    sender = str(message.get("From", "(unknown sender)"))
    body, links = message_content(message)
    text = subject + "\n" + body
    if not any(contains_term(text, term) for term in JOB_TERMS):
        return None

    roles = [term for term in ROLE_TERMS if contains_term(text, term)]
    skills = [name for name, terms in SKILLS.items() if any(contains_term(text, term) for term in terms)]
    # A role or multiple distinct skill areas must accompany job-related text.
    if not roles and len(skills) < 2:
        return None
    score = (4 if roles else 0) + min(len(skills), 6)
    if score < min_score:
        return None
    reasons = (["Role terms: " + ", ".join(roles[:6])] if roles else [])
    if skills:
        reasons.append("Related skills: " + ", ".join(skills))
    flags = [name for name, terms in REVIEW_FLAGS.items() if any(contains_term(text, term) for term in terms)]
    excerpt = re.sub(r"\s+", " ", body).strip()[:500]
    return Match(subject, sender, str(message.get("Date", "")), score, reasons, flags, excerpt, useful_links(links), source)


def parse_message(raw: bytes) -> Message:
    return BytesParser(policy=policy.default).parsebytes(raw)


def gmail_messages(address: str, password: str, mailbox: str, days: int, limit: int):
    """Yield recent messages with EXAMINE and BODY.PEEK; never set Seen."""
    with imaplib.IMAP4_SSL("imap.gmail.com", 993, timeout=30) as server:
        server.login(address, password)
        status, _ = server.select(mailbox, readonly=True)
        if status != "OK":
            raise RuntimeError(f"Cannot open mailbox {mailbox!r} read-only")
        since = (date.today() - timedelta(days=days)).strftime("%d-%b-%Y")
        status, data = server.uid("search", None, "SINCE", since)
        if status != "OK" or not data or data[0] is None:
            raise RuntimeError("Gmail search failed")
        uids = data[0].split()[-limit:][::-1]
        for uid in uids:
            status, data = server.uid("fetch", uid, "(RFC822.SIZE)")
            size_info = next((part for part in data or [] if isinstance(part, bytes) and b"RFC822.SIZE" in part), b"")
            size_match = re.search(rb"RFC822\.SIZE\s+(\d+)", size_info)
            if status != "OK" or size_match is None:
                raise RuntimeError(f"Could not determine size of message UID {uid.decode('ascii')}")
            if int(size_match.group(1)) > MAX_MESSAGE_BYTES:
                print(f"Skipped message UID {uid.decode('ascii')}: larger than {MAX_MESSAGE_BYTES} bytes", file=sys.stderr)
                continue
            status, data = server.uid("fetch", uid, "(BODY.PEEK[])")
            raw = next((part[1] for part in data or [] if isinstance(part, tuple) and isinstance(part[1], bytes)), None)
            if status != "OK" or raw is None:
                raise RuntimeError(f"Could not fetch message UID {uid.decode('ascii')}")
            yield parse_message(raw), f"{mailbox} UID {uid.decode('ascii')}"


def positive_int(value: str) -> int:
    result = int(value)
    if result < 1:
        raise argparse.ArgumentTypeError("must be a positive integer")
    return result


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Find potentially relevant job emails in Gmail without changing your inbox.")
    parser.add_argument("--days", type=positive_int, default=30, help="search messages from the last N days (default: 30)")
    parser.add_argument("--limit", type=positive_int, default=200, help="scan at most N newest messages (default: 200)")
    parser.add_argument("--mailbox", default="INBOX", help="IMAP mailbox to examine (default: INBOX)")
    parser.add_argument("--min-score", type=positive_int, default=4, help="minimum heuristic score (default: 4)")
    parser.add_argument("--format", choices=("text", "json"), default="text", help="output format")
    parser.add_argument("--eml", action="append", type=Path, help="scan a local .eml file instead of Gmail; repeatable")
    return parser.parse_args(argv)


def print_results(results: list[Match], scanned: int, output_format: str) -> None:
    if output_format == "json":
        print(json.dumps({"scanned": scanned, "matches": [asdict(item) for item in results]}, indent=2, ensure_ascii=False))
        return
    print(f"Scanned {scanned} message(s); found {len(results)} potential match(es).")
    print("Heuristic results are email-level leads, not verified or individually ranked job postings.")
    for index, result in enumerate(results, 1):
        print(f"\n{index}. [{result.score}] {result.subject}")
        print(f"   From: {result.sender}\n   Date: {result.date}\n   Source: {result.source}")
        for reason in result.reasons:
            print(f"   {reason}")
        if result.review_flags:
            print("   Verify: " + "; ".join(result.review_flags))
        if result.excerpt:
            print("   Excerpt: " + result.excerpt)
        for link in result.links:
            print(f"   Link: {link['label'] + ' — ' if link['label'] else ''}{link['url']}")


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        if args.eml:
            messages = ((parse_message(path.read_bytes()), str(path)) for path in args.eml)
        else:
            address = os.environ.get("GMAIL_ADDRESS", "").strip() or input("Gmail address: ").strip()
            password = os.environ.get("GMAIL_APP_PASSWORD", "").strip() or getpass.getpass("Gmail app password (input hidden): ").strip()
            if not address or not password:
                raise ValueError("Gmail address and app password are required")
            messages = gmail_messages(address, password.replace(" ", ""), args.mailbox, args.days, args.limit)
        results: list[Match] = []
        scanned = 0
        for message, source in messages:
            scanned += 1
            result = assess_message(message, source, args.min_score)
            if result:
                results.append(result)
        results.sort(key=lambda result: result.score, reverse=True)
        print_results(results, scanned, args.format)
        return 0
    except (OSError, ValueError, RuntimeError, imaplib.IMAP4.error, EOFError) as error:
        print(f"Inbox scan failed: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())