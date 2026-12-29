import { pages } from '../src/i18n/addressWords';

interface Env {
  ASSETS: { fetch: (request: Request | URL) => Promise<Response> };
}

const known = new Set<string>([...Object.keys(pages), ...Object.values(pages), 'admin']);

/** Whether the app has a page there. The public pages are files, so an exercise that comes this far does not exist. */
export function isPage(pathname: string): boolean {
  const [first, second] = pathname.replace(/^\/en(?=\/|$)/, '').split('/').filter(Boolean);
  if (first === 'ushtrimet' || first === 'exercises') return !second;
  return first === undefined || known.has(first);
}

/**
 * Cloudflare serves the site's files without this, also the public pages that the build wrote. It only gets the other requests.
 * A built file that an update removed must be "not found". Otherwise the browser gets a page in its place,
 * and keeps it for a year as if it were that file.
 * The pages for members open with an empty page that the app fills. Search engines must not show those.
 */
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/assets/')) {
      return new Response('Not found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' },
      });
    }
    const app = await env.ASSETS.fetch(new URL('/app', url));
    const headers = new Headers(app.headers);
    headers.set('X-Robots-Tag', 'noindex');
    // The address of the page is not the one of the file, so the browser must not ask whether the file changed.
    headers.delete('ETag');
    return new Response(app.body, { status: isPage(url.pathname) ? 200 : 404, headers });
  },
};
