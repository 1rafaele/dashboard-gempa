import type { EarthquakeResponse } from "./types.js";

const BASE_URL = "https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary";

/** feed contoh: "all_day", "all_hour", "2.5_day", "4.5_week" */
export async function fetchEarthquakes(feed: string): Promise<EarthquakeResponse> {
  const response = await fetch(`${BASE_URL}/${feed}.geojson`);
  if (!response.ok) {
    throw new Error(`Server menjawab HTTP ${response.status}`);
  }
  return (await response.json()) as EarthquakeResponse;
}
