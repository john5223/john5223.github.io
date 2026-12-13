# Portfolio source and resume guidance

## Source of truth
- Resume and project entries live in `config.ts` under `siteConfig.experience`, `siteConfig.projects`, `siteConfig.skills`, and `siteConfig.education`.
- `components/Experience.astro` renders experience bullets; `components/Projects.astro` renders project descriptions and skills. Prefer updating configuration over hard-coding resume content in components.
- Downloadable DOCX/PDF files in `public/` are separate artifacts. Do not edit or regenerate them during website-only changes unless explicitly requested.

## Accuracy
- Preserve the user's stated titles and employment dates. Do not infer employment dates from Git history; ask when dates or role attribution conflict.
- Keep claims factual and supported by project source, tests, documentation, or user-provided resume content. Do not invent metrics, outcomes, ownership, or technologies.
- Distinguish implemented features from planned or experimental work. For the candlestick project, verify claims against the `homma` source and tests when available.
- Keep bullets concise, action-oriented, non-duplicative, and in consistent past tense for completed work.
- Preserve existing links and HTML markup in configured bullet strings; renderers use `set:html` for those strings.

## Workflow
- Read the relevant source and inspect the Git diff before editing; preserve unrelated or user-authored changes.
- After editing, run editor diagnostics and `git diff --check`.
- For requested website-code changes, run `npm run build` when practical. Report toolchain failures separately from code errors; do not modify dependencies or lockfiles just to work around a local runtime issue unless requested.
- Make website-only changes unless the user explicitly requests downloadable-resume or other asset updates.
- For DOCX/PDF generation, follow `scripts/AGENTS.md`.
