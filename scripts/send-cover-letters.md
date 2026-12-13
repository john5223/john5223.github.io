# Gmail cover-letter sender

The sender reads only `.txt` files placed directly in `public/cover-letters/ready/`. It parses each `To:` and `Subject:` header, sends the email body above the `-------------------` divider, attaches the résumé PDF, and moves successfully sent letters into `public/cover-letters/sent/` to help prevent accidental resends.

## Prepare a letter

1. Copy the reviewed letter into `public/cover-letters/ready/` only after it is final and approved for sending.
2. Keep the `To:` and `Subject:` headers, and retain the `-------------------` divider below the email body. Anything after the divider is treated as source/context and is not emailed.
3. Remove any `DRAFT`, `DO NOT SEND`, bracketed internal reminder, or unresolved placeholder from the email section. The sender rejects such drafts instead of guessing.
4. Review the recipient, subject, body, and attached resume before sending. The default attachment is `public/JohnCurranJr-Resume-2026.pdf`; `--resume` can select a different PDF.

## Gmail setup

Use a Gmail **App Password**, not your normal account password. App Passwords require Google 2-Step Verification. Create one in your Google Account’s App Passwords settings, then either set `GMAIL_ADDRESS` and `GMAIL_APP_PASSWORD` in the shell environment or let the program prompt for them (the app password prompt is hidden). Do not put credentials in the script, in a letter, or in command-line arguments.

The script connects to `smtp.gmail.com:587` using STARTTLS. Your account may need to permit SMTP/App Password use under its Google Workspace administrator’s policy.

## Run safely

Dry-run is the default and does not connect to Gmail or send anything:

```sh
python3 scripts/send-cover-letters.py
```

Preview just one file:

```sh
python3 scripts/send-cover-letters.py --file 01_Marker_Learning_Senior_Full_Stack_Engineer_Email.txt
```

To send, use `--send`. The program shows the complete recipient/subject list and requires typing `SEND N` (where N is the number of messages) before connecting. It sends sequentially; after each successful send, it moves that letter into `public/cover-letters/sent/`. If sending fails, it stops and leaves unsent letters in the ready folder. Recheck the archive before retrying if a connection fails after Gmail accepted a message.

```sh
python3 scripts/send-cover-letters.py --send
```

The sender refuses letters with unresolved draft warnings and detects source posts that explicitly prohibit AI-assisted application answers. It does not answer application questions or submit web forms.

## Test sending to yourself

Use `--to` to replace the recipient for a run without changing the `.txt` cover letter:

```sh
python3 scripts/send-cover-letters.py --file 01_Marker_Learning_Senior_Full_Stack_Engineer_Email.txt --to you@example.com
```

Preview the test delivery without sending:

```sh
python3 scripts/send-cover-letters.py --file 01_Marker_Learning_Senior_Full_Stack_Engineer_Email.txt --to you@example.com
```

To send the test copy through Gmail:

```sh
python3 scripts/send-cover-letters.py --file 01_Marker_Learning_Senior_Full_Stack_Engineer_Email.txt --to you@example.com --send
```

Test sends deliver to `--to` but:

- leave the original `To:` header and cover-letter file unchanged;
- do not move or archive the cover letter;
- remain subject to the normal `SEND N` confirmation and Gmail credentials;
- show the test recipient and original recipient in the preview.

Omit `--to` for a normal production send to the letter’s `To:` header.

## Review folders

Before a letter reaches `ready/`, it moves through:

1. `need review/` — initial draft and role research.
2. `ready/` — final approved copy only, directly consumed by the Gmail sender.

See `public/cover-letters/ready/README.md` for the final-check checklist.
