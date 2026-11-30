#!/usr/bin/env python3
"""Reduce a saved catalog page to a small, valid HTML file holding only the session cards.

Drops scripts, styles, icons, page chrome and account content; keeps everything
catalog_parser.py reads, so the cleaned file parses to identical sessions.
"""
import argparse
from pathlib import Path

from bs4 import BeautifulSoup

DROP_TAGS = ['script', 'style', 'svg', 'noscript', 'img', 'link']
DROP_ATTRS = {'data-test', 'data-analytics-name', 'aria-hidden', 'aria-haspopup', 'title'}

TEMPLATE = """<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>AWS re:Invent {year} — Event catalog (session cards only)</title>
</head>
<body>
<ul class="search-results">
{cards}
</ul>
</body>
</html>
"""


def clean(src: Path, year: int) -> tuple[str, int]:
    soup = BeautifulSoup(src.read_bytes(), 'lxml')
    cards = soup.select('li.catalog-result.session-result')
    for card in cards:
        for tag in card.find_all(DROP_TAGS):
            tag.decompose()
        for tag in [card, *card.find_all(True)]:
            for attr in DROP_ATTRS & set(tag.attrs):
                del tag[attr]
    return TEMPLATE.format(year=year, cards='\n'.join(str(c) for c in cards)), len(cards)


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('html', type=Path, help='Saved catalog HTML')
    p.add_argument('-o', '--output', type=Path, required=True)
    p.add_argument('--year', type=int, default=2026)
    args = p.parse_args()
    html, n = clean(args.html, args.year)
    if not n:
        p.error('No session cards found.')
    args.output.write_text(html, encoding='utf-8')
    print(f'{n} cards: {args.html.stat().st_size:,} -> {args.output.stat().st_size:,} bytes ({args.output})')


if __name__ == '__main__':
    main()
