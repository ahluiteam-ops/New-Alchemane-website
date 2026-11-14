import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderRangePlaceholders } from './src/sections/range-data.js';
import { renderReels } from './src/sections/reel-data.js';
import { renderCatalogue } from './src/sections/catalogue-data.js';
import { renderExtensions } from './src/sections/extensions-data.js';
import { renderTestimonials, renderCelebrityPicks, renderFlagshipStore } from './src/sections/testimonials-data.js';
import { renderSolutions, renderSquareSolutions } from './src/sections/solutions-data.js';
import { renderProductVideos } from './src/sections/product-videos-data.js';
import { renderProductPage } from './src/products/render-product.js';
import { addShopNavigation } from './src/components/shop-navigation-data.js';
import { renderFloatingContact, renderSiteFooter } from './src/components/site-chrome-data.js';
import { collectionIds, renderCollectionPage } from './src/collections/collection-data.js';

const findBlogEntries = directory => existsSync(directory)
  ? readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? findBlogEntries(join(directory, entry.name)) : entry.name === 'index.html' ? [join(directory, entry.name)] : [])
  : [];
const blogArticleInputs = Object.fromEntries(findBlogEntries('blogs').map(file => [`blog-${file.replaceAll('\\', '-').replaceAll('/', '-').replace('-index.html', '')}`, file]));
const collectionInputs = Object.fromEntries(collectionIds.map(id => [`collection-${id}`, `collections/${id}/index.html`]));

function addSiteChrome(html) {
  // A focused flow (the founder booking) opts out of the footer and the floating contact buttons.
  if (html.includes('data-site-chrome="none"')) return html;
  const dynamicFooter = /\/src\/pages\/(?:blogs|blog-detail|policies)\.js/.test(html);
  html = html.replace(/<footer class="site-footer"[^>]*>[\s\S]*?<\/footer>/g, () => renderSiteFooter());
  if (!dynamicFooter && !html.includes('class="site-footer"')) {
    html = html.replace('</body>', `${renderSiteFooter()}</body>`);
  }
  if (!html.includes('data-contact-widget')) {
    html = html.replace('</body>', `${renderFloatingContact()}<script type="module" src="/src/components/site-chrome-runtime.js"></script></body>`);
  }
  return html;
}

export default defineConfig({
  // Shop and category pages, plus the optional hair topper consultation flow.
  build: { rollupOptions: { input: { main: 'index.html', checkout: 'checkout.html', extensions: 'extensions.html', permanentExtensions: 'permanent-extensions.html', toppers: 'toppers.html', topperConsultation: 'topper-consultation.html', consultation: 'consultation.html', founderConsultation: 'founder-consultation.html', founderConsultationBooked: 'founder-consultation-booked.html', blogs: 'blogs.html', wigs: 'wigs.html', silkTopper: 'products/silk-hair-toppers/index.html', privacyPolicy: 'pages/privacy-policy/index.html', returnsAndExchanges: 'pages/returns-and-exchanges/index.html', shippingDelivery: 'pages/shipping-delivery/index.html', termsOfService: 'pages/terms-of-service/index.html', ...collectionInputs, ...blogArticleInputs } } },
  plugins: [tailwindcss(), {
    name: 'page-sections',
    transformIndexHtml: { order: 'pre', handler(html) {
      html = html.replace(/<!-- collection-page:([a-z-]+) -->/, (_, id) => renderCollectionPage(id));
      // Every product grid is rendered from the data modules at build time so it
      // ships as static, crawlable HTML rather than appearing after hydration.
      const sections = renderReels(renderRangePlaceholders(readFileSync(new URL('./src/homepage.html', import.meta.url), 'utf8')))
        .replace('<!-- product-videos -->', renderProductVideos())
        .replace('<!-- testimonials -->', renderTestimonials())
        .replace('<!-- celebrity-picks -->', renderCelebrityPicks())
        .replace('<!-- flagship-store -->', renderFlagshipStore())
        .replace('<!-- square-solutions -->', renderSquareSolutions());
      return addSiteChrome(addShopNavigation(renderReels(html.replace(/<!-- product-page:([a-z0-9-]+) -->/g, (_, handle) => renderProductPage(handle))
        .replace('<!-- homepage-sections -->', sections)
        .replace('<!-- hero-wordmark-vector -->', readFileSync(new URL('./public/assets/hero-hairline-series.svg', import.meta.url), 'utf8')
          .replace('<svg ', '<svg class="hero-wordmark-vector" aria-hidden="true" focusable="false" shape-rendering="geometricPrecision" '))
        .replace('<!-- hair-solutions -->', renderSolutions())
        .replace('<!-- product-discovery -->', renderCatalogue())
        .replace('<!-- extensions-sections -->', renderExtensions()))));
    } },
    handleHotUpdate({ file, server }) {
      if (file.endsWith('homepage.html')) server.ws.send({ type: 'full-reload' });
    },
  }],
});
