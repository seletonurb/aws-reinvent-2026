"""Parse saved AWS re:Invent catalog HTML into session records.

One record per session card, keyed by the catalog's session id. Conventions:
dates/times are ISO 8601 (with UTC offset), multi-value fields are lists ([] when
absent), missing values are None, flags are booleans.
"""
import re
from collections import defaultdict
from datetime import datetime, timedelta
from pathlib import Path

from bs4 import BeautifulSoup

# Catalog badge key -> session field
LIST_FIELDS = {
    'topic': 'topics',
    'services': 'services',
    'role': 'roles',
    'areaofinterest': 'areasOfInterest',
    'industry': 'industries',
    'features': 'features',
    'sessionappendices': 'labels',
}
TEXT_FIELDS = {'type': 'type', 'level': 'level', 'sponsorsessionprimarytopic': 'sponsorTopic'}
FLAG_FIELDS = {'walkuponlysession': 'walkUpOnly', 'newlaunchsessions': 'newLaunch', 'livestream': 'livestream'}

UTC_OFFSETS = {'PST': '-08:00', 'PDT': '-07:00'}  # Las Vegas
CODE_RE = re.compile(r'\s*\(([A-Z]+\d+[A-Z0-9-]*)\)$')
TIME_RE = re.compile(r'(\d{1,2}:\d{2})\s*([AP]M)', re.I)


def _text(node, selector):
    el = node.select_one(selector)
    return (el.get_text(' ', strip=True) or None) if el else None


def _badges(card):
    badges = defaultdict(list)
    for el in card.select('.badges .badge'):
        value = el.get_text(' ', strip=True)
        for cls in el.get('class', []):
            key = cls.removeprefix('badge-attribute-')
            if key != cls and value and value not in badges[key]:
                badges[key].append(value)
    return badges


def _speakers(card):
    speakers = []
    for p in card.select('.speaker-details p'):
        name = _text(p, '.speaker-trigger')
        full = p.get_text(' ', strip=True)
        title = full[len(name):].strip(' ,') if name and full.startswith(name) else full
        speakers.append({'name': name or title, 'title': (title or None) if name else None})
    return speakers


def _times(raw_date, raw_time, year):
    """'Monday, Nov 30' + '8:30 AM - 9:30 AM PST' -> ('2026-11-30', start ISO, end ISO)."""
    try:
        day = datetime.strptime(f'{raw_date} {year}', '%A, %b %d %Y')
    except (TypeError, ValueError):
        return None, None, None
    times = TIME_RE.findall(raw_time or '')
    if len(times) != 2:
        return day.date().isoformat(), None, None
    offset = next((o for tz, o in UTC_OFFSETS.items() if raw_time.endswith(tz)), '')
    start, end = (datetime.combine(day, datetime.strptime(t + ap.upper(), '%I:%M%p').time())
                  for t, ap in times)
    if end < start:
        end += timedelta(days=1)
    return day.date().isoformat(), start.isoformat() + offset, end.isoformat() + offset


def _seat_status(button_text, walk_up, few_seats):
    """walk-up | full | few-seats | available | ended — ignores your own reservation."""
    status = (button_text or '').lower()
    if 'ended' in status:
        return 'ended'
    if walk_up:
        return 'walk-up'  # no reservation needed, even if the catalog shows "Reserve a seat"
    if status == 'full':
        return 'full'
    return 'few-seats' if few_seats else 'available'


def parse_card(card, year):
    """Return (session, personal) for one catalog card."""
    badges = _badges(card)
    title = _text(card, '.title-text') or ''
    m = CODE_RE.search(title)
    code = m.group(1) if m else None
    if m:
        title = title[:m.start()]
    slot = card.select_one('.session-actions > li') or card  # cards have exactly one time slot
    date, start, end = _times(_text(slot, '.session-date'), _text(slot, '.session-time'), year)
    location = [p.strip() for p in (_text(slot, '.session-location') or '').split('|') if p.strip()]
    button = _text(slot, '.session-main-action .mdBtnR-text')
    walk_up = bool(badges['walkuponlysession'])
    fav = card.select_one('.favorite-session')

    session = {
        'id': card.get('data-session-id') or code,
        'code': code,
        'baseCode': code.split('-')[0] if code else None,  # groups repeats: DVT206, DVT206-R1
        'title': title.strip() or None,
        'description': _text(card, '.abstract-component .description'),
        **{field: '; '.join(badges[key]) or None for key, field in TEXT_FIELDS.items()},
        'date': date,
        'start': start,
        'end': end,
        'venue': location[0] if location else (badges['venue'] or [None])[0],
        'area': location[1] if len(location) > 1 else None,
        'room': ' | '.join(location[2:]) or None,
        'seatStatus': _seat_status(button, walk_up, bool(_text(slot, '.capacity-indicator'))),
        **{field: bool(badges[key]) for key, field in FLAG_FIELDS.items()},
        **{field: badges[key] for key, field in LIST_FIELDS.items()},
        'speakers': _speakers(card),
    }
    personal = {
        'reserved': (button or '').lower().startswith('unreserve'),
        'favorite': bool(fav and fav.get('aria-pressed') == 'true'),
    }
    return session, personal


def parse_files(paths: list[Path], year: int):
    """Return (sessions sorted by start time, personal {'reserved': [ids], 'favorites': [ids]}).
    A session found in several files is kept once (the last file wins)."""
    sessions, personal = {}, {}
    for path in paths:
        cards = BeautifulSoup(path.read_bytes(), 'lxml').select('li.catalog-result.session-result')
        for card in cards:
            session, mine = parse_card(card, year)
            sessions[session['id']] = session
            personal[session['id']] = mine
        print(f'{path.name}: {len(cards)} cards')
    ordered = sorted(sessions.values(), key=lambda s: (s['start'] or '~', s['venue'] or '', s['title'] or ''))
    return ordered, {
        'reserved': [s['id'] for s in ordered if personal[s['id']]['reserved']],
        'favorites': [s['id'] for s in ordered if personal[s['id']]['favorite']],
    }
