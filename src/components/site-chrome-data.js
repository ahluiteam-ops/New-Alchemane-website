// Shared footer and quick-contact markup for every public page.
export function renderSiteFooter() {
  return `<footer class="site-footer" aria-label="Footer">
    <div class="footer-main">
      <div class="footer-brand-column">
        <a class="footer-brand" href="/" aria-label="Alchemane home"><img class="footer-logo" src="/icons/new%20logo.svg" alt="" width="160" height="40"></a>
        <address class="footer-address"><strong>Address</strong> – 4th floor Empressa Building, 2nd Rd, Khar, Ram Krishna Nagar, Khar West, Mumbai, Maharashtra 400052.</address>
        <nav class="footer-social" aria-label="Alchemane social media">
          <a href="https://www.facebook.com/" target="_blank" rel="noopener noreferrer" aria-label="Facebook"><img src="/icons/footer/Facebook-1--Streamline-Plump%201.svg" alt="" width="28" height="28"></a>
          <a href="https://www.instagram.com/" target="_blank" rel="noopener noreferrer" aria-label="Instagram"><img src="/icons/footer/Instagram--Streamline-Core%201.svg" alt="" width="28" height="28"></a>
          <a href="https://x.com/" target="_blank" rel="noopener noreferrer" aria-label="X"><img src="/icons/footer/x.svg" alt="" width="28" height="28"></a>
          <a href="https://www.youtube.com/" target="_blank" rel="noopener noreferrer" aria-label="YouTube"><img src="/icons/footer/Youtube--Streamline-Bootstrap%201.svg" alt="" width="28" height="28"></a>
        </nav>
      </div>
      <nav class="footer-nav-column" aria-label="Solutions"><p class="footer-title">Solutions</p><a href="/permanent-extensions.html">Permanent Extensions</a><a href="/wigs.html">Hair Wigs</a><a href="/toppers.html">Hair Toppers</a></nav>
      <nav class="footer-nav-column" aria-label="Information"><p class="footer-title">Information</p><a href="/blogs.html">Blogs</a><a href="/pages/privacy-policy/">Privacy Policy</a><a href="/pages/returns-and-exchanges/">Returns and Exchanges</a><a href="/pages/shipping-delivery/">Shipping and Delivery</a><a href="/pages/terms-of-service/">Terms of Service</a></nav>
      <div class="footer-contact-column"><p class="footer-title">Contact Us</p><a class="footer-contact-link" href="tel:+919967123333"><img src="/icons/footer/call.svg" alt="" width="24" height="24"><span>+91 9967123333</span></a><a class="footer-contact-link" href="mailto:info@alchemane.com"><img src="/icons/footer/mail.svg" alt="" width="24" height="24"><span>info@alchemane.com</span></a><a class="footer-contact-link footer-community-link" href="https://chat.whatsapp.com/DsyNmbYXLsG8Pg26z1QgxW" target="_blank" rel="noopener noreferrer"><img src="/icons/footer/whatsapp.svg" alt="" width="24" height="24"><span>Join our WhatsApp community</span></a></div>
    </div>
    <div class="footer-bottom"><span class="footer-copyright">© <span data-year>${new Date().getFullYear()}</span> - Alchemane Hair Extensions</span><a class="footer-back-to-top" href="#">Back to top <span aria-hidden="true">↑</span></a></div>
  </footer>`;
}

export function renderFloatingContact() {
  return `<aside class="floating-contact is-visible" data-contact-widget aria-label="Quick contact">
    <div class="floating-contact__actions" id="floating-contact-actions" data-contact-actions aria-hidden="true" inert>
      <button class="floating-contact-action floating-contact-action--callback" type="button" data-contact-callback aria-haspopup="dialog"><span class="floating-contact-action__label">Call us back</span><span class="floating-contact-action__icon" aria-hidden="true"><img src="/icons/callback.svg" alt="" width="76" height="76"></span></button>
      <a class="floating-contact-action floating-contact-action--whatsapp" href="https://wa.me/919967123333" target="_blank" rel="noopener noreferrer"><span class="floating-contact-action__label">WhatsApp</span><span class="floating-contact-action__icon" aria-hidden="true"><img src="/icons/new%20whatsapp-icon.svg" alt="" width="76" height="76"></span></a>
      <a class="floating-contact-action floating-contact-action--call" href="tel:+919967123333"><span class="floating-contact-action__label">Call now</span><span class="floating-contact-action__icon" aria-hidden="true"><img src="/icons/new%20call.svg" alt="" width="76" height="76"></span></a>
    </div>
    <button class="floating-contact__trigger" type="button" data-contact-trigger aria-expanded="false" aria-controls="floating-contact-actions"><span class="site-chrome-sr-only" data-contact-trigger-label>Open contact options</span><img class="floating-contact__trigger-icon floating-contact__trigger-icon--main" src="/icons/main.svg" alt="" width="76" height="76" aria-hidden="true"><img class="floating-contact__trigger-icon floating-contact__trigger-icon--close" src="/icons/main%20cross.svg" alt="" width="76" height="76" aria-hidden="true"></button>
  </aside>
  <dialog class="callback-dialog" data-callback-dialog aria-labelledby="callback-title">
    <div class="callback-dialog__topline" aria-hidden="true"></div>
    <button class="callback-dialog__close" type="button" data-callback-close aria-label="Close callback form"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button>
    <div class="callback-dialog__header"><span class="callback-dialog__icon" aria-hidden="true"><img src="/icons/callback-form.svg" alt="" width="76" height="76"></span><h2 id="callback-title">Request a callback</h2></div>
    <form class="callback-form" data-callback-form novalidate>
      <div class="callback-field"><label for="callback-name">Name <span aria-hidden="true">*</span></label><input id="callback-name" name="name" autocomplete="name" required minlength="2" maxlength="80" placeholder="Your full name" aria-describedby="callback-name-error"><span class="callback-field__error" id="callback-name-error" data-error-for="name" aria-live="polite"></span></div>
      <div class="callback-field"><label for="callback-mobile">Mobile number <span aria-hidden="true">*</span></label><input id="callback-mobile" name="mobile" type="tel" inputmode="tel" autocomplete="tel" required maxlength="20" placeholder="+91 98765 43210" aria-describedby="callback-mobile-error"><span class="callback-field__error" id="callback-mobile-error" data-error-for="mobile" aria-live="polite"></span></div>
      <div class="callback-field"><label for="callback-email">Email ID <span class="callback-field__optional">Optional</span></label><input id="callback-email" name="email" type="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="you@example.com" aria-describedby="callback-email-error"><span class="callback-field__error" id="callback-email-error" data-error-for="email" aria-live="polite"></span></div>
      <button class="callback-form__submit" type="submit" data-callback-submit>Request my callback <span aria-hidden="true">&rarr;</span></button>
      <div class="callback-form__status" data-callback-status role="status" hidden><span class="check-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="m6.5 12.5 3.5 3.5 7.5-8"></path></svg></span><p>Your callback request is ready in WhatsApp. Please tap Send to share it with our team.</p><a data-callback-whatsapp-link target="_blank" rel="noopener noreferrer">Open WhatsApp again</a></div>
    </form>
  </dialog>`;
}
