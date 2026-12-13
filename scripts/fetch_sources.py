"""Fetch only the files used by the atlas into an isolated, hash-checked cache."""
import argparse
import base64
import hashlib
import json
import re
import time
from pathlib import Path
from urllib.parse import quote
from urllib.request import Request, urlopen

from catalog import ROOT


def download(pin, path):
    url, revision = pin['url'].removesuffix('.git'), pin['commit']
    if not re.fullmatch('[0-9a-f]{40}', revision):
        raise ValueError('A full commit ID is required')
    gist = re.fullmatch('https://gist[.]github[.]com/([0-9a-f]+)', url)
    repo = re.fullmatch('https://github[.]com/([a-zA-Z0-9_.-]+/[a-zA-Z0-9_.-]+)', url)
    if gist:
        endpoint = f'https://api.github.com/gists/{gist[1]}/{revision}'
    elif repo:
        endpoint = f'https://api.github.com/repos/{repo[1]}/contents/{quote(path)}?ref={revision}'
    else:
        raise ValueError(f'Unsupported upstream {url}')
    request = Request(endpoint, headers={'User-Agent': 'ProofWalk-source-check'})
    for attempt in range(3):
        try:
            with urlopen(request, timeout=20) as response:
                data = json.load(response)
            if gist:
                entry = data['files'][path]
                if entry.get('truncated'):
                    raise ValueError('Gist truncated. Use the pinned checkout instead.')
                return entry['content'].encode()
            return base64.b64decode(data['content'])
        except OSError:
            if attempt == 2:
                raise
            time.sleep(1 + attempt)


def fetch(destination):
    pins = json.loads((ROOT / 'sources.lock.json').read_text())
    hashes = json.loads((ROOT / 'content/source-hashes.json').read_text())
    for name, record in hashes.items():
        repo, path = name.split('/', 1)
        target = (destination / name).resolve()
        if not target.is_relative_to(destination.resolve()):
            raise ValueError(f'Invalid destination for {name}')
        if record['revision'] != pins[repo]['commit']:
            raise ValueError(f'Revision mismatch for {name}')
        exists = target.exists()
        data = target.read_bytes() if exists else download(pins[repo], path)
        if hashlib.sha256(data).hexdigest() != record['sha256']:
            raise ValueError(f'Unexpected bytes for {name}. No files were overwritten.')
        if not exists:
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open('xb') as stream:
                stream.write(data)
        print(f'Checked {name}', flush=True)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--destination', type=Path, default=ROOT / '.proofwalk-sources')
    fetch(parser.parse_args().destination)
