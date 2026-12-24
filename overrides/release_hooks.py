"""The publisher copies only due articles. Navigation follows the files in this build."""
from pathlib import Path
import re
from urllib.parse import urlsplit

from mkdocs.exceptions import PluginError
from mkdocs.plugins import event_priority
import yaml

OS = ('parallelism-and-concurrency', 'memory', 'disk', 'network')
LANGS = ('en', 'ru')
HOUSES = ('second-nine',)
LINK = re.compile(r'<a\b[^>]*?\bhref="([^"]*)"[^>]*>(.*?)</a>', re.S)
NEXT = re.compile(r'\[([^\[\]\n]+)\]\(((?:\./)?[\w-]+\.(?:md|html)(?:#[^\s)]*)?)\)')


def present(root):
    live = []
    for n, slug in enumerate(OS, 6):
        files = [root / lang / (slug + '.md') for lang in LANGS]
        if not any(p.is_file() for p in files):
            continue
        if n != 6 + len(live) or not all(p.is_file() for p in files):
            raise PluginError(f'Block {n}: missing previous block or translation')
        dates = set()
        for p in files:
            meta = yaml.safe_load(p.read_text(encoding='utf-8').split('---', 2)[1])
            if meta.get('block') != n:
                raise PluginError(f'{p}: expected block {n}')
            dates.add(meta.get('publish_at'))
        if len(dates) != 1:
            raise PluginError(f'{slug}: publication dates differ')
        live.append(slug)
    return live


def articles(root, live):
    """Other articles of the sections: front matter "section: N". They follow the blocks in the navigation."""
    found = {}
    for lang in LANGS:
        for p in (root / lang).glob('*.md'):
            head = p.read_text(encoding='utf-8').split('---', 2)
            meta = yaml.safe_load(head[1]) if len(head) == 3 and not head[0].strip() else None
            if meta and meta.get('section'):
                found.setdefault(p.stem, {})[lang] = (meta['section'], str(meta.get('publish_at', '')))
    for slug, langs in found.items():
        if len(langs) != len(LANGS) or len(set(langs.values())) != 1:
            raise PluginError(f'{slug}: missing translation or different section and date')
        if langs['en'][0] not in range(1, 6 + len(live)):
            raise PluginError(f'{slug}: section {langs["en"][0]} is not published')
    return sorted(found, key=lambda s: (*found[s]['en'], s))


def on_config(config):
    root = Path(config.docs_dir)
    live = present(root)
    others = articles(root, live)
    series = next(row['The First Nine'] for row in config.nav if 'The First Nine' in row)
    # Private previews can already have entries for these pages.
    entries = [s + '.md' for s in (*OS, *others)]
    series[:] = [p for p in series if p not in entries]
    series.extend(s + '.md' for s in (*live, *others))
    config.extra['released_os'] = live
    houses = []
    for slug in HOUSES:
        count = sum((root / lang / (slug + '.md')).is_file() for lang in LANGS)
        if count == 1:
            raise PluginError(f'{slug}: missing landing page translation')
        if count:
            houses.append(slug)
            entry = slug + '.md'
            if entry not in config.nav:
                config.nav.insert(config.nav.index({'Dashboards': 'dashboards.md'}), entry)
    config.extra['released_houses'] = houses
    return config


def pending(target, config):
    url = urlsplit(target)
    if url.scheme or url.netloc:
        return False
    path = Path(url.path)
    if path.suffix not in ('.md', '.html'):
        return False
    if str(path.parent) in ('.', '..', 'ru', '../ru', '/The-Last-of-9s', '/The-Last-of-9s/ru'):
        return ((path.stem in OS and path.stem not in config.extra['released_os']) or
                (path.stem in HOUSES and path.stem not in config.extra['released_houses']))
    return False


def on_page_markdown(markdown, *, page, config, **kwargs):
    if page.meta.get('block') == 5 and OS[0] in config.extra['released_os']:
        for phrase in ('параллелизм и конкурентность на уровне CPU',
                       'parallelism and concurrency at CPU level'):
            markdown = markdown.replace(phrase + '.', f'[{phrase}]({OS[0]}.md).', 1)
    return NEXT.sub(lambda m: m[1] if pending(m[2], config) else m[0], markdown)


def on_page_content(html, *, config, **kwargs):
    # Raw HTML links and reference-style Markdown links.
    return LINK.sub(lambda m: m[2] if pending(m[1], config) else m[0], html)


@event_priority(-200)
def on_post_page(output, *, page, config, **kwargs):
    slug = Path(page.file.src_uri).stem
    scripts = []
    styles = []
    if slug == 'city':
        scripts = ['rough.js', 'blog-plate.js', 'skyline.js']
        styles = ['blog-map.css']
    elif slug in OS or page.meta.get('section'):
        # Keep older private preview builds that inject the engines themselves.
        assets = Path(config.docs_dir) / 'assets'
        if (assets / 'scripts' / (slug + '_scenes.js')).is_file():
            scripts = [slug + '_scenes.js']
            styles = [slug + '_scenes.css']
    if not scripts:
        return output
    prefix = re.search(r'<script[^>]+src="([^"]*assets/)scripts/series-floors\.js', output)
    if not prefix:
        raise PluginError(f'{slug}: series renderer missing')
    base = prefix[1]
    css = ''.join(f'<link rel="stylesheet" href="{base}styles/{s}">' for s in styles)
    js = ''.join(f'<script src="{base}scripts/{s}"></script>' for s in scripts)
    return output.replace('</head>', css + '</head>', 1).replace('</body>', js + '</body>', 1)
