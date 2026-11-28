import { describe, expect, it } from 'vitest';
import { charity2026, charityAddresses, charityAddressByName, charityFixtureIsValid, charityVenueRouteEligible, matchCharityVenue } from '../src/services/charity2026.js';

describe('12 Bars of Charity 2026 fixture', () => {
  it('preserves 36 unique organizer-listed candidates and an eight-stop sample', () => {
    expect(charityFixtureIsValid()).toBe(true);
    expect(charity2026.date).toBe('2026-12-19');
    expect(charity2026.lineupStatus).toBe('TBD');
    expect(charity2026.specialsStatus).toBe('TBD');
  });
  it('has 35 sourced street addresses and one unresolved multi-location venue', () => {
    expect(charityAddresses.filter((v) => !!v.address)).toHaveLength(35);
    expect(charityAddressByName.get('Urban Chestnut Brewing Company')?.addressOptions).toHaveLength(2);
    expect(charityAddresses.every((v) => v.sourceUrl.startsWith('https://'))).toBe(true);
  });
  it('blocks closed, ambiguous and unconfirmed operations from route selection', () => {
    for (const name of ["Paddy O's", 'Purple Quarters', 'Wheelhouse', 'Urban Chestnut Brewing Company']) {
      expect(charityVenueRouteEligible(charityAddressByName.get(name)!)).toBe(false);
    }
    expect(charityVenueRouteEligible(charityAddressByName.get("McGurk's")!)).toBe(true);
  });
  it('resolves only an exact name or explicit known alias', () => {
    const existing = [{ name: "McGurk's Irish Pub", id: 1 }, { name: "Molly's in Soulard", id: 2 }];
    expect(matchCharityVenue("McGurk's", existing)?.id).toBe(1);
    expect(matchCharityVenue("Molly's", existing)?.id).toBe(2);
    expect(matchCharityVenue('Atomic by Jamo', existing)).toBeNull();
  });
  it('rejects duplicate and ambiguous matches instead of guessing map coordinates', () => {
    expect(matchCharityVenue('PBR', [{ name: 'PBR' }, { name: 'PBR' }])).toBeNull();
    expect(matchCharityVenue('No such venue', [{ name: 'No such venue' }])).toBeNull();
  });
});
