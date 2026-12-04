# Changelog

![Latest Version](https://img.shields.io/badge/latest-v1.1.0-8299ff?style=flat-square)

All notable changes to **VELO** are documented here.

> [!TIP]
> **What's new:** VELO now has tab cloaking and ad blocker switches in the home page, allowing the user to go full incognito using our proxy.

---
## v1.1.5 — December 4, 2026

> [!TIP]
> **What's new:** ProxyBETA is now **VELO**—featuring a full Tab Disguise (Cloak Mode) system and a fix for DuckDuckGo's blank search bug.

### Added
- **CSP-Safe Inline Favicons:** Implemented inline SVG Data URIs and a `MutationObserver` in `server/navigation-guard.js` so tab disguises stay locked even on sites with strict Content Security Policies.
- **Open-Source License:** Added an official `AGPL-3.0` `LICENSE` file to the repository.

### Changed
- **Project Rebrand:** Renamed the project and repository from `ProxyBETA` to **VELO**.
- **Search UI Restored:** Kept standard dark-mode `duckduckgo.com` as the search fallback instead of `html.duckduckgo.com`.

### Fixed
- **DuckDuckGo Blank Search Results (`serp_hidden`):** Fixed `unblocker` dropping trailing query parameters on `307` `__proxy_cookies_to` redirects, restoring search results for queries with Wikipedia disambiguations/parentheses (such as `scratch`, `Python`, and `Java`).

---

## v1.1.0 — December 3, 2026 *(Major Update)*

### Added
- **Built-in Ad & Tracker Blocker:** Added `server/adblock.js` with an **ON/OFF** toggle switch right on the launcher homepage.
- **Live Server Health Checker:** Added a real-time `/healthz` status indicator and refresh button on the launcher.
- **Custom Dark-Mode Status & Error Pages:** Replaced plain-text responses with styled VELO cards for `/healthz`, `/`, `401`, `403`, `404`, and `502`, including a live **Ads Blocked** counter.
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
- **Initial Public Release:** Launched **VELO** with a static GitHub Pages frontend (`index.html`) and an Express + `unblocker` backend (`server/server.js`).
- **Smart Launcher:** Supports direct website URLs and automatic DuckDuckGo search fallback.
- **Core Backend & WebSockets:** Added `/healthz` endpoint, HTTP Basic authentication, and WebSocket (`upgrade`) proxying.
- **SSRF & Privacy Protections:** Added `server/security.js` to block private/special-use IP ranges, restrict traffic to HTTP/HTTPS on ports `80`/`443`, and strip client-IP forwarding headers.
- **Navigation Guard & Tests:** Included `server/navigation-guard.js` for link/form interception and a backend unit test suite (`server/test/`).
- **Multi-Platform Deployment:** Shipped configs for **GitHub Codespaces** (`.devcontainer`), **Azure App Service** (GitHub Actions), and self-hosted **Linux VPS** (`docker-compose.yml` + `Caddyfile` with automatic HTTPS).
- **Documentation:** Published `README.md` with setup guides and transparent privacy/security notes.
