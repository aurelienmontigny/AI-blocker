// Shared helpers, loaded as a plain script by the background, content script, popup and options.
(() => {
  const api = globalThis.browser ?? globalThis.chrome;

  const CATEGORIES = {
    features: 'AI features inside sites',
    labeled: 'Content labelled as made with AI',
    tools: 'AI tool websites',
    apis: 'Calls to AI APIs',
    ads: 'Ads for AI products (experimental)',
  };

  const HOME_URL = 'https://github.com/aurelienmontigny/web-for-humans';
  const SUPPORT_URL = 'https://ko-fi.com/aurelienmontigny';

  const DEFAULTS = {
    enabled: true,
    categories: { features: true, labeled: true, tools: true, apis: true, ads: true },
    allowlist: [],
  };

  async function getSettings() {
    const stored = await api.storage.sync.get(DEFAULTS);
    return {
      ...DEFAULTS,
      ...stored,
      categories: { ...DEFAULTS.categories, ...(stored.categories || {}) },
      allowlist: Array.isArray(stored.allowlist) ? stored.allowlist : [],
    };
  }

  const saveSettings = (patch) => api.storage.sync.set(patch);

  // Patterns: "*" (any host), "example.com" (domain and subdomains), "google.*" (any TLD).
  function hostMatches(host, pattern) {
    if (!host || !pattern) return false;
    host = host.toLowerCase();
    pattern = pattern.toLowerCase();
    if (pattern === '*') return true;
    if (pattern.endsWith('.*')) {
      const name = pattern.slice(0, -2).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return new RegExp(`(^|\\.)${name}\\.[a-z]{2,}(\\.[a-z]{2,})?$`).test(host);
    }
    return host === pattern || host.endsWith('.' + pattern);
  }

  const hostInList = (host, list) => (list || []).some((p) => hostMatches(host, p));

  const cleanHost = (value) =>
    String(value || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/[/:?#].*$/, '').replace(/^www\./, '');

  globalThis.AIB = { api, HOME_URL, SUPPORT_URL, CATEGORIES, DEFAULTS, getSettings, saveSettings, hostMatches, hostInList, cleanHost };
})();
