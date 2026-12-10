"""Install the pinned MapLibre browser distribution from its verified npm archive."""
import argparse
import base64
import hashlib
import io
from pathlib import Path
import tarfile
import urllib.request

VERSION='5.24.1'
URL=f'https://registry.npmjs.org/maplibre-gl/-/maplibre-gl-{VERSION}.tgz'
EXPECTED='HyiYBwtsbk3L1n1EPLJHWqdoyMiF80n7tEYXFZyu2m1TjvaNx6KMLiFeDdmszt1/mq2zvsR1TJuX/NMu5BonXQ=='

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--archive',type=Path)
    path=parser.parse_args().archive
    raw=path.read_bytes() if path else urllib.request.urlopen(URL,timeout=45).read()
    if base64.b64encode(hashlib.sha512(raw).digest()).decode()!=EXPECTED: raise ValueError('MapLibre integrity check failed')
    out=Path(__file__).resolve().parents[1]/'web/vendor'
    out.mkdir(exist_ok=True)
    with tarfile.open(fileobj=io.BytesIO(raw)) as tar:
        for name in ['maplibre-gl.js','maplibre-gl.css','LICENSE.txt']:
            entry=tar.getmember('package/dist/'+name)
            if not entry.isfile(): raise ValueError('Unexpected entry type')
            body=tar.extractfile(entry).read()
            (out/(name if name!='LICENSE.txt' else 'MAPLIBRE-LICENSE.txt')).write_bytes(body)
            print(name,hashlib.sha256(body).hexdigest())

if __name__=='__main__': main()
