import { writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CARS } from '../src/data/cars.js';
import { BIKES } from '../src/data/bikes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_PATH = resolve(__dirname, '../public/sitemap.xml');

// Replace placeholder via VITE_SITE_URL when generating sitemap for a live domain
const SITE_URL = (
  process.env.VITE_SITE_URL?.trim() || 'https://YOUR_VERCEL_DOMAIN.vercel.app'
).replace(/\/+$/, '');

const PUBLIC_STATIC_ROUTES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/cars', priority: '0.9', changefreq: 'daily' },
  { path: '/bikes', priority: '0.9', changefreq: 'daily' },
  { path: '/compare', priority: '0.8', changefreq: 'weekly' },
  { path: '/advisor', priority: '0.8', changefreq: 'weekly' },
  { path: '/tools', priority: '0.8', changefreq: 'monthly' },
  { path: '/tools/emi-calculator', priority: '0.7', changefreq: 'monthly' },
  { path: '/tools/on-road-price', priority: '0.7', changefreq: 'monthly' },
  { path: '/tools/fuel-expense', priority: '0.7', changefreq: 'monthly' },
  { path: '/tools/ownership-cost', priority: '0.7', changefreq: 'monthly' },
  { path: '/tools/affordability', priority: '0.7', changefreq: 'monthly' },
];

const vehicleRoutes = [
  ...CARS.map((car) => ({
    path: `/cars/${car.slug}`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: car.updatedAt || undefined,
  })),
  ...BIKES.map((bike) => ({
    path: `/bikes/${bike.slug}`,
    priority: '0.8',
    changefreq: 'weekly',
    lastmod: bike.updatedAt || undefined,
  })),
];

const allUrls = [...PUBLIC_STATIC_ROUTES, ...vehicleRoutes];

function escapeXml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

const xmlEntries = allUrls
  .map((entry) => {
    const lastmodTag = entry.lastmod ? `\n    <lastmod>${escapeXml(entry.lastmod)}</lastmod>` : '';
    return `  <url>
    <loc>${escapeXml(`${SITE_URL}${entry.path}`)}</loc>${lastmodTag}
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>
  </url>`;
  })
  .join('\n');

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<!-- AutoVerse Public Sitemap — Private pages (/profile, /wishlist) intentionally excluded -->
<!-- Replace YOUR_VERCEL_DOMAIN.vercel.app by setting VITE_SITE_URL and running npm run generate:sitemap -->
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${xmlEntries}
</urlset>
`;

writeFileSync(OUTPUT_PATH, sitemapXml, 'utf8');
console.log(
  `[AutoVerse] Generated public/sitemap.xml with ${allUrls.length} public URLs (base: ${SITE_URL}).`
);
