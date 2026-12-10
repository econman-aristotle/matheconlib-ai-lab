"""Prepare the four static files needed for nationwide navigation and place search.

    python scripts/collect-globe.py --source ../tmp/econsolve-census-source
    python scripts/collect-globe.py --verify-only

Build dependencies: pyshp==2.3.1, shapely==2.1.2 and NumPy. Verification uses
only the standard library. See docs/globe-data.md for provenance and rebuilding.
"""
import argparse
import collections
import csv
import hashlib
import io
import json
import math
import sys
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CB = 'https://www2.census.gov/geo/tiger/GENZ2024/shp/'
GAZ = 'https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/'
SOURCES = {
    'state20m': ('cb_2024_us_state_20m.zip', CB + 'cb_2024_us_state_20m.zip'),
    'state5m': ('cb_2024_us_state_5m.zip', CB + 'cb_2024_us_state_5m.zip'),
    'county5m': ('cb_2024_us_county_5m.zip', CB + 'cb_2024_us_county_5m.zip'),
    'countyFull': ('tl_2024_us_county.zip', 'https://www2.census.gov/geo/tiger/TIGER2024/COUNTY/tl_2024_us_county.zip'),
    'states': ('2024_Gaz_state_national.zip', GAZ + '2024_Gaz_state_national.zip'),
    'counties': ('gaz_counties_2024.zip', GAZ + '2024_Gaz_counties_national.zip'),
    'places': ('2024_Gaz_place_national.zip', GAZ + '2024_Gaz_place_national.zip'),
}
OUTPUTS = ('counties.geojson', 'states.geojson', 'places.json')
LIMIT = 10_000_000


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def write(folder, name, value):
    data = json.dumps(value, separators=(',', ':'), ensure_ascii=False, allow_nan=False).encode('utf-8')
    if name not in (*OUTPUTS, 'manifest.json') or len(data) >= LIMIT:
        raise ValueError(f'Unexpected globe output or size: {name}, {len(data):,} bytes')
    (folder / name).write_bytes(data)
    return {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}


def gazetteer(source):
    with zipfile.ZipFile(source) as z:
        (name,) = [n for n in z.namelist() if n.endswith('.txt')]
        with io.TextIOWrapper(z.open(name), encoding='utf-8-sig') as stream:
            rows = csv.reader(stream, delimiter='\t')
            keys = [s.strip() for s in next(rows)]
            for row in rows:
                r = {k: x.strip() for k, x in zip(keys, row, strict=True)}
                yield (r['GEOID'], r['USPS'], r['NAME'], float(r['INTPTLAT']), float(r['INTPTLONG']))


def bounds(xy):
    """Return the minimum longitude span for US features, with east >= west."""
    west, south = xy.min(axis=0)
    east, north = xy.max(axis=0)
    if east - west > 180:
        # Alaska and Aleutians West include separate islands either side of 180°.
        wrapped = xy[:, 0] % 360
        west, east = wrapped.min(), wrapped.max()
    if not 0 < east - west < 180 or not -90 <= south < north <= 90:
        raise ValueError('Unusable geographic extent')
    return [round(float(n), 6) for n in (west, south, east, north)]


def build(args):
    import numpy as np
    import shapefile
    import shapely as sh
    from shapely.geometry import shape

    output = args.output
    output.mkdir(parents=True, exist_ok=True)
    source = {k: args.source / name for k, (name, _) in SOURCES.items()}
    sources = {k: {'url': SOURCES[k][1], 'sha256': digest(v), 'bytes': v.stat().st_size} for k, v in source.items()}
    counters = collections.Counter()
    state_points = {r[0]: r for r in gazetteer(source['states'])}
    county_points = {r[0]: r for r in gazetteer(source['counties'])}
    with zipfile.ZipFile(source['countyFull']) as z:
        with shapefile.Reader(dbf=io.BytesIO(z.read('tl_2024_us_county.dbf'))) as db:
            tiger_points = {r.GEOID: (float(r.INTPTLAT), float(r.INTPTLON)) for r in db.iterRecords()}

    def read_shapes(key):
        with shapefile.Reader(str(source[key]), encoding='utf-8') as reader:
            for row in reader.iterShapeRecords():
                geom = shape(row.shape.__geo_interface__)
                if geom.geom_type not in ('Polygon', 'MultiPolygon') or not sh.is_valid(geom) or geom.is_empty:
                    raise ValueError('Unusable source geometry ' + row.record.GEOID)
                yield row.record, geom

    def feature(r, g, scale, points):
        gid = r.GEOID
        if gid in points:
            _, abbr, name, lat, lon = points[gid]
            origin = 'Gazetteer'
        elif gid in tiger_points:
            lat, lon = tiger_points[gid]
            name, abbr, origin = r.NAMELSAD, r.STUSPS, 'TIGER/Line'
            counters['tigerCountyPoints'] += 1
        else:
            # The four island areas are absent from the national state Gazetteer.
            point = sh.point_on_surface(g)
            lat, lon = round(point.y, 6), round(point.x, 6)
            name = r.NAME if len(gid) == 2 else r.NAMELSAD
            abbr, origin = r.STUSPS, 'computed interior point'
            counters['computedStatePoints' if len(gid) == 2 else 'computedCountyPoints'] += 1
        g = sh.orient_polygons(g)
        for precision in (5, 6):
            rounded = sh.transform(g, lambda coords: np.round(coords, precision))
            if sh.is_valid(rounded) and not rounded.is_empty and rounded.area > 0:
                break
        else:
            raise ValueError('Rounding changed topology ' + gid)
        west, south, east, north = bounds(sh.get_coordinates(rounded))
        # No segment may cross the whole map in a linear lon/lat view. Source
        # Aleutian islands already arrive as separate polygons on each side.
        for part in sh.get_parts(rounded):
            for ring in sh.get_rings(part):
                if np.any(np.abs(np.diff(sh.get_coordinates(ring)[:, 0])) > 180):
                    raise ValueError('Unsplit date-line crossing in ' + gid)
        p = {'geoid': gid, 'state': gid[:2], 'county': gid[2:], 'name': name,
             'abbr': abbr, 'latitude': lat, 'longitude': lon, 'pointSource': origin,
             'west': west, 'south': south, 'east': east, 'north': north,
             'scale': scale, 'crossesDateLine': east > 180}
        # GeoJSON uses a west > east bbox when it crosses the antimeridian.
        box = [west, south, round(east - 360, 6) if east > 180 else east, north]
        return {'type': 'Feature', 'id': gid, 'bbox': box, 'properties': p,
                'geometry': json.loads(sh.to_geojson(rounded))}

    print('Generating national globe overlays', flush=True)
    states = {r.GEOID: feature(r, g, '1:20,000,000', state_points) for r, g in read_shapes('state20m')}
    national_state_count = len(states)
    for r, g in read_shapes('state5m'):
        if r.GEOID not in states:
            states[r.GEOID] = feature(r, g, '1:5,000,000', state_points)
    counties = {r.GEOID: feature(r, g, '1:5,000,000', county_points) for r, g in read_shapes('county5m')}
    if {gid[:2] for gid in counties} != states.keys():
        raise ValueError('State and county coverage differ')
    if (output.parent / 'counties.json').is_file():
        expected = {x['geoid'] for x in json.loads((output.parent / 'counties.json').read_bytes())}
        if counties.keys() != expected:
            raise ValueError('Globe counties differ from the detailed tract layer')
    checksums = {}
    for name, collection in [('states.geojson', states), ('counties.geojson', counties)]:
        checksums[name] = write(output, name, {'type': 'FeatureCollection', 'features': [v for _, v in sorted(collection.items())]})
        print(name, len(collection), 'features,', checksums[name]['bytes'], 'bytes', flush=True)
    # Full TIGER/Line includes legal county waters. Display polygons clip the
    # shoreline, which can otherwise exclude a coastal place's internal point.
    print('Matching Gazetteer points with full TIGER/Line county geometry', flush=True)
    places = collections.defaultdict(list)
    for rec in gazetteer(source['places']):
        places[rec[0][:2]].append(rec)
    trees = {state: sh.STRtree(sh.points([(r[4], r[3]) for r in rows])) for state, rows in places.items()}
    within = collections.defaultdict(lambda: collections.defaultdict(set))
    # Stream one county at a time instead of loading all national vertices into RAM.
    for r, g in read_shapes('countyFull'):
        if r.STATEFP in trees:
            for pos in trees[r.STATEFP].query(g, predicate='covers'):
                within[r.STATEFP][int(pos)].add(r.GEOID)
    index = []
    for gid in sorted(counties):
        p = counties[gid]['properties']
        index.append({'kind': 'county', **{k: p[k] for k in ('geoid', 'state', 'county', 'name', 'abbr', 'latitude', 'longitude')}})
    for state, rows in sorted(places.items()):
        candidates = within[state]
        for pos, (gid, abbr, name, lat, lon) in enumerate(rows):
            matches = candidates[pos]
            county = next(iter(matches))[2:] if len(matches) == 1 else None
            counters['places'] += 1
            counters['placesAssigned' if county else 'placesUnassigned'] += 1
            if len(matches) > 1:
                counters['placesAmbiguous'] += 1
            index.append({'kind': 'place', 'geoid': gid, 'state': state, 'county': county,
                          'name': name, 'abbr': abbr, 'latitude': lat, 'longitude': lon})
    index.sort(key=lambda r: (r['name'].casefold(), r['abbr'], r['kind'], r['geoid']))
    checksums['places.json'] = write(output, 'places.json', index)
    total = {'states': len(states), 'counties': len(counties), 'statesAt20m': national_state_count,
             'statesAt5m': len(states) - national_state_count, 'searchEntries': len(index), **dict(counters)}
    manifest = {
        'schema': 1, 'year': 2024, 'publisher': 'U.S. Census Bureau', 'counts': total,
        'sources': sources, 'files': checksums, 'coordinates': 'NAD83 longitude/latitude degrees, used for cartographic display without a datum shift.',
        'stateScale': '1:20,000,000 with 1:5,000,000 island-area supplements', 'countyScale': '1:5,000,000',
        'placeJoin': 'The Gazetteer internal point is tested against full 2024 TIGER/Line county boundaries including coastal waters within its own state. A place may span counties. Unresolved or ambiguous points retain a null county.',
        'points': 'National Gazetteer internal points where available. Island-area counties use TIGER/Line internal points. The four island-area state polygons use computed interior points. Each feature identifies its pointSource.',
        'dateLine': 'Geometries remain in [-180,180]. Use the unwrapped properties.west and properties.east for camera framing. Top-level bbox follows the GeoJSON antimeridian convention.',
    }
    write(output, 'manifest.json', manifest)
    print(json.dumps(total), flush=True)


def verify(folder):
    manifest = json.loads((folder / 'manifest.json').read_bytes())
    if {p.name for p in folder.iterdir()} != {*OUTPUTS, 'manifest.json'}:
        raise ValueError('Unexpected or missing globe file')
    for name in OUTPUTS:
        p = folder / name
        row = manifest['files'][name]
        if not (p.stat().st_size == row['bytes'] < LIMIT) or digest(p) != row['sha256']:
            raise ValueError('Globe file changed or exceeded size limit: ' + name)
    by_layer = {}
    for layer in ('counties', 'states'):
        fc = json.loads((folder / (layer + '.geojson')).read_bytes())
        features = {f['id']: f for f in fc['features']}
        if fc['type'] != 'FeatureCollection' or len(features) != len(fc['features']) or len(features) != manifest['counts'][layer]:
            raise ValueError('Invalid feature count')
        for gid, f in features.items():
            p = f['properties']
            if gid != p['geoid'] or gid != p['state'] + p['county'] or not gid.isdigit() or not p['name']:
                raise ValueError('Invalid FIPS fields')
            if not 0 < p['east'] - p['west'] < 180 or not -90 <= p['south'] < p['north'] <= 90:
                raise ValueError('Invalid camera extent ' + gid)
            if f['geometry']['type'] not in ('Polygon', 'MultiPolygon') or not f['geometry']['coordinates']:
                raise ValueError('Missing shape ' + gid)
            polys = f['geometry']['coordinates']
            if f['geometry']['type'] == 'Polygon':
                polys = [polys]
            xx, yy = [], []
            for polygon in polys:
                for ring in polygon:
                    if len(ring) < 4 or ring[0] != ring[-1]:
                        raise ValueError('Invalid ring ' + gid)
                    for x, y in ring:
                        if not (-180 <= x <= 180 and -90 <= y <= 90):
                            raise ValueError('Invalid coordinate ' + gid)
                        xx.append(x % 360 if p['crossesDateLine'] else x)
                        yy.append(y)
            expected = (p['west'], p['south'], p['east'], p['north'])
            if any(abs(a - b) > 1e-7 for a, b in zip((min(xx), min(yy), max(xx), max(yy)), expected)):
                raise ValueError('Extent does not match rendered coordinates ' + gid)
        by_layer[layer] = features
    if len(by_layer['states']) != 56 or len(by_layer['counties']) != 3235:
        raise ValueError('Incomplete national coverage for 2024')
    for layer, gid in [('states', '02'), ('counties', '02016')]:
        f = by_layer[layer][gid]
        if not f['properties']['crossesDateLine'] or f['bbox'][0] <= f['bbox'][2]:
            raise ValueError('Alaska camera bounds must cross the date line')
    rows = json.loads((folder / 'places.json').read_bytes())
    if len(rows) != manifest['counts']['searchEntries'] or len({(r['kind'], r['geoid']) for r in rows}) != len(rows):
        raise ValueError('Incomplete or duplicate search index')
    count = 0
    for r in rows:
        if not (math.isfinite(r['longitude']) and -180 <= r['longitude'] <= 180 and -90 <= r['latitude'] <= 90):
            raise ValueError('Invalid search coordinates')
        if r['county'] is not None and r['state'] + r['county'] not in by_layer['counties']:
            raise ValueError('Missing search county ' + r['geoid'])
        count += int(r['kind'] == 'place' and r['county'] is not None)
    examples = {(r['abbr'], r['name'], r['county']) for r in rows if r['kind'] == 'place'}
    if count != manifest['counts']['placesAssigned'] or not {
            ('WV', 'Charleston city', '039'), ('CA', 'San Francisco city', '075'),
            ('ME', 'Portland city', '005')}.issubset(examples):
        raise ValueError('Failed county search join sanity check')
    print('Verified', len(rows), 'search results,', count, 'place joins and all source-derived overlay digests.', flush=True)


if __name__ == '__main__':
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--source', type=Path, default=ROOT.parent / 'tmp' / 'econsolve-census-source')
    p.add_argument('--runtime', type=Path)
    p.add_argument('--output', type=Path, default=ROOT / 'out' / 'census' / 'atlas-data' / 'globe')
    p.add_argument('--verify-only', action='store_true')
    args = p.parse_args()
    if args.runtime:
        sys.path.insert(0, str(args.runtime.resolve()))
    if not args.verify_only:
        build(args)
    verify(args.output)
