# Publishing Web for Humans 0.1.1

Everything needed to submit version 0.1.1 to the Chrome Web Store and to Firefox Add-ons:
the files, each step in order, and the text to paste into every field.

## Files

| File | Use |
| --- | --- |
| `release/web-for-humans-chrome-0.1.1.zip` | Chrome Web Store upload |
| `release/web-for-humans-firefox-0.1.1.zip` | Firefox Add-ons upload |
| `store/icon-128.png` | Chrome: store icon |
| `store/icon-firefox-128.png` | Firefox: add-on icon, edge to edge (`store/icon-512.png` is the same, larger) |
| `store/screenshot-1-popup.png` | Both stores, screenshot 1 |
| `store/screenshot-2-search.png` | Both stores, screenshot 2 (an illustration, not a capture) |
| `store/screenshot-3-blocked-page.png` | Both stores, screenshot 3 |
| `store/screenshot-4-settings.png` | Both stores, screenshot 4 |
| `store/promo-tile-440x280.png` | Chrome: small promo tile |
| `store/promo-marquee-1400x560.png` | Chrome: marquee promo tile (optional) |

`release/` is not in git. Rebuild the two packages at any time with `npm run package`.

Screenshots 1, 3 and 4 show the extension's real popup, blocked page and settings page.
Screenshot 2 is a drawing of what happens on a results page. A real before and after capture of
a search page, at 1280x800, can replace it later.

## How this release was checked

- Chrome package: loaded in headless Chrome for Testing 158 and run through
  `scripts/test-chrome.py` (36 checks, all passing on 19 December 2026).
- Firefox package: `web-ext lint` reports 0 errors and 1 warning about Firefox for Android,
  which this version does not target. It has not been run in Firefox by the test, so do the
  two minute check below before submitting.
- Search engine rules: checked against the live Google, Bing and DuckDuckGo pages on
  17 December 2026. The social media rules and the ad rule are not verified on the live sites.

## Step 0: two minute check in Firefox

1. Open `about:debugging#/runtime/this-firefox`.
2. Click "Load Temporary Add-on..." and choose `release/web-for-humans-firefox-0.1.1.zip`.
3. Open `https://chatgpt.com`. The amber page "This AI tool is blocked" appears.
4. Search Google for `how does photosynthesis work`. No AI Overview, no "AI Mode" tab.
5. Click the toolbar icon. The popup opens. Untick "AI tool websites", reload chatgpt.com:
   it loads. Tick it again.

If one of these fails, stop and fix it before submitting. The same check works in Chrome:
`chrome://extensions`, Developer mode, "Load unpacked", choose `dist/chrome`.

---

## Chrome Web Store

### A. Account (once)

1. Choose the Google account that will own the extension. Its email address cannot be changed
   afterwards, and Google suggests an account used only for publishing.
2. Turn on 2-Step Verification on that account. It is required before publishing.
3. Open https://chrome.google.com/webstore/devconsole, accept the developer agreement and pay
   the one-time registration fee.
4. In the dashboard, open "Account":
   - Publisher name: `Aurélien Montigny` (shown as "Offered by" on the listing).
   - Contact email: add `aurelien@lcars.fr`, then click the link Google sends to verify it.
     This address is public on the listing.
   - Trader or non-trader declaration (EU rules), which the dashboard asks every developer
     to make. This is a legal statement about you.
     A trader acts for purposes relating to their trade, business, craft or profession.
     A trader must give a legal name, an address and a phone number, and they are shown
     publicly on the listing. The status can be changed later. If unsure, ask your accountant.

### B. Upload

1. Dashboard, "Add new item".
2. "Choose file": `release/web-for-humans-chrome-0.1.1.zip`, then "Upload".

If version 0.1.0 was already uploaded (as a draft or in review), do not add a new item: open the
existing one, go to "Package", click "Upload new package" and choose the 0.1.1 zip. The texts you
entered stay. On the "Store listing" tab, replace the store icon, the four screenshots and the two
promo tiles with the files now in `store/`, which carry the new logo.

### C. Store listing tab

**Title** and **Summary** are read from the package:

- Web for Humans: AI Blocker
- Blocks AI features in sites, AI tool websites, calls to AI APIs and content labelled as made with AI.

**Description:**

```
Web for Humans takes AI out of your browsing. It is free, open source, and collects nothing about you.

WHAT IT BLOCKS

- AI answers in search results: Google's AI Overview and AI Mode, Bing's AI Overview, DuckDuckGo's Search Assist. You get the list of links back.
- AI tool websites: 39 sites, from chatbots to image, video and music generators, are replaced by a plain "blocked" page.
- Calls to AI services: requests that pages send in the background to 17 AI providers are stopped.
- Posts labelled as made with AI on Instagram, Facebook, Threads, TikTok and Pinterest (experimental, not yet verified on every site).
- Ads for AI products (experimental).

YOU STAY IN CONTROL

Every category has its own switch in the popup. Any site can be allowed again, including AI tools you still want to use.

WHAT IT DOES NOT DO

It cannot detect AI-made text or images that nobody has labelled. It works from curated lists and from the labels platforms add themselves. This is an early version made by one person: some rules will miss things, or break when sites change. Reports are welcome on GitHub.

PRIVACY

No data collection, no analytics, no account, no network requests of its own. Blocking decisions are made inside your browser, from rules shipped with the extension.

MORE WAYS TO BLOCK AI

https://www.webforhumans.org has lists of AI accounts and sites to block, and the settings that switch AI off in browsers and search engines, in English, French, Spanish and German. No extension needed.

OPEN SOURCE, FUNDED BY DONATIONS

Licensed under GPL-3.0. Code and issues: https://github.com/aurelienmontigny/web-for-humans
If Web for Humans is useful to you, the "Support development" link in the popup goes to Ko-fi.
```

**Category:** Privacy & Security

**Language:** English

**Store icon:** `store/icon-128.png`

**Screenshots:** the four `store/screenshot-*.png` files, in number order.

**Small promo tile:** `store/promo-tile-440x280.png`

**Marquee promo tile:** `store/promo-marquee-1400x560.png` (optional)

**Global promo video:** leave empty.

**Official URL:** None (it needs the site verified in Google Search Console; it can be added later).

**Homepage URL:** https://www.webforhumans.org/

**Support URL:** https://github.com/aurelienmontigny/web-for-humans/issues

**Mature content:** No.

### D. Privacy tab

**Single purpose:**

```
Web for Humans blocks AI while you browse. It hides AI features and AI-labelled content inside web pages, and blocks AI tool websites and requests to AI services. Every feature serves that one purpose and can be switched off by the user.
```

**Justification for declarativeNetRequest:**

```
Used to block navigation to AI tool websites (redirected to the extension's own "blocked" page) and to block requests to AI service APIs. The rules are two static lists shipped inside the package, plus dynamic "allow" rules for the sites the user adds to their allowed list. The browser applies the rules. The extension does not read or modify request contents.
```

**Justification for storage:**

```
Saves the user's settings: which blocking categories are on, and the list of sites the user chose to allow. Nothing else is stored.
```

**Justification for host permissions:**

```
AI features, AI-labelled content and ads for AI products can appear on any website, so the content script that hides the matching page elements has to be able to run on all sites. Redirecting a blocked AI tool site to the extension's "blocked" page also requires host access to that site. Page content is only examined locally to find the elements to hide. It is never stored or transmitted.
```

**Are you using remote code?** No, I am not using remote code.

**Data usage:** tick none of the data types. Then tick the three certifications.

**Privacy policy URL:** https://github.com/aurelienmontigny/web-for-humans/blob/main/PRIVACY.md

### E. Distribution tab

- Payments: free of charge.
- Visibility: Public.
- Distribution: all regions.

### F. Test instructions tab (optional, helps the reviewer)

```
No account or setup needed.
1. Open https://chatgpt.com : the extension's "This AI tool is blocked" page is shown instead.
2. Search "how does photosynthesis work" on google.com : the AI Overview block and the "AI Mode" tab are hidden. Google does not show an AI Overview for every query or region.
3. Click the toolbar icon: each category has a switch, and "Allow this site" exempts the current site.
4. Settings (link in the popup): sites listed there are never blocked.
```

### G. Submit

1. "Submit for Review".
2. In the dialog, leave automatic publishing ticked to go live as soon as the review passes,
   or untick it to publish by hand later (a reviewed item waits up to 30 days).
3. The dashboard may say the review can take longer because the extension asks for access to
   all sites. That is expected for a content blocker.
4. In "Account", turn on the email notifications for "published" if you want to be told.

---

## Firefox Add-ons (addons.mozilla.org)

### A. Account (once)

1. Sign in at https://addons.mozilla.org with a Mozilla account (create one if needed).
2. Turn on two-step authentication on the Mozilla account. The Developer Hub asks for it.

### B. Upload

1. Open https://addons.mozilla.org/developers/ and click "Submit Your First Add-on".
2. Accept the distribution agreement if asked.
3. "How to distribute this version": choose "On this site", then "Continue".
4. "Select a file": `release/web-for-humans-firefox-0.1.1.zip`.
   If 0.1.0 was already submitted there, use "Upload New Version" on the add-on's page instead of a new submission.
5. Validation: expect 0 errors and 1 warning about Firefox for Android. The warning is harmless.
6. Compatibility: keep "Firefox" ticked, leave "Firefox for Android" unticked. "Continue".
7. Source code question: answer No. The package contains no minified, bundled or
   machine-generated code.

### C. Describe Add-on

**Name:** Web for Humans: AI Blocker

**Add-on URL:** `web-for-humans`

**Summary:**

```
Takes AI out of your browsing: AI answers in search results, AI tool websites, calls to AI services and posts labelled as made with AI. Free, open source, collects nothing.
```

**Description:** the same text as the Chrome description above.

**This add-on is experimental:** leave unticked (ticking it reduces visibility in the store).

**This add-on requires payment, non-free services or software, or additional hardware:** leave unticked.

**Firefox categories:** Privacy & Security, Search Tools

**Support email:** aurelien@lcars.fr

**Support website:** https://github.com/aurelienmontigny/web-for-humans/issues

**License:** GNU General Public License v3.0 (the "or later" variant if the list offers it)

**This add-on has a privacy policy:** tick it and paste the text of `PRIVACY.md`.

**Notes for Reviewers:**

```
Source: https://github.com/aurelienmontigny/web-for-humans (GPL-3.0-or-later)
No minification, bundling or remote code. The package is a copy of src/ plus two declarativeNetRequest JSON files generated from src/rules/domains.json by scripts/build.mjs ("npm run build", Node 18+, no dependencies).

The extension collects no data (data_collection_permissions: none) and makes no network requests of its own. Host access is needed because AI features and AI-labelled content appear on arbitrary sites. Pages are only inspected locally to hide the matched elements.

To test: open chatgpt.com (the extension's blocked page is shown), search "how does photosynthesis work" on google.com (AI Overview and AI Mode tab hidden, when Google shows them), then use the toolbar popup to switch categories or allow a site.
```

Click "Submit Version".

### D. After submitting, on the add-on's page in the Developer Hub

- "Edit Product Page", Images: set the icon to `store/icon-firefox-128.png` (the same mark, without the empty margin Chrome asks for) and add the four screenshots.
- "Edit Product Page", Additional details: Homepage `https://www.webforhumans.org/`,
  Contributions URL `https://ko-fi.com/aurelienmontigny`.

The add-on ID `web-for-humans@lcars.fr` is permanent from this first upload.

---

## After both stores approve

1. Note the two public addresses (Chrome Web Store item and Firefox Add-ons page).
2. Replace "Install from GitHub" on the site with the two store buttons, in the four languages,
   and update the "not in the stores yet" sentences (`site/i18n/*.json`, then `npm run site`).
3. Update the README: remove "not on the stores yet", tick roadmap item 1, add the store links.
4. Announce it on Ko-fi.

## Releasing the next version

1. Change `version` in `src/manifest.base.json` and in `package.json`.
2. `npm run package`, then `python3 scripts/test-chrome.py dist/chrome` and the Firefox check above.
3. Chrome: dashboard, the item, "Package", "Upload new package", then "Submit for Review".
4. Firefox: Developer Hub, the add-on, "Upload New Version".
