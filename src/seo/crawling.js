const ILLUSTRATIVE_SITE = 'https://example.com';
const PLAYER_AREA_RULES = [
  'Disallow: /app$',
  'Disallow: /app/',
  'Disallow: /app?',
  'Disallow: /app.html$',
  'Disallow: /app.html?',
];

/** Production origin from SITE_URL; local or non-https values are refused so they never reach a sitemap. */
export function siteUrlFrom(env) {
  const raw = env.SITE_URL;
  if (!raw) return ILLUSTRATIVE_SITE;
  const url = new URL(raw);
  const isLocal = ['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname);
  if (url.protocol !== 'https:' || isLocal) {
    throw new Error(`SITE_URL must be the public https origin of the site, got ${raw}`);
  }
  return url.origin;
}

export function pageUrl(site, file) {
  return file === 'index.html' ? `${site}/` : `${site}/${file}`;
}

/** The sitemap line of a page, or null when the page must not be listed (noindex or canonical elsewhere). */
export function sitemapEntry(site, file, html, lastmod = null) {
  const robots = html.match(/<meta\s+name="robots"\s+content="([^"]*)"/)?.[1] ?? '';
  if (/noindex/i.test(robots)) return null;
  const loc = pageUrl(site, file);
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1];
  if (canonical && canonical !== loc) return null;
  return { loc, lastmod };
}

const escapeXml = (text) =>
  text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export function buildSitemap(entries) {
  const urls = entries
    .map(({ loc, lastmod }) => {
      const date = lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : '';
      return `  <url>\n    <loc>${escapeXml(loc)}</loc>${date}\n  </url>`;
    })
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

export function buildRobots(site) {
  return [
    'User-agent: *',
    'Allow: /',
    '',
    '# Player area: not crawled',
    ...PLAYER_AREA_RULES,
    '',
    `Sitemap: ${site}/sitemap.xml`,
    '',
  ].join('\n');
}
