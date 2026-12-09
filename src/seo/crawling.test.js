import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRobots, buildSitemap, pageUrl, sitemapEntry, siteUrlFrom } from './crawling.js';

const SITE = 'https://fightersprogram.it';

test('the site url comes from SITE_URL without a trailing slash', () => {
  assert.equal(siteUrlFrom({ SITE_URL: 'https://fightersprogram.it/' }), SITE);
});

test('without SITE_URL the illustrative domain is used', () => {
  assert.equal(siteUrlFrom({}), 'https://example.com');
});

test('a local or non-https SITE_URL is refused', () => {
  assert.throws(() => siteUrlFrom({ SITE_URL: 'http://localhost:5173' }), /SITE_URL/);
  assert.throws(() => siteUrlFrom({ SITE_URL: 'http://fightersprogram.it' }), /SITE_URL/);
});

test('the url of a page is its output path, the home being the root', () => {
  assert.equal(pageUrl(SITE, 'index.html'), `${SITE}/`);
  assert.equal(pageUrl(SITE, 'pagine-statiche/faq.html'), `${SITE}/pagine-statiche/faq.html`);
});

test('noindex pages and pages whose canonical points elsewhere stay out of the sitemap', () => {
  const head = (extra) => `<html><head>${extra}</head><body></body></html>`;
  assert.equal(
    sitemapEntry(SITE, '404.html', head('<meta name="robots" content="noindex" />')),
    null,
  );
  assert.equal(
    sitemapEntry(SITE, 'app.html', head('<meta name="robots" content="noindex, nofollow" />')),
    null,
  );
  assert.equal(
    sitemapEntry(SITE, 'gioco.html', head(`<link rel="canonical" href="${SITE}/altro.html" />`)),
    null,
  );
  assert.deepEqual(
    sitemapEntry(
      SITE,
      'gioco.html',
      head(`<link rel="canonical" href="${SITE}/gioco.html" />`),
      '2026-12-05',
    ),
    { loc: `${SITE}/gioco.html`, lastmod: '2026-12-05' },
  );
});

test('the sitemap lists absolute urls with lastmod only when known, without priority or changefreq', () => {
  const xml = buildSitemap([
    { loc: `${SITE}/`, lastmod: '2026-12-09' },
    { loc: `${SITE}/news.html`, lastmod: null },
  ]);
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(xml, /<loc>https:\/\/fightersprogram\.it\/<\/loc>\s*<lastmod>2026-12-09<\/lastmod>/);
  assert.match(xml, /<loc>https:\/\/fightersprogram\.it\/news\.html<\/loc>\s*<\/url>/);
  assert.doesNotMatch(xml, /priority|changefreq/);
});

test('special characters in urls are escaped', () => {
  assert.match(buildSitemap([{ loc: `${SITE}/a&b.html`, lastmod: null }]), /a&amp;b\.html/);
});

test('robots.txt blocks the player area and points to the sitemap', () => {
  const robots = buildRobots(SITE);
  for (const rule of [
    'Disallow: /app$',
    'Disallow: /app/',
    'Disallow: /app?',
    'Disallow: /app.html$',
    'Disallow: /app.html?',
  ]) {
    assert.ok(robots.includes(rule), rule);
  }
  assert.match(robots, /^User-agent: \*\nAllow: \//);
  assert.match(robots, /Sitemap: https:\/\/fightersprogram\.it\/sitemap\.xml\n$/);
});
