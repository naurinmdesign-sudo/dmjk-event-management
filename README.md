# dmjk-event-management

Don Mills Jamatkhana New Year's Eve Ticket Sales and Seating Management App.

Ticket counter app for the Don Mills Jamatkhana New Year's Eve celebration (Dec 31, 2026).
Volunteers sell printed Chair, Adult and Kid tickets for cash and assign numbered seats on the venue map.

Mobile-first web app, installable on phones ("Add to Home Screen").

## Status

**Step 1 (done): project setup.** Same UI as the approved prototype, split into files, installable, deployed to GitHub Pages.
Data is still **sample data in memory**: it resets on refresh and is not shared between phones.

**Step 2 (next): Firebase.** Shared, saved, real-time data with database-level protection against selling a seat or ticket number twice.

## Project layout

| File | What it holds |
| --- | --- |
| `index.html` | Page markup (header, tabs, screens, seating map shell) |
| `src/styles.css` | All styling: ticket colours, layout, components |
| `src/config.js` | Ticket types, prices, number ranges, limits |
| `src/data/seats.json` | Seats 1–200 with positions traced from *DMJK Ticketed Event Layout.pdf* |
| `src/venue.js` | Venue drawing: walls, tables, pillars, floor seating, stage |
| `src/store.js` | Data layer (sample data now; Firebase in Step 2) |
| `src/app.js` | Screens: Sell, Seats, Sales, Settings |
| `src/utils.js` | Small helpers (formatting, escaping) |
| `public/` | App icons |

## Ticket rules

| Type | Price | Printed numbers | Limit |
| --- | --- | --- | --- |
| Chair | $20 | 1–250 | 200 (one per seat) |
| Adult | $20 | 251–500 | 250 |
| Kid | $15 | 501–600 | 100 |

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build
```

## Deploy

Every push to `main` builds and deploys to GitHub Pages via `.github/workflows/deploy.yml`.
One-time setup: repository **Settings → Pages → Source: GitHub Actions**.
