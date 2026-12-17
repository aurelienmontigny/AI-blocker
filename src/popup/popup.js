(async () => {
  const { api, SUPPORT_URL, CATEGORIES, getSettings, saveSettings, hostInList, cleanHost } = globalThis.AIB;
  const $ = (id) => document.getElementById(id);
  let settings = await getSettings();

  const [tab] = await api.tabs.query({ active: true, currentWindow: true });
  const host = /^https?:/.test(tab?.url || '') ? cleanHost(tab.url) : '';

  function render() {
    document.body.classList.toggle('off', !settings.enabled);
    $('enabled').checked = settings.enabled;
    $('host').textContent = host;
    $('allow').textContent = hostInList(host, settings.allowlist) ? 'Block again' : 'Allow this site';
    for (const input of document.querySelectorAll('#categories input')) {
      input.checked = settings.categories[input.dataset.category];
    }
  }

  for (const [key, label] of Object.entries(CATEGORIES)) {
    const li = document.createElement('li');
    const wrap = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.dataset.category = key;
    input.addEventListener('change', async () => {
      settings.categories[key] = input.checked;
      await saveSettings({ categories: settings.categories });
    });
    wrap.append(input, label);
    li.append(wrap);
    $('categories').append(li);
  }

  $('enabled').addEventListener('change', async (e) => {
    settings.enabled = e.target.checked;
    await saveSettings({ enabled: settings.enabled });
    render();
  });

  $('allow').addEventListener('click', async () => {
    settings.allowlist = hostInList(host, settings.allowlist)
      ? settings.allowlist.filter((h) => h !== host)
      : [...settings.allowlist, host];
    await saveSettings({ allowlist: settings.allowlist });
    render();
  });

  $('support').href = SUPPORT_URL;

  $('options').addEventListener('click', (e) => {
    e.preventDefault();
    api.runtime.openOptionsPage();
  });

  render();
})();
