const RAD = Math.PI / 180;
const weights = "Directed k-nearest tracts, equal row-standardized weights";

const finite = n => typeof n === "number" && Number.isFinite(n);
const coord = n => typeof n === "string" && n.trim() ? Number(n) : n;
const validPoint = p => Array.isArray(p) && p.length >= 2 &&
  finite(p[0]) && finite(p[1]) && Math.abs(p[0]) <= 180 && Math.abs(p[1]) <= 90;
const wrapped = lng => ((lng + 180) % 360 + 360) % 360 - 180;
function defaultId(f) {
  return f?.properties?.geoid ?? f?.properties?.GEOID ?? f?.properties?.GEOID20 ?? f?.id;
}

// Planar area centroid of the largest exterior ring, with longitudes unwrapped
// around its first vertex. Used only if the source lacks a Census internal point.
function ringCenter(ring) {
  if (!Array.isArray(ring) || ring.length < 3 || !ring.every(validPoint)) return null;
  const [lng, lat] = ring[0];
  let area2 = 0, cx = 0, cy = 0, [px, py] = ring.at(-1);
  px = wrapped(px - lng); py -= lat;
  for (const [x0, y0] of ring) {
    const x = wrapped(x0 - lng), y = y0 - lat;
    const cross = px * y - x * py;
    area2 += cross; cx += (px + x) * cross; cy += (py + y) * cross;
    px = x; py = y;
  }
  if (!area2) return null;
  const p = [wrapped(lng + cx / (3 * area2)), lat + cy / (3 * area2)];
  return validPoint(p) ? { point:p, area: Math.abs(area2) * Math.cos(p[1] * RAD) } : null;
}
export function representativePoint(f) {
  const props = f?.properties ?? {};
  const p = [coord(props.longitude ?? props.INTPTLON ?? props.INTPTLON20),
    coord(props.latitude ?? props.INTPTLAT ?? props.INTPTLAT20)];
  if (validPoint(p)) return p;
  const g = f?.geometry;
  if (g?.type === "Point") return validPoint(g.coordinates) ? g.coordinates.slice(0, 2) : null;
  const polygons = g?.type === "Polygon" ? [g.coordinates] : g?.type === "MultiPolygon" ? g.coordinates : [];
  let largest = null;
  for (const poly of polygons ?? []) {
    const ring = ringCenter(poly?.[0]);
    if (ring && (!largest || ring.area > largest.area)) largest = ring;
  }
  return largest?.point ?? null;
}
function getId(f, id) {
  const key = id(f);
  return typeof key === "string" && key.trim() ? key.trim() :
    typeof key === "number" && Number.isSafeInteger(key) ? String(key) : null;
}
function angularPosition([lon, lat]) {
  const c = Math.cos(lat * RAD), lng = lon * RAD;
  return [c * Math.cos(lng), c * Math.sin(lng), Math.sin(lat * RAD)];
}
function graph(rows, k) {
  const n = rows.length, near = new Int32Array(n * k).fill(-1), distances = new Float64Array(n * k).fill(Infinity);
  const pos = rows.map(r => angularPosition(r.center));
  function insert(i, j, d) {
    const start = i * k, end = start + k - 1;
    if (d > distances[end] || (d === distances[end] && j > near[end])) return;
    let at = end;
    while (at > start && (d < distances[at - 1] || (d === distances[at - 1] && j < near[at - 1]))) {
      distances[at] = distances[at - 1]; near[at] = near[at - 1]; at--;
    }
    distances[at] = d; near[at] = j;
  }
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      // Squared chord distance on the unit sphere has exactly the same ordering
      // as great-circle distance. Each unordered pair is measured only once.
      const a = pos[i], b = pos[j];
      const d = (a[0]-b[0])**2 + (a[1]-b[1])**2 + (a[2]-b[2])**2;
      insert(i,j,d); insert(j,i,d);
    }
  }
  return near;
}
function random32(seed) {
  return () => {
    seed = (seed + 0x6D2B79F5) >>> 0;
    let x = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}
function average(values) {
  if (!values.length) return null;
  const base = values[0];
  return base + values.reduce((s, v) => s + (v - base), 0) / values.length;
}
function spatialI(z, ss, near, k) {
  let acc = 0, l = 0;
  for (let i = 0; i < z.length; i++) {
    let sum = 0;
    for (let j = 0; j < k; j++) sum += z[near[l++]];
    acc += z[i] * sum;
  }
  return acc / (k * ss);
}
function boundedInt(x, min, max, name) {
  if (!Number.isInteger(x) || x < min || x > max) throw RangeError(name + " must be an integer from " + min + " through " + max);
  return x;
}
function usable(features, {id = defaultId, point = representativePoint, value = f => f?.properties?.value}) {
  const ids = features.map(f => getId(f, id)), counts = new Map();
  for (const key of ids) counts.set(key, (counts.get(key) || 0) + 1);
  const rows = [];
  for (let i = 0; i < features.length; i++) {
    if (!ids[i] || counts.get(ids[i]) > 1) continue;
    const v = value(features[i]), center = point(features[i]);
    if (finite(v) && validPoint(center)) rows.push({id:ids[i], value:v, center:center.slice(0,2), feature:features[i]});
  }
  return rows.sort((a,b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
export function analyzeSpatial(features, options = {}) {
  if (!Array.isArray(features)) throw TypeError("Expected an array of GeoJSON features");
  const requestedK = boundedInt(options.k ?? 4, 1, 16, "k");
  const permutations = boundedInt(options.permutations ?? 199, 0, 999, "permutations");
  const seed = boundedInt(options.seed ?? 42, 0, 4294967295, "seed");
  const sorted = usable(features, options), n = sorted.length;
  const k = Math.max(0, Math.min(requestedK, n-1)), near = k ? graph(sorted,k) : [];
  const values = sorted.map(r => r.value), mean = average(values), z = values.map(x => x - mean);
  const ss = z.reduce((s,v) => s + v*v, 0), sd = n ? Math.sqrt(ss/n) : 0;
  const rows = sorted.map(({id, value, center}, i) => {
    let sum = 0;
    const neighbors = [];
    for (let j = 0; j < k; j++) {
      const m = near[i*k+j]; neighbors.push(sorted[m].id); sum += z[m];
    }
    return {id, value, center, neighbors, lag:k ? mean + sum/k : null, z:sd ? z[i]/sd : null,
      lagZ:k && sd ? sum/(k*sd) : null};
  });
  const result = {n, excluded:features.length-n, requestedK,k,permutations,seed,weights,mean,rows,
    moranI:null, expectedI:null, pValue:null, reason:null};
  if (n < 3) return {...result, reason:"At least three tracts with usable values and locations are required."};
  if (!ss) return {...result, reason:"All included tracts have the same value."};
  const observed = spatialI(z, ss, near, k), expected = -1/(n-1);
  result.moranI = observed; result.expectedI = expected;
  if (!permutations) return result;
  const random = random32(seed), shuffled = new Float64Array(n);
  let extreme = 0;
  const target = Math.abs(observed - expected);
  for (let b = 0; b < permutations; b++) {
    shuffled.set(z);
    for (let i = n-1; i > 0; i--) {
      const j = Math.floor(random()*(i+1)), v = shuffled[i]; shuffled[i] = shuffled[j]; shuffled[j] = v;
    }
    if (Math.abs(spatialI(shuffled,ss,near,k) - expected) + 1e-12 >= target) extreme++;
  }
  result.pValue = (extreme+1)/(permutations+1);
  return result;
}

// Descriptive OLS for aligned numeric variables on the same tract records.
// Residuals carry no permutation p-value under this fitted model.
export function analyzeSpatialRegression(features, options = {}) {
  if (typeof options.predictor !== "function") throw TypeError("Expected a predictor accessor");
  const rows = usable(features, options).map(r => ({...r, x:options.predictor(r.feature)})).filter(r => finite(r.x));
  const n = rows.length, out = {n, excluded:features.length-n, slope:null, intercept:null,
    rSquared:null, residualMoranI:null, reason:null};
  if (n < 3) return {...out, reason:"At least three complete tracts are required for this fit."};
  const mx=average(rows.map(r=>r.x)), my=average(rows.map(r=>r.value));
  let xx=0, yy=0, xy=0;
  for (const {x,value} of rows) {xx+=(x-mx)**2; yy+=(value-my)**2; xy+=(x-mx)*(value-my);}
  if (!xx) return {...out, reason:"The predictor is constant."};
  const slope=xy/xx, intercept=my-slope*mx;
  const rss = rows.reduce((sum,r) => sum + ((r.value-my)-slope*(r.x-mx))**2,0);
  const residualMoranI = rss <= Number.EPSILON**2 * yy * 64 ? null : analyzeSpatial(rows, {
    id:r=>r.id, value:r=>(r.value-my)-slope*(r.x-mx), point:r=>r.center, k:options.k, permutations:0
  }).moranI;
  return {...out,slope,intercept,rSquared: yy ? Math.max(0,Math.min(1,1-rss/yy)) : null,residualMoranI};
}
