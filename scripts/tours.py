"""Attach exact pinned source spans to the authored bilingual walkthroughs."""
import argparse
import csv
import json
from pathlib import Path
from catalog import ROOT, read_source


def build(source_root):
    pins = json.loads((ROOT / 'sources.lock.json').read_text())
    catalog = {r[0] + '-' + r[2]: (r[0], r[1]) for r in csv.reader((ROOT / 'scripts/catalog.tsv').open(), delimiter='\t')}
    tours = json.loads((ROOT / 'content/tours.json').read_text())
    for tour in tours:
        repo, path = catalog[tour['proof']]
        lines = read_source(source_root, repo, path, pins[repo]).splitlines()
        for node in tour['nodes']:
            start, end = node['lines']
            if not 1 <= start <= end <= len(lines):
                raise ValueError(f'Invalid source span in {tour["id"]}/{node["id"]}')
            node['code'] = '\n'.join(lines[start - 1:end])
    return 'const walkthroughs = ' + json.dumps(tours, ensure_ascii=False, separators=(',', ':')) + ';\n'


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--source-root', type=Path, default=ROOT / 'sources')
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    output = build(args.source_root)
    target = ROOT / 'docs/tours.js'
    if args.check:
        if target.read_text() != output:
            raise SystemExit('tours.js needs regeneration')
        print('Tour excerpts match pinned sources')
    else:
        target.write_text(output)
        print('Built docs/tours.js')
