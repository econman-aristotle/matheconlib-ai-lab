import assert from "node:assert/strict";
import test from "node:test";
import { exportCsv, joinArchive, projectFeatures } from "../web/atlas.mjs";
import {
  assertCountyCsv, cases, income, population, release,
} from "./fixtures/atlas-cross-county/fixture.mjs";

for (const example of cases) {
  test(`2024 Atlas county CSV and polygon coverage agree with Census: ${example.title}`, () => {
    const { fips, tracts } = example;
    const raw = release[`county/${fips}.json`];
    const geometry = release[`geometry/${fips}.geojson`];
    const mapped = tracts.filter((t) => t.mapped).map((t) => t.geoid);
    for (const variable of [income, population]) {
      const measure = release["manifest.json"].variables.find((v) => v.id === variable);
      const data = joinArchive(fips, measure, raw, geometry);
      assert.equal(data.metadata.withoutGeometry, tracts.length - mapped.length);
      assert.deepEqual(projectFeatures(data.features).map((p) => p.id), mapped);
      assertCountyCsv(exportCsv(data), example, variable);
    }
  });
}
