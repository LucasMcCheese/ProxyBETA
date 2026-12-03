"use strict";

function getCodespacesProxyHost(env = process.env, port = 3000) {
  if (env.CODESPACES !== "true") return null;

  const name = env.CODESPACE_NAME;
  const domain = env.GITHUB_CODESPACES_PORT_FORWARDING_DOMAIN;
  const validDnsName = /^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*$/i;

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535 ||
    !validDnsName.test(name || "") ||
    !validDnsName.test(domain || "")
  ) {
    return null;
  }

  return `${name}-${port}.${domain}`;
}

module.exports = { getCodespacesProxyHost };
