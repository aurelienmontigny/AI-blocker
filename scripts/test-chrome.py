#!/usr/bin/env python3
"""End-to-end check of the packaged Chrome extension, run before every store release.

It loads the built extension in a real headless Chrome and checks that the service worker starts,
that AI tool sites are replaced by the blocked page, that calls to AI services are blocked, that the
search engine rules hide the right elements, and that the switches and the allowed sites list work.

Search engine and social pages are stand-ins served by the test (the same markup the rules target),
so this proves the mechanism. Whether a rule still matches the live site is checked by hand and
recorded in the "verified" field of src/rules/cosmetic.json.

Usage:
    npm run build
    pip install playwright
    python3 scripts/test-chrome.py dist/chrome

It needs a Chrome that still accepts --load-extension: Chromium or "Chrome for Testing".
Branded Google Chrome no longer does. Set CHROME=/path/to/chrome to choose the binary;
without it, Playwright's own Chromium is used (playwright install chromium).
Firefox is not covered: load dist/firefox by hand in about:debugging.
"""
import os, sys, tempfile
from playwright.sync_api import sync_playwright
EXT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else 'dist/chrome')
CHROME = os.environ.get('CHROME')
PROFILE = tempfile.mkdtemp(prefix='wfh-test-')
results, errors = [], []
def check(name, ok, detail=''):
    results.append((name, bool(ok), detail)); print(('PASS ' if ok else 'FAIL ') + name + (f'  [{detail}]' if detail else ''))

GOOGLE = """<!doctype html><html><body><div role="list"><div role="listitem" id="aimode"><a href="/search?q=x&udm=50">AI Mode</a></div><div role="listitem" id="all"><a href="/search?q=x">All</a></div></div>
<div id="eKIzJc"><div role="heading">AI Overview</div><p>generated</p></div><div id="rso"><div id="result"><a href="https://example.org"><h3>A real result</h3></a></div></div></body></html>"""
GOOGLE_FR = """<!doctype html><html><body><div data-hveid="CAIQ" id="ov"><div><div role="heading"><strong>Aperçu IA</strong></div><p>généré</p></div></div><div id="rso"><div id="result"><h3>Un vrai résultat</h3></div></div></body></html>"""
BING = """<!doctype html><html><body><ul><li id="b-scopeListItem-copilotsearch"><a href="/copilotsearch?q=x">Mode IA</a></li><li id="web">Web</li></ul><ol id="b_topw"><li class="b_ans" id="ans"><div id="copans_container">AI</div></li></ol><ol id="b_results"><li class="b_algo" id="result">result</li></ol></body></html>"""
DDG = """<!doctype html><html><body><div data-testid="duckbar"><ul><li id="all"><a href="/?q=x&ia=web">All</a></li><li id="assist"><a href="/?q=x&ia=web&assist=false">Search Assist</a></li><li id="duckai"><a href="/?q=x&ia=chat&entry=serp">Duck.ai</a></li></ul></div><div id="wrap"><div class="react-module" data-react-module-id="wikinlp">AI answer</div></div><div id="result">result</div></body></html>"""
PLAIN = "<!doctype html><html><body><h1 id='h'>plain page</h1></body></html>"
INSTA = """<!doctype html><html><body><article id="ai"><span>AI info</span><p>picture</p></article><article id="human"><span>Holiday</span><p>picture</p></article></body></html>"""
NEWS = """<!doctype html><html><body><div class="sponsored" id="aiad"><a href="https://chatgpt.com/?utm=ad">Try our assistant</a></div><div class="sponsored" id="shoead"><a href="https://shoes.example/">Shoes</a></div><p id="text">article</p></body></html>"""
PAGES = {'https://www.instagram.com/': INSTA, 'https://news.example/': NEWS, 'https://www.google.com/search?q=x': GOOGLE, 'https://www.google.fr/search?q=x': GOOGLE_FR, 'https://www.bing.com/search?q=x': BING, 'https://duckduckgo.com/?q=x': DDG, 'https://example.org/': PLAIN}

with sync_playwright() as p:
    ctx = p.chromium.launch_persistent_context(PROFILE, headless=True, **({'executable_path': CHROME} if CHROME else {'channel': 'chromium'}),
        args=[f'--disable-extensions-except={EXT}', f'--load-extension={EXT}', '--no-sandbox'], ignore_default_args=['--disable-extensions'],
        color_scheme='dark', viewport={'width': 1280, 'height': 800})
    sw = ctx.service_workers[0] if ctx.service_workers else ctx.wait_for_event('serviceworker', timeout=15000)
    ext = sw.url.split('/')[2]; base = f'chrome-extension://{ext}'
    sw.on('console', lambda m: errors.append('sw console: ' + m.text) if m.type == 'error' else None)
    def serve(html):
        return lambda route: route.fulfill(status=200, content_type='text/html; charset=utf-8', body=html)
    for url, html in PAGES.items():
        ctx.route(url, serve(html))
    def newpage():
        pg = ctx.new_page(); pg.on('pageerror', lambda e: errors.append('pageerror: ' + str(e)))
        pg.on('console', lambda m: errors.append('console: ' + m.text) if m.type == 'error' and 'net::' not in m.text and 'Failed to load resource' not in m.text else None)
        return pg
    hidden = lambda pg, sel: pg.evaluate("s => { const e = document.querySelector(s); return !!e && getComputedStyle(e).display === 'none'; }", sel)
    rulesets = lambda: sorted(sw.evaluate("chrome.declarativeNetRequest.getEnabledRulesets()"))
    def final_url(pg, url):
        try: pg.goto(url, timeout=8000)
        except Exception as e: return 'ERR ' + str(e).splitlines()[0][:70]
        return pg.url

    # 1. loads cleanly
    man = sw.evaluate("chrome.runtime.getManifest()")
    check('extension loads, service worker runs', man['name'] == 'Web for Humans: AI Blocker', f"{man['name']} {man['version']}")
    sw.evaluate("new Promise(r => setTimeout(r, 800))")
    check('both network rulesets enabled by default', rulesets() == ['ai_apis', 'ai_tools'], str(rulesets()))

    # 2. popup
    pop = newpage(); pop.goto(f'{base}/popup/popup.html'); pop.wait_for_selector('#categories li')
    check('popup shows the 5 categories, all on', pop.locator('#categories input').count() == 5 and pop.locator('#categories input:checked').count() == 5 and pop.is_checked('#enabled'))
    check('popup support link goes to Ko-fi', pop.get_attribute('#support', 'href') == 'https://ko-fi.com/aurelienmontigny')

    # 3. AI tool sites are replaced by the blocked page
    pg = newpage()
    for site in ['https://chatgpt.com/', 'https://claude.ai/new', 'https://chat.mistral.ai/chat', 'https://www.midjourney.com/explore']:
        u = final_url(pg, site); check(f'{site} is replaced by the blocked page', u.startswith(f'{base}/blocked/blocked.html'), u[:80])
    check('blocked page renders its buttons and links', pg.locator('#back').is_visible() and pg.locator('#options').is_visible() and pg.get_attribute('#support', 'href').startswith('https://ko-fi.com'))

    # 4. an ordinary site is left alone
    u = final_url(pg, 'https://example.org/'); check('ordinary site is not touched', u == 'https://example.org/' and pg.inner_text('#h') == 'plain page', u)

    # 5. calls to AI services from a page are blocked by the extension
    failed = {}
    pg.on('requestfailed', lambda r: failed.__setitem__(r.url, r.failure))
    pg.evaluate("Promise.allSettled([fetch('https://api.openai.com/v1/models'), fetch('https://api.anthropic.com/v1/messages'), fetch('https://generativelanguage.googleapis.com/v1/models')])")
    pg.wait_for_timeout(500)
    for api in ['https://api.openai.com/v1/models', 'https://api.anthropic.com/v1/messages', 'https://generativelanguage.googleapis.com/v1/models']:
        check(f'call to {api.split("/")[2]} is blocked', 'BLOCKED_BY_CLIENT' in str(failed.get(api)), str(failed.get(api)))

    # 6. element hiding on search engines
    g = newpage(); g.goto('https://www.google.com/search?q=x'); g.wait_for_timeout(900)
    check('Google: AI Overview hidden', hidden(g, '#eKIzJc')); check('Google: AI Mode tab hidden', hidden(g, '#aimode'))
    check('Google: real results and other tabs still visible', not hidden(g, '#result') and not hidden(g, '#all'))
    tab_id = sw.evaluate("chrome.tabs.query({url: 'https://www.google.com/*'}).then(t => t[0].id)")
    badge = sw.evaluate("id => chrome.action.getBadgeText({tabId: id})", tab_id); check('toolbar badge counts hidden blocks', badge == '2', f'badge={badge!r}')
    g.goto('https://www.google.fr/search?q=x'); g.wait_for_timeout(900)
    check('Google (French heading): overview hidden by its title', hidden(g, '#ov') and not hidden(g, '#result'))
    g.goto('https://www.bing.com/search?q=x'); g.wait_for_timeout(900)
    check('Bing: AI Overview and AI tab hidden, results kept', hidden(g, '#ans') and hidden(g, '#b-scopeListItem-copilotsearch') and not hidden(g, '#result') and not hidden(g, '#web'))
    g.goto('https://duckduckgo.com/?q=x'); g.wait_for_timeout(900)
    check('DuckDuckGo: Search Assist and AI tabs hidden, results kept', hidden(g, '#wrap') and hidden(g, '#assist') and hidden(g, '#duckai') and not hidden(g, '#result') and not hidden(g, '#all'))

    g.goto('https://www.instagram.com/'); g.wait_for_timeout(900)
    check('labelled content (synthetic page): the labelled post is hidden, the other one stays', hidden(g, '#ai') and not hidden(g, '#human'))
    g.goto('https://news.example/'); g.wait_for_timeout(900)
    check('AI ads (synthetic page): a sponsored block linking to an AI tool is hidden, another ad and the article stay', hidden(g, '#aiad') and not hidden(g, '#shoead') and not hidden(g, '#text'))

    # 7. content appearing later is caught too
    g.goto('https://www.google.com/search?q=x'); g.wait_for_timeout(600)
    g.evaluate("document.body.insertAdjacentHTML('beforeend', '<div data-hveid=\"z\" id=\"late\"><div role=\"heading\">AI Overview</div></div>')"); g.wait_for_timeout(800)
    check('block inserted after page load is hidden', hidden(g, '#late'))

    # 8. turning one category off
    pop.bring_to_front(); pop.locator('#categories input[data-category="tools"]').uncheck(); pop.wait_for_timeout(700)
    check('switching "AI tool websites" off disables only that ruleset', rulesets() == ['ai_apis'], str(rulesets()))
    u = final_url(pg, 'https://chatgpt.com/'); check('with it off, chatgpt.com is no longer replaced', not u.startswith(base), u[:80])
    pop.locator('#categories input[data-category="tools"]').check(); pop.wait_for_timeout(700)
    check('switching it back on restores the ruleset', rulesets() == ['ai_apis', 'ai_tools'])

    # 9. allowing a site
    opt = newpage(); opt.goto(f'{base}/options/options.html'); opt.fill('#allowlist', 'https://www.ChatGPT.com/some/path\nexample.org'); opt.click('#save'); opt.wait_for_timeout(900)
    check('settings page cleans and saves allowed sites', opt.input_value('#allowlist') == 'chatgpt.com\nexample.org', repr(opt.input_value('#allowlist')))
    check('settings page links to the website', opt.get_attribute('#home', 'href') == 'https://www.webforhumans.org/block')
    dyn = sw.evaluate("chrome.declarativeNetRequest.getDynamicRules()"); check('allowed sites become allow rules', len(dyn) == 4, f'{len(dyn)} rules')
    u = final_url(pg, 'https://chatgpt.com/'); check('allowed site is no longer replaced', not u.startswith(base), u[:80])
    pg.close(); pg = newpage()  # the previous navigation ended on a network error page; start clean
    u = final_url(pg, 'https://claude.ai/'); check('other AI tools stay blocked', u.startswith(f'{base}/blocked/'), u[:80])
    opt.fill('#allowlist', ''); opt.click('#save'); opt.wait_for_timeout(900)
    u = final_url(pg, 'https://chatgpt.com/'); check('removing it from the list blocks it again', u.startswith(f'{base}/blocked/'), u[:80])

    # 10. master switch
    pop.bring_to_front(); pop.uncheck('#enabled'); pop.wait_for_timeout(700)
    check('master switch off disables all network rules', rulesets() == [], str(rulesets()))
    g.goto('https://www.google.com/search?q=x'); g.wait_for_timeout(900); check('master switch off: nothing hidden on pages', not hidden(g, '#eKIzJc'))
    pop.check('#enabled'); pop.wait_for_timeout(700); check('master switch back on restores rules', rulesets() == ['ai_apis', 'ai_tools'])

    check('no script errors in pages or service worker', not errors, '; '.join(errors)[:300])
    ctx.close()
bad = [r for r in results if not r[1]]
print(f'\n{len(results) - len(bad)} of {len(results)} checks passed')
sys.exit(1 if bad else 0)
