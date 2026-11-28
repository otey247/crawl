# 12 Bars of Charity · St. Louis 2026 sample

**Official event:** Saturday, December 19, 2026. Source: https://12barsofcharity.com/st-louis/ (checked November 28, 2026).

The organizer page says **2026 Participating Venues TBD**, **Drink Specials TBD**, **Shuttle Map TBD** and **Sweatshirt Pickup Times TBD**. The list of 36 venue names is reproduced as *provisional candidates*, not a confirmed lineup or route. The pickup site is Together Credit Union Plaza at Ballpark Village. Ballpark Village advertises a 2 PM start: https://stlballparkvillage.com/Events-and-Entertainment/Events/12-Bars-of-Charity.

## Find it in Crawl

- In Explore, open **12 Bars of Charity 2026**. URL: `/events/12-bars-of-charity-2026`.
- The page shows all **36 names**, their location-match state, and a map with pins for the ones already in Crawl's St. Louis venue database.
- The preselected **eight-stop sample** uses existing OpenStreetMap-backed Soulard places: McGurk's, Molly's, HI-Hat, Dukes, D's Place, Big Daddy's, Great Grizzly Bear, and ITAP.
- Change the stops (2–15 mapped locations), starting time, and public/private visibility. **Create draft and review route** creates your personal draft for Dec 19; open the Plan tab to optimize and explicitly approve the walking route.
- There is no official order and no reason to try to walk all 36 bars. The 15-stop guard remains in effect, and the event includes destinations in different neighborhoods. Do not infer shuttle legs from a walking-route calculation.

## Adding the remaining locations

The original Soulard OSM fixture only covers a subset of these businesses. **Do not insert invented coordinates, reuse the Ballpark Village address for all stadium bars, or silently alias similarly named businesses.** The page preserves all 36 names and marks venues without a unique current St. Louis match as needing verification.

To turn a candidate into a routed stop:

1. Confirm its current street address and location from the venue's official site or reliable map data, and verify it's the same establishment (including location for chains).
2. Add or update a real `venues` record for St. Louis, preferably through `npm run venues:import -- <neighborhood>` for the supported OSM areas, or a reviewed database import. Set `neighborhood_id`, coordinates, address and `status='open'`. A unique exact name is automatically matched; explicit aliases live in `services/charity2026.ts`.
3. Reload the event page. A candidate becomes selectable only when matched to **exactly one** open venue in a St. Louis neighborhood.
4. Test pedestrian routes, sidewalks, distances and operating hours. Repeat as the organizer confirms the final lineup.

The event directory is sourced from `apps/api/data/events/12-bars-of-charity-stl-2026.json`. Update that file as the 2026 list changes; retain a link and the publication date. Event-specific drink specials should be added only from confirmed, dated primary-source announcements or venue-managed data. Existing development specials in the Soulard seed are fictional and **must not** be passed off as charity-event discounts.

## Development and safety

`npm run db:seed` **truncates** development tables. It now includes one public example crawl and the curated sample template; never run it against a live database. The featured event GET endpoint works with any migrated database, and its POST endpoint creates a new crawl transactionally for an authenticated adult without resetting data. For existing deployments, `npm run db:migrate` and application deployment are sufficient to make the directory available; the eight-stop sample depends on having the seeded/curated Soulard venues.

The public event is independent of Crawl; do not present the sample as the official organizer itinerary, or imply that Crawl tickets or invitations provide entry, transportation, or event specials.
