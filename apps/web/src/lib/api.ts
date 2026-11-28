import type {
  CrawlDetailDTO,
  CrawlSummaryDTO,
  EventDTO,
  FriendActivityDTO,
  InviteDTO,
  InvitePreviewDTO,
  LiveSpecialDTO,
  LiveStateDTO,
  MeDTO,
  MemberDTO,
  MessageDTO,
  NeighborhoodDTO,
  NotificationDTO,
  PhotoDTO,
  PreferenceTag,
  ProfileDTO,
  RecapDTO,
  RideBoardDTO,
  RouteDTO,
  ScheduleFix,
  SpecialDTO,
  TemplateDTO,
  UserDTO,
  VenueClaimDTO,
  VenueDTO,
  VenueInsightsDTO,
  VisitedHistoryDTO,
} from '@crawl/core';

const BASE = import.meta.env.VITE_API_URL ?? '';
const TOKEN_KEY = 'crawl.token';

export const tokenStore = {
  get: () => {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (t: string | null) => {
    try {
      if (t) localStorage.setItem(TOKEN_KEY, t);
      else localStorage.removeItem(TOKEN_KEY);
    } catch {
      /* storage unavailable */
    }
  },
};

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  const token = tokenStore.get();
  if (token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';
  const res = await fetch(`${BASE}/v1${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data?.error ?? res.statusText, data?.code);
  return data as T;
}

const get = <T,>(p: string) => request<T>('GET', p);
const post = <T,>(p: string, b: unknown = {}) => request<T>('POST', p, b);
const patch = <T,>(p: string, b: unknown) => request<T>('PATCH', p, b);
const put = <T,>(p: string, b: unknown) => request<T>('PUT', p, b);
const del = <T,>(p: string) => request<T>('DELETE', p);

const qs = (o: Record<string, string | number | undefined | null>) => {
  const e = Object.entries(o).filter(([, v]) => v !== undefined && v !== null && v !== '');
  return e.length ? '?' + new URLSearchParams(e.map(([k, v]) => [k, String(v)])).toString() : '';
};

export interface SpecialInput {
  title: string;
  details?: string | null;
  daysOfWeek: number[];
  startTime: string;
  endTime: string;
  validFrom?: string | null;
  validTo?: string | null;
  crawlId?: string | null;
}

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
export interface Charity2026Event {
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
  notes: string;
  venueNames: string[];
  sampleVenueNames: string[];
  candidates: { name: string; venue: VenueDTO | null; addressInfo: CharityVenueAddress }[];
}

export const api = {
  // auth
  devUsers: () => get<UserDTO[]>('/auth/dev-users'),
  magicLink: (email: string, displayName?: string) => post<{ sent: boolean; devLink?: string }>('/auth/magic-link', { email, displayName }),
  session: (body: { provider: 'magic_link'; token: string } | { provider: 'dev'; userId: string }) => post<{ token: string; user: MeDTO }>('/auth/session', body),
  me: () => get<MeDTO>('/me'),
  updateMe: (b: { displayName?: string; activityVisibility?: 'followers' | 'nobody' }) => patch<MeDTO>('/me', b),
  verifyAge: () => post<MeDTO>('/me/age-verification', { confirmedOfAge: true, minimumAge: 21 }),

  // venues
  neighborhoods: () => get<NeighborhoodDTO[]>('/neighborhoods'),
  venues: (o: { q?: string; neighborhood?: string; near?: string; limit?: number }) => get<VenueDTO[]>(`/venues/search${qs(o)}`),
  venue: (id: string) => get<VenueDTO>(`/venues/${id}`),
  addSpecial: (venueId: string, body: SpecialInput) => post<SpecialDTO>(`/venues/${venueId}/specials`, body),
  deleteSpecial: (id: string) => del<{ ok: true }>(`/specials/${id}`),
  confirmSpecial: (id: string) => post<SpecialDTO>(`/specials/${id}/confirm`),

  // crawls
  crawls: (o: { neighborhood?: string; when?: 'tonight' | 'week' | 'all' }) => get<CrawlSummaryDTO[]>(`/crawls${qs(o)}`),
  myCrawls: () => get<CrawlSummaryDTO[]>('/me/crawls'),
  crawl: (id: string) => get<CrawlDetailDTO>(`/crawls/${id}`),
  createCrawl: (b: { title: string; description?: string; visibility: 'public' | 'private'; date: string; startTime: string; neighborhoodId: string }) =>
    post<CrawlDetailDTO>('/crawls', b),
  updateCrawl: (id: string, b: Partial<{ title: string; description: string | null; visibility: 'public' | 'private'; date: string; startTime: string }>) =>
    patch<CrawlDetailDTO>(`/crawls/${id}`, b),
  deleteCrawl: (id: string) => del<{ ok: true }>(`/crawls/${id}`),
  addStop: (id: string, venueId: string, dwellMin?: number) => post<CrawlDetailDTO>(`/crawls/${id}/stops`, { venueId, dwellMin }),
  updateStop: (id: string, stopId: string, b: { dwellMin?: number; locked?: boolean }) => patch<CrawlDetailDTO>(`/crawls/${id}/stops/${stopId}`, b),
  removeStop: (id: string, stopId: string) => del<CrawlDetailDTO>(`/crawls/${id}/stops/${stopId}`),
  reorderStops: (id: string, order: string[]) => post<CrawlDetailDTO>(`/crawls/${id}/stops:reorder`, { order }),

  // routes
  optimize: (id: string, b: { tags: PreferenceTag[]; note?: string; order?: string[] }) => post<{ routeId: string }>(`/crawls/${id}/routes:optimize`, b),
  route: (id: string, routeId: string) => get<RouteDTO>(`/crawls/${id}/routes/${routeId}`),
  approveRoute: (id: string, routeId: string) => post<CrawlDetailDTO>(`/crawls/${id}/routes/${routeId}:approve`),

  // invites & members
  invites: (id: string) => get<InviteDTO[]>(`/crawls/${id}/invites`),
  createInvite: (id: string, b: { maxUses?: number | null; expiresInHours?: number | null }) => post<InviteDTO>(`/crawls/${id}/invites`, b),
  revokeInvite: (id: string, inviteId: string) => del<InviteDTO>(`/crawls/${id}/invites/${inviteId}`),
  inviteUsers: (id: string, userIds: string[]) => post<{ invited: number }>(`/crawls/${id}/invite-users`, { userIds }),
  searchUsers: (q: string) => get<UserDTO[]>(`/users/search${qs({ q })}`),
  invitePreview: (token: string) => get<InvitePreviewDTO>(`/invites/${token}`),
  acceptInvite: (token: string) => post<CrawlDetailDTO>(`/invites/${token}:accept`),
  join: (id: string) => post<CrawlDetailDTO>(`/crawls/${id}/join`),
  declineInvite: (id: string) => post<{ ok: true }>(`/crawls/${id}/decline-invite`),
  leave: (id: string) => post<{ ok: true }>(`/crawls/${id}/leave`),
  updateMyMembership: (id: string, b: { rsvp?: 'going' | 'maybe' | 'declined'; locationSharing?: boolean }) => patch<MemberDTO>(`/crawls/${id}/members/me`, b),
  updateMember: (id: string, userId: string, b: { role?: 'co_host' | 'participant'; crewRole?: string | null }) => patch<MemberDTO>(`/crawls/${id}/members/${userId}`, b),
  removeMember: (id: string, userId: string) => del<{ ok: true }>(`/crawls/${id}/members/${userId}`),
  myInvites: () => get<{ crawl: CrawlSummaryDTO; invitedBy: string; invitedAt: string }[]>('/me/invites'),

  // live
  start: (id: string) => post<CrawlDetailDTO>(`/crawls/${id}:start`),
  end: (id: string) => post<CrawlDetailDTO>(`/crawls/${id}:end`),
  live: (id: string) => get<LiveStateDTO>(`/crawls/${id}/live`),
  upcomingSpecials: (id: string) => get<LiveSpecialDTO[]>(`/crawls/${id}/specials/upcoming`),
  arrive: (id: string, stopId: string) => post<CrawlDetailDTO>(`/crawls/${id}/stops/${stopId}/arrive`),
  depart: (id: string) => post<CrawlDetailDTO>(`/crawls/${id}/depart`),
  skipStop: (id: string, stopId: string, skipped: boolean) => post<CrawlDetailDTO>(`/crawls/${id}/stops/${stopId}/skip`, { skipped }),
  applyFix: (id: string, patch: ScheduleFix['patch']) => post<CrawlDetailDTO>(`/crawls/${id}/fixes:apply`, { patch }),
  simulate: (id: string, on: boolean, speed?: number) => post<{ ok: true }>(`/crawls/${id}/simulate`, { on, speed }),
  setLeader: (id: string, userId: string) => put<{ ok: true }>(`/crawls/${id}/leader`, { userId }),
  position: (id: string, b: { lat: number; lng: number; accuracyM?: number }) => post<{ ok: true }>(`/crawls/${id}/position`, b),
  checkIn: (id: string, stopId: string, pos?: { lat: number; lng: number }) => post<{ ok: true; checkedInAt: string }>(`/crawls/${id}/stops/${stopId}/check-in`, pos ?? {}),
  myCheckIns: (id: string) => get<{ stopId: string; checkedInAt: string }[]>(`/crawls/${id}/check-ins/me`),

  // photos
  photos: (id: string, cursor?: string) => get<{ items: PhotoDTO[]; nextCursor: string | null }>(`/crawls/${id}/photos${qs({ cursor })}`),
  uploadUrl: (id: string, b: { contentType: string; width?: number; height?: number; takenAt?: string; stopId?: string | null }) =>
    post<{ photoId: string; uploadUrl: string; headers: Record<string, string> }>(`/crawls/${id}/photos:upload-url`, b),
  completePhoto: (id: string, photoId: string) => post<{ ok: true }>(`/crawls/${id}/photos/${photoId}:complete`),
  deletePhoto: (id: string, photoId: string) => del<{ ok: true }>(`/crawls/${id}/photos/${photoId}`),
  setPhotoHidden: (id: string, photoId: string, hidden: boolean) => post<{ ok: true }>(`/crawls/${id}/photos/${photoId}/visibility`, { hidden }),
  reportPhoto: (photoId: string, reason: string) => post<{ ok: true; hidden: boolean }>(`/photos/${photoId}/reports`, { reason }),
  archiveUrl: (id: string) => `${BASE}/v1/crawls/${id}/photos/archive`,

  // chat, notifications, history
  messages: (id: string, before?: string) => get<{ items: MessageDTO[]; hasMore: boolean }>(`/crawls/${id}/messages${qs({ before })}`),
  sendMessage: (id: string, body: string) => post<MessageDTO>(`/crawls/${id}/messages`, { body }),
  notifications: () => get<{ items: NotificationDTO[]; unread: number }>('/me/notifications'),
  markRead: (ids?: string[]) => post<{ ok: true }>('/me/notifications/read', { ids }),
  history: () => get<VisitedHistoryDTO>('/me/history'),

  // push & safety
  vapidKey: () => get<{ publicKey: string }>('/push/vapid-public-key'),
  savePushSubscription: (b: { endpoint: string; keys: { p256dh: string; auth: string } }) => post<{ ok: true }>('/me/push-subscriptions', b),
  deletePushSubscription: (endpoint: string) => request<{ ok: true }>('DELETE', '/me/push-subscriptions', { endpoint }),
  homeSafe: (id: string) => post<{ ok: true; homeSafeAt: string }>(`/crawls/${id}/home-safe`),

  // tier 2: rides, photographer picks, catch-up, recap
  rides: (id: string) => get<RideBoardDTO>(`/crawls/${id}/rides`),
  offerRide: (id: string, b: { seats: number; area: string; leavingNote?: string | null }) => put<RideBoardDTO>(`/crawls/${id}/rides/offer`, b),
  cancelOffer: (id: string) => del<RideBoardDTO>(`/crawls/${id}/rides/offer`),
  requestRide: (id: string, b: { destination: string; partySize: number }) => put<RideBoardDTO>(`/crawls/${id}/rides/request`, b),
  cancelRequest: (id: string) => del<RideBoardDTO>(`/crawls/${id}/rides/request`),
  seatRider: (id: string, offerId: string, userId: string) => post<RideBoardDTO>(`/crawls/${id}/rides/offers/${offerId}/riders`, { userId }),
  unseatRider: (id: string, offerId: string, userId: string) => del<RideBoardDTO>(`/crawls/${id}/rides/offers/${offerId}/riders/${userId}`),
  photoPicks: (id: string) => get<PhotoDTO[]>(`/crawls/${id}/photos/picks`),
  featurePhoto: (id: string, photoId: string, featured: boolean) => post<PhotoDTO>(`/crawls/${id}/photos/${photoId}/feature`, { featured }),
  catchUp: (id: string, pos?: { lat: number; lng: number }) => post<{ stopId: string; stopName: string; walkMin: number | null }>(`/crawls/${id}/catch-up`, pos ?? {}),
  cancelCatchUp: (id: string) => del<{ ok: true }>(`/crawls/${id}/catch-up`),
  recap: (id: string) => get<RecapDTO>(`/crawls/${id}/recap`),
  recapCardUrl: (id: string) => `${BASE}/v1/crawls/${id}/recap/card.png`,

  // charity event: 36 provisional candidate venues, with a selectable personal sample crawl
  charity2026: () => get<Charity2026Event>('/featured-events/12-bars-of-charity-stl-2026'),
  createCharity2026Crawl: (b: { venueNames: string[]; visibility: 'public' | 'private'; startTime: string }) =>
    post<CrawlDetailDTO>('/featured-events/12-bars-of-charity-stl-2026/crawls', b),

  // tier 3: templates, events, venue portal, friends
  templates: (neighborhood?: string) => get<TemplateDTO[]>(`/templates${qs({ neighborhood })}`),
  template: (id: string) => get<TemplateDTO>(`/templates/${id}`),
  forkTemplate: (id: string, b: { title?: string; date: string; startTime: string; visibility: 'public' | 'private' }) => post<CrawlDetailDTO>(`/templates/${id}:fork`, b),
  saveTemplate: (crawlId: string, b: { title: string; description?: string | null; visibility: 'public' | 'private'; tags?: string[] }) => post<TemplateDTO>(`/crawls/${crawlId}/template`, b),
  events: (neighborhood?: string, days = 7) => get<EventDTO[]>(`/events${qs({ neighborhood, days })}`),
  claimVenue: (venueId: string, b: { contactEmail: string; contactPhone?: string | null; role: string; message?: string | null }) =>
    post<{ claimId: string; verification: 'email_domain' | 'manual'; devCode?: string; message: string }>(`/venues/${venueId}/claims`, b),
  verifyClaim: (claimId: string, code: string) => post<{ ok: true; venueId: string }>(`/venue-claims/${claimId}:verify`, { code }),
  myClaims: () => get<VenueClaimDTO[]>('/me/venue-claims'),
  adminClaims: (status = 'pending') => get<VenueClaimDTO[]>(`/admin/venue-claims${qs({ status })}`),
  approveClaim: (id: string, note?: string) => post<{ ok: true }>(`/admin/venue-claims/${id}:approve`, { note }),
  rejectClaim: (id: string, note: string) => post<{ ok: true }>(`/admin/venue-claims/${id}:reject`, { note }),
  myVenues: () => get<VenueDTO[]>('/me/venues'),
  venueInsights: (id: string) => get<VenueInsightsDTO>(`/venues/${id}/insights`),
  venuePhotoUploadUrl: (id: string, contentType: string) => post<{ key: string; uploadUrl: string }>(`/venues/${id}/photo:upload-url`, { contentType }),
  venuePhotoComplete: (id: string, key: string) => post<VenueDTO>(`/venues/${id}/photo:complete`, { key }),
  follow: (id: string) => post<{ ok: true; following: boolean }>(`/users/${id}/follow`),
  unfollow: (id: string) => del<{ ok: true; following: boolean }>(`/users/${id}/follow`),
  profile: (id: string) => get<ProfileDTO>(`/users/${id}`),
  myFollows: () => get<{ following: UserDTO[]; followers: (UserDTO & { followingBack: boolean })[] }>('/me/follows'),
  followSuggestions: () => get<(UserDTO & { crawlsTogether: number })[]>('/me/follow-suggestions'),
  friendsCrawls: () => get<FriendActivityDTO[]>('/friends/crawls'),
};

/** Authenticated binary download (album zip). */
export async function downloadWithAuth(url: string, filename: string) {
  const res = await fetch(url, { headers: { authorization: `Bearer ${tokenStore.get()}` } });
  if (!res.ok) throw new ApiError(res.status, (await res.json().catch(() => null))?.error ?? 'Download failed');
  const blob = await res.blob();
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
