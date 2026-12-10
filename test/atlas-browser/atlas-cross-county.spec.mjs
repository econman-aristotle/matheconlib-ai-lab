import { expect, test } from "@playwright/test";
import { text } from "node:stream/consumers";
import {
  assertCountyCsv, cases, income, population, publishedCells, release,
} from "../fixtures/atlas-cross-county/fixture.mjs";

const format = (value) => value === null ? "No data" : value.toLocaleString("en-US");
const shape = (page, geoid) => page.locator(`[data-map] path[data-shape="${geoid}"]`);

test.beforeEach(async ({ context, page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith("/atlas-data/")) return route.continue();
    const key = url.pathname.slice("/atlas-data/".length);
    return Object.hasOwn(release, key) ? route.fulfill({ json: release[key] }) : route.fulfill({ status: 404 });
  });
  await page.goto("/#atlas");
});

async function drawCounty(page, { fips, title }, variable) {
  await page.getByRole("combobox", { name: "State or territory", exact: true }).selectOption(fips.slice(0, 2));
  await page.getByRole("combobox", { name: "County or equivalent", exact: true }).selectOption(fips.slice(2));
  await page.getByRole("combobox", { name: "Indicator", exact: true }).selectOption(variable);
  await page.getByRole("button", { name: "Draw map", exact: true }).click();
  await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
  await expect(page.locator("[data-sources]")).toContainText("Boundary vintage 2024.");
}

async function expectProfile(page, tract, variable) {
  const profile = page.locator("[data-profile]");
  const [value, moe] = publishedCells(tract, variable);
  await expect(page.getByRole("combobox", { name: "Inspect a tract", exact: true })).toHaveValue(tract.geoid);
  await expect(profile.locator(".atlas-geoid")).toHaveText(`GEOID ${tract.geoid}`);
  await expect(profile.locator("dd").nth(0)).toHaveText(format(value));
  await expect(profile.locator("dt").nth(1)).toHaveText("90% margin of error");
  await expect(profile.locator("dd").nth(1)).toHaveText(moe === null ? "Unavailable" : `± ${format(moe)}`);
}

async function lookUp(page, tract, variable) {
  const [value, moe] = publishedCells(tract, variable);
  await page.getByLabel("Find a tract").fill(tract.geoid);
  const row = page.locator("[data-table] tbody tr");
  await expect(row).toHaveCount(1);
  await expect(row.getByRole("cell").nth(1)).toHaveText(tract.geoid);
  await expect(row.getByRole("cell").nth(2)).toHaveText(format(value));
  await expect(row.getByRole("cell").nth(3)).toHaveText(format(moe));
  await row.getByRole("button").click();
  await expectProfile(page, tract, variable);
}

async function download(page, example, variable, label, extension) {
  const ready = page.waitForEvent("download");
  await page.getByRole("button", { name: label, exact: true }).click();
  const file = await ready;
  expect(file.suggestedFilename()).toMatch(new RegExp(`-${example.fips}-${variable}\\.${extension}$`));
  return text(await file.createReadStream());
}

for (const example of cases) {
  test(`${example.title}: select a mapped tract, look up a different tract, and download ACS CSV`, async ({ page }) => {
    await drawCounty(page, example, income);
    const [primary, other] = example.tracts;
    await shape(page, primary.geoid).click();
    await expectProfile(page, primary, income);
    await expect(shape(page, primary.geoid)).toHaveClass("picked");
    await lookUp(page, other, income);
    await expect(shape(page, other.geoid)).toHaveClass("picked");
    await expect(page.getByRole("button", { name: "Zoom to tract" })).toBeEnabled();
    // Filtering the table does not filter the county download.
    assertCountyCsv(await download(page, example, income, "Download CSV", "csv"), example, income);
  });
}

test("San Juan's unmapped water tract is identifiable and retains its published zero and MOE", async ({ page }) => {
  const example = cases.find(({ fips }) => fips === "72127");
  const tract = example.tracts.find(({ mapped }) => !mapped);
  await drawCounty(page, example, population);
  await expect(shape(page, tract.geoid)).toHaveCount(0);
  await expect(page.locator("[data-sources]")).toContainText(/1 archive record.*no matching geometry/);
  await lookUp(page, tract, population);
  await expect(page.getByRole("button", { name: "Zoom to tract" })).toBeDisabled();
  assertCountyCsv(await download(page, example, population, "Download CSV", "csv"), example, population);
  const geo = JSON.parse(await download(page, example, population, "Download GeoJSON", "geojson"));
  const [value, moe] = publishedCells(tract, population);
  expect(geo.features.filter((f) => f.properties.geoid === tract.geoid)).toMatchObject([
    { geometry: null, properties: { geoid: tract.geoid, value, moe } },
  ]);
});
