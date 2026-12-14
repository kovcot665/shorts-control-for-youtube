const button = document.querySelector('button');
if (location.search === '?full') {
  document.body.classList.add('full');
  button.hidden = true;
}
button.onclick = () => chrome.runtime.openOptionsPage();

const switches = document.querySelectorAll('input');
const message = document.querySelector('[role="alert"]');
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const input of switches) {
    if (changes[input.id]) input.checked = !!changes[input.id].newValue;
  }
});

async function initialize() {
  const settings = await chrome.storage.local.get();
  for (const input of switches) {
    input.checked = !!settings[input.id];
    input.onchange = async () => {
      message.textContent = '';
      try {
        await chrome.storage.local.set({ [input.id]: input.checked });
      } catch {
        input.checked = !input.checked;
        message.textContent = '設定を保存できませんでした。';
      }
    };
    input.disabled = false;
  }
}
for (const input of switches) input.disabled = true;
initialize().catch(() => {
  message.textContent = '設定を読み込めませんでした。';
});
