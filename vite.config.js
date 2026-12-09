import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { buildRobots, buildSitemap, sitemapEntry, siteUrlFrom } from './src/seo/crawling.js';

const root = fileURLToPath(new URL('.', import.meta.url));

/**
 * Pagine HTML del sito. Ogni nuova pagina statica va aggiunta qui,
 * altrimenti non finisce nella build (vedi README).
 */
const pages = {
  // Area pubblica (statica, indicizzabile)
  index: 'index.html',
  gioco: 'gioco.html',
  regolamento: 'pagine-statiche/regolamento.html',
  fazioni: 'fazioni.html',
  catalogo: 'catalogo.html',
  news: 'news.html',
  // Articoli (uno per pagina; il nuovo va anche in cima alla griglia di news.html)
  'news-manutenzione-programmata': 'news/manutenzione-programmata.html',
  'news-deckbuilding-mazzo-equilibrato': 'news/deckbuilding-mazzo-equilibrato.html',
  'news-cinque-confederazioni': 'news/cinque-confederazioni.html',
  'news-lucca-comics-and-games': 'news/lucca-comics-and-games.html',
  faq: 'pagine-statiche/faq.html',
  contatti: 'pagine-statiche/contatti.html',
  privacy: 'pagine-statiche/privacy.html',
  'chi-siamo': 'pagine-statiche/chi-siamo.html',
  glossario: 'pagine-statiche/glossario.html',
  404: '404.html',
  // Area giocatore (SPA React)
  app: 'app.html',
};

const PLACEHOLDER_SITES = ['https://www.example.com', 'https://example.com'];

function lastModified(file) {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', file], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
    return date || null;
  } catch {
    return null;
  }
}

/**
 * Generates /sitemap.xml and /robots.txt for the production domain (SITE_URL), listing only the
 * indexable public pages above, and rewrites the placeholder domain of the canonical and og: tags.
 */
function crawlingFiles() {
  const site = siteUrlFrom(process.env);
  const withSite = (html) =>
    PLACEHOLDER_SITES.reduce((text, from) => text.replaceAll(from, site), html);
  const files = () => ({
    'sitemap.xml': buildSitemap(
      Object.values(pages)
        .map((file) =>
          sitemapEntry(
            site,
            file,
            withSite(readFileSync(resolve(root, file), 'utf8')),
            lastModified(file),
          ),
        )
        .filter(Boolean),
    ),
    'robots.txt': buildRobots(site),
  });
  return {
    name: 'crawling-files',
    transformIndexHtml: { order: 'pre', handler: withSite },
    generateBundle() {
      for (const [fileName, source] of Object.entries(files())) {
        this.emitFile({ type: 'asset', fileName, source });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const body = files()[req.url?.split('?')[0].slice(1)];
        if (!body) return next();
        res.setHeader('Content-Type', req.url.includes('xml') ? 'application/xml' : 'text/plain');
        res.end(body);
      });
    },
  };
}

/**
 * La SPA vive sotto /app/* ma il file fisico è app.html.
 * In dev e in preview riscriviamo /app e /app/qualsiasi-cosa verso app.html,
 * così il refresh su una rotta (es. /app/collezione) funziona.
 * In produzione serve la stessa regola sul server/hosting (vedi README).
 */
function spaFallback() {
  const rewrite = (req, _res, next) => {
    const path = req.url.split('?')[0];
    if (path === '/app' || (path.startsWith('/app/') && !path.includes('.'))) {
      req.url = '/app.html';
    }
    next();
  };
  return {
    name: 'spa-fallback-app',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}

export default defineConfig({
  plugins: [react(), spaFallback(), crawlingFiles()],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(pages).map(([name, file]) => [name, resolve(root, file)]),
      ),
    },
  },
});
