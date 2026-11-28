import { useMutation, useQuery } from '@tanstack/react-query';
import { CalendarDays, Check, Clock3, ExternalLink, MapPin, Search, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { MapView } from '../components/MapView';
import { Button, PageSpinner, TopBar, errorMessage, inputCls } from '../components/ui';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';

const EVENT_URL = '/events/12-bars-of-charity-2026';
export function CharityCrawl2026() {
  const nav = useNavigate();
  const { me } = useAuth();
  const event = useQuery({ queryKey: ['charity-2026'], queryFn: api.charity2026 });
  const [selected, setSelected] = useState<string[]>([]);
  const [initialized, setInitialized] = useState(false);
  const [search, setSearch] = useState('');
  const [visibility, setVisibility] = useState<'public' | 'private'>('private');
  const [startTime, setStartTime] = useState('14:00');
  useEffect(() => {
    if (event.data && !initialized) {
      setSelected(event.data.sampleVenueNames.filter((name) => event.data!.candidates.some((c) => c.name === name && c.venue)));
      setStartTime(event.data.startTime);
      setInitialized(true);
    }
  }, [event.data, initialized]);

  const create = useMutation({
    mutationFn: () => api.createCharity2026Crawl({ venueNames: selected, visibility, startTime }),
    onSuccess: (c) => nav(`/crawls/${c.id}/plan`),
  });
  const data = event.data;
  const candidates = data?.candidates ?? [];
  const mapped = useMemo(() => candidates.filter((c) => c.venue), [candidates]);
  const pins = useMemo(() => candidates
    .filter((c) => c.venue && selected.includes(c.name))
    .map((c, i) => ({
      id: c.venue!.id, lat: c.venue!.lat, lng: c.venue!.lng,
      number: i + 1, name: c.name, category: c.venue!.category,
    })), [candidates, selected]);
  const filtered = candidates.filter((c) => c.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()));
  const canCreate = selected.length >= 2 && selected.length <= 15;

  const toggle = (name: string) => setSelected((current) =>
    current.includes(name) ? current.filter((x) => x !== name) : current.length < 15 ? [...current, name] : current);

  if (event.isLoading) return <PageSpinner />;
  if (!data) return <div className="p-6"><TopBar back="/" /><p className="mt-4 text-dim">Could not load the charity crawl directory.</p></div>;

  return (
    <div className="min-h-full pb-12">
      <TopBar back="/" />
      <header className="px-4 pt-4">
        <p className="text-[12px] font-bold uppercase tracking-[0.15em] text-amber">St. Louis · Community example</p>
        <h1 className="mt-2 font-display text-[33px] font-semibold leading-tight">12 Bars of Charity 2026</h1>
        <div className="mt-3 flex flex-wrap gap-4 text-[14px] text-dim">
          <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-4" /> Sat, Dec 19</span>
          <span className="inline-flex items-center gap-1.5"><Clock3 className="size-4" /> 2:00 PM event start</span>
          <span className="inline-flex items-center gap-1.5"><Users className="size-4" /> 36 listed venues</span>
        </div>
        <p className="mt-3 text-[14px] leading-relaxed text-dim">
          The organizer has announced the event date, but labels the 2026 participating venues, drink specials, and shuttle map as TBD. This is an unofficial personal planning example, not the official event itinerary.
        </p>
        <a className="mt-3 inline-flex items-center gap-1.5 text-[14px] font-semibold text-amber" href={data.sourceUrl} target="_blank" rel="noopener noreferrer">
          Official event and tickets <ExternalLink className="size-4" />
        </a>
      </header>

      <section className="mx-4 mt-5 rounded-2xl border border-line bg-surface p-4">
        <p className="text-[12px] font-bold uppercase tracking-wide text-dim">Event check-in</p>
        <p className="mt-1 text-[16px] font-semibold">{data.pickup}</p>
        <p className="mt-1 text-[13px] text-dim">{data.pickupAddress}</p>
        <p className="mt-2 text-[13px] text-dim">Sweatshirt pickup hours, shuttle route, and event-specific drink offers still need official confirmation.</p>
      </section>

      <section className="px-4 pt-7">
        <h2 className="font-display text-[23px] font-semibold">Build your own route</h2>
        <p className="mt-1 text-[14px] text-dim">
          Pick 2 to 15 mapped bars. The eight selected stops are a walkable Soulard example, not an official suggested route.
          The organizer will review any optimized order before approval.
        </p>
        <div className="mt-4 flex items-center justify-between text-[13px]">
          <span className="text-dim">{mapped.length} mapped · {candidates.length - mapped.length} still need map coordinates or operating-status review</span>
          <button onClick={() => setSelected(data.sampleVenueNames.filter((n) => candidates.some((c) => c.name === n && c.venue)))} className="font-semibold text-amber">
            Reset to sample
          </button>
        </div>
      </section>

      <MapView className="mx-4 mt-3 h-[240px] rounded-2xl border border-line"
        center={pins[0] ?? { lat: 38.6083, lng: -90.2052 }}
        zoom={14}
        stops={pins}
        fitKey={selected.join(':')}
        padding={{ top: 40, bottom: 40, left: 30, right: 30 }}
      />

      <section className="px-4 pt-5">
        <div className="relative">
          <Search className="absolute left-3 top-3 size-5 text-dim" />
          <input className={`${inputCls} w-full pl-11`} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter 36 listed venues" aria-label="Filter listed venues" />
        </div>
        <ul className="mt-3 space-y-2">
          {filtered.map((entry) => {
            const active = selected.includes(entry.name);
            const resolved = !!entry.venue;
            const info = entry.addressInfo;
            const statusMessage: Record<string, string> = {
              temporarily_closed: 'Temporarily closed',
              permanently_closed: 'Permanently closed',
              status_uncertain: 'Status needs review',
              location_unspecified: 'Branch unspecified',
            };
            const canRoute = info.operatingStatus === 'appears_active';
            return (
              <li key={entry.name}>
                <label className="flex min-h-[64px] items-center gap-3 rounded-2xl border border-line bg-surface p-3">
                  <input type="checkbox" className="size-5 accent-amber" checked={active} disabled={!resolved || (!active && selected.length >= 15)}
                    onChange={() => toggle(entry.name)} aria-label={`Choose ${entry.name}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-semibold">{entry.name}</span>
                    <span className="mt-0.5 block text-[12px] text-dim">
                      {info.address ?? info.addressOptions?.join(' / ') ?? 'Street address not available'}
                    </span>
                    {info.note ? <span className="mt-1 block text-[12px] text-dim">{info.note}</span> : null}
                    <a href={info.sourceUrl} target="_blank" rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[12px] font-medium text-amber"
                      onClick={(e) => e.stopPropagation()}>
                      Address source <ExternalLink className="size-3" />
                    </a>
                  </span>
                  {resolved
                    ? <span title="Mapped in Crawl" className="flex shrink-0 items-center gap-1 text-[12px] text-dim"><Check className="size-4" /> Mapped</span>
                    : <span className="max-w-24 shrink-0 text-right text-[12px] font-medium text-dim">
                        {canRoute ? 'Needs map pin' : statusMessage[info.operatingStatus] ?? 'Needs review'}
                      </span>}
                </label>
              </li>
            );
          })}
        </ul>
        {!filtered.length ? <p className="py-6 text-center text-[14px] text-dim">No listed venues match that search.</p> : null}
      </section>

      <section className="mx-4 mt-6 rounded-2xl border border-line bg-surface p-4">
        <p className="font-display text-[20px] font-semibold">Create my crawl</p>
        <div className="mt-4 flex gap-3">
          <label className="flex-1 text-[13px] text-dim">Start time
            <input aria-label="Crawl start time" type="time" className={`${inputCls} mt-1 w-full`} value={startTime} onChange={(e) => setStartTime(e.target.value)} />
          </label>
          <div className="flex-1 text-[13px] text-dim">
            Visibility
            <div className="mt-1 flex h-[46px] rounded-xl border border-line">
              {(['private', 'public'] as const).map((v) =>
                <button key={v} type="button" onClick={() => setVisibility(v)}
                  className={`flex-1 rounded-xl px-2 text-[13px] font-semibold ${visibility === v ? 'bg-fg text-ink' : 'text-dim'}`}>
                  {v === 'private' ? 'Private' : 'Public'}
                </button>)}
            </div>
          </div>
        </div>
        <p className="mt-3 text-[13px] text-dim">{selected.length} stops selected · December 19, 2026 · Route starts as an unapproved draft.</p>
        {create.error ? <p className="mt-2 text-[13px] text-alert">{errorMessage(create.error)}</p> : null}
        <Button size="lg" className="mt-4 w-full" loading={create.isPending} disabled={!canCreate}
          onClick={() => me ? create.mutate() : nav(`/signin?next=${encodeURIComponent(EVENT_URL)}`)}>
          <MapPin className="size-5" /> {me ? 'Create draft and review route' : 'Sign in to create crawl'}
        </Button>
      </section>
    </div>
  );
}
