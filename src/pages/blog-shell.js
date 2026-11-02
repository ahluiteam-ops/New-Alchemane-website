import { desktopShopTrigger, renderShopPanel } from '../components/shop-navigation-data.js';
import { initShopNavigation } from '../components/shop-navigation.js';
import { renderSiteFooter } from '../components/site-chrome-data.js';

export function blogHeader(active = '') {
  return `<a class="blog-skip" href="#main">Skip to content</a>
    <header class="blog-header"><div class="blog-header__inner">
      <a class="blog-brand" href="/" aria-label="Alchemane home"><img src="/icons/new%20logo.svg" alt="" width="160" height="40"></a>
      <nav class="blog-nav" id="blog-nav" aria-label="Main navigation">
        <a href="/">Home</a>${desktopShopTrigger()}<a href="/permanent-extensions.html">Permanent Extensions</a><a href="/toppers.html">Hair Toppers</a><a href="/wigs.html">Wigs</a><a href="/consultation.html">Book A Consultation</a>
      </nav>
      <a class="desktop-header-cta" href="/consultation.html">Book consultation</a>
      <button class="blog-menu" type="button" aria-label="Open navigation menu" aria-controls="blog-nav" aria-expanded="false"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
    </div>${renderShopPanel()}</header>`;
}

export function blogFooter() {
  return renderSiteFooter();
}

export function initBlogShell() {
  initShopNavigation();
  const header = document.querySelector('.blog-header');
  const menu = document.querySelector('.blog-menu');
  const nav = document.querySelector('.blog-nav');
  const closeMenu = () => {
    header.classList.remove('is-open');
    menu.setAttribute('aria-expanded', 'false');
    menu.setAttribute('aria-label', 'Open navigation menu');
  };
  menu.addEventListener('click', () => {
    const open = header.classList.toggle('is-open');
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
  });
  nav.addEventListener('click', event => { if (event.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
  document.querySelectorAll('[data-year]').forEach(node => { node.textContent = String(new Date().getFullYear()); });
}
