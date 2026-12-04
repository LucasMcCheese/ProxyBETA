# Changelog

![Latest Version](https://img.shields.io/badge/latest-v1.1.0-8299ff?style=flat-square)

All notable changes to **ProxyBETA** are documented here.

---

## v1.1.0 — December 3, 2026 *(Major Update)*

> [!TIP]
> **What's new:** ProxyBETA now supports continuous multi-search browsing, includes a built-in toggleable ad & tracker blocker, displays custom dark-mode status/error pages, and stays online on heavy sites like CNN.

### Added
- **Built-in Ad & Tracker Blocker:** Added `server/adblock.js` with an **ON/OFF** toggle switch right on the launcher homepage.
- **Live Server Health Checker:** Added a real-time `/healthz` status indicator and refresh button on the launcher.
- **Custom Dark-Mode Status & Error Pages:** Replaced plain-text responses with styled ProxyBETA cards for `/healthz`, `/`, `401`, `403`, `404`, and `502`, including a live **Ads Blocked** counter.
- **Quick Links & Codespaces Badge:** Added homepage quick links (**Claude**, **Amazon**, **eBay**, and **Wikipedia**) plus an **Open in GitHub Codespaces** button in `README.md`.
- **Tab cloaking** Added a switch in the home menu that allows the user to cloak the tabs they visit, will be improved in the future.

### Changed
- **Passwordless Codespaces Mode:** Removed the extra HTTP Basic password requirement inside GitHub Codespaces (access remains protected by GitHub's private port sign-in).
- **Launcher CORS Origin:** Updated the default `pagesOrigin` to `https://lucasmccheese.github.io`.
- **Pages Deployment Pipeline:** Switched GitHub Pages source to **GitHub Actions** to eliminate duplicate build collisions.

### Fixed
- **Upstream Cookie & Stream Crashes:** Patched `Set-Cookie` serialization and added global async error guards so heavy sites like CNN no longer crash the server.
- **Escaped Search Recovery:** Added root-relative navigation recovery so JavaScript-driven searches (like secondary DuckDuckGo queries) stay inside `/proxy/` instead of bouncing back to the root page.
- **Codespaces Host Resolution:** Fixed `host` mapping using `CODESPACE_NAME` + forwarding domain and improved stability for complex pages.

---

## v1.0.0 — December 1, 2026 *(Initial Release)*

### Added
- **Initial Public Release:** Launched **ProxyBETA** with a static GitHub Pages frontend (`index.html`) and an Express + `unblocker` backend (`server/server.js`).
- **Smart Launcher:** Supports direct website URLs and automatic DuckDuckGo search fallback.
- **Core Backend & WebSockets:** Added `/healthz` endpoint, HTTP Basic authentication, and WebSocket (`upgrade`) proxying.
- **SSRF & Privacy Protections:** Added `server/security.js` to block private/special-use IP ranges, restrict traffic to HTTP/HTTPS on ports `80`/`443`, and strip client-IP forwarding headers.
- **Navigation Guard & Tests:** Included `server/navigation-guard.js` for link/form interception and a backend unit test suite (`server/test/`).
- **Multi-Platform Deployment:** Shipped configs for **GitHub Codespaces** (`.devcontainer`), **Azure App Service** (GitHub Actions), and self-hosted **Linux VPS** (`docker-compose.yml` + `Caddyfile` with automatic HTTPS).
- **Documentation:** Published `README.md` with setup guides and transparent privacy/security notes.
