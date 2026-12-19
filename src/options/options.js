(async () => {
  const { HOME_URL, SUPPORT_URL, getSettings, saveSettings, cleanHost } = globalThis.AIB;
  const area = document.getElementById('allowlist');
  const status = document.getElementById('status');

  document.getElementById('support').href = SUPPORT_URL;
  document.getElementById('home').href = HOME_URL + 'block';
  area.value = (await getSettings()).allowlist.join('\n');

  document.getElementById('save').addEventListener('click', async () => {
    const allowlist = [...new Set(area.value.split('\n').map(cleanHost).filter(Boolean))];
    await saveSettings({ allowlist });
    area.value = allowlist.join('\n');
    status.textContent = 'Saved';
    setTimeout(() => (status.textContent = ''), 1500);
  });
})();
