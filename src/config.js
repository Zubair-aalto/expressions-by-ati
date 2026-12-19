/* ==========================================================================
   SITE + BOOKING CONFIG — the only file you need to edit to go live.
   ========================================================================== */

export const SITE = {
  name: 'Expressions by Ati',
  instagram: 'https://www.instagram.com/expressionsbyati/',
  reviews: 'https://www.instagram.com/stories/highlights/17877894297626517/',
  handle: '@expressionsbyati',
  locations: ['Helsinki', 'Espoo', 'Vantaa', 'Uusimaa'],
};

/*
  BOOKING DELIVERY
  ----------------
  Every booking request is sent to ONE email inbox. Pick a provider:

  1. 'web3forms'  (recommended, free)
     - Go to https://web3forms.com, enter the email that should receive bookings,
       and paste the Access Key you get into `accessKey` below.

  2. 'formspree'
     - Create a form at https://formspree.io and paste its endpoint URL
       (https://formspree.io/f/xxxxxxx) into `endpoint`.

  3. 'webhook'
     - Any URL that accepts a JSON POST (Make, Zapier, n8n, your own API).
       Put it in `endpoint`.

  While nothing is filled in, the calendar runs in DEMO MODE: bookings are
  saved in the visitor's browser only and nothing is emailed.
*/
export const BOOKING = {
  provider: 'web3forms', // 'web3forms' | 'formspree' | 'webhook'
  accessKey: '', // Web3Forms access key
  endpoint: '', // Formspree endpoint or webhook URL

  timezone: 'Europe/Helsinki',
  callLengthMinutes: 30,
  // 0 = Sunday … 6 = Saturday
  workingDays: [1, 2, 3, 4, 5, 6],
  slots: ['10:00', '11:00', '12:00', '13:30', '15:00', '16:30', '18:00'],
  minNoticeDays: 1,
  maxDaysAhead: 60,

  sessionTypes: ['Wedding', 'Event', 'Portrait', 'Family', 'Milestone & Birthday', 'Couple', 'Something else'],
  meetingTypes: ['Video call', 'Phone call', 'Coffee in Helsinki'],
};
