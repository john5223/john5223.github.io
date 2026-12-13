"""Offline tests for the Gmail job-email scanner."""

import importlib.util
import io
import json
import sys
import tempfile
import unittest
from contextlib import redirect_stdout
from email.message import EmailMessage
from pathlib import Path
from unittest.mock import patch


SCRIPT = Path(__file__).with_name("find-inbox-jobs.py")
spec = importlib.util.spec_from_file_location("find_inbox_jobs", SCRIPT)
assert spec and spec.loader
jobs = importlib.util.module_from_spec(spec)
sys.modules[spec.name] = jobs
spec.loader.exec_module(jobs)


def make_message(subject: str, body: str) -> EmailMessage:
    message = EmailMessage()
    message["Subject"] = subject
    message["From"] = "Recruiter <recruiter@example.com>"
    message["Date"] = "Mon, 23 Nov 2026 10:00:00 +0000"
    message.set_content(body)
    return message


class MatchingTests(unittest.TestCase):
    def test_role_skills_and_flags_are_explained(self):
        message = make_message("Senior Platform Engineer", "Hiring a Python and Kubernetes engineer. Hybrid; security clearance required.")
        match = jobs.assess_message(message)
        self.assertIsNotNone(match)
        self.assertEqual(match.score, 6)
        self.assertIn("Python", " ".join(match.reasons))
        self.assertIn("Kubernetes", " ".join(match.reasons))
        self.assertIn("Location or remote restrictions", match.review_flags)
        self.assertIn("Clearance or citizenship requirement", match.review_flags)

    def test_unrelated_messages_and_substrings_do_not_match(self):
        self.assertIsNone(jobs.assess_message(make_message("Dinner", "Can we go to a restaurant?")))
        self.assertIsNone(jobs.assess_message(make_message("A new job", "A pyrotechnics role working with pythons.")))
        self.assertFalse(jobs.contains_term("pythonic", "python"))

    def test_html_alternative_links_and_attachments(self):
        message = make_message("Job alert", "Here are today's openings.")
        message.add_alternative('<p>Backend engineer: Python, PostgreSQL</p><a href="https://jobs.example/123">View job</a><a href="https://example.com/unsubscribe">Unsubscribe</a>', subtype="html")
        message.add_attachment("Kubernetes AWS", subtype="plain", filename="attachment.txt")
        match = jobs.assess_message(message)
        self.assertIsNotNone(match)
        self.assertEqual(match.links, [{"label": "View job", "url": "https://jobs.example/123"}])
        self.assertIn("Python", " ".join(match.reasons))
        self.assertNotIn("Kubernetes", " ".join(match.reasons))

    def test_plaintext_link_and_threshold(self):
        message = make_message("Software engineer job", "Apply at https://jobs.example/abc. Python")
        match = jobs.assess_message(message)
        self.assertEqual(match.links[0]["url"], "https://jobs.example/abc")
        self.assertIsNone(jobs.assess_message(message, min_score=6))

    def test_offline_json_cli(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "job.eml"
            path.write_bytes(make_message("Backend engineer job", "Python, AWS and Kubernetes").as_bytes())
            output = io.StringIO()
            with redirect_stdout(output):
                result = jobs.main(["--eml", str(path), "--format", "json"])
            self.assertEqual(result, 0)
            report = json.loads(output.getvalue())
            self.assertEqual(report["scanned"], 1)
            self.assertEqual(len(report["matches"]), 1)
            self.assertEqual(report["matches"][0]["source"], str(path))


class FakeIMAP:
    def __init__(self, *args, **kwargs):
        self.calls = []

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False

    def login(self, address, password):
        self.calls.append(("login", address, password))

    def select(self, mailbox, readonly=False):
        self.calls.append(("select", mailbox, readonly))
        return "OK", [b"3"]

    def uid(self, command, *args):
        self.calls.append((command, *args))
        if command == "search":
            return "OK", [b"10 11 12"]
        if args[1] == "(RFC822.SIZE)":
            return "OK", [b"1 (RFC822.SIZE 500)"]
        return "OK", [(b"1 (BODY[] {50}", make_message("Software engineer job", "Python Kubernetes").as_bytes()), b")"]


class IMAPTests(unittest.TestCase):
    def test_readonly_and_peek_newest_limited(self):
        server = FakeIMAP()
        with patch.object(jobs.imaplib, "IMAP4_SSL", return_value=server):
            messages = list(jobs.gmail_messages("person@example.com", "secret", "INBOX", 30, 2))
        self.assertEqual([source for _, source in messages], ["INBOX UID 12", "INBOX UID 11"])
        self.assertIn(("select", "INBOX", True), server.calls)
        fetches = [call for call in server.calls if call[0] == "fetch"]
        self.assertEqual([call[1] for call in fetches], [b"12", b"12", b"11", b"11"])
        self.assertTrue(all(call[2] in ("(RFC822.SIZE)", "(BODY.PEEK[])") for call in fetches))

    def test_oversized_message_is_not_downloaded(self):
        server = FakeIMAP()
        original_uid = server.uid

        def uid(command, *args):
            if command == "fetch" and args[1] == "(RFC822.SIZE)":
                server.calls.append((command, *args))
                return "OK", [b"1 (RFC822.SIZE 2000001)"]
            return original_uid(command, *args)

        server.uid = uid
        with patch.object(jobs.imaplib, "IMAP4_SSL", return_value=server), patch("sys.stderr", new_callable=io.StringIO):
            self.assertEqual(list(jobs.gmail_messages("person@example.com", "secret", "INBOX", 30, 1)), [])
        self.assertFalse(any(call[-1] == "(BODY.PEEK[])" for call in server.calls))


if __name__ == "__main__":
    unittest.main()