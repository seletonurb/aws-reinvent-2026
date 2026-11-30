"""Write the public session list to a sortable Excel workbook."""
from datetime import datetime
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.table import Table, TableStyleInfo

SEAT_LABELS = {
    'walk-up': 'Walk-up only (no reservation)',
    'full': 'Full',
    'few-seats': 'Few seats left',
    'available': 'Seats available',
    'ended': 'Ended',
}


def _dt(iso):
    return datetime.fromisoformat(iso) if iso else None


def _join(values):
    return '; '.join(values) or None


def _yes(flag):
    return 'Yes' if flag else 'No'


def _minutes(s):
    return int((_dt(s['end']) - _dt(s['start'])).total_seconds() // 60) if s['start'] and s['end'] else None


# (header, value, column width, number format)
COLUMNS = [
    ('Date', lambda s: _dt(s['date']).date() if s['date'] else None, 12, 'yyyy-mm-dd'),
    ('Day', lambda s: _dt(s['date']).strftime('%A') if s['date'] else None, 12, None),
    ('Start', lambda s: _dt(s['start']).time() if s['start'] else None, 9, 'hh:mm'),
    ('End', lambda s: _dt(s['end']).time() if s['end'] else None, 9, 'hh:mm'),
    ('Duration (min)', _minutes, 14, None),
    ('Code', lambda s: s['code'], 14, None),
    ('Title', lambda s: s['title'], 48, None),
    ('Type', lambda s: s['type'], 18, None),
    ('Level', lambda s: s['level'], 18, None),
    ('Seat status', lambda s: SEAT_LABELS.get(s['seatStatus'], s['seatStatus']), 26, None),
    ('Venue', lambda s: s['venue'], 18, None),
    ('Area', lambda s: s['area'], 16, None),
    ('Room', lambda s: s['room'], 27, None),
    ('Topics', lambda s: _join(s['topics']), 27, None),
    ('AWS services', lambda s: _join(s['services']), 27, None),
    ('Target audience', lambda s: _join(s['roles']), 27, None),
    ('Areas of interest', lambda s: _join(s['areasOfInterest']), 27, None),
    ('Industries', lambda s: _join(s['industries']), 20, None),
    ('Features', lambda s: _join(s['features']), 27, None),
    ('Labels', lambda s: _join(s['labels']), 20, None),
    ('Walk-up only', lambda s: _yes(s['walkUpOnly']), 13, None),
    ('New launch', lambda s: _yes(s['newLaunch']), 12, None),
    ('Livestream', lambda s: _yes(s['livestream']), 12, None),
    ('Sponsor topic', lambda s: s['sponsorTopic'], 18, None),
    ('Speakers', lambda s: _join([', '.join(filter(None, (p['name'], p['title']))) for p in s['speakers']]), 48, None),
    ('Description', lambda s: s['description'], 48, None),
    ('Session ID', lambda s: s['id'], 22, None),
]


def _safe(v):  # prevent formula injection from catalog text
    return "'" + v if isinstance(v, str) and v[:1] in ('=', '+', '-', '@') else v


def write_xlsx(sessions: list[dict], output: Path):
    wb = Workbook()
    ws = wb.active
    ws.title = 'Catalog'
    ws.append([c[0] for c in COLUMNS])
    for s in sessions:
        ws.append([_safe(value(s)) for _, value, _, _ in COLUMNS])
    last = len(sessions) + 1
    for i, (_, _, width, fmt) in enumerate(COLUMNS, start=1):
        col = get_column_letter(i)
        ws.column_dimensions[col].width = width
        if fmt:
            for (cell,) in ws[f'{col}2:{col}{last}']:
                cell.number_format = fmt
    table = Table(displayName='Catalog', ref=f'A1:{get_column_letter(len(COLUMNS))}{last}')
    table.tableStyleInfo = TableStyleInfo(name='TableStyleMedium2', showRowStripes=True)
    ws.add_table(table)
    for cell in ws[1]:
        cell.fill = PatternFill('solid', fgColor='232F3E')
        cell.font = Font(bold=True, color='FFFFFF')
    ws.freeze_panes = 'A2'
    output.parent.mkdir(parents=True, exist_ok=True)
    wb.save(output)
