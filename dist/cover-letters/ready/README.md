# Ready cover letters

The `ready/` folder contains final `.txt` emails approved for the Gmail sender.

## Workflow

1. **Need review**: initial role triage and first draft.
2. **Ready**: final copy is reviewed and approved for sending.

Before placing a draft in `ready/`:

- Verify the recipient and subject exactly.
- Confirm every job-specific claim is evidence-supported.
- Remove `DRAFT`, `DO NOT SEND`, bracketed reminders, and unresolved placeholders.
- Confirm the `-------------------` separator appears after the email body.
- Confirm the correct résumé PDF will be attached.
- Confirm the source post does not prohibit AI-assisted application answers.
- Read the complete email outside the source-post context.

The Gmail sender reads only `.txt` files directly inside `ready/`.

Preview the staged send batch without sending:

```sh
python3 scripts/send-cover-letters.py
```

Preview one staged file:

```sh
python3 scripts/send-cover-letters.py --file 01_Marker_Learning_Senior_Full_Stack_Engineer_Email.txt
```
