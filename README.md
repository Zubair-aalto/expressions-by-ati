# Expressions by Ati — website

Premium, animated portfolio + booking site for **@expressionsbyati** (Helsinki · Espoo · Vantaa).

## Run it

```bash
npm install
npm run dev        # local preview at http://localhost:5173
npm run build      # production files in /dist — upload to Netlify, Vercel, etc.
```

## Connect the booking calendar to an email (2 minutes)

1. Go to https://web3forms.com and enter the email address that should receive bookings.
2. Copy the **Access Key** they email you.
3. Open `src/config.js` and paste it into `BOOKING.accessKey`.
4. Run `npm run build` and redeploy.

Every request then arrives in that inbox with: session type, meeting type, date/time
(Helsinki time + UTC), name, email, phone, preferred shoot date and message. "Reply" goes
straight to the client.

Prefer Formspree, Zapier, Make or your own API? Set `provider` to `'formspree'` or `'webhook'`
and put the URL in `endpoint`.

Until a key is added, the calendar runs in **demo mode** (nothing is emailed).

Also in `src/config.js`: working days, time slots, call length, notice period and session types.

## Animation / 3D stack

- **Three.js** — WebGL hero: a curved, draggable 3D ring of photos with custom shaders
  (velocity bending, RGB split, hover zoom).
- **GSAP + ScrollTrigger + SplitText** — preloader, text reveals, pinned horizontal stories,
  parallax, scroll-driven marquee, counters.
- **Lenis** — smooth scrolling.
- **Sharp** — `npm run images` regenerates the WebP photos from `/source-photos`.

## Updating photos

Drop new originals into `source-photos/` (white borders are trimmed automatically), add the post code to the `SERIES` map in
`scripts/optimize-images.mjs`, and run `npm run images`.
