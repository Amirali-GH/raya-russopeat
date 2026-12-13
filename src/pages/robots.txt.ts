import type { APIRoute } from "astro";

export const prerender = true;

export const GET: APIRoute = ({ site }) => {
  const sitemap = new URL("sitemap-index.xml", site ?? "https://rusopeat.example").href;
  const body = `User-agent: *\nAllow: /\nDisallow: /sabad\nDisallow: /pardakht\nDisallow: /api/\nSitemap: ${sitemap}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
};
