document.getElementById('back').addEventListener('click', () => history.back());
document.getElementById('options').addEventListener('click', () => globalThis.AIB.api.runtime.openOptionsPage());
document.getElementById('support').href = globalThis.AIB.SUPPORT_URL;
