# Explore the Census globe

Open [Census Atlas](https://main.d1y0ib0adsleqs.amplifyapp.com/#atlas). Start with the globe, search by place or county FIPS, and zoom to a county to read its tract estimates. The country-scale outlines and search index use the [official Census geography files](globe-data.md). The [map source guide](globe-sources.md) documents imagery coverage, dates and credits.

**Use the map.** Drag to pan, scroll or pinch to zoom, and right-drag to rotate or tilt. Use the on-screen controls to return north, fit the globe, or frame the selected county or tract. Select a tract to read the estimate, its margin of error where available, and the source. The analytical table and exports remain available when WebGL is unavailable.

**Choose GIS layers.** Switch satellite and topographic views. Turn on terrain or hillshade, adjust the tract overlay, or open GIS tools to add USGS rivers and waterbodies or the transportation network. The latter layers appear at regional scales with [USGS National Map](https://apps.nationalmap.gov/services/) coverage. Imagery is compiled at different times and resolutions. Zooming beyond a source’s native resolution enlarges existing pixels.

**Measure.** Choose Distance or Area, click vertices, and finish. Undo a point or export the drawn line or polygon as GeoJSON. Distances use great-circle segments on a sphere of mean radius 6,371.0088 km. Polygon areas use spherical excess on that sphere and assume a simple, non-self-intersecting polygon. These estimates omit terrain slope and the ellipsoidal correction. Never use them for legal boundaries or surveying.

**Explore observations over time.** Under GIS tools, open Earth observations. Select a UTC date for [NASA Terra MODIS true-color imagery](https://nasa-gibs.github.io/gibs-api-docs/map-library-usage/), or load the [USGS seven-day earthquake feed](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) for events with magnitude 2.5 or greater. Use Refresh to retrieve a new feed and select a marker for its reported time and magnitude. Source imagery can have gaps or clouds. These dynamic observations use their own dates, independently of the ACS release.

**Bring a local GIS layer.** Open a WGS84 GeoJSON or KML file up to 6 MiB. Select a feature to inspect its attributes. The browser draws the layer in this tab and never uploads the file. The importer supports point, line and polygon geometries and basic KML placemarks. Network links, remote resources, styles, altitude, and KMZ archives are excluded. Third-party imagery services can receive normal tile requests for places you view.

**Share a camera view.** The GIS toolbox can copy a link with latitude, longitude, zoom, pitch and bearing. Recipients still need site access. The link excludes passwords, research records, local files and measurement layers.

**Analyze a county.** Spatial analysis uses the selected release and county, independently of the camera angle, imagery or locally added overlay. See the [statistical methods](census-methods.md) for the weighting rule, sampling uncertainty, Moran’s I, and regression limitations. Individual records and real-time imagery are outside this platform.
