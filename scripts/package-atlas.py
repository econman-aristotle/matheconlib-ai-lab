"""Package an explicit static release and the independently collected public Census archive."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import zipfile

STATIC=set('app.js calculator.js index.html intake.js join.txt mark.svg model.js problems.json queue.js reductions.json reductions.js runtime-config.js scoring.js style.css atlas.js atlas.css atlas-worker.js atlas-stats.js census-config.js construction.js construction.css'.split())
STATIC.update('globe.js globe.css globe-layers.js globe-tools.js globe-tools.css earth-observations.js vendor/maplibre-gl.js vendor/maplibre-gl.css vendor/MAPLIBRE-LICENSE.txt globe-assets/sources.json'.split())
STATIC.update(f'globe-assets/world/{z}/{x}/{y}.jpg' for z in range(3) for x in range(2**z) for y in range(2**z))
DATA=set('manifest.json tables.json counties.json gis.json acs2024-tracts.zip tract-boundaries-2024.zip tract-gazetteer-2024.zip'.split())
DATA.update('globe/'+n for n in ['states.geojson','counties.geojson','places.json','manifest.json'])

def package(site,archive,destination,census,bulk,intake):
    for endpoint in [census,bulk,intake]:
        if not re.fullmatch(r'https://[a-z0-9]+\.execute-api\.us-east-1\.amazonaws\.com',endpoint):
            raise ValueError('Expected a public service endpoint in the deployment region')
    paths=list(site.rglob('*'))
    if any(p.is_symlink() for p in paths) or {p.relative_to(site).as_posix() for p in paths if p.is_file()}!=STATIC:
        raise ValueError('Unexpected or missing website files')
    manifest=json.loads((archive/'manifest.json').read_text(encoding='utf-8'))
    if not (manifest['year']==2024 and manifest['tractCount']>80000 and manifest['catalogueTableCount']>=1198):
        raise ValueError('Incomplete ACS archive')
    if (archive/'globe').is_symlink(): raise ValueError('Unexpected geography directory')
    datafiles=[archive/name for name in sorted(DATA)]
    globe_info=json.loads((archive/'globe/manifest.json').read_text(encoding='utf-8'))
    if globe_info['year']!=2024 or globe_info['counts']['counties']!=3235: raise ValueError('Unexpected globe coverage')
    for n in ['states.geojson','counties.geojson','places.json']:
        if hashlib.sha256((archive/'globe'/n).read_bytes()).hexdigest()!=globe_info['files'][n]['sha256']: raise ValueError('Globe checksum mismatch')
    censuscounties=set(manifest['counties'])
    geo=json.loads((archive/'gis.json').read_text(encoding='utf-8'))
    county_directory=json.loads((archive/'counties.json').read_text(encoding='utf-8'))
    geometrycounties={row['geoid'] for row in county_directory}
    if geo.get('year')!=2024 or len(geometrycounties)!=geo['countyCount'] or geo['tractCount']<80000:
        raise ValueError('Incomplete or incompatible geography manifest')
    for dirname,ext in [('county','.json'),('geometry','.geojson')]:
        folder=archive/dirname
        if folder.is_symlink(): raise ValueError('Unexpected archive symlink')
        parts=sorted(folder.iterdir())
        if len(parts)<3000 or {p.stem for p in parts}!={'county':censuscounties,'geometry':geometrycounties}[dirname]:
            raise ValueError('Incomplete county partition')
        for path in parts:
            if not re.fullmatch(r'\d{5}',path.stem) or path.suffix!=ext: raise ValueError('Invalid partition name')
        datafiles+=parts
    destination.parent.mkdir(exist_ok=True,parents=True)
    with zipfile.ZipFile(destination,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name in sorted(STATIC):
            src=site/name
            if src.is_symlink() or not src.is_file(): raise ValueError('Invalid website asset')
            if name=='runtime-config.js':
                z.writestr(name,'export const INTAKE_API_URL = '+json.dumps(intake)+';\n')
            elif name=='census-config.js':
                z.writestr(name,'export const CENSUS_API_URL = '+json.dumps(census)+';\nexport const CENSUS_BULK_URL = '+json.dumps(bulk)+';\n')
            else: z.write(src,name)
        for p in datafiles:
            if p.is_symlink() or not p.is_file(): raise ValueError('Invalid data asset')
            z.write(p,'atlas-data/'+p.relative_to(archive).as_posix(),compress_type=zipfile.ZIP_STORED if p.suffix=='.zip' else zipfile.ZIP_DEFLATED)
    print('Packaged',len(STATIC),'website files and',len(datafiles),'Census files.')

def main():
    p=argparse.ArgumentParser(description=__doc__)
    for arg in ['site','archive','destination']: p.add_argument('--'+arg,type=Path,required=True)
    for arg in ['census','bulk','intake']: p.add_argument('--'+arg,required=True)
    package(**vars(p.parse_args()))
if __name__=='__main__': main()
