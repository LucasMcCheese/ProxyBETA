"use strict";

function normalizeCodespacesHost(request, enabled = process.env.CODESPACES === "true") {
  if (!enabled || !request.get("x-forwarded-host")) return;

  const hostname = request.hostname;
  if (hostname) request.headers.host = hostname;
}

module.exports = { normalizeCodespacesHost };
