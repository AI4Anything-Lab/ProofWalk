"""Extract display excerpts, module imports and same-file references from pinned Lean sources."""
import csv
import json
import re
from pathlib import Path
from urllib.parse import quote
root = Path(__file__).resolve().parents[1]
pins = json.loads((root / 'sources.lock.json').read_text())
decl = re.compile(r'^(?:(?:private|protected|public|noncomputable) )*(?:theorem|lemma|def|abbrev) ([\w.\'₀-₉]+)')
rows = []
for row in csv.reader((root / 'scripts/catalog.tsv').open(), delimiter='\t'):
    repo, path, name, en, zh, title, title_zh, intro, intro_zh = row
    source = root / 'sources' / repo / path
    lines = source.read_text().splitlines()
    names = {m[1]: i for i, line in enumerate(lines) if (m := decl.match(line))}
    start = names[name]
    def excerpt(i, limit):
        end = next((j for j in range(i+1,len(lines)) if lines[j] and not lines[j][0].isspace() and not lines[j].startswith(('|','where',':='))),len(lines))
        return '\n'.join(lines[i:min(end,i+limit)]).strip()
    body = excerpt(start,10000)
    file_url = pins[repo]['url'].removesuffix('.git') + '/blob/' + pins[repo]['commit'] + '/' + quote(path)
    if 'gist.github' in file_url:
        file_url = pins[repo]['url'].removesuffix('.git') + '/' + pins[repo]['commit'] + '#file-397-lean'
    def node(label, i, code, kind):
        return dict(label=label,line=i+1,code=code,kind=kind)
    nodes = [node(name,start,excerpt(start,18),'theorem')]
    for local,i in names.items():
        if i < start and re.search(r'(?<![\w\'])'+re.escape(local)+r'(?![\w\'])',body):
            nodes.append(node(local,i,excerpt(i,8),'reference'))
    for i,line in enumerate(lines[:start]):
        if m := re.match(r'^(?:public )?import\s+([\w.]+)',line):
            nodes.append(node(m[1],i,line,'import'))
    rows.append(dict(id=repo+'-'+name,repo=repo,area=[en,zh],title=[title,title_zh],intro=[intro,intro_zh],path=path,url=file_url,sha=pins[repo]['commit'],nodes=nodes))
(root/'docs/catalog.js').write_text('const collection = '+json.dumps(rows,ensure_ascii=False,separators=(',',':'))+';\n')
