"use strict";

const { Transform } = require("node:stream");
const Unblocker = require("unblocker");

const CLOAK_PRESETS = {
  classroom: {
    title: "Classes",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Crect width='48' height='48' rx='10' fill='%23137333'/%3E%3Crect x='8' y='10' width='32' height='24' rx='3' fill='%23f9ab00'/%3E%3Crect x='11' y='13' width='26' height='18' rx='2' fill='%230d652d'/%3E%3Ccircle cx='24' cy='20' r='3.5' fill='%23fff'/%3E%3Cpath d='M16 30c0-3 3.5-5 8-5s8 2 8 5' stroke='%23fff' stroke-width='2' fill='none'/%3E%3C/svg%3E",
  },
  drive: {
    title: "My Drive - Google Drive",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Cpath fill='%23FFC107' d='M17 6l14 24H17z'/%3E%3Cpath fill='%234CAF50' d='M31 30l-7 12H10z'/%3E%3Cpath fill='%232196F3' d='M17 6h14l10 18H27z'/%3E%3C/svg%3E",
  },
  canvas: {
    title: "Dashboard",
    icon: "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 48 48'%3E%3Ccircle cx='24' cy='24' r='20' fill='%23E02424'/%3E%3Ccircle cx='24' cy='24' r='7' fill='%23FFF'/%3E%3C/svg%3E",
  },
};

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
  const presets = ${JSON.stringify(CLOAK_PRESETS)};

  function getCookie(name) {
    const match = document.cookie.match(new RegExp("(?:^|; )" + name + "=([^;]*)"));
    return match ? decodeURIComponent(match[1]) : null;
  }

  const cloakKey = getCookie("proxy_cloak");
  const cloak = cloakKey && presets[cloakKey] ? presets[cloakKey] : null;

  if (cloak) {
    function applyCloak() {
      if (document.title !== cloak.title) {
        document.title = cloak.title;
      }

      // Remove existing site favicons so Chrome doesn't prioritize them
      const existingIcons = document.querySelectorAll('link[rel*="icon"]');
      let isAlreadySet = false;
      existingIcons.forEach((el) => {
        if (el.getAttribute("href") === cloak.icon) {
          isAlreadySet = true;
        } else {
          el.remove();
        }
      });

      // Force Chrome to redraw the tab icon
      if (!isAlreadySet && document.head) {
        const link = document.createElement("link");
        link.rel = "icon";
        link.type = "image/svg+xml";
        link.href = cloak.icon;
        document.head.appendChild(link);
      }
    }

    applyCloak();
    document.addEventListener("DOMContentLoaded", applyCloak);

    const observer = new MutationObserver(() => applyCloak());
    observer.observe(document.head || document.documentElement, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  }

  function currentTargetUrl() {
    if (!location.pathname.startsWith(prefix)) return null;

    try {
      return new URL(location.pathname.slice(prefix.length) + location.search);
    } catch {
      return null;
    }
  }

  function proxyPath(href) {
    if (!href || href.startsWith(prefix)) return href;

    try {
      const currentTarget = currentTargetUrl();
      if (!currentTarget) return href;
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

  function rewriteFormAction(form, attribute) {
    const action = form.getAttribute(attribute);
    const currentTarget = currentTargetUrl();
    const proxied = proxyPath(action || (currentTarget && currentTarget.href));
    if (proxied) form.setAttribute(attribute, proxied);
  }

  document.addEventListener("submit", (event) => {
    const form = event.target;
    if (!form || !form.getAttribute) return;

    rewriteFormAction(form, "action");

    const submitter = event.submitter;
    if (submitter && submitter.getAttribute && submitter.getAttribute("formaction") !== null) {
      rewriteFormAction(submitter, "formaction");
    }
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
        this.push(pending);
        callback();
      },
    }));
  };
}

module.exports = {
  createNavigationGuard,
  toProxyPath,
};
