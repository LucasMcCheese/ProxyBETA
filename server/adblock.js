"use strict";

const BLOCKED_DOMAINS = new Set([
  // Google & DoubleClick Ads / Analytics
  "doubleclick.net",
  "googlesyndication.com",
  "googleadservices.com",
  "adservice.google.com",
  "google-analytics.com",
  "analytics.google.com",
  "googletagmanager.com",
  "googletagservices.com",
  "ampproject.org",

  // Major Ad Networks
  "amazon-adsystem.com",
  "adnxs.com",
  "criteo.com",
  "criteo.net",
  "rubiconproject.com",
  "pubmatic.com",
  "openx.net",
  "casalemedia.com",
  "adsrvr.org",
  "bidswitch.net",
  "indexww.com",
  "smartadserver.com",
  "media.net",
  "yieldmo.com",
  "triplelift.com",
  "sharethrough.com",
  "33across.com",
  "undertone.com",
  "sovrn.com",
  "teads.tv",
  "spotxchange.com",
  "moatads.com",
  "doubleverify.com",
  "adsafeprotected.com",

  // Native / Pop-up Ad Networks
  "taboola.com",
  "outbrain.com",
  "mgid.com",
  "revcontent.com",
  "zergnet.com",
  "propellerads.com",
  "popads.net",
  "popcash.net",
  "adsterra.com",
  "exoclick.com",
  "juicyads.com",
  "clickadu.com",
  "adcash.com",
  "monetag.com",

  // Trackers, Pixels & Telemetry
  "improving.duckduckgo.com",
  "scorecardresearch.com",
  "quantserve.com",
  "omtrdc.net",
  "demdex.net",
  "krxd.net",
  "bluekai.com",
  "mathtag.com",
  "rlcdn.com",
  "liveramp.com",
  "hotjar.com",
  "mouseflow.com",
  "fullstory.com",
  "clarity.ms",
  "mixpanel.com",
  "amplitude.com",
  "segment.io",
  "segment.com",
  "browser-intake-datadoghq.com",
  "bugsnag.com",
  "nr-data.net",
  "branch.io",
  "appsflyer.com",
  "adjust.com",
  "chartbeat.com",
  "parsely.com",
  "bat.bing.com",
  "ads-twitter.com",
  "analytics.twitter.com",
  "pixel.facebook.com",
  "an.facebook.com",
  "analytics.tiktok.com",
  "ads.linkedin.com",
  "px.ads.linkedin.com",
  "ads.yahoo.com",
  "advertising.com",
]);

// 1x1 transparent GIF so blocked ad images don't show broken-image icons
const TRANSPARENT_GIF = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

let blockedCount = 0;

function isBlockedAdUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return false;
  }

  const parts = parsed.hostname.toLowerCase().split(".");
  for (let i = 0; i < parts.length - 1; i += 1) {
    const candidate = parts.slice(i).join(".");
    if (BLOCKED_DOMAINS.has(candidate)) {
      return true;
    }
  }

  return parsed.pathname.includes("/pagead/js/adsbygoogle.js");
}

function handleAdblockRequest(data) {
  if (!isBlockedAdUrl(data.url)) {
    return false;
  }

  blockedCount += 1;

  const dest = String(data.clientRequest?.headers?.["sec-fetch-dest"] || "");
  const pathname = new URL(data.url).pathname.toLowerCase();

  if (dest === "script" || pathname.endsWith(".js") || pathname.endsWith(".mjs")) {
    data.clientResponse.status(200).type("application/javascript").send("/* blocked by ProxyBETA */");
    return true;
  }

  if (dest === "style" || pathname.endsWith(".css")) {
    data.clientResponse.status(200).type("text/css").send("/* blocked by ProxyBETA */");
    return true;
  }

  if (dest === "image" || /\.(gif|png|jpe?g|webp|svg|ico)$/.test(pathname)) {
    data.clientResponse.status(200).type("image/gif").send(TRANSPARENT_GIF);
    return true;
  }

  data.clientResponse.status(204).end();
  return true;
}

function getAdblockStats() {
  return { blockedCount };
}

module.exports = {
  getAdblockStats,
  handleAdblockRequest,
  isBlockedAdUrl,
};
