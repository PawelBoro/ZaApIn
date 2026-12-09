# ZaApIn

Project of a web application for studies in Warsaw University of Technology

## Project structure

The application is split into separate frontend and backend projects:

```text
backend/            # REST API: Node 22 + Express 5, PostgreSQL
├── db/             # SQL migrations and grants
├── scripts/        # migrate, create-admin and other helpers
└── src/            # API source; also serves the built frontend
frontend/           # SPA: Vue 3 + Vite + Vue Router (JavaScript)
├── public/         # files copied as-is to the build (favicon)
├── src/
│   ├── assets/     # global CSS (incl. admin tables, forms, print)
│   ├── components/ # chart, table, filters, login and admin sections
│   ├── router/     # routes: / (dashboard) and /admin
│   ├── views/      # one component per route
│   ├── api.js      # API client (fetch, timeout, Problem Details errors)
│   ├── auth.js     # admin session (token in sessionStorage)
│   ├── seriesIcons.js # series icons and their chart point shapes
│   ├── App.vue     # layout: skip link, header, navigation, main, footer
│   └── main.js     # entry point: creates and mounts the Vue app
├── index.html      # the single HTML page of the SPA
└── vite.config.js  # Vite config, incl. the /api dev proxy
generator/          # Sensor emulator: sends measurements to the API
docs/               # project documentation and ERD diagram
```

In production there is one server: Express serves the API under `/api` and the
built frontend (`frontend/dist`) under `/`, on the same domain.

## Backend setup

Requirements: Node 22, and for Entra database auth the Azure CLI (`az`).

```bash
cd backend
npm install
cp .env.example .env     # then edit .env (it is git-ignored, never commit it)
```

Fill in `.env`:

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER` - Azure PostgreSQL connection. Use the dev database (`postgres-test`) locally.
- `DB_AUTH=entra` - no password; a token is fetched via the Azure CLI, so run `az login` first (`az login --use-device-code` in WSL).
  Use `DB_AUTH=password` and set `DB_PASSWORD` for a password-based role.
- `ADMIN_USERNAME`, `ADMIN_PASSWORD` - the admin account (password at least 8 characters).

### Database

```bash
npm run migrate        # applies db/migrations/*.sql in order; safe to run again
npm run create-admin   # creates or updates the admin from ADMIN_USERNAME / ADMIN_PASSWORD
```

### Run

```bash
npm start              # or `npm run dev` to restart on changes in src/ or .env
curl -s localhost:3000/api/health    # {"status":"ok"}
```

### Run the whole app (frontend + API) locally

Express serves the built frontend from `frontend/dist`, so build it first:

```bash
cd backend
npm run build:frontend   # = npm ci + npm run build in ../frontend
npm start                # http://localhost:3000 (app) and /api (API)
```

Rebuild the frontend after every frontend change. For frontend development
with instant reload use the Vite dev server instead (see [Frontend](#frontend)).

## Frontend

Single-page application in Vue 3 (Composition API, `<script setup>`), built
with Vite, routing with Vue Router. Plain CSS (Flexbox/Grid + media queries),
no component library. Requires Node `^22.18` or `>= 24.12`.

| Route | View | Access |
|---|---|---|
| `/` | `DashboardView.vue` | public |
| `/admin` | `AdminView.vue` | admin panel |

### Development (two servers, instant reload)

```bash
# terminal 1
cd backend && npm run dev     # API on http://localhost:3000

# terminal 2
cd frontend
npm install
npm run dev                   # app on http://localhost:5173
```

The Vite dev server forwards every `/api/...` request to `localhost:3000`
(`server.proxy` in `vite.config.js`), so the frontend always calls relative
URLs like `fetch('/api/series')`, in development and in production alike.

### Production build

```bash
cd frontend
npm run build                 # -> frontend/dist (git-ignored)
```

Express serves `frontend/dist` with `express.static`. Any other `GET` outside
`/api` that is not a file (e.g. `/admin` after a page refresh) gets
`index.html`, and Vue Router shows the right view (SPA fallback in
`backend/src/app.js`). Unknown `/api/...` paths still return a 404 Problem
Details response. The build contains no inline scripts, so the default helmet
Content Security Policy (`script-src 'self'`) needs no changes.

## Admin panel

`/admin` is the administrator's part of the app. After logging in you can:

- **Series** - create, edit and delete series (name, min/max, color, icon =
  point shape on the chart, unit). The form is checked before sending
  (e.g. min must be lower than max). Changing the range so that stored
  measurements fall outside it is refused (409). Deleting a series also
  deletes its measurements and sensors (you are asked to confirm).
- **Sensors** - register a sensor for a series and unregister it. The API key
  is shown **only once**, right after registering (with a "Kopiuj" button);
  the server keeps only its hash. Unregistering stops the key at once, the
  collected measurements stay.
- **Account** - change the admin password (at least 8 characters).

Measurements cannot be added, edited or deleted in the UI - only sensors send
them (`X-API-Key`), see [Sensor emulator](#sensor-emulator-generator).

Log in locally:

1. Set `ADMIN_USERNAME` and `ADMIN_PASSWORD` in `backend/.env` and run
   `npm run create-admin` in `backend/` (once, or after changing them).
2. Start the app (`npm run dev` in `backend/` and `frontend/`, or the
   production build) and open `/admin`.
3. Log in with that username and password.

The token from `/api/auth/login` is kept in `sessionStorage`: it survives a
page refresh and is dropped when the tab is closed. Any `401` from the API
(expired or revoked token) logs you out with "Sesja wygasła, zaloguj się
ponownie". See the comment in `frontend/src/auth.js` for why `sessionStorage`
and not a cookie.

## Responsiveness and print

- **Layout**: plain CSS (Grid/Flexbox + media queries), tested at 360, 768 and
  1280 px without horizontal page scrolling. Below 600 px the chart uses
  smaller fonts, fewer ticks, no Y axis titles and the legend below it; the
  measurements table has smaller text, its headers wrap (series name, unit on
  the next line) and only the table scrolls sideways, never the page. Below 700 px the
  admin tables show every row as a card and forms use one column.
- **Print**: the "Drukuj" button on the dashboard (or Ctrl+P) prints the title,
  the active time range and visible series, the chart (resized to the paper
  width) and the whole table. Buttons, links, forms and navigation are hidden.
- **Accessibility**: "Przejdź do treści" skip link, labels on every field,
  visible focus, full keyboard use (table rows: Enter/Space highlight the
  points on the chart). Lighthouse Accessibility (production build): 100 for `/` and `/admin`.

## Deployment

The API and the frontend run on Render (free Web Service, Frankfurt) and uses the production
database `postgres` on the Azure PostgreSQL flexible server. Two database roles:

- **Entra admin** (you, after `az login`): runs migrations, grants and
  `create-admin` from your machine. Owns the tables.
- **`zai_app`** (password login): used by the app on Render. Data only
  (SELECT/INSERT/UPDATE/DELETE), cannot create tables or roles.

### Steps (in this order)

1. Azure portal -> server -> Authentication: *PostgreSQL and Microsoft Entra
   authentication* (Render has no `az` CLI, so the app needs a password).
2. As the Entra admin, in `psql` on database `postgres`:
   `CREATE ROLE zai_app LOGIN;` then `\password zai_app`.
3. Create `backend/.env.production` (git-ignored) like `.env`, with
   `DB_NAME=postgres`, `DB_AUTH=entra` and the production admin credentials, then:
   ```bash
   npm run migrate:prod        # asks for confirmation, shows DB_HOST/DB_NAME
   psql "host=<DB_HOST> dbname=postgres user=<entra-admin> sslmode=require" \
     -v app_role=zai_app -f db/grants.sql
   npm run create-admin:prod
   ```
4. Render -> New Web Service from this repo: Root Directory `backend`,
   Build `npm ci && npm run build:frontend`, Start `npm start`,
   Health Check Path `/api/health`.
   Node version comes from `engines` in `package.json`.
   The build installs the backend, then installs and builds `../frontend`
   (with dev dependencies, because Vite is one and Render sets
   `NODE_ENV=production`), so Express can serve `frontend/dist`.
5. Azure -> Networking: add firewall rules for Render's outbound IP ranges
   (`node scripts/cidr-to-range.mjs <cidr>...` converts them to start/end).

### Environment variables on Render

`DB_HOST`, `DB_PORT` (5432), `DB_NAME` (`postgres`), `DB_USER` (`zai_app`),
`DB_AUTH` (`password`), `DB_PASSWORD`, `TOKEN_TTL_SECONDS`, `NODE_ENV`
(`production`). `PORT` is set by Render. `ADMIN_*` is not needed there: the
admin is created once from your machine, the running app never reads it.

### Free plan

The service sleeps after ~15 minutes without traffic; the next request wakes it
and can take about a minute. Auto-Deploy redeploys on every push to `main`.

## Sensor emulator (generator)

`generator/` is a command-line sensor that sends measurements with a sensor's
API key: synthetic values (uniform, random walk, sine) or real weather from
Open-Meteo, live or backfilled with past timestamps (sample data). Node >= 20,
no dependencies.

```bash
cd generator
export ZAI_API_URL=http://localhost:3000
read -rs SENSOR_API_KEY && export SENSOR_API_KEY   # key from POST /api/sensors
node sensor.mjs --mode open-meteo --lat 52.23 --lon 21.01 --backfill 48
node sensor.mjs --outlier 999                       # shows a rejected value
node --test                                         # unit tests
```

Keep the key in the environment, never in files or the command line. Options,
modes, exit codes and the Open-Meteo attribution are in
[generator/README.md](generator/README.md).

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0).

## Sample data

`generator/seed-weather.mjs` fills the app with sample data (requirement F11):
four series of real Warsaw weather (52.23, 21.01) from the last 48 hours of
Open-Meteo hourly data, one value per hour.

| Series | Unit | Range | Icon | Open-Meteo variable |
|---|---|---|---|---|
| Warszawa – temperatura | °C | −40..50 | thermometer | `temperature_2m` |
| Warszawa – wilgotność | % | 0..100 | droplet | `relative_humidity_2m` |
| Warszawa – ciśnienie | hPa | 900..1100 | gauge | `surface_pressure` |
| Warszawa – wiatr | km/h | 0..200 | wind | `wind_speed_10m` |

Everything goes through the API, never straight into the database: the script
logs in as admin, creates the missing series, registers one sensor per series
and sends the values with that sensor's key, so they pass the same validation
as any other measurement.

```bash
cd generator
export ZAI_API_URL=http://localhost:3000 ZAI_ADMIN_USER=admin
node seed-weather.mjs --dry-run        # plan only, no login, nothing changes
node seed-weather.mjs                  # asks for the admin password (hidden)
```

| Option | Default | Meaning |
|---|---|---|
| `--api <url>` | env `ZAI_API_URL` | API base URL |
| `--user <name>` | env `ZAI_ADMIN_USER` | admin login; password from env `ZAI_ADMIN_PASSWORD` or a hidden prompt |
| `--hours <n>` | 48 | hours of data to send |
| `--min-count <n>` | 15 | skip a series that already has this many values |
| `--dry-run` | | show the plan, change nothing |

Running it again is safe: series are found by name, a series with at least
`--min-count` values is skipped, and only hours newer than the last stored
value are sent. Sensor API keys stay in the process memory only; to send live
data later, register a new sensor in the app.

Weather data by [Open-Meteo.com](https://open-meteo.com/) (CC BY 4.0); the script prints
the same attribution after each run.
