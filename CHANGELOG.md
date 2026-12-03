# Changelog

All notable changes to this project will be documented in this file.

---------------------------------------------------------------------------

## 1.1.0 - December 3rd, 2026 (MAJOR UPDATE)
### Added
- Built-in ad & tracker blocker (`server/adblock.js`) with an ON/OFF toggle switch on the launcher homepage.
- Live `/healthz` server status indicator and refresh button on the launcher.
- Custom dark-mode status and error pages for `/healthz`, `/`, `401`, `403`, `404`, and `502`, including a live `Ads Blocked` counter.
- Homepage quick links (Claude, Amazon, eBay, and Wikipedia) and an "Open in GitHub Codespaces" badge in `README.md`.

### Changed
- Removed the extra HTTP Basic password requirement when running inside GitHub Codespaces (access is protected by GitHub private port sign-in).
- Updated `pagesOrigin` CORS default to `https://lucasmccheese.github.io`.
- Switched GitHub Pages deployment source to GitHub Actions to eliminate duplicate build failures.

### Fixed
- Patched upstream `Set-Cookie` serialization and added global async error guards so heavy sites like CNN no longer crash the server.
- Added fallback recovery for root-relative JavaScript navigations (such as secondary DuckDuckGo searches) so browsing stays inside `/proxy/` without returning to the homepage.
- Fixed Codespaces `host` resolution (`CODESPACE_NAME` + forwarding domain) and improved handling for complex sites that fail to render through HTML rewriting.

---------------------------------------------------------------------------

## 1.0.0 - December 1st, 2026
### Added
- **Initial public release** of ProxyBETA.
- Static GitHub Pages launcher (`index.html`) supporting direct website URLs and automatic DuckDuckGo search fallback.
- Express + `unblocker` proxy backend (`server/server.js`) with `/healthz` endpoint, HTTP Basic authentication, and WebSocket support.
- Security & SSRF defenses (`server/security.js`) blocking private/special-use IPs, restricting traffic to HTTP/HT
