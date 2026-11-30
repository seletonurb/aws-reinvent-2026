# AWS re:Invent 2026 — Offline Event Catalog

A single-page offline browser for the re:Invent 2026 session catalog. You can search it, filter it, switch between list and card views, and mark favorites.

```
ingestion/   Python: saved catalog HTML → catalog.json, personal.json, XLSX  (see ingestion/README.md)
web/         Next.js site that reads ingestion/output/*.json
```

The site never runs the ingestion step. It reads the latest `catalog.json` and `personal.json` from `ingestion/output/`.

## Start the website

Requires Node.js 20 or later.

```bash
cd web
npm install        # once
npm run dev        # http://localhost:3000
```

In dev mode, every page load reads the current files in `ingestion/output/`. After re-running the ingestion step, reload the page.

### Offline build

```bash
cd web
npm run build      # writes a static site to web/out/ (the data is copied in)
npm start          # serves web/out/ at http://localhost:3000
```

`web/out/` has no server code and makes no external API calls, so you can serve it from any static file server.

## Using the site

- **Default view:** today's sessions (if today is an event day), excluding full ones.
- **Filters:** dates, venue, walk-up only or reservation, and status (available, few seats left, walk-up only, full, ended).
- **"My sessions":** shows only your favorites and reservations.
- **Search:** matches title, session code and description.
- **Sorting:** the date button switches between earliest first and latest first. It sorts by start time.
- **List view / Card view:** switches the layout. There's no pagination: every matching session is shown.
- **Favorites (♥):** start from `personal.json`. Changes you make are saved in this browser's local storage. Reserved sessions show a "Reserved" status.

Styles and logos come from the saved catalog page (`web/public/vendor/`). That CSS loads the Amazon Ember fonts from AWS's servers when you're online. Offline, the browser uses a fallback font and everything else works.
