# victorcmoraes.dev

Personal portfolio for Victor de Moraes.

Software Engineer focused on backend systems, API integrations, workflow automation, operational data, and production-ready software.

## Stack

- Astro 5, Tailwind CSS 4, MDX
- Deployed to Cloudflare Workers (`@astrojs/cloudflare` + `wrangler deploy`)
- Resume PDFs generated with LaTeX and committed to `public/`

## One source for site and resume

The site pages and both resume PDFs are built from the same files:

| What | Where |
| --- | --- |
| Name, contact, headline, summary, sections to include | `src/data/cv-data.json` |
| Experience | `src/content/work/{en,pt}/` |
| Projects and case studies, one file per language (`cvOrder`, `cvTitle`, `cvBullets` feed the PDF) | `src/content/projects/{en,pt}/<slug>/` |
| Skill groups | `src/content/skills/{en,pt}/` |
| Education | `src/content/education/{en,pt}/` |
| PDF layout (preamble only) | `src/lib/latex/resume.tex`, `src/lib/latex/curriculo.tex` |

After changing any of them, regenerate and commit the PDFs:

```sh
npm run build:resume            # needs pdflatex or tectonic on PATH
TECTONIC=/path/to/tectonic npm run build:resume
```

`scripts/resume-inputs.sha256` records which sources the committed PDFs came from. A build on a host without LaTeX keeps the committed PDFs only if that hash still matches, and fails otherwise, so an outdated resume cannot be deployed by accident. `RESUME_ALLOW_STALE=1` overrides the check.

## Local Development

```sh
npm install
ASTRO_TELEMETRY_DISABLED=1 npm run dev
```

## Build and deploy

```sh
ASTRO_TELEMETRY_DISABLED=1 npm run build
npm run deploy
```

## Domain

Primary domain:

```text
victorcmoraes.dev
```
