"""Build an initial metadata-only survey from the public archive cache."""
from pathlib import Path
import sys
from indexer import REGISTERED, packed, seed
from observatory import scan

def build(cache,dest):
    output=cache/'cache-index'
    output.mkdir(parents=True,exist_ok=True)
    for folder in ('trees','base'):
        for path in (cache/folder).glob('*.zip'):
            owner,repo,sha=path.stem.split('~')
            if owner+'/'+repo in REGISTERED:
                obj=scan(path.read_bytes(),sha)
                (output/(path.stem+'.gz')).write_bytes(packed(obj))
    seed(cache,dest)

if __name__=='__main__':
    build(Path(sys.argv[1]),Path(sys.argv[2]))
