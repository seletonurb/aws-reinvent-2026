#!/usr/bin/env python3
"""Build the app datasets from saved catalog HTML:

  catalog.json           public sessions
  reinvent_catalog.xlsx  same sessions, as a spreadsheet
  personal.json          ids of the sessions you reserved / favorited
"""
import argparse
import json
from datetime import datetime, timezone
from pathlib import Path

from catalog_parser import parse_files
from catalog_to_excel import write_xlsx

HERE = Path(__file__).parent


def write_json(data: dict, path: Path):
    doc = {'generatedAt': datetime.now(timezone.utc).isoformat(timespec='seconds'), **data}
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding='utf-8')
    print(f'Wrote {path}')


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument('html', nargs='*', type=Path, default=[HERE / 'Event catalog - FULL.html'],
                   help='Saved catalog HTML file(s). Default: ingestion/Event catalog - FULL.html')
    p.add_argument('-o', '--out-dir', type=Path, default=HERE / 'output')
    p.add_argument('--year', type=int, default=2026)
    args = p.parse_args()

    sessions, personal = parse_files(args.html, args.year)
    if not sessions:
        p.error('No session cards found. Save the rendered catalog after loading its results.')

    args.out_dir.mkdir(parents=True, exist_ok=True)
    write_json({'sessions': sessions}, args.out_dir / 'catalog.json')
    write_json(personal, args.out_dir / 'personal.json')
    write_xlsx(sessions, args.out_dir / 'reinvent_catalog.xlsx')
    print(f"Wrote {args.out_dir / 'reinvent_catalog.xlsx'}")
    print(f"{len(sessions)} sessions, {sum(s['start'] is None for s in sessions)} without a time; "
          f"{len(personal['reserved'])} reserved, {len(personal['favorites'])} favorites")


if __name__ == '__main__':
    main()
