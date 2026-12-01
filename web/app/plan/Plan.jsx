'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { cn } from '../FilterBar';
import {
  Chip,
  FavoriteButton,
  STATUS_PALETTE,
  fmtDay,
  loadData,
  statusLabel,
  todayIso,
  typePalette,
  useFavorites,
} from '../shared';

// plan.json: { days: [{ date, title, summary, notes[], items[], backup[] }] }
// item: { time, start, end, venue, room, session, why, kind: 'session' | 'activity', code, sessionId }

const VENUE_PALETTE = {
  'MGM Grand': 'yellow',
  'Caesars Forum': 'blue',
  'Caesars Palace': 'purple',
  Venetian: 'teal',
  'Wynn/Encore': 'orange',
};

/** Re-renders every minute so the "now" row follows the clock. */
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

export default function Plan() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [date, setDate] = useState(null);
  const now = useNow();

  const [favorites, toggleFavorite] = useFavorites(data?.personal);
  const reserved = useMemo(() => new Set(data?.personal.reserved ?? []), [data]);

  useEffect(() => {
    loadData('plan', 'catalog', 'personal')
      .then(([plan, catalog, personal]) => {
        // Days newest first; within a day, events in ascending time order.
        const byStart = (a, b) => Date.parse(a.start) - Date.parse(b.start);
        const days = [...(plan.days ?? [])]
          .sort((a, b) => b.date.localeCompare(a.date))
          .map((d) => ({ ...d, items: [...(d.items ?? [])].sort(byStart), backup: [...(d.backup ?? [])].sort(byStart) }));
        setData({ days, sessions: new Map(catalog.sessions.map((s) => [s.id, s])), personal });
        setDate(days.some((d) => d.date === todayIso()) ? todayIso() : days[0]?.date ?? null);
      })
      .catch((e) => setError(String(e)));
  }, []);

  if (error) return <p className="py-10 text-sm text-destructive">Could not load the plan ({error}).</p>;
  if (!data) return <p className="py-10 text-sm text-muted-foreground">Loading plan…</p>;
  if (data.days.length === 0)
    return (
      <p className="py-10 text-sm text-muted-foreground">
        No plan yet. Add <code>ingestion/output/plan.json</code> and reload.
      </p>
    );

  const day = data.days.find((d) => d.date === date) ?? data.days[0];
  const rowProps = {
    sessions: data.sessions,
    favorites,
    reserved,
    toggleFavorite,
    now,
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Plan days" className="flex flex-wrap gap-2">
        {data.days.map((d) => {
          const selected = d.date === day.date;
          return (
            <button
              key={d.date}
              type="button"
              role="tab"
              id={`tab-${d.date}`}
              aria-selected={selected}
              aria-controls={`day-${d.date}`}
              onClick={() => setDate(d.date)}
              className={cn(
                'flex h-9 items-center whitespace-nowrap rounded-md border px-3 text-sm font-medium transition-colors',
                selected ? 'border-primary bg-info-soft text-foreground' : 'border-input bg-card text-foreground hover:bg-muted',
              )}
            >
              {fmtDay(d.date)}
              {d.date === todayIso() && <span className="ml-2 text-xs text-primary">Today</span>}
            </button>
          );
        })}
      </div>

      <section role="tabpanel" id={`day-${day.date}`} aria-labelledby={`tab-${day.date}`} className="flex flex-col gap-4">
        <div>
          <h1 className="text-lg font-semibold">{day.title ?? fmtDay(day.date)}</h1>
          {day.summary && <p className="text-sm text-muted-foreground">{day.summary}</p>}
        </div>

        <PlanTable caption={`Schedule for ${fmtDay(day.date)}`} items={day.items ?? []} {...rowProps} />

        {day.backup?.length > 0 && (
          <details key={day.date} className="group flex flex-col gap-2">
            <summary className="flex cursor-pointer list-none items-center gap-2 text-base font-semibold [&::-webkit-details-marker]:hidden">
              <ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" aria-hidden="true" />
              Backup
              <span className="text-sm font-normal text-muted-foreground">({day.backup.length} sessions)</span>
            </summary>
            <div className="mt-2">
              <PlanTable caption="Backup sessions" items={day.backup} {...rowProps} />
            </div>
          </details>
        )}

        {day.notes?.length > 0 && (
          <div className="flex flex-col gap-2">
            <h2 className="text-base font-semibold">Notes</h2>
            <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
              {day.notes.map((note, i) => (
                <li key={i}>{note}</li>
              ))}
            </ul>
          </div>
        )}
      </section>
    </div>
  );
}

const COLUMNS = ['Time', 'Venue', 'Room', 'Session', 'Why'];

/** A table on wide screens; on mobile each row stacks into a card with labelled fields. */
function PlanTable({ caption, items, ...rowProps }) {
  return (
    <div className="md:overflow-x-auto md:rounded-lg md:border md:border-border md:bg-card">
      <table className="block w-full text-sm md:table">
        <caption className="sr-only">{caption}</caption>
        <thead className="hidden bg-muted md:table-header-group">
          <tr className="border-b border-border">
            {COLUMNS.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-3 py-2 text-left text-xs font-medium tracking-wider text-muted-foreground">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="flex flex-col gap-2 md:table-row-group">
          {items.map((item, i) => (
            <PlanRow key={`${item.start}-${i}`} item={item} {...rowProps} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PlanRow({ item, sessions, favorites, reserved, toggleFavorite, now }) {
  const activity = item.kind === 'activity';
  const isNow = Date.parse(item.start) <= now && now < Date.parse(item.end);
  const session = item.sessionId ? sessions.get(item.sessionId) : null;
  const status = session && (reserved.has(session.id) ? 'reserved' : session.seatStatus);

  return (
    <tr
      aria-current={isNow ? 'time' : undefined}
      className={cn(
        'block rounded-lg border border-border py-2 md:table-row md:rounded-none md:border-0 md:border-b md:py-0',
        isNow ? 'bg-info-soft shadow-[inset_3px_0_0_0_var(--color-primary)]' : 'bg-card',
        activity && 'text-xs text-muted-foreground',
      )}
    >
      <Cell label="Time" className="whitespace-nowrap tabular-nums">
        {item.time}
        {isNow && <span className="ml-2 rounded bg-primary px-1.5 text-xs font-semibold text-primary-foreground">Now</span>}
      </Cell>
      <Cell label="Venue">
        <VenueChips venue={item.venue} />
      </Cell>
      <Cell label="Room" empty={!item.room}>
        {item.room}
      </Cell>
      <Cell label="Session" className="md:min-w-72">
        <div className={cn(activity ? 'italic' : 'font-medium text-foreground')}>{item.session}</div>
        {session && (
          <div className="mt-1 flex flex-wrap items-center gap-1">
            <Chip palette={typePalette(session.type)}>{session.type}</Chip>
            {session.level && <Chip palette="gray">{session.level}</Chip>}
            <Chip palette={STATUS_PALETTE[status]}>{statusLabel(status)}</Chip>
            <FavoriteButton
              favorite={favorites.has(session.id)}
              onClick={() => toggleFavorite(session.id)}
              title={session.title}
            />
          </div>
        )}
      </Cell>
      <Cell label="Why" empty={!item.why} className="text-muted-foreground md:min-w-56">
        {item.why}
      </Cell>
    </tr>
  );
}

/** A table cell; on mobile it becomes a labelled line of the row's card (hidden when empty). */
function Cell({ label, empty = false, className, children }) {
  return (
    <td className={cn('px-3 py-1 align-middle md:table-cell md:py-2', empty ? 'hidden' : 'flex gap-3', className)}>
      <span className="w-16 shrink-0 text-xs text-muted-foreground md:hidden">{label}</span>
      <div className="min-w-0">{children}</div>
    </td>
  );
}

/** One coloured chip per venue; "A → B" (travel) shows both with an arrow. */
function VenueChips({ venue }) {
  const parts = (venue ?? '').split('→').map((v) => v.trim()).filter(Boolean);
  return (
    <span className="inline-flex flex-wrap items-center gap-1 md:flex-nowrap">
      {parts.map((v, i) => (
        <span key={v} className="inline-flex items-center gap-1">
          {i > 0 && <ArrowRight className="h-3 w-3 text-muted-foreground" aria-label="to" />}
          <Chip palette={VENUE_PALETTE[v] ?? 'gray'}>{v}</Chip>
        </span>
      ))}
    </span>
  );
}
