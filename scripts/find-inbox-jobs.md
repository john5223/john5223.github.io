# Find job leads in Gmail

This program scans recent messages in Gmail's inbox and ranks **emails**, not individual job postings, using simple local keyword rules based on the portfolio's platform, software/backend, infrastructure, data and security experience. It shows the subject, sender, date, matched role and skill categories, review flags, an excerpt, and up to 20 links. Digests may contain several unrelated roles, and messages without recognizable keywords may be missed. Scores are rough indicators, not eligibility assessments. Verify each posting's title, location, restrictions, application instructions and whether it is still open; links can be tracking redirects. The program does not visit links, apply for jobs, send email, or use an AI service.

## Gmail setup

Use the same `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` environment variables as the cover-letter sender, or enter them when prompted; the password prompt is hidden. Use a Google **App Password**, not your normal password. App Passwords require Google 2-Step Verification and may be disabled by a Workspace administrator. Gmail IMAP access must also be available for the account. Never place credentials in the script or command-line arguments.

The scanner connects only to `imap.gmail.com` over TLS. It opens the selected mailbox read-only and uses `BODY.PEEK`, so it does not mark mail read, move, delete or send messages. It only processes mail locally. Output contains private email content and links: avoid saving it in the website's public directory or sharing it unintentionally. The scanner skips emails larger than 2 MB and reports skipped messages on stderr.

## Run from the repository root

```sh
./.venv/bin/python scripts/find-inbox-jobs.py
```

By default, it searches the last 30 days and examines up to the 200 newest messages in `INBOX`, returning matches scoring at least 4. IMAP `SINCE` uses a calendar date, not a rolling 24-hour window. To adjust the scan:

```sh
./.venv/bin/python scripts/find-inbox-jobs.py --days 90 --limit 500 --min-score 4
```

Use `--mailbox` to select a different Gmail IMAP folder or label. Use `--format json` for machine-readable output; diagnostics are written to stderr. `--help` lists all options.

For offline testing, supply one or more exported email files with `--eml`; Gmail credentials are not required. Date, mailbox, and limit options do not filter offline files:

```sh
./.venv/bin/python scripts/find-inbox-jobs.py --eml /path/to/message.eml --format json
```

The `ROLE_TERMS`, `JOB_TERMS`, `SKILLS`, and `REVIEW_FLAGS` constants near the top of the script are editable. A message must contain a job-related term and either a recognized role or at least two skill categories. A recognized role adds 4 points; each distinct matching skill category adds 1 point, up to 6. The default threshold of 4 favors recognized roles; use a lower `--min-score` to include skill-only leads. Flags are prompts to review text, not determinations of requirements. The script does not infer citizenship, clearance, work authorization, remote eligibility, or willingness to relocate.

Run the offline tests with:

```sh
./.venv/bin/python -m unittest discover -s scripts -p 'test_find_inbox_jobs.py'
```