"""The publisher copies only due articles. Navigation follows the files in this build."""
from pathlib import Path
import re
from urllib.parse import urlsplit

from mkdocs.exceptions import PluginError
from mkdocs.plugins import event_priority
import yaml

OS = ('parallelism-and-concurrency', 'memory', 'disk', 'network')
LANGS = ('en', 'ru')
BUILDINGS = ('next', 'radar', 'pulse')  # the ones with a lock on the blog map, overrides/partials/blog-map.html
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


def marked(root, key):
    """Pages with this key in front matter: {slug: value}. Both languages, one value and one date."""
    found = {}
    for lang in LANGS:
        for p in (root / lang).glob('*.md'):
            head = p.read_text(encoding='utf-8').split('---', 2)
            meta = yaml.safe_load(head[1]) if len(head) == 3 and not head[0].strip() else None
            if meta and meta.get(key):
                found.setdefault(p.stem, {})[lang] = (meta[key], str(meta.get('publish_at', '')))
    for slug, langs in found.items():
        if len(langs) != len(LANGS) or len(set(langs.values())) != 1:
            raise PluginError(f'{slug}: missing translation or different {key} and date')
    return found


def landings(root):
    """The main page of a section opens its building on the map: front matter "building: <icon>"."""
    opened = {}
    for slug, langs in marked(root, 'building').items():
        icon = langs['en'][0]
        if icon not in BUILDINGS:
            raise PluginError(f'{slug}: no building "{icon}" on the map')
        if icon in opened:
            raise PluginError(f'{slug} and {opened[icon]} open the same building')
        opened[icon] = slug
    return {icon: opened[icon] for icon in BUILDINGS if icon in opened}


def articles(root, live):
    """Other articles of the sections: front matter "section: N". They follow the blocks in the navigation."""
    found = marked(root, 'section')
    for slug, langs in found.items():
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
    config.extra['opened_buildings'] = landings(root)
    for slug in config.extra['opened_buildings'].values():
        entry = slug + '.md'
        if entry not in config.nav:
            config.nav.insert(config.nav.index({'Dashboards': 'dashboards.md'}), entry)
    return config


def pending(target, config):
    url = urlsplit(target)
    if url.scheme or url.netloc:
        return False
    path = Path(url.path)
    if path.suffix not in ('.md', '.html'):
        return False
    if str(path.parent) in ('.', '..', 'ru', '../ru', '/The-Last-of-9s', '/The-Last-of-9s/ru'):
        return path.stem in OS and path.stem not in config.extra['released_os']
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
