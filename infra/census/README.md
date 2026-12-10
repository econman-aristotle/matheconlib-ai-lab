# EconSolve Census data service

This public, read-only HTTP service retrieves official Census Bureau data. It has no access to research briefs, suggestions, owner or viewer keys, or the private intake table. The private EconSolve website consumes it without passing credentials. Its Lambda calls only `api.census.gov` and `tigerweb.geo.census.gov`, ignores request headers, and accepts only bounded, validated query parameters. API Gateway throttles traffic. Warm Lambda instances briefly cache public results in memory.

## Sources and coverage

- The [Census Bureau discovery catalog](https://api.census.gov/data.json) lists API datasets and vintages. For each dataset, the service discovers available groups, variables and geography levels from its official metadata. Browsing the catalog does not imply every dataset supports mapped observations.
- The [2020 Decennial Census TIGERweb tract layer](https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/tigerWMS_Census2020/MapServer/6) supplies population, housing-unit counts, land area and water area without a Census API key. It also provides tract boundaries and internal points. These are 2020 Census measurements.
- For other mapped datasets the service joins county-scoped Census API observations to TIGERweb by 11-digit tract GEOID. The Census Data API [requires a key for observation queries](https://api.census.gov/data/2023/acs/acs5/examples.html). The key is optional for this deployment. A setup without it still provides the catalog, geography levels, groups, variables, county lookup, geometry, and all four TIGERweb measures.
- TIGERweb boundaries come from the requested year. For API data, a tract geography reference date takes precedence over dataset vintage. If exact-year tract boundaries are unavailable, the service reports that limitation. It never silently substitutes a newer map. The shapes are simplified for on-screen display. State and county FIPS are fixed-width strings including leading zeroes.
- Census tables that require additional predicates, nonnumeric measures, and datasets without county-scoped tract support may not yield a numeric map. The Federal catalog includes these products for discovery. Empty, suppressed and sentinel observations are returned as JSON null. Zero is preserved.

## Queries

| Route | Parameters | Result |
| --- | --- | --- |
| `GET /datasets` | Optional `year`, `q`, `geo`, `offset` | Paged official catalog, with an additional 2020 TIGERweb entry |
| `GET /geographies` | `dataset` | Supported levels, required parents and reference dates |
| `GET /groups` | `dataset`, optional `q`, `offset` | Table groups |
| `GET /variables` | `dataset`, optional `group`, `q`, `offset` | Variable IDs, labels, concepts and predicate types |
| `GET /counties` | Two-digit `state`, optional `year` (defaults to 2020) | Counties from the requested TIGERweb vintage |
| `GET /geometry` | `year`, `state`, three-digit `county`, optional `offset` | GeoJSON tract polygons and internal points for geographic joins |
| `GET /tracts` | `dataset`, `variable`, `state`, `county`, optional `offset` | GeoJSON with numeric values or null |

The list routes use `items`. The tract and geometry routes return a GeoJSON FeatureCollection with `metadata` and `nextOffset`. Features have `id`, `properties.geoid`, `name`, `value`, `longitude`, and `latitude` within properties. The last two fields are the published internal point. Coordinates use EPSG:4326. Each geometry page has up to 40 tracts. Follow each returned `nextOffset` until null to cover a whole county.

The geography filter on the catalog examines up to 12 candidates per page against each product’s official geography metadata. A filtered page can be empty while more candidates remain. With this filter, `total` is null and `availableCandidates` counts the datasets before geographic filtering. For an unfiltered list, `total` is exact and pages return up to 60 entries.

Key-free example queries for Kanawha County, West Virginia:

```text
/datasets?year=2024&q=acs&geo=tract
/groups?dataset=2023%2Facs%2Facs5&q=B01003
/variables?dataset=2023%2Facs%2Facs5&group=B01003
/counties?state=54&year=2024
/geometry?year=2024&state=54&county=039
/tracts?dataset=2020%2Ftigerweb&variable=POP100&state=54&county=039
```

## Deployment

From the repository root, with an authenticated AWS profile for the account, build and validate the template, then deploy the independent stack.

```powershell
New-Item -ItemType Directory -Path out -Force | Out-Null
node --test test/census-data.test.mjs
node infra/census/build.mjs out/census.json
aws cloudformation validate-template --template-body file://out/census.json --region us-east-1 --profile codex
aws cloudformation deploy --stack-name econsolve-census --template-file out/census.json --capabilities CAPABILITY_IAM --region us-east-1 --profile codex
aws cloudformation describe-stacks --stack-name econsolve-census --region us-east-1 --profile codex --query "Stacks[0].Outputs"
```

Use the `ApiUrl` output as the frontend Census base. The default allowed browser origin is the private production Amplify branch. Override `SiteOrigin` when deploying under another hostname. CORS governs browser reads. The service intentionally returns only public federal data and can also be called directly.

To enable additional Census observation queries, store a registered Census API key separately as an SSM SecureString under `/econsolve/census/api-key`, using the default AWS-managed SSM encryption key. The Lambda role can retrieve only the specified parameter. Never include a Census key in a frontend bundle, source file, URL handed to a user or GitHub issue. No registration is required to use the key-free options.
