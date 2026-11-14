import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';

/* Checks the founder consultation: the homepage teaser, the full-page booking
 * (`founder-consultation.html`) and the thank-you (`founder-consultation-booked.html`).
 *   npm run dev -- --port 5173   (in another terminal)
 *   BASE_URL=http://127.0.0.1:5173 npm run check:founder-consultation */

const base = process.env.BASE_URL ?? 'http://127.0.0.1:5173';
const out = 'preview/founder-consultation-qa';
await mkdir(out, { recursive: true });

const expectedTimes = ['12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM'];
const browser = await chromium.launch({ headless: true });

async function run(width, height, label, reducedMotion = false) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: width <= 620, hasTouch: width <= 620, reducedMotion: reducedMotion ? 'reduce' : 'no-preference' });
  const failures = [];
  const outgoing = [];
  page.on('pageerror', error => failures.push(error.message));
  page.on('console', message => { if (message.type() === 'error') failures.push(message.text()); });
  page.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) failures.push(`${response.status()} ${response.url()}`); });
  page.on('request', request => { if (!request.url().startsWith(base) && !request.url().startsWith('data:')) outgoing.push(request.url()); });
  const fail = (what, data) => { throw new Error(`${label}: ${what} ${JSON.stringify(data)}`); };
  const tick = (ms = 60) => page.waitForTimeout(ms);
  const stepLabel = () => page.locator('[data-fb-step-label]').textContent();
  const overflow = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

  // ---- Homepage teaser ------------------------------------------------------
  await page.goto(`${base}/`, { waitUntil: 'networkidle' });
  const teaser = page.locator('#founder-advice');
  await teaser.scrollIntoViewIfNeeded();
  await tick(900);
  const teaserInfo = await page.evaluate(() => {
    const root = document.querySelector('#founder-advice');
    const cta = root?.querySelector('[data-founder-booking-link]');
    const consultation = document.querySelector('#consultation');
    const faq = document.querySelector('#questions');
    return {
      title: root?.querySelector('h2')?.textContent?.trim(),
      href: cta?.getAttribute('href'),
      ctaHeight: cta?.getBoundingClientRect().height,
      meta: root?.querySelector('.founder-advice__meta')?.textContent?.trim(),
      afterFaq: Boolean(faq && root && (faq.compareDocumentPosition(root) & Node.DOCUMENT_POSITION_FOLLOWING)),
      beforeForm: Boolean(consultation && root && (root.compareDocumentPosition(consultation) & Node.DOCUMENT_POSITION_FOLLOWING)),
      background: root ? getComputedStyle(root).backgroundColor : null,
      headingFont: root ? getComputedStyle(root.querySelector('h2')).fontFamily : null,
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
  });
  if (teaserInfo.title !== 'Looking for expert advice from the founder?' || teaserInfo.href !== '/founder-consultation.html'
    || !teaserInfo.ctaHeight || teaserInfo.ctaHeight < 48 || !teaserInfo.meta?.includes('Khar West')
    || !teaserInfo.afterFaq || !teaserInfo.beforeForm || teaserInfo.background !== 'rgb(35, 41, 40)'
    || !teaserInfo.headingFont?.includes('Source Serif 4') || teaserInfo.overflow > 0) fail('teaser mismatch', teaserInfo);
  await teaser.screenshot({ path: `${out}/teaser-${label}.png` });

  // ---- The CTA opens a full page --------------------------------------------
  await page.locator('#founder-advice [data-founder-booking-link]').click();
  await page.waitForURL('**/founder-consultation.html');
  await page.waitForSelector('[data-founder-flow]');
  await tick(300);
  const opened = await page.evaluate(() => ({
    h1: document.querySelector('#fb-title')?.textContent,
    footer: document.querySelectorAll('.site-footer').length,
    floating: document.querySelectorAll('[data-contact-widget]').length,
    dialogs: document.querySelectorAll('dialog').length,
    days: document.querySelectorAll('[data-fb-days] button').length,
    prevDisabled: document.querySelector('[data-fb-month="-1"]').disabled,
    hours: document.querySelector('.fb-cal__hours')?.textContent,
    hint: document.querySelector('.fb-hint')?.textContent,
    slotsHidden: document.querySelector('[data-fb-slots]').hidden,
    pick: document.querySelector('[data-fb-pick]').hidden,
    selected: document.querySelectorAll('[aria-pressed="true"]').length,
    nextDisabled: document.querySelector('[data-fb-step="1"] [data-fb-next]').disabled,
    summaryShown: getComputedStyle(document.querySelector('.fb-summary')).display !== 'none',
    summaryFee: [...document.querySelectorAll('[data-fb-summary]')].map(node => node.textContent),
    minTarget: Math.min(...[...document.querySelectorAll('button, a')].filter(node => node.getBoundingClientRect().width > 0 && !node.closest('[data-fb-days]')).map(node => node.getBoundingClientRect().height)),
    headingFont: getComputedStyle(document.querySelector('#fb-title')).fontFamily,
  }));
  if (opened.h1 !== 'Book your private consultation.' || opened.footer !== 0 || opened.floating !== 0 || opened.dialogs !== 0
    || opened.days < 28 || !opened.prevDisabled || opened.hours !== 'Open 11 AM – 8 PM · Closed on Mondays'
    || !opened.hint?.includes('These are tentative dates') || !opened.hint.includes('call you back and give you a final confirmation')
    || !opened.slotsHidden || opened.pick || opened.selected !== 0 || !opened.nextDisabled
    || opened.summaryShown !== (width >= 900) || opened.minTarget < 44 || !opened.headingFont.includes('Source Serif 4')
    || (await stepLabel()) !== 'Step 1 of 3' || (await overflow()) > 0) fail('booking page mismatch', opened);
  if (opened.summaryShown && opened.summaryFee[3] !== '₹5,000') fail('summary fee mismatch', opened.summaryFee);
  await page.screenshot({ path: `${out}/booking-${label}-step-1.png` });

  // ---- Every month in the window: Mondays closed, 8 slots a day --------------
  const perDate = [];
  const mondays = [];
  for (let monthStep = 0; monthStep < 3; monthStep += 1) {
    const month = await page.evaluate(() => ({
      open: [...document.querySelectorAll('[data-fb-days] button:not(:disabled)')].map(node => node.getAttribute('aria-label')),
      closed: [...document.querySelectorAll('[data-fb-days] button[aria-label$=", closed"]')].map(node => ({ label: node.getAttribute('aria-label'), disabled: node.disabled })),
      nextDisabled: document.querySelector('[data-fb-month="1"]').disabled,
    }));
    mondays.push(...month.closed);
    for (const dayLabel of month.open) {
      await page.locator(`[data-fb-days] button[aria-label="${dayLabel}"]`).evaluate(node => node.click());
      perDate.push({ dayLabel, ...(await page.evaluate(() => {
        const buttons = [...document.querySelectorAll('[data-fb-slots] button')];
        const booked = buttons.filter(node => node.disabled);
        return {
          times: buttons.map(node => node.querySelector('span').textContent),
          total: buttons.length,
          booked: booked.length,
          open: buttons.length - booked.length,
          labelled: booked.every(node => node.textContent.includes('Booked') && node.getAttribute('aria-label').endsWith('booked')),
          edgesBooked: [0, 6, 7].every(index => buttons[index]?.disabled),
        };
      })) });
    }
    if (month.nextDisabled) break;
    await page.locator('[data-fb-month="1"]').click();
  }
  if (perDate.length < 24 || perDate.length > 26 || perDate.some(row => row.dayLabel.startsWith('Monday') || row.total !== 8
    || JSON.stringify(row.times) !== JSON.stringify(expectedTimes) || row.booked < 3 || row.booked > 5 || row.open < 3
    || !row.labelled || !row.edgesBooked)) fail('slot grid mismatch', perDate);
  if (!mondays.length || mondays.some(row => !row.disabled)) fail('Mondays must be closed', mondays);
  if (new Set(perDate.map(row => row.open)).size < 2) fail('booked pattern is identical on every date', {});
  while (!(await page.locator('[data-fb-month="-1"]').isDisabled())) await page.locator('[data-fb-month="-1"]').click();

  // ---- Choose, with a booked slot that must not take ------------------------
  await page.locator('[data-fb-mode="studio"]').click();
  await page.locator('[data-fb-days] button:not(:disabled)').first().click();
  await page.locator('[data-fb-slots] button:disabled').first().evaluate(node => node.click());
  await tick();
  const afterBooked = await page.locator('[data-fb-slots] [aria-pressed="true"]').count();
  const open = page.locator('[data-fb-slots] button:not(:disabled)').first();
  const time = (await open.locator('span').textContent()).trim();
  await open.click();
  const dateLabel = await page.locator('[data-fb-days] [aria-pressed="true"]').getAttribute('aria-label');
  if (afterBooked !== 0 || !dateLabel) fail('selection mismatch', { afterBooked, dateLabel });
  if (width >= 900) {
    const summary = await page.locator('[data-fb-summary]').allTextContents();
    if (!summary[0].includes('Khar West') || !summary[1].includes(dateLabel) || summary[2] !== time) fail('summary did not follow the choices', summary);
  }
  if (width <= 700) {
    const bar = await page.evaluate(() => ({ bottom: document.querySelector('[data-fb-step="1"] .fb-actions').getBoundingClientRect().bottom, height: innerHeight }));
    if (Math.abs(bar.bottom - bar.height) > 1) fail('mobile action bar is not pinned to the bottom', bar);
  }
  await page.screenshot({ path: `${out}/booking-${label}-step-1-picked.png` });

  // ---- Step 2, and the browser Back button between steps ---------------------
  await page.locator('[data-fb-step="1"] [data-fb-next]').click();
  if ((await stepLabel()) !== 'Step 2 of 3') fail('did not reach step 2', await stepLabel());
  await page.goBack();
  await tick(150);
  const backToOne = await page.evaluate(() => ({ step: document.querySelector('[data-fb-step-label]').textContent, selected: document.querySelectorAll('[aria-pressed="true"]').length }));
  if (backToOne.step !== 'Step 1 of 3' || backToOne.selected !== 3) fail('browser Back did not return to step 1 with the choices kept', backToOne);
  await page.goForward();
  await tick(150);
  if ((await stepLabel()) !== 'Step 2 of 3') fail('browser Forward did not return to step 2', await stepLabel());

  // Validation, then details.
  await page.locator('[data-fb-step="2"] [data-fb-next]').click();
  const errorsShown = await page.locator('.fb-error:not([hidden])').count();
  if (errorsShown !== 3) fail('expected three validation messages', errorsShown);
  await page.locator('#fb-name').fill('Test Visitor');
  await page.locator('#fb-phone').fill('9876543210');
  await page.locator('#fb-email').fill('test@example.com');

  // A refresh keeps the step and what was typed.
  await page.reload({ waitUntil: 'networkidle' });
  const afterReload = await page.evaluate(() => ({ step: document.querySelector('[data-fb-step-label]').textContent, name: document.querySelector('#fb-name').value }));
  if (afterReload.step !== 'Step 2 of 3' || afterReload.name !== 'Test Visitor') fail('refresh lost the flow', afterReload);

  await page.locator('[data-fb-step="2"] [data-fb-next]').click();
  await tick(150);
  const review = await page.evaluate(() => ({
    step: document.querySelector('[data-fb-step-label]').textContent,
    rows: document.querySelectorAll('.fb-review > div').length,
    text: document.querySelector('.fb-review').textContent,
    notice: document.querySelector('.fb-notice').textContent,
    pay: document.querySelector('[data-fb-pay]').textContent,
    focus: document.activeElement?.id,
    scrollY: window.scrollY,
  }));
  if (review.step !== 'Step 3 of 3' || review.rows !== 4 || !review.text.includes('Khar West') || !review.text.includes(time)
    || !review.text.includes(dateLabel.split(', ')[1]) || !review.text.includes('₹5,000')
    || !review.notice.includes('not a confirmed appointment') || !review.notice.includes('final confirmation')
    || !review.pay.includes('Pay ₹5,000 securely') || review.focus !== 'fb-title' || review.scrollY > 1) fail('review mismatch', review);
  await page.screenshot({ path: `${out}/booking-${label}-step-3.png` });

  // ---- Close steps back onto the page the flow was opened from ---------------
  await page.locator('[data-fb-close]').click();
  await page.waitForSelector('#founder-advice');
  await tick(300);
  if (new URL(page.url()).pathname !== '/') fail('Close did not return to the homepage', page.url());

  // Reopening keeps the choices and the details.
  await page.locator('#founder-advice').scrollIntoViewIfNeeded();
  await tick(600);
  await page.locator('#founder-advice [data-founder-booking-link]').click();
  await page.waitForSelector('[data-founder-flow]');
  const kept = await page.evaluate(() => ({ step: document.querySelector('[data-fb-step-label]').textContent, selected: document.querySelectorAll('[aria-pressed="true"]').length, nextDisabled: document.querySelector('[data-fb-step="1"] [data-fb-next]').disabled }));
  if (kept.step !== 'Step 1 of 3' || kept.selected !== 3 || kept.nextDisabled) fail('choices were not kept', kept);
  await page.locator('[data-fb-step="1"] [data-fb-next]').click();
  if ((await page.locator('#fb-name').inputValue()) !== 'Test Visitor') fail('details were not kept', {});
  await page.locator('[data-fb-step="2"] [data-fb-next]').click();
  await page.waitForSelector('[data-fb-pay]:visible');

  // ---- Pay: with Razorpay unconfigured this is a flagged preview -------------
  await page.locator('[data-fb-pay]').click();
  await page.waitForURL('**/founder-consultation-booked.html');
  await tick(900);
  const booked = await page.evaluate(() => ({
    h1: document.querySelector('[data-fbk-title]').textContent,
    preview: document.querySelector('[data-fbk-preview]').hidden ? null : document.querySelector('[data-fbk-preview]').textContent,
    date: document.querySelector('[data-fbk="date"]').textContent,
    time: document.querySelector('[data-fbk="slot"]').textContent,
    mode: document.querySelector('[data-fbk="mode"]').textContent,
    facts: document.querySelector('.fbk-facts').textContent,
    steps: document.querySelectorAll('.fbk-next li').length,
    nextDetail: document.querySelector('[data-fbk="next-detail"]').textContent,
    footer: document.querySelectorAll('.site-footer').length,
    scrollY: window.scrollY,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    headingFont: getComputedStyle(document.querySelector('[data-fbk-title]')).fontFamily,
  }));
  if (booked.h1 !== 'Thank you, Test.' || !booked.preview?.includes('no payment was taken') || booked.time !== time
    || !booked.date.includes(dateLabel.split(', ')[1]) || !booked.mode.includes('Khar West') || !booked.facts.includes('9876543210')
    || !booked.facts.includes('₹5,000') || booked.steps !== 3 || !booked.nextDetail.includes('Khar West') || booked.footer !== 1
    || booked.scrollY !== 0 || booked.overflow > 0 || !booked.headingFont.includes('Source Serif 4')) fail('thank-you mismatch', booked);
  await page.screenshot({ path: `${out}/booked-${label}.png`, fullPage: true });

  // The draft is gone after a booking, and a direct visit to the thank-you has no pass.
  await page.goto(`${base}/founder-consultation.html`, { waitUntil: 'networkidle' });
  const fresh = await page.locator('[aria-pressed="true"]').count();
  if (fresh !== 0) fail('a finished booking left a draft behind', fresh);
  await page.evaluate(() => sessionStorage.clear());
  await page.goto(`${base}/founder-consultation-booked.html`, { waitUntil: 'networkidle' });
  const direct = await page.evaluate(() => ({ h1: document.querySelector('[data-fbk-title]').textContent, pass: !document.querySelector('[data-fbk-pass]').hidden, preview: !document.querySelector('[data-fbk-preview]').hidden }));
  if (direct.h1 !== 'Thank you.' || direct.pass || direct.preview) fail('direct visit mismatch', direct);

  if (failures.length) fail('console or network errors', failures);
  if (outgoing.length) fail('requests left the site', outgoing);
  console.log(label, 'ok', JSON.stringify({ time, dateLabel, openDays: perDate.length }));
  await page.close();
}

try {
  await run(1440, 900, 'desktop');
  await run(390, 844, 'mobile');
  await run(320, 568, 'compact-mobile');
  await run(844, 390, 'landscape');
  await run(1440, 900, 'reduced', true);
} finally {
  await browser.close();
}
