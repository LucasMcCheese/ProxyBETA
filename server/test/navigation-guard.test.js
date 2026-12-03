"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { Readable } = require("node:stream");
const { runInNewContext } = require("node:vm");
const { createNavigationGuard, toProxyPath } = require("../navigation-guard");

async function getInjectedScript() {
  const data = {
    contentType: "text/html",
    stream: Readable.from(["<html><head></head><body></body></html>"]),
  };
  createNavigationGuard()(data);

  const output = await new Promise((resolve, reject) => {
    const parts = [];
    data.stream.on("data", (chunk) => parts.push(chunk));
    data.stream.on("error", reject);
    data.stream.on("end", () => resolve(Buffer.concat(parts).toString()));
  });

  return output.match(/<script>([\s\S]*?)<\/script>/)[1];
}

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

test("keeps root-relative form actions and submitter overrides under the proxy path", async () => {
  const listeners = {};
  runInNewContext(await getInjectedScript(), {
    URL,
    document: {
      addEventListener: (type, listener) => {
        listeners[type] = listener;
      },
    },
    location: {
      pathname: "/proxy/https://duckduckgo.com/",
      search: "?q=first",
    },
  });

  const form = {
    action: "/?q=second",
    getAttribute(attribute) {
      return this[attribute];
    },
    setAttribute(attribute, value) {
      this[attribute] = value;
    },
  };
  const submitter = {
    formaction: "/?q=button",
    getAttribute: form.getAttribute,
    setAttribute: form.setAttribute,
  };

  listeners.submit({ target: form, submitter });

  assert.equal(form.action, "/proxy/https://duckduckgo.com/?q=second");
  assert.equal(submitter.formaction, "/proxy/https://duckduckgo.com/?q=button");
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
