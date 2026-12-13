# Data sources and attribution

## Maps and venues

Venue locations, opening hours, and road and park geometry are sourced from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under the ODbL. The web client uses OpenFreeMap vector tiles by default. The seed applies display names, tags, and price levels as local overrides. It does not write changes to OpenStreetMap.

Refresh a configured neighborhood with `npm run venues:import -- soulard`. Set `OVERPASS_URL` for a different Overpass instance. The development seed flags Llywelyn's Soulard and Bar 101 as reported closed and hides them from discovery. Confirm operating status before changing either record.

## Photos and specials

The seed includes venue website photos for 10 Soulard bars with in-app credits. The [research manifest](../apps/api/data/venue-images/research-manifest.json) records the sources. Obtain permission before publishing those photos in a hosted instance or replace them with photos you have permission to use. Venues without a photo display the app's fallback artwork. A verified venue can upload its own listing photo.

From `apps/api`, refresh the checked-in image set with `npx tsx src/scripts/import-venue-images.ts <manifest> <dir>`, where the manifest lists the local files and their credits.

Seeded drink specials are development data. They carry a crowd-report label and are unverified offers. Keep them out of event listings and shared deployments.

## St. Louis events

The sync service loads curated Mardi Gras and St. Patrick's Day entries and the checked-in fixture for the 2027 Cardinals home schedule. From the repository root, run `npx tsx apps/api/src/scripts/import-cardinals.ts 2028` to fetch a season's home schedule from the MLB Stats API into the API event-data directory. Review the fixture and the loader before changing the season. See the separate [12 Bars of Charity sample and venue directory](12-BARS-CHARITY-2026.md) for the source-linked event data.
