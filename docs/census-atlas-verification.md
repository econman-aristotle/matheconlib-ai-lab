# Cross-county Census Atlas verification

Website request #2 asks for tract export checks for a rural county, a major urban county, and a Puerto Rico municipio.[2]
This is website verification only, separate from the proof queue and points ledger.[1]
Pocahontas County is nonmetro (2023 USDA continuum code 9); Los Angeles County is in a metro area of at least one million people (code 1).[8]
County-equivalent names and FIPS are from the 2024 Census Gazetteer.[7]

## Reference observations

These are tract-level observations, not county-wide figures. `published.json` records the original estimate and 90% margin-of-error (MOE) cells for 2020–2024 median household income (`B19013_E001`/`B19013_M001`, in 2024 dollars) and total population (`B01003_E001`/`B01003_M001`).[3][4]

| Case | County FIPS | Full tract GEOID | Measure | Published estimate | Published 90% MOE | Boundary present |
| --- | --- | --- | --- | ---: | ---: | --- |
| Pocahontas County, WV | `54075` | `54075960101` | Median household income | 44,444 | 21,401 | Yes |
| Los Angeles County, CA | `06037` | `06037101110` | Median household income | 88,438 | 20,688 | Yes |
| Los Angeles County, CA | `06037` | `06037104703` | Median household income | Unavailable | Unavailable | Yes |
| San Juan Municipio, PR | `72127` | `72127000506` | Median household income | 66,176 | 27,750 | Yes |
| San Juan Municipio, PR | `72127` | `72127990000` | Total population | 0 | 15 | No |

The mapped Los Angeles tract `06037104703` has income sentinel cells `-666666666` and `-222222222`; both should display as unavailable and export as blank, not zero.[3][5]
The San Juan water-only tract `72127990000` has zero land area in the 2024 tract Gazetteer and is absent from the 1:500,000 cartographic layer.[5][6]
Its published population estimate of `0` and MOE of `15` must still appear in the table and CSV.[4]
GeoJSON retains the row with `geometry: null`.

`release.json` is a test-only subset of the county JSON and manifest produced by the ACS collector.[3][4]
The GIS collector supplies the county names and polygons in NAD83 longitude/latitude with display simplification and six-decimal precision.[5][6][7]
No missing polygons or ACS observations were fabricated. The seven selected rows are not complete counties and must not be used for county statistics.

## Run the checks

From the repository root (Node.js 22+):

```sh
npm test
npm run build:aws
```

The test named `2024 Atlas county CSV and polygon coverage agree with Census` runs for each fixture through the production archive join, map projection, and CSV exporter. To exercise the browser controls and actual file downloads:

```sh
cd test/atlas-browser
npm ci
npx playwright install chromium
npm test
```

Playwright starts and stops the normal preview on `127.0.0.1:4191` (override with `ATLAS_TEST_PORT` if needed). It serves only the checked-in Atlas responses for Census data and blocks external requests. It uses the SVG tract map with WebGL disabled; this does not test the 3D globe renderer, live AWS data, or other browsers. The browser cases select a county and a mapped tract, filter by a different tract's full GEOID, and verify the downloaded county CSV still includes all fixture rows. The San Juan water case also checks the geometry warning, zoom availability, and GeoJSON download.

## Verify or rebuild the fixture

Follow [Reproduce the collection](census-data.md#reproduce-the-collection) for the ACS and GIS collectors. Supply the official boundary and Gazetteer archives to the GIS collector under its `SOURCES` filenames. Then, from the repository root:

```sh
python test/fixtures/atlas-cross-county/extract.py ../census-source-cache out/census/atlas-data --check
```

The extractor compares both fixed reference columns for every GEOID against the original `B19013.dat` and `B01003.dat` in the ACS cache. It checks the collected polygon membership and compares the reduced release with the checked-in fixture. Omit `--check` to regenerate `release.json`. This step requires the public source files; the Node and browser tests do not.

**AI-assisted contribution (Hermes Agent).** Automated checks only.

## Sources

[1] https://raw.githubusercontent.com/econman-aristotle/matheconlib-ai-lab/main/docs/BUILD-ECONSOLVE.md — EconSolve website builder guide
[2] https://github.com/econman-aristotle/matheconlib-ai-lab/issues/2 — EconSolve website request #2: Add cross-county verification for Census Atlas
[3] https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b19013.dat — U.S. Census Bureau: 2024 ACS five-year detailed table B19013 (median household income)
[4] https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/acsdt5y2024-b01003.dat — U.S. Census Bureau: 2024 ACS five-year detailed table B01003 (total population)
[5] https://www2.census.gov/geo/tiger/GENZ2024/shp/cb_2024_us_tract_500k.zip — U.S. Census Bureau: 2024 national tract cartographic boundaries at 1:500,000
[6] https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_tracts_national.zip — U.S. Census Bureau: 2024 national tracts Gazetteer
[7] https://www2.census.gov/geo/docs/maps-data/data/gazetteer/2024_Gazetteer/2024_Gaz_counties_national.zip — U.S. Census Bureau: 2024 national counties Gazetteer
[8] https://www.ers.usda.gov/media/5767/2023-rural-urban-continuum-codes.xlsx — USDA Economic Research Service: 2023 Rural-Urban Continuum Codes (spreadsheet)
