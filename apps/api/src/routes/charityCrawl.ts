import { DateTime } from 'luxon';
import { z } from 'zod';
import type { FastifyInstance } from 'fastify';
import { userId } from '../auth.js';
import { one, query, tx } from '../db/pool.js';
import { badRequest, forbidden } from '../lib/errors.js';
import { charity2026, charityAddressByName, charityVenueRouteEligible, matchCharityVenue } from '../services/charity2026.js';
import { venueDTO } from '../services/repo.js';
import { detail } from './crawls.js';

const VENUES = `select v.id, v.osm_id, coalesce(v.name_override, v.name) as name, v.lat, v.lng,
  v.address, v.category, v.price_level, v.tags, v.opening_hours, v.image_url,
  v.image_credit, v.status, v.status_note, v.neighborhood_id,
  (v.claimed_by is not null) as verified
  from venues v join neighborhoods n on n.id = v.neighborhood_id
  where n.city_id = 'stl' and v.status = 'open'`;

async function candidates() {
  const current = await query(VENUES);
  return charity2026.venueNames.map((name) => {
    const addressInfo = charityAddressByName.get(name);
    if (!addressInfo) throw new Error(`Address verification missing for ${name}`);
    // Do not route to closed venues or ambiguous venue locations.
    const row = charityVenueRouteEligible(addressInfo) ? matchCharityVenue(name, current) : null;
    return { name, addressInfo, venue: row ? venueDTO(row, [], charity2026.timezone) : null };
  });
}

export async function charityCrawlRoutes(app: FastifyInstance) {
  /** All 36 official-page candidates, including names that do not have confirmed map coordinates. */
  app.get('/featured-events/12-bars-of-charity-stl-2026', async () => ({
    ...charity2026,
    candidates: await candidates(),
  }));

  /** Create a personal draft from mapped venues only. Never pre-approve a route. */
  app.post('/featured-events/12-bars-of-charity-stl-2026/crawls', {
    preHandler: app.authenticate,
  }, async (req) => {
    const body = z.object({
      venueNames: z.array(z.string()).min(2).max(15),
      visibility: z.enum(['public', 'private']).default('private'),
      startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).default(charity2026.startTime),
    }).parse(req.body);
    if (new Set(body.venueNames).size !== body.venueNames.length) throw badRequest('Choose each venue once');
    const available = await candidates();
    const selected = body.venueNames.map((name) => available.find((x) => x.name === name));
    if (selected.some((x) => !x?.venue)) {
      throw badRequest('Selected venues must have a confirmed operating status and a uniquely mapped location before they can become stops');
    }
    const uid = userId(req);
    const adult = await one('select dob_verified_at from users where id = $1', [uid]);
    if (!adult?.dob_verified_at) throw forbidden('Confirm you are 21 or older to create crawls');
    const startAt = DateTime.fromISO(`${charity2026.date}T${body.startTime}`, { zone: charity2026.timezone });
    if (!startAt.isValid) throw badRequest('Invalid date or time');

    const crawlId = await tx(async (db) => {
      const c = (await db.query(
        `insert into crawls (organizer_id, title, description, visibility, date, start_at, timezone, neighborhood_id)
         values ($1,$2,$3,$4,$5,$6,$7,'soulard') returning id`,
        [uid, '12 Bars of Charity 2026 · My Crawl',
          'Personal, unofficial route based on the organizer’s preliminary venue list. Specials and shuttles TBD. Verify participation before going.',
          body.visibility, charity2026.date, startAt.toISO(), charity2026.timezone],
      )).rows[0];
      await db.query(`insert into memberships (crawl_id, user_id, role, rsvp) values ($1,$2,'organizer','going')`, [c.id, uid]);
      for (const [i, entry] of selected.entries()) {
        await db.query('insert into crawl_stops (crawl_id, venue_id, position, dwell_min) values ($1,$2,$3,30)',
          [c.id, entry!.venue!.id, i]);
      }
      return c.id as string;
    });
    return detail(crawlId, uid);
  });
}
