interface Env {
  ASSETS: { fetch: (request: Request) => Promise<Response> };
}

/**
 * Cloudflare serves the site's files and opens its pages without this. It only gets the other requests that match no file.
 * A built file that an update removed must be "not found". Otherwise the browser gets the home page in its place,
 * and keeps it for a year as if it were that file.
 */
export default {
  fetch(request: Request, env: Env): Response | Promise<Response> {
    if (new URL(request.url).pathname.startsWith('/assets/')) {
      return new Response('Not found', {
        status: 404,
        headers: { 'Cache-Control': 'no-store', 'Content-Type': 'text/plain', 'X-Content-Type-Options': 'nosniff' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
