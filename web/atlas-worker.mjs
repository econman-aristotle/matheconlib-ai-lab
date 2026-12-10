import { analyzeSpatial, analyzeSpatialRegression } from "./atlas-stats.mjs";

self.onmessage = ({ data }) => {
  try {
    const options = {
      k: data.k,
      permutations: 199,
      seed: 42,
      id: (f) => f.properties.geoid,
      value: (f) => f.properties.value,
    };
    const result = analyzeSpatial(data.features, options);
    const regression = data.predictor
      ? analyzeSpatialRegression(data.features, {
          ...options,
          predictor: (f) => data.predictor[f.properties.geoid] ?? null,
        })
      : null;
    self.postMessage({ result, regression });
  } catch {
    self.postMessage({
      error: "Spatial analysis could not be completed for this selection.",
    });
  }
};
