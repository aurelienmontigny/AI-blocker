// Content script: hides page elements matched by the curated cosmetic rules.
(() => {
  const { api, hostInList } = globalThis.AIB;
  const ATTR = 'data-aiblocker';
  const MAX_LABEL_LENGTH = 80;
  let config = null;
  let hidden = 0;
  let timer = null;

  function hide(el, ruleId) {
    if (!el || el.closest(`[${ATTR}]`)) return; // already hidden, itself or through an ancestor
    el.setAttribute(ATTR, ruleId);
    hidden++;
  }

  function queryAll(selector) {
    try {
      return document.querySelectorAll(selector);
    } catch {
      return []; // a broken selector must never break the page
    }
  }

  function applyRule(rule) {
    for (const selector of rule.selectors || []) {
      queryAll(selector).forEach((el) => hide(el, rule.id));
    }
    const t = rule.text;
    if (!t) return;
    const patterns = t.patterns.map((p) => p.toLowerCase());
    queryAll(t.selector).forEach((el) => {
      const text = (el.textContent || '').trim().toLowerCase();
      if (!text || text.length > MAX_LABEL_LENGTH) return;
      const hit = t.match === 'contains' ? patterns.some((p) => text.includes(p)) : patterns.includes(text);
      if (hit) hide(t.closest ? el.closest(t.closest) : el, rule.id);
    });
  }

  function applyAds(ads) {
    for (const selector of ads.containers) {
      queryAll(selector).forEach((container) => {
        if (container.hasAttribute(ATTR)) return;
        for (const link of container.querySelectorAll('a[href]')) {
          let host;
          try {
            host = new URL(link.href).hostname;
          } catch {
            continue;
          }
          if (hostInList(host, ads.domains)) {
            hide(container, 'ai-ad');
            break;
          }
        }
      });
    }
  }

  function scan() {
    const before = hidden;
    config.rules.forEach(applyRule);
    if (config.ads) applyAds(config.ads);
    if (hidden !== before) {
      Promise.resolve(api.runtime.sendMessage({ type: 'report', count: hidden })).catch(() => {});
    }
  }

  function schedule() {
    clearTimeout(timer);
    timer = setTimeout(scan, 200);
  }

  async function start() {
    try {
      config = await api.runtime.sendMessage({ type: 'getConfig', host: location.hostname });
    } catch {
      return;
    }
    if (!config?.active || (!config.rules.length && !config.ads)) return;
    scan();
    new MutationObserver(schedule).observe(document.documentElement, { childList: true, subtree: true });
  }

  start();
})();
