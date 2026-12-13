# Troubleshooting

| Symptom | What to check |
| --- | --- |
| The seed cannot import `@crawl/core` | After `npm ci`, run `npm run build -w @crawl/core` before seeding. |
| The API or seed cannot connect to PostgreSQL | Check that PostgreSQL is running and that the database, user, and password match `DATABASE_URL` in `apps/api/.env`. |
| API tests fail to connect or reset data | Create a separate `crawl_test` database and give the test user ownership. Check `TEST_DATABASE_URL` and Redis connectivity. The integration tests default to Redis database 1. |
| Alex Rivera is missing from the sign-in page | Confirm the API is reachable, development sign-in is enabled, and `npm run db:seed` completed against the database used by the API. |
| The map is blank | Check WebGL and access to the vector tiles and glyph endpoints. The app needs tiles even when venues and stop coordinates are already available. |
| A route stays queued | Check Redis and the BullMQ worker. For Vite development, leave `INLINE_WORKERS` on or start a separate worker with the same database and Redis settings. |
| Walking legs look like right angles | Check the configured router and API logs. When the router cannot provide a result, Crawl draws approximate grid-aligned legs and estimates walking distance. Routing results are cached by points and costing for 30 days. |
| Offline features do not work under Vite dev | Build the app and serve it on localhost or HTTPS. Open the upcoming or live crawl while online to cache the itinerary and map area. |
| A venue is listed on the charity page but cannot be selected | The event directory and selectable map pins have different criteria. A venue must match exactly one open Crawl venue in St. Louis. See the [charity venue guide](12-BARS-CHARITY-2026.md#adding-venues-to-the-map). |

For a host-run API, `curl -fsS http://localhost:4000/healthz` checks its health endpoint. In the local Compose stack, run `docker compose logs api worker db redis` to inspect the services. Include relevant error messages and the commit you ran when [filing an issue](https://github.com/otey247/crawl/issues). Remove tokens and connection strings from logs before sharing them.
