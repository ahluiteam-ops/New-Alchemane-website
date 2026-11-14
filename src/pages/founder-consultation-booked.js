import '../design-tokens.css';
import './founder-consultation.css'; // shared base, top bar and buttons
import './founder-consultation-booked.css';
import { formatLongDate } from '../founder/booking-slots.js';
import { founderBooking, modeLabel, readConfirmation } from '../founder/booking-store.js';

/* `founder-consultation-booked.html` — the page Pay leads to.
 *
 * It is separate from the thank-you the general consultation form uses: this
 * visitor has chosen a format and a time and paid for them, so the page repeats
 * those back and says plainly what happens next. The slot is always called a
 * *preferred* time. The team confirms the final one by phone, as the booking
 * page said one step earlier; this page must not contradict it.
 *
 * While Razorpay is not connected the booking page sends people here with
 * `preview: true`, and the page says so in a banner. It disappears with no code
 * change once payment is wired, because verified bookings never carry the flag.
 * A direct visit with nothing stored shows the generic wording without a pass. */

const $ = selector => document.querySelector(selector);
const set = (key, value) => { const node = $(`[data-fbk="${key}"]`); if (node) node.textContent = value; };

const booking = readConfirmation();
const studio = booking?.mode === 'studio';

document.title = 'Consultation booked | Alchemane';

if (booking) {
  const firstName = booking.name.trim().split(/\s+/)[0];
  const longDate = formatLongDate(booking.date);

  $('[data-fbk-preview]').hidden = !booking.preview;
  $('[data-fbk-title]').textContent = firstName ? `Thank you, ${firstName}.` : 'Thank you.';
  $('[data-fbk-lead]').innerHTML = `Your private consultation with <strong>${founderBooking.founder}</strong> is requested. Our team will call <strong data-fbk="lead-phone"></strong> to confirm the final date and time.`;
  set('lead-phone', booking.phone);

  $('[data-fbk-pass]').hidden = false;
  set('mode', modeLabel(booking.mode));
  set('date', longDate ?? '');
  $('[data-fbk="date"]').hidden = !longDate;
  set('slot', booking.slot);
  set('tentative', longDate ? 'date and time' : 'time');
  set('name', booking.name);
  set('phone', booking.phone);
  set('email', booking.email ?? '');
  $('[data-fbk-row="email"]').hidden = !booking.email;
  set('fee', booking.fee);
  if (booking.reference) {
    set('reference', booking.reference);
    $('[data-fbk-row="reference"]').hidden = false;
  }
}

set('next-detail', studio ? `and tell you how to reach our ${founderBooking.studio}.` : 'and send you the video-call details.');
set('next-mode', studio ? `in person at our ${founderBooking.studio}` : 'online');

$('[data-fbk-whatsapp]').href = `https://wa.me/91${founderBooking.phone}?text=${encodeURIComponent(founderBooking.whatsappMessage)}`;
$('[data-fbk-call]').href = `tel:+91${founderBooking.phone}`;
$('[data-fbk-call]').textContent = `Call ${founderBooking.phoneDisplay}`;

// The site footer and quick-contact buttons are added to this page by the build
// (`addSiteChrome` in vite.config.js), so nothing is imported for them here.
