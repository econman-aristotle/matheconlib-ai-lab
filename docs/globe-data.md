# EconSolve globe data

The globe uses static files from the protected website. It can find a place and its county without sending a search query or coordinates to a geocoding provider. The globe layers are small enough to load nationally. Selecting a county can then load its detailed tract file.

| Relative URL | Content |
| --- | --- |
| `atlas-data/globe/states.geojson` | 56 state equivalents, including DC, Puerto Rico, and four additional island areas |
| `atlas-data/globe/counties.geojson` | 3,235 county equivalents, keyed by five-digit FIPS |
| `atlas-data/globe/places.json` | 35,568 search records consisting of 3,235 county equivalents and 32,333 Census places |
| `atlas-data/globe/manifest.json` | Source URLs and SHA-256 hashes, file sizes, spatial join method, coverage and dates |
| `atlas-data/geometry/54039.geojson` | Example of the separately collected 2024 tract detail layer for Kanawha County, West Virginia |

## Coverage and precision

The 2024 [Census cartographic boundary files](https://www.census.gov/geographies/mapping-files/2024/geo/carto-boundary-file.html) are generalized for presentation. The state overview uses the 1:20,000,000 layer for the 50 states, DC and Puerto Rico. It adds the 1:5,000,000 shapes for American Samoa, Guam, the Northern Mariana Islands and the U.S. Virgin Islands. The county overview uses 1:5,000,000 shapes. These layers retain a shoreline suitable for display. They are unsuitable for legal boundary determinations.

The search index uses the published internal points of the 2024 national place Gazetteer. For each place, the collector finds the [full 2024 TIGER/Line county](https://www2.census.gov/geo/tiger/TIGER2024/COUNTY/tl_2024_us_county.zip) within its state that covers the point. Full county geometry includes coastal waters. The 2024 build matched all 32,333 places. A city can span multiple counties. The assigned county identifies where the internal point falls. It does not imply the entire city lies in that county. Search records retain official place designations such as city, borough and CDP.

The globe covers more territories than the ACS tract release. Some selections may therefore have outlines without economic observations. A missing estimate should remain missing. The map must not equate it with a zero value.

Each GeoJSON feature includes a string `id` and properties `state`, `county`, `geoid`, `name`, `abbr`, `latitude`, `longitude`, `pointSource`, `scale`, `west`, `south`, `east`, `north`, and `crossesDateLine`. State and county components retain their leading zeroes. State features leave the county component empty. The county point comes from the Gazetteer or TIGER/Line. The four island areas lacking state-level Gazetteer rows use a computed interior point at state scale. The search index adds `kind` of `county` or `place` and omits geometry and camera fields.

For Alaska and Aleutians West, `properties.east` exceeds 180 degrees so a camera using the unwrapped west and east takes the short way around the globe. Feature-level GeoJSON `bbox` instead uses the standard wrapped form, with west greater than east for those two features. Vertex coordinates remain in the longitude range from −180 to 180.

## Rebuild and verify

Install Python 3.11 or later with pyshp 2.3.1, Shapely 2.1.2 and NumPy. The collector reads seven original ZIPs from one source directory. The [collector](../scripts/collect-globe.py) defines their exact official URLs and local names in `SOURCES`. The generated manifest records the digests of the downloaded archives. The build reads existing county IDs for a consistency check when `atlas-data/counties.json` is available.

```powershell
python scripts/collect-globe.py --source ../tmp/econsolve-census-source --runtime ../tmp/econsolve-gis-runtime
python scripts/collect-globe.py --verify-only
```

Omit `--runtime` when the GIS dependencies are installed in the active Python environment. The verification command uses only the Python standard library. It checks the output file set, sizes, SHA-256 hashes, feature counts, geographic extents, state and county FIPS fields, place assignments and a Charleston, West Virginia search. All four files live under `out/census/atlas-data/globe/`.
