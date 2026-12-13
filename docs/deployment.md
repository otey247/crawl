# Deployment

The repository includes a Docker Compose stack for local use. nginx serves the built web app, proxies `/v1/` and `/socket.io/` to Fastify, and forwards recognized link-preview crawlers to the API. Compose runs the BullMQ worker separately and mounts the same storage volume into both API and worker containers.

## Run the local stack

From the repository root, with Docker Engine and the Compose plugin running:

```bash
docker compose up -d --build --wait
docker compose run --rm api node dist/db/seed.js
```

The seed resets the stack's development dataset. Open the [Compose sign-in page](http://localhost:8080/signin) and choose **Alex Rivera**. In **My Crawls**, open **Soulard Saturday Crawl** to try the seeded route. Use the native Vite development setup for the walk simulator.

`docker compose up -d --wait db redis` also works for running only the dependencies of the [native quick start](../README.md#quick-start). Both service ports are published on the host in the checked-in Compose file.

## Configure a shared instance

Use a database and Redis instance dedicated to the deployment. Keep their ports private and expose the web origin over HTTPS. Set `APP_URL` and `API_URL` to the public origins your clients can reach. Behind the included nginx proxy these are normally the same origin. Use `NODE_ENV=production`, `DEV_LOGIN=false`, a deployment-specific `JWT_SECRET`, and stable Web Push keys. The example stack is configured for local use by default.

Integrate transactional email before relying on magic links or venue-domain claims. Take database and media backups and share the configured storage volume across the API and photo worker. Review the current [media handling](ARCHITECTURE.md#media-and-offline-access) and [photo usage terms](data-sources.md#photos-and-specials) before hosting the app publicly.

The API applies pending migrations during startup. To run migrations independently with the workspace installed, build `@crawl/core` and run `npm run db:migrate` with the target database configuration. For a built image, use `node dist/db/migrate.js` from its API working directory. Use the seed only for disposable development data.

## Optional walking router

The Compose `routing` profile includes a Valhalla service that builds Missouri routing tiles. Start it with `docker compose --profile routing up -d valhalla`. Once tiles are ready, set `VALHALLA_URL=http://valhalla:8002` for the Compose API and worker and recreate them. A host-run API can use the published port at `http://localhost:8002`. See [Configuration](configuration.md) for routing behavior and map settings.
