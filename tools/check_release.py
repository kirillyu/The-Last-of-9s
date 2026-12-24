"""Stop a broken release before the publisher pushes or CI deploys."""
import json
from datetime import datetime, timezone
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit, unquote
import sys
import re
import yaml

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'overrides'))
from release_hooks import LANGS, OS, articles, landings, present

SITE = ROOT / 'site'
DOCS = ROOT / 'docs'


def require(ok, message):
    if not ok:
        raise SystemExit('Release check: ' + message)


class Document(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links, self.assets, self.ids, self.cards, self.scenes = [], [], set(), [], []
        self.body_links = []
        self.labels = {}
        self.heights = {}
        self.label = None
        self.in_article = False
        self.floors = None
        self.reading_floors = False
        self.others = {}
        self.reading_others = False
        self.back = None
        self.feed(path.read_text(encoding='utf-8'))
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'article':
            self.in_article = True
        if 'id' in a:
            self.ids.add(a['id'])
        if tag == 'script' and a.get('class') == 'tl9-floors__pages':
            self.reading_floors = True
        if tag == 'script' and a.get('class') == 'tl9-floors__articles':
            self.reading_others = True
        if tag == 'a' and a.get('class') == 'is-back':
            self.back = a['href']
        if tag == 'a' and 'href' in a:
            self.links.append(a['href'])
            if a.get('class') == 'sky' and 'data-height' in a:
                self.heights[a['href']] = a['data-height']
            for kind in ('sky', 'md-tabs__link'):
                if kind in a.get('class', '').split():
                    self.label = (kind, a['href'])
                    self.labels[self.label] = ''
                    break
            if self.in_article:
                self.body_links.append(a['href'])
            if a.get('class') == 'post-link':
                self.cards.append(a['href'])
        if tag in ('img','script') and a.get('src'):
            self.assets.append(a['src'])
        if tag == 'link' and a.get('rel') == 'stylesheet':
            self.assets.append(a['href'])
        if 'data-scene' in a:
            self.scenes.append(a['data-scene'])

    def handle_data(self, data):
        if self.label:
            self.labels[self.label] += data
        if self.reading_floors:
            self.floors = set(json.loads(data))
        if self.reading_others:
            self.others = json.loads(data)

    def handle_endtag(self, tag):
        if tag == 'a':
            self.label = None
        if tag == 'article':
            self.in_article = False
        if tag == 'script':
            self.reading_floors = self.reading_others = False


def check():
    live = present(DOCS)
    others = articles(DOCS, live)
    opened = landings(DOCS)
    expected = {str(i) for i in range(1, 6 + len(live))}
    docs = {p.resolve(): Document(p) for lang in (SITE, SITE/'ru') for p in lang.glob('*.html')}
    for lang in LANGS:
        folder = SITE if lang == 'en' else SITE/lang
        def page(slug):
            path = folder / (slug + '.html')
            require(path in docs, f'{path} missing')
            return docs[path]
        for s in ('city', 'first-nine', 'application-footprint', *live):
            require(page(s).floors == expected, f'{lang}/{s} has wrong floors')
        require('city.html' in page('index').links, f'{lang}: no map in navigation')
        require('first-nine.html' in page('city').links, f'{lang}: no series on map')
        require('city.html' not in page('blog').cards, 'map became a post')
        for house in opened.values():
            page(house)
            href = house + '.html'
            sky = page('city').labels.get(('sky', href))
            tab = page('index').labels.get(('md-tabs__link', href))
            require(sky and sky.strip() and tab and sky.split() == tab.split(),
                    f'{lang}/{house}: map and navigation titles differ')
            height = page('city').heights.get(href, '')
            require(re.fullmatch('[1-9][0-9]*', height) and
                    height == docs[SITE/'city.html'].heights.get(href),
                    f'{lang}/{house}: invalid or inconsistent floor count')
        buildings = {href for kind, href in page('city').labels if kind == 'sky'}
        require(buildings == {s+'.html' for s in ('index', 'first-nine', 'dashboards', 'about', *opened.values())},
                f'{lang}: wrong open buildings on the map')
        listed = {p['slug']: p for s in page('city').others.values() for p in s['posts']}
        require(set(listed) == set(others), f'{lang}: wrong articles around the sections')
        for s in others:
            require(page(s).back, f'{lang}/{s}: no way back to the article of the section')
            main = page(page(s).back.removesuffix('.html'))
            require(main.others == page('city').others, f'{lang}/{s}: the article of the section does not know it')
            require(not listed[s]['from'] or listed[s]['from'] in main.ids, f'{lang}/{s}: grows_from is not a heading there')
        for s in OS[len(live):]:
            require(not any(SITE.glob('assets/**/'+s+'_*')), f'premature assets for {s}')
            require(not (folder/(s+'.html')).exists(), f'premature page {s}')
        previous = 'application-footprint'
        for s in live:
            src = DOCS/lang/(s+'.md')
            meta = yaml.safe_load(src.read_text().split('---', 2)[1])
            date = datetime.fromisoformat(str(meta.get('publish_at','')).replace('Z','+00:00'))
            require(date.tzinfo and date <= datetime.now(timezone.utc), f'{src} not due')
            require(s+'.html' in page('blog').cards, f'{lang}: missing blog card {s}')
            require(s+'.html' in page(previous).body_links, f'{lang}: no link from {previous} to {s}')
            article = page(s)
            require(previous+'.html' in article.body_links, f'{lang}: no link back from {s}')
            require(article.scenes, f'{lang}/{s}: no scenes')
            for suffix in ('_cover.webp', '_scenes.js', '_scenes.css'):
                require(any(a.endswith('/'+s+suffix) for a in article.assets), f'{lang}/{s}: missing {suffix}')
            script = (DOCS/'assets/scripts'/(s+'_scenes.js')).read_text()
            for scene in article.scenes:
                require(re.search(r'\b'+re.escape(scene)+r'\s*:',script), f'{lang}/{s}: unknown scene {scene}')
            previous = s
    for path, doc in docs.items():
        for href in doc.links + doc.assets:
            url = urlsplit(href)
            if url.scheme or url.netloc or not url.path:
                continue
            if url.path.startswith('/The-Last-of-9s/'):
                target = SITE / unquote(url.path[len('/The-Last-of-9s/'):])
            else:
                target = path.parent / unquote(url.path)
            target = target.resolve()
            if target.is_dir():
                target /= 'index.html'
            require(target.is_relative_to(SITE) and target.is_file(), f'{path.name}: broken link {href}')
            if url.fragment and target in docs and (target.stem in OS or path.stem in OS):
                require(unquote(url.fragment) in docs[target].ids, f'{path}: missing anchor {href}')
    print(f'Release check OK. RU and EN, {len(expected)} floors, {len(docs)} pages')


if __name__ == '__main__':
    check()
