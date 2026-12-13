# Configuration

For local development, copy [apps/api/.env.example](../apps/api/.env.example) to `apps/api/.env`. The API reads it when started with the workspace scripts. The web app reads `VITE_*` values from the web workspace or from the environment at build time.

## API and workers

| Setting | Behavior |
| --- | --- |
| `DATABASE_URL`, `REDIS_URL` | PostgreSQL and Redis connections. The API and separate worker use the same services. |
| `JWT_SECRET` | Signs session tokens and local media URLs. Set a strong, unique value in shared environments. |
| `APP_URL`, `API_URL`, `CORS_ORIGINS` | Public web origin for invite and sign-in links, public API origin for signed media URLs, and comma-separated allowed browser origins. |
| `HOST`, `PORT` | API listen address and port. The defaults are `0.0.0.0` and `4000`. |
| `NODE_ENV`, `DEV_LOGIN` | Production mode disables walk simulation and changes email and Web Push behavior. Set `DEV_LOGIN=false` explicitly for shared environments. A supplied `DEV_LOGIN=true` enables seeded sign-in even in production mode. |
| `INLINE_WORKERS` | Workers run in the API process by default. Set to `false` when running a separate worker. |
| `STORAGE_DIR` | Local storage for uploaded media and development Web Push keys. The included storage implementation uses the filesystem. A separate worker needs access to the same media directory as the API. |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Stable Web Push keys and a contact URI. Production Web Push requires both keys. Development can generate and save them locally. |
| `VALHALLA_URL`, `OSRM_URL`, `ROUTING_TIMEOUT_MS` | With a Valhalla URL, the API uses Valhalla for pedestrian routing. Otherwise it uses OSRM's foot profile. If the selected provider fails, the API uses a street-grid approximation for the route geometry, distance, and time. |
| `OVERPASS_URL` | Overpass endpoint for importing venue and neighborhood geometry. |
| `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`, `LLM_DISABLED` | Optional Claude calls to interpret free-text organizer preferences and explain calculated routes. Keyword parsing and templated explanations handle missing credentials and provider errors. Routing and approval stay in the application. |
| `WEATHER_DISABLED`, `LIVE_TICK_S` | Set `WEATHER_DISABLED=true` to skip National Weather Service calls. The live tick interval defaults to 30 seconds. |

## Web build

| Setting | Behavior |
| --- | --- |
| `VITE_API_PROXY` | API target for Vite dev and preview. Defaults to `http://localhost:4000`. |
| `VITE_TILES_URL`, `VITE_GLYPHS_URL` | MapLibre vector tile and glyph endpoints. Defaults use OpenFreeMap. Use an OpenMapTiles-compatible source when changing providers. The web Dockerfile accepts both settings as build arguments. |

## Authentication and data handling

The API exchanges a single-use, 15-minute magic link for a session JWT. Development returns the link and exposes seeded sign-in. Production constructs the link but does not send email. Venue-domain verification also needs an email integration. Apple and Google sign-in return a provider-not-configured error.

Crawl operations enforce permissions for the organizer, co-hosts, and members. The 21+ gate records a user attestation. Location sharing is opt-in. Photo access uses signed URLs after the API checks the requester's permissions. Sign-out clears user-scoped reads from the service worker cache.

Keep JWT signing secrets, API keys, database credentials, and private Web Push keys out of source control. See [Deployment](deployment.md) for shared-instance settings and [Security reporting](../SECURITY.md) for vulnerability reports.
