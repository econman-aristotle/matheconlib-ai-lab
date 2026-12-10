# Census tract atlas methods

Use the atlas to ask whether nearby tracts have similar values within one county. For example, a tract with 1,000 housing units and a neighborhood average of 1,400 has 400 fewer units than the mean of its selected neighbors. Seeing a pattern is a starting point for research. Its cause requires separate evidence.

## Data and geography

Read the dataset, year, variable and unit shown with the map. For the 2020 Census layer, `POP100` and `HU100` are population and housing-unit counts. `AREALAND` and `AREAWATER` are areas in square meters. An apparently large value on a map of counts can arise from tract size. Choose or construct a rate when the economic question calls for one, using the appropriate denominator and excluding zero denominators. The [Census TIGERweb tract service](https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/Tracts_Blocks/MapServer/0) and the [2020 Census geographic fields](https://www2.census.gov/programs-surveys/decennial/2020/technical-documentation/complete-tech-docs/summary-file/2020Census_PL94_171Redistricting_StatesTechDoc_English.pdf) describe these source fields.

Tracts are joined by their full GEOID, including leading zeros. An analysis uses tracts with one unique, nonempty ID, a finite numeric value and a usable location. Both copies of a duplicated ID are excluded. A recorded zero is retained. The sample size and excluded count refer to features supplied to the analysis. They cannot reveal a failed page download or a tract omitted by a source. Analyze the whole county after all pages have loaded. Compare geographic boundaries before combining years.

When analyzing American Community Survey estimates, record the survey period and account for sampling uncertainty. Some estimates have large margins of error. The spatial calculation uses point estimates and does not propagate those margins of error. The Census Bureau provides separate [guidance on statistical testing of ACS estimates](https://www.census.gov/programs-surveys/acs/guidance/statistical-testing-tool.html).

## Which tracts are neighbors?

Each included tract chooses its nearest **k** other included tracts in the selected county. The default is four. The engine accepts one through sixteen and caps k at the number of other valid tracts. Rank is based on great-circle distance between representative points. Squared chord distance on the unit sphere gives the same ordering and works across the 180° meridian. Exact calculated ties are resolved by ascending GEOID.

The atlas prefers the Census internal latitude and longitude. If those are unavailable, it can use a GeoJSON point or derive a center from the largest exterior polygon ring. That fallback uses a local planar area centroid, accounts for the longitude wrap, and ignores holes and smaller parts. A center can lie outside a concave polygon. Neither center measures where people live or how they travel. See the [GeoDa distance weights workbook](https://geodacenter.github.io/workbook/4b_dist_weights/lab4b.html) for background on distances and representative points.

Each selected neighbor gets weight 1/k. A tract never counts itself. The graph is directed because tract A can select B even if B has closer neighbors. An offshore tract still selects neighbors and those links can span water or long distances. No neighbor across the county line is considered. Missing values change the graph because remaining tracts select their nearest usable neighbors. Compare results across plausible k values and inspect the county border before interpreting a pattern.

## Neighborhood average and global Moran’s I

The **spatial lag** is the unweighted average value of the selected neighbors, in the original variable’s units. A lag of 40 percent is the average of neighboring tract percentages. Calculating a combined population percentage would require their underlying numerators and denominators.

For tract i, let zᵢ be its value minus the county sample mean, and wᵢⱼ its weight on tract j. With row-standardized weights, the formula simplifies to

```text
I = Σᵢ [zᵢ × Σⱼ(wᵢⱼ zⱼ)] / Σᵢ zᵢ²
E[I under random labeling] = −1 / (n − 1)
```

The random-labeling reference keeps the values and neighborhoods fixed and changes their pairing. An observed index above its null expectation suggests neighboring values are more similar than under random labeling. An index below it suggests more contrast. The map of neighborhood averages does not provide local significance tests. We omit I for a constant variable or fewer than three usable tracts. A singleton has no neighborhood average. When k reaches n−1, all tracts have every other tract as a neighbor, so I is fixed at its null expectation and the test has no power. See [GeoDa's global spatial autocorrelation workbook](https://geodacenter.github.io/workbook/5a_global_auto/lab5a.html) for the relationship between weights, lags and Moran’s I.

## What the permutation p-value means

The engine orders tracts by GEOID, holds their weights fixed and randomly permutes the observed values B times. It uses a seeded Mulberry32 generator and Fisher–Yates shuffles to make a run reproducible. The default is 199 permutations and seed 42. The two-sided measure of extremeness is the absolute distance from the null expectation. Ties count, with a 10⁻¹² tolerance for floating-point differences. If m permuted distances are at least as large as the observed distance, the pseudo-p is (m+1)/(B+1). With the default settings the smallest possible result is 0.005. Zero permutations skips the p-value.

The p-value describes a random-labeling experiment conditional on this county’s observed estimates and chosen weights. A small value does not establish a spillover, separate composition from neighborhood effects or establish that individual residents follow the same pattern. Repeated searches across variables, counties and k values create multiple testing opportunities. Report the settings and treat exploratory findings accordingly.

## Optional two-variable diagnostic

The statistics module can fit an ordinary least-squares line across complete tracts, with one predictor and an intercept. It returns the slope in outcome units per predictor unit, intercept, R² and a descriptive Moran’s I for residuals. The latter rebuilds the neighbors on the same complete-case sample. A constant predictor or fewer than three complete tracts prevents the fit. A constant outcome has no defined R². A perfect fit has no residual variation to analyze. No residual permutation p-value or classical regression standard errors are reported. Spatially correlated errors, confounding and differing tract populations can change the interpretation. A slope across tracts cannot establish an individual or causal effect.

For reproduction, save the dataset and year, variable, county, valid tract count, excluded count, k, permutation count and seed. The dependency-free implementation lives in `web/atlas-stats.mjs`. Run `node --test test/atlas-stats.test.mjs` to check hand-calculated examples, missing values, reproducibility and edge cases.
