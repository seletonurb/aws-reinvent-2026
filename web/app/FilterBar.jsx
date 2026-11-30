'use client';

import { useEffect, useRef } from 'react';

// One-line filter bar. `filters` is the state object from Catalog; `set(key, value)` updates one filter.
export default function FilterBar({ filters, set, options, shown, total, newestFirst, onSort, view, onView, onReset }) {
  return (
    <div className="app-filters">
      <input
        type="search"
        className="app-search"
        placeholder="Search title or description"
        value={filters.query}
        onChange={(e) => set('query', e.target.value)}
      />
      <MultiSelect noun="dates" options={options.days} selected={filters.days} onChange={(v) => set('days', v)} />
      <MultiSelect noun="statuses" options={options.statuses} selected={filters.statuses} onChange={(v) => set('statuses', v)} />
      <MultiSelect noun="venues" options={options.venues} selected={filters.venues} onChange={(v) => set('venues', v)} />
      <select className="app-control" value={filters.walkUp} onChange={(e) => set('walkUp', e.target.value)}>
        <option value="any">Walk-up &amp; reservation</option>
        <option value="yes">Walk-up only</option>
        <option value="no">Reservation only</option>
      </select>
      <label className="app-check">
        <input type="checkbox" checked={filters.mineOnly} onChange={() => set('mineOnly', !filters.mineOnly)} /> My sessions
      </label>

      <span className="app-count">
        {shown} / {total}
      </span>
      <button type="button" className="app-control" onClick={onSort} title="Sort by start time">
        Date {newestFirst ? '↓' : '↑'}
      </button>
      <button type="button" className="app-control" onClick={onView}>
        {view === 'cards' ? 'List' : 'Cards'}
      </button>
      <button type="button" className="app-control app-link" onClick={onReset}>
        Reset
      </button>
    </div>
  );
}

// Dropdown with checkboxes. options: [{ value, label }]; selected: Set of values.
function MultiSelect({ noun, options, selected, onChange }) {
  const ref = useRef(null);

  // Close when clicking anywhere else on the page.
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && (ref.current.open = false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const toggle = (value) => {
    const next = new Set(selected);
    next.has(value) ? next.delete(value) : next.add(value);
    onChange(next);
  };
  const allSelected = selected.size === options.length;
  const summary =
    allSelected ? `All ${noun}`
    : selected.size === 0 ? `No ${noun}`
    : selected.size === 1 ? options.find((o) => selected.has(o.value))?.label
    : `${selected.size} ${noun}`;

  return (
    <details ref={ref} className="app-multi">
      <summary className="app-control">{summary} ▾</summary>
      <div className="app-multi-menu">
        <label className="app-check">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => onChange(new Set(allSelected ? [] : options.map((o) => o.value)))}
          />{' '}
          <em>All</em>
        </label>
        {options.map((o) => (
          <label key={o.value} className="app-check">
            <input type="checkbox" checked={selected.has(o.value)} onChange={() => toggle(o.value)} /> {o.label}
          </label>
        ))}
      </div>
    </details>
  );
}
