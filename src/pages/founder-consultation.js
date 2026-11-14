import '../design-tokens.css';
import './founder-consultation.css';
import {
  formatLongDate, getBookingWindow, getMonthCells, isSlotBooked, monthIndex, monthOf, monthTitle, shiftMonth, slotTimes,
} from '../founder/booking-slots.js';
import {
  bookedPageUrl, clearDraft, createOrderUrl, founderBooking, loadRazorpay, modeLabel, readDraft, saveConfirmation, saveDraft,
  takeOpenedFromSite, validEmail, validPhone, verifyPaymentUrl,
} from '../founder/booking-store.js';

/* `founder-consultation.html` — the founder consultation booking as a full page.
 *
 * Three steps and the same rules as the American Hairline build: hours, closed
 * Mondays, tentative dates. Each step is its own history entry, so the browser
 * and phone Back buttons walk Step 3, Step 2, Step 1 and then leave. Pay ends on
 * `founder-consultation-booked.html`.
 *
 * Razorpay is not connected yet. While `VITE_RAZORPAY_*` is unset, Pay goes to
 * the thank-you page flagged `preview: true`, which says so on screen. */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const stepTitles = { 1: 'Choose how and when', 2: 'Your details', 3: 'Review and pay' };

const now = new Date();
const bookingWindow = getBookingWindow(now);
const draft = readDraft(now);

const readNav = () => {
  const state = history.state;
  return state && typeof state.bookingDepth === 'number'
    ? { bookingDepth: state.bookingDepth, step: state.step ?? 1, fromSite: Boolean(state.fromSite) }
    : null;
};

const state = {
  stepState: readNav()?.step ?? 1,
  mode: draft.mode,
  date: draft.date,
  slot: draft.slot,
  details: { ...draft.details },
  view: draft.date ? monthOf(draft.date) : bookingWindow.firstMonth,
  showErrors: false,
  paying: false,
  paymentError: '',
};

const heading = $('#fb-title');
const stepLabel = $('[data-fb-step-label]');
const stepTitle = $('[data-fb-step-title]');
const steps = $$('[data-fb-step]');
const progress = $$('[data-fb-progress]');
const inputs = { name: $('#fb-name'), phone: $('#fb-phone'), email: $('#fb-email') };
const daysEl = $('[data-fb-days]');
const slotsEl = $('[data-fb-slots]');
const pickEl = $('[data-fb-pick]');
const payButton = $('[data-fb-pay]');
const paymentErrorEl = $('[data-fb-payment-error]');
const nextOnStepOne = $('[data-fb-step="1"] [data-fb-next]');

const detailsAreValid = () => state.details.name.trim().length >= 2 && validPhone(state.details.phone) && validEmail(state.details.email);
const planned = () => Boolean(state.mode && state.date && state.slot);

/* A refresh or a history jump can land on a step whose earlier answers are
   gone; fall back to the last step that is actually complete. */
const currentStep = () => (!planned() ? 1 : state.stepState === 3 && !detailsAreValid() ? 2 : state.stepState);

// ---- History -------------------------------------------------------------

const goTo = next => {
  const nav = readNav();
  history.pushState({ bookingDepth: (nav?.bookingDepth ?? 0) + 1, step: next, fromSite: nav?.fromSite ?? false }, '');
  state.stepState = next;
  render();
};

const goBack = () => {
  const nav = readNav();
  if (nav && nav.bookingDepth > 0 && nav.step === currentStep()) history.back();
  else { state.stepState = currentStep() - 1; render(); }
};

/* Close steps back onto the page the CTA was clicked on, however deep the
   visitor is; a direct visit has nothing underneath and goes home. */
const close = () => {
  const nav = readNav();
  if (nav?.fromSite) history.go(-(nav.bookingDepth + 1));
  else location.href = '/';
};

if (!readNav()) {
  history.replaceState({ ...(history.state ?? {}), bookingDepth: 0, step: 1, fromSite: takeOpenedFromSite() }, '');
}
window.addEventListener('popstate', () => {
  const nav = readNav();
  if (nav) { state.stepState = nav.step; render(); }
});

// ---- Rendering -----------------------------------------------------------

function renderCalendar() {
  const { view } = state;
  $('[data-fb-month-title]').textContent = monthTitle(view);
  $('[data-fb-month="-1"]').disabled = monthIndex(view) <= monthIndex(bookingWindow.firstMonth);
  $('[data-fb-month="1"]').disabled = monthIndex(view) >= monthIndex(bookingWindow.lastMonth);
  daysEl.innerHTML = getMonthCells(view, now).map((cell, index) => cell
    ? `<button type="button" data-fb-date="${cell.iso}" data-state="${cell.state}" aria-pressed="${state.date === cell.iso}" aria-label="${cell.state === 'closed' ? `${cell.long}, closed` : cell.long}"${cell.state === 'open' ? '' : ' disabled'}>${cell.day}</button>`
    : `<span aria-hidden="true" data-pad="${index}"></span>`).join('');
}

function renderSlots() {
  const hasDate = Boolean(state.date);
  pickEl.hidden = hasDate;
  slotsEl.hidden = !hasDate;
  slotsEl.innerHTML = hasDate ? slotTimes.map(time => {
    const booked = isSlotBooked(state.date, time);
    return `<button type="button" data-fb-slot="${time}" aria-pressed="${state.slot === time}" data-booked="${booked}"${booked ? ` disabled aria-label="${time}, booked"` : ''}><span>${time}</span>${booked ? '<small>Booked</small>' : ''}</button>`;
  }).join('') : '';
}

function renderSummary() {
  const rows = {
    mode: modeLabel(state.mode),
    date: state.date ? formatLongDate(state.date) : null,
    slot: state.slot,
    fee: founderBooking.fee,
  };
  $$('[data-fb-summary]').forEach(node => {
    const value = rows[node.dataset.fbSummary];
    node.textContent = value ?? 'Not chosen yet';
    node.dataset.empty = value ? 'false' : 'true';
  });
  $$('[data-fb-review]').forEach(node => { node.textContent = rows[node.dataset.fbReview] ?? ''; });
}

function renderErrors() {
  const messages = {
    name: state.showErrors && state.details.name.trim().length < 2 ? 'Please enter your full name.' : '',
    phone: state.showErrors && !validPhone(state.details.phone) ? 'Enter a valid 10-digit mobile number.' : '',
    email: state.showErrors && !validEmail(state.details.email) ? 'Enter a valid email address.' : '',
  };
  Object.entries(inputs).forEach(([key, input]) => {
    const error = $(`[data-fb-error="${key}"]`);
    error.textContent = messages[key];
    error.hidden = !messages[key];
    input.setAttribute('aria-invalid', String(Boolean(messages[key])));
  });
}

let firstRender = true;
function render() {
  const step = currentStep();
  steps.forEach(node => { node.hidden = Number(node.dataset.fbStep) !== step; });
  progress.forEach((bar, index) => { bar.dataset.active = String(index + 1 <= step); });
  stepLabel.textContent = `Step ${step} of 3`;
  stepTitle.textContent = stepTitles[step];

  $$('[data-fb-mode]').forEach(button => button.setAttribute('aria-pressed', String(state.mode === button.dataset.fbMode)));
  renderCalendar();
  renderSlots();
  renderSummary();
  renderErrors();
  nextOnStepOne.disabled = !planned();

  payButton.disabled = state.paying;
  payButton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="12" rx="1.5"/><path d="M3 10h18"/></svg>${state.paying ? 'Opening Razorpay…' : `Pay ${founderBooking.fee} securely`}`;
  paymentErrorEl.hidden = !state.paymentError;
  paymentErrorEl.textContent = state.paymentError;

  // A new step starts at the top, with the heading announced to screen readers.
  if (!firstRender && render.lastStep !== step) {
    window.scrollTo({ top: 0, behavior: 'instant' }); // the page's smooth scrolling would animate this
    heading.focus({ preventScroll: true });
  }
  render.lastStep = step;
  firstRender = false;
  saveDraft({ mode: state.mode, date: state.date, slot: state.slot, details: state.details });
}
render.lastStep = null;

// ---- Events --------------------------------------------------------------

$('[data-fb-close]').addEventListener('click', close);
$$('[data-fb-back]').forEach(button => button.addEventListener('click', goBack));

$$('[data-fb-mode]').forEach(button => button.addEventListener('click', () => { state.mode = button.dataset.fbMode; render(); }));

$$('[data-fb-month]').forEach(button => button.addEventListener('click', () => {
  state.view = shiftMonth(state.view, Number(button.dataset.fbMonth));
  render();
}));

/* Booked times differ by date, so a time picked on one day may not exist on the
   next: drop it rather than carry a booked slot forward. */
daysEl.addEventListener('click', event => {
  const button = event.target.closest('[data-fb-date]');
  if (!button || button.disabled) return;
  state.date = button.dataset.fbDate;
  if (state.slot && isSlotBooked(state.date, state.slot)) state.slot = null;
  render();
});

slotsEl.addEventListener('click', event => {
  const button = event.target.closest('[data-fb-slot]');
  if (!button || button.disabled) return;
  state.slot = button.dataset.fbSlot;
  render();
});

Object.entries(inputs).forEach(([key, input]) => {
  input.value = state.details[key];
  input.addEventListener('input', () => {
    state.details[key] = input.value;
    if (state.showErrors) renderErrors();
    saveDraft({ mode: state.mode, date: state.date, slot: state.slot, details: state.details });
  });
});

nextOnStepOne.addEventListener('click', () => { if (planned()) goTo(2); });

$('[data-fb-step="2"] [data-fb-next]').addEventListener('click', () => {
  state.showErrors = true;
  renderErrors();
  if (detailsAreValid()) {
    state.paymentError = '';
    goTo(3);
  }
});

// ---- Payment -------------------------------------------------------------

/* Hands the booking to the thank-you page. */
function goToConfirmation(extra) {
  if (!planned()) return;
  saveConfirmation({ mode: state.mode, date: state.date, slot: state.slot, fee: founderBooking.fee, ...state.details, ...extra });
  clearDraft();
  location.href = bookedPageUrl;
}

async function startPayment() {
  if (!planned() || !detailsAreValid() || state.paying) return;
  state.paymentError = '';
  const { mode, date, slot, details } = state;

  if (!createOrderUrl || !verifyPaymentUrl) {
    // Razorpay is not connected: show the thank-you page as a visual preview,
    // flagged so it says no payment was taken. Verified bookings never set it.
    goToConfirmation({ preview: true });
    return;
  }

  state.paying = true;
  render();
  const fail = message => { state.paymentError = message; state.paying = false; render(); };
  try {
    const orderResponse = await fetch(createOrderUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode, date, slot, ...details }),
    });
    if (!orderResponse.ok) throw new Error('We could not start the secure payment. Please try again.');
    const order = await orderResponse.json();
    if (!order.keyId || !order.orderId || !order.amount || !order.currency) throw new Error('The payment order was incomplete. Please try again.');
    if (!await loadRazorpay() || !window.Razorpay) throw new Error('Razorpay could not load. Check your connection and try again.');

    const checkout = new window.Razorpay({
      key: order.keyId,
      amount: order.amount,
      currency: order.currency,
      name: 'Alchemane',
      description: `Private consultation with ${founderBooking.founder}`,
      order_id: order.orderId,
      prefill: details,
      notes: { mode, tentativeDate: date, tentativeSlot: slot },
      theme: { color: '#232928' },
      modal: { ondismiss: () => { state.paying = false; render(); } },
      handler: async payment => {
        try {
          const verification = await fetch(verifyPaymentUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ payment, booking: { mode, date, slot, ...details } }),
          });
          if (!verification.ok) throw new Error('Payment verification is pending.');
          const result = await verification.json();
          // Only the server's verified flag counts, never the browser callback alone.
          if (!result.verified) throw new Error('Payment verification is pending.');
          goToConfirmation({ reference: result.bookingReference });
        } catch (error) {
          fail(`${error instanceof Error ? error.message : 'Payment verification is pending.'} Please call ${founderBooking.phoneDisplay} before retrying payment.`);
        }
      },
    });
    checkout.on('payment.failed', response => fail(response.error?.description ?? 'Payment did not complete. Please try again.'));
    checkout.open();
  } catch (error) {
    fail(error instanceof Error ? error.message : 'Payment could not start. Please try again.');
  }
}

payButton.addEventListener('click', startPayment);

render();
