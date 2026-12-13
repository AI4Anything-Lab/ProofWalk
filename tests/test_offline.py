import sys
import tempfile
import unittest
from html.parser import HTMLParser
from pathlib import Path
from posixpath import dirname, join, normpath
from urllib.parse import urlsplit
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / 'scripts'))
from offline import package


class LocalLinks(HTMLParser):
    def __init__(self):
        super().__init__()
        self.paths = []

    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('src', 'href') and value:
                link = urlsplit(value)
                if not link.scheme and not link.netloc and link.path:
                    self.paths.append(link.path)


class OfflineTest(unittest.TestCase):
    def test_repeatable_build_with_local_links_and_source_pins(self):
        with tempfile.TemporaryDirectory() as folder:
            a = Path(folder) / 'a.zip'
            b = Path(folder) / 'b.zip'
            package(a)
            package(b)
            self.assertEqual(a.read_bytes(), b.read_bytes())
            with ZipFile(a) as archive:
                self.assertIsNone(archive.testzip())
                names = archive.namelist()
                self.assertEqual(len(names), len(set(names)))
                for path in ('index.html', 'tours.js', 'archive/index.html',
                             'notices/index.html', 'notices/Apache-2.0.txt', 'observatory.js',
                             'film.js', 'geometry.js', 'plots.js', 'observatory.css',
                             'assets/manrope-latin-wght-normal.woff2',
                             'assets/instrument-serif-latin-400-italic.woff2',
                             'notices/manrope.txt', 'notices/instrument-serif.txt'):
                    self.assertIn('ProofWalk/' + path, names)
                for path in ('sources.lock.json', 'content/source-hashes.json'):
                    self.assertEqual(archive.read('ProofWalk/' + path), (ROOT / path).read_bytes())
                for name in names:
                    self.assertTrue(name.startswith('ProofWalk/'))
                    if name.endswith('.html'):
                        links = LocalLinks()
                        links.feed(archive.read(name).decode())
                        for path in links.paths:
                            self.assertIn(normpath(join(dirname(name), path)), names, name)
