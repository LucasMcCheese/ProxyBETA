"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getCodespacesProxyHost } = require("../codespaces-host");

test("builds the forwarded hostname used by Unblocker for Codespaces redirects", () => {
  assert.equal(
    getCodespacesProxyHost({
      CODESPACES: "true",
      CODESPACE_NAME: "symmetrical-chainsaw-jjpvq6jgppvh5qxw",
      GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: "app.github.dev",
    }, 3000),
    "symmetrical-chainsaw-jjpvq6jgppvh5qxw-3000.app.github.dev",
  );
});

test("leaves Unblocker host detection unchanged outside Codespaces or with invalid configuration", () => {
  assert.equal(getCodespacesProxyHost({}, 3000), null);
  assert.equal(getCodespacesProxyHost({
    CODESPACES: "true",
    CODESPACE_NAME: "codespace",
    GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: "example.com/path",
  }, 3000), null);
  assert.equal(getCodespacesProxyHost({
    CODESPACES: "true",
    CODESPACE_NAME: "codespace",
    GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN: "app.github.dev",
  }, 0), null);
});
