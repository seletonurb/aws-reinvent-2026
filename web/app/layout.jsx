import './globals.css';

export const metadata = { title: 'AWS re:Invent 2026 — Offline catalog' };

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground antialiased">{children}</body>
    </html>
  );
}
