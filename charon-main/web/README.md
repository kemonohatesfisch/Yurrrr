# Charon Web (cookie verification build)

This is a browser launcher shell plus an optional Roblox session identity check. It is **not** a port of the native Charon game runtime. Gameplay still opens through Roblox's official website.

## Cookie sign-in setup

The browser cannot set Roblox's `.ROBLOSECURITY` cookie on `roblox.com` or read Roblox cookies from another origin. This build therefore uses a small Cloudflare Worker that you deploy and control. The Worker forwards the cookie to Roblox's authenticated-user endpoint and returns only the account profile.

1. Deploy `worker.js` from the repository root as a Cloudflare Worker.
2. In the Worker settings, add the environment variable `ALLOWED_ORIGIN` with the exact origin serving this site, for example `https://charon.example.com` (no trailing slash or path).
3. Serve the contents of `web/` over HTTPS (Cloudflare Pages is suitable).
4. In Charon, enter your Worker URL and paste the `.ROBLOSECURITY` **value only** (not the cookie name, not your Roblox password).
5. Press **Verify Roblox session**. The cookie input is cleared after the request.

## Security notes

- A Roblox security cookie is a bearer credential: anyone who obtains it may be able to access your account. Never share it or paste it into a Worker you do not control.
- This page does not save the cookie in localStorage, sessionStorage, IndexedDB, or a cookie jar. It clears the input after verification.
- The Worker does not persist or return the cookie. It sends the credential to Roblox over HTTPS and returns only the authenticated profile. Do not add request-body logging or analytics to the Worker.
- Use a private Worker you control and delete/revoke the Roblox session if you think the cookie was exposed.
- This verifies account identity only. It does **not** transfer the Roblox session into Safari, set Roblox's first-party browser cookie, or create a game-session token for Charon's custom client. Roblox's browser cookie isolation prevents a static page on another origin from doing that.

## Hosting

Upload the contents of `web/` to Cloudflare Pages. Deploy `worker.js` separately as a Worker, then set `ALLOWED_ORIGIN` to the Pages site's exact origin.
