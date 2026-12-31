import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { APP_DESCRIPTIONS, APP_TITLES } from '../i18n/I18nContext';

const ROOT_DIR = path.resolve(import.meta.dirname, '..', '..');
const CANONICAL_URL = 'https://chematlas.ai.studio/';
const OG_IMAGE_URL = 'https://chematlas.ai.studio/og-cover.jpg';

function readProjectFile(relPath: string): string {
  return fs.readFileSync(path.join(ROOT_DIR, relPath), 'utf8');
}

function extractMetaContent(html: string, attrName: 'name' | 'property', key: string): string | null {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(
    `<meta\\b[^>]*${attrName}=["']${escaped}["'][^>]*content=["']([^"']+)["'][^>]*>`,
    'i',
  );
  const reversePattern = new RegExp(
    `<meta\\b[^>]*content=["']([^"']+)["'][^>]*${attrName}=["']${escaped}["'][^>]*>`,
    'i',
  );
  return html.match(pattern)?.[1] ?? html.match(reversePattern)?.[1] ?? null;
}

test('index.html has valid Vietnamese SEO title, description, canonical, and robots meta', () => {
  const html = readProjectFile('index.html');

  assert.doesNotMatch(html, /\bnoindex\b/i, 'index.html must never block search engine indexing');

  const titleMatch = html.match(/<title>([^<]+)<\/title>/i);
  assert.ok(titleMatch, '<title> must exist in index.html');
  const title = titleMatch[1].trim();
  assert.ok(title.length >= 30 && title.length <= 60, `Title length (${title.length}) must be 30–60 chars`);
  assert.equal(title, APP_TITLES.vi, 'index.html <title> must match runtime APP_TITLES.vi');

  const description = extractMetaContent(html, 'name', 'description');
  assert.ok(description, '<meta name="description"> must exist');
  assert.ok(
    description.length >= 120 && description.length <= 160,
    `Description length (${description.length}) must be 120–160 chars`,
  );
  assert.equal(description, APP_DESCRIPTIONS.vi, 'index.html description must match runtime APP_DESCRIPTIONS.vi');

  // Ensure English runtime SEO copy also stays within snippet limits
  assert.ok(APP_TITLES.en.length >= 30 && APP_TITLES.en.length <= 60);
  assert.ok(APP_DESCRIPTIONS.en.length >= 120 && APP_DESCRIPTIONS.en.length <= 160);

  const robots = extractMetaContent(html, 'name', 'robots');
  assert.ok(robots, '<meta name="robots"> must exist');
  assert.match(robots, /\bindex\b/i);
  assert.match(robots, /\bfollow\b/i);

  assert.match(
    html,
    new RegExp(`<link\\s+rel=["']canonical["']\\s+href=["']${CANONICAL_URL.replace(/\./g, '\\.')}["']\\s*/?>`, 'i'),
  );
});

test('index.html Open Graph and Twitter cards are synced with canonical URL and existing OG image', () => {
  const html = readProjectFile('index.html');

  assert.equal(extractMetaContent(html, 'property', 'og:url'), CANONICAL_URL);
  assert.equal(extractMetaContent(html, 'property', 'og:title'), APP_TITLES.vi);
  assert.equal(extractMetaContent(html, 'property', 'og:description'), APP_DESCRIPTIONS.vi);
  assert.equal(extractMetaContent(html, 'property', 'og:image'), OG_IMAGE_URL);
  assert.equal(extractMetaContent(html, 'property', 'og:locale'), 'vi_VN');
  assert.equal(extractMetaContent(html, 'property', 'og:locale:alternate'), 'en_US');

  assert.equal(extractMetaContent(html, 'name', 'twitter:card'), 'summary_large_image');
  assert.equal(extractMetaContent(html, 'name', 'twitter:title'), APP_TITLES.vi);
  assert.equal(extractMetaContent(html, 'name', 'twitter:description'), APP_DESCRIPTIONS.vi);
  assert.equal(extractMetaContent(html, 'name', 'twitter:image'), OG_IMAGE_URL);

  assert.equal(
    fs.existsSync(path.join(ROOT_DIR, 'public/og-cover.jpg')),
    true,
    'public/og-cover.jpg referenced by og:image must exist',
  );
});

test('index.html JSON-LD structured data is valid WebSite + WebApplication graph', () => {
  const html = readProjectFile('index.html');
  const match = html.match(/<script\s+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/i);
  assert.ok(match, 'JSON-LD script block must exist');

  const json = JSON.parse(match[1]) as {
    '@context': string;
    '@graph': Array<Record<string, unknown>>;
  };
  assert.equal(json['@context'], 'https://schema.org');
  assert.ok(Array.isArray(json['@graph']), 'JSON-LD should use @graph');

  const website = json['@graph'].find((item) => item['@type'] === 'WebSite');
  const webApp = json['@graph'].find((item) => item['@type'] === 'WebApplication');
  assert.ok(website, 'JSON-LD @graph must include WebSite');
  assert.ok(webApp, 'JSON-LD @graph must include WebApplication');

  assert.equal(website.url, CANONICAL_URL);
  assert.equal(webApp.url, CANONICAL_URL);
  assert.equal(webApp.image, OG_IMAGE_URL);
  assert.equal(webApp.isAccessibleForFree, true);
  assert.deepEqual(webApp.inLanguage, ['vi', 'en']);
  assert.ok(Array.isArray(webApp.featureList) && webApp.featureList.length >= 5);
  assert.ok(
    webApp.featureList.some((feat) => typeof feat === 'string' && feat.includes('2D') && feat.includes('3D')),
    'JSON-LD featureList should cover 2D/3D compound lookup',
  );
});

test('index.html includes a clean semantic <noscript> summary without inline styles', () => {
  const html = readProjectFile('index.html');
  const noscriptMatch = html.match(/<noscript>([\s\S]*?)<\/noscript>/i);
  assert.ok(noscriptMatch, '<noscript> fallback summary must exist');

  const body = noscriptMatch[1];
  assert.match(body, /<main>/i);
  assert.match(body, /<h1>[\s\S]*ChemAtlas[\s\S]*<\/h1>/i);
  assert.match(body, /118 nguyên tố/i);
  assert.match(body, /2D\/3D/i);
  assert.doesNotMatch(body, /\sstyle\s*=/i, '<noscript> must not contain inline styles');
});

test('public/robots.txt and public/sitemap.xml are properly configured for chematlas.ai.studio', () => {
  const robotsTxt = readProjectFile('public/robots.txt');
  assert.match(robotsTxt, /^User-agent:\s*\*/m);
  assert.match(robotsTxt, /^Allow:\s*\//m);
  assert.match(robotsTxt, /^Disallow:\s*\/api\//m);
  assert.match(robotsTxt, /^Sitemap:\s*https:\/\/chematlas\.ai\.studio\/sitemap\.xml$/m);

  const sitemapXml = readProjectFile('public/sitemap.xml');
  assert.match(sitemapXml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.match(sitemapXml, /<loc>https:\/\/chematlas\.ai\.studio\/<\/loc>/);
  assert.match(sitemapXml, /<image:loc>https:\/\/chematlas\.ai\.studio\/og-cover\.jpg<\/image:loc>/);
});

test('PWA Workbox and server.ts allow crawler and Search Console verification files directly', () => {
  const viteConfig = readProjectFile('vite.config.ts');
  assert.match(viteConfig, /robots\\\.txt/);
  assert.match(viteConfig, /sitemap\\\.xml/);
  assert.match(viteConfig, /google\[a-z0-9\]\+\\\.html/i);

  const serverSource = readProjectFile('server.ts');
  assert.match(serverSource, /'\.txt':\s*'text\/plain; charset=utf-8'/);
  assert.match(serverSource, /'\.xml':\s*'application\/xml; charset=utf-8'/);
  assert.match(serverSource, /rel === 'robots\.txt'/);
  assert.match(serverSource, /rel === 'sitemap\.xml'/);
});

test('README.md, App.tsx footer, and index.html JSON-LD link to official URLs', () => {
  const readme = readProjectFile('README.md');
  assert.ok(readme.includes(CANONICAL_URL), 'README.md should link to https://chematlas.ai.studio/');
  assert.doesNotMatch(readme, /ais-pre-[a-z0-9-]+\.asia-east1\.run\.app/i, 'Old preview URL should be replaced');

  const githubUrl = 'https://github.com/Tuan1-2-3/ChemAtlas---Your-powerful-periodic-table';
  const appSource = readProjectFile('src/App.tsx');
  const html = readProjectFile('index.html');
  assert.ok(appSource.includes(githubUrl), 'App.tsx footer should link to the official GitHub repo');
  assert.ok(html.includes(githubUrl), 'index.html JSON-LD sameAs should include the official GitHub repo');
  assert.ok(readme.includes(githubUrl), 'README.md clone instructions should use the official GitHub repo');
});
