import { esc as e } from "./model.mjs";
import { CENSUS_API_URL, CENSUS_BULK_URL } from "./census-config.mjs";

const STATES =
  "01 Alabama|02 Alaska|04 Arizona|05 Arkansas|06 California|08 Colorado|09 Connecticut|10 Delaware|11 District of Columbia|12 Florida|13 Georgia|15 Hawaii|16 Idaho|17 Illinois|18 Indiana|19 Iowa|20 Kansas|21 Kentucky|22 Louisiana|23 Maine|24 Maryland|25 Massachusetts|26 Michigan|27 Minnesota|28 Mississippi|29 Missouri|30 Montana|31 Nebraska|32 Nevada|33 New Hampshire|34 New Jersey|35 New Mexico|36 New York|37 North Carolina|38 North Dakota|39 Ohio|40 Oklahoma|41 Oregon|42 Pennsylvania|44 Rhode Island|45 South Carolina|46 South Dakota|47 Tennessee|48 Texas|49 Utah|50 Vermont|51 Virginia|53 Washington|54 West Virginia|55 Wisconsin|56 Wyoming|60 American Samoa|66 Guam|69 Northern Mariana Islands|72 Puerto Rico|78 U.S. Virgin Islands"
    .split("|")
    .map((x) => ({ id: x.slice(0, 2), label: x.slice(3) }));
const TIGER = "2020/tigerweb",
  baseGroup = "CENSUS2020";
const TIGERVARS = [
  { id: "POP100", label: "Population" },
  { id: "HU100", label: "Housing units" },
  { id: "AREALAND", label: "Land area" },
  { id: "AREAWATER", label: "Water area" },
];
const startSeries = {
  dataset: TIGER,
  title: "2020 Census",
  group: baseGroup,
  variable: "POP100",
  label: "Population",
};
const ARCHIVE = "local-acs2024";
const BULK = "detailed-acs2024";
const archiveDefaults = [
  ["B19013_001E", "Median household income", "USD"],
  ["B25064_001E", "Median gross rent", "USD per month"],
  ["B25077_001E", "Median owner-occupied home value", "USD"],
  ["B01002_001E", "Median age", "years"],
  ["B23025_005E", "Unemployed civilians", "people"],
  ["B23025_003E", "Civilian labor force", "people"],
  ["B01003_001E", "Population", "people"],
].map(([id, label, unit]) => ({ id, label, unit, table: id.split("_")[0] }));
const colors = [
    "#e3efe4",
    "#b6d8be",
    "#77b69c",
    "#398d7f",
    "#146369",
    "#123e50",
  ],
  missing = "#d4d8d3";
const nf = new Intl.NumberFormat(undefined, { maximumFractionDigits: 3 }),
  fmt = (v) => (Number.isFinite(v) ? nf.format(v) : "No data");
const id = (f) => String(f?.properties?.geoid ?? ""),
  val = (f) =>
    Number.isFinite(f?.properties?.value) ? f.properties.value : null;
const selectOptions = (rows, selected) =>
  rows
    .map(
      (x) =>
        '<option value="' +
        e(x.id) +
        '"' +
        (x.id === selected ? " selected" : "") +
        ">" +
        e(x.label || x.name || x.title || x.id) +
        "</option>",
    )
    .join("");
const shortName = (f) => f?.properties?.name || id(f);
function trustedLink(raw, label) {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" && !u.username && !u.password)
      return (
        '<a href="' +
        e(u.href) +
        '" target="_blank" rel="noopener noreferrer">' +
        e(label) +
        "</a>"
      );
  } catch {
    /* no source link */
  }
  return "";
}
export function getScale(features) {
  const values = features
    .map(val)
    .filter((x) => x !== null)
    .sort((a, b) => a - b);
  if (!values.length) return { breaks: [], bins: [], color: () => missing };
  const breaks = [
    ...new Set(
      Array.from(
        { length: 6 },
        (_, i) =>
          values[Math.max(0, Math.ceil(((i + 1) * values.length) / 6) - 1)],
      ),
    ),
  ];
  const bins = breaks.map((end, i) => ({
    end,
    fill: colors[
      breaks.length === 1 ? 3 : Math.round((i * 5) / (breaks.length - 1))
    ],
  }));
  return {
    breaks,
    bins,
    color: (x) =>
      Number.isFinite(x)
        ? (bins.find((b) => x <= b.end) || bins.at(-1)).fill
        : missing,
  };
}
const rings = (g) =>
  g?.type === "MultiPolygon"
    ? g.coordinates.flat(1)
    : g?.type === "Polygon"
      ? g.coordinates
      : [];
const isPoint = (p) =>
  Array.isArray(p) &&
  Number.isFinite(p[0]) &&
  Number.isFinite(p[1]) &&
  Math.abs(p[0]) <= 180 &&
  Math.abs(p[1]) <= 90;
export function projectFeatures(features) {
  const mapped = features.map((f) => ({
    f,
    r: rings(f.geometry)
      .map((r) => r.filter(isPoint))
      .filter((r) => r.length >= 3),
  }));
  const first = mapped.find((x) => x.r.length)?.r[0][0];
  if (!first) return [];
  // Unwrap county longitudes around the first vertex so Aleutian polygons that
  // cross the dateline do not expand to a spurious, almost global extent.
  const lon = (x) => ((x - first[0] + 540) % 360) - 180;
  let west = Infinity,
    east = -Infinity,
    south = Infinity,
    north = -Infinity;
  for (const { r } of mapped)
    for (const ring of r)
      for (const [x, y] of ring) {
        west = Math.min(west, lon(x));
        east = Math.max(east, lon(x));
        south = Math.min(south, y);
        north = Math.max(north, y);
      }
  const ratio = Math.max(0.01, Math.cos(((south + north) * Math.PI) / 360));
  const w = Math.max(1e-7, (east - west) * ratio),
    h = Math.max(1e-7, north - south);
  const z = Math.min(768 / w, 412 / h),
    left = (800 - w * z) / 2,
    top = (444 - h * z) / 2;
  return mapped
    .filter((x) => x.r.length)
    .map(({ f, r }) => {
      let x0 = Infinity,
        y0 = Infinity,
        x1 = -Infinity,
        y1 = -Infinity;
      const d = r
        .map(
          (ring) =>
            ring
              .map(([lng, lat], i) => {
                const x = (lon(lng) - west) * ratio * z + left,
                  y = (north - lat) * z + top;
                x0 = Math.min(x0, x);
                x1 = Math.max(x1, x);
                y0 = Math.min(y0, y);
                y1 = Math.max(y1, y);
                return (i ? "L" : "M") + x.toFixed(2) + " " + y.toFixed(2);
              })
              .join("") + "Z",
        )
        .join("");
      return { id: id(f), d, box: [x0, y0, x1 - x0, y1 - y0] };
    });
}
function csvString(x) {
  if (x == null) return "";
  if (typeof x === "number") return String(x);
  let s = String(x);
  if (/^[\s]*[=+\-@]/.test(s)) s = "'" + s;
  return '"' + s.replaceAll('"', '""') + '"';
}
export function exportCsv(data) {
  const m = data.metadata || {};
  return (
    [
      [
        "geoid",
        "name",
        "value",
        "moe",
        "dataset",
        "variable",
        "state",
        "county",
        "units",
      ],
      ...data.features.map((f) => [
        id(f),
        shortName(f),
        val(f),
        f.properties.moe ?? null,
        m.dataset,
        m.variable,
        m.state,
        m.county,
        m.units,
      ]),
    ]
      .map((r) => r.map(csvString).join(","))
      .join("\r\n") + "\r\n"
  );
}
export async function allTracts(
  request,
  params,
  signal,
  onPage = () => {},
  route = "tracts",
) {
  const rows = new Map(),
    offsets = new Set();
  let next = 0,
    metadata = {};
  do {
    if (offsets.has(next))
      throw Error("The service repeated a page. The county was not loaded.");
    offsets.add(next);
    const page = await request(route, { ...params, offset: next }, signal);
    if (page.type !== "FeatureCollection" || !Array.isArray(page.features))
      throw Error("The service returned an unreadable tract collection.");
    for (const f of page.features) if (id(f)) rows.set(id(f), f);
    metadata = { ...metadata, ...page.metadata };
    next = page.nextOffset;
    onPage(rows.size);
  } while (next != null);
  return { type: "FeatureCollection", features: [...rows.values()], metadata };
}
export function censusRequest(base, fetcher = fetch) {
  let api;
  try {
    api = new URL(base);
    if (
      api.protocol !== "https:" ||
      api.username ||
      api.password ||
      api.search ||
      api.hash
    )
      api = null;
  } catch {
    api = null;
  }
  return async (path, params, signal) => {
    if (!api)
      throw Error(
        "The Census data service has not been connected to this deployment.",
      );
    const u = new URL(api.href.replace(/\/+$/, "") + "/" + path);
    for (const [k, v] of Object.entries(params))
      if (v !== undefined && v !== null && v !== "")
        u.searchParams.set(k, String(v));
    let response;
    try {
      response = await fetcher(u.href, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(45000)]),
        credentials: "omit",
        referrerPolicy: "no-referrer",
        redirect: "error",
      });
    } catch (err) {
      if (signal.aborted) throw err;
      throw Error("The Census service did not respond. Try again in a moment.");
    }
    let body;
    try {
      body = await response.json();
    } catch {
      throw Error("The Census service returned an unreadable response.");
    }
    if (!response.ok)
      throw Error(
        (typeof body.error === "string" && body.error.slice(0, 450)) ||
          "The Census request failed. Try another series or retry.",
      );
    return body;
  };
}
function discoveryStep(key, title, label) {
  return (
    '<section class="atlas-discovery-step"><h3>' +
    title +
    '</h3><form data-filter="' +
    key +
    '"><label>' +
    label +
    '<input type="search" name="query" placeholder="Name or code"></label>' +
    (key === "datasets"
      ? '<label>Year<input name="year" inputmode="numeric" maxlength="4" placeholder="Any year" pattern="[0-9]{4}"></label><label>Coverage<select name="geo"><option value="tract">Tract datasets</option><option value="">All datasets</option></select></label>'
      : "") +
    '<button class="button btn-soft">Search</button></form><label>Choose ' +
    { datasets: "dataset", groups: "table", variables: "variable" }[key] +
    '<select data-pick="' +
    key +
    '"><option value="">Choose a result…</option></select></label><div class="atlas-discovery-foot"><small data-count="' +
    key +
    '" role="status"></small><button type="button" data-more="' +
    key +
    '" hidden>More results</button></div></section>'
  );
}
function atlasMarkup() {
  return (
    '<div data-globe hidden></div><div class="atlas-hero"><div class="shell"><div class="eyebrow"><span class="rule"></span>Spatial economics</div><h1>Census atlas</h1><p>Explore a county tract by tract. Map an economic indicator, compare neighbors, and download the data behind the map.</p><p data-globe-fallback role="status"></p></div></div>' +
    '<div class="shell atlas-body"><section class="atlas-config" aria-label="Map selection"><div class="atlas-controls">' +
    "<label>State or territory<select data-state>" +
    selectOptions(STATES, "54") +
    '</select></label><label>County or equivalent<select data-county><option value="039">Kanawha County</option></select></label>' +
    '<label>Source<select data-source><option value="local-acs2024">2020–2024 ACS archive</option><option value="2020/tigerweb">2020 Census counts</option></select></label><label>Indicator<select data-indicator>' +
    selectOptions(archiveDefaults, "B19013_001E") +
    '</select></label><button class="button btn-dark" type="button" data-draw>Draw map</button></div><p data-county-status role="status"></p>' +
    '<details data-bulk-browser><summary>Explore 2024 ACS detailed tables</summary><p>Search by topic or table code. Each table has a collection status and its own coverage.</p><p data-bulk-progress role="status"></p><div class="atlas-controls"><label>Find a detailed table<input type="search" data-bulk-query placeholder="e.g. housing or B25064"></label><label>Detailed table<select data-bulk-table><option value="">Choose a table…</option></select></label><label>Table variable<select data-bulk-var></select></label><button type="button" class="button btn-soft" data-bulk-use>Use table</button></div><div data-bulk-note role="status"></div></details>' +
    '<details data-browser><summary>Browse other Census datasets, tables, and variables</summary><p>Choose a release and table, then select a numeric variable. Geographic coverage and available years vary by dataset.</p><div class="atlas-catalog">' +
    discoveryStep("datasets", "1. Dataset", "Filter datasets") +
    discoveryStep("groups", "2. Table", "Filter tables") +
    discoveryStep("variables", "3. Variable", "Filter variables") +
    "</div><p data-coverage></p></details></section>" +
    '<div class="atlas-status" data-status role="status" aria-live="polite"></div>' +
    '<div data-output hidden><div class="atlas-result-head"><div><div class="eyebrow"><span class="rule"></span>Tract geography</div><h2 data-county-title></h2><p data-subtitle></p></div><div class="links"><button class="button btn-soft" data-csv>Download CSV</button><button class="button btn-soft" data-geo>Download GeoJSON</button></div></div>' +
    '<div class="atlas-mapgrid"><section class="atlas-mapcard"><div class="atlas-maphead"><strong>Tract map</strong><div><button type="button" data-focus disabled>Zoom to tract</button><button type="button" data-fit>Fit county</button></div></div><div class="atlas-canvas" data-map></div><div data-legend class="atlas-legend"></div></section>' +
    '<aside class="atlas-inspector"><div class="eyebrow"><span class="rule"></span>Tract details</div><label>Inspect a tract<select data-tract></select></label><div data-profile></div><p class="atlas-hint">Select a shape or choose a tract from the list. Gray tracts have no numeric observation.</p></aside></div>' +
    '<section class="atlas-analysis" aria-labelledby="spatial-analysis"><div class="eyebrow"><span class="rule"></span>Spatial analysis</div><h2 id="spatial-analysis">Do nearby tracts have similar values?</h2><p>Global Moran’s I compares each tract’s value with its neighbors’ values. Positive values suggest clustering of similar observations. Interpretation depends on the neighborhood definition.</p><div class="atlas-controls small"><label>Nearest neighbors<select data-k><option>2</option><option selected>4</option><option>6</option><option>8</option><option>12</option></select></label><label data-regression>Regression predictor (optional)<select data-x></select></label><button class="button btn-soft" data-analyze>Run analysis</button></div><div data-stats role="status"></div></section>' +
    '<details class="atlas-data" open><summary>Tract data</summary><div class="atlas-controls small"><label>Find a tract<input type="search" data-filter-rows placeholder="Tract name or GEOID"></label><label>Order<select data-order><option value="id">Tract ID</option><option value="desc">Highest value first</option><option value="asc">Lowest value first</option></select></label></div><div data-table></div></details>' +
    '<section class="atlas-sources"><h2>Sources and downloads</h2><div data-sources></div></section></div><div data-archive></div></div>'
  );
}

export function joinArchive(county, variable, raw, geometry, attributes = {}) {
  if (!Array.isArray(raw?.columns) || !Array.isArray(raw?.rows))
    throw Error("The county archive returned an unreadable table.");
  const key = raw.columns.indexOf("GEOID"),
    col = raw.columns.indexOf(variable.id),
    moe = raw.columns.indexOf(variable.id.replace(/E$/, "M"));
  if (key < 0 || col < 0)
    throw Error("This variable is unavailable in the county archive.");
  const records = new Map(
    raw.rows
      .map((row) => [String(row[key]), row])
      .filter(([tid]) => /^\d{11}$/.test(tid) && tid.startsWith(county)),
  );
  const shapes = new Map(geometry.features.map((f) => [id(f), f]));
  const ids = [...new Set([...records.keys(), ...shapes.keys()])].sort();
  return {
    type: "FeatureCollection",
    metadata: {
      ...geometry.metadata,
      ...attributes,
      dataset: "2024/acs/acs5",
      variable: variable.id,
      state: county.slice(0, 2),
      county: county.slice(2),
      units: variable.unit || "",
      source: "2020–2024 American Community Survey five-year estimates",
      sourceUrl:
        "https://data.census.gov/table/ACSDT5Y2024." +
        encodeURIComponent(variable.table || variable.id.split("_")[0]),
      period: "2020–2024",
      withoutGeometry: [...records.keys()].filter(
        (x) => !shapes.get(x)?.geometry,
      ).length,
      withoutRecord: [...shapes.keys()].filter((x) => !records.has(x)).length,
    },
    features: ids.map((tid) => {
      const row = records.get(tid),
        f = shapes.get(tid);
      return {
        type: "Feature",
        geometry: f?.geometry || null,
        properties: {
          ...f?.properties,
          geoid: tid,
          name:
            f?.properties?.name ||
            "Tract " + tid.slice(5, 9) + "." + tid.slice(9),
          value: Number.isFinite(row?.[col]) ? row[col] : null,
          moe: moe >= 0 && Number.isFinite(row?.[moe]) ? row[moe] : null,
        },
      };
    }),
  };
}
const archiveLocation = "./atlas-data/";
const download = (content, type, name) => {
  const url = URL.createObjectURL(new Blob([content], { type })),
    link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
};
const msg = (err) =>
  err?.message || "The Census service could not complete the request.";
const emptyBox = (text) => '<p class="atlas-empty">' + e(text) + "</p>";

export function mountAtlas(
  root,
  {
    request = censusRequest(CENSUS_API_URL),
    bulkRequest = censusRequest(CENSUS_BULK_URL),
    staticFetch = fetch,
    workerFactory = () =>
      new Worker(new URL("./atlas-worker.mjs", import.meta.url), {
        type: "module",
      }),
  } = {},
) {
  root.innerHTML = atlasMarkup();
  const $ = (sel) => root.querySelector(sel),
    $$ = (sel) => [...root.querySelectorAll(sel)];
  const controllers = new Map(),
    life = new AbortController();
  let globe = null, locationRequest=0, flyOnLoad=false;
  const fresh = (name) => {
    controllers.get(name)?.abort();
    const c = new AbortController();
    controllers.set(name, c);
    return c.signal;
  };
  const cancel = (name) => controllers.get(name)?.abort();
  let stateVars = archiveDefaults,
    manifest = null,
    series = { ...startSeries },
    data = null,
    archive = null,
    activeSelection = null,
    featuresById = new Map(),
    shapes = [],
    chosen = "",
    page = 0,
    worker = null,
    stats = null;
  const catalog = { datasets: [], groups: [], variables: [] },
    next = {},
    active = {},
    queries = { datasets: { geo: "tract" }, groups: {}, variables: {} };
  let bulkTables = [],
    bulkTable = null,
    bulkLoaded = false;
  const status = (text, error = false) => {
    const el = $("[data-status]");
    el.textContent = text;
    el.classList.toggle("problem", error);
    globe?.setStatus(text);
  };
  const staticJson = async (path, signal) => {
    let res;
    try {
      res = await staticFetch(archiveLocation + path, {
        signal: AbortSignal.any([signal, AbortSignal.timeout(20000)]),
        credentials: "same-origin",
        referrerPolicy: "no-referrer",
      });
    } catch (err) {
      if (signal.aborted) throw err;
      throw Error("The collected Census archive could not be reached.");
    }
    if (!res.ok)
      throw Error(
        "The collected archive has no file for this selection, or it is temporarily unavailable.",
      );
    try {
      return await res.json();
    } catch {
      throw Error("The collected archive returned an unreadable file.");
    }
  };
  const archiveEntry = (variable) =>
    stateVars.find((x) => x.id === variable) || archiveDefaults[0];
  function archiveLinks() {
    const total =
      manifest && Number.isFinite(manifest.tractCount)
        ? fmt(manifest.tractCount) +
          " tracts across " +
          fmt(manifest.countyCount) +
          " counties or county equivalents. The national CSV contains " +
          fmt(stateVars.length) + " core indicators from " +
          fmt(new Set(stateVars.map(v=>v.table)).size) + " ACS tables. "
        : "";
    const fips = $("[data-state]").value + $("[data-county]").value;
    $("[data-archive]").innerHTML =
      '<section class="atlas-archive"><div><div class="eyebrow"><span class="rule"></span>Collected data</div><h2>National ACS tract archive</h2><p>' +
      e(total) +
      'Use the detailed table search for additional indicators. The archive contains 2020–2024 five-year estimates and margins of error. Each GEOID identifies one tract.</p></div><div class="links"><a class="button btn-dark" href="./atlas-data/acs2024-tracts.zip" download>National CSV (.zip)</a>' +
      (/^\d{5}$/.test(fips)
        ? '<a class="button btn-soft" href="./atlas-data/county/' +
          fips +
          '.json" download>Selected county JSON</a>'
        : "") +
      '<a class="button btn-soft" href="./atlas-data/tract-boundaries-2024.zip" download>National shapefile (.zip)</a><a class="button btn-soft" href="./atlas-data/tract-gazetteer-2024.zip" download>Tract gazetteer (.zip)</a><a href="./atlas-data/manifest.json">Data manifest</a> · <a href="./atlas-data/gis.json">GIS sources and coverage</a> · <a href="https://www.census.gov/programs-surveys/acs/methodology.html" target="_blank" rel="noopener noreferrer">ACS methodology</a></div></section>';
  }
  function loadManifest() {
    void staticJson("manifest.json", life.signal)
      .then((json) => {
        if (life.signal.aborted) return;
        const estimates = json.variables?.filter(
          (v) => typeof v.id === "string" && v.id.endsWith("E"),
        );
        if (!estimates?.length) return;
        // Group and variable menus reflect the collected columns, including any
        // additional socioeconomic estimates present in this release.
        manifest = json;
        stateVars = estimates;
        if ($("[data-source]").value === ARCHIVE) {
          const old = $("[data-indicator]").value;
          $("[data-indicator]").innerHTML = selectOptions(stateVars, old);
        }
        archiveLinks();
        if (archive && data) predictors();
      })
      .catch(() => {
        /* The core series and download links remain usable. */
      });
  }
  function setSource(s, available) {
    const source = $("[data-source]"),
      indicator = $("[data-indicator]"),
      previous = indicator.value;
    if (
      ![ARCHIVE, TIGER].includes(s.dataset) &&
      ![...source.options].some((o) => o.value === s.dataset)
    )
      source.add(new Option(s.title, s.dataset));
    source.value = s.dataset;
    const list =
      available ||
      (s.dataset === ARCHIVE
        ? stateVars
        : s.dataset === TIGER
          ? TIGERVARS
          : [{ id: s.variable, label: s.label }]);
    indicator.innerHTML = selectOptions(list, s.variable || previous);
    series = { ...s };
    if (!s.variable) series.variable = indicator.value;
  }
  function getSelection() {
    const state = $("[data-state]"),
      county = $("[data-county]"),
      metric = $("[data-indicator]"),
      source = $("[data-source]");
    return {
      state: state.value,
      stateName: state.selectedOptions[0]?.textContent,
      county: county.value,
      countyName: county.selectedOptions[0]?.textContent,
      dataset: source.value,
      title: source.selectedOptions[0]?.textContent,
      variable: metric.value,
      label: metric.selectedOptions[0]?.textContent,
      group: series.group,
    };
  }
  function yearForCounties() {
    return [ARCHIVE, BULK].includes($("[data-source]").value)
      ? "2024"
      : $("[data-source]").value.split("/")[0];
  }
  async function counties(prefer) {
    const signal = fresh("county"),
      state = $("[data-state]").value,
      select = $("[data-county]"),
      note = $("[data-county-status]");
    const year = yearForCounties();
    note.textContent = "Loading counties…";
    select.disabled = true;
    if (!prefer) select.innerHTML = '<option value="">Choose a county</option>';
    try {
      let p;
      if (year === "2024") {
        try {
          const rows = await staticJson("counties.json", signal),
            items = rows
              .filter((row) => row.state === state)
              .map((row) => ({ id: row.county, name: row.name }))
              .sort((a, b) => a.name.localeCompare(b.name));
          if (items.length) p = { items };
        } catch (err) {
          if (signal.aborted) return;
        }
      }
      p ??= await request("counties", { state, year }, signal);
      if (signal.aborted) return;
      if (!Array.isArray(p.items) || !p.items.length)
        throw Error("No counties are available for this state and year.");
      select.innerHTML = selectOptions(
        p.items.map((x) => ({ id: x.id, label: x.name })),
        prefer,
      );
      note.textContent = "";
    } catch (err) {
      if (signal.aborted) return;
      if (year === "2024") {
        try {
          const m = manifest || (await staticJson("manifest.json", signal)),
            saved =
              m.counties?.filter((fips) => String(fips).startsWith(state)) ||
              [];
          if (signal.aborted) return;
          if (saved.length) {
            select.innerHTML = selectOptions(
              saved.map((fips) => ({
                id: fips.slice(2),
                label:
                  fips === "54039"
                    ? "Kanawha County"
                    : "County FIPS " + fips.slice(2),
              })),
              prefer,
            );
            note.textContent =
              "The county name service is unavailable. Archived counties are listed by FIPS code.";
            return;
          }
        } catch {
          /* Manual entry below remains available. */
        }
      }
      note.textContent =
        msg(err) + " Enter a three-digit county FIPS code to continue.";
      if (prefer && !select.value) select.add(new Option(prefer, prefer));
      if (!note.querySelector("input")) {
        const label = document.createElement("label"),
          input = document.createElement("input");
        input.inputMode = "numeric";
        input.maxLength = 3;
        input.placeholder = "e.g. 039";
        input.setAttribute("aria-label", "County FIPS code");
        label.append(" County FIPS ", input);
        note.append(label);
        input.oninput = () => {
          if (/^\d{3}$/.test(input.value)) {
            select.innerHTML = selectOptions(
              [{ id: input.value, label: "County FIPS " + input.value }],
              input.value,
            );
            archiveLinks();
          }
        };
      }
    } finally {
      if (!signal.aborted) {
        select.disabled = false;
        archiveLinks();
      }
    }
  }
  function busyMap(text) {
    worker?.terminate();
    worker = null;
    data = null;
    stats = null;
    archive = null;
    chosen = "";
    activeSelection = null;
    featuresById.clear();
    globe?.clearData();
    $("[data-output]").hidden = true;
    status(text);
  }
  const needed = () => {
    cancel("map");
    busyMap(
      "Selection changed. Choose Draw map to load this county and indicator.",
    );
  };
  async function draw(fly=false) {
    const selection = getSelection(),
      { state, county, dataset, variable } = selection;
    if (!/^\d{2}$/.test(state) || !/^\d{3}$/.test(county) || !variable) {
      status("Choose a county and indicator before drawing the map.", true);
      return;
    }
    const signal = fresh("map");
    flyOnLoad=fly;
    busyMap("Loading tract observations and county boundaries…");
    try {
      let featureSet,
        warning = "";
      const progress = (n) => {
        if (!signal.aborted)
          status("Loading county geometry · " + fmt(n) + " tracts received…");
      };
      if (dataset === ARCHIVE || dataset === BULK) {
        let bulkData = null;
        if (dataset === BULK) {
          const table = variable.split("_")[0],
            readiness = await bulkRequest("status", { table }, signal);
          if (signal.aborted) return;
          if (readiness.status !== "complete") {
            status(
              "Table " +
                table +
                " collection status: " +
                (readiness.status || "unavailable") +
                ". Choose another table or draw the map again later.",
            );
            showTableSource(table);
            return;
          }
          if(readiness.rows===0){
            status("The published table contains no census tract rows.");
            showTableSource(table);
            return;
          }
          const v = await bulkRequest(
            "values",
            { table, variable, state, county },
            signal,
          );
          if (!Array.isArray(v.rows))
            throw Error("The table archive returned an unreadable result.");
          if(!v.rows.length){
            status("The selected table has no tract rows for this county.");
            showTableSource(table);
            return;
          }
          bulkData = {
            columns: ["GEOID", variable, variable.replace(/E$/, "M")],
            rows: v.rows.map((r) => [r.geoid, r.value, r.moe]),
          };
        }
        const g = staticJson("geometry/" + state + county + ".geojson", signal)
          .then((raw) => {
            if (
              raw.type !== "FeatureCollection" ||
              !Array.isArray(raw.features) ||
              !raw.features.length
            )
              throw Error("Missing tract geometry");
            return {
              ...raw,
              metadata: {
                geometryVintage: 2024,
                geometryNote:
                  "Generalized cartographic boundaries for display.",
                geometrySourceUrl:
                  "https://www.census.gov/geographies/mapping-files/time-series/geo/cartographic-boundary.html",
                ...raw.metadata,
              },
            };
          })
          .catch((err) => {
            if (signal.aborted) throw err;
            return allTracts(
              request,
              { state, county, year: "2024" },
              signal,
              progress,
              "geometry",
            );
          });
        const [raw, geo] = await Promise.all([
          bulkData ?? staticJson("county/" + state + county + ".json", signal),
          g.then(
            (value) => ({ value }),
            (err) => ({ err }),
          ),
        ]);
        if (signal.aborted) return;
        if (geo.err)
          warning =
            "Tract values loaded. Boundaries are unavailable. " + msg(geo.err);
        archive = raw;
        featureSet = joinArchive(
          state + county,
          dataset === ARCHIVE
            ? archiveEntry(variable)
            : { id: variable, table: variable.split("_")[0] },
          raw,
          geo.value || { features: [], metadata: {} },
        );
      } else
        featureSet = await allTracts(
          request,
          { state, county, dataset, variable },
          signal,
          progress,
        );
      if (signal.aborted) return;
      if (!featureSet.features.length) {
        status(
          "No tract observations were returned for this county and release. Choose another county or indicator.",
        );
        return;
      }
      data = featureSet;
      activeSelection = selection;
      featuresById = new Map(data.features.map((f) => [id(f), f]));
      shapes = projectFeatures(data.features);
      status(
        warning ||
          (!shapes.length
            ? "Tract observations are available below. No drawable boundaries were returned for this selection."
            : ""),
        !!warning,
      );
      $("[data-output]").hidden = false;
      renderOutput();
    } catch (err) {
      if (!signal.aborted) {
        status(msg(err), true);
        if (dataset === BULK) showTableSource(variable.split("_")[0]);
      }
    }
  }
  function predictors() {
    const enabled = !!archive && activeSelection?.dataset === ARCHIVE,
      el = $("[data-x]"),
      old = el.value;
    $("[data-regression]").hidden = !enabled;
    el.innerHTML =
      '<option value="">None</option>' +
      (enabled
        ? selectOptions(
            stateVars.filter(
              (v) =>
                v.id !== activeSelection?.variable &&
                archive.columns.includes(v.id),
            ),
            old,
          )
        : "");
  }
  function renderOutput() {
    const s = activeSelection,
      m = data.metadata || {},
      scale = getScale(data.features);
    page = 0;
    chosen = "";
    globe?.setData(data,s,scale,{fly:flyOnLoad});
    $("[data-county-title]").textContent = s.countyName + ", " + s.stateName;
    $("[data-subtitle]").textContent = s.label + " · " + s.title;
    $("[data-map]").innerHTML = shapes.length
      ? '<svg viewBox="0 0 800 444" role="img" aria-label="' +
        e(s.label + " by tract in " + s.countyName) +
        '"><g fill-rule="evenodd">' +
        shapes
          .map((p) => {
            const f = featuresById.get(p.id);
            return (
              '<path data-shape="' +
              e(p.id) +
              '" fill="' +
              scale.color(val(f)) +
              '" d="' +
              p.d +
              '"><title>' +
              e(shortName(f) + " · " + fmt(val(f))) +
              "</title></path>"
            );
          })
          .join("") +
        "</g></svg>"
      : emptyBox(
          "No tract geometry available. The table contains all returned observations.",
        );
    const bins = scale.bins;
    $("[data-legend]").innerHTML =
      "<strong>Value" +
      (m.units ? " (" + e(m.units) + ")" : "") +
      "</strong><div>" +
      bins
        .map(
          (b, i) =>
            '<span><i style="background:' +
            b.fill +
            '"></i>' +
            e(
              i
                ? "> " + fmt(bins[i - 1].end) + " to " + fmt(b.end)
                : "≤ " + fmt(b.end),
            ) +
            "</span>",
        )
        .join("") +
      '<span><i style="background:' +
      missing +
      '"></i>No data</span></div><small>Quantile classes within this county. Ties can reduce the number of classes.</small>';
    const sorted = [...featuresById.keys()].sort();
    $("[data-tract]").innerHTML =
      '<option value="">Choose a tract…</option>' +
      selectOptions(
        sorted.map((i) => ({
          id: i,
          label: shortName(featuresById.get(i)) + " · " + i,
        })),
      );
    $("[data-profile]").innerHTML =
      "<h3>" +
      fmt(data.features.filter((f) => val(f) !== null).length) +
      " of " +
      fmt(data.features.length) +
      "</h3><p>tracts have numeric observations.</p>";
    $("[data-focus]").disabled = true;
    $("[data-filter-rows]").value = "";
    renderTable();
    predictors();
    const links = [
      trustedLink(m.sourceUrl, "Observation source"),
      trustedLink(m.geometrySourceUrl, "Boundary source"),
    ]
      .filter(Boolean)
      .join(" · ");
    const details = [
      m.source,
      m.geometryVintage
        ? "Boundary vintage " + String(m.geometryVintage) + "."
        : "",
      m.geometryNote,
      m.missingNote,
      m.geometryWarning,
      m.warning,
      ...(Array.isArray(m.warnings) ? m.warnings : []),
      m.withoutGeometry
        ? fmt(m.withoutGeometry) + " archive records had no matching geometry."
        : "",
      m.withoutRecord
        ? fmt(m.withoutRecord) + " boundaries had no matching archive record."
        : "",
    ].filter((x) => typeof x === "string" && x);
    $("[data-sources]").innerHTML =
      "<p>" +
      e(details.join(" ")) +
      "</p><p>" +
      links +
      "</p><p>Dataset <code>" +
      e(m.dataset || s.dataset) +
      "</code> · Variable <code>" +
      e(m.variable || s.variable) +
      "</code> · County FIPS <code>" +
      e(s.state + s.county) +
      "</code>. CSV includes every returned tract. GeoJSON preserves missing observations as null.</p>" +
      (archive
        ? "<p>ACS margins of error use the 90% confidence level. Controlled or suppressed margins may be unavailable. Missing values stay blank in CSV and are excluded from the analysis. Spatial calculations use point estimates and do not propagate sampling error.</p>"
        : "");
    runAnalysis();
  }
  function inspect(tid) {
    chosen = featuresById.has(tid) ? tid : "";
    globe?.select(chosen);
    const f = featuresById.get(chosen),
      shape = shapes.find((x) => x.id === chosen);
    $("[data-tract]").value = chosen;
    $("[data-focus]").disabled = !shape;
    $$("[data-shape].picked").forEach((p) => p.classList.remove("picked"));
    const path = chosen ? $("[data-shape='" + CSS.escape(chosen) + "']") : null;
    if (path) {
      path.classList.add("picked");
      path.parentNode.append(path);
    }
    if (!f) {
      $("[data-profile]").innerHTML =
        "<p>Choose a tract to inspect its observation.</p>";
      return;
    }
    const row = stats?.rows?.find((r) => r.id === chosen),
      moe = f.properties.moe;
    $("[data-profile]").innerHTML =
      "<h3>" +
      e(shortName(f)) +
      '</h3><p class="atlas-geoid">GEOID ' +
      e(chosen) +
      "</p><dl><dt>" +
      e(activeSelection.label) +
      "</dt><dd>" +
      fmt(val(f)) +
      "</dd>" +
      (archive
        ? "<dt>90% margin of error</dt><dd>" +
          (Number.isFinite(moe) ? "± " + fmt(moe) : "Unavailable") +
          "</dd>"
        : "") +
      (Number.isFinite(row?.lag)
        ? "<dt>Mean of neighboring tracts</dt><dd>" + fmt(row.lag) + "</dd>"
        : "") +
      "</dl>";
  }
  function renderTable() {
    const query = $("[data-filter-rows]").value.trim().toLowerCase(),
      order = $("[data-order]").value;
    const rows = data.features
      .filter((f) => (id(f) + " " + shortName(f)).toLowerCase().includes(query))
      .sort((a, b) => {
        if (order !== "id") {
          const x = val(a),
            y = val(b);
          if (x === null && y !== null) return 1;
          if (x !== null && y === null) return -1;
          if (x !== null && y !== null && x !== y)
            return order === "desc" ? y - x : x - y;
        }
        return id(a).localeCompare(id(b));
      });
    const max = Math.max(0, Math.ceil(rows.length / 25) - 1);
    page = Math.max(0, Math.min(page, max));
    $("[data-table]").innerHTML = rows.length
      ? '<div class="atlas-table-scroll"><table><caption class="sr">Tract observations</caption><thead><tr><th scope="col">Tract</th><th scope="col">GEOID</th><th scope="col">Value</th>' +
        (archive ? '<th scope="col">90% MOE</th>' : "") +
        "</tr></thead><tbody>" +
        rows
          .slice(page * 25, (page + 1) * 25)
          .map(
            (f) =>
              '<tr><td><button type="button" data-row="' +
              e(id(f)) +
              '">' +
              e(shortName(f)) +
              "</button></td><td>" +
              e(id(f)) +
              "</td><td>" +
              fmt(val(f)) +
              "</td>" +
              (archive ? "<td>" + fmt(f.properties.moe) + "</td>" : "") +
              "</tr>",
          )
          .join("") +
        '</tbody></table></div><div class="atlas-pagination"><button type="button" data-prev ' +
        (page === 0 ? "disabled" : "") +
        ">Previous</button><span>Page " +
        (page + 1) +
        " of " +
        (max + 1) +
        " · " +
        fmt(rows.length) +
        ' tracts</span><button type="button" data-next ' +
        (page === max ? "disabled" : "") +
        ">Next</button></div>"
      : emptyBox("No tract matches your search.");
  }
  function runAnalysis() {
    worker?.terminate();
    worker = null;
    stats = null;
    const box = $("[data-stats]");
    if (!data) return;
    if (!shapes.length) {
      box.textContent = "Spatial analysis needs mapped tract locations.";
      return;
    }
    box.textContent = "Calculating spatial relationships…";
    try {
      const w = workerFactory();
      worker = w;
      const predictorId = $("[data-x]").value,
        predictor =
          archive && predictorId
            ? Object.fromEntries(
                archive.rows.map((r) => [
                  r[archive.columns.indexOf("GEOID")],
                  r[archive.columns.indexOf(predictorId)],
                ]),
              )
            : null;
      w.onmessage = ({ data: reply }) => {
        if (worker !== w) return;
        w.terminate();
        worker = null;
        if (reply.error) {
          box.textContent = reply.error;
          return;
        }
        const r = reply.result,
          reg = reply.regression;
        stats = r;
        const metric = (title, value) =>
          "<div><span>" +
          e(title) +
          "</span><strong>" +
          fmt(value) +
          "</strong></div>";
        box.innerHTML =
          (r.reason
            ? emptyBox(r.reason)
            : '<div class="atlas-metrics">' +
              metric("Global Moran’s I", r.moranI) +
              metric("Expected I", r.expectedI) +
              metric("Permutation p-value", r.pValue) +
              "</div>") +
          "<p>" +
          fmt(r.n) +
          " tracts included · " +
          fmt(r.excluded) +
          " excluded. Neighborhoods use " +
          fmt(r.k) +
          " nearest tract centers with equal weights per neighbor. The two-sided test uses 199 permutations and seed 42. A single county and a spatial association cannot establish causality.</p>" +
          (reg
            ? "<h3>Linear regression</h3><p>" +
              e(activeSelection.label) +
              " modeled against " +
              e($("[data-x]").selectedOptions[0]?.textContent) +
              ".</p>" +
              (reg.reason
                ? emptyBox(reg.reason)
                : '<div class="atlas-metrics">' +
                  metric("Slope", reg.slope) +
                  metric("R²", reg.rSquared) +
                  metric("Residual Moran’s I", reg.residualMoranI) +
                  "</div><p>" +
                  fmt(reg.n) +
                  " complete tracts. This is an unweighted descriptive fit.</p>")
            : "");
        if (chosen) inspect(chosen);
      };
      w.onerror = () => {
        if (worker === w) {
          w.terminate();
          worker = null;
          box.textContent =
            "The spatial calculation could not run. You can still explore and download the tract data.";
        }
      };
      w.postMessage({
        features: data.features,
        k: Number($("[data-k]").value),
        predictor,
      });
    } catch {
      box.textContent =
        "The browser could not start spatial analysis. The map and downloads remain available.";
    }
  }
  function clearCatalog(key) {
    cancel(key);
    catalog[key] = [];
    next[key] = null;
    delete active[key];
    $('[data-pick="' + key + '"]').innerHTML =
      '<option value="">Choose a result…</option>';
    $('[data-count="' + key + '"]').textContent = "";
    $('[data-more="' + key + '"]').hidden = true;
  }
  async function searchCatalog(key, append = false) {
    const signal = fresh(key),
      form = $('[data-filter="' + key + '"]'),
      out = $('[data-count="' + key + '"]'),
      picker = $('[data-pick="' + key + '"]'),
      more = $('[data-more="' + key + '"]');
    if (!append) {
      queries[key] = { q: form.elements.query.value.trim() };
      if (key === "datasets") {
        queries[key].year = form.elements.year.value;
        queries[key].geo = form.elements.geo.value;
      }
    }
    if (key !== "datasets" && !active.datasets) {
      out.textContent = "Choose a dataset first.";
      return;
    }
    if (key === "variables" && !active.groups) {
      out.textContent = "Choose a table first.";
      return;
    }
    out.textContent = "Searching…";
    more.hidden = true;
    try {
      const response = await request(
        key,
        {
          ...queries[key],
          ...(key !== "datasets" ? { dataset: active.datasets.id } : {}),
          ...(key === "variables" ? { group: active.groups.id } : {}),
          offset: append ? next[key] : 0,
        },
        signal,
      );
      if (signal.aborted) return;
      if (!Array.isArray(response.items))
        throw Error("The catalogue returned an unreadable list.");
      const all = new Map(
        [...(append ? catalog[key] : []), ...response.items].map((x) => [
          x.id,
          x,
        ]),
      );
      catalog[key] = [...all.values()];
      next[key] = response.nextOffset;
      picker.innerHTML =
        '<option value="">Choose a result…</option>' +
        selectOptions(
          catalog[key].map((x) => ({
            id: x.id,
            label: x.id + " · " + (x.title || x.label || x.id),
          })),
          active[key]?.id,
        );
      more.hidden = next[key] == null;
      out.textContent =
        fmt(catalog[key].length) +
        " results loaded" +
        (Number.isFinite(response.total) ? " of " + fmt(response.total) : "") +
        (next[key] != null ? ". More results can be checked." : ".");
    } catch (err) {
      if (!signal.aborted) out.textContent = msg(err);
    }
  }
  async function geoCoverage(dataset) {
    const signal = fresh("coverage"),
      box = $("[data-coverage]");
    box.textContent = "Checking available geographies…";
    try {
      const p = await request("geographies", { dataset }, signal);
      if (signal.aborted) return;
      const names = p.items.map((g) => g.name).filter(Boolean);
      box.textContent = names.includes("tract")
        ? "This release includes census tract geography."
        : "Available geographies: " +
          (names.join(", ") || "unknown") +
          ". Only tract observations can be mapped here.";
    } catch (err) {
      if (!signal.aborted) box.textContent = msg(err);
    }
  }
  const activeBySource = new Map();
  function switchSeries(s, options) {
    const before = yearForCounties(),
      preferred = $("[data-county]").value;
    setSource(s, options);
    activeBySource.set(s.dataset, { s, options });
    needed();
    if (before !== yearForCounties()) void counties(preferred);
  }
  for (const key of Object.keys(catalog)) {
    $('[data-filter="' + key + '"]').onsubmit = (event) => {
      event.preventDefault();
      void searchCatalog(key);
    };
    $('[data-more="' + key + '"]').onclick = () =>
      void searchCatalog(key, true);
    $('[data-pick="' + key + '"]').onchange = (event) => {
      const item = catalog[key].find((v) => v.id === event.target.value);
      active[key] = item;
      if (key === "datasets") {
        clearCatalog("groups");
        clearCatalog("variables");
        cancel("coverage");
        $("[data-coverage]").textContent = "";
        if (item) {
          void searchCatalog("groups");
          void geoCoverage(item.id);
        }
      } else if (key === "groups") {
        clearCatalog("variables");
        if (item) void searchCatalog("variables");
      } else if (item) {
        const dataset = active.datasets;
        switchSeries(
          {
            dataset: dataset.id,
            title: dataset.title || dataset.id,
            group: active.groups.id,
            variable: item.id,
            label: item.label,
          },
          catalog.variables.map((v) => ({
            id: v.id,
            label: v.id + " · " + v.label,
          })),
        );
        status(
          "Variable selected. Choose Draw map to load it for the selected county.",
        );
      }
    };
  }
  function showTableSource(table) {
    const a = document.createElement("a");
    a.href =
      "https://data.census.gov/table/ACSDT5Y2024." + encodeURIComponent(table);
    a.textContent = "View the official table";
    a.rel = "noopener noreferrer";
    a.target = "_blank";
    $("[data-status]").append(" ", a);
  }
  function filterBulk() {
    cancel("bulk-status");
    const q = $("[data-bulk-query]").value.trim().toLowerCase(),
      matches = bulkTables.filter((t) =>
        (t.id + " " + t.title + " " + (t.universe || ""))
          .toLowerCase()
          .includes(q),
      ),
      initial = matches.slice(0, 180);
    $("[data-bulk-table]").innerHTML =
      '<option value="">Choose a table…</option>' +
      selectOptions(
        initial.map((t) => ({ id: t.id, label: t.id + " · " + t.title })),
      );
    $("[data-bulk-var]").innerHTML = "";
    bulkTable = null;
    $("[data-bulk-note]").textContent =
      fmt(matches.length) +
      " matching tables. " +
      (matches.length > 180
        ? "The first 180 are listed. Narrow your search for more."
        : "");
  }
  async function loadBulk() {
    if (bulkLoaded) return;
    const signal = fresh("bulk-tables"),
      box = $("[data-bulk-note]");
    box.textContent = "Loading the detailed table index…";
    try {
      const json = await staticJson("tables.json", signal);
      if (signal.aborted) return;
      if (!Array.isArray(json))
        throw Error("The table index could not be read.");
      bulkTables = json;
      bulkLoaded = true;
      filterBulk();
    } catch (err) {
      if (!signal.aborted)
        box.textContent = msg(err) + " Close and reopen this section to retry.";
    }
  }
  async function collectionProgress(){
    const signal=fresh("bulk-progress"),out=$("[data-bulk-progress]");
    try{
      const s=await bulkRequest("status",{},signal);
      if(signal.aborted||!Number.isFinite(s.total))return;
      out.textContent=fmt(s.completed)+" of "+fmt(s.total)+" tables collected · "+fmt(s.pending)+" pending · "+fmt(s.failed)+" failed.";
    }catch{
      if(!signal.aborted)out.textContent="The collection summary is unavailable. You can still search the local table index.";
    }
  }
  $("[data-bulk-browser]").ontoggle = (event) => {
    if (event.target.open) {void loadBulk();void collectionProgress();}
  };
  $("[data-bulk-query]").oninput = filterBulk;
  $("[data-bulk-table]").onchange = async (event) => {
    bulkTable = bulkTables.find((t) => t.id === event.target.value);
    $("[data-bulk-var]").innerHTML = selectOptions(
      (bulkTable?.variables || []).map((v) => ({
        id: v.id,
        label: v.id + " · " + v.label,
      })),
    );
    const signal = fresh("bulk-status");
    if (!bulkTable) return;
    const table = bulkTable.id,
      box = $("[data-bulk-note]");
    box.textContent = "Checking table availability…";
    try {
      const s = await bulkRequest("status", { table }, signal);
      if (!signal.aborted)
        box.textContent =
          "Collection status: " +
          (s.status || "unknown") +
          ". " + (s.rows===0?"No tract rows were published. ":Number.isFinite(s.rows)?fmt(s.rows)+" tract rows. ":"") +
          (bulkTable?.universe || "");
    } catch (err) {
      if (!signal.aborted) box.textContent = msg(err);
    }
  };
  $("[data-bulk-use]").onclick = () => {
    const pick = $("[data-bulk-var]"),
      v = pick.value;
    if (!v || !bulkTable) {
      $("[data-bulk-note]").textContent = "Choose a table and variable first.";
      return;
    }
    switchSeries(
      {
        dataset: BULK,
        title: "2024 ACS detailed tables",
        group: bulkTable.id,
        variable: v,
        label: pick.selectedOptions[0].textContent,
      },
      bulkTable.variables.map((v) => ({
        id: v.id,
        label: v.id + " · " + v.label,
      })),
    );
  };
  $("[data-browser]").ontoggle = (event) => {
    if (event.target.open && !catalog.datasets.length)
      void searchCatalog("datasets");
  };
  $("[data-state]").onchange = () => {
    needed();
    void counties("");
  };
  $("[data-county]").onchange = () => {
    needed();
    archiveLinks();
  };
  $("[data-indicator]").onchange = needed;
  $("[data-source]").onchange = (event) => {
    const value = event.target.value,
      preferred = $("[data-county]").value,
      previous = activeBySource.get(value);
    if (value === TIGER) setSource(startSeries, TIGERVARS);
    else if (value === ARCHIVE)
      setSource({ dataset: ARCHIVE, variable: "B19013_001E" }, stateVars);
    else if (previous) setSource(previous.s, previous.options);
    needed();
    void counties(preferred);
  };
  $("[data-draw]").onclick = () => void draw(true);
  $("[data-tract]").onchange = (event) => inspect(event.target.value);
  $("[data-map]").onclick = (event) => {
    const p = event.target.closest("[data-shape]");
    if (p) inspect(p.dataset.shape);
  };
  $("[data-fit]").onclick = () => {
    $("[data-map] svg")?.setAttribute("viewBox", "0 0 800 444");
  };
  $("[data-focus]").onclick = () => {
    const shape = shapes.find((x) => x.id === chosen);
    if (!shape) return;
    const [x, y, w, h] = shape.box,
      pad = Math.max(0.8, Math.max(w, h) * 0.12);
    $("[data-map] svg")?.setAttribute(
      "viewBox",
      [x - pad, y - pad, w + 2 * pad, h + 2 * pad].join(" "),
    );
  };
  $("[data-table]").onclick = (event) => {
    const b = event.target.closest("button");
    if (!b) return;
    if (b.hasAttribute("data-row")) {
      inspect(b.dataset.row);
      $("[data-tract]").focus();
    }
    if (b.hasAttribute("data-prev")) {
      page--;
      renderTable();
      $(
        "[data-table] [data-prev]:not(:disabled),[data-table] [data-next]:not(:disabled)",
      )?.focus();
    }
    if (b.hasAttribute("data-next")) {
      page++;
      renderTable();
      $(
        "[data-table] [data-next]:not(:disabled),[data-table] [data-prev]:not(:disabled)",
      )?.focus();
    }
  };
  $("[data-filter-rows]").oninput = () => {
    page = 0;
    renderTable();
  };
  $("[data-order]").onchange = () => {
    page = 0;
    renderTable();
  };
  $("[data-analyze]").onclick = runAnalysis;
  for (const s of ["[data-k]", "[data-x]"]) $(s).onchange = runAnalysis;
  const fileName = () =>
    (
      "econsolve-" +
      activeSelection.title +
      "-" +
      activeSelection.state +
      activeSelection.county +
      "-" +
      activeSelection.variable
    )
      .replace(/[^a-z0-9_-]+/gi, "-")
      .slice(0, 130);
  $("[data-csv]").onclick = () => {
    if (data)
      download(exportCsv(data), "text/csv;charset=utf-8", fileName() + ".csv");
  };
  $("[data-geo]").onclick = () => {
    if (data)
      download(
        JSON.stringify(data),
        "application/geo+json",
        fileName() + ".geojson",
      );
  };
  archiveLinks();
  loadManifest();
  void counties("039");
  void draw();
  async function selectCounty(fips,focus){
    if(!/^\d{5}$/.test(fips)||life.signal.aborted)return;
    const seq=++locationRequest,state=fips.slice(0,2),county=fips.slice(2);
    if(!$("[data-state] option[value='"+state+"']"))return;
    cancel("map");
    busyMap("Loading the selected county…");
    $("[data-state]").value=state;
    await counties(county);
    if(life.signal.aborted||seq!==locationRequest||$("[data-state]").value!==state)return;
    if($("[data-county]").value!==county){
      status("This county is unavailable for the selected source and year. Choose another release below.",true);return;
    }
    await draw(focus);
  }
  const fallback=()=>{
    if(life.signal.aborted)return;
    $("[data-globe]").hidden=true;
    $("[data-globe-fallback]").textContent="The 3D globe is unavailable in this browser. You can still explore the tract map and data below.";
  };
  void import("./globe.mjs").then(({mountGlobe})=>{
    if(life.signal.aborted)return;
    globe=mountGlobe($("[data-globe]"),{onCounty:selectCounty,onTract:inspect,onFallback:fallback,
      onAnalysis:()=>{const target=$(".atlas-config");target.scrollIntoView({block:"start"});$("[data-state]").focus({preventScroll:true});}});
    if(data&&activeSelection){globe.setData(data,activeSelection,getScale(data.features),{fly:flyOnLoad});globe.select(chosen);}
    else globe.setStatus($("[data-status]").textContent);
  }).catch(fallback);
  return () => {
    life.abort();
    globe?.destroy();
    for (const c of controllers.values()) c.abort();
    worker?.terminate();
    root.replaceChildren();
  };
}
