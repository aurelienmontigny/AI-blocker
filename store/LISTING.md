# Store submission pack

Everything to paste into the Chrome Web Store and Firefox Add-ons forms for version 0.1.0.
Build the two packages first with `npm run package`; they land in `release/`.

Images in this folder:

| File | Use |
| --- | --- |
| `promo-tile-440x280.png` | Chrome: small promo tile (required) |
| `screenshot-1-popup.png` | Both stores, first screenshot |
| `screenshot-2-blocked-page.png` | Both stores |
| `screenshot-3-settings.png` | Both stores, optional |

The screenshots are renders of the extension's real popup, blocked page and settings page. A real
before/after of a Google results page would be a stronger first screenshot: take it at 1280x800
with the extension on and add it when you can.

---

## Chrome Web Store

Upload: `release/web-for-humans-chrome-0.1.0.zip`

### Store listing tab

**Title** (read from the package): Web for Humans: AI Blocker

**Summary** (read from the package):
Blocks AI features in sites, AI tool websites, calls to AI APIs and content labelled as made with AI.

**Category:** Privacy & Security

**Language:** English

**Description:**

```
Web for Humans takes AI out of your browsing. It is free, open source, and collects nothing about you.

WHAT IT BLOCKS

- AI answers in search results: Google's AI Overview and AI Mode, Bing's AI Overview, DuckDuckGo's Search Assist. You get the list of links back.
- AI tool websites: chatbots and image, video and voice generators are replaced by a plain "blocked" page.
- Calls to AI services: requests that pages send to AI providers in the background are stopped.
- Posts labelled as made with AI on Instagram, Facebook, Threads, TikTok and Pinterest (experimental).
- Ads for AI products (experimental).

YOU STAY IN CONTROL

Every category can be switched off on its own from the popup. Any site can be allowed again in one click, including AI tools you still want to use.

WHAT IT DOES NOT DO

It cannot detect AI-made text or images that nobody has labelled. It works from curated lists and from the labels platforms add themselves. It is an early version made by one person, and some rules will miss or break when sites change. Reports are welcome on GitHub.

PRIVACY

No data collection, no analytics, no account, no network requests of its own. Blocking decisions are made inside your browser from rules shipped with the extension.

OPEN SOURCE

Licensed under GPL-3.0. Code, issues and roadmap: https://github.com/aurelienmontigny/web-for-humans

Web for Humans is funded by donations. If it is useful to you, there is a "Support development" link in the popup.
```

**Homepage URL:** https://www.webforhumans.org (use the GitHub address until the site is live)

**Support URL:** https://github.com/aurelienmontigny/web-for-humans/issues

### Privacy practices tab

**Single purpose:**
Block AI-related content while browsing: AI features embedded in web pages, AI tool websites, requests to AI services, and content labelled as AI-generated.

**Permission justifications:**

- `declarativeNetRequest`: Used to block navigation to AI tool websites and network requests to AI service APIs, from static rule lists shipped inside the extension. The extension does not read or modify request contents.
- `storage`: Saves the user's settings (which blocking categories are on, and the list of sites they chose to allow). Nothing else is stored.
- Host permission (`<all_urls>`) and content scripts: AI features and AI-labelled content can appear on any website. The content script hides the page elements matched by the extension's rule list, and the redirect to the extension's own "blocked" page requires host access to the blocked sites. Page content is only examined locally to find the elements to hide. It is never stored or transmitted.

**Remote code:** No, I am not using remote code. All scripts and rule lists are inside the package.

**Data usage:** tick none of the data categories. The extension collects and transmits no user data.

Tick the three certifications (no sale of data, no unrelated use, no creditworthiness use).

**Privacy policy URL:** https://github.com/aurelienmontigny/web-for-humans/blob/main/PRIVACY.md

### Distribution tab

Free, all regions, public.

### Test instructions (optional field)

```
No account needed.
1. Search "how does photosynthesis work" on google.com: the AI Overview block and the AI Mode tab are hidden.
2. Open chatgpt.com: the extension's "blocked" page is shown instead.
3. Click the toolbar icon to switch categories off or allow the current site.
```

### Before you can submit

- Register a developer account (one-time fee) and verify your email.
- The dashboard asks you to declare whether you are a trader under EU rules. That is a legal
  declaration about you, so choose it yourself; if unsure, ask your accountant.

---

## Firefox Add-ons (addons.mozilla.org)

Upload: `release/web-for-humans-firefox-0.1.0.zip`. Choose "On this site" for distribution.

**Compatibility:** Firefox for desktop. Leave Firefox for Android unticked for this version.

**Name:** Web for Humans: AI Blocker

**Summary:**
Takes AI out of your browsing: AI answers in search results, AI tool websites, calls to AI services and posts labelled as made with AI. Free, open source, collects nothing.

**Description:** same text as the Chrome description above.

**Categories:** Privacy & Security, Search Tools

**License:** GNU General Public License v3.0 or later

**Privacy policy:** paste the contents of `PRIVACY.md`.

**Homepage:** https://www.webforhumans.org (or the GitHub address until the site is live)

**Support site:** https://github.com/aurelienmontigny/web-for-humans/issues

**Support email:** aurelien@lcars.fr

**Contribution URL:** https://ko-fi.com/aurelienmontigny

**Source code question:** answer that the add-on does not use minifiers, bundlers or
machine-generated code that needs review. If the form insists, link the repository.

**Notes to reviewer:**

```
Source: https://github.com/aurelienmontigny/web-for-humans (GPL-3.0-or-later)
No minification, bundling or remote code. The package is a copy of src/ plus two
declarativeNetRequest JSON files generated from src/rules/domains.json by scripts/build.mjs
(run "npm run build", Node 18+, no dependencies).

The extension collects no data (data_collection_permissions: none) and makes no network requests.
Host access is needed because AI features and AI-labelled content appear on arbitrary sites;
pages are only inspected locally to hide the matched elements.

To test: search "how does photosynthesis work" on google.com (AI Overview hidden),
open chatgpt.com (blocked page shown), then use the toolbar popup to toggle categories.
```
