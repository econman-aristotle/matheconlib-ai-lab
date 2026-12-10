"""Build the 2024 county GeoJSON collection from official Census archives.

Python 3.11+ with pyshp==2.3.1 and shapely==2.1.2 (with NumPy).
Run from the repository root after collecting the ACS archive:

    python scripts/collect-census-gis.py --source ../tmp/econsolve-census-source
    python scripts/collect-census-gis.py --verify-only

The optional --runtime directory loads a private wheel installation without
changing global packages. All inputs are read-only. The only output files are
atlas-data/geometry/*.geojson, gis.json, counties.json and two source ZIPs.
"""
import argparse
import collections
import csv
import hashlib
import io
import json
import shutil
import sys
import zipfile
from pathlib import Path

HERE = Path(__file__).resolve().parents[1]
SOURCES = {
    'boundaries': ('cb_2024_us_tract_500k.zip', 'https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_tract_500k.zip', 'tract-boundaries-2024.zip'),
    'tractGazetteer': ('gaz_tracts_2024.zip', 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_tracts_national.zip', 'tract-gazetteer-2024.zip'),
    'countyGazetteer': ('gaz_counties_2024.zip', 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_counties_national.zip', None)
}


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def dumps(obj):
    return json.dumps(obj, separators=(',', ':'), ensure_ascii=False, allow_nan=False)


def gazetteer(path):
    with zipfile.ZipFile(path) as z:
        names = [n for n in z.namelist() if n.endswith('.txt')]
        if len(names) != 1:
            raise ValueError('Expected one official Gazetteer text table')
        with io.TextIOWrapper(z.open(names[0]), encoding='utf-8-sig') as f:
            rows = csv.reader(f, delimiter='\t')
            fields = [k.strip() for k in next(rows)]
            for row in rows:
                yield dict(zip(fields, (v.strip() for v in row), strict=True))


def acs_ids(folder):
    with zipfile.ZipFile(folder / 'acs2024-tracts.zip') as z:
        with z.open('acs2024-tracts.csv') as f:
            if next(f).split(b',', 1)[0] != b'GEOID':
                raise ValueError('Expected a GEOID column in the core archive')
            ids = [row.split(b',', 1)[0].decode('ascii') for row in f if row.strip()]
    if len(set(ids)) != len(ids) or not all(len(g) == 11 and g.isdigit() for g in ids):
        raise ValueError('Malformed or duplicate ACS GEOID')
    return set(ids)


def source_metadata(source, folder):
    result = {}
    for tag, (file, url, target) in SOURCES.items():
        p = source / file
        checksum = digest(p)
        result[tag] = {'url': url, 'sha256': checksum, 'bytes': p.stat().st_size}
        if target:
            shutil.copyfile(p, folder / target)
            if digest(folder / target) != checksum:
                raise ValueError('Source copy failed verification')
            result[tag]['download'] = target
    return result


def props_for(gid, name, gaz, land, water):
    point = gaz.get(gid)
    lat, lon = point[:2] if point else (None, None)
    return {'geoid': gid, 'name': name, 'latitude': lat, 'longitude': lon,
            'INTPTLAT': lat, 'INTPTLON': lon, 'AREALAND': point[2] if point else land,
            'AREAWATER': point[3] if point else water}


def counties_to_json(names):
    return [{'state': k[:2], 'county': k[2:], 'geoid': k, 'name': v}
            for k, v in sorted(names.items())]


def build(args):
    import numpy as np
    import shapefile
    import shapely as sh
    from shapely.geometry import shape
    if not hasattr(sh, 'coverage_simplify'):
        raise RuntimeError('Shapely 2.1+ and GEOS 3.12+ are required')
    folder, src = args.output, args.source
    out = folder / 'geometry'
    out.mkdir(parents=True, exist_ok=True)
    core = acs_ids(folder)
    sources = source_metadata(src, folder)
    gz = {r['GEOID']: (float(r['INTPTLAT']), float(r['INTPTLONG']), int(r['ALAND']), int(r['AWATER']))
          for r in gazetteer(src / SOURCES['tractGazetteer'][0])}
    counties = {r['GEOID']: r['NAME'] for r in gazetteer(src / SOURCES['countyGazetteer'][0])}
    if core - gz.keys():
        raise ValueError('Economic archive has GEOIDs missing from its matching Gazetteer')
    shape_ids, by_county = set(), collections.defaultdict(list)
    counts = collections.Counter()
    repaired = []

    def polygonal(g):
        if g.geom_type in ('Polygon', 'MultiPolygon'):
            return g
        polys = []
        for part in sh.get_parts(g):
            if part.geom_type in ('MultiPolygon', 'Polygon'):
                polys.extend(sh.get_parts(part))
        return sh.multipolygons(polys) if polys else sh.Polygon()

    with shapefile.Reader(str(src / SOURCES['boundaries'][0]), encoding='utf-8') as reader:
        n_source = len(reader)
        print('Reading', n_source, '2024 cartographic tract features', flush=True)
        for sr in reader.iterShapeRecords():
            r = sr.record
            gid = r.GEOID
            if len(gid) != 11 or not gid.isdigit() or gid in shape_ids:
                raise ValueError('Invalid source GEOID ' + gid)
            shape_ids.add(gid)
            counties.setdefault(gid[:5], r.NAMELSADCO)
            geom = shape(sr.shape.__geo_interface__)
            if not sh.is_valid(geom):
                geom = polygonal(sh.make_valid(geom))
                repaired.append(gid)
            if not sh.is_valid(geom) or sh.is_empty(geom):
                raise ValueError('Unusable source polygon ' + gid)
            by_county[gid[:5]].append((gid, r.NAMELSAD, int(r.ALAND), int(r.AWATER), geom))
            if len(shape_ids) % 20000 == 0:
                print('Read', len(shape_ids), 'tracts', flush=True)
    if len(shape_ids) != n_source:
        raise ValueError('Not all shapefile rows were read')
    owners = set(by_county)
    if owners != set(counties):
        raise ValueError('The Gazetteer and shapefile county lists differ: ' + repr(owners.symmetric_difference(counties)))
    (folder / 'counties.json').write_text(dumps(counties_to_json(counties)), encoding='utf-8')
    print('Writing', len(owners), 'county files', flush=True)
    artifacts = hashlib.sha256()
    for ix, county in enumerate(sorted(owners), 1):
        records = sorted(by_county.pop(county))
        original = np.asarray([x[-1] for x in records], dtype=object)
        counts['sourceVertices'] += int(sh.get_num_coordinates(original).sum())
        # Coverage simplification changes only shared internal edges, identically
        # on both sides. Retain original county outlines and all island components.
        before = sh.get_num_geometries(original)
        simplified = original
        eligible = len(records) > 1 and bool(sh.coverage_is_valid(original))
        if eligible:
            try:
                trial = sh.coverage_simplify(original, 0.00020, simplify_boundary=False)
                if (np.all(sh.is_valid(trial)) and np.all(sh.get_num_geometries(trial) == before)
                        and np.all(sh.area(trial) > 0) and sh.coverage_is_valid(trial)):
                    simplified = trial
                    counts['countiesSimplified'] += 1
            except sh.errors.GEOSException:
                pass  # Keep the original generalized Census lines for this county.
        geom = sh.transform(simplified, lambda xy: np.round(xy, 6))
        if not np.all(sh.is_valid(geom)) or (eligible and not sh.coverage_is_valid(geom)):
            geom = sh.transform(original, lambda xy: np.round(xy, 6))
            counts['countiesRevertedForPrecision'] += 1
        if not np.all(sh.is_valid(geom)):
            for j in np.where(~sh.is_valid(geom))[0]:
                geom[j] = polygonal(sh.make_valid(geom[j]))
                geom[j] = sh.transform(geom[j], lambda xy: np.round(xy, 6))
                repaired.append(records[j][0])
        if not np.all(sh.is_valid(geom)) or np.any(sh.is_empty(geom)) or np.any(sh.area(geom) <= 0):
            raise ValueError('A tract collapsed during conversion in ' + county)
        if np.any(sh.get_num_geometries(geom) < before):
            raise ValueError('An island was removed during conversion in ' + county)
        counts['outputVertices'] += int(sh.get_num_coordinates(geom).sum())
        geo_text = sh.to_geojson(sh.orient_polygons(geom))
        parts = []
        for (gid, name, land, water, _), coords in zip(records, geo_text, strict=True):
            props = props_for(gid, name, gz, land, water)
            parts.append('{"type":"Feature","id":"' + gid + '","properties":' + dumps(props) + ',"geometry":' + coords + '}')
        raw = ('{"type":"FeatureCollection","features":[' + ','.join(parts) + ']}').encode('utf-8')
        (out / (county + '.geojson')).write_bytes(raw)
        artifacts.update((county + ' ' + hashlib.sha256(raw).hexdigest() + '\n').encode('ascii'))
        counts['geometryBytes'] += len(raw)
        counts['maxCountyBytes'] = max(counts['maxCountyBytes'], len(raw))
        if ix % 500 == 0:
            print('Wrote', ix, 'county files', flush=True)
    absent = sorted(core - shape_ids)
    sidecar = [dict(geoid=gid, latitude=gz[gid][0], longitude=gz[gid][1], AREALAND=gz[gid][2],
                    AREAWATER=gz[gid][3], waterOnly=gz[gid][2] == 0) for gid in absent]
    coverage = {
        'acsTracts': len(core), 'gazetteerTracts': len(gz), 'cartographicTracts': len(shape_ids),
        'matchedAcsPolygons': len(core & shape_ids), 'acsWithoutPolygon': len(absent),
        'waterOnlyWithoutPolygon': sum(gz[gid][2] == 0 for gid in absent),
        'landBearingWithoutPolygon': [gid for gid in absent if gz[gid][2] > 0],
        'gazetteerWaterOnly': sum(p[2] == 0 for p in gz.values()),
        'polygonsWithoutAcs': len(shape_ids - core), 'polygonsWithoutGazetteer': len(shape_ids - gz.keys()),
        'withoutGazetteerByState': dict(sorted(collections.Counter(k[:2] for k in shape_ids - gz.keys()).items())),
        'gazetteerWithoutAcs': sorted(set(gz) - core),
        'countyCount': len(counties), 'acsCountyCount': len({k[:5] for k in core}),
        'stateEquivalents': sorted({k[:2] for k in counties}),
    }
    info = {
        'schema': 1, 'year': 2024, 'vintage': '2024', 'scale': '1:500,000',
        'layer': 'U.S. Census Bureau 2024 cartographic boundary census tracts',
        'crs': 'NAD83 (EPSG:4269), longitude/latitude in decimal degrees; no datum shift applied for cartographic display.',
        'sourceNotes': 'Generalized cartographic outlines, not survey boundaries. Gazetteer internal points are not geometric centroids. Areas use square meters.',
        'processing': 'Six decimal places. Topology-aware simplification of shared county-internal edges at 0.00020 degrees when valid. County outlines retained. Tracts without a published polygon are not drawn.',
        'coverageNote': 'Core ACS data include 50 states, DC and Puerto Rico. The cartographic file also contains island areas absent from the two national Gazetteers. For these, land and water areas come from the boundary attributes and internal points are null.',
        'sources': sources, 'coverage': coverage, 'counts': dict(counts),
        'tractCount': len(shape_ids), 'countyCount': len(counties),
        'internalPointSource': '2024 National Census Tracts Gazetteer, INTPTLAT and INTPTLONG',
        'unmappedTracts': sidecar, 'geometryRepairs': sorted(set(repaired)),
        'digests': {'countiesSha256': digest(folder / 'counties.json'), 'coreArchiveSha256': digest(folder / 'acs2024-tracts.zip'),
                    'geometrySha256': artifacts.hexdigest(), 'geometryDigestMethod': 'SHA256 of sorted ASCII lines: five-digit county GEOID, space, file SHA256, LF.'},
    }
    (folder / 'gis.json').write_text(dumps(info), encoding='utf-8')
    print(dumps(coverage), dumps(dict(counts)), flush=True)


def verify(folder):
    """Independent whole-collection checks using only the Python standard library."""
    m = json.loads((folder / 'gis.json').read_bytes())
    core = acs_ids(folder)
    if digest(folder / 'acs2024-tracts.zip') != m['digests']['coreArchiveSha256']:
        raise ValueError('Core ACS archive changed after GIS collection')
    for source in m['sources'].values():
        if 'download' in source and digest(folder / source['download']) != source['sha256']:
            raise ValueError('Archive checksum mismatch')
    county_rows = json.loads((folder / 'counties.json').read_bytes())
    if digest(folder / 'counties.json') != m['digests']['countiesSha256']:
        raise ValueError('County table changed')
    counties = {r['state'] + r['county'] for r in county_rows}
    files = sorted((folder / 'geometry').glob('*.geojson'))
    if {p.stem for p in files} != counties or len(files) != m['countyCount']:
        raise ValueError('The county directory differs from the manifest')
    joined, sha = set(), hashlib.sha256()
    for path in files:
        data = path.read_bytes()
        sha.update((path.stem + ' ' + hashlib.sha256(data).hexdigest() + '\n').encode('ascii'))
        fc = json.loads(data)
        if fc['type'] != 'FeatureCollection' or not fc['features']:
            raise ValueError('Invalid or empty county collection')
        for f in fc['features']:
            gid, p, g = f['id'], f['properties'], f['geometry']
            if gid in joined or gid != p['geoid'] or not gid.startswith(path.stem):
                raise ValueError('Duplicate or misplaced GEOID ' + gid)
            if g['type'] not in ('Polygon', 'MultiPolygon') or not g['coordinates']:
                raise ValueError('Missing tract boundary ' + gid)
            if gid in core and not (-90 <= p['latitude'] <= 90 and -180 <= p['longitude'] <= 180):
                raise ValueError('Invalid internal point ' + gid)
            joined.add(gid)
    if (sha.hexdigest() != m['digests']['geometrySha256'] or len(joined) != m['tractCount'] or
            core - joined != {r['geoid'] for r in m['unmappedTracts']}):
        raise ValueError('Boundary coverage or checksums changed')
    print('Verified', len(joined), 'unique tract polygons in', len(counties), 'counties, including',
          len(joined & core), 'ACS joins.', flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--runtime', type=Path)
    p.add_argument('--source', type=Path, default=HERE.parent / 'tmp' / 'econsolve-census-source')
    p.add_argument('--output', type=Path, default=HERE / 'out' / 'census' / 'atlas-data')
    p.add_argument('--verify-only', action='store_true')
    args = p.parse_args()
    if args.runtime:
        sys.path.insert(0, str(args.runtime.resolve()))
    if not args.verify_only:
        build(args)
    verify(args.output)
