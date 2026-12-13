# Contributing to Crawl

Use the [quick start](README.md#quick-start) to run the app against a disposable local database. The seed resets crawl data. For changes to venue records or photos, keep the source and attribution with the record. See [Data sources and attribution](docs/data-sources.md).

## Verify a change

Create a separate PostgreSQL database named `crawl_test`, owned by the local `crawl` user, and start Redis. With the Compose database service running, you can create it once with `docker compose exec db createdb -U crawl crawl_test`. Set `TEST_DATABASE_URL` if you use a different test database and `REDIS_URL` if you use a different test Redis instance.

```bash
npm ci
npm run typecheck
npm test
npm run build
python3 scripts/validate_readme.py README.md --check-linked-docs
```

Core tests in [packages/core/test](packages/core/test) cover the solver, time windows, and live projections. Integration tests in [apps/api/test](apps/api/test) exercise API behavior against PostgreSQL and Redis. Use disposable test services because the tests reset data and clear queues.

## Open a pull request

Describe the user-visible change, list the checks you ran, and call out any schema or configuration changes. Update the affected guides alongside a change to setup or behavior. For UI changes, refresh affected images under [docs/readme/assets](docs/readme/assets) using the running app and seeded data. Keep labels legible and exclude real accounts, private crawl data, and credentials. Use the [local sign-in](http://localhost:5173/signin) to capture the seeded crawl and the simulator.
