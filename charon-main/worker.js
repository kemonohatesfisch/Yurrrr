// Charon Web Roblox session verifier.
// Deploy this Worker to an account you control. It does not store or log cookies.
// Set the ALLOWED_ORIGIN environment variable to the exact HTTPS origin hosting Charon.

function corsHeaders(origin, allowedOrigin) {
  const headers = new Headers({
    'Vary': 'Origin',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store'
  });
  if (origin && origin === allowedOrigin) headers.set('Access-Control-Allow-Origin', origin);
  return headers;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = env.ALLOWED_ORIGIN || '';
    const headers = corsHeaders(origin, allowedOrigin);

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin || origin !== allowedOrigin) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers });
    }
    const url = new URL(request.url);
    if (url.pathname !== '/verify' || request.method !== 'POST') {
      return Response.json({ error: 'Not found' }, { status: 404, headers });
    }
    if (!allowedOrigin || origin !== allowedOrigin) {
      return Response.json({ error: 'This Charon origin is not allowed by the Worker.' }, { status: 403, headers });
    }

    let body;
    try { body = await request.json(); }
    catch { return Response.json({ error: 'Invalid JSON body.' }, { status: 400, headers }); }

    const cookie = typeof body.cookie === 'string' ? body.cookie.trim() : '';
    if (!cookie || cookie.length > 8192 || /[\r\n;]/.test(cookie)) {
      return Response.json({ error: 'Invalid cookie value.' }, { status: 400, headers });
    }

    try {
      const upstream = await fetch('https://users.roblox.com/v1/users/authenticated', {
        method: 'GET',
        headers: {
          'Cookie': `.ROBLOSECURITY=${cookie}`,
          'Accept': 'application/json'
        },
        redirect: 'manual'
      });
      if (!upstream.ok) {
        return Response.json({ authenticated: false, error: 'Roblox rejected the session. It may be expired or invalid.' }, { status: 401, headers });
      }
      const profile = await upstream.json();
      if (!profile || !profile.id || !profile.name) {
        return Response.json({ authenticated: false, error: 'Roblox did not return an authenticated profile.' }, { status: 502, headers });
      }
      // Never return the cookie, upstream headers, or any session material.
      return Response.json({
        authenticated: true,
        user: { id: profile.id, name: profile.name, displayName: profile.displayName || profile.name }
      }, { status: 200, headers });
    } catch {
      return Response.json({ authenticated: false, error: 'Could not reach Roblox account verification.' }, { status: 502, headers });
    }
  }
};
