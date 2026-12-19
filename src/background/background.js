// Background: keeps network rules in sync with settings and serves config to content scripts.
if (typeof importScripts === 'function') importScripts('/lib/settings.js'); // Chrome service worker

const { api, getSettings, hostMatches, hostInList } = globalThis.AIB;

const RULESETS = { tools: 'ai_tools', apis: 'ai_apis' };
const ALLOW_RULE_BASE = 10000;

let dataPromise = null;
function loadData() {
  dataPromise ??= Promise.all(
    ['rules/cosmetic.json', 'rules/domains.json'].map((p) => fetch(api.runtime.getURL(p)).then((r) => r.json()))
  ).then(([cosmetic, domains]) => ({ cosmetic, domains }));
  return dataPromise;
}

async function applyNetworkRules() {
  const settings = await getSettings();
  const enable = [];
  const disable = [];
  for (const [category, id] of Object.entries(RULESETS)) {
    (settings.enabled && settings.categories[category] ? enable : disable).push(id);
  }
  await api.declarativeNetRequest.updateEnabledRulesets({ enableRulesetIds: enable, disableRulesetIds: disable });

  // Allowlisted sites: let the site itself load, and let it make its own requests.
  const existing = await api.declarativeNetRequest.getDynamicRules();
  const addRules = [];
  settings.allowlist.forEach((host, i) => {
    addRules.push(
      {
        id: ALLOW_RULE_BASE + i * 2,
        priority: 10,
        action: { type: 'allow' },
        condition: { requestDomains: [host], resourceTypes: ['main_frame', 'sub_frame'] },
      },
      {
        id: ALLOW_RULE_BASE + i * 2 + 1,
        priority: 10,
        action: { type: 'allow' },
        condition: { initiatorDomains: [host] },
      }
    );
  });
  await api.declarativeNetRequest.updateDynamicRules({ removeRuleIds: existing.map((r) => r.id), addRules });
}

async function configFor(host) {
  const [settings, data] = await Promise.all([getSettings(), loadData()]);
  const active = settings.enabled && !hostInList(host, settings.allowlist);
  if (!active) return { active: false };
  const rules = data.cosmetic.rules.filter(
    (rule) => settings.categories[rule.category] && rule.hosts.some((p) => hostMatches(host, p))
  );
  const ads = settings.categories.ads
    ? { containers: data.cosmetic.adContainers, domains: data.domains.tools.concat(data.domains.companies) }
    : null;
  return { active: true, rules, ads };
}

api.runtime.onInstalled.addListener(applyNetworkRules);
api.runtime.onStartup.addListener(applyNetworkRules);
api.storage.onChanged.addListener((_changes, area) => {
  if (area === 'sync') applyNetworkRules();
});

api.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message?.type === 'getConfig') {
    configFor(message.host).then(sendResponse, () => sendResponse({ active: false }));
    return true; // async response
  }
  if (message?.type === 'report' && sender.tab?.id != null) {
    const text = message.count > 0 ? String(Math.min(message.count, 999)) : '';
    api.action.setBadgeBackgroundColor({ color: '#ffb81f', tabId: sender.tab.id });
    api.action.setBadgeTextColor?.({ color: '#080a13', tabId: sender.tab.id });
    api.action.setBadgeText({ text, tabId: sender.tab.id });
  }
  return false;
});
