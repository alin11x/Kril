#!/usr/bin/env node
/**
 * Generates public/sitemap.xml and public/robots.txt with absolute URLs.
 * Base URL priority: APP_URL, then CF_PAGES_URL (set automatically by Cloudflare Pages),
 * then http://localhost:3000 (with a warning).
 * Runs automatically before `npm run build` (prebuild).
 */
import fs from 'node:fs';
import path from 'node:path';

const fromEnv = (process.env.APP_URL || process.env.CF_PAGES_URL || '').trim();
const base = (fromEnv || 'http://localhost:3000').replace(/\/+$/, '');
if (!fromEnv) {
  console.warn(
    '[generate-seo] APP_URL is not set: using http://localhost:3000. Set APP_URL to your public URL before deploying.'
  );
}
if (!/^https?:\/\//i.test(base)) {
  console.error(`[generate-seo] APP_URL must start with http(s)://, got "${base}"`);
  process.exit(1);
}

const routes = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/?view=contact', changefreq: 'monthly', priority: '0.6' },
  { path: '/?view=cgu', changefreq: 'yearly', priority: '0.3' },
  { path: '/?view=privacy', changefreq: 'yearly', priority: '0.3' },
  { path: '/?view=legal', changefreq: 'yearly', priority: '0.3' },
];

const escapeXml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const today = new Date().toISOString().slice(0, 10);

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${routes
  .map(
    (r) => `  <url>
    <loc>${escapeXml(base + r.path)}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${r.changefreq}</changefreq>
    <priority>${r.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /
Disallow: /api/

Sitemap: ${base}/sitemap.xml
`;

const publicDir = path.join(process.cwd(), 'public');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'sitemap.xml'), sitemap);
fs.writeFileSync(path.join(publicDir, 'robots.txt'), robots);
console.log(`[generate-seo] sitemap.xml and robots.txt written for ${base}`);
