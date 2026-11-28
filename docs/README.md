# Database

PostgreSQL schema from `backend/db/migrations/001_init.sql`. The diagram source
is [`erd.mmd`](erd.mmd) (Mermaid); `erd.svg` and `erd.png` are rendered from it:

```bash
cd docs
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/data ghcr.io/mermaid-js/mermaid-cli/mermaid-cli:11.4.2 -i erd.mmd -o erd.svg -b white
docker run --rm -u "$(id -u):$(id -g)" -v "$PWD":/data ghcr.io/mermaid-js/mermaid-cli/mermaid-cli:11.4.2 -i erd.mmd -o erd.png -b white -s 2
```

[`erd.drawio`](erd.drawio) is the same diagram for draw.io / diagrams.net, for
editing by hand. It is a separate file: keep it in step with `erd.mmd`.

![Entity-relationship diagram](erd.svg)

## Tables

| Table | Holds | Notes |
|---|---|---|
| `admins` | admin accounts | `username` unique; password stored as a bcrypt hash only |
| `sessions` | admin login tokens | token stored as SHA-256 hash; `revoked_at` set on logout, `expires_at` from `TOKEN_TTL_SECONDS` |
| `series` | measurement series (e.g. a temperature) | allowed range `min_value < max_value` (CHECK), colour `#RRGGBB` (CHECK), optional icon and unit |
| `sensors` | devices that send measurements | API key stored as SHA-256 hash; unregistering sets `deleted_at` (soft delete), so the sensor's measurements stay |
| `measurements` | single values with a timestamp `ts` | append-only through the API (no update or delete); index on `(series_id, ts)` for range queries |

`schema_migrations` (not in the diagram) records which migration files have
been applied; `npm run migrate` creates it.

## Relationships

- **admins 1 – n sessions.** Deleting an admin deletes their sessions
  (`ON DELETE CASCADE`).
- **series 1 – n sensors.** A sensor sends to exactly one series; deleting the
  series deletes its sensors.
- **series 1 – n measurements.** Every measurement belongs to one series;
  deleting the series deletes its measurements (`DELETE /api/series/{id}`).
- **sensors 0..1 – n measurements.** The sensor that sent a value. It is
  nullable with `ON DELETE SET NULL`, so a measurement outlives a hard-deleted
  sensor; normally sensors are only soft-deleted.

`measurements.series_id` repeats what `sensors.series_id` already says. It is
kept on purpose: reads filter by series without a join, and a measurement keeps
its series even when its sensor is gone.

## Access

Migrations run as the Entra admin, who owns the tables. The app connects as
`zai_app`, which only has SELECT, INSERT, UPDATE and DELETE (see
`backend/db/grants.sql`).
