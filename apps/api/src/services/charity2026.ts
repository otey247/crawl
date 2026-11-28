/** Names are transcribed verbatim from the organizer's 2026 TBD list. No invented coordinates. */
import { readFileSync } from 'node:fs';

export interface Charity2026Fixture {
  id: string;
  title: string;
  date: string;
  startTime: string;
  timezone: string;
  sourceUrl: string;
  pickup: string;
  pickupAddress: string;
  lineupStatus: string;
  specialsStatus: string;
  shuttleStatus: string;
  officialDateConfirmed: boolean;
  notes: string;
  venueNames: string[];
  sampleVenueNames: string[];
}

export const charity2026: Charity2026Fixture = JSON.parse(
  readFileSync(new URL('../../data/events/12-bars-of-charity-stl-2026.json', import.meta.url), 'utf8'),
);

/** Source-linked addresses do not establish event participation or pedestrian coordinates. */
export interface CharityVenueAddress {
  name: string;
  neighborhood: string;
  address: string | null;
  sourceUrl: string;
  verifiedOn: string;
  operatingStatus: 'appears_active' | 'temporarily_closed' | 'permanently_closed' | 'status_uncertain' | 'location_unspecified';
  note?: string;
  addressOptions?: string[];
  additionalSourceUrls?: string[];
}
export const charityAddresses: CharityVenueAddress[] = (
  JSON.parse(readFileSync(new URL('../../data/events/12-bars-of-charity-stl-2026-addresses.json', import.meta.url), 'utf8')) as {
    venues: CharityVenueAddress[];
  }
).venues;
export const charityAddressByName = new Map(charityAddresses.map((v) => [v.name, v]));
export const charityVenueRouteEligible = (v: CharityVenueAddress) =>
  v.operatingStatus === 'appears_active' && !!v.address;

/** Only verified, unambiguous venue aliases. Never fuzzy-match a venue name into coordinates. */
export const CHARITY_ALIASES: Record<string, string> = {
  'Dukes': "Duke's",
  'FanDuel Sports Network Live!': 'Live! Arena',
  'PBR': 'PBR St. Louis',
  'Social Bar': 'Social Bar & Grill Soulard',
  'Rehab': 'Rehab Bar & Grill',
  'Gramophone': 'The Gramophone',
  'Calypso': 'Calypso Spirits & Bar',
  'Chapter 3 Soulard': 'Chapter 3 in Soulard',
  'HI-Hat': 'The Hi-Hat',
  'ITAP': 'International Tap House',
  "McGurk's": "McGurk's Irish Pub",
  "Molly's": "Molly's in Soulard",
};
const key = (s: string) => s.trim().toLocaleLowerCase('en-US');

export function matchCharityVenue<T extends { name: string }>(listedName: string, venues: T[]): T | null {
  if (!charity2026.venueNames.includes(listedName)) return null;
  const expected = key(CHARITY_ALIASES[listedName] ?? listedName);
  const matches = venues.filter((v) => key(v.name) === expected);
  return matches.length === 1 ? matches[0] : null;
}

export function charityFixtureIsValid() {
  const f = charity2026;
  return f.venueNames.length === 36 &&
    new Set(f.venueNames).size === f.venueNames.length &&
    f.sampleVenueNames.length === 8 &&
    f.sampleVenueNames.every((name) => f.venueNames.includes(name)) &&
    charityAddresses.length === 36 &&
    new Set(charityAddresses.map((v) => v.name)).size === 36 &&
    f.venueNames.every((name, i) => charityAddresses[i]?.name === name) &&
    charityAddresses.every((v) => v.sourceUrl.startsWith('https://') && (v.address || v.addressOptions?.length));
}
