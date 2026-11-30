'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Heart, LayoutGrid, List } from 'lucide-react';
import FilterBar, { FilterTrigger, cn } from './FilterBar';

const STATUS_LABELS = {
  available: 'Seats available',
  'few-seats': 'Few seats left',
  'walk-up': 'Walk-up only',
  full: 'Full',
  ended: 'Ended',
};
const DEFAULT_STATUSES = Object.keys(STATUS_LABELS).filter((s) => s !== 'full');
const FAVORITES_KEY = 'reinvent2026.favorites'; // { added: [ids], removed: [ids] } on top of personal.json

// Venue filter: the five campus venues; "X (located in The Venetian)" counts as Venetian, etc.
const VENUES = ['Caesars Forum', 'Caesars Palace', 'MGM Grand', 'Wynn/Encore', 'Venetian'];
const VENUE_KEYWORDS = { 'Caesars Forum': 'Caesars Forum', 'Caesars Palace': 'Caesars Palace', 'MGM Grand': 'MGM', 'Wynn/Encore': 'Wynn', Venetian: 'Venetian' };
const venueGroup = (s) => VENUES.find((v) => s.venue?.includes(VENUE_KEYWORDS[v]));

// Chip colors: portal-carreiras' semantic palette (soft background + strong text).
const PALETTE = {
  green: 'bg-success-soft text-success-strong',
  blue: 'bg-info-soft text-info-strong',
  yellow: 'bg-warning-soft text-warning-strong',
  red: 'bg-destructive-soft text-destructive-strong',
  purple: 'bg-purple-soft text-purple-strong',
  orange: 'bg-orange-soft text-orange-strong',
  teal: 'bg-teal-soft text-teal-strong',
  gray: 'bg-neutral-soft text-neutral-strong',
};
const STATUS_PALETTE = { available: 'green', 'few-seats': 'orange', 'walk-up': 'blue', full: 'red', ended: 'gray', reserved: 'purple' };
const TYPE_PALETTE = ['blue', 'green', 'yellow', 'purple', 'orange', 'teal', 'gray'];

function typePalette(type = '') {
  let hash = 0;
  for (const ch of type) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TYPE_PALETTE[hash % TYPE_PALETTE.length];
}

// ---------- formatting (times are kept in event time, as written in the catalog) ----------
const fmtDay = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const fmtDayMonth = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`; // DD/MM

function fmtTime(iso) {
  if (!iso) return '';
  const [h, m] = iso.slice(11, 16).split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const fmtRange = (s) => (s.start ? `${fmtTime(s.start)} – ${fmtTime(s.end)}` : 'Time TBA');
const fmtPlace = (s) => [s.venue, s.area, s.room].filter(Boolean).join(' · ');
const todayIso = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

// ---------- favorites: personal.json favorites + local changes saved in the browser ----------
function useFavorites(personal) {
  const [changes, setChanges] = useState({ added: [], removed: [] });
  useEffect(() => {
    const saved = localStorage.getItem(FAVORITES_KEY);
    if (saved) setChanges(JSON.parse(saved));
  }, []);

  const favorites = useMemo(() => {
    const set = new Set([...(personal?.favorites ?? []), ...changes.added]);
    changes.removed.forEach((id) => set.delete(id));
    return set;
  }, [personal, changes]);

  function toggle(id) {
    const without = (list) => list.filter((x) => x !== id);
    const next = favorites.has(id)
      ? { added: without(changes.added), removed: [...without(changes.removed), id] }
      : { added: [...without(changes.added), id], removed: without(changes.removed) };
    setChanges(next);
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  }

  return [favorites, toggle];
}

// ---------- page ----------
export default function Catalog() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState(null);
  const [newestFirst, setNewestFirst] = useState(false);
  const [view, setView] = useState('cards');

  const [favorites, toggleFavorite] = useFavorites(data?.personal);
  const reserved = useMemo(() => new Set(data?.personal.reserved ?? []), [data]);
  const search = useDeferredValue((filters?.query ?? '').trim().toLowerCase());
  const set = (key, value) => setFilters((f) => ({ ...f, [key]: value }));

  useEffect(() => {
    Promise.all(['catalog', 'personal'].map((f) => fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/data/${f}.json`).then((r) => r.json())))
      .then(([catalog, personal]) => {
        setData({ sessions: catalog.sessions, personal });
        setFilters(defaultFilters(catalog.sessions));
      })
      .catch((e) => setError(String(e)));
  }, []);

  const options = useMemo(
    () => ({
      days: unique(data?.sessions.map((s) => s.date)).map((d) => ({ value: d, label: fmtDay(d) })),
      statuses: Object.entries(STATUS_LABELS).map(([value, label]) => ({ value, label })),
      venues: VENUES.map((v) => ({ value: v, label: v })),
    }),
    [data],
  );

  const visible = useMemo(() => {
    if (!data || !filters) return [];
    const allVenues = filters.venues.size === VENUES.length; // then sessions at other venues show too
    const list = data.sessions.filter(
      (s) =>
        filters.days.has(s.date) &&
        filters.statuses.has(s.seatStatus) &&
        (allVenues || filters.venues.has(venueGroup(s))) &&
        (!filters.walkUp || s.walkUpOnly === (filters.walkUp === 'yes')) &&
        (!filters.mineOnly || favorites.has(s.id) || reserved.has(s.id)) &&
        (!filters.reservedOnly || reserved.has(s.id)) &&
        (!search || `${s.title} ${s.code} ${s.description}`.toLowerCase().includes(search)),
    );
    // ISO times sort correctly as text; sessions without a time go last.
    list.sort((a, b) => (a.start ?? '~').localeCompare(b.start ?? '~'));
    return newestFirst ? list.reverse() : list;
  }, [data, filters, favorites, reserved, search, newestFirst]);

  if (error) return <p className="py-10 text-sm text-destructive">Could not load the catalog data ({error}). Run the ingestion step first.</p>;
  if (!data || !filters) return <p className="py-10 text-sm text-muted-foreground">Loading catalog…</p>;

  const itemProps = (s) => ({
    session: s,
    favorite: favorites.has(s.id),
    status: reserved.has(s.id) ? 'reserved' : s.seatStatus,
    onToggleFavorite: () => toggleFavorite(s.id),
  });

  return (
    <div className="flex flex-col gap-4">
      <FilterBar
        filters={filters}
        set={set}
        options={options}
        onClearAll={() => setFilters(allFilters(options))}
        actions={
          <>
            <span className="whitespace-nowrap text-sm text-muted-foreground">
              {visible.length} of {data.sessions.length}
            </span>
            <FilterTrigger active={false} onClick={() => setNewestFirst(!newestFirst)} title="Sort by start time">
              {newestFirst ? <ArrowDown className="h-3.5 w-3.5" /> : <ArrowUp className="h-3.5 w-3.5" />}
              <span className="font-medium">Date</span>
            </FilterTrigger>
            <ViewToggle value={view} onChange={setView} />
          </>
        }
      />

      {view === 'cards' ? (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {visible.map((s) => (
            <SessionCard key={s.id} {...itemProps(s)} />
          ))}
        </ul>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full text-xs sm:text-sm">
            <thead className="sticky top-0 z-10 bg-muted">
              <tr className="border-b border-border">
                {['', 'Date', 'Time', 'Venue', 'Type', 'Status', 'Session', 'Description'].map((h, i) => (
                  <th key={i} className="whitespace-nowrap px-2 py-2 text-left text-xs font-medium tracking-wider text-muted-foreground sm:px-3">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((s) => (
                <SessionRow key={s.id} {...itemProps(s)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// ---------- pieces ----------
function SessionCard({ session: s, favorite, status, onToggleFavorite }) {
  return (
    <li className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-sm font-semibold leading-snug">
          {s.title} <span className="font-normal text-muted-foreground">({s.code})</span>
        </h3>
        <FavoriteButton favorite={favorite} onClick={onToggleFavorite} title={s.title} />
      </div>
      <div className="flex flex-wrap gap-1">
        <Chip palette={STATUS_PALETTE[status]}>{statusLabel(status)}</Chip>
        <Chip palette={typePalette(s.type)}>{s.type}</Chip>
        {s.level && <Chip palette="gray">{s.level}</Chip>}
      </div>
      <p className="line-clamp-4 text-sm text-muted-foreground">{s.description}</p>
      <div className="mt-auto text-sm">
        <div className="font-medium tabular-nums">
          {s.date ? fmtDay(s.date) : 'Date TBA'} · {fmtRange(s)} PST
        </div>
        <div className="text-muted-foreground">{fmtPlace(s)}</div>
      </div>
      {s.speakers.length > 0 && (
        <ul className="border-t border-border pt-2 text-xs text-muted-foreground">
          {s.speakers.map((p, i) => (
            <li key={i}>
              <span className="font-medium text-foreground">{p.name}</span>
              {p.title && `, ${p.title}`}
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

function SessionRow({ session: s, favorite, status, onToggleFavorite }) {
  return (
    <tr className="border-b border-border align-middle hover:bg-muted">
      <td className="px-1 py-2 sm:px-2">
        <FavoriteButton favorite={favorite} onClick={onToggleFavorite} title={s.title} />
      </td>
      <td className="px-2 py-2 sm:px-3">
        {s.date && (
          <span className="inline-flex rounded-full bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums text-secondary-foreground sm:px-2.5 sm:py-1">
            {fmtDayMonth(s.date)}
          </span>
        )}
      </td>
      <td className="whitespace-nowrap px-2 py-2 tabular-nums sm:px-3">{fmtRange(s)}</td>
      <td className="whitespace-nowrap px-2 py-2 sm:px-3">{s.venue}</td>
      <td className="px-2 py-2 sm:px-3">
        <Chip palette={typePalette(s.type)}>{s.type}</Chip>
      </td>
      <td className="px-2 py-2 sm:px-3">
        <Chip palette={STATUS_PALETTE[status]}>{statusLabel(status)}</Chip>
      </td>
      <td className="min-w-48 px-2 py-2 sm:min-w-72 sm:px-3">
        <span className="font-medium">{s.code}</span> {s.title}
      </td>
      <td className="min-w-64 px-2 py-2 text-muted-foreground sm:min-w-[420px] sm:px-3">
        <div className="line-clamp-2" title={s.description}>
          {s.description}
        </div>
      </td>
    </tr>
  );
}

/** portal-carreiras' table chip: rounded, soft palette fill, small medium-weight text. */
function Chip({ palette = 'gray', children }) {
  return <span className={cn('inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium', PALETTE[palette])}>{children}</span>;
}

const statusLabel = (status) => (status === 'reserved' ? 'Reserved' : STATUS_LABELS[status]);

function FavoriteButton({ favorite, onClick, title }) {
  return (
    <button
      type="button"
      aria-pressed={favorite}
      aria-label={`${favorite ? 'Remove' : 'Add'} favorite: ${title}`}
      onClick={onClick}
      className={cn(
        'flex h-8 w-8 shrink-0 items-center justify-center rounded-md transition-colors hover:bg-muted',
        favorite ? 'text-destructive' : 'text-subtle hover:text-foreground',
      )}
    >
      <Heart className="h-4 w-4" fill={favorite ? 'currentColor' : 'none'} aria-hidden="true" />
    </button>
  );
}

/** Segmented icon toggle (portal-carreiras' ViewToggle). */
function ViewToggle({ value, onChange }) {
  const views = [
    { value: 'list', icon: List, label: 'List' },
    { value: 'cards', icon: LayoutGrid, label: 'Cards' },
  ];
  return (
    <div role="group" aria-label="View" className="inline-flex rounded-md border border-input bg-background">
      {views.map(({ value: v, icon: Icon, label }) => (
        <button
          key={v}
          type="button"
          onClick={() => onChange(v)}
          aria-pressed={value === v}
          aria-label={`View as ${label}`}
          title={label}
          className={cn(
            'flex h-9 w-9 items-center justify-center transition-colors first:rounded-l-md last:rounded-r-md focus:outline-none focus:ring-2 focus:ring-ring',
            value === v ? 'bg-action text-action-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground',
          )}
        >
          <Icon className="h-4 w-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}

// ---------- helpers ----------
function unique(values = []) {
  return [...new Set(values.filter(Boolean))].sort();
}

// Today's sessions (or every day if today isn't an event day), not full, at any venue.
function defaultFilters(sessions) {
  const days = unique(sessions.map((s) => s.date));
  return {
    query: '',
    days: new Set(days.includes(todayIso()) ? [todayIso()] : days),
    statuses: new Set(DEFAULT_STATUSES),
    venues: new Set(VENUES),
    walkUp: '',
    mineOnly: false,
    reservedOnly: false,
  };
}

// Nothing filtered out ("Clear all").
function allFilters(options) {
  return {
    query: '',
    days: new Set(options.days.map((o) => o.value)),
    statuses: new Set(options.statuses.map((o) => o.value)),
    venues: new Set(VENUES),
    walkUp: '',
    mineOnly: false,
    reservedOnly: false,
  };
}
