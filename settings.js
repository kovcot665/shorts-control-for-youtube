const button = document.querySelector('button');
if (location.search === '?full') {
  document.body.classList.add('full');
  button.hidden = true;
}
button.onclick = () => chrome.runtime.openOptionsPage();

const switches = document.querySelectorAll('input');
const message = document.querySelector('[role="alert"]');

// Existing location settings store whether to show Shorts. The switches mean hide.
function updateSwitch(input, savedValue) {
  input.checked = input.id === 'redirect' ? savedValue === true : !savedValue;
}

chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  for (const input of switches) {
    if (changes[input.id]) updateSwitch(input, changes[input.id].newValue);
  }
});

async function initialize() {
  const settings = await chrome.storage.local.get();
  for (const input of switches) {
    updateSwitch(input, settings[input.id]);
    input.onchange = async () => {
      message.textContent = '';
      const value = input.id === 'redirect' ? input.checked : !input.checked;
      try {
        await chrome.storage.local.set({ [input.id]: value });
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
