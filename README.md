# AWS re:Invent 2026 — Offline Event Catalog

A single-page offline browser for the re:Invent 2026 session catalog. You can search it, filter it, switch between list and card views, and mark favorites.

```
ingestion/   Python: saved catalog HTML → catalog.json, personal.json, XLSX  (see ingestion/README.md)
web/         Next.js site that reads ingestion/output/*.json
```

The site never runs the ingestion step. It reads the latest `catalog.json` and `personal.json` from `ingestion/output/`.

## Start the website

Requires Node.js 20 or later and pnpm (`npm install -g pnpm` or `corepack enable`).

```bash
cd web
pnpm install       # once
pnpm dev           # http://localhost:3000
```

In dev mode, every page load reads the current files in `ingestion/output/`. After re-running the ingestion step, reload the page.

### Offline build

```bash
cd web
pnpm build         # writes a static site to web/out/ (the data is copied in)
pnpm start         # serves web/out/ at http://localhost:3000
```

`web/out/` has no server code and makes no external API calls, so you can serve it from any static file server.

The browser downloads `catalog.json` once and keeps it in its cache. A new copy is downloaded only when you rebuild with a changed catalog (the build stores a hash of the file). `personal.json` and `plan.json` are small and load fresh every time. In dev mode the catalog isn't cached, so a re-run of the ingestion shows up on reload.

## Using the site

- **Default view:** today's sessions (if today is an event day), excluding full ones, at all venues.
- **Filter bar:** a search box, then one row of filters (dates, status, venue, walk-up or reservation, "My sessions") that scrolls sideways instead of wrapping. Applied filters show as removable chips below the bar, with "Clear all".
- **Venues:** Caesars Forum, Caesars Palace, MGM Grand, Wynn/Encore and Venetian. Smaller venues inside these hotels count as the hotel. Sessions elsewhere (e.g. Allegiant Stadium) appear only when all five venues are selected.
- **Search:** matches title, session code and description.
- **Sorting:** the "Date ↑/↓" button sorts by start time.
- **List / Cards:** the icon toggle on the right switches the layout. There's no pagination: every matching session is shown. In list view, date, type and status are colored chips, and the table scrolls sideways to show descriptions.
- **Favorites (♥):** start from `personal.json`. Changes you make are saved in this browser's local storage. Reserved sessions show a "Reserved" status.
- **My plan (`/plan`):** your day-by-day schedule from `ingestion/output/plan.json` (`{ days: [{ date, title, summary, notes[], items[], backup[] }] }`). There's one tab per day, opening on today. Rows show colored venue chips and catalog chips with ♥ for linked sessions, and the current time slot is highlighted. On mobile, rows stack into cards. If the file is missing, the page says so.

The components (filter bar, chips, table) follow the portal-carreiras web app and use Tailwind CSS. The colors and logos are the AWS re:Invent 2026 catalog's (`web/app/globals.css`, `web/public/logos/`). Nothing is loaded from the internet.
