"""Overlay only reviewed assets on a verified prior production ZIP, keeping Atlas intact."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib
import sys
import json

site=Path(__file__).resolve().parents[1]/'out/aws/site'
changes='observatory.js baseline.json app.js index.html discover.js empirical.js empirical.css syllabus.json sources.json launch.json'.split()
dest=site.parent/'econsolve.zip'
previous=Path(sys.argv[1])
if previous.resolve()==dest.resolve():
    raise ValueError("Use a distinct previous archive")
with ZipFile(previous) as old:
    assert len(old.namelist())==len(set(old.namelist()))
    assert json.loads(old.read('atlas-data/manifest.json'))['tractCount']==85382
    assert hashlib.sha256(old.read('atlas-data/county/54011.json')).hexdigest()==json.loads((site/'syllabus.json').read_text())['data']['sha256']
    assert all(not p.startswith('/') and '..' not in Path(p).parts for p in old.namelist())
    assert set(old.namelist())-{p.relative_to(site).as_posix() for p in site.rglob('*') if p.is_file()}=={p for p in old.namelist() if p.startswith('atlas-data/')}
    with ZipFile(dest,'w',ZIP_DEFLATED,compresslevel=4) as out:
        for p in old.namelist():
            if p not in changes:
                out.writestr(p,old.read(p),compress_type=old.getinfo(p).compress_type)
        for p in changes:
            out.write(site/p,p)
    with ZipFile(dest) as current:
        assert set(current.namelist())==set(old.namelist())|set(changes)
        for p in old.namelist():
            if p not in changes:
                assert current.read(p)==old.read(p),p
        for p in changes:
            assert current.read(p)==(site/p).read_bytes()
        print(len(current.namelist()),'files,',len(current.namelist())-len(changes),'retained')
print(dest,hashlib.sha256(dest.read_bytes()).hexdigest())
