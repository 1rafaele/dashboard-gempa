import { fetchEarthquakes } from "./api.js";
import { startBackground } from "./background.js";
import type { EarthquakeFeature, SortKey } from "./types.js";

declare const L: any; // Leaflet (dimuat lewat CDN)

const $ = <T extends HTMLElement>(id: string): T => {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Elemen #${id} tidak ditemukan`);
  return el as T;
};

const feedSelect = $<HTMLSelectElement>("feed");
const searchInput = $<HTMLInputElement>("search");
const magSelect = $<HTMLSelectElement>("minMag");
const sortSelect = $<HTMLSelectElement>("sort");
const refreshBtn = $<HTMLButtonElement>("refresh");
const moreBtn = $<HTMLButtonElement>("more");
const statusBox = $("status");
const listBox = $("list");
const dialog = $<HTMLDialogElement>("detail");
const detailBody = $("detailBody");

const PAGE_SIZE = 24;
let all: EarthquakeFeature[] = [];
let filtered: EarthquakeFeature[] = [];
let shown = 0;
let map: any = null;
let markers: any = null;

function esc(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

function magClass(m: number): string {
  if (m < 3) return "m-low";
  if (m < 5) return "m-mid";
  if (m < 6) return "m-high";
  return "m-max";
}

function magColor(m: number): string {
  return { "m-low": "#a3a3a3", "m-mid": "#facc15", "m-high": "#fb923c", "m-max": "#ef4444" }[magClass(m)] as string;
}

const fmtTime = (ms: number): string =>
  new Date(ms).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });

function setStatus(kind: "loading" | "error" | "info", message: string): void {
  statusBox.hidden = false;
  statusBox.className = `status ${kind}`;
  statusBox.textContent = message;
}

async function load(): Promise<void> {
  setStatus("loading", "Memuat data gempa...");
  refreshBtn.disabled = true;
  try {
    const data = await fetchEarthquakes(feedSelect.value);
    all = data.features.filter((f) => f.properties.mag !== null);
    $("updated").textContent = new Date(data.metadata.generated).toLocaleTimeString("id-ID");
    statusBox.hidden = true;
    applyFilters();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
    setStatus("error", `Gagal memuat data: ${msg}`);
  } finally {
    refreshBtn.disabled = false;
  }
}

function applyFilters(): void {
  const q = searchInput.value.trim().toLowerCase();
  const min = Number(magSelect.value);
  const sort = sortSelect.value as SortKey;

  filtered = all
    .filter((f) => (f.properties.mag ?? 0) >= min)
    .filter((f) => (f.properties.place ?? "").toLowerCase().includes(q))
    .sort((a, b) =>
      sort === "mag"
        ? (b.properties.mag ?? 0) - (a.properties.mag ?? 0)
        : b.properties.time - a.properties.time
    );

  shown = 0;
  listBox.innerHTML = "";
  if (filtered.length === 0) {
    setStatus("info", "Tidak ada gempa yang cocok dengan filter.");
  } else {
    statusBox.hidden = true;
  }
  renderMore();
  renderStats();
  renderMap();
}

function renderMore(): void {
  const chunk = filtered.slice(shown, shown + PAGE_SIZE);
  const html = chunk
    .map((f) => {
      const p = f.properties;
      const m = p.mag ?? 0;
      return `<article class="card">
        <span class="badge ${magClass(m)}">M ${m.toFixed(1)}</span>
        <h3>${esc(p.place ?? "Lokasi tidak diketahui")}</h3>
        <p>${fmtTime(p.time)} · Kedalaman ${f.geometry.coordinates[2].toFixed(0)} km</p>
        <button class="btn" type="button" data-id="${esc(f.id)}">Lihat detail</button>
      </article>`;
    })
    .join("");
  listBox.insertAdjacentHTML("beforeend", html);
  shown += chunk.length;
  moreBtn.hidden = shown >= filtered.length;
}

function renderStats(): void {
  $("statTotal").textContent = String(filtered.length);
  if (filtered.length === 0) {
    $("statMax").textContent = "-";
    $("statMaxPlace").textContent = "";
    $("statAvg").textContent = "-";
    return;
  }
  const strongest = filtered.reduce((a, b) => ((b.properties.mag ?? 0) > (a.properties.mag ?? 0) ? b : a));
  const avg = filtered.reduce((sum, f) => sum + (f.properties.mag ?? 0), 0) / filtered.length;
  $("statMax").textContent = `M ${(strongest.properties.mag ?? 0).toFixed(1)}`;
  $("statMaxPlace").textContent = strongest.properties.place ?? "";
  $("statAvg").textContent = avg.toFixed(2);
}

function initMap(): void {
  if (typeof L === "undefined") return;
  map = L.map("map", { worldCopyJump: true }).setView([10, 120], 2);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);
  markers = L.layerGroup().addTo(map);
}

function renderMap(): void {
  if (!map) return;
  markers.clearLayers();
  for (const f of filtered) {
    const m = f.properties.mag ?? 0;
    const [lon, lat] = f.geometry.coordinates;
    L.circleMarker([lat, lon], {
      radius: 3 + m * 1.8,
      color: magColor(m),
      weight: 1,
      fillOpacity: 0.55,
    })
      .bindPopup(`<strong>M ${m.toFixed(1)}</strong><br>${esc(f.properties.place ?? "")}<br>${fmtTime(f.properties.time)}`)
      .addTo(markers);
  }
}

function openDetail(id: string): void {
  const f = all.find((x) => x.id === id);
  if (!f) return;
  const p = f.properties;
  const [lon, lat, depth] = f.geometry.coordinates;
  detailBody.innerHTML = `
    <h2>M ${(p.mag ?? 0).toFixed(1)} · ${esc(p.place ?? "Lokasi tidak diketahui")}</h2>
    <dl>
      <dt>Waktu</dt><dd>${fmtTime(p.time)}</dd>
      <dt>Koordinat</dt><dd>${lat.toFixed(3)}, ${lon.toFixed(3)}</dd>
      <dt>Kedalaman</dt><dd>${depth.toFixed(1)} km</dd>
      <dt>Potensi tsunami</dt><dd>${p.tsunami === 1 ? "Ya (cek BMKG/NOAA)" : "Tidak ada peringatan"}</dd>
      <dt>Dirasakan</dt><dd>${p.felt ?? 0} laporan</dd>
      <dt>Status</dt><dd>${esc(p.status)}</dd>
      <dt>Sumber</dt><dd><a href="${esc(p.url)}" target="_blank" rel="noopener">Halaman USGS</a></dd>
    </dl>`;
  dialog.showModal();
}

feedSelect.addEventListener("change", () => void load());
refreshBtn.addEventListener("click", () => void load());
searchInput.addEventListener("input", applyFilters);
magSelect.addEventListener("change", applyFilters);
sortSelect.addEventListener("change", applyFilters);
moreBtn.addEventListener("click", renderMore);
listBox.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("button[data-id]");
  if (btn?.dataset.id) openDetail(btn.dataset.id);
});
$("closeDetail").addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (e) => {
  if (e.target === dialog) dialog.close();
});

initMap();
startBackground();
void load();
setInterval(() => void load(), 5 * 60 * 1000); // auto-refresh tiap 5 menit