'use client';

// Pieces shared by the catalog (/) and the plan (/plan).
import { useEffect, useMemo, useState } from 'react';
import { Heart } from 'lucide-react';
import { cn } from './FilterBar';

/** Fetches ingestion datasets by name, e.g. loadData('catalog', 'personal'). */
export const loadData = (...names) => Promise.all(names.map((n) => (n === 'catalog' ? loadCatalog() : fetchJson(n))));

const dataUrl = (name) => `${process.env.NEXT_PUBLIC_BASE_PATH}/data/${name}.json`;

// personal.json and plan.json are never stored by the app: the browser's normal HTTP cache
// applies (GitHub Pages: up to 10 minutes), then they're fetched again.
async function fetchJson(name) {
  const res = await fetch(dataUrl(name));
  if (!res.ok) throw new Error(`${name}.json: HTTP ${res.status}`);
  return res.json();
}

// The catalog is ~5 MB of static data: download it once, keep it in the browser's Cache API
// (keyed by a build-time hash of the file) and in memory while the page is open. A new
// catalog.json gets a new hash at build time, so it's fetched once and the old copy is dropped.
// Dev mode skips the cache so re-running the ingestion shows up on reload.
const CATALOG_CACHE = 'reinvent2026-catalog';
let catalogPromise = null;

function loadCatalog() {
  catalogPromise ??= readCachedCatalog().catch((e) => {
    catalogPromise = null; // let the next call retry
    throw e;
  });
  return catalogPromise;
}

async function readCachedCatalog() {
  if (process.env.NODE_ENV === 'development' || typeof caches === 'undefined') return fetchJson('catalog');
  const key = `${dataUrl('catalog')}?v=${process.env.NEXT_PUBLIC_CATALOG_VERSION}`;
  const cache = await caches.open(CATALOG_CACHE);
  const hit = await cache.match(key);
  if (hit) return hit.json();

  const res = await fetch(dataUrl('catalog'), { cache: 'no-cache' });
  if (!res.ok) throw new Error(`catalog.json: HTTP ${res.status}`);
  await Promise.all((await cache.keys()).map((old) => cache.delete(old))); // older versions
  await cache.put(key, res.clone());
  return res.json();
}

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
