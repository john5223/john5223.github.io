# Resume generator guidance

- Only regenerate downloadable resume files when explicitly requested. The source sections are `siteConfig.experience`, `siteConfig.projects`, and `siteConfig.education` in `src/config.ts`; keep the existing summary and skills unless asked to change them.
- Run `npm run resume:generate` from the website repository to update both downloadable files. Use `npm run resume:generate:ruby` or `npm run resume:generate:python` to select a backend explicitly.
- The generator uses `public/JohnCurranJr-Resume-2026.docx` as the layout template. Preserve paragraph and heading styles, bullet numbering, emphasis, and date alignment. Keep employers and role titles bold, omit punctuation after employer names, and preserve requested section/entry spacing. Do not recreate the document as plain text or HTML.
- The generator exports PDF through Apple Pages on macOS or headless LibreOffice on Linux. Linux requires `libreoffice` (or `LIBREOFFICE_BIN=soffice`). Pagination can differ by exporter; inspect for split headings and orphaned content.
- Before changing the template/layout, back up the DOCX outside `public/`. Keep temporary files out of deployable `public/`.
- `generate-resume.mjs` loads `src/config.ts`, selects a backend, and coordinates output/export. `generate-resume-docx.rb` and `generate-resume-docx.py` update WordprocessingML while reusing template styles; keep both backends behaviorally aligned.
- Validate generated DOCX integrity and extracted text. Inspect PDF page count and pagination, and confirm key names, dates, and descriptions appear in both outputs.
