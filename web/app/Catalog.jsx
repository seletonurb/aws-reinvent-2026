'use client';

import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import FilterBar from './FilterBar';

const STATUS_LABELS = {
  available: 'Seats available',
  'few-seats': 'Few seats left',
  'walk-up': 'Walk-up only',
  full: 'Full',
  ended: 'Ended',
};
const STATUS_COLORS = {
  available: '#3fb950',
  'few-seats': '#ff9900',
  'walk-up': '#00a1c9',
  full: '#ff5d64',
  ended: '#879596',
  reserved: '#c084fc',
};
const TYPE_COLORS = ['#7aa2f7', '#e0af68', '#9ece6a', '#bb9af7', '#7dcfff', '#f7768e', '#ff9e64', '#73daca'];
const DEFAULT_STATUSES = Object.keys(STATUS_LABELS).filter((s) => s !== 'full');

// Venue filter: the five campus venues; "X (located in The Venetian)" counts as Venetian, etc.
const VENUES = ['Caesars Forum', 'Caesars Palace', 'MGM Grand', 'Wynn/Encore', 'Venetian'];
const VENUE_KEYWORDS = { 'Caesars Forum': 'Caesars Forum', 'Caesars Palace': 'Caesars Palace', 'MGM Grand': 'MGM', 'Wynn/Encore': 'Wynn', Venetian: 'Venetian' };
const venueGroup = (s) => VENUES.find((v) => s.venue?.includes(VENUE_KEYWORDS[v]));
const FAVORITES_KEY = 'reinvent2026.favorites'; // { added: [ids], removed: [ids] } on top of personal.json

// ---------- formatting (times are kept in event time, as written in the catalog) ----------
const fmtDay = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });

function fmtTime(iso) {
  if (!iso) return '';
  const [h, m] = iso.slice(11, 16).split(':').map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}

const fmtDayMonth = (date) => `${date.slice(8, 10)}/${date.slice(5, 7)}`; // DD/MM

function typeColor(type = '') {
  let hash = 0;
  for (const ch of type) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TYPE_COLORS[hash % TYPE_COLORS.length];
}

const fmtRange = (s) => (s.start ? `${fmtTime(s.start)} – ${fmtTime(s.end)} PST` : 'Time TBA');
const fmtPlace = (s) => [s.venue, s.area, s.room].filter(Boolean).join(' | ');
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
    Promise.all(['catalog', 'personal'].map((f) => fetch(`/data/${f}.json`).then((r) => r.json())))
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
        (filters.walkUp === 'any' || s.walkUpOnly === (filters.walkUp === 'yes')) &&
        (!filters.mineOnly || favorites.has(s.id) || reserved.has(s.id)) &&
        (!search || `${s.title} ${s.code} ${s.description}`.toLowerCase().includes(search)),
    );
    // ISO times sort correctly as text; sessions without a time go last.
    list.sort((a, b) => (a.start ?? '~').localeCompare(b.start ?? '~'));
    return newestFirst ? list.reverse() : list;
  }, [data, filters, favorites, reserved, search, newestFirst]);

  if (error) return <p className="app-message">Could not load the catalog data ({error}). Run the ingestion step first.</p>;
  if (!data || !filters) return <p className="app-message">Loading catalog…</p>;

  const cardProps = (s) => ({
    session: s,
    favorite: favorites.has(s.id),
    reserved: reserved.has(s.id),
    onToggleFavorite: () => toggleFavorite(s.id),
  });

  return (
    <div id="rf-catalog" className="rf-widget">
      <FilterBar
        filters={filters}
        set={set}
        options={options}
        shown={visible.length}
        total={data.sessions.length}
        newestFirst={newestFirst}
        onSort={() => setNewestFirst(!newestFirst)}
        view={view}
        onView={() => setView(view === 'cards' ? 'list' : 'cards')}
        onReset={() => setFilters(defaultFilters(data.sessions))}
      />

      <div className="main-content">
        <div className="search-content">
          {view === 'cards' ? (
            <ul className="search-results">
              {visible.map((s) => (
                <SessionCard key={s.id} {...cardProps(s)} />
              ))}
            </ul>
          ) : (
            <div className="app-table-scroll">
              <table className="app-table">
                <thead>
                  <tr>
                    <th />
                    <th>Date</th>
                    <th>Time</th>
                    <th>Venue</th>
                    <th>Type</th>
                    <th>Status</th>
                    <th>Session</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((s) => (
                    <SessionRow key={s.id} {...cardProps(s)} />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------- pieces ----------
function SessionCard({ session: s, favorite, reserved, onToggleFavorite }) {
  return (
    <li className="catalog-result session-result">
      <div className="catalog-result-title session-title rf-simple-flex-frame">
        <div className="catalog-result-title-text">
          <div className="title-text">
            {s.title} ({s.code})
          </div>
        </div>
        <div className="catalog-result-options session-options">
          <FavoriteButton favorite={favorite} onClick={onToggleFavorite} title={s.title} />
        </div>
      </div>

      <div className="rf-attribute user-text-content">
        {[['Type', s.type], ['Level', s.level], ['Topics', s.topics.join(', ')]].map(
          ([name, value]) =>
            value && (
              <div key={name} className={`attribute-${name}`}>
                <span className="attribute-name">{name}: </span>
                <span className="attribute-values">{value}</span>
              </div>
            ),
        )}
      </div>

      <div className="rf-attribute abstract-component rf-abstract-component user-text-content">
        <div className="description">{s.description}</div>
      </div>

      <div className="rf-attribute times-component rf-times-component">
        <ul className="session-actions">
          <li className="rf-flex-frame rf-flex-vertical-center gap-y-1">
            <StatusPill session={s} reserved={reserved} />
            <div className="rf-session-card-time-location rf-flex-frame">
              <div className="session-time-and-location rf-black-text">
                <div className="semibold session-date-time">
                  <span className="session-date">{s.date ? fmtDay(s.date) : 'Date TBA'} </span>
                  <span className="session-time">{fmtRange(s)}</span>
                </div>
                <span className="session-location">{fmtPlace(s)}</span>
              </div>
            </div>
          </li>
        </ul>
      </div>

      {s.speakers.length > 0 && (
        <div className="rf-attribute speakers-component rf-speakers-component">
          <div className="session-details speaker-details">
            {s.speakers.map((p, i) => (
              <p key={i}>
                <strong>{p.name}</strong>
                {p.title && `, ${p.title}`}
              </p>
            ))}
          </div>
        </div>
      )}
    </li>
  );
}

function SessionRow({ session: s, favorite, reserved, onToggleFavorite }) {
  return (
    <tr>
      <td>
        <FavoriteButton favorite={favorite} onClick={onToggleFavorite} title={s.title} />
      </td>
      <td>{s.date && <span className="app-chip">{fmtDayMonth(s.date)}</span>}</td>
      <td className="app-nowrap">{s.start ? `${fmtTime(s.start)} – ${fmtTime(s.end)}` : 'TBA'}</td>
      <td className="app-nowrap">{s.venue}</td>
      <td>
        <span className="app-chip" style={{ '--chip': typeColor(s.type) }}>{s.type}</span>
      </td>
      <td>
        <StatusChip status={reserved ? 'reserved' : s.seatStatus} />
      </td>
      <td className="app-session">
        <strong>{s.code}</strong> {s.title}
      </td>
      <td>
        <div className="app-description" title={s.description}>
          {s.description}
        </div>
      </td>
    </tr>
  );
}

function StatusChip({ status }) {
  return (
    <span className="app-chip" style={{ '--chip': STATUS_COLORS[status] }}>
      {status === 'reserved' ? 'Reserved' : STATUS_LABELS[status]}
    </span>
  );
}

function StatusPill({ session, reserved }) {
  return (
    <span className="mdBtnR mdBtnR-outline-primary session-main-action app-status">
      {reserved ? 'Reserved' : STATUS_LABELS[session.seatStatus]}
    </span>
  );
}

const HEART_OPEN =
  'M16.5 3c-1.74 0-3.41.81-4.5 2.09C10.91 3.81 9.24 3 7.5 3 4.42 3 2 5.42 2 8.5c0 3.78 3.4 6.86 8.55 11.54L12 21.35l1.45-1.32C18.6 15.36 22 12.28 22 8.5 22 5.42 19.58 3 16.5 3zm-4.4 15.55l-.1.1-.1-.1C7.14 14.24 4 11.39 4 8.5 4 6.5 5.5 5 7.5 5c1.54 0 3.04.99 3.57 2.36h1.87C13.46 5.99 14.96 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.89-3.14 5.74-7.9 10.05z';
const HEART_FULL =
  'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z';

function FavoriteButton({ favorite, onClick, title }) {
  return (
    <button
      type="button"
      className="rfSI favorite-catalog-result favorite-session cursor-pointer"
      aria-pressed={favorite}
      aria-label={`${favorite ? 'Remove' : 'Add'} favorite: ${title}`}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d={favorite ? HEART_FULL : HEART_OPEN} fill="currentColor" />
      </svg>
    </button>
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
    walkUp: 'any',
    mineOnly: false,
  };
}
