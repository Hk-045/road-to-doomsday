# Road to Doomsday / The Doom Protocol, Vol. 04

Unofficial fan-made Marvel story companion. Static HTML, CSS and JavaScript, no npm or backend. All assets are in the root to match the existing Vercel repository.

## Update existing Vercel site
Upload and replace index.html, style.css, app.js and README.md in the repository root in ONE commit. Keep catalog.js and all other existing files. The same Vercel project automatically deploys the new commit. When ready, hard-refresh the live page. The existing progress-storage key is unchanged.

## Run locally
Run `python -m http.server 8000` from this folder, then open http://localhost:8000. The separate self-contained preview can be opened directly in a browser.

## Vol. 04 countdown upgrade
- Fixed target: 2026-12-18T00:00:00Z (start of the announced release date in UTC; not a confirmed showtime). Disney's official date: https://movies.disney.com/avengers-doomsday
- Four-unit hero countdown, compact sticky navigation and a persistent recap-reader status line. Updates once per second based on the device clock, and refreshes on returning to the tab.
- Green, amber and red urgency states; readiness-aware messages; an automatic date-reached state with no negative numbers.
- No progress schema or catalog changes. Existing Vol. 03 recaps and symbolic artwork are retained. This update is not the full editorial launch.

## Prior Vol. 03 features
- Cinematic emerald and gunmetal theme, original symbolic dossier artwork and a richer archive grid.
- 12 curated character and team journeys, with variant/continuity distinctions and completion status.
- 14 expanded English/Hinglish chapter recaps (six retained, eight new); existing 99-entry catalog remains intact.
- Panic Mode supports quick recaps or a mix of movie viewing and quick recaps, with an estimated minute budget. Only prerequisites in the selected preparation path are enforced; other links remain advisory.
- Downloadable personal readiness PNG from the footer. No sign-in or external media dependencies.
- Desktop/mobile interactions checked with Chromium in a self-contained preview. The actual hosted site and reload persistence need a live deployment test.

## Content status
Recaps are editorial drafts. 85 titles still have compact recaps or overview entries. Original geometric artwork is not official movie poster artwork. Do not represent the readiness score as an official Marvel assessment. The catalog includes selected legacy stories; future and recent releases still require an editorial audit. No unauthorized streaming links.

## References for this update
Disney+ countdown collection and announced release date: https://www.disneyplus.com/explore/articles/countdown-to-avengers-doomsday
Selected newer story details checked against:
- https://time.com/7281383/thunderbolts-end-credits-scenes/
- https://www.gamesradar.com/entertainment/marvel-movies/thunderbolts-ending-explained-mcu/
- https://www.gamesradar.com/entertainment/marvel-movies/fantastic-four-first-steps-ending-explained-galactus-franklin-power-cosmic-doomsday/
- https://parade.com/movies/black-panther-wakanda-forever-ending-explainer-spoiler
