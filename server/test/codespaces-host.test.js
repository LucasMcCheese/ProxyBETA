"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeCodespacesHost } = require("../codespaces-host");

test("uses the trusted forwarded hostname for Codespaces proxy redirects", () => {
  const request = {
    headers: { host: "localhost:3000" },
    hostname: "symmetrical-chainsaw.app.github.dev",
    get: (name) => name === "x-forwarded-host" ? "symmetrical-chainsaw.app.github.dev" : undefined,
  };

  normalizeCodespacesHost(request, true);

  assert.equal(request.headers.host, "symmetrical-chainsaw.app.github.dev");
});

test("preserves the original host outside Codespaces or without a forwarded host", () => {
  const request = {
    headers: { host: "localhost:3000" },
    hostname: "localhost",
    get: () => undefined,
  };

  normalizeCodespacesHost(request, false);
  normalizeCodespacesHost(request, true);

  assert.equal(request.headers.host, "localhost:3000");
});
