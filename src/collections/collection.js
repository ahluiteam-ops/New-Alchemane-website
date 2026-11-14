document.body.classList.add('is-enhanced');
const abort = new AbortController();
const on = (target, event, handler, options = {}) => target.addEventListener(event, handler, { ...options, signal: abort.signal });
const grid = document.querySelector('.collection-product-grid');
const originalCards = [...grid.children];
const select = document.querySelector('#collection-sort');
const count = document.querySelector('[data-collection-count]');
const categoryNav = document.querySelector('[data-category-nav]');
const categoryBar = document.querySelector('[data-category-bar]');
const controls = document.querySelector('[data-category-controls]');
const previous = controls.querySelector('[data-category-direction="-1"]');
const next = controls.querySelector('[data-category-direction="1"]');
const sorts = new Set([...select.options].map(option => option.value));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

function sortProducts(announce = false) {
  const value = new URLSearchParams(location.search).get('sort');
  const sort = sorts.has(value) ? value : 'featured';
  select.value = sort;
  const cards = originalCards.map((card, index) => ({ card, index, price: card.dataset.price === '' ? null : Number(card.dataset.price) }));
  cards.sort((a, b) => {
    if (sort === 'name') return a.card.querySelector('h2').textContent.localeCompare(b.card.querySelector('h2').textContent, 'en');
    if (sort === 'newest') return Number(b.card.dataset.new === 'true') - Number(a.card.dataset.new === 'true') || a.index - b.index;
    if (sort.startsWith('price-')) {
      // Unpriced products always follow known prices, in both directions.
      if (a.price === null || b.price === null) return Number(a.price === null) - Number(b.price === null) || a.index - b.index;
      return (sort === 'price-asc' ? a.price - b.price : b.price - a.price) || a.index - b.index;
    }
    return a.index - b.index;
  });
  grid.append(...cards.map(item => item.card));
  count.textContent = `${cards.length} products${announce ? ` · ${select.selectedOptions[0].textContent}` : ''}`;
  categoryNav.querySelectorAll('a').forEach(link => {
    const url = new URL(link.href);
    if (sort === 'featured') url.searchParams.delete('sort');
    else url.searchParams.set('sort', sort);
    link.href = url.pathname + url.search;
  });
}

on(select, 'change', () => {
  const url = new URL(location.href);
  if (select.value === 'featured') url.searchParams.delete('sort');
  else url.searchParams.set('sort', select.value);
  history.pushState(null, '', url);
  sortProducts(true);
});
on(window, 'popstate', () => sortProducts(true));
on(window, 'pageshow', () => sortProducts());
sortProducts();
document.querySelector('[data-collection-sort]').hidden = false;

function syncCategoryControls() {
  controls.hidden = categoryNav.scrollWidth <= categoryNav.clientWidth + 2;
  previous.disabled = categoryNav.scrollLeft <= 2;
  next.disabled = categoryNav.scrollLeft >= categoryNav.scrollWidth - categoryNav.clientWidth - 2;
  document.documentElement.style.setProperty('--collection-nav-height', `${categoryBar.offsetHeight}px`);
}
on(categoryNav, 'scroll', syncCategoryControls, { passive: true });
controls.querySelectorAll('button').forEach(button => on(button, 'click', () => {
  categoryNav.scrollBy({ left: Number(button.dataset.categoryDirection) * categoryNav.clientWidth * .7, behavior: reduceMotion.matches ? 'instant' : 'smooth' });
}));
const sizeObserver = new ResizeObserver(syncCategoryControls);
sizeObserver.observe(categoryNav);
sizeObserver.observe(categoryBar);
syncCategoryControls();
// Keep the active collection visible without moving the page vertically.
const active = categoryNav.querySelector('[aria-current="page"]');
if (active) categoryNav.scrollLeft = active.offsetLeft - categoryNav.offsetLeft - (categoryNav.clientWidth - active.offsetWidth) / 2;
syncCategoryControls();
if (import.meta.hot) import.meta.hot.dispose(() => { abort.abort(); sizeObserver.disconnect(); });
