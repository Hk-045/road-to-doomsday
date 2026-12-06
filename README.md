# Road to Doomsday — The Doom Protocol / Vol. 02

A static, unofficial Marvel story companion. No npm install or server dependency. All files are at the repository root to match the existing Vercel deployment.

## Update the existing deployment

1. Upload/replace `index.html`, `style.css`, `app.js` and `expanded.js` together in the repository root. Keep `catalog.js` in the root (included here, unchanged). Commit once. No new Vercel project is needed.
2. Vercel will rebuild the connected repository. Hard refresh the deployed page after the build completes.
3. The existing localStorage key is unchanged so saved progress is retained on the same origin/device.

## Run locally

`python -m http.server 8000` (then visit http://localhost:8000), or use VS Code Live Server.

## Vol. 02 changes
- Interactive Endgame convergence diagram and nine selectable character/story threads, with movie and season nodes.
- Responsive stacked branch map on phones.
- Story connection labels, review indicators and expanded chapter-based recaps in English/Hinglish for Endgame, WandaVision, Loki S1/S2, Doctor Strange 2, and No Way Home.
- Existing 99-entry catalog, filters, completion, modes and recap budget planner preserved.
- Root-level asset paths; content generation script also adjusted for root layout.

## Editorial status
This is a development build. Six expanded recaps are original drafts, not independently fact-checked; the remaining titles retain compact recaps or labeled overview drafts. Poster tiles are original typography, not actual movie posters. Editorial priority is not an official chronology or guaranteed Doomsday prerequisite. Full content audit, time-budget planner improvements, achievements and public launch polish remain pending.
