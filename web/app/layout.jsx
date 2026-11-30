import './globals.css';
import SiteNav from './SiteNav';

export const metadata = { title: 'AWS re:Invent 2026 — Offline catalog' };

const asset = (file) => `${process.env.NEXT_PUBLIC_BASE_PATH}/logos/${file}`;

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">
        <div className="flex min-h-screen flex-col">
          <header className="sticky top-0 z-30 border-b border-border bg-background">
            <div className="flex h-16 items-center gap-3 pr-3 sm:pr-6">
              <img src={asset('reinvent-logo.svg')} alt="AWS" width="64" height="64" className="h-16 w-16" />
              <span className="text-lg font-bold">re:Invent</span>
              <div className="ml-auto h-full">
                <SiteNav />
              </div>
            </div>
          </header>

          <main className="flex-1 px-2 py-3 sm:px-6 sm:py-4">{children}</main>

          <footer className="flex items-center gap-4 border-t border-border bg-muted px-6 py-6 text-xs text-muted-foreground">
            <img src={asset('aws-logo-white.svg')} alt="AWS" width="40" height="40" className="h-10 w-10" />
            <span className="text-base font-bold text-foreground">re:Invent</span>
            <span className="ml-auto">Personal offline copy of the AWS re:Invent 2026 event catalog. Not affiliated with AWS.</span>
          </footer>
        </div>
      </body>
    </html>
  );
}
