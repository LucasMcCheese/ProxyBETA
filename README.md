# ProxyBETA

ProxyBETA has a static GitHub Pages launcher and a separately hosted, authenticated web-proxy backend. The backend fetches and rewrites public websites so their requests come from the server instead of directly from your browser.

## What this does and does not hide

Destination sites see the server's public IP. The server operator and hosting provider can still see the source connection and destination traffic metadata; sites may also identify you through sign-ins, cookies, browser fingerprinting, or browser features that make direct connections. This does not guarantee anonymity. Use a server you control and trust. The proxy requires HTTP Basic authentication, only permits HTTP(S) on ports 80/443, strips common client-IP forwarding headers, and blocks destinations resolving to private or special-use IP addresses.

This is not an open relay. Keep the credentials private and only use the proxy for sites you are authorized to access. Some sites may not work correctly because they use anti-proxy protections, DRM, or login flows that cannot be rewritten.

## Option A: temporary GitHub Codespace

A Codespace can run the backend from a Chromebook without keeping a home computer on. This is for temporary use, not permanent hosting: the Codespace can stop when idle, uses your GitHub Codespaces monthly quota, and websites see a GitHub cloud IP rather than your home IP. Port 3000 is private, so GitHub sign-in protects access; the extra proxy password is disabled only inside Codespaces. Do not make the forwarded port public.

[![Open in GitHub Codespaces](https://github.com/codespaces/badge.svg)](https://codespaces.new/LucasMcCheese/ProxyBETA)

1. In this repository, select **Code → Codespaces → Create codespace on main**. Wait for setup to finish; the included `.devcontainer` installs Node.js 22 and forwards backend port 3000 privately.
2. Open the Codespace terminal. If the server is already running there, click inside that terminal and press **Ctrl+C**. Wait until you see a shell prompt again. Commands typed while `npm start` is running will not run as shell commands.
3. At the shell prompt, paste this whole block and press **Enter**:

   ```sh
   cd /workspaces/ProxyBETA
   git pull
   cd server
   npm start
   ```

   The last command should print `ProxyBETA listening on port 3000`. Leave it running while you browse. If you see `EADDRINUSE`, another server is still running; stop it with **Ctrl+C** before trying again.
4. In the Codespace **Ports** tab, find port `3000` and confirm its visibility is **Private**. Copy its forwarded HTTPS address, ending in `.app.github.dev`.
5. Enter that address in **Your proxy server** on the Pages launcher. Sign in to GitHub if prompted, then enter a destination website or choose a quick link. Quick links and typed searches use the same proxy.
6. If it does not load, make sure the Codespace is running, `npm start` is still active, and port `3000` is **Private**. You can open the proxy address with `/healthz` at the end in a new tab; it should show `ok`. Some sites may block proxies or use features this proxy cannot support.
7. To stop, press **Ctrl+C** in the terminal, then stop the Codespace from its menu. Start the server again with `cd /workspaces/ProxyBETA/server` and `npm start` when you want to use it.

If GitHub says you have reached your included Codespaces quota, stop there; do not add a payment method just to continue.

## Option B: Azure App Service (managed hosting)

This is for the Azure for Students Starter offer, where available. It runs the Node.js backend as a managed web app; it is **not a Linux VPS**. The U.S. Starter offer lists age 13+ and student verification, but offers and terms can change. Check the current offer and have a parent or guardian help review the account and any billing screens. Do not upgrade to a paid plan for this setup.

1. Claim the Azure for Students Starter offer from the official [Azure offer page](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0144p/) using your verified school account.
2. In the Azure portal, create a **Web App** using **Code**, **Node 22 LTS**, and **Linux**. Choose the **Free (F1)** plan only if it is available under your offer. Do not continue if Azure asks you to choose a paid plan or add billing unexpectedly.
3. Give the app a unique name. Its address will be `https://<app-name>.azurewebsites.net`.
4. In the web app's **Settings → Environment variables** (sometimes shown as **Configuration → Application settings**), add `PROXY_USERNAME` and `PROXY_PASSWORD`. Use a username without `:` and a unique password of at least 24 characters. Keep these out of GitHub and never share them in chat.
5. In **Overview**, download the **publish profile**. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret** and add:
   - `AZURE_WEBAPP_NAME`: the app name from step 3.
   - `AZURE_WEBAPP_PUBLISH_PROFILE`: the complete downloaded publish-profile XML. Treat it as a password; never commit or post it.
6. Run **Actions → Deploy private proxy to Azure → Run workflow**. Future changes to `server/` on `main` deploy automatically.
7. In the GitHub Pages launcher, enter `https://<app-name>.azurewebsites.net` as **Your proxy server**. Submit a site address; the browser should ask for the proxy username and password.

Free App Service plans have limits and may sleep or restrict features. The app has an `/healthz` endpoint for checking whether it is running. The App Service's outbound IP addresses can be viewed in its Azure portal properties; sites you visit see an Azure address, not your home address.

## Option C: Linux VPS

A VPS is a separately billed virtual machine and is not included in GitHub Pages. For someone under 18, a parent or guardian should create and manage the hosting account and review its costs. The original Docker setup is in `docker-compose.yml`; it requires a Linux VPS, a domain pointing to its public IP, and inbound TCP ports 80 and 443. Caddy obtains and renews the HTTPS certificate automatically. Follow these steps on the VPS:

1. Get the repository using an authorized, read-only deploy key or another private-repository workflow.
2. Copy `.env.example` to `.env`. Set `PROXY_DOMAIN`, `PROXY_USERNAME`, and a random `PROXY_PASSWORD` of at least 24 characters (for example, generate one with `openssl rand -base64 32`). Never commit `.env`.
3. Start the services with `docker compose up -d --build`.
4. Enter the VPS domain's HTTPS address in the GitHub Pages launcher.

The backend container listens only inside Docker; Caddy is the only service exposed to the internet. Do not publish port 3000 or remove the authentication and destination checks.

## License note

The backend uses the `unblocker` package, which is licensed under AGPL-3.0. If you let other people use the service, comply with its source-sharing terms.




PROOF OF WORKING:
<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/043a29e2-ce16-4f2b-a9a4-f59d8b27d01a" />
<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/1e62a3e6-6285-44f2-872b-ec85c9b7d988" />
<img width="1919" height="1079" alt="image" src="https://github.com/user-attachments/assets/f1d502f1-b119-4a31-8972-bb69ce6122cd" />
