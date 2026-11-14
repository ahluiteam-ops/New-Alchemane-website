import { markOpenedFromSite } from './booking-store.js';

/* Any link marked `data-founder-booking-link` opens the founder booking page.
   Clicking one leaves a one-shot flag so the booking page's Close button can
   step back onto the page the visitor came from, rather than jump home. */
export function initFounderBookingLinks() {
  document.addEventListener('click', event => {
    if (event.target.closest('[data-founder-booking-link]')) markOpenedFromSite();
  });
}
