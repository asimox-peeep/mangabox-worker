const API = "https://api.mangadex.org";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,HEAD,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Max-Age": "86400",
};

function withCors(response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonError(message, status = 400) {
  return withCors(new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  }));
}

export default {
  async fetch(request) {
    const url = new URL(request.url);

    if (request.method === "OPTIONS") {
      return withCors(new Response(null, { status: 204 }));
    }
    if (request.method !== "GET" && request.method !== "HEAD") {
      return jsonError("Method not allowed", 405);
    }

    // Health check
    if (url.pathname === "/" || url.pathname === "/health") {
      return withCors(new Response(JSON.stringify({
        status: "online",
        service: "MangaBox API Worker",
        upstream: "MangaDex",
      }), {
        headers: { "Content-Type": "application/json; charset=utf-8" },
      }));
    }

    // Only proxy the MangaDex API paths used by MangaBox.
    const allowed =
      url.pathname === "/manga" ||
      /^\/manga\/[0-9a-f-]+$/i.test(url.pathname) ||
      /^\/manga\/[0-9a-f-]+\/feed$/i.test(url.pathname) ||
      /^\/at-home\/server\/[0-9a-f-]+$/i.test(url.pathname) ||
      url.pathname === "/author" ||
      url.pathname === "/statistics/manga";

    if (!allowed) return jsonError("Unknown MangaBox API route", 404);

    const upstream = new URL(API + url.pathname);
    for (const [key, value] of url.searchParams.entries()) {
      upstream.searchParams.append(key, value);
    }

    try {
      const upstreamResponse = await fetch(upstream.toString(), {
        method: request.method,
        headers: {
          "Accept": "application/json",
          "User-Agent": "MangaBox/1.0 (Cloudflare Worker)",
        },
      });

      const headers = new Headers(upstreamResponse.headers);
      headers.set("Cache-Control", "public, max-age=60");
      for (const [key, value] of Object.entries(CORS_HEADERS)) headers.set(key, value);

      return new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers,
      });
    } catch (error) {
      return jsonError("MangaDex upstream request failed: " + (error?.message || "unknown error"), 502);
    }
  },
};
