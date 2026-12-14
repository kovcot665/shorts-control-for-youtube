const root = document.documentElement;
const isShort = path => /^\/shorts(?:\/|$)/.test(path);
const sidebar = 'ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer';
const shortCard = 'ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2, yt-shorts-lockup-view-model';
const transitionKey = 'shorts-control:transition';
let settings = {};
let ready = false;
let previousPath = location.pathname;
let source = initialSource();
let pending;

function listFor(path) {
  if (path === '/') return 'home';
  if (path === '/results') return 'search';
  if (path === '/watch' || path.startsWith('/live/')) return 'related';
  return 'other';
}

// Only carry a click across a full page load in the same tab. Never store URLs.
function initialSource() {
  const activation = window.navigation?.activation;
  if (!activation?.from || !isShort(location.pathname)) return 'direct';
  try {
    const transition = sessionStorage.getItem(transitionKey);
    sessionStorage.removeItem(transitionKey);
    if (!transition || activation.navigationType === 'reload') return 'direct';
    const [entryId, origin] = transition.split(':');
    if (entryId !== activation.from.id) return 'direct';
    if (origin === 'sidebar') return 'sidebar';
    if (origin === 'list') {
      return listFor(new URL(activation.from.url).pathname);
    }
  } catch {
    // Storage may be disabled by the browser.
  }
  return 'direct';
}

function matchesClick(path) {
  if (!pending || !isShort(path)) return false;
  // A generic Shorts link can resolve to any video in the player.
  if (!pending.path || pending.path === '/shorts' || pending.path === '/shorts/') return true;
  return pending.path === path;
}

// Keep the originating permission while scrolling through the Shorts player.
function update() {
  const path = location.pathname;
  if (path !== previousPath) {
    if (isShort(path) && !isShort(previousPath)) {
      source = matchesClick(path) ? pending.source : 'direct';
    }
    previousPath = path;
    pending = undefined;
  }
  root.toggleAttribute('data-sc-list', !!settings[listFor(path)]);
  root.toggleAttribute('data-sc-sidebar', !!settings.sidebar);
  const blocked = isShort(path) && !settings[source];
  root.toggleAttribute('data-sc-blocked', blocked);
  if (blocked && ready) {
    document.querySelectorAll('video').forEach(video => video.pause());
    location.replace('/');
  }
}

document.addEventListener('click', event => {
  pending = undefined;
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  const guide = event.target.closest(sidebar);
  const link = event.target.closest('a[href]') || guide?.querySelector('a[href]');
  if (link?.target === '_blank') return;
  const shortsGuide = guide?.querySelector('a[title="Shorts"], a[title="ショート"]');
  if (!shortsGuide && !event.target.closest(shortCard) && !isShort(link?.pathname)) return;
  pending = {
    source: guide ? 'sidebar' : listFor(location.pathname),
    path: isShort(link?.pathname) ? link.pathname : undefined
  };
}, true);

window.navigation?.addEventListener('navigate', event => {
  if (!pending || event.destination.sameDocument) return;
  const destination = new URL(event.destination.url);
  if (destination.origin !== location.origin || !matchesClick(destination.pathname)) return;
  const origin = pending.source === 'sidebar' ? 'sidebar' : 'list';
  try {
    sessionStorage.setItem(transitionKey, navigation.currentEntry.id + ':' + origin);
  } catch {
    // A full page load will use the direct URL setting.
  }
});

document.addEventListener('play', event => {
  if (root.hasAttribute('data-sc-blocked')) event.target.pause();
}, true);

window.navigation?.addEventListener('currententrychange', update);
window.addEventListener('popstate', update);
document.addEventListener('yt-navigate-finish', update);
update();

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const [key, change] of Object.entries(changes)) {
    settings[key] = change.newValue;
  }
  update();
});

async function loadSettings() {
  try {
    const saved = await chrome.storage.local.get();
    // Changes received while the read was pending take precedence.
    settings = { ...saved, ...settings };
  } catch {
    // Keep the defaults and continue receiving changes from the settings page.
  }
  ready = true;
  update();
}
loadSettings();
