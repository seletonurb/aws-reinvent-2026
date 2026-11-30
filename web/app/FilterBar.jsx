'use client';

// Filter toolbar modelled on portal-carreiras' filters (apps/web/src/components/filters):
// search box, a single row of filters that scrolls sideways instead of wrapping,
// actions pinned to the right, and removable chips for the active filters underneath.
import { Children, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { CalendarCheck, ChevronDown, ChevronLeft, ChevronRight, Heart, Search, X } from 'lucide-react';

export const cn = (...classes) => classes.filter(Boolean).join(' ');

/**
 * filters: { query, days, statuses, venues (Sets), walkUp ('' | 'yes' | 'no'), mineOnly, reservedOnly }
 * set(key, value) updates one filter; options: { days, statuses, venues } as [{ value, label }].
 */
export default function FilterBar({ filters, set, options, onClearAll, actions }) {
  const multi = [
    { key: 'days', label: 'Dates' },
    { key: 'statuses', label: 'Status' },
    { key: 'venues', label: 'Venue' },
  ];
  const chips = [
    ...multi
      .filter(({ key }) => filters[key].size < options[key].length)
      .map(({ key, label }) => ({
        label,
        summary: options[key].filter((o) => filters[key].has(o.value)).map((o) => o.label).join(', ') || 'None',
        clear: () => set(key, new Set(options[key].map((o) => o.value))),
      })),
    filters.walkUp && {
      label: 'Access',
      summary: WALK_UP_OPTIONS.find((o) => o.value === filters.walkUp).label,
      clear: () => set('walkUp', ''),
    },
    filters.mineOnly && { label: 'Show', summary: 'My sessions', clear: () => set('mineOnly', false) },
    filters.reservedOnly && { label: 'Reserved', summary: 'Only reserved', clear: () => set('reservedOnly', false) },
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 md:flex-nowrap">
        <div role="group" aria-label="Filters" className="flex min-w-0 flex-1 basis-full flex-wrap items-center gap-3 md:basis-0 md:flex-nowrap">
          <div className="w-full shrink-0 md:w-72">
            <SearchInput placeholder="Search title or description" value={filters.query} onChange={(v) => set('query', v)} />
          </div>
          <FilterScrollRow>
            {multi.map(({ key, label }) => (
              <MultiSelect
                key={key}
                label={label}
                options={options[key]}
                selected={filters[key]}
                onChange={(v) => set(key, v)}
              />
            ))}
            <FilterSelect
              label="Walk-up or reservation"
              value={filters.walkUp}
              onChange={(v) => set('walkUp', v)}
              options={WALK_UP_OPTIONS}
            />
            <FilterTrigger active={filters.mineOnly} onClick={() => set('mineOnly', !filters.mineOnly)} aria-pressed={filters.mineOnly}>
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium">My sessions</span>
            </FilterTrigger>
            <FilterTrigger
              active={filters.reservedOnly}
              onClick={() => set('reservedOnly', !filters.reservedOnly)}
              aria-pressed={filters.reservedOnly}
            >
              <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="font-medium">Reserved</span>
            </FilterTrigger>
          </FilterScrollRow>
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-2">{actions}</div>
      </div>

      {chips.length > 0 && (
        <div className="flex flex-wrap items-center gap-3">
          <ul aria-label="Applied filters" className="flex flex-wrap items-center gap-2">
            {chips.map((chip) => (
              <li
                key={chip.label}
                className="inline-flex h-7 max-w-xs items-center gap-1 rounded-full border border-primary bg-info-soft pl-3 pr-1 text-xs text-foreground"
              >
                <span className="truncate" title={`${chip.label}: ${chip.summary}`}>
                  <span className="font-medium">{chip.label}:</span> {chip.summary}
                </span>
                <button
                  type="button"
                  aria-label={`Remove filter ${chip.label}`}
                  onClick={chip.clear}
                  className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <X className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            ))}
          </ul>
          <ClearButton onClick={onClearAll} label="Clear all" className="ml-auto text-xs" />
        </div>
      )}
    </div>
  );
}

const WALK_UP_OPTIONS = [
  { value: 'yes', label: 'Walk-up only' },
  { value: 'no', label: 'Reservation only' },
];

// ---------- building blocks ----------

/** The filter family's h-9 trigger: label, optional count, chevron. Active = primary border + soft fill. */
export function FilterTrigger({ active, className, children, ...props }) {
  return (
    <button
      type="button"
      className={cn(
        'flex h-9 items-center gap-2 whitespace-nowrap rounded-md border px-3 text-sm transition-colors',
        active ? 'border-primary bg-info-soft text-foreground' : 'border-input bg-card text-foreground hover:bg-muted',
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

function ClearButton({ onClick, label, className }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn('flex shrink-0 items-center gap-1 whitespace-nowrap font-medium text-destructive hover:underline', className)}
    >
      <X className="h-3 w-3" aria-hidden="true" />
      {label}
    </button>
  );
}

/** Live search box with a clear button. */
function SearchInput({ placeholder, value, onChange }) {
  return (
    <div className="relative w-full">
      <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-subtle" aria-hidden="true" />
      <input
        type="text"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full rounded-md border border-input bg-card pl-9 pr-9 text-sm text-foreground placeholder:text-subtle focus:border-primary focus:outline-none focus:ring-1 focus:ring-ring"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="absolute right-1.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded text-subtle hover:bg-muted hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** Native select styled as an h-9 filter chip. An empty value means "unfiltered". */
function FilterSelect({ label, value, onChange, options }) {
  return (
    <div className="relative inline-flex">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          'h-9 appearance-none rounded-md border pl-3 pr-8 text-sm transition-colors focus:outline-none focus:ring-1 focus:ring-ring',
          value ? 'border-primary bg-info-soft text-foreground' : 'border-input bg-card text-foreground hover:bg-muted',
        )}
      >
        <option value="">{label}</option>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-subtle"
        aria-hidden="true"
      />
    </div>
  );
}

const PANEL_WIDTH = 256;

/**
 * Dropdown with checkbox rows. `selected` is the Set of shown values; the filter is
 * active (and shows a count) while not every option is selected.
 */
function MultiSelect({ label, options, selected, onChange }) {
  const popover = usePopover(PANEL_WIDTH);
  const active = selected.size < options.length;

  const toggle = (value) => {
    const next = new Set(selected);
    next.has(value) ? next.delete(value) : next.add(value);
    onChange(next);
  };

  return (
    <div ref={popover.anchorRef} className="relative">
      <FilterTrigger
        ref={popover.triggerRef}
        active={active}
        aria-expanded={popover.open}
        aria-haspopup="dialog"
        onClick={popover.toggle}
      >
        <span className="font-medium">{label}</span>
        {active && (
          <span className="rounded-full bg-primary px-2 text-xs font-semibold text-primary-foreground">{selected.size}</span>
        )}
        <ChevronDown className="h-3.5 w-3.5 text-subtle" aria-hidden="true" />
      </FilterTrigger>

      {popover.position &&
        createPortal(
          <div
            ref={popover.panelRef}
            role="dialog"
            aria-label={label}
            style={{ ...popover.position, width: PANEL_WIDTH }}
            className="fixed z-50 overflow-y-auto rounded-lg border border-border bg-card shadow-lg"
          >
            <div className="max-h-64 overflow-y-auto p-1">
              {options.map((o) => (
                <label
                  key={o.value}
                  className="flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm text-foreground hover:bg-muted"
                >
                  <input
                    type="checkbox"
                    checked={selected.has(o.value)}
                    onChange={() => toggle(o.value)}
                    className="h-4 w-4 rounded border-input accent-primary"
                  />
                  <span className="truncate">{o.label}</span>
                </label>
              ))}
            </div>
            <div className="flex items-center justify-between border-t border-border px-3 py-2 text-xs">
              <span className="text-muted-foreground">{selected.size} selected</span>
              {active ? (
                <button type="button" onClick={() => onChange(new Set(options.map((o) => o.value)))} className="font-medium text-primary hover:underline">
                  Select all
                </button>
              ) : (
                <ClearButton onClick={() => onChange(new Set())} label="Clear" />
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

/**
 * Open state and placement for a dropdown panel. The panel is portalled and `fixed`
 * against its trigger, so the scrolling filter row never clips it. Closes on outside
 * click, Escape, scroll outside it and resize.
 */
function usePopover(width) {
  const anchorRef = useRef(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);
  const [position, setPosition] = useState(null);
  const open = position !== null;

  useEffect(() => {
    if (!open) return;
    const inside = (t) => anchorRef.current?.contains(t) || panelRef.current?.contains(t);
    const close = () => setPosition(null);
    const onDown = (e) => !inside(e.target) && close();
    const onScroll = (e) => !inside(e.target) && close();
    const onKey = (e) => e.key === 'Escape' && close();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    window.addEventListener('scroll', onScroll, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('scroll', onScroll, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);

  function toggle() {
    if (open) return setPosition(null);
    const rect = triggerRef.current?.getBoundingClientRect();
    if (rect) setPosition(panelPosition(rect, width));
  }

  return { open, toggle, anchorRef, triggerRef, panelRef, position };
}

/** Below the trigger, left-aligned with it, kept inside the viewport; above it when there's more room there. */
function panelPosition(rect, width, contentHeight = 320) {
  const GUTTER = 8;
  const GAP = 4;
  const left = Math.max(GUTTER, Math.min(rect.left, window.innerWidth - width - GUTTER));
  const roomBelow = Math.max(0, window.innerHeight - rect.bottom - GAP - GUTTER);
  const roomAbove = Math.max(0, rect.top - GAP - GUTTER);
  return contentHeight > roomBelow && roomAbove > roomBelow
    ? { bottom: window.innerHeight - rect.top + GAP, left, maxHeight: roomAbove }
    : { top: rect.bottom + GAP, left, maxHeight: roomBelow };
}

const FADE_PX = 16;

/**
 * The single row of filters. It never wraps: when it's wider than the room left, it
 * scrolls sideways (trackpad, shift+wheel or the arrows), with faded edges.
 */
function FilterScrollRow({ children }) {
  const scrollerRef = useRef(null);
  const contentRef = useRef(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const sync = () => {
    const el = scrollerRef.current;
    if (!el) return;
    const overflowing = el.scrollWidth > (el.parentElement?.clientWidth ?? el.clientWidth) + 1;
    const left = overflowing && el.scrollLeft > 1;
    const right = overflowing && el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  };

  useEffect(() => {
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(scrollerRef.current);
    observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, []);

  const overflowing = edges.left || edges.right;
  const mask = overflowing
    ? `linear-gradient(to right, ${edges.left ? `transparent 0, black ${FADE_PX}px` : 'black 0'}, ${
        edges.right ? `black calc(100% - ${FADE_PX}px), transparent 100%` : 'black 100%'
      })`
    : undefined;
  const page = (direction) => scrollerRef.current?.scrollBy({ left: direction * scrollerRef.current.clientWidth * 0.8, behavior: 'smooth' });

  return (
    <div className={cn('relative min-w-0 flex-1 basis-full md:basis-0', overflowing && 'px-7')}>
      <div
        ref={scrollerRef}
        onScroll={sync}
        style={{ maskImage: mask, WebkitMaskImage: mask, scrollPaddingInline: FADE_PX }}
        className="snap-x snap-proximity overflow-x-auto py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <div ref={contentRef} className="flex w-max items-center gap-3">
          {Children.map(children, (child) => (child ? <div className="shrink-0 snap-start">{child}</div> : null))}
        </div>
      </div>
      {edges.left && <ScrollArrow side="left" onClick={() => page(-1)} />}
      {edges.right && <ScrollArrow side="right" onClick={() => page(1)} />}
    </div>
  );
}

function ScrollArrow({ side, onClick }) {
  const Icon = side === 'left' ? ChevronLeft : ChevronRight;
  return (
    <button
      type="button"
      aria-label={side === 'left' ? 'Previous filters' : 'More filters'}
      onClick={onClick}
      className={cn(
        'absolute top-1/2 flex h-9 w-7 -translate-y-1/2 items-center justify-center rounded-sm border border-input text-muted-foreground transition-colors hover:bg-muted hover:text-foreground',
        side === 'left' ? 'left-0' : 'right-0',
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}
