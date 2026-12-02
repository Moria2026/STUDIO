// מפה אינטראקטיבית: טוענת את data/metro.geojson ומציגה שכבות
// צבעים מפלטת האינדיזיין
const METRO = "#F037B0"; // magenta: קו ותחנות
const WALK = "#B67B5B";  // clay: טווח הליכה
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
        L.polyline(latlngs, { color: METRO, weight: 6, opacity: 0.85 }).addTo(layers.line);
        bounds.push(...latlngs);
      } else if (g.type === "Point") {
        const [lng, lat] = g.coordinates;
        L.circle([lat, lng], {
          radius: WALK_RADIUS_M, color: WALK, weight: 1, fillColor: WALK, fillOpacity: 0.15,
        }).addTo(layers.radius);
        L.circleMarker([lat, lng], {
          radius: 9, color: "#FFFFFF", weight: 3, fillColor: METRO, fillOpacity: 1,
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
