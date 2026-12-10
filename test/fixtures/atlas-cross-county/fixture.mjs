import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (name) => JSON.parse(readFileSync(new URL(name, import.meta.url), "utf8"));
export const cases = read("published.json");
export const release = read("release.json");
export const income = "B19013_001E";
export const population = "B01003_001E";

export function publishedCells(tract, variable) {
  // The reference records keep the original Census sentinel codes.
  return tract[variable.split("_")[0]].map((cell) =>
    cell === -666666666 || cell === -222222222 ? null : cell,
  );
}

export function assertCountyCsv(csv, example, variable) {
  const [header, ...lines] = csv.trimEnd().split(/\r?\n/);
  assert.equal(header, '"geoid","name","value","moe","dataset","variable","state","county","units"');
  const observed = new Map();
  for (const line of lines) {
    const match = /^"(\d{11})","(?:[^"]|"")*",(\d*),(\d*),"2024\/acs\/acs5","([A-Z0-9_]+)","(\d{2})","(\d{3})",/.exec(line);
    assert.ok(match, `Unexpected county CSV record: ${line}`);
    const [, geoid, value, moe, metric, state, county] = match;
    assert.equal(metric, variable);
    assert.equal(state + county, example.fips);
    assert.ok(!observed.has(geoid), `Duplicate exported GEOID ${geoid}`);
    observed.set(geoid, [value, moe].map((cell) => (cell === "" ? null : Number(cell))));
  }
  assert.deepEqual(observed, new Map(example.tracts.map((t) => [t.geoid, publishedCells(t, variable)])));
}
