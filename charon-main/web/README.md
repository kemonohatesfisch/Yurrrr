# Charon Web (initial browser port)

This is a static, mobile-friendly/PWA launcher that can be hosted on GitHub Pages, Cloudflare Pages, or any HTTPS static host.

## Run locally

From this directory:

```sh
python3 -m http.server 8080
```

Open `http://localhost:8080`.

## Deploy

Upload the **contents** of this `web/` directory to the static host's document root. No build step or server runtime is required. HTTPS is recommended; service-worker/PWA installation requires HTTPS (or localhost).

## Scope and important limitation

The desktop Charon project is not a normal web app. It is a native Rust host that reimplements the browser APIs expected by Roblox's Emscripten client, including WebGPU, networking, audio, threading, and filesystem behavior. This first web port supplies the browser UI, PWA shell, place-ID handling, and safe handoff to Roblox's official game page. It does **not** yet embed the native Charon runtime or bypass Roblox's official browser/player checks. The official Roblox page handles authentication and gameplay; this app never asks for a `.ROBLOSECURITY` cookie or password.

The Roblox public metadata and authenticated-user endpoints may deny cross-origin requests depending on browser policy. Metadata is optional; the official game-page link still works.
