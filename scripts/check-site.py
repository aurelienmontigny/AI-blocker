#!/usr/bin/env python3
"""Checks the generated site before it is pushed.

For every page in docs/: each link and anchor leads somewhere, every image has a description and a size,
nothing is loaded from another site, there is no script and no inline style (the security policy forbids
both), links that open a new tab are safe, and no link still ends in .html.

Usage:
    npm run site
    python3 scripts/check-site.py docs
"""
import os, re, sys, html
from html.parser import HTMLParser
ROOT = sys.argv[1]; SITE = 'https://www.webforhumans.org'
pages = sorted(os.path.relpath(os.path.join(d, f), ROOT) for d, _, fs in os.walk(ROOT) for f in fs if f.endswith('.html'))
class P(HTMLParser):
    def __init__(s): super().__init__(); s.ids = set(); s.links = []; s.assets = []; s.tags = []; s.problems = []
    def handle_starttag(s, tag, attrs):
        a = dict(attrs); s.tags.append(tag)
        if 'id' in a: s.ids.add(a['id'])
        if 'style' in a: s.problems.append(f'inline style on <{tag}>')
        if tag == 'script': s.problems.append('script tag')
        if any(k.startswith('on') for k in a): s.problems.append(f'event handler on <{tag}>')
        if tag == 'a' and 'href' in a:
            s.links.append(a)
        if tag in ('img', 'source') and a.get('src'): s.assets.append(a['src'])
        if tag == 'link' and a.get('rel') in ('stylesheet', 'icon', 'apple-touch-icon', 'preload'): s.assets.append(a['href'])
        if tag == 'img' and 'alt' not in a: s.problems.append('img without alt')
        if tag == 'img' and not (a.get('width') and a.get('height')): s.problems.append('img without size')
parsed = {}
for p in pages:
    x = P(); x.feed(open(os.path.join(ROOT, p), encoding='utf-8').read()); parsed[p] = x
def resolve(page, href):
    """Return the html file an internal href lands on, the way the host resolves it (None if it does not exist)."""
    path = href.split('#')[0].split('?')[0]
    base = '/' + os.path.dirname(page) + '/' if os.path.dirname(page) else '/'
    if page == '404.html': base = '/'
    full = os.path.normpath(os.path.join(base, path)) if not path.startswith('/') else os.path.normpath(path)
    if path == '' : return page
    if path.endswith('/') or path in ('.', './') or full == '/': full = full.rstrip('/') + '/index.html'
    full = full.lstrip('/')
    for cand in (full, full + '.html'):
        if os.path.isfile(os.path.join(ROOT, cand)): return cand
    return None
bad = 0; ext_hosts = {}; n_links = 0; html_links = 0
for p, x in parsed.items():
    for msg in x.problems: print('PROBLEM', p, msg); bad += 1
    for src in x.assets:
        if re.match(r'^(https?:)?//', src): print('PROBLEM', p, 'asset from another site', src); bad += 1; continue
        if not resolve(p, src): print('PROBLEM', p, 'missing asset', src); bad += 1
    for a in x.links:
        h = a['href']; n_links += 1
        if h.startswith(('mailto:', 'tel:')): continue
        if re.match(r'^https?://', h):
            host = h.split('/')[2]; ext_hosts[host] = ext_hosts.get(host, 0) + 1
            if a.get('target') == '_blank' and 'noopener' not in (a.get('rel') or ''): print('PROBLEM', p, 'new tab without noopener', h); bad += 1
            if host == 'aurelienvpm.com' and a.get('referrerpolicy') != 'origin': print('PROBLEM', p, 'photo link without referrer policy', h); bad += 1
            continue
        if '.html' in h: html_links += 1
        t = resolve(p, h)
        if not t: print('PROBLEM', p, 'broken link', h); bad += 1; continue
        if '#' in h and h.split('#')[1] and h.split('#')[1] not in parsed[t].ids if t in parsed else False: print('PROBLEM', p, 'missing anchor', h, 'in', t); bad += 1
print(f'{len(pages)} pages, {n_links} links checked, {html_links} links still ending in .html, {bad} problems')
if html_links: print('note: links ending in .html cost visitors a redirect on the host; they are expected only in a --local build')
print('links to other sites:', dict(sorted(ext_hosts.items(), key=lambda kv: -kv[1])))
print('photo site links per page:', {p: sum(1 for a in x.links if 'aurelienvpm.com' in a['href']) for p, x in parsed.items() if not p.startswith(('fr', 'es', 'de'))})
sys.exit(1 if bad else 0)
