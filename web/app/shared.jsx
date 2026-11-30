'use client';

// Pieces shared by the catalog (/) and the plan (/plan).
import { useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import { cn } from './FilterBar';

/** Fetches ingestion datasets by name, e.g. loadData('catalog', 'personal'). */
export const loadData = (...names) =>
  Promise.all(names.map((n) => fetch(`${process.env.NEXT_PUBLIC_BASE_PATH}/data/${n}.json`).then((r) => r.json())));

export const STATUS_LABELS = {
  available: 'Seats available',
  'few-seats': 'Few seats left',
  'walk-up': 'Walk-up only',
  full: 'Full',
  ended: 'Ended',
};

export const FAVORITES_KEY = 'reinvent2026.favorites'; // { added: [ids], removed: [ids] } on top of personal.json

// The five campus venues.
export const VENUES = ['Caesars Forum', 'Caesars Palace', 'MGM Grand', 'Wynn/Encore', 'Venetian'];

// Chip colors: portal-carreiras' semantic palette (soft background + strong text).
export const PALETTE = {
  green: 'bg-success-soft text-success-strong',
  blue: 'bg-info-soft text-info-strong',
  yellow: 'bg-warning-soft text-warning-strong',
  red: 'bg-destructive-soft text-destructive-strong',
  purple: 'bg-purple-soft text-purple-strong',
  orange: 'bg-orange-soft text-orange-strong',
  teal: 'bg-teal-soft text-teal-strong',
  gray: 'bg-neutral-soft text-neutral-strong',
};
export const STATUS_PALETTE = { available: 'green', 'few-seats': 'orange', 'walk-up': 'blue', full: 'red', ended: 'gray', reserved: 'purple' };
const TYPE_PALETTE = ['blue', 'green', 'yellow', 'purple', 'orange', 'teal', 'gray'];

export function typePalette(type = '') {
  let hash = 0;
  for (const ch of type) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TYPE_PALETTE[hash % TYPE_PALETTE.length];
}

export const statusLabel = (status) => (status === 'reserved' ? 'Reserved' : STATUS_LABELS[status]);

// Times are kept in event time, as written in the catalog.
export const fmtDay = (date) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
export const todayIso = () => new Date().toLocaleDateString('en-CA'); // YYYY-MM-DD, local time

// ---------- favorites: personal.json favorites + local changes saved in the browser ----------
export function useFavorites(personal) {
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

/** portal-carreiras' table chip: rounded, soft palette fill, small medium-weight text. */
export function Chip({ palette = 'gray', children }) {
  return <span className={cn('inline-block whitespace-nowrap rounded px-2 py-0.5 text-xs font-medium', PALETTE[palette])}>{children}</span>;
}

export function FavoriteButton({ favorite, onClick, title }) {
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
