import { getPrisma } from "@/data/db/client";
import { bookingHit, hitsForPath, isBot, optedOut, type Hit } from "@/domain/analytics";
import { routing } from "@/i18n/routing";
import { recordHits } from "@/server/analytics";

export const dynamic = "force-dynamic";

const NO_CONTENT = () => new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });

/**
 * Cookieless counter (F-PLAT-08, ADR-0006). Body: {"p": "/de/entdecken"} for a page view or
 * {"b": "listing-slug"} for a booking-link click. Only daily totals are stored; the request's
 * IP address, cookies and user agent are not. Always answers 204, so it reveals nothing.
 */
export async function POST(request: Request) {
  if (!process.env.DATABASE_URL) return NO_CONTENT();
  if (optedOut(request.headers) || isBot(request.headers.get("user-agent"))) return NO_CONTENT();
  // Same-origin only: a page on another site can't inflate the numbers with a form post.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return NO_CONTENT();

  let body: unknown;
  try {
    const text = await request.text();
    if (text.length > 400) return NO_CONTENT();
    body = JSON.parse(text);
  } catch {
    return NO_CONTENT();
  }
  if (!body || typeof body !== "object") return NO_CONTENT();
  const { p, b } = body as { p?: unknown; b?: unknown };
  const hits: Hit[] = typeof p === "string" ? hitsForPath(p, routing.locales) : bookingHit(b);
  if (hits.length === 0) return NO_CONTENT();

  try {
    await recordHits(getPrisma(), hits);
  } catch (error) {
    console.error("Counting failed", error instanceof Error ? error.message : error);
  }
  return NO_CONTENT();
}
