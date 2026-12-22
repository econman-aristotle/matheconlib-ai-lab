"""Only read public repository metadata and archives. Never check out or run upstream code."""
import concurrent.futures
import http.client
import json
import os
import re
import subprocess
import time
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent
WEB = ROOT if (ROOT / "sources.json").exists() else ROOT.parent / "web"
PINNED = {r["repo"]: r for r in json.loads((WEB / "sources.json").read_text())}
REGISTRY = ROOT / "registry.json"
QUERIES = [
    "economics", "econometrics", "microeconomics", "macroeconomics", "economic",
    '"game theory"', '"mechanism design"', '"social choice"', '"causal inference"',
    '"auction"', '"market design"', '"matching market"', '"nash equilibrium"',
    '"regression"', '"welfare economics"', '"monetary policy"', '"optimal taxation"',
    '"treatment effect"', '"decision theory"', '"financial economics"', '"economic growth"',
    '"industrial organization"', '"difference in differences"', '"instrumental variables"',
    'user:LeanEconomics', 'user:kajitetsuya', 'topic:econometrics', 'topic:economics',
    '"economics" Lean in:name,description,topics','"econometrics" Lean in:name,description,topics',
    '"public goods"', '"contract theory"', '"social welfare"', '"general equilibrium"',
    '"revealed preference"', '"asset pricing"', '"voting theory"', '"econometric theory"',
    '"comparative statics"', '"political economy"', '"labour economics"', '"causal identification"',
]
VALID = re.compile(r'[A-Za-z0-9][A-Za-z0-9-]{0,38}/[A-Za-z0-9_.-]{1,100}')
MAX_BYTES = 256 << 20

def valid(repo):
    return VALID.fullmatch(repo) and repo.split('/')[1] not in {'.','..'}

def fetch(url,limit=4 << 20):
    req = urllib.request.Request(url, headers={'User-Agent':'EconSolve-Observatory/1.0 (+https://econsolve.com/)'})
    with urllib.request.urlopen(req, timeout=45) as res:
        data = res.read(limit+1)
        if len(data)>limit:
            raise ValueError('download limit')
        return data

def discover(previous=(), delay=6.5, notify=None):
    names = {r.lower():r for r in [*previous, *json.loads(REGISTRY.read_text()), *PINNED] if valid(r)}
    failed = []
    for term in QUERIES:
        q = term + (' language:Lean' if 'Lean in:' not in term else '')
        for page in range(1,11):
            start = time.monotonic()
            try:
                data = json.loads(fetch('https://api.github.com/search/repositories?' +
                    urllib.parse.urlencode(dict(q=q, per_page=100,page=page))))
                for r in data['items']:
                    name = r['full_name']
                    if valid(name) and not r['fork'] and not r['private'] and name.lower() not in names:
                        names[name.lower()] = name
                        if notify:
                            notify(name)
                if data.get('incomplete_results') or data['total_count']>1000:
                    failed.append(term)
                if page*100 >= data['total_count']:
                    break
            except Exception:
                failed.append(term)
                break
            finally:
                time.sleep(max(0,delay-(time.monotonic()-start)))
    return sorted(names.values(),key=str.lower), sorted(set(failed))

def head(repo):
    if not valid(repo):
        raise ValueError('invalid repository')
    sha = subprocess.check_output(['git','-c','credential.helper=','-c','http.followRedirects=false',
        'ls-remote','https://github.com/'+repo+'.git','HEAD'], stderr=subprocess.DEVNULL,
        timeout=40, env={'GIT_TERMINAL_PROMPT':'0', **{k:v for k,v in os.environ.items()
            if k.lower() in ('https_proxy','http_proxy','no_proxy','path','ssl_cert_file')}}).decode().split()[0]
    if not re.fullmatch('[a-f0-9]{40}',sha):
        raise ValueError('invalid SHA')
    return sha

def download(repo,sha):
    if not valid(repo) or not re.fullmatch('[a-f0-9]{40}',sha):
        raise ValueError('bad revision')
    url='https://codeload.github.com/'+repo+'/zip/'+sha
    # Fail gracefully on very large archives and retry transient disconnects.
    if repo=='Fernadoo/econcs-lab' and sha=='3e51a171de6642bd52db1451c19e0ad32c49ad12':
        raise ValueError('source exceeds scan limit')
    try:
        return fetch(url,MAX_BYTES)
    except http.client.IncompleteRead:
        return fetch(url,MAX_BYTES)

if __name__=='__main__':
    import sys
    cache = Path(sys.argv[1])
    cache.mkdir(parents=True,exist_ok=True)
    def get(repo):
        try:
            sha = head(repo)
            path = cache/(repo.replace('/','~')+'~'+sha+'.zip')
            if not path.exists():
                data = download(repo,sha)
                path.write_bytes(data)
            print('OK',repo,path.stat().st_size,flush=True)
        except Exception as ex:
            print('FAIL',repo,repr(ex),flush=True)
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        for repo in [*PINNED,*json.loads(REGISTRY.read_text())]:
            pool.submit(get,repo)
        names, failed = discover(notify=lambda r:pool.submit(get,r))
        (cache/'discovery.json').write_text(json.dumps(dict(names=names,failed=failed)))
        print('SEARCH',len(names),failed,flush=True)
