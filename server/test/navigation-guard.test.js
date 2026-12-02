"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const { createNavigationGuard, toProxyPath } = require("../navigation-guard");

test("routes absolute and relative HTTP links through the proxy", () => {
  const current = "https://duckduckgo.com/search?q=cats";

  assert.equal(
    toProxyPath("https://example.com/page", current),
    "/proxy/https://example.com/page",
  );
  assert.equal(
    toProxyPath("/l/?uddg=example", current),
    "/proxy/https://duckduckgo.com/l/?uddg=example",
  );
  assert.equal(
    toProxyPath("../about", current),
    "/proxy/https://duckduckgo.com/about",
  );
  assert.equal(toProxyPath("mailto:help@example.com", current), null);
});

test("injects the navigation guard into HTML across chunk boundaries", async () => {
  const guard = createNavigationGuard();
  const chunks = ["<html><head><title>Test</title></he", "ad><body>Page</body></html>"];
  const data = {
    contentType: "text/html",
    stream: Readable.from(chunks),
  };

  guard(data);
  const output = await new Promise((resolve, reject) => {
    const parts = [];
    data.stream.on("data", (chunk) => parts.push(chunk));
    data.stream.on("error", reject);
    data.stream.on("end", () => resolve(Buffer.concat(parts).toString()));
  });

  assert.match(output, /<script>\(\(\) =>/);
  assert.ok(output.indexOf("addEventListener(\"click\"") < output.indexOf("</head>"));
  assert.equal((output.match(/<script>\(\(\) =>/g) || []).length, 1);
});

test("leaves non-HTML responses untouched", () => {
  const guard = createNavigationGuard();
  const original = Readable.from(["plain text"]);
  const data = { contentType: "text/plain", stream: original };

  guard(data);

  assert.equal(data.stream, original);
});

test("does not inject into HTML without a closing head tag", async () => {
  const guard = createNavigationGuard();
  const data = {
    contentType: "text/html",
    stream: Readable.from(["<html><body>Unusual page markup</body></html>"]),
  };

  guard(data);
  const output = await new Promise((resolve, reject) => {
    const parts = [];
    data.stream.on("data", (chunk) => parts.push(chunk));
    data.stream.on("error", reject);
    data.stream.on("end", () => resolve(Buffer.concat(parts).toString()));
  });

  assert.equal(output, "<html><body>Unusual page markup</body></html>");
});
