# Crawl architecture

Crawl is a React progressive web app backed by a Fastify API. The server owns the itinerary and live crawl state. The browser renders the map and itinerary, sends user actions, and listens for updates. The [README diagram](../README.md#architecture) shows the main runtime path.

## Components and access boundaries

| Component | Responsibility |
| --- | --- |
| [Web app](../apps/web) | Vite, React, and MapLibre GL. Renders discovery, route planning, live crawls, and member features. The production bundle includes the service worker. |
| [API](../apps/api) | Fastify serves HTTP routes and opens Socket.IO rooms for crawl members. An additional host room receives live state with proposed route adjustments. |
| [Shared core](../packages/core) | TypeScript domain types and DTOs, the route solver, recurring time windows, and live ETA and special classification. |
| PostgreSQL | Stores venues, crawls, memberships, photos and claim metadata, curated events, routing cache, and weather cache. The optional PostGIS migration adds a geography column and GiST index. |
| Redis and BullMQ | Run route and photo queues, share Socket.IO events across API processes, and coordinate tick locks and rate limits. Workers run in the API by default or in the separate Compose worker. |
| Local media storage | Issues signed uploads and reads. The API and photo worker share the filesystem volume in Compose. |

Public crawl pages can be viewed without membership. The API checks membership for member actions and checks organizer or co-host permissions for host actions. Route approval is reserved for the organizer. Each client subscribes to the crawl room after the server authorizes access. Private invite URLs carry scoped tokens. Preview crawlers can receive the public crawl summary or the private summary exposed by a valid invite.

## Route planning

The API builds a matrix of walking times and distances using Valhalla when configured, otherwise the OSRM foot profile. If the selected provider fails, it falls back to a straight-line distance adjusted by a street-grid factor. Routing results are cached for 30 days by coordinates and costing.

The TypeScript solver scores the walking legs, missed special windows, time waiting for a venue to open, and rain risk at outdoor stops. Quiet and scenic penalties use OpenStreetMap road and park geometry. A Held-Karp search with bounded cost and arrival-time labels runs for up to 12 stops. Larger crawls use a multi-start local search with or-opt and 2-opt under a three-second budget. Both paths honor locked positions.

A special counts toward the plan when it overlaps the stay by at least 20 minutes or covers the whole stay if it is shorter. Venue hours are evaluated in the crawl's time zone. The route panel compares the proposed sequence against the organizer's order and lists expected arrivals and missed or caught specials. Approval saves the new stop order and planned times.

With Claude configured, the API can send a short organizer preference and calculated route details for preference parsing and a plain-language explanation. The local fallback uses keyword rules and templates. The model does not generate walking geometry, choose the final sequence, or approve routes.

## Live state and member features

The API broadcasts live snapshots, arrival or departure, and special alerts. The Navigator, or the default live leader, can opt in to publish the group's position. Positions are throttled to 30 seconds. Arrival uses a 40 m radius and a two-minute dwell, and a host can confirm arrival manually. The live engine uses consecutive evaluations before alerting and deduplicates alerts. Delays project forward from the approved plan.

- **Catch up.** Members can target the current or next stop. When the group moves, the API updates the destination. Check-in or an opted-in position within 60 m confirms arrival.
- **Ride board.** Members with the Designated Driver role can offer seats. Booking locks the offer row to enforce capacity. The board shares destination areas with members and closes 12 hours after the crawl ends.
- **Reminders.** Jobs use a Redis lock and deduplicate by crawl, member, and reminder type. Web Push is available through the service worker. The app also supports in-app notifications and an Expo push transport for native tokens.
- **Recap.** Uses stops actually visited, approved route legs when available, catch windows, and photo picks. The members-only recap card endpoint returns a shareable graphic without member names or photos.

## Media and offline access

The included storage driver issues signed upload URLs valid for 10 minutes and signed reads valid for an hour. The worker validates uploads and makes thumbnails. Reporting can auto-hide photos after three reports, and hosts can hide photos. The code has no automated content screening, S3 or Blob storage implementation, or scheduled album retention job.

The service worker precaches the production web bundle and uses network-first caching for selected crawl reads. Opening a crawl that is live or starts within a day can precache map tiles at zoom levels 10 to 14 and label glyphs. Offline chat and check-ins queue in local storage and replay on reconnect. Sign-out clears user-scoped cached reads.

Link-preview routes return a title, date, first stop, and a 1200 × 630 image for preview crawlers. The browser still gets the web app on ordinary requests.

## Templates, city data, and venue claims

- **Templates.** Store venue IDs and stay lengths. Creating a draft from a template rechecks venue status and omits closures.
- **Event calendar.** Curated St. Louis events sync at API startup. Crowd factors pad walking times for overlapping events. They do not encode street closures. See [Data sources](data-sources.md#st-louis-events) for the schedule fixtures.
- **Weather.** National Weather Service forecasts are cached per grid cell for 30 minutes. A crawl page refreshes the cache in the background. The optimizer can wait for a fresh forecast and adjusts the ordering cost for outdoor stops based on rain probability.
- **Venue claims.** A claim matching the venue website domain can be verified with a six-digit code. Codes expire after 30 minutes and allow five attempts. Email delivery is stubbed in production. Other claims go to the admin queue. Verified venues can manage specials and photos and see aggregate counts and times.
- **Follows.** One-way follows can surface public crawls when the person shares activity with followers. Private crawls are excluded.

See [Configuration](configuration.md) for runtime values and [Deployment](deployment.md) for the local container topology and shared-instance settings.
