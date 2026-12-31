#!/usr/bin/env python3
"""Build sitemap.xml (for search engines), llms.txt (index for AI tools) and llms-full.txt (all text) from the pages.

Usage: python3 tools/build-search-files.py     Run after changing any page, then commit the three files.
"""
import re
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin

ROOT = Path(__file__).resolve().parent.parent
BASE = 'https://spot-anmol.github.io/website/'
SKIP = {'svg', 'form', 'script', 'style', 'figure', 'iframe', 'object', 'button', 'noscript'}
BLOCK = {'p', 'div', 'section', 'article', 'li', 'ul', 'ol', 'dl', 'dt', 'dd', 'blockquote', 'figcaption', 'main', 'header', 'aside', 'table', 'tr'}


class Page(HTMLParser):
    """Collects the title, description and the text of <main> as Markdown."""

    def __init__(self, url):
        super().__init__(convert_charrefs=True)
        self.url, self.out, self.skip, self.inside = url, [], 0, False
        self.title = self.description = self.canonical = ''
        self.in_title, self.links, self.heading = False, [], None

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title' and not self.inside:
            self.in_title = True
        if tag == 'meta' and a.get('name') == 'description':
            self.description = a['content']
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical = a['href']
        if tag == 'main':
            self.inside = True
        if not self.inside:
            return
        if tag in SKIP:
            self.skip += 1
        if self.skip:
            return
        if re.fullmatch('h[1-6]', tag):
            self.out.append('\n\n' + '#' * (int(tag[1]) + 1) + ' ')
            self.heading = len(self.out)
        elif tag == 'li':
            self.out.append('\n- ')
        elif tag == 'br':
            self.out.append(' ')
        elif tag in BLOCK:
            self.out.append('\n\n')
        elif tag == 'code':
            self.out.append('`')
        elif tag == 'a':
            href = a.get('href', '')
            self.links.append((len(self.out), '' if href.startswith('#') or 'btn-quiet' in a.get('class', '') else urljoin(self.url, href)))

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'main':
            self.inside = False
        if not self.inside:
            return
        if tag in SKIP:
            self.skip -= 1
            return
        if self.skip:
            return
        if tag == 'code':
            self.out.append('`')
        elif tag == 'a' and self.links:
            start, href = self.links.pop()
            text = ' '.join(''.join(self.out[start:]).split())
            del self.out[start:]
            self.out.append(f'[{text}]({href})' if href and text else '')
        elif re.fullmatch('h[1-6]', tag) or tag in BLOCK:
            self.out.append('\n\n' if tag != 'li' else '\n')

    def handle_data(self, data):
        if self.in_title:
            self.title += data
        elif self.inside and not self.skip:
            self.out.append(re.sub(r'\s+', ' ', data))

    def markdown(self):
        text = ''.join(self.out)
        text = re.sub(r'[ \t]*\n[ \t]*', '\n', text)
        text = re.sub(r'\n- \s+', '\n- ', text)
        text = re.sub(r'\n{3,}', '\n\n', text)
        text = re.sub(r'\n-\s*(?=\n)', '', text)
        text = re.sub(r'(?<=\n)(- [^\n]+)\n+(?=- )', r'\1\n', text)
        return text.strip()


def read(path):
    page = Page(BASE + ('' if path == 'index.html' else path))
    page.feed((ROOT / path).read_text(encoding='utf8'))
    page.title = re.sub(r': selected work by Anmol Gupta$|\s+[—·|-]\s+Anmol Gupta$', '', re.sub(r'\s+[—·|-]\s+Anmol Gupta$', '', page.title.strip()))
    if path == 'index.html':
        page.title = 'Homepage'
    assert page.canonical == page.url, f'{path}: canonical link should be {page.url}'
    return page


def linked(path, folder):
    """Pages of a folder in the order a listing page links to them, then any it leaves out."""
    found = re.findall(rf'href="(?:\.\./)?({folder}/[^"#]+\.html)', (ROOT / path).read_text(encoding='utf8'))
    every = sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / folder).glob('*.html'))
    return list(dict.fromkeys(found + every))


SECTIONS = [
    ('Profile', ['index.html', 'pages/resume.html', 'pages/awards.html']),
    ('Selected work', linked('index.html', 'selected-work')),
    ('Writing', ['pages/blog.html'] + linked('pages/blog.html', 'posts')),
]
pages = {p: read(p) for _, paths in SECTIONS for p in paths}
missing = {p.relative_to(ROOT).as_posix() for d in ('.', 'pages', 'posts', 'selected-work') for p in (ROOT / d).glob('*.html') if not p.name.startswith('google')} - set(pages)
assert not missing, f'pages left out: {missing}'

head = f'# Anmol Gupta\n\n> {pages["index.html"].description}\n'
index = [head]
for name, paths in SECTIONS:
    index.append(f'\n## {name}\n\n' + ''.join(f'- [{pages[p].title}]({pages[p].url}): {pages[p].description}\n' for p in paths))
index.append(f'\n## Optional\n\n- [Resume PDF]({BASE}assets/docs/anmol-gupta-resume.pdf): one-page resume to download\n'
             f'- [Full resume PDF]({BASE}assets/docs/anmol-gupta-resume-full.pdf): two-page resume to download\n'
             f'- [Full text]({BASE}llms-full.txt): the text of every page in one file\n')
(ROOT / 'llms.txt').write_text(''.join(index), encoding='utf8')

full = [head] + [f'\n---\n\nSource: {pages[p].url}\n\n{pages[p].markdown()}\n' for _, paths in SECTIONS for p in paths]
(ROOT / 'llms-full.txt').write_text(''.join(full), encoding='utf8')
(ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
                                  + ''.join(f'  <url><loc>{page.url}</loc></url>\n' for page in pages.values()) + '</urlset>\n', encoding='utf8')
print(f'{len(pages)} pages: sitemap.xml, llms.txt and llms-full.txt written')
