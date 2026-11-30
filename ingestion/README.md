# Ingestion: catalog HTML → datasets

Turns a saved AWS re:Invent catalog page into the data for the offline app:

| File (in `ingestion/output/`) | Contents |
|---|---|
| `catalog.json` | Every session, public data only |
| `reinvent_catalog.xlsx` | The same sessions as a spreadsheet |
| `personal.json` | IDs of the sessions you reserved or favorited |

## Layout

```
ingestion/
  Event catalog - FULL.html    # cleaned catalog page (input)
  build_data.py                # builds the three output files
  catalog_parser.py            # HTML → session records
  catalog_to_excel.py          # sessions → XLSX
  clean_catalog_html.py        # strips a freshly saved page down to the session cards
  requirements.txt
  output/
```

## Setup (once, from the project root)

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r ingestion/requirements.txt
```

## Generate the data

```bash
source .venv/bin/activate
python3 ingestion/build_data.py
```

This reads `ingestion/Event catalog - FULL.html` and writes all three files in about 20 s. To use other inputs, pass one or more HTML files, e.g. `python3 ingestion/build_data.py pages/*.html`. A session found in several files is kept once.

## Data model

`catalog.json` holds one record per session, keyed by the catalog's session `id`:

```jsonc
{
  "generatedAt": "…",
  "sessions": [{
    "id": "1780441470141001GHJS",
    "code": "DVT206-R1", "baseCode": "DVT206",   // baseCode groups repeats
    "title": "…", "description": "…",
    "type": "Breakout session", "level": "200 – Intermediate", "sponsorTopic": null,
    "date": "2026-11-30",
    "start": "2026-11-30T08:30:00-08:00", "end": "2026-11-30T09:30:00-08:00",
    "venue": "Caesars Forum", "area": "Level 1", "room": "Forum 120 | …",
    "seatStatus": "walk-up",
    "walkUpOnly": true, "newLaunch": false, "livestream": false,
    "topics": [], "services": [], "roles": [], "areasOfInterest": [],
    "industries": [], "features": [], "labels": [],
    "speakers": [{ "name": "…", "title": "…" }]
  }]
}
```

`personal.json` only references sessions by `id`. Everything else about a session is in `catalog.json`:

```json
{ "generatedAt": "…", "reserved": ["1780441498076001GIbA"], "favorites": ["1789513462116001Liv5"] }
```

Missing values are `null` and missing lists are `[]`.

`seatStatus` is one of:

| Value | Meaning |
|---|---|
| `walk-up` | Walk-up only. No reservation needed, even though the catalog shows a "Reserve a seat" button. |
| `full` | Fully booked |
| `few-seats` | Reservable, few seats left |
| `available` | Reservable |
| `ended` | Session has ended |

## Saving the catalog HTML

1. Open the catalog in Chrome, clear filters and load all results.
2. Save the page with **Cmd + S**.
3. Clean it. This keeps only the session cards and removes scripts, styles and icons:
   ```bash
   python3 ingestion/clean_catalog_html.py ~/Downloads/"Event catalog.html" \
     -o "ingestion/Event catalog - FULL.html"
   ```
4. Run `python3 ingestion/build_data.py`.
