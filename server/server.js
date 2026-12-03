"use strict";

const http = require("node:http");
const https = require("node:https");
const express = require("express");
const Unblocker = require("unblocker");
const { getCodespacesProxyHost } = require("./codespaces-host");
const { createNavigationGuard } = require("./navigation-guard");
const {
  isAllowedTarget,
  isAuthorized,
  safeLookup,
  stripClientIdentityHeaders,
  usesBasicAuth,
} = require("./security");

const port = Number(process.env.PORT || 3000);
const username = process.env.PROXY_USERNAME;
const password = process.env.PROXY_PASSWORD;
const pagesOrigin = process.env.PAGES_ORIGIN || "https://lucasmccheese.github.io";

if (usesBasicAuth() && (!username || username.includes(":") || !password || password.length < 24)) {
  throw new Error("Set PROXY_USERNAME and a PROXY_PASSWORD of at least 24 characters");
}

const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);

function authenticate(req, res, next) {
  if (!usesBasicAuth() || isAuthorized(req.headers, username, password)) {
    next();
    return;
  }

  res.set("WWW-Authenticate", 'Basic realm="ProxyBETA", charset="UTF-8"');
  res.status(401).type("text").send("Proxy authentication required");
}

const httpAgent = new http.Agent({
  keepAlive: true,
  lookup: safeLookup,
  maxSockets: 64,
});
const httpsAgent = new https.Agent({
  keepAlive: true,
  lookup: safeLookup,
  maxSockets: 64,
});

const proxyConfig = {
  prefix: "/proxy/",
  host: getCodespacesProxyHost(process.env, port),
  httpAgent,
  httpsAgent,
  requestMiddleware: [
    (data) => {
      stripClientIdentityHeaders(data.headers);
      if (!isAllowedTarget(data.url)) {
        data.clientResponse.status(403).type("text").send(
          "This destination is not allowed. The proxy supports public websites over HTTP or HTTPS on standard ports only.",
        );
      }
    },
  ],
  responseMiddleware: [
    createNavigationGuard("/proxy/"),
    (data) => {
      data.headers["referrer-policy"] = "same-origin";
    },
  ],
};

const unblocker = new Unblocker(proxyConfig);
const getRealUrl = Unblocker.getRealUrl(proxyConfig);

function getProxyOriginFromPath(rawPath) {
  if (!rawPath || !rawPath.startsWith(proxyConfig.prefix)) {
    return null;
  }

  let targetUrl;
  try {
    targetUrl = new URL(rawPath.slice(proxyConfig.prefix.length));
  } catch {
    return null;
  }

  if (!isAllowedTarget(targetUrl.href)) {
    return null;
  }

  return targetUrl.origin;
}

function getCookie(req, name) {
  const raw = req.headers.cookie;
  if (!raw) {
    return null;
  }

  for (const part of raw.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) {
      continue;
    }
    if (part.slice(0, eq).trim() === name) {
      try {
        return decodeURIComponent(part.slice(eq + 1).trim());
      } catch {
        return null;
      }
    }
  }

  return null;
}

function getEscapedTargetOrigin(req) {
  const forwardedHost = req.get("x-forwarded-host")?.split(",")[0].trim();
  const expectedHost = proxyConfig.host || forwardedHost || req.get("host");
  const referer = req.get("referer");

  if (referer) {
    try {
      const refererUrl = new URL(referer);
      if (!expectedHost || refererUrl.host === expectedHost) {
        const fromReferer = getProxyOriginFromPath(refererUrl.pathname + refererUrl.search);
        if (fromReferer) {
          return fromReferer;
        }
      }
    } catch {
      // Ignore malformed Referer header
    }
  }

  const fetchSite = req.get("sec-fetch-site");
  if (fetchSite === "same-origin" || (!fetchSite && referer)) {
    const fromCookie = getCookie(req, "proxy_last_origin");
    if (fromCookie && isAllowedTarget(fromCookie)) {
      return new URL(fromCookie).origin;
    }
  }

  return null;
}

function tryRecoverEscapedNavigation(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    return false;
  }

  const targetOrigin = getEscapedTargetOrigin(req);
  if (!targetOrigin) {
    return false;
  }

  let targetUrl;
  try {
    targetUrl = new URL(req.originalUrl, targetOrigin);
  } catch {
    return false;
  }

  if (targetUrl.origin !== targetOrigin || !isAllowedTarget(targetUrl.href)) {
    return false;
  }

  res.redirect(302, `${proxyConfig.prefix}${targetUrl.href}`);
  return true;
}

app.get("/healthz", (req, res) => {
  if (req.get("Origin") === pagesOrigin) {
    res.set("Access-Control-Allow-Origin", pagesOrigin);
    res.vary("Origin");
  }
  res.status(200).type("text").send("ok");
});
app.use(authenticate);
app.get("/", (req, res) => {
  if (req.originalUrl !== "/" && tryRecoverEscapedNavigation(req, res)) {
    return;
  }
  res.status(200).type("text").send("Use the ProxyBETA GitHub Pages launcher to browse.");
});
app.use(proxyConfig.prefix, (req, res, next) => {
  if (req.method === "GET" && req.get("sec-fetch-dest") === "document") {
    const origin = getProxyOriginFromPath(req.originalUrl);
    if (origin) {
      const origWriteHead = res.writeHead.bind(res);
      res.writeHead = (statusCode, statusMessage, headers) => {
        let hdrs = headers;
        if (typeof statusMessage === "object" && statusMessage !== null) {
          hdrs = statusMessage;
        }
        const cookie = `proxy_last_origin=${encodeURIComponent(origin)}; Path=/; HttpOnly; SameSite=Lax`;
        if (hdrs && typeof hdrs === "object") {
          const prev = hdrs["set-cookie"] || hdrs["Set-Cookie"];
          delete hdrs["Set-Cookie"];
          hdrs["set-cookie"] = Array.isArray(prev)
            ? [...prev, cookie]
            : prev
              ? [prev, cookie]
              : [cookie];
        } else {
          res.append("Set-Cookie", cookie);
        }
        return typeof statusMessage === "object" && statusMessage !== null
          ? origWriteHead(statusCode, hdrs)
          : origWriteHead(statusCode, statusMessage, hdrs);
      };
    }
  }
  next();
});
app.use(unblocker);
app.use((req, res, next) => {
  if (req.path !== "/favicon.ico" && tryRecoverEscapedNavigation(req, res)) {
    return;
  }
  next();
});
app.use((_req, res) => res.status(404).type("text").send("Not found"));
app.use((error, _req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  console.error("Proxy request failed:", error.message);
  res.status(502).type("text").send(
    "Proxy could not reach this page. The site may be offline, block proxies, or use features this proxy cannot handle. Check the proxy connection and try another site.",
  );
});

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`ProxyBETA listening on port ${port}`);
});

server.on("upgrade", (req, socket, head) => {
  if (usesBasicAuth() && !isAuthorized(req.headers, username, password)) {
    socket.write(
      'HTTP/1.1 401 Unauthorized\r\nWWW-Authenticate: Basic realm="ProxyBETA"\r\nConnection: close\r\n\r\n',
    );
    socket.destroy();
    return;
  }

  let target;
  try {
    target = getRealUrl(req.url);
  } catch {
    target = null;
  }

  if (!isAllowedTarget(target)) {
    socket.write("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
    socket.destroy();
    return;
  }

  delete req.headers.authorization;
  unblocker.onUpgrade(req, socket, head);
});
