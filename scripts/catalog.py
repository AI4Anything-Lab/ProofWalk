"""Build a deterministic textual source index from pinned Lean checkouts.

This parser records lexical references and file imports. Lean elaboration is outside
its scope. Generated files are committed so visitors need no toolchain or network.
"""
import argparse
import hashlib
import csv
import json
import re
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1]
DECL = re.compile(r"^(?:(?:private|protected|public|noncomputable|unsafe)\s+)*(?:theorem|lemma|def|abbrev)\s+([\w.'₀-₉]+)", re.M)


def mask_comments(source):
    """Preserve positions while masking nested Lean comments and string literals."""
    out, i, depth, string = [], 0, 0, False
    while i < len(source):
        if depth:
            if source[i:i + 2] == '/-':
                depth += 1
                out.extend('  ')
                i += 2
            elif source[i:i + 2] == '-/':
                depth -= 1
                out.extend('  ')
                i += 2
            else:
                out.append('\n' if source[i] == '\n' else ' ')
                i += 1
        elif string:
            char = source[i]
            out.append('\n' if char == '\n' else ' ')
            i += 1
            if char == '\\' and i < len(source):
                out.append(' ')
                i += 1
            elif char == '"':
                string = False
        elif source[i:i + 2] == '/-':
            depth = 1
            out.extend('  ')
            i += 2
        elif source[i:i + 2] == '--':
            end = source.find('\n', i)
            end = len(source) if end < 0 else end
            out.extend(' ' * (end - i))
            i = end
        elif source[i] == '"':
            string = True
            out.append(' ')
            i += 1
        else:
            out.append(source[i])
            i += 1
    return ''.join(out)


def index_source(source, name):
    lines = source.splitlines()
    masked = mask_comments(source)
    matches = list(DECL.finditer(masked))
    entries = {}
    for pos, match in enumerate(matches):
        start = masked.count('\n', 0, match.start())
        stop = masked.count('\n', 0, matches[pos + 1].start()) if pos + 1 < len(matches) else len(lines)
        # End at the first following top-level command or comment. Tactics stay indented.
        for j in range(start + 1, stop):
            if lines[j] and not lines[j][0].isspace() and not lines[j].startswith(('|', 'where', ':=')):
                stop = j
                break
        while stop > start and not lines[stop - 1].strip():
            stop -= 1
        entries[match[1]] = {'start': start, 'stop': stop}
    if name not in entries:
        raise ValueError(f'Declaration not found: {name}')
    dependencies = {}
    clean_lines = masked.splitlines()
    for label, entry in entries.items():
        body = '\n'.join(clean_lines[entry['start']:entry['stop']])
        dependencies[label] = [other for other, loc in entries.items() if loc['start'] < entry['start'] and
                               re.search(r"(?<![\w'])" + re.escape(other) + r"(?![\w'])", body)]
    reached = {name}
    pending = [name]
    while pending:
        for other in dependencies[pending.pop()]:
            if other not in reached:
                reached.add(other)
                pending.append(other)
    nodes = []
    for label in [name] + sorted(reached - {name}, key=lambda n: entries[n]['start']):
        loc = entries[label]
        end = min(loc['stop'], loc['start'] + 64)
        nodes.append(dict(label=label, line=loc['start'] + 1, endLine=end,
                          code='\n'.join(lines[loc['start']:end]),
                          truncated=end < loc['stop'], kind='theorem' if label == name else 'reference'))
    for i, line in enumerate(clean_lines[:entries[name]['start']]):
        if match := re.match(r'^(?:public )?import\s+([\w.]+)', line):
            nodes.append(dict(label=match[1], line=i + 1, endLine=i + 1,
                              code=lines[i], truncated=False, kind='import'))
    edges = [[other, label] for label in reached for other in dependencies[label] if other in reached]
    edges.sort()
    return nodes, edges


def read_source(source_root, repo, path, pin):
    source = (source_root / repo / path).read_bytes()
    hashes = json.loads((ROOT / 'content/source-hashes.json').read_text())
    expected = hashes[repo + '/' + path]
    if expected['revision'] != pin['commit']:
        raise ValueError(f'{repo}: source hash revision differs from sources.lock.json')
    if hashlib.sha256(source).hexdigest() != expected['sha256']:
        raise ValueError(f'{repo}/{path}: source content differs from pinned snapshot')
    return source.decode()


def build(source_root):
    pins = json.loads((ROOT / 'sources.lock.json').read_text())
    rows = []
    for row in csv.reader((ROOT / 'scripts/catalog.tsv').open(), delimiter='\t'):
        repo, path, name, en, zh, title, title_zh, intro, intro_zh = row
        actual = pins[repo]['commit']
        source = read_source(source_root, repo, path, pins[repo])
        nodes, edges = index_source(source, name)
        base = pins[repo]['url'].removesuffix('.git')
        url = base + '/blob/' + actual + '/' + quote(path)
        if 'gist.github' in base:
            url = base + '/' + actual + '#file-397-lean'
        rows.append(dict(id=repo + '-' + name, repo=repo, area=[en, zh], title=[title, title_zh],
                         intro=[intro, intro_zh], path=path, url=url, sha=actual,
                         lineCount=len(source.splitlines()), nodes=nodes, edges=edges))
    return 'const collection = ' + json.dumps(rows, ensure_ascii=False, separators=(',', ':')) + ';\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-root', type=Path, default=ROOT / 'sources')
    parser.add_argument('--check', action='store_true', help='Check committed output without writing')
    args = parser.parse_args()
    result = build(args.source_root)
    target = ROOT / 'docs/catalog.js'
    if args.check:
        if target.read_text() != result:
            raise SystemExit('catalog.js needs regeneration')
        print('Catalog matches pinned sources')
    else:
        target.write_text(result)
        print('Built docs/catalog.js')
