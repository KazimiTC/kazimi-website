import type { Show } from './manualShows';

// Backup copy of the shows list, used ONLY when the Kazimi app's feed is down
// or too slow. Normally the site shows the live feed (with tracked ticket links).
// Ticket links here must be DIRECT links (the venue or ticket seller), never the
// app's tracked kazimi-app link, because that is down whenever this list is used.
// Use null when there is no direct link yet: the card shows "Details TBA".
// Past shows drop off automatically.
// Last updated 2 Dec 2026 from the last-known feed contents (Leeds gig).
export const SAVED_SHOWS: Show[] = [
  {
    venue: 'Hyde Park Book Club',
    city: 'Leeds',
    title: 'Bold As Brass Winter Warmer',
    date: '2027-01-08T00:00:00.000Z',
    ticketUrl: null,
    doors: null,
    time: null,
  },
];
