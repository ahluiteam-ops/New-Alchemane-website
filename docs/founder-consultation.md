# Founder consultation

"Looking for expert advice from the founder?" lets a visitor book a private 45-60 minute session with Vinitt Dessai, founder of Alchemane, online or at the Khar West studio. It is separate from the ₹299 specialist consultation (`consultation.html`) and does not replace it.

## Journey

1. **Teaser**, between the questions section and the consultation form: an ink band (`src/sections/founder-advice.css`). On the homepage (`src/homepage.html`), and also on the topper, extension and wig pages (`toppers.html`, `permanent-extensions.html`, `wigs.html`), between `faq` and `book`. Its button is a link to the booking page.
2. **Booking page**, `founder-consultation.html` (`src/pages/founder-consultation.js` and `.css`). Three steps on one page: format plus a tentative date and time, then name, phone and email, then a review and "Pay ₹5,000 securely". It has its own slim header (logo and Close); `data-site-chrome="none"` on `<body>` makes `addSiteChrome` in `vite.config.js` skip the footer and the floating contact buttons so nothing sits over the form. From 900px a sticky summary card shows the founder and the choices so far; on phones the main button is pinned to the bottom edge.
3. **Thank-you page**, `founder-consultation-booked.html` (`src/pages/founder-consultation-booked.js` and `.css`). Repeats the booking as a ticket-style pass, three "what happens next" steps, and Back to home / Call / WhatsApp. It keeps the normal site footer and contact buttons.

## Rules

- Fee **₹5,000** (`founderBooking.fee` in `src/founder/booking-store.js`). Opening hours match the studio: Tuesday to Sunday, 11 AM-8 PM, **closed Mondays** (shown, not pickable). Slots are hourly, 12 PM-7 PM. The calendar covers tomorrow to 30 days ahead.
- **Booked slots are invented.** 12, 6 and 7 PM always show Booked, and each date also holds back up to two of the 1-5 PM slots. There is no calendar behind it; `isSlotBooked` in `src/founder/booking-slots.js` is the one place to swap in real availability.
- Required copy: "These are tentative dates. One of our team will call you back and give you a final confirmation." The date and time are called *preferred* or *tentative* everywhere.
- Each step is a history entry, so Back and Forward move between steps. Choices and details survive a refresh in `sessionStorage` (`alchemane-founder-draft`, cleared after a booking). Close steps back onto the page the visitor came from (a one-shot flag set by links marked `data-founder-booking-link`, wired in `src/founder/booking-links.js`).
- The booking travels to the thank-you page in `sessionStorage` (`alchemane-founder-confirmation`), never in the URL, so a phone number stays out of history and referrers.

## Payment

Razorpay is **not connected**. The browser never creates or verifies a payment. Set both of these (public URLs only; never a key secret in the browser):

```text
VITE_RAZORPAY_CREATE_ORDER_URL=https://example.com/api/razorpay/order
VITE_RAZORPAY_VERIFY_PAYMENT_URL=https://example.com/api/razorpay/verify
```

The order endpoint receives `{ mode ('online' or 'studio'), date (YYYY-MM-DD), slot, name, phone, email }` and returns `{ keyId, orderId, amount, currency }` (amount must be 500000 paise). The verify endpoint receives the Razorpay payment IDs and signature plus the booking and must return `{ verified: true, bookingReference? }` only after server-side signature verification. Until both URLs are set, Pay goes straight to the thank-you page flagged as a preview, and that page shows "Preview only. Online payment is not connected yet, so no payment was taken."

## Open items

- Confirm the fee. The existing consultation here is ₹299; ₹5,000 was carried over from the American Hairline founder session.
- Real availability behind the Booked slots; Razorpay endpoints; refund and reschedule wording.

## Check

`BASE_URL=http://127.0.0.1:5173 npm run check:founder-consultation` walks the teaser, the booking page, every open day in the window, closed Mondays, Back and Forward, refresh, Close, the preview thank-you and a direct visit, at 1440, 390, 320, 844x390 and reduced motion. Screenshots go to `preview/founder-consultation-qa`.
