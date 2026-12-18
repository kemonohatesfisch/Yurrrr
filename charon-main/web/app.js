const $ = (id) => document.getElementById(id);
const form = $('launch-form');
const placeInput = $('place-id');
const card = $('game-card');
const message = $('form-message');

function extractPlaceId(value) {
  const trimmed = value.trim();
  const fromUrl = trimmed.match(/roblox\.com\/games\/(\d+)/i);
  const raw = fromUrl ? fromUrl[1] : trimmed;
  return /^\d+$/.test(raw) ? raw : null;
}

async function prepareGame(placeId) {
  const officialUrl = `https://www.roblox.com/games/${encodeURIComponent(placeId)}/`;
  $('game-link').href = officialUrl;
  $('game-name').textContent = `Experience ${placeId}`;
  $('game-description').textContent = 'Experience details could not be loaded. You can still open the official Roblox page.';
  $('game-art').style.backgroundImage = '';
  card.classList.remove('hidden');
  message.textContent = 'Looking up experience details…';

  try {
    const response = await fetch(`https://games.roblox.com/v1/games/multiget-place-details?placeIds=${encodeURIComponent(placeId)}`, { mode: 'cors', credentials: 'omit' });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    const game = Array.isArray(data) ? data[0] : data?.data?.[0];
    if (game) {
      $('game-name').textContent = game.name || `Experience ${placeId}`;
      $('game-description').textContent = game.description || 'Open the official Roblox page to play.';
      if (game.thumbnailUrl) $('game-art').style.backgroundImage = `url("${game.thumbnailUrl}")`;
      $('game-art').querySelector('span').textContent = '';
    }
  } catch (_) {
    // Metadata is optional; official launch link remains available.
  }
  message.textContent = 'Ready. Gameplay opens on Roblox’s official website.';
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const id = extractPlaceId(placeInput.value);
  if (!id) { message.textContent = 'Enter a numeric place ID or a valid Roblox game URL.'; return; }
  placeInput.value = id;
  const url = new URL(location.href);
  url.searchParams.set('placeId', id);
  history.replaceState({}, '', url);
  prepareGame(id);
});

// Cookie verification through a Worker controlled by the user. The cookie is
// held only in this page's memory, sent to the configured Worker over HTTPS,
// and cleared from the input after the request. It is never persisted here.
let verifiedRobloxUser = null;
const workerUrlInput = $('worker-url');
const cookieInput = $('roblox-cookie');
const cookieStatus = $('cookie-status');
const cookieLogin = $('cookie-login');
const cookieLogout = $('cookie-logout');

cookieLogin.addEventListener('click', async () => {
  const workerUrl = workerUrlInput.value.trim().replace(/\/$/, '');
  const cookie = cookieInput.value.trim();
  if (!/^https:\/\//i.test(workerUrl)) {
    cookieStatus.textContent = 'Enter your HTTPS Worker URL first.';
    return;
  }
  if (!cookie || /[\r\n]/.test(cookie)) {
    cookieStatus.textContent = 'Paste the cookie value only. Do not include a Cookie header or line breaks.';
    return;
  }
  cookieLogin.disabled = true;
  cookieStatus.textContent = 'Verifying with your Worker…';
  try {
    const response = await fetch(`${workerUrl}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cookie })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || !result.authenticated) {
      throw new Error(result.error || `Verification failed (HTTP ${response.status}).`);
    }
    verifiedRobloxUser = result.user;
    cookieStatus.textContent = `Verified as ${result.user.name} (${result.user.displayName || result.user.name}).`;
    cookieLogout.hidden = false;
  } catch (error) {
    verifiedRobloxUser = null;
    cookieStatus.textContent = error.message || 'Could not verify session. Check your Worker URL and configuration.';
  } finally {
    cookieInput.value = '';
    cookieLogin.disabled = false;
  }
});

cookieLogout.addEventListener('click', () => {
  verifiedRobloxUser = null;
  cookieInput.value = '';
  cookieStatus.textContent = 'Disconnected. No cookie is stored by this page.';
  cookieLogout.hidden = true;
});

$('wasm-status').textContent = typeof WebAssembly === 'object' ? 'Available' : 'Unavailable';
$('wasm-status').className = typeof WebAssembly === 'object' ? 'good' : '';
$('gpu-status').textContent = navigator.gpu ? 'Available' : 'Not detected';
$('gpu-status').className = navigator.gpu ? 'good' : '';
$('touch-status').textContent = ('ontouchstart' in window || navigator.maxTouchPoints > 0) ? 'Available' : 'Not detected';
$('touch-status').className = ('ontouchstart' in window || navigator.maxTouchPoints > 0) ? 'good' : '';

const initialId = new URLSearchParams(location.search).get('placeId');
if (initialId && extractPlaceId(initialId)) { placeInput.value = initialId; prepareGame(initialId); }

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
