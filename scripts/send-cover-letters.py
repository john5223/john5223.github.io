#!/usr/bin/env python3
"""Send reviewed cover-letter drafts through Gmail SMTP.

Dry-run is the default. Live sending requires --send, a batch confirmation,
and a per-message confirmation. Successfully sent drafts are moved to the
cover-letters/sent folder to reduce the chance of accidental resending.
"""

from __future__ import annotations

import argparse
import getpass
import re
import smtplib
import ssl
import sys
from dataclasses import dataclass
from datetime import datetime
from email.message import EmailMessage
from email.utils import parseaddr
from pathlib import Path
from shutil import move
from typing import Sequence


REPO_ROOT = Path(__file__).resolve().parents[1]
READY_DIR = REPO_ROOT / "public" / "cover-letters" / "ready"
SENT_DIR = REPO_ROOT / "public" / "cover-letters" / "sent"
DEFAULT_RESUME = REPO_ROOT / "public" / "JohnCurranJr-Resume-2026.pdf"
SMTP_HOST = "smtp.gmail.com"
SMTP_PORT = 587

HEADER_RE = re.compile(r"(?m)^(To|Subject):[ \t]*(.*?)[ \t]*$")
EMAIL_RE = re.compile(r"^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$")
SOURCE_SEPARATOR_RE = re.compile(r"(?m)^-{5,}[ \t]*$")
NO_AI_APPLICATION_PATTERNS = (
    "refrain from using ai systems during the application process",
    "please refrain from using ai here",
    "pure ai-generated answers will result in automatic disqualification",
)
PROFILE_URLS = (
    "https://john5223.github.io/JohnCurranJr-Resume-2026.pdf",
    "https://john5223.github.io",
    "https://github.com/john5223",
)

NORMALIZED_PROFILE_BLOCK = "\n".join((
    "Resume: " + PROFILE_URLS[0],
    "Portfolio: " + PROFILE_URLS[1],
    "GitHub: " + PROFILE_URLS[2],
))


@dataclass(frozen=True)
class Draft:
    path: Path
    recipient: str
    subject: str
    body: str


class DraftError(ValueError):
    """Raised when a file is not safe to treat as a send-ready letter."""


def parse_draft(path: Path) -> Draft:
    """Read email headers and body, excluding the appended source post."""
    text = path.read_text(encoding="utf-8-sig")
    separator = SOURCE_SEPARATOR_RE.search(text)
    if separator is None:
        raise DraftError("missing the '-------------------' source-post separator")

    email_part = text[: separator.start()]
    source_part = text[separator.end() :]
    headers = list(HEADER_RE.finditer(email_part))
    to_headers = [match for match in headers if match.group(1).lower() == "to"]
    subject_headers = [match for match in headers if match.group(1).lower() == "subject"]
    if len(to_headers) != 1 or len(subject_headers) != 1:
        raise DraftError("expected exactly one To: and one Subject: header")

    recipient = to_headers[0].group(2).strip()
    parsed_name, parsed_address = parseaddr(recipient)
    if parsed_name or parsed_address != recipient or not EMAIL_RE.fullmatch(recipient):
        raise DraftError(f"invalid single-recipient email address: {recipient!r}")

    subject = subject_headers[0].group(2).strip()
    if not subject:
        raise DraftError("subject is empty")

    if re.search(r"(?im)^\s*draft\b|\bdo not send\b", email_part):
        raise DraftError("draft contains a DRAFT or DO NOT SEND warning")
    if re.search(r"(?m)^\s*\[[^\]]+\]\s*$", email_part):
        raise DraftError("draft contains a bracketed internal reminder; resolve or remove it first")
    if re.search(r"(?i)\b(?:placeholder|add (?:the )?(?:pull request|link|url))\b", email_part):
        raise DraftError("draft appears to contain an unresolved placeholder")

    combined_lower = (email_part + source_part).lower()
    if any(pattern in combined_lower for pattern in NO_AI_APPLICATION_PATTERNS):
        raise DraftError("source post prohibits AI-assisted application answers; do not auto-send")

    subject_line_end = subject_headers[0].end()
    body = email_part[subject_line_end:].lstrip("\r\n")
    if not body.strip():
        raise DraftError("email body is empty")

    body = normalize_profile_links(body.strip())
    return Draft(path=path, recipient=recipient, subject=subject, body=body + "\n")


def load_drafts(selected_file: str | None) -> list[Draft]:
    """Load all .txt drafts, or one named draft, from the ready folder."""
    if not READY_DIR.is_dir():
        raise DraftError(f"ready folder does not exist: {READY_DIR}")

    if selected_file:
        candidate = (READY_DIR / selected_file).resolve()
        if candidate.parent != READY_DIR.resolve() or candidate.suffix.lower() != ".txt":
            raise DraftError("--file must name a .txt file directly inside the ready folder")
        if not candidate.is_file():
            raise DraftError(f"cover-letter file not found: {candidate.name}")
        paths = [candidate]
    else:
        paths = sorted(READY_DIR.glob("*.txt"), key=lambda path: path.name.casefold())

    if not paths:
        return []

    drafts: list[Draft] = []
    errors: list[str] = []
    for path in paths:
        try:
            drafts.append(parse_draft(path))
        except (OSError, DraftError) as error:
            errors.append(f"{path.name}: {error}")
    if errors:
        raise DraftError("not sending; fix these draft issues first:\n  - " + "\n  - ".join(errors))
    return drafts


def build_message(draft: Draft, sender: str, resume_path: Path, recipient_override: str | None = None) -> EmailMessage:
    recipient = recipient_override or draft.recipient
    message = EmailMessage()
    message["From"] = sender
    message["To"] = recipient
    message["Subject"] = draft.subject
    message.set_content(draft.body)

    resume_bytes = resume_path.read_bytes()
    message.add_attachment(
        resume_bytes,
        maintype="application",
        subtype="pdf",
        filename=resume_path.name,
    )
    return message


def archive_sent(draft_path: Path) -> Path:
    SENT_DIR.mkdir(parents=True, exist_ok=True)
    destination = SENT_DIR / draft_path.name
    if destination.exists():
        stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
        destination = SENT_DIR / f"{draft_path.stem}-{stamp}{draft_path.suffix}"
    return Path(move(str(draft_path), str(destination)))


def get_gmail_credentials() -> tuple[str, str]:
    sender = input("Gmail address (or set GMAIL_ADDRESS): ").strip() if not _env("GMAIL_ADDRESS") else _env("GMAIL_ADDRESS").strip()
    app_password = _env("GMAIL_APP_PASSWORD").strip()
    if not app_password:
        app_password = getpass.getpass("Gmail app password (input hidden): ").strip()
    app_password = app_password.replace(" ", "")

    parsed_name, parsed_address = parseaddr(sender)
    if parsed_name or parsed_address != sender or not EMAIL_RE.fullmatch(sender):
        raise DraftError("Gmail sender address is not a valid single email address")
    if not app_password:
        raise DraftError("Gmail app password is required")
    return sender, app_password


def _env(name: str) -> str:
    # Import locally so this utility remains dependency-free and credentials are
    # never written to files or included in command-line arguments.
    import os

    return os.environ.get(name, "")


def send_drafts(
    drafts: Sequence[Draft],
    sender: str,
    app_password: str,
    resume_path: Path,
    recipient_override: str | None = None,
) -> int:
    context = ssl.create_default_context()
    sent_count = 0
    with smtplib.SMTP(SMTP_HOST, SMTP_PORT, timeout=30) as server:
        server.ehlo()
        server.starttls(context=context)
        server.ehlo()
        server.login(sender, app_password)
        for draft in drafts:
            message = build_message(draft, sender, resume_path, recipient_override)
            refused = server.send_message(message)
            if refused:
                raise RuntimeError(f"Gmail refused recipient(s) for {draft.path.name}: {', '.join(refused)}")
            if recipient_override:
                print(f"Test sent to {recipient_override}; original recipient: {draft.recipient}; {draft.path.name} was not archived")
            else:
                archived_path = archive_sent(draft.path)
                print(f"Sent to {draft.recipient}; archived as {archived_path.name}")
            sent_count += 1
    return sent_count


def parse_args(argv: Sequence[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Dry-run or send reviewed cover-letter emails through Gmail, with your PDF résumé attached."
    )
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--send", action="store_true", help="send emails; default mode only previews")
    mode.add_argument("--dry-run", action="store_true", help="preview only (the default)")
    parser.add_argument("--file", help="send or preview just this filename from the ready folder")
    parser.add_argument("--resume", type=Path, default=DEFAULT_RESUME, help="PDF résumé to attach")
    parser.add_argument("--to", metavar="EMAIL", help="override the recipient for testing; does not modify letters or archive them")
    return parser.parse_args(argv)


def normalize_profile_links(body: str) -> str:
    """Replace inconsistent profile-link lines with one standard plain-text block."""
    retained: list[str] = []
    profile_names = re.compile(r"(?i)^\s*(?:resume|portfolio|github)\s*:")
    profile_sentences = re.compile(
        r"(?i)\b(?:my resume|resume is|portfolio is|more about my work|github)\b"
    )

    for line in body.splitlines():
        is_profile_line = bool(profile_names.match(line))
        is_profile_sentence = bool(profile_sentences.search(line)) and any(url in line for url in PROFILE_URLS)
        if not is_profile_line and not is_profile_sentence:
            retained.append(line)

    cleaned = "\n".join(retained).strip()
    if not cleaned:
        return NORMALIZED_PROFILE_BLOCK
    return cleaned + "\n\n" + NORMALIZED_PROFILE_BLOCK


def main(argv: Sequence[str] | None = None) -> int:
    args = parse_args(argv)
    try:
        drafts = load_drafts(args.file)
        if not drafts:
            print(f"No .txt cover letters found in {READY_DIR}; nothing to preview or send.")
            return 0

        recipient_override = args.to.strip() if args.to else None
        if recipient_override:
            parsed_name, parsed_address = parseaddr(recipient_override)
            if parsed_name or parsed_address != recipient_override or not EMAIL_RE.fullmatch(recipient_override):
                raise DraftError(f"invalid --to test-recipient email address: {recipient_override!r}")

        resume_path = args.resume.expanduser().resolve()
        if not resume_path.is_file() or resume_path.suffix.lower() != ".pdf":
            raise DraftError(f"résumé PDF not found or not a PDF: {resume_path}")

        if recipient_override:
            print("TEST MODE: messages will be delivered only to the --to recipient.")
            print("Original letter recipients and ready-folder files will not be changed or archived.")
        print(f"Résumé attachment: {resume_path}")
        print(f"Cover letters ({len(drafts)}):")
        for draft in drafts:
            if recipient_override:
                print(f"  {draft.path.name} -> TEST: {recipient_override} | ORIGINAL: {draft.recipient} | {draft.subject}")
            else:
                print(f"  {draft.path.name} -> {draft.recipient} | {draft.subject}")

        if not args.send:
            print("\nDry run only. No emails sent. Use --send to send after reviewing the list.")
            return 0

        if not sys.stdin.isatty():
            raise DraftError("live sending requires an interactive terminal for confirmation")

        confirmation = input(f"\nType SEND {len(drafts)} to send these emails and {'keep the letters in ready; TEST MODE does not archive' if recipient_override else 'archive the sent letters'}: ")
        if confirmation != f"SEND {len(drafts)}":
            print("Confirmation did not match; nothing was sent.")
            return 1

        sender, app_password = get_gmail_credentials()
        print("Connecting to Gmail SMTP…")
        sent_count = send_drafts(drafts, sender, app_password, resume_path, recipient_override)
        print(f"Completed: {sent_count} email(s) sent with the résumé attached.")
        return 0
    except (DraftError, OSError, smtplib.SMTPException, RuntimeError) as error:
        print(f"Error: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())