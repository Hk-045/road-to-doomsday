# Road to Doomsday — Vol. 06 / The Character Codex

Unofficial Marvel fan companion. Static HTML, CSS and JavaScript. No npm or backend required. Existing progress-storage key is preserved.

## Deploy the update
Extract the UPDATE ZIP and upload all its files to the existing repository root in a single commit. Replace matching files. Keep previous project files. All HTML references use root-relative filenames via `./`. Vercel auto-deploys. Refresh the live site and verify title opening, language toggles, the countdown and saved progress.

## Local preview
`python -m http.server 8000` from the project folder, then open `http://localhost:8000`. The standalone HTML preview includes the CSS and JavaScript inline for easy viewing; supporting source/credits links and favicon are separate in the full project.

## Vol. 05 changes
- 52 newly written chapter-wise bilingual dossiers, plus 14 prior entries: 66 in total, including all 38 MCU theatrical films.
- All 99 entries preserved; 33 titles still have compact recaps/overviews. Full independent editorial review remains pending. Recent Brand New Day and VisionQuest ending checks are documented in content-sources.txt. Reading time is estimated based on words, not a promised 3–5 minutes for every title.
- Expanded-story filter, direct spoiler-safe title links, backup restore with validation and confirmation, slash-to-search shortcut, metadata and original favicon.
- Original symbolic illustrations and new subtle timeline fractures; official posters are not included because usage rights have not been established.
- Retains connected movie/series timelines, 12 character journeys, Panic Mode, downloadable achievement, local progress and the release-date countdown (2026-12-18T00:00:00Z, not a universal showtime).

## Content editing
`catalog.js` and `expanded.js` are the runtime content files; `new-recaps.txt` is a source record of the new stories, not required at runtime. Do not run the old build.py without reapplying the Vol.05 catalog changes; it regenerates catalog.js from earlier text files. See content-sources.txt for editorial notes.

## Production status
This is a candidate upgrade, not a fully reviewed public release. Compact titles, complete editorial verification, licensed poster assets and hosted deployment QA are still outstanding.

## Vol. 06 Character Codex
44 curated character profiles, alias and actor search, hero/variant filters, bilingual character introductions, powers, selected story connections, inline recap character links and return-to-reading dialogs. Original vector identifiers are not actual photographs. The default build does not embed studio stills. For approved photos, place files under `assets/characters/` and set `window.CHARACTER_PHOTOS` in codex.js to map character IDs to relative image paths (for example `"iron-man": "./assets/characters/iron-man.webp"`). Record source and license; images fall back to illustrations if unavailable.

The Vol. 06 update contains index.html, style.css, app.js, codex.js, codex-ui.js, codex-data.txt and README.md. Upload to existing repository root, keeping all prior files. Remaining 33 expanded recaps, licensed photos/posters, and hosted QA are not included in this character-focused update.
