"""Build a reproducible local reader archive from the checked-in website."""
import argparse
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]


def package(target):
    docs = ROOT / 'docs'
    files = [(p, p.relative_to(docs)) for p in docs.rglob('*')
             if p.is_file() and p.name != '.nojekyll' and p.suffix in
             {'.css', '.js', '.html', '.svg', '.png', '.gif', '.txt', '.woff2'}]
    files.extend((ROOT / path, Path(path)) for path in ('sources.lock.json', 'content/source-hashes.json'))
    with ZipFile(target, 'w') as archive:
        for file, relative in sorted(files):
            info = ZipInfo('ProofWalk/' + relative.as_posix())
            info.external_attr = 0o100644 << 16
            archive.writestr(info, file.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
    print(f'Packaged {len(files)} files in {target}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path, nargs='?', default=ROOT / 'ProofWalk-offline.zip')
    package(parser.parse_args().output)
