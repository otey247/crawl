# Crawl

Crawl helps groups plan and run walking pub crawls in St. Louis, starting in Soulard. Organizers choose venues, review a proposed stop order, and invite people. During the crawl, members can see where the group is headed, check in, and follow changes to arrival times and specials.

[Documentation](#documentation-and-support) · [Report an issue](https://github.com/otey247/crawl/issues)

## See it in action

![Crawl on mobile, with Soulard venues on the Explore map and a proposed walking itinerary for the Soulard Saturday Crawl](docs/readme/assets/hero.webp)

Explore the neighborhood and review a proposed route before approving it. These screens use seeded development data and the estimated walking route. [Map data © OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Tiles by OpenFreeMap](https://openfreemap.org/)

<img src="docs/readme/assets/live-crawl.webp" alt="Live Soulard Saturday Crawl with numbered route stops and an estimated arrival at the next stop" width="430">

The live view shows the next stop and its projected arrival. The screenshot uses the development walk simulator.

## Key capabilities

- **Plan a walking route.** Start from a template or pick venues from the map. Set the date, start time, and time at each stop. Compare the proposed route with your order using estimated walking times, venue hours, and special windows, then approve the route.
- **Invite and coordinate.** Share a public or private crawl, collect RSVPs, and assign a Navigator, Photographer, or Designated Driver. Members can chat, check in, and get directions to catch up with the group.
- **Adjust during the crawl.** Follow live arrival estimates and see when the group may miss a special. Hosts can leave early, swap the next stop, or skip it. The built web app can cache an upcoming or live crawl and queue chat messages and check-ins while offline.
- **Wrap up.** Use the ride board and home-safe check-in, view the shared photo album, and open a recap of stops visited, time out, and specials caught.

## Quick start

Start local PostgreSQL and Redis with the settings in the [prerequisites](#prerequisites-and-compatibility). If Docker is installed, `docker compose up -d --wait db redis` from the cloned checkout starts both with the expected defaults.

```bash
git clone https://github.com/otey247/crawl.git
cd crawl
npm ci
cp apps/api/.env.example apps/api/.env
npm run build -w @crawl/core
npm run db:seed
npm run dev
```

Run the seed against a disposable development database. It migrates the schema, then replaces existing crawl data. If your PostgreSQL or Redis connection differs from the defaults, edit `apps/api/.env` before seeding.

Open the [local sign-in page](http://localhost:5173/signin). Under **Development · sign in as**, select **Alex Rivera**. Open **My Crawls**, choose **Soulard Saturday Crawl**, select **Start crawl**, then **Simulate walk**. The live view shows the current or next stop as the simulated group moves.

## Prerequisites and compatibility

| Requirement | Supported local setup |
| --- | --- |
| Node.js and npm | Node.js 22 with npm. CI and the container build use Node 22. |
| PostgreSQL | PostgreSQL 16 is used by CI and Compose. The default URL expects database `crawl`, user `crawl`, password `crawl`, and port 5432. PostGIS is optional. |
| Redis | Redis 7 is used by CI and Compose. The default URL is `redis://localhost:6379`. |
| Browser | Use a browser with WebGL for the map. Offline caching and Web Push use the built web app on HTTPS or localhost. |

## Architecture

```mermaid
flowchart TD
    Web["React + MapLibre PWA"] -->|"HTTP and Socket.IO"| API["Fastify API and live engine"]
    API --> Database["PostgreSQL"]
    API --> Redis["Redis and BullMQ"]
    Redis --> Worker["Route and photo workers"]
    Worker --> Database
    API --> Media["Local signed media storage"]
    Worker --> Media
    Worker --> Providers["Routing, weather, and optional Claude"]
    Web --> Tiles["External vector tiles"]
```

The API owns crawl state and enforces membership and role permissions. The web client renders updates from Socket.IO. The shared TypeScript package calculates route order and ETA changes. See the [architecture guide](docs/ARCHITECTURE.md) for the runtime boundaries and data flows.

## Development and testing

```bash
npm run typecheck
npm test
npm run build
python3 scripts/validate_readme.py README.md --check-linked-docs
```

`npm test` runs the core unit tests and API integration tests. Create a separate `crawl_test` PostgreSQL database owned by `crawl` before running it. The API tests use Redis database 1 by default. See [Contributing](CONTRIBUTING.md) for test overrides and screenshot maintenance.

## Configuration and security

The API reads `apps/api/.env` during local development. The sample config allows seeded sign-in and uses a development signing secret. For a shared environment, disable development sign-in, set a strong JWT secret, and configure the public origins and Web Push keys.

Email-link sign-in and venue-domain verification have development flows. The production code paths require a transactional email integration before those flows can deliver email. See the [configuration reference](docs/configuration.md) and [security reporting guide](SECURITY.md).

## Documentation and support

- [Architecture and implementation boundaries](docs/ARCHITECTURE.md)
- [Configuration reference](docs/configuration.md)
- [Deployment and Docker Compose](docs/deployment.md)
- [Troubleshooting](docs/troubleshooting.md)
- [12 Bars of Charity 2026 sample and venue directory](docs/12-BARS-CHARITY-2026.md)
- [Data sources and photo attribution](docs/data-sources.md)
- [GitHub issues](https://github.com/otey247/crawl/issues)

## Contributing

See [Contributing](CONTRIBUTING.md) for setup, verification, and what to include in a pull request.

## License

This repository does not include a software license. OpenStreetMap data is available under the ODbL. Venue photos have separate usage terms. See [Data sources and attribution](docs/data-sources.md).
