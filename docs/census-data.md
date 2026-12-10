# Census Atlas data and coverage

[Open Census Atlas](https://main.d1y0ib0adsleqs.amplifyapp.com/#atlas) with your EconSolve site invitation. Choose a state and county, a release, and a measure. Select a tract to inspect its FIPS identifier and estimate. The map supports spatial diagnostics and CSV or GeoJSON exports. See the [methods and limitations](census-methods.md) before interpreting the results.

| Source | What EconSolve collects or provides |
| --- | --- |
| [ACS 2020–2024 five-year detailed tables](https://www.census.gov/programs-surveys/acs/data/summary-file.2024.html) | A nationwide snapshot of 24 economic and demographic estimates with their published margins of error, covering 85,382 tracts and 3,222 county equivalents. The private site's national ZIP contains a CSV and source manifest. County files preserve 11-digit GEOIDs as strings. |
| [Complete 2024 five-year table directory](https://www2.census.gov/programs-surveys/acs/summary_file/2024/table-based-SF/data/5YRData/) | A separate AWS collector processes all 1,198 official detailed-table files, retaining published tract rows and estimates and margins of error by table and state. The table catalogue contains Bureau titles, variable codes, labels and universes. The read-only service reports each table's completion or failure and the total progress. Some tables contain few or no published tract observations. |
| [2024 cartographic boundaries](https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html) and [Gazetteer files](https://www.census.gov/geographies/reference-files/time-series/geo/gazetteer-files.html) | Downloadable national source files and county GeoJSON for map display, plus official identifiers, land and water areas, and internal points where published. The map uses the matching release year. Generalized coastlines omit some water-only tracts. |
| [Census API discovery](https://api.census.gov/data.html) and [TIGERweb](https://tigerweb.geo.census.gov/tigerwebmain/TIGERweb_main.html) | Search the broader federal catalogue by release and variable, inspect geographic availability, and request tract-level data where supported. TIGERweb also serves 2020 Census counts and boundary geometry. Some additional Census API data queries require the operator's Census API key. |

The posted 2024 tables describe the five years **2020 through 2024**. They are survey estimates with sampling uncertainty. Never interpret an unavailable value as a zero. Tract boundaries, geographic coverage, dollars, and population universes can change between releases. The existence of a Census dataset does not imply tract estimates are available. Restricted microdata, individual records, and unsupported vintages are outside this archive.

The GIS source contains 85,184 tract polygons in 3,235 county equivalents. Of the 85,382 tracts in the nationwide economic snapshot, 85,044 have a matching polygon. The 338 unmatched observations remain in the table and CSV. Of those, 337 are water-only and one is a land-bearing tract in Hillsborough County, Florida. Conversely, 140 polygons have no matching observation in the core snapshot. The release's `gis.json` gives the exact identifiers and provenance.

## Reproduce the collection

1. Run `python scripts/collect-census.py --cache ../census-source-cache --out out/census/atlas-data`. It downloads selected official summary files and the national table definitions, filters to summary level 140, validates identifiers and duplicates, and generates the manifest, table catalogue, county datasets and national CSV archive.
2. Run the [GIS collector](../scripts/collect-census-gis.py) for the same vintage. It produces county geometries, coverage counts and the unmodified national GIS downloads in the same output directory. Read `gis.json` in the release for provenance.
3. For the full detailed-table archive follow [bulk collection and operations](../infra/census-bulk/README.md). Imports run as a single finite batch with two workers; they have no access to private research records. The public Census-only API can serve completed tables while other imports run. Newly released vintages require a separate explicit collection.
4. The [Census service](../infra/census/README.md) provides federal catalogue discovery, metadata, and paginated geometry. The static snapshot supplies the primary 2024 map without an external Census API key.

The website and its hosted downloads use the existing AWS sign-in. The two Census-only APIs serve public federal statistics. They do not grant access to the private website, suggested problems, owner-posted research, or publishing keys.

## Test the Atlas locally

See [cross-county Census Atlas verification](census-atlas-verification.md) for compact public fixtures and repeatable map, lookup, and export checks.
