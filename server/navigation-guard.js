"use strict";

const { Transform } = require("node:stream");
const Unblocker = require("unblocker");

function toProxyPath(href, currentTargetUrl, prefix = "/proxy/") {
  if (typeof href !== "string" || !href.trim()) return null;
  if (href.startsWith(prefix)) return href;

  try {
    const target = new URL(href, currentTargetUrl);
    if (!["http:", "https:"].includes(target.protocol) || target.username || target.password) {
      return null;
    }

    return `${prefix}${target.href}`;
  } catch {
    return null;
  }
}

function createGuardScript(prefix) {
  return `<script>(() => {
  const prefix = ${JSON.stringify(prefix)};

  function proxyPath(href) {
    if (!href || href.startsWith(prefix)) return href;

    try {
      const currentTarget = location.pathname.startsWith(prefix)
        ? location.pathname.slice(prefix.length) + location.search
        : "";
      const target = new URL(href, currentTarget);
      if (target.protocol !== "http:" && target.protocol !== "https:") return href;
      if (target.username || target.password) return href;
      return prefix + target.href;
    } catch {
      return href;
    }
  }

  document.addEventListener("click", (event) => {
    const link = event.target && event.target.closest
      ? event.target.closest("a[href], area[href]")
      : null;
    if (!link) return;

    const href = link.getAttribute("href");
    const proxied = proxyPath(href);
    if (proxied) link.setAttribute("href", proxied);
  }, true);

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!form || !form.getAttribute) return;

    const action = form.getAttribute("action") || location.pathname.slice(prefix.length) + location.search;
    const proxied = proxyPath(action);
    if (proxied) form.setAttribute("action", proxied);
  }, true);
})();</script>`;
}

function createNavigationGuard(prefix = "/proxy/") {
  const script = createGuardScript(prefix);
  const htmlTypes = new Set(Unblocker.contentTypes.html);

  return function injectNavigationGuard(data) {
    if (!htmlTypes.has(data.contentType)) return;

    let pending = "";
    let injected = false;

    data.stream = data.stream.pipe(new Transform({
      transform(chunk, encoding, callback) {
        const content = pending + chunk.toString();
        pending = "";

        if (!injected) {
          const headIndex = content.search(/<\/head\s*>/i);
          if (headIndex !== -1) {
            this.push(content.slice(0, headIndex) + script + content.slice(headIndex));
            injected = true;
            callback();
            return;
          }

          const safeLength = Math.max(0, content.length - 16);
          this.push(content.slice(0, safeLength));
          pending = content.slice(safeLength);
          callback();
          return;
        }

        this.push(content);
        callback();
      },
      flush(callback) {
        if (!injected) {
          const bodyIndex = pending.search(/<\/body\s*>/i);
          if (bodyIndex !== -1) {
            this.push(pending.slice(0, bodyIndex) + script + pending.slice(bodyIndex));
          } else {
            this.push(script + pending);
          }
        } else {
          this.push(pending);
        }
        callback();
      },
    }));
  };
}

module.exports = {
  createNavigationGuard,
  toProxyPath,
};
