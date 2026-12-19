import { BOOKING, SITE } from './config.js';

const STORE_KEY = 'eba-demo-bookings';
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Convert a wall-clock time in `tz` to a real Date (UTC instant). */
function zonedToDate(y, m, d, hh, mm, tz) {
  const guess = Date.UTC(y, m, d, hh, mm);
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(new Date(guess));
  const get = (t) => +parts.find((p) => p.type === t).value;
  const asTz = Date.UTC(get('year'), get('month') - 1, get('day'), get('hour'), get('minute'));
  return new Date(guess - (asTz - guess));
}

function isConfigured() {
  if (BOOKING.provider === 'web3forms') return !!BOOKING.accessKey;
  return !!BOOKING.endpoint;
}

function demoBookings() {
  try { return JSON.parse(localStorage.getItem(STORE_KEY)) || []; } catch { return []; }
}

export function initBooking(root) {
  if (!root) return;
  const state = { step: 1, session: null, meeting: BOOKING.meetingTypes[0], date: null, time: null, view: null, last: null };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const first = new Date(today); first.setDate(first.getDate() + BOOKING.minNoticeDays);
  const lastDay = new Date(today); lastDay.setDate(lastDay.getDate() + BOOKING.maxDaysAhead);
  state.view = new Date(first.getFullYear(), first.getMonth(), 1);

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];
  const localTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const showLocal = localTz !== BOOKING.timezone;

  // ---------------------------------------------------------------- chips
  function chips(field, options, key) {
    const wrap = $(`.chips[data-field="${field}"]`);
    wrap.innerHTML = '';
    options.forEach((opt) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip' + (state[key] === opt ? ' is-selected' : '');
      b.textContent = opt;
      b.addEventListener('click', () => {
        state[key] = opt;
        wrap.querySelectorAll('.chip').forEach((c) => c.classList.toggle('is-selected', c === b));
        updateNav();
      });
      wrap.appendChild(b);
    });
  }
  chips('session', BOOKING.sessionTypes, 'session');
  chips('meeting', BOOKING.meetingTypes, 'meeting');

  // ---------------------------------------------------------------- calendar
  const dayAvailable = (d) => d >= first && d <= lastDay && BOOKING.workingDays.includes(d.getDay());

  function renderCalendar() {
    const v = state.view;
    $('.cal__month').textContent = v.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    const grid = $('.cal__grid');
    grid.innerHTML = '';
    const offset = (v.getDay() + 6) % 7; // monday first
    for (let i = 0; i < offset; i++) grid.appendChild(document.createElement('span'));
    const days = new Date(v.getFullYear(), v.getMonth() + 1, 0).getDate();
    for (let n = 1; n <= days; n++) {
      const d = new Date(v.getFullYear(), v.getMonth(), n);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'cal__day';
      b.textContent = n;
      b.setAttribute('aria-label', d.toDateString());
      const ok = dayAvailable(d);
      b.disabled = !ok;
      if (ok) b.classList.add('is-available');
      if (+d === +today) b.classList.add('is-today');
      if (state.date && ymd(d) === ymd(state.date)) b.classList.add('is-selected');
      b.addEventListener('click', () => {
        state.date = d;
        state.time = null;
        renderCalendar();
        renderSlots();
        updateNav();
      });
      grid.appendChild(b);
    }
    $('[data-cal="prev"]').disabled = v <= new Date(first.getFullYear(), first.getMonth(), 1);
    $('[data-cal="next"]').disabled = new Date(v.getFullYear(), v.getMonth() + 1, 1) > lastDay;
  }
  $('[data-cal="prev"]').addEventListener('click', () => { state.view = new Date(state.view.getFullYear(), state.view.getMonth() - 1, 1); renderCalendar(); });
  $('[data-cal="next"]').addEventListener('click', () => { state.view = new Date(state.view.getFullYear(), state.view.getMonth() + 1, 1); renderCalendar(); });

  function renderSlots() {
    const list = $('.slots__list');
    list.innerHTML = '';
    if (!state.date) {
      $('.slots__date').textContent = 'Select a date';
      list.innerHTML = '<p class="slots__empty">Days with a gold dot have open times.</p>';
      return;
    }
    $('.slots__date').textContent = state.date.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
    const taken = new Set(demoBookings().map((b) => b.when));
    BOOKING.slots.forEach((slot) => {
      const [hh, mm] = slot.split(':').map(Number);
      const at = zonedToDate(state.date.getFullYear(), state.date.getMonth(), state.date.getDate(), hh, mm, BOOKING.timezone);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'slot' + (state.time === slot ? ' is-selected' : '');
      const local = showLocal ? `<small>${at.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} your time</small>` : `<small>${BOOKING.callLengthMinutes} min</small>`;
      b.innerHTML = `<span>${slot}</span>${local}`;
      b.disabled = taken.has(at.toISOString()) || at < new Date();
      b.addEventListener('click', () => {
        state.time = slot;
        list.querySelectorAll('.slot').forEach((s) => s.classList.toggle('is-selected', s === b));
        updateNav();
      });
      list.appendChild(b);
    });
  }

  // ---------------------------------------------------------------- steps
  function go(step) {
    state.step = step;
    root.dataset.step = step;
    $$('.booker__panel').forEach((p) => (p.hidden = +p.dataset.panel !== step));
    $$('.booker__step').forEach((s) => {
      const n = +s.dataset.goto;
      s.classList.toggle('is-active', n === step);
      s.classList.toggle('is-done', n < step && step < 4);
      s.disabled = step === 4 || n > maxStep();
    });
    if (step === 2) { renderCalendar(); renderSlots(); }
    if (step === 3) renderSummary();
    updateNav();
    const panel = $(`[data-panel="${step}"]`);
    panel.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 600, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
  const maxStep = () => (!state.session ? 1 : !state.date || !state.time ? 2 : 3);
  function updateNav() {
    $$('[data-panel="1"] [data-next]').forEach((b) => (b.disabled = !state.session));
    $$('[data-panel="2"] [data-next]').forEach((b) => (b.disabled = !state.date || !state.time));
    $$('.booker__step').forEach((s) => { if (state.step !== 4) s.disabled = +s.dataset.goto > maxStep(); });
  }
  $$('[data-next]').forEach((b) => b.addEventListener('click', () => go(state.step + 1)));
  $$('[data-back]').forEach((b) => b.addEventListener('click', () => go(state.step - 1)));
  $$('.booker__step').forEach((s) => s.addEventListener('click', () => go(+s.dataset.goto)));

  function when() {
    const [hh, mm] = state.time.split(':').map(Number);
    return zonedToDate(state.date.getFullYear(), state.date.getMonth(), state.date.getDate(), hh, mm, BOOKING.timezone);
  }
  function prettyWhen() {
    return `${state.date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })} · ${state.time} Helsinki time`;
  }
  function renderSummary() {
    $('.booker__summary').innerHTML = [state.session, state.meeting, prettyWhen()].map((t) => `<span>${t}</span>`).join('');
  }

  // ---------------------------------------------------------------- submit
  const form = $('.booker__form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('.booker__error');
    err.textContent = '';
    let valid = true;
    form.querySelectorAll('[required]').forEach((el) => {
      const bad = !el.value.trim() || (el.type === 'email' && !/^\S+@\S+\.\S+$/.test(el.value));
      el.classList.toggle('is-invalid', bad);
      if (bad) valid = false;
    });
    if (!valid) { err.textContent = 'Please fill in your name, a valid email and a short message.'; return; }
    if (form.botcheck.checked) return;

    const data = Object.fromEntries(new FormData(form));
    delete data.botcheck;
    const at = when();
    const booking = {
      session_type: state.session,
      meeting_type: state.meeting,
      date_time: prettyWhen(),
      date_time_utc: at.toISOString(),
      ...data,
    };
    const btn = form.querySelector('[type="submit"]');
    btn.disabled = true;
    btn.querySelector('span').textContent = 'Sending…';

    try {
      if (isConfigured()) {
        await send(booking);
      } else {
        console.info('[Expressions by Ati] Booking demo mode — connect an email in src/config.js', booking);
        await new Promise((r) => setTimeout(r, 700));
      }
      const all = demoBookings();
      all.push({ when: at.toISOString() });
      localStorage.setItem(STORE_KEY, JSON.stringify(all));
      state.last = { at, ...booking };
      $('.done__text').innerHTML = `I’ve received your request for a <b>${state.meeting.toLowerCase()}</b> on <b>${prettyWhen()}</b>. I’ll confirm by email at <b>${escapeHtml(data.email)}</b> shortly.${isConfigured() ? '' : '<br/><small style="opacity:.6">(Demo mode — booking email not connected yet.)</small>'}`;
      form.reset();
      go(4);
    } catch (ex) {
      console.error(ex);
      err.textContent = `Something went wrong sending your request. Please try again, or message ${SITE.handle} on Instagram.`;
    } finally {
      btn.disabled = false;
      btn.querySelector('span').textContent = 'Request booking';
    }
  });

  async function send(booking) {
    const subject = `New consultation request — ${booking.name} (${booking.session_type})`;
    let url = BOOKING.endpoint;
    let body = { subject, ...booking };
    if (BOOKING.provider === 'web3forms') {
      url = 'https://api.web3forms.com/submit';
      body = { access_key: BOOKING.accessKey, subject, from_name: 'Expressions by Ati — Website', replyto: booking.email, ...booking };
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Booking failed: ${res.status}`);
    return res;
  }

  // ---------------------------------------------------------------- done
  $('[data-ics]').addEventListener('click', () => {
    if (!state.last) return;
    const { at } = state.last;
    const end = new Date(+at + BOOKING.callLengthMinutes * 60000);
    const f = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
    const ics = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Expressions by Ati//Booking//EN', 'BEGIN:VEVENT',
      `UID:${Date.now()}@expressionsbyati`, `DTSTAMP:${f(new Date())}`, `DTSTART:${f(at)}`, `DTEND:${f(end)}`,
      `SUMMARY:Photography consultation — Expressions by Ati`,
      `DESCRIPTION:${state.last.session_type} session · ${state.last.meeting_type}. Awaiting confirmation.`,
      'END:VEVENT', 'END:VCALENDAR',
    ].join('\r\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
    a.download = 'expressions-by-ati-consultation.ics';
    a.click();
    URL.revokeObjectURL(a.href);
  });
  $('[data-restart]').addEventListener('click', () => {
    Object.assign(state, { session: null, date: null, time: null });
    chips('session', BOOKING.sessionTypes, 'session');
    go(1);
  });

  go(1);
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
