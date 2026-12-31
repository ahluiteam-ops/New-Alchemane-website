import { readFileSync, writeFileSync } from 'node:fs';
import { toppers, extensions } from '../src/sections/range-data.js';

// Offline, reviewable snapshot of the official store, checked 21 September 2026.
const live = JSON.parse(readFileSync('docs/live-products-2026-09-21.json', 'utf8')).products;
const metadata = [...toppers, ...extensions];
const clipExtensionHandles = new Set(['one-set-clip-in-hair-extensions', 'two-set-clip-in-extensions', 'u-shaped-extensions', '2-clip-side-hair-extensions', 'pony-tail-hair-extensions', 'filler-clip-on-hair-extensions', 'single-clip-on-hair-extensions']);
const order = ['silk-hair-toppers', 'halo-hair-extensions', 'fringe-with-sides', 'premium-wigs', ...metadata.map(p => p.handle)];
const existing = [...new Set(order)].map(handle => {
  const product = live.find(p => p.handle === handle);
  if (!product) throw new Error(`Missing live product: ${handle}`);
  const meta = metadata.find(p => p.handle === handle);
  const category = toppers.some(p => p.handle === handle) ? 'toppers' : handle === 'premium-wigs' ? 'wigs' : meta?.group === 'fringe' ? 'fringes' : clipExtensionHandles.has(handle) ? 'clip-extensions' : 'permanent-extensions';
  const prices = product.variants.map(v => Number(v.price));
  return { handle, name: product.title, category, group: meta?.group ?? category, price: Math.min(...prices), ranged: new Set(prices).size > 1,
    image: `/assets/range/${handle}-a.webp`, alt: meta?.alt ?? 'Alchemane Premium Wigs product photograph',
    description: category === 'toppers' ? 'Coverage at the parting and crown' : category === 'wigs' ? 'A full-head hair piece' : category === 'fringes' ? 'Change your fringe without a haircut' : meta?.group === 'salon' ? 'Professionally fitted length and volume' : meta?.group === 'clip' ? 'Clip-in length and fullness' : 'Removable volume and styling',
    aliases: `${meta?.name ?? ''} ${meta?.spec ?? ''}`, shades: [...new Set(product.variants.map(v => v.option1).filter(v => v && v !== 'Default Title'))],
    url: `https://alchemane.com/products/${handle}`, isNew: false };
});
// New products (approved and hidden) are maintained by hand in catalogue-products.js; carry them over.
const { allProducts } = await import('../src/sections/catalogue-products.js');
const additions = allProducts.filter(product => product.isNew);
writeFileSync('src/sections/catalogue-products.js', `// Official store snapshot: 21 Sep 2026. New names: approved client list.\n// Set image to an approved asset path when supplied; null renders a blank grey card.\n// Set hidden: true to keep a product in this file but off the website.\nexport const allProducts = ${JSON.stringify([...existing, ...additions], null, 2)};\n\nexport const products = allProducts.filter(product => !product.hidden);\n`);
console.log(`Prepared ${existing.length} existing + ${additions.length} new products.`);
