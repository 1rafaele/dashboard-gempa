export interface EarthquakeProperties {
  mag: number | null;
  place: string | null;
  time: number;
  updated: number;
  url: string;
  felt: number | null;
  alert: string | null;
  tsunami: number;
  sig: number;
  title: string;
  type: string;
  status: string;
}

export interface EarthquakeFeature {
  id: string;
  properties: EarthquakeProperties;
  geometry: { type: "Point"; coordinates: [number, number, number] }; // [lon, lat, depth km]
}

export interface EarthquakeResponse {
  metadata: { generated: number; title: string; count: number };
  features: EarthquakeFeature[];
}

export type SortKey = "time" | "mag";
