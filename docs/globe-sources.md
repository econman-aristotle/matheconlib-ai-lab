# EconSolve Earth imagery and elevation

The globe combines NASA imagery, U.S. Geological Survey maps and public elevation data. The imagery comes from several dates. Use it for geographic context. Verify the acquisition date, resolution, coordinate reference system and accuracy of a source product before measuring change or making site-level decisions.

## Imagery by scale

| View | Source | Native tile zoom | Interpretation |
| --- | --- | --- | --- |
| World overview | [NASA Earth Observatory, Blue Marble Next Generation](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/) | 0–2, bundled | A global composite from MODIS observations of 2004 with shaded terrain and ocean depth. A local copy gives the globe a first view while higher-detail layers load. |
| Continental and regional | [NASA Global Imagery Browse Services](https://nasa-gibs.github.io/gibs-api-docs/access-basics/) | 3–8 | The same Blue Marble background, including its bathymetry. |
| International land detail | [NASA GIBS Landsat WELD annual true color](https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/1.0.0/WMTSCapabilities.xml) | 8–12 | Historical Global WELD mosaic using the service's 2000-12-01 time selection. It does not show present-day construction or land cover. Missing coverage leaves the background visible. |
| U.S. aerial imagery | [USDA and USGS The National Map orthoimagery](https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer) | 6–16 | Aerial coverage, resolution and capture year vary by location. Regional gaps are possible, particularly in Alaska. |
| U.S. topographic map | [USGS The National Map topographic service](https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer) | 6–16 | The service combines roads, names, hydrography, contour lines, shaded relief and other reference features. Zoom in over the U.S. to see more detail. |
| Elevation and hillshade | [Mapzen Terrain Tiles on AWS Open Data](https://registry.opendata.aws/terrain-tiles/) | 0–15 | The Terrarium digital elevation model provides a three-dimensional surface and a separate hillshade layer. Large vertical exaggeration distorts slopes and height. |

The map can zoom past the most detailed source tile by enlarging the existing image. This adds no geographic detail. The map uses Web Mercator tiles, which approach their limit at about 85.05° latitude. The U.S. overlays request tiles near the contiguous states, most of Alaska, Hawaii, Puerto Rico and the U.S. Virgin Islands. Local coverage varies. The global base remains visible outside those areas.

The browser loads tiles directly over HTTPS. The 21 low-resolution overview tiles are bundled with the app. Other layers require network access. A provider can see which map tiles a browser requests and the requester's IP address. No site password, private research content, Census API key or paid map subscription is required for these public tiles.

## Data handling

The [local inventory](../web/globe-assets/sources.json) records the official source URL, byte count and SHA-256 for every bundled JPEG. NASA WMTS uses matrix, row, column order. On disk, the application uses standard XYZ order. The overview files retain the provider's original bytes. Run `node --test test/globe-layers.test.mjs` to check the inventory and routing.

The global Landsat mosaic paints data gaps black, including much of the ocean. The display makes pixels with red, green and blue channels all at most 3 out of 255 transparent so the overview can show through. This also affects some very dark pixels in deep shadow. The live U.S. layers treat an absent tile as transparent. These display choices are unsuitable for extracting radiometric values or measuring change.

The service samples used to set the display limits returned actual 256 × 256 imagery with cross-origin access. U.S. imagery and topo checks near Charleston, West Virginia, succeeded through zoom 16. Requests at 17 returned no tile. Anchorage's sampled topo tile was available but its aerial tile was absent. Samples in Honolulu, San Juan and New York included both layers. Samples in Paris and Tokyo confirmed international Landsat detail. Terrain samples included the Alps, London, Rio de Janeiro and Tokyo. Service availability and coverage may change.

## Credits and use

- **NASA Earth Observatory.** Reto Stöckli produced Blue Marble Next Generation. [Topography and bathymetry](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/topography-bathymetry-maps/) include GEBCO ocean data. NASA requests credit for republication. [NASA media guidance](https://www.nasa.gov/nasa-brand-center/images-and-media/) applies. No endorsement is implied.
- **USDA and USGS The National Map.** The [USGS usage guidance](https://www.usgs.gov/faqs/are-there-any-costs-or-restrictions-usage-data-downloaded-national-map) covers these public-domain map services. The topo service draws from the National Map, the U.S. Census Bureau, U.S. Forest Service, Natural Earth and NOAA, among others. The service metadata links above give full credits.
- **Mapzen terrain.** The [source attribution register](https://github.com/tilezen/joerd/blob/master/docs/attribution.md) gives the notices and license terms for individual elevation datasets. The globe uses terrain from the AWS Open Data bucket. Coverage includes USGS 3DEP, GMTED2010 and SRTM, NOAA ETOPO1, ArcticDEM, EU-DEM and national surveys. Consult the source-specific terms before redistribution.
- **MapLibre GL JS.** The [vendored license](../web/vendor/MAPLIBRE-LICENSE.txt) accompanies the map renderer. The [MapLibre source specification](https://maplibre.org/maplibre-style-spec/sources/) describes native zoom and terrain encoding.
