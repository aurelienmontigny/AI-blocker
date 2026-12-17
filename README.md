# AI Blocker

Browser extension for Chrome and Firefox that blocks AI content, using curated rules and blocklists.

## What it blocks

| Category | How | Where the rules live |
| --- | --- | --- |
| AI tool websites | Navigation is redirected to a "blocked" page | `tools` in `src/rules/domains.json` |
| Calls to AI APIs | Network requests are blocked | `apis` in `src/rules/domains.json` |
| AI features inside sites | Page elements are hidden | `src/rules/cosmetic.json`, category `features` |
| Content labelled as made with AI | Posts carrying the platform label are hidden | `src/rules/cosmetic.json`, category `labeled` |
| Ads for AI products (experimental) | Ad containers linking to AI domains are hidden | `adContainers` in `src/rules/cosmetic.json` |

Each category can be switched off in the popup, and any site can be allowed.

## Build

Requires Node 18 or later, no dependencies.

```sh
npm run build    # writes dist/chrome and dist/firefox
npm run check    # validates the rule files without building
```

## Load it in a browser

- **Chrome:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked", pick `dist/chrome`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", pick `dist/firefox/manifest.json`.

After changing anything in `src/`, rebuild and reload the extension.

## Layout

```
src/
  manifest.base.json       shared manifest (MV3)
  manifest.chrome.json     Chrome overrides (service worker)
  manifest.firefox.json    Firefox overrides (background script, gecko id)
  background/              keeps network rules in sync with settings, serves config to pages
  content/                 hides page elements matched by cosmetic rules
  popup/  options/         user interface
  blocked/                 page shown in place of a blocked AI tool
  lib/settings.js          shared settings and host matching helpers
  rules/domains.json       curated domain lists
  rules/cosmetic.json      curated element hiding rules
scripts/build.mjs          builds both targets, generates the network rulesets
```

## Adding rules

- **A site or API to block:** add the domain to `src/rules/domains.json`. A domain covers its subdomains.
- **An element to hide:** add a rule to `src/rules/cosmetic.json`. Use `selectors` to hide matches directly, or `text` to find a label by its text and hide the `closest` ancestor. `verified` holds the date the rule was last checked against the live site, or `false` if it never was.
