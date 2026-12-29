// The last step of "npm run build": writes the public pages into dist as HTML, with the sitemap and the redirects.
// The page itself is made by src/prerender.tsx, which is built first and knows one language at a time, like the app.
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = 'https://trupi365.com';
const self = fileURLToPath(import.meta.url);
const root = join(dirname(self), '..');
const built = join(root, 'node_modules/.prerender');
const dist = join(root, 'dist');
const resultOf = (language) => join(built, `${language}.json`);

const language = process.argv[2];
if (language) {
  // The app reads its language from the address.
  globalThis.location = new URL(language === 'en' ? `${SITE}/en` : SITE);
  const { renamed, writePages } = await import(pathToFileURL(join(built, 'prerender.js')).href);
  writeFileSync(resultOf(language), JSON.stringify({ pages: await writePages(), renamed: renamed() }));
  // The database client keeps the program open.
  process.exit(0);
}

const run = (file, ...args) => {
  const { status } = spawnSync(process.execPath, [file, ...args], { cwd: root, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
};
rmSync(built, { recursive: true, force: true });
run(join(root, 'node_modules/vite/bin/vite.js'), 'build', '--ssr', 'src/prerender.tsx', '--outDir', built, '--logLevel', 'warn');
for (const each of ['sq', 'en']) run(self, each);

const [albanian, english] = ['sq', 'en'].map((each) => JSON.parse(readFileSync(resultOf(each), 'utf8')));
const template = readFileSync(join(dist, 'index.html'), 'utf8');
/** Puts text in the place of a mark that must be there. */
const put = (html, mark, text) => {
  if (!html.includes(mark)) throw new Error(`index.html has no ${mark}`);
  return html.replace(mark, () => text);
};

// Pages for members open with an empty page, and the app fills it.
renameSync(join(dist, 'index.html'), join(dist, 'app.html'));

for (const [lang, { pages }] of [['sq', albanian], ['en', english]]) {
  for (const { address, head, body, colors } of pages) {
    let html = put(template, '<html lang="sq">', `<html lang="${lang}"${colors ? ` data-page="${colors}"` : ''}>`);
    html = put(html, '</head>', `${head}\n  </head>`);
    html = put(html, '<div id="root"></div>', `<div id="root" data-written>${body}</div>`);
    const file = join(dist, address === '/' ? 'index.html' : `${address.slice(1)}.html`);
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, html);
  }
}

const xml = (text) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const entry = ({ address, other, picture }, lang) => {
  const [sq, en] = lang === 'sq' ? [address, other] : [other, address];
  const link = (to, name) => `<xhtml:link rel="alternate" hreflang="${name}" href="${SITE}${xml(to)}"/>`;
  return `<url><loc>${SITE}${xml(address)}</loc>${link(sq, 'sq')}${link(en, 'en')}${link(sq, 'x-default')}${picture ? `<image:image><image:loc>${SITE}${xml(picture)}</image:loc></image:image>` : ''}</url>`;
};
writeFileSync(join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${[...albanian.pages.map((p) => entry(p, 'sq')), ...english.pages.map((p) => entry(p, 'en'))].join('\n')}
</urlset>
`);

// A page keeps its address, also when that is the name of another exercise in the other language.
const taken = new Set([...albanian.pages, ...english.pages].map((page) => page.address));
const redirects = [...albanian.renamed, ...english.renamed].filter(([from]) => !taken.has(from));
writeFileSync(join(dist, '_redirects'), `${redirects.map(([from, to]) => `${from} ${to} 301`).join('\n')}\n`);

console.log(`Wrote ${albanian.pages.length + english.pages.length} pages, the sitemap and ${redirects.length} redirects.`);
