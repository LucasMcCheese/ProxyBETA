"use strict";

const http = require("node:http");
const https = require("node:https");
const express = require("express");
const Unblocker = require("unblocker");
const { normalizeCodespacesHost } = require("./codespaces-host");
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
const pagesOrigin = process.env.PAGES_ORIGIN || "https://lucasmcheeseschool.github.io";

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
  responseMiddleware: [createNavigationGuard("/proxy/")],
};

const unblocker = new Unblocker(proxyConfig);
const getRealUrl = Unblocker.getRealUrl(proxyConfig);

app.get("/healthz", (req, res) => {
  if (req.get("Origin") === pagesOrigin) {
    res.set("Access-Control-Allow-Origin", pagesOrigin);
    res.vary("Origin");
  }
  res.status(200).type("text").send("ok");
});
app.use(authenticate);
app.get("/", (_req, res) => {
  res.status(200).type("text").send("Use the ProxyBETA GitHub Pages launcher to browse.");
});
app.use((req, _res, next) => {
  normalizeCodespacesHost(req);
  next();
});
app.use(unblocker);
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
