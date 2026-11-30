'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from './FilterBar';

const LINKS = [
  { href: '/', label: 'Catalog' },
  { href: '/plan', label: 'My plan' },
];

/** Header links; the current page is underlined in the accent colour. */
export default function SiteNav() {
  const pathname = usePathname().replace(/\/$/, '') || '/';
  return (
    <nav aria-label="Main" className="flex h-full items-stretch gap-1 sm:gap-4">
      {LINKS.map(({ href, label }) => {
        const current = pathname === href;
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={cn(
              'flex items-center border-b-2 px-2 text-sm font-medium transition-colors',
              current ? 'border-primary text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
