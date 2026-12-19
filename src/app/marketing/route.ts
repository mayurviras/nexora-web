import { after, userAgent, type NextRequest } from "next/server";
import { PLAY_STORE_URL } from "@/lib/config";
import { detectPlatform, isCampaignId, trackMarketingClick } from "@/services/marketing";

export const dynamic = "force-dynamic";

// Link preview fetchers that Next's own isBot list misses. "Cubot" is an Android phone brand.
const OTHER_BOTS = /(?<!cu)bot\b|crawler|spider/i;

function clientIp(request: NextRequest): string {
  return (
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",")[0].trim() ||
    "unknown"
  );
}

/** Ad / influencer link: /marketing?id=<campaign>. Android goes to the Play Store, everyone else to the web app. */
export function GET(request: NextRequest) {
  const { ua, isBot } = userAgent(request);
  const platform = detectPlatform(ua);
  const id = request.nextUrl.searchParams.get("id");

  if (request.method === "GET" && isCampaignId(id) && !isBot && !OTHER_BOTS.test(ua)) {
    const ip = clientIp(request);
    // Runs after the redirect is sent, so tracking never slows down or breaks the link.
    after(() => trackMarketingClick(id, platform, ip));
  }

  return new Response(null, {
    status: 302,
    headers: {
      // Relative on purpose: behind Railway's proxy request.url is not the public domain.
      Location: platform === "android" ? PLAY_STORE_URL : "/discover",
      // A cached redirect would hide repeat clicks and could send the wrong device to the wrong place.
      "Cache-Control": "no-store",
    },
  });
}
