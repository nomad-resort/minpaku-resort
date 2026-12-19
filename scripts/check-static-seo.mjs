import fs from 'node:fs';
import path from 'node:path';

import { areas } from './priority-areas.mjs';

const root = process.cwd();
const cities = JSON.parse(fs.readFileSync(path.join(root, 'data/cities.json'), 'utf8'));
const origin = 'https://www.minpaku-resort.com';
const redirectsPath = path.join(root, '_redirects');
const redirects = fs.existsSync(redirectsPath) ? fs.readFileSync(redirectsPath, 'utf8') : '';

const failures = [];

function attr(tag, name) {
  const match = tag.match(new RegExp(`${name}=["']([^"']+)["']`, 'i'));
  return match ? match[1] : '';
}

function findTag(html, pattern) {
  const match = html.match(pattern);
  return match ? match[0] : '';
}

for (const [cityKey, city] of Object.entries(cities)) {
  if (cityKey === 'japan') continue;

  const file = path.join(root, cityKey, 'index.html');
  if (!fs.existsSync(file)) {
    failures.push(`${cityKey}: missing ${cityKey}/index.html`);
    continue;
  }

  const html = fs.readFileSync(file, 'utf8');
  const expectedUrl = `${origin}/${cityKey}/`;
  const checks = [
    {
      label: 'canonical',
      actual: attr(findTag(html, /<link[^>]+rel=["']canonical["'][^>]*>/i), 'href'),
      expected: expectedUrl,
    },
    {
      label: 'og:url',
      actual: attr(findTag(html, /<meta[^>]+property=["']og:url["'][^>]*>/i), 'content'),
      expected: expectedUrl,
    },
    {
      label: 'description',
      actual: attr(findTag(html, /<meta[^>]+name=["']description["'][^>]*>/i), 'content'),
      expected: city.seoDescription,
    },
    {
      label: 'og:title',
      actual: attr(findTag(html, /<meta[^>]+property=["']og:title["'][^>]*>/i), 'content'),
      expected: city.seoTitle,
    },
    {
      label: 'og:description',
      actual: attr(findTag(html, /<meta[^>]+property=["']og:description["'][^>]*>/i), 'content'),
      expected: city.seoDescription,
    },
  ];

  for (const check of checks) {
    if (check.actual !== check.expected) {
      failures.push(`${cityKey}: ${check.label} expected "${check.expected}" but found "${check.actual}"`);
    }
  }

  if (Object.hasOwn(areas, cityKey)) {
    const headings = [...html.matchAll(/<h1\b[^>]*>(.*?)<\/h1>/gs)];
    const heading = headings[0]?.[1].replace(/<[^>]*>/g, '');
    if (headings.length !== 1 || heading !== city.cityName + 'の民泊運営代行' ||
        headings[0][0].includes('sr-only')) failures.push(`${cityKey}: invalid main heading`);
    if (!html.includes(`<title>${city.seoTitle}</title>`)) failures.push(`${cityKey}: title mismatch`);
    const blocks = [...html.matchAll(/<script type="application\/ld\+json">([^]*?)<\/script>/g)];
    const graph = blocks.length === 1 && JSON.parse(blocks[0][1])['@graph'];
    const service = graph && graph.find(node => node['@type'] === 'Service');
    if (!service || service.url !== expectedUrl || service.areaServed?.name !== city.cityName ||
        !graph.some(node => node['@type'] === 'BreadcrumbList' && node.itemListElement.at(-1).item === expectedUrl)) {
      failures.push(`${cityKey}: invalid service or breadcrumbs`);
    }
    for (const [, href] of html.matchAll(/href="(\/[a-z]+\/)"/g)) {
      if (!fs.existsSync(path.join(root, href, 'index.html'))) failures.push(`${cityKey}: missing ${href}`);
    }
    for (const asset of [city.heroImage, city.heroImage.replace('.webp', '-small.webp'), 'priority.css', 'utilities.css']) {
      if (!fs.existsSync(path.join(root, asset))) failures.push(`${cityKey}: missing ${asset}`);
    }
  }

  const expectedRedirect = `https://${cityKey}.minpaku-resort.com/* https://www.minpaku-resort.com/${cityKey}/:splat 301!`;
  if (!redirects.includes(expectedRedirect)) {
    failures.push(`${cityKey}: missing subdomain redirect "${expectedRedirect}"`);
  }
}

if (failures.length) {
  console.error(`Static SEO check failed with ${failures.length} issue(s):`);
  for (const failure of failures.slice(0, 30)) console.error(`- ${failure}`);
  if (failures.length > 30) console.error(`...and ${failures.length - 30} more`);
  process.exit(1);
}

console.log('Static SEO check passed.');
