import test from "node:test";
import assert from "node:assert/strict";
import {
  allTracts,
  censusRequest,
  exportCsv,
  getScale,
  joinArchive,
  projectFeatures,
} from "../web/atlas.mjs";

const tract = (geoid, value, geometry = null) => ({
  type: "Feature",
  properties: { geoid, name: "Tract " + geoid, value },
  geometry,
});
const signal = new AbortController().signal;

test("county retrieval follows every page, de-duplicates tracts and refuses offset loops", async () => {
  const pages = [];
  const result = await allTracts(
    async (path, params) => {
      pages.push([path, params.offset]);
      return {
        type: "FeatureCollection",
        features: params.offset
          ? [tract("a", 9), tract("b", null)]
          : [tract("a", 8)],
        nextOffset: params.offset ? null : 1,
      };
    },
    {},
    signal,
  );
  assert.deepEqual(pages, [
    ["tracts", 0],
    ["tracts", 1],
  ]);
  assert.deepEqual(
    result.features.map((f) => f.properties.value),
    [9, null],
  );
  await assert.rejects(
    allTracts(
      async () => ({ type: "FeatureCollection", features: [], nextOffset: 0 }),
      {},
      signal,
    ),
    /repeated/,
  );
});
test("archive joins preserve GEOID leading zeros, real zeros, margins, unmatched rows and polygons", () => {
  const archive = {
    columns: ["GEOID", "TEST_001E", "TEST_001M"],
    rows: [
      ["01001000100", 0, 12],
      ["01001000200", null, null],
      ["02001000100", 45, 1],
    ],
  };
  const data = joinArchive(
    "01001",
    { id: "TEST_001E", table: "TEST" },
    archive,
    {
      features: [
        tract("01001000100", 99, { type: "Polygon", coordinates: [] }),
        tract("01001000300", 99, { type: "Polygon", coordinates: [] }),
      ],
    },
  );
  assert.equal(data.features.length, 3);
  assert.equal(data.features[0].properties.value, 0);
  assert.equal(data.features[0].properties.moe, 12);
  assert.equal(data.features[1].properties.value, null);
  assert.equal(data.features[2].properties.value, null);
  assert.equal(data.metadata.withoutGeometry, 1);
  assert.equal(data.metadata.withoutRecord, 1);
  const csv = exportCsv(data);
  assert.match(csv, /"01001000100".*?,0,12,/);
  assert.match(csv, /"01001000200"[^\n]*?,,,/);
});
test("CSV escapes quoted text and neutralizes spreadsheet formula injection", () => {
  const f = tract("06001000100", -1);
  f.properties.name = '=1+1,"bad"';
  const csv = exportCsv({ features: [f] });
  assert.ok(csv.includes('"\'=1+1,""bad"""'));
  assert.match(csv, /,-1,/);
});
test("map paths retain holes, separate islands, and dateline-crossing coordinates", () => {
  const shell = [
    [179, 50],
    [-179, 50],
    [-179, 51],
    [179, 51],
    [179, 50],
  ];
  const island = [
    [179.2, 50.1],
    [179.3, 50.2],
    [179.5, 50.1],
    [179.2, 50.1],
  ];
  const paths = projectFeatures([
    tract("a", 0, { type: "Polygon", coordinates: [shell, island] }),
    tract("b", 1, { type: "MultiPolygon", coordinates: [[shell], [island]] }),
    tract("c", null),
  ]);
  assert.equal(paths.length, 2);
  for (const p of paths) {
    assert.equal(p.d.match(/M/g).length, 2);
    assert.doesNotMatch(p.d, /NaN|Infinity/);
    assert.ok(p.box[3] > 100);
  }
});
test("quantile scale excludes unavailable observations without conflating them with zero", () => {
  const scale = getScale(
    [0, null, 1, 1, 2, 3, 8, 12, 50].map((v, i) => tract(String(i), v)),
  );
  assert.notEqual(scale.color(0), scale.color(null));
  assert.equal(scale.breaks.at(-1), 50);
  assert.equal(getScale([tract("a", null)]).bins.length, 0);
  assert.equal(getScale([tract("a", 7), tract("b", 7)]).bins.length, 1);
});
test("Census requests use a configured HTTPS origin with no cookies, secret headers, or redirects", async () => {
  const send = censusRequest(
    "https://example.test/stage/",
    async (url, init) => {
      assert.equal(
        url,
        "https://example.test/stage/tracts?state=01&dataset=2024%2Facs%2Facs5&offset=0",
      );
      assert.equal(init.credentials, "omit");
      assert.equal(init.headers, undefined);
      assert.equal(init.redirect, "error");
      return Response.json({ ok: true });
    },
  );
  assert.deepEqual(
    await send(
      "tracts",
      { state: "01", dataset: "2024/acs/acs5", offset: 0 },
      signal,
    ),
    { ok: true },
  );
  for (const base of [
    "",
    "http://example.test/",
    "https://user@example.test",
    "https://example.test/?key=unexpected",
  ])
    await assert.rejects(
      censusRequest(base, () => assert.fail())("datasets", {}, signal),
      /not been connected/,
    );
});
