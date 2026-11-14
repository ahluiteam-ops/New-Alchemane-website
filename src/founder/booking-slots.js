/* Dates and times offered by the founder-consultation booking.
 *
 * Opening hours match the Khar West studio: Tuesday to Sunday, 11 AM to 8 PM,
 * closed on Mondays. Slots run hourly from 12 PM to 7 PM, so each one ends
 * inside opening hours.
 *
 * The "booked" state is presentational. There is no calendar behind it: the
 * team phones every visitor to confirm the final slot, so the grid only has to
 * look like a founder whose diary is genuinely busy. When a real availability
 * feed exists, replace `isSlotBooked` and leave the rest alone. */

export const slotTimes = ['12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM'];

export const openingHours = '11 AM – 8 PM';

/* Days a visitor can pick, counted from tomorrow (today's hours may be gone). */
const bookingWindowDays = 30;

const closedWeekday = 1; // Monday

/* Always shown as booked, on every date: the first and last of the day. */
const alwaysBooked = new Set(['12:00 PM', '6:00 PM', '7:00 PM']);

/* The afternoon is the bookable core. Each date holds back up to two of these
   so neighbouring days do not look identical; at least three stay open. */
const openTimes = ['1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'];

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const weekdayInitials = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

const pad = value => String(value).padStart(2, '0');
const isoOf = (year, month, day) => `${year}-${pad(month + 1)}-${pad(day)}`;

/* Parses `YYYY-MM-DD` as a calendar date with no time zone attached. */
function parseIso(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso ?? '');
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return date;
}

/** First and last pickable day (`YYYY-MM-DD`) and the months they fall in. */
export function getBookingWindow(now = new Date()) {
  const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  const last = new Date(now.getFullYear(), now.getMonth(), now.getDate() + bookingWindowDays);
  return {
    first: isoOf(first.getFullYear(), first.getMonth(), first.getDate()),
    last: isoOf(last.getFullYear(), last.getMonth(), last.getDate()),
    firstMonth: { year: first.getFullYear(), month: first.getMonth() },
    lastMonth: { year: last.getFullYear(), month: last.getMonth() },
  };
}

export const monthIndex = ({ year, month }) => year * 12 + month;

export function shiftMonth(view, by) {
  const index = monthIndex(view) + by;
  return { year: Math.floor(index / 12), month: index % 12 };
}

export const monthTitle = view => `${months[view.month]} ${view.year}`;

export const monthOf = iso => ({ year: Number(iso.slice(0, 4)), month: Number(iso.slice(5, 7)) - 1 });

/** Sunday-first month grid. `null` pads the days before the 1st. A cell is
 *  `{ iso, day, state: 'open' | 'closed' | 'unavailable', long }`. */
export function getMonthCells(view, now = new Date()) {
  const { first, last } = getBookingWindow(now);
  const lead = new Date(view.year, view.month, 1).getDay();
  const length = new Date(view.year, view.month + 1, 0).getDate();
  const cells = Array.from({ length: lead }, () => null);
  for (let day = 1; day <= length; day += 1) {
    const iso = isoOf(view.year, view.month, day);
    const weekday = new Date(view.year, view.month, day).getDay();
    cells.push({
      iso,
      day,
      state: iso < first || iso > last ? 'unavailable' : weekday === closedWeekday ? 'closed' : 'open',
      long: `${weekdays[weekday]}, ${day} ${months[view.month]}`,
    });
  }
  return cells;
}

/** `Saturday, 15 November 2026`, or null for anything that is not a real date. */
export function formatLongDate(iso) {
  const date = parseIso(iso);
  if (!date) return null;
  return `${weekdays[date.getUTCDay()]}, ${date.getUTCDate()} ${months[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/** True when `iso` is a real date inside the booking window and not a closed day. */
export function isBookableDate(iso, now = new Date()) {
  const date = parseIso(iso);
  if (!date || date.getUTCDay() === closedWeekday) return false;
  const { first, last } = getBookingWindow(now);
  return iso >= first && iso <= last;
}

export function isSlotBooked(iso, time) {
  const date = parseIso(iso);
  if (!date || date.getUTCDay() === closedWeekday) return true;
  if (alwaysBooked.has(time)) return true;
  const index = openTimes.indexOf(time);
  if (index === -1) return true;
  const day = Math.floor(date.getTime() / 86_400_000);
  return index === day % 5 || index === (day * 2 + 3) % 5;
}
