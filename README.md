# Web For Humans, an AI Blocker

A browser extension for Chrome and Firefox that takes AI out of your browsing: AI answers in search results, AI tool websites, calls to AI services, and content that platforms label as made with AI.

It is free, open source, and collects no data. It is also an early work in progress, maintained by one person.

## What it does today

| Category | What happens | Status |
| --- | --- | --- |
| AI answers in search engines | Google's AI Overview and AI Mode, Bing's AI Overview and DuckDuckGo's Search Assist are hidden | Working, checked on 17 December 2026 |
| AI tool websites | 39 sites (chatbots, image, video and voice generators) are replaced by a "blocked" page | Working |
| Calls to AI services | Requests from any page to 17 AI APIs are blocked | Working |
| Content labelled as made with AI | Posts carrying the platform's AI label on Instagram, Facebook, Threads, TikTok and Pinterest are hidden | Experimental, not yet verified |
| Ads for AI products | Ad blocks that link to AI companies are hidden | Experimental |

Every category can be switched off, and any site can be allowed, from the extension's popup.

## What it does not do yet

- It cannot detect AI-generated text or images that nobody has labelled. It relies on curated lists and on the labels platforms add themselves.
- It only knows the sites in its lists. Many AI features on other sites are not covered yet.
- It is not on the Chrome Web Store or Firefox Add-ons yet. For now it has to be installed by hand (see below).
- Sites change their pages often, and a rule that works today can stop working next month.

## Roadmap

1. Publish on the Chrome Web Store and Firefox Add-ons.
2. Verify and fix the social media rules.
3. Cover more AI features built into everyday sites (search, shopping, mail, office tools).
4. Regular rule updates, with a simple way for users to report a rule that broke.

## Support the project

Web for Humans will stay free. The work that never ends is keeping the rules current: every time a site redesigns its AI feature, a rule has to be found, tested and shipped again. Donations pay for that time.

**[Support Web for Humans on Ko-fi](https://ko-fi.com/aurelienmontigny)**

You can also help without spending anything:

- starring the repository, which helps other people find it;
- [reporting](https://github.com/aurelienmontigny/web-for-humans/issues) an AI feature that is not blocked, or a rule that broke;
- telling people who would want this.

## Subscribe to the lists

The same lists the extension uses are published for other blockers. With uBlock Origin installed, each link below adds a list in one click: a tab opens with the list, and a Subscribe button at the top right confirms it.

- [Subscribe to "AI tool websites"](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fwww.webforhumans.org%2Flists%2Fai-tools.ublock.txt&title=Web%20for%20Humans%20-%20AI%20tool%20websites)
- [Subscribe to "AI services called by pages"](https://subscribe.adblockplus.org/?location=https%3A%2F%2Fwww.webforhumans.org%2Flists%2Fai-services.ublock.txt&title=Web%20for%20Humans%20-%20AI%20services%20called%20by%20pages)

uBlock Origin only acts on such links on a few sites, GitHub among them, which is why they live here. The addresses to paste by hand, and the hosts and plain domain versions, are on [webforhumans.org/block](https://www.webforhumans.org/block#sites).

## Privacy

Web for Humans collects nothing and makes no network requests of its own. Details in [PRIVACY.md](PRIVACY.md).

## Install from source

Requires Node 18 or later, no dependencies.

```sh
npm run build    # writes dist/chrome and dist/firefox
```

- **Chrome:** open `chrome://extensions`, turn on Developer mode, click "Load unpacked", pick `dist/chrome`.
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on", pick `dist/firefox/manifest.json`.

After changing anything in `src/`, rebuild and reload the extension.

## Contributing rules

The blocking rules are plain JSON, and `npm run check` validates them.

- **A site or API to block:** add the domain to `src/rules/domains.json`. A domain covers its subdomains.
- **An element to hide:** add a rule to `src/rules/cosmetic.json`. Use `selectors` to hide matches directly, or `text` to find a label by its text and hide the `closest` ancestor. `verified` holds the date the rule was last checked against the live site, or `false` if it never was.

## The site and the public lists

`docs/` is the project site (webforhumans.org), in English, French, Spanish and German: a home page, a Block page with lists of accounts and websites, a Resources page with creators and tools (`data/resources.json`), and a Method page with the inclusion rules. It is plain HTML with no scripts.

The pages in `docs/` are generated. Edit the sources instead, then rebuild:

- `site/templates/*.html`: the structure of each page, shared by all languages.
- `site/i18n/<language>.json`: the text, one file per language. English is the reference; a key missing from another language falls back to English and the build says so.

```sh
npm run site             # rebuilds every page in every language, and docs/lists/
npm run site -- --draft  # same, but also shows accounts nobody has checked yet (preview only)
npm run site -- --local  # same, with .html kept in the links, to open the pages straight from the folder
```

Links between pages are written without `.html` (`/block`, not `/block.html`), because the host serves them that way and would otherwise answer each click with a redirect. Use `--local` for a build you can browse as plain files, and do not commit it.

Before pushing, `python3 scripts/check-site.py docs` checks every link and anchor on every page, and that nothing is loaded from another site.

To add a language, copy `site/i18n/en.json`, translate it, and add its code to `LANGS` in `scripts/build-site.mjs`.

Accounts live in `data/accounts.json`. An account is only published once a human has opened the profile and set its `checked` date.

The site's `robots.txt` asks AI crawlers to stay out. Their names come from the community list [ai.robots.txt](https://github.com/ai-robots-txt/ai.robots.txt), kept in `data/ai-crawlers.json`; `npm run crawlers` refreshes it. The names under `allow` in that file are never blocked.

## Project layout

```
src/
  manifest.base.json       shared manifest (MV3)
  manifest.chrome.json     Chrome overrides (service worker)
  manifest.firefox.json    Firefox overrides (background script, gecko id)
  background/              keeps network rules in sync with settings, serves config to pages
  content/                 hides page elements matched by cosmetic rules
  popup/  options/         user interface
  blocked/                 page shown in place of a blocked AI tool
  lib/settings.js          shared settings, links and host matching helpers
  rules/domains.json       curated domain lists
  rules/cosmetic.json      curated element hiding rules
scripts/build.mjs          builds both targets, generates the network rulesets
scripts/test-chrome.py     end-to-end check of the Chrome build, run before a release
scripts/build-site.mjs     builds the site in docs/ from site/ and data/
scripts/check-site.py      checks the links and the rules of the built site
scripts/update-crawlers.mjs refreshes the list of AI crawlers the site's robots.txt turns away
store/                     store images and the publishing guide (PUBLISHING.md)
```

## License

Copyright (C) 2026 Aurélien Montigny <aurelien@lcars.fr>

Web for Humans is free software: you can redistribute it and/or modify it under the terms of the GNU General Public License as published by the Free Software Foundation, either version 3 of the License, or (at your option) any later version. It is distributed without any warranty. See [LICENSE](LICENSE) for the full text.

The photographs in `docs/img/` are not covered by this licence: they are by Aurélien Montigny, all rights reserved. More of them at [aurelienvpm.com](https://aurelienvpm.com). The fonts in `docs/fonts/` are Barlow, under the SIL Open Font License.
