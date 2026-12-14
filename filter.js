const root = document.documentElement;
const initialPath = location.pathname;
let settings = {};

function listFor(path) {
  if (path === '/') return 'home';
  if (path === '/results') return 'search';
  if (path === '/watch' || path.startsWith('/live/')) return 'related';
  return 'other';
}

function update() {
  root.toggleAttribute('data-sc-list', !!settings[listFor(location.pathname)]);
  root.toggleAttribute('data-sc-sidebar', !!settings.sidebar);
}

// Only check the initial document, never in-page navigation or settings changes.
function openedDirectly() {
  if (!/^\/shorts(?:\/|$)/.test(initialPath)) return false;
  const navigationType = performance.getEntriesByType('navigation')[0]?.type;
  if (navigationType === 'back_forward') return false;
  if (navigationType === 'reload') return true;

  // A new tab can have a YouTube referrer but no previous entry in that tab.
  const previous = window.navigation?.activation?.from;
  return !previous || !document.referrer.startsWith(location.origin + '/');
}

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
  update();
  if (settings.redirect === true && location.pathname === initialPath && openedDirectly()) {
    location.replace('/');
  }
}
loadSettings();
