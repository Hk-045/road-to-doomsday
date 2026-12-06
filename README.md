# Road to Doomsday — The Doom Protocol

An independent fan-made, static browser application. Emerald green, gunmetal and black visual identity with original vector artwork. No external image assets, packages, API keys or backend required. The project is not affiliated with Marvel, Disney or Sony.

## Run locally

Open `index.html` directly in Chrome, or use VS Code Live Server. For a normal HTTP origin, open a terminal inside this directory and run:

```bash
python -m http.server 8000
```

Open http://localhost:8000. No `npm install` required.

## Structure

```
road-to-doomsday/
  index.html          # semantic page, navigation and inline hero SVG
  src/
    style.css         # layout, theme, responsive design
    app.js            # roadmap, modal, search, progress, modes
    catalog.js        # generated title data used by the browser
    base.json         # original eight title drafts
    films.txt         # editable bilingual movie data
    series.txt        # editable bilingual show data
    legacy.txt        # editable other-universe data
  build.py            # regenerates catalog.js from editable sources
  README.md
  vercel.json
```

Edit the pipe-separated source data, not generated catalog.js, then run `python build.py`. The `build.py` script does not fetch data online. Each row carries English and Hinglish editorial text, characters and prerequisites. For new titles add their IDs to the curated `seq` list and check references. No pipes inside values. The initial eight entries are in `base.json`.

## Vercel deployment

1. Create a GitHub repository and upload **the contents** of this directory (keep index.html at the root).
2. Sign in to Vercel, choose Add New > Project, and import that repository.
3. Select Framework Preset **Other**. Leave build command empty; no install command needed. Use repository root as Root Directory; output is the project root (use default static behavior or `.` if required).
4. Deploy. Open the generated HTTPS URL; test search, title details, progress after reload and mobile display.
5. Push subsequent commits to redeploy.

Alternative: upload the folder to a static hosting service such as Netlify Drop (https://app.netlify.com/drop). No login or hosting credentials are included. Deployment has not been performed by the assistant.

## Content and release status

99 entries: 38 MCU theatrical films through Spider-Man: Brand New Day, selected seasons/specials/shorts, and selected legacy/alternate universe stories. The catalog is not a complete inventory of every Marvel adaptation ever released. Compact English/Hinglish recaps are initial original editorial drafts, not the planned 3–5-minute polished summaries; seven entries are flagged as provisional/overview and cannot be marked recapped. Watched remains available. Before public launch, independently verify every entry, dates, runtimes and narrative links; add full-length recaps, post-credit breakdowns and remaining relevant legacy titles. The display order by release uses release year and curated within-year position, not exact release dates. Chronological order is not implemented. Story arc map is a curated learning view, not a complete draggable dependency graph. Progress uses one status per entry and device-local storage; export is supported, import/cloud sync not implemented. The countdown uses the global scheduled date, not regional showtimes. Official pick badges refer to the Disney+ selection, with Loki represented by two seasons. Other recommendations are editorial.

References used for the catalog direction and selected recent details:
- https://www.disneyplus.com/explore/articles/countdown-to-avengers-doomsday
- https://movies.disney.com/avengers-doomsday
- https://www.disneyplus.com/explore/articles/marvel-visionquest
- https://www.9to5marvel.com/visionquest/
- https://en.wikipedia.org/wiki/Spider-Man:_Brand_New_Day
- https://www.gamesradar.com/entertainment/marvel-tv-shows/wonder-man-ending-explained/
- https://www.gamesradar.com/entertainment/marvel-movies/fantastic-four-first-steps-ending-galactus-franklin-power-cosmic-doomsday/
- User-supplied Marvel watchlist PDFs (RamsBlend), treated as fan-curated references, not official chronology.

Do not add posters or other copyrighted artwork without suitable rights/permissions. No film streaming links are provided.
