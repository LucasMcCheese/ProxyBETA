# ProxyBETA

ProxyBETA has a static GitHub Pages launcher and a separately hosted, authenticated web-proxy backend. The backend fetches and rewrites public websites so their requests come from the VPS instead of directly from your browser.

## What this does and does not hide

Destination sites see the VPS's public IP. The VPS operator and hosting provider can still see the source connection and destination traffic metadata; sites may also identify you through sign-ins, cookies, browser fingerprinting, or browser features that make direct connections. This does not guarantee anonymity. Use a server you control and trust. The proxy requires HTTP Basic authentication, only permits HTTP(S) on ports 80/443, strips common client-IP forwarding headers, and blocks destinations resolving to private or special-use IP addresses.

This is not an open relay. Keep the credentials private and only use the proxy for sites you are authorized to access. Some sites may not work correctly because they use anti-proxy protections, DRM, or login flows that cannot be rewritten.

## Deploy the backend

You need a Linux VPS with a public IP, a DNS name pointing to it, and Docker Compose installed. The VPS must allow inbound TCP ports 80 and 443. The included Caddy container obtains and renews the HTTPS certificate automatically.

1. Get the repository onto the VPS using an authorized, read-only deploy key or another private-repository workflow.
2. In the repository directory, copy `.env.example` to `.env`.
3. Set `PROXY_DOMAIN` to the DNS name pointing to the VPS. Set a unique `PROXY_USERNAME` and a long random `PROXY_PASSWORD` (at least 24 characters). For example, generate a password with `openssl rand -base64 32`. Never commit `.env`.
4. Start the services with `docker compose up -d --build`.
5. In GitHub, open **Settings → Pages** and choose **GitHub Actions** as the source if Pages is not already enabled. Pages availability for this private repository depends on its plan and access settings.
6. Open the Pages launcher and enter the backend's HTTPS address in **Your proxy server**. The first proxied visit prompts for the proxy username and password.

The backend listens only inside Docker; Caddy is the only service exposed to the internet. Do not publish port 3000 or remove the authentication and destination checks.

## License note

The backend uses the `unblocker` package, which is licensed under AGPL-3.0. If you let other people use the service, comply with its source-sharing terms.
