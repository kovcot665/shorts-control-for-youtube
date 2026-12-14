const root = document.documentElement;
const isShort = path => /^\/shorts(?:\/|$)/.test(path);
const sidebar = 'ytd-guide-entry-renderer, ytd-mini-guide-entry-renderer';
let settings;
let previousPath = location.pathname;
let source = 'direct';
let clickedSource;

function listFor(path) {
  if (path === '/') return 'home';
  if (path === '/results') return 'search';
  if (path === '/watch' || path.startsWith('/live/')) return 'related';
  return 'other';
}

// Keep the originating permission while scrolling through the Shorts player.
function update() {
  const path = location.pathname;
  if (isShort(path) && !isShort(previousPath)) {
    source = clickedSource || 'direct';
  }
  previousPath = path;
  clickedSource = undefined;
  root.toggleAttribute('data-sc-list', !!settings?.[listFor(path)]);
  root.toggleAttribute('data-sc-sidebar', !!settings?.sidebar);
  const blocked = isShort(path) && !settings?.[source];
  root.toggleAttribute('data-sc-blocked', blocked);
  if (blocked && settings) {
    document.querySelectorAll('video').forEach(video => video.pause());
    location.replace('/');
  }
}

document.addEventListener('click', event => {
  const guide = event.target.closest(sidebar);
  const link = event.target.closest('a[href]');
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  if (!guide && !event.target.closest("ytm-shorts-lockup-view-model, ytm-shorts-lockup-view-model-v2") &&
      (!link || !isShort(link.pathname))) return;
  clickedSource = guide ? 'sidebar' : listFor(location.pathname);
  setTimeout(() => { clickedSource = undefined; }, 1000);
}, true);

document.addEventListener('play', event => {
  if (root.hasAttribute('data-sc-blocked')) event.target.pause();
}, true);

window.navigation?.addEventListener('currententrychange', update);
window.addEventListener('popstate', update);
document.addEventListener('yt-navigate-finish', update);
update();
chrome.storage.local.get().then(values => {
  settings = values;
  update();
});
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local' || !settings) return;
  for (const [key, change] of Object.entries(changes)) {
    settings[key] = change.newValue;
  }
  update();
});
