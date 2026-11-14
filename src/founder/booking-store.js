/* Everything about the founder-consultation booking that is not layout: the
 * fee, contact details, Razorpay endpoints, validators, and what travels
 * between the booking page and the thank-you page.
 *
 * The browser never creates or verifies a payment by itself. Live payment needs
 * two server endpoints supplied through Vite env variables; while either is
 * unset the flow ends on the thank-you page as a flagged preview. Never put a
 * Razorpay key secret in the browser. */
import { isBookableDate, isSlotBooked } from './booking-slots.js';

export const founderBooking = {
  fee: '₹5,000',
  founder: 'Vinitt Dessai',
  studio: 'Khar West studio',
  phone: '9967123333',
  phoneDisplay: '+91 99671 23333',
  whatsappMessage: 'Hi Alchemane, I have booked a consultation with the founder.',
};

export const bookingPageUrl = '/founder-consultation.html';
export const bookedPageUrl = '/founder-consultation-booked.html';

export const createOrderUrl = import.meta.env.VITE_RAZORPAY_CREATE_ORDER_URL?.trim();
export const verifyPaymentUrl = import.meta.env.VITE_RAZORPAY_VERIFY_PAYMENT_URL?.trim();

export const modeLabel = mode => (mode === 'online' ? 'Online video call' : mode === 'studio' ? `In person at our ${founderBooking.studio}` : null);

/* Indian mobile: ten digits once spaces, dashes and an optional +91 or 91 are removed. */
export const validPhone = phone => phone.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').length === 10;
export const validEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

export function loadRazorpay() {
  return new Promise(resolve => {
    if (window.Razorpay) return resolve(true);
    const existing = document.querySelector('script[data-razorpay-checkout]');
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.dataset.razorpayCheckout = 'true';
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });
}

/* ---- Storage ----------------------------------------------------------------
 * `sessionStorage` only: it dies with the tab and never reaches the URL or a
 * referrer. Every call is wrapped, because storage can be blocked. */

const draftKey = 'alchemane-founder-draft';
const confirmationKey = 'alchemane-founder-confirmation';
const originKey = 'alchemane-founder-from-site';

export const emptyDraft = () => ({ mode: null, date: null, slot: null, details: { name: '', phone: '', email: '' } });

const store = {
  get(key) { try { return window.sessionStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { window.sessionStorage.setItem(key, value); } catch { /* storage blocked: the flow still works */ } },
  remove(key) { try { window.sessionStorage.removeItem(key); } catch { /* nothing to remove */ } },
};

export const saveDraft = draft => store.set(draftKey, JSON.stringify(draft));
export const clearDraft = () => store.remove(draftKey);

/* A stored date that has since closed, or a time that is booked on it, is
   dropped rather than carried into a booking that cannot be made. */
export function readDraft(now = new Date()) {
  try {
    const value = JSON.parse(store.get(draftKey) ?? 'null');
    if (!value || typeof value !== 'object') return emptyDraft();
    const mode = value.mode === 'online' || value.mode === 'studio' ? value.mode : null;
    const date = typeof value.date === 'string' && isBookableDate(value.date, now) ? value.date : null;
    const slot = date && typeof value.slot === 'string' && !isSlotBooked(date, value.slot) ? value.slot : null;
    const stored = value.details ?? {};
    const text = key => (typeof stored[key] === 'string' ? stored[key] : '');
    return { mode, date, slot, details: { name: text('name'), phone: text('phone'), email: text('email') } };
  } catch {
    return emptyDraft();
  }
}

export const saveConfirmation = booking => store.set(confirmationKey, JSON.stringify(booking));

export function readConfirmation() {
  try {
    const value = JSON.parse(store.get(confirmationKey) ?? 'null');
    if (!value || (value.mode !== 'online' && value.mode !== 'studio')
      || typeof value.slot !== 'string' || typeof value.name !== 'string' || typeof value.phone !== 'string') return null;
    return value;
  } catch {
    return null;
  }
}

export const markOpenedFromSite = () => store.set(originKey, '1');

/* Read once and cleared, so a later direct visit is not mistaken for one that
   came from a page of this site. */
export function takeOpenedFromSite() {
  const flag = store.get(originKey) === '1';
  store.remove(originKey);
  return flag;
}
