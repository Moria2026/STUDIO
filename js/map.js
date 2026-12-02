// מפה אינטראקטיבית: טוענת את data/metro.geojson ומציגה שכבות
const ACCENT = "#0e6b5c";
const WALK_RADIUS_M = 500;

const map = L.map("map").setView([31.9275, 34.8700], 14);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19,
  attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);

const layers = {
  line: L.layerGroup().addTo(map),
  stations: L.layerGroup().addTo(map),
  radius: L.layerGroup().addTo(map),
};

function showStation(p) {
  document.getElementById("station-info").innerHTML = `
    <h3>${p.name}</h3>
    <p style="margin:0">${p.description || ""}</p>`;
}

fetch("data/metro.geojson")
  .then((r) => r.json())
  .then((data) => {
    const bounds = [];
    data.features.forEach((f) => {
      const g = f.geometry;
      if (g.type === "LineString") {
        const latlngs = g.coordinates.map(([lng, lat]) => [lat, lng]);
        L.polyline(latlngs, { color: ACCENT, weight: 6, opacity: 0.85 }).addTo(layers.line);
        bounds.push(...latlngs);
      } else if (g.type === "Point") {
        const [lng, lat] = g.coordinates;
        L.circle([lat, lng], {
          radius: WALK_RADIUS_M, color: ACCENT, weight: 1, fillColor: ACCENT, fillOpacity: 0.12,
        }).addTo(layers.radius);
        L.circleMarker([lat, lng], {
          radius: 9, color: "#fff", weight: 3, fillColor: ACCENT, fillOpacity: 1,
        })
          .bindTooltip(f.properties.name, { direction: "top", offset: [0, -8] })
          .on("click", () => showStation(f.properties))
          .addTo(layers.stations);
        bounds.push([lat, lng]);
      }
    });
    if (bounds.length) map.fitBounds(bounds, { padding: [40, 40] });
  })
  .catch((err) => console.error("שגיאה בטעינת נתוני המפה", err));

document.querySelectorAll("[data-layer]").forEach((box) => {
  box.addEventListener("change", () => {
    const layer = layers[box.dataset.layer];
    box.checked ? layer.addTo(map) : map.removeLayer(layer);
  });
});
