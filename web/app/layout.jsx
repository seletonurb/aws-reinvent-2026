export const metadata = { title: 'AWS re:Invent 2026 — Offline catalog' };

// Styles are the ones saved with the official catalog page (public/vendor/); app.css only lays out the filters.
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="stylesheet" href="/vendor/rainfocus-widgets.css" />
        <link rel="stylesheet" href="/vendor/reinvent2026-branding.css" />
        <link rel="stylesheet" href="/vendor/page-inline.css" />
        <link rel="stylesheet" href="/app.css" />
      </head>
      <body className="rf-body rf-accessibility awsevents-reinvent2026-event-catalog-page-eventCatalog">
        {children}
      </body>
    </html>
  );
}
