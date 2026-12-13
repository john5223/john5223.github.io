# Local job-application autofill

A small Chrome/Chromium Manifest V3 extension that fills recognized application fields from a profile stored in that browser's local extension storage. It is intentionally a form helper, not an application bot.

## Safety and scope

- It runs only after clicking the extension, on the active `http` or `https` tab. It requests `activeTab`, `scripting`, and `storage`; it has no all-sites host permission or network code.
- It fills only fields matched to known profile values. Unknown questions stay blank.
- Salary and work-authorization/sponsorship answers start blank. Set them in the popup only when you have confirmed the answer for the application.
- It never fills checkboxes (including privacy consent), submits forms, clicks application buttons, or handles passwords/CAPTCHAs. The separate resume action attaches only a file you explicitly choose and only after you click **Attach resume to this page**; it never submits the form.
- Your edited profile and explicitly selected resume are saved in `chrome.storage.local` for the browser profile where the extension is installed. They are not synchronized or sent by the extension itself. The resume is capped at 3 MiB and can be removed with **Clear saved resume**. Contact details and public profile links default from the portfolio; the optional phone-number field is blank by default and can be entered in the popup.

## Install in Chrome or Chromium

1. Open `chrome://extensions` and enable **Developer mode**.
2. Choose **Load unpacked** and select this directory.
3. Open a job application page in a normal browser tab and click the extension icon.
4. Review/edit the profile fields. Click **Save and fill this page**. If desired, choose a resume file in the popup and click **Attach resume to this page**. Inspect every populated answer and attachment, then complete consent and submission yourself.

The extension supports common contact, location, portfolio, salary, summary, trading-experience, and a few clearly worded experience/eligibility fields. It supports ordinary labeled text fields, text areas, radio groups, and native select controls; custom searchable dropdowns and other unsupported widgets are left untouched. Existing answers are preserved. It is deliberately conservative and needs new matching rules for other question styles. It does not work inside the VS Code integrated browser.

## Explicit resume attachment

- Choose the resume file in the popup once. The bytes and filename stay in this browser profile's local extension storage; they are not synced. The maximum file size is 3 MiB. Use **Clear saved resume** to remove the stored copy.
- Clicking **Attach resume to this page** first inspects accessible frames and proceeds only when exactly one clearly labeled `Resume` upload field is found. It will not target a cover-letter field or an “Autofill from resume” parser, and it leaves any already-selected file untouched. It dispatches the normal `input` and `change` events so application widgets can update. If no single safe match exists, attach the file manually.
- Hightouch embeds its Ashby application in a cross-origin frame. For that case, click **Enable embedded Ashby applications** to grant the extension optional access to `jobs.ashbyhq.com`; this is separate from the active-tab permission and can be revoked in Chrome's extension settings. Direct Ashby application tabs use the normal active-tab permission.
- File bytes are sent only to the active tab when you explicitly click the attach button. The extension does not submit the form or attach the file to any other application field. Review the selected filename on the application before continuing.

For a Workday application, open the application in a normal Chrome tab, sign in yourself, and let Chrome Password Manager fill the login if you choose. Then use the extension on the application form. The extension cannot read Chrome-saved credentials, does not fill passwords or authentication fields, and does not automate sign-in. Review all filled fields; complete custom dropdowns, eligibility questions, attachments, consent, and submission yourself.

## Workday work history

- The popup includes the eight resume-supported employers from newest to oldest. **Repair all Workday work-history rows** is enabled by default; uncheck it to skip repair. Existing profiles are migrated to this default once, and subsequent checkbox changes are preserved.
- The repair requires the Workday row count to exactly match the profile and checks each non-empty company name against the expected order before changing anything. A mismatch or unsupported row structure skips the entire work-history repair. Review **Inspect fields** first.
- For a validated page, the extension updates each row's company, title, role description, and month/year date controls. It does not modify location, current-employment checkboxes, or any Add/Delete/Save/Continue control. It never submits the application.
- The profile descriptions are resume-backed. They do not determine whether the current-employment checkbox should be selected; confirm that and any legal/eligibility answers yourself.

## Leidos application-question dropdowns

- The popup provides explicit settings for the Leidos application questions observed in its Workday flow, including government-employment status, U.S. work eligibility/sponsorship, education, clearance, disclosures, relocation, and contact consent.
- It also supports the observed gender, race/ethnicity, and protected-veteran voluntary self-identification dropdowns. These are blank by default; configure a choice or a non-disclosure option yourself. The legal terms/electronic-signature checkbox is never selected by the extension and must be reviewed and completed manually.
- Repository defaults are blank. This checkout can seed the answers you supplied—including U.S. work eligibility and no sponsorship—from `application-answers.local.json`; that file is ignored by Git and must remain local. The extension copies those configured answers into `chrome.storage.local` once, then popup edits persist there. Do not commit or share the private file.
- The extension does not infer legal status, government service, clearance, family relationships, willingness, or consent from the resume. Review the saved choices in the popup and change any answer that is no longer accurate.
- On a matching Workday question page, **Inspect fields** previews configured matches. **Save and fill this page** opens each matched dropdown sequentially, waits for its options, selects the exact configured option, then verifies Workday displays that selection before continuing. Unknown/unconfigured questions remain untouched. If an option fails to load or Workday does not confirm the value, processing stops and reports the failure beside the buttons. Review all answers and complete the form yourself; the extension does not click Save and Continue.

## Debugging Workday matching

1. Reload the unpacked extension at `chrome://extensions` after changing its files.
2. On the Workday application page, open the extension and click **Inspect fields** first. This is a dry run: it lists visible control labels, element types, Workday `data-automation-id` values, and whether a rule matched. With work-history repair enabled, it previews target field identities without returning current values or changing the page. Status and diagnostic messages appear immediately below the action buttons.
3. If a control is unmatched, compare its displayed label/automation ID with `TEXT_FIELD_RULES` in `autofill.mjs`; add a narrow label pattern and the right control kind rather than a broad match. Workday React updates can replace controls, so dispatch both `input` and `change` events when adding a supported setter.
4. If the control is a custom widget or its label is missing, inspect it manually with Chrome DevTools. Do not automate its clicks until the exact widget and behavior are understood; leave it for manual entry meanwhile.
5. Add a regression case to `test-autofill.mjs`, then run the test command below. Verify in Workday with **Inspect fields** before using **Save and fill this page**. Never test with **Submit** or other irreversible buttons.

`profile.mjs` contains the resume-backed work-history records. Keep dates at month precision, preserve employer attribution, and avoid adding unsupported experience. The inspection report is especially useful when Workday changes its markup.

## Tests

From the repository root, run:

```sh
node --test scripts/job-application-autofill/test-autofill.mjs
```
