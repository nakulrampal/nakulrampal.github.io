(function () {
    "use strict";

    const places = [
        { id: "THA", name: "Thailand" },
        { id: "MYS", name: "Malaysia" },
        { id: "SGP", name: "Singapore" },
        { id: "IDN", name: "Indonesia" },
        { id: "PHL", name: "Philippines" },
        { id: "KHM", name: "Cambodia" },
        { id: "VNM", name: "Vietnam" },
        { id: "CHN", name: "China" },
        { id: "TWN", name: "Taiwan" },
        { id: "JPN", name: "Japan" },
        { id: "KOR", name: "South Korea" },
        { id: "IND", name: "India" },
        { id: "ARE", name: "United Arab Emirates", aliases: "UAE" },
        { id: "QAT", name: "Qatar" },
        { id: "JOR", name: "Jordan" },
        { id: "TUR", name: "Turkey" },
        { id: "USA", name: "United States", aliases: "USA US" },
        { id: "GBR", name: "United Kingdom", note: "England, Scotland", aliases: "UK Britain" },
        { id: "FRA", name: "France" },
        { id: "ESP", name: "Spain" },
        { id: "PRT", name: "Portugal" },
        { id: "VAT", name: "Vatican City" },
        { id: "ITA", name: "Italy" },
        { id: "NLD", name: "Netherlands" },
        { id: "DEU", name: "Germany" },
        { id: "AUT", name: "Austria" },
        { id: "AND", name: "Andorra" },
        { id: "CHE", name: "Switzerland" },
        { id: "CZE", name: "Czech Republic", aliases: "Czechia" },
        { id: "SVK", name: "Slovakia" },
        { id: "SVN", name: "Slovenia" },
        { id: "HRV", name: "Croatia" },
        { id: "HUN", name: "Hungary" },
        { id: "POL", name: "Poland" },
        { id: "DNK", name: "Denmark" },
        { id: "NOR", name: "Norway" },
        { id: "SWE", name: "Sweden" },
        { id: "FIN", name: "Finland" },
        { id: "ISL", name: "Iceland" },
        { id: "LVA", name: "Latvia" },
        { id: "LTU", name: "Lithuania" },
        { id: "EST", name: "Estonia" },
        { id: "ROU", name: "Romania" },
        { id: "MLT", name: "Malta" },
        { id: "LUX", name: "Luxembourg" },
        { id: "BGR", name: "Bulgaria" },
        { id: "GRC", name: "Greece" },
        { id: "CYP", name: "Cyprus" },
        { id: "COL", name: "Colombia" },
        { id: "PER", name: "Peru" },
        { id: "CHL", name: "Chile" },
        { id: "ARG", name: "Argentina" },
        { id: "PAN", name: "Panama" },
        { id: "BEL", name: "Belgium" },
        { id: "MKD", name: "North Macedonia" },
        { id: "BRA", name: "Brazil" },
        { id: "SAU", name: "Saudi Arabia" },
        { id: "EGY", name: "Egypt" },
        { id: "AZE", name: "Azerbaijan" },
        { id: "UZB", name: "Uzbekistan" },
        { id: "TJK", name: "Tajikistan" },
        { id: "KGZ", name: "Kyrgyzstan" },
        { id: "KAZ", name: "Kazakhstan" },
        { id: "CAN", name: "Canada" },
        { id: "KNA", name: "Saint Kitts and Nevis", aliases: "St Kitts" },
        { id: "BRB", name: "Barbados" },
        { id: "ATG", name: "Antigua and Barbuda" },
        { id: "MEX", name: "Mexico" },
        { id: "SXM", name: "Sint Maarten", note: "Dutch Caribbean", aliases: "Saint Marteen St Maarten" }
    ].sort(function (a, b) { return a.name.localeCompare(b.name); });

    const trigger = document.getElementById("travel-trigger");
    const dialog = document.getElementById("travel-dialog");
    if (!trigger || !dialog || typeof dialog.showModal !== "function") return;

    const mapElement = document.getElementById("travel-map");
    const picker = document.getElementById("travel-place-picker");
    const status = document.getElementById("travel-map-status");
    const selected = document.getElementById("travel-selected");
    const retry = document.getElementById("travel-retry");
    const worldButton = document.getElementById("travel-world");
    const byId = new Map(places.map(function (place) { return [place.id, place]; }));
    const layers = new Map();
    const markers = new Map();
    const tinyPlaces = new Set(["VAT", "SGP", "SXM", "KNA", "BRB", "ATG", "MLT", "AND", "LUX", "QAT", "CYP"]);
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let map;
    let loading;
    let selectedId;
    let previousOverflow;

    function placeLabel(place) {
        return place.name + (place.note ? " (" + place.note + ")" : "");
    }

    function styleFor(place) {
        return {
            color: place ? "#729d8f" : "#fff",
            weight: 0.65,
            fillColor: place ? "#9ec8bb" : "#eff1f2",
            fillOpacity: 1
        };
    }

    function resetWorld() {
        map.closePopup();
        selectedId = null;
        picker.value = "";
        selected.textContent = "All places";
        refreshStyles();
        map.setMinZoom(0.25);
        map.fitBounds([[-57, -168], [77, 178]], { padding: [12, 12], animate: false });
        map.setMinZoom(map.getZoom());
    }

    function refreshStyles() {
        layers.forEach(function (layer, id) {
            const style = styleFor(byId.get(id));
            if (id === selectedId) {
                style.color = "#273139";
                style.weight = 2.5;
            }
            layer.setStyle(style);
        });
    }

    function selectPlace(place, zoom) {
        if (!map) return;
        const layer = layers.get(place.id);
        if (!layer) return;
        const feature = layer.feature;
        const point = feature.properties.label;
        selectedId = place.id;
        picker.value = place.id;
        selected.textContent = placeLabel(place);
        refreshStyles();
        layer.bringToFront();
        markers.forEach(function (marker) { marker.bringToFront(); });
        if (zoom) {
            const bounds = layer.getBounds();
            if (bounds.getEast() - bounds.getWest() > 50) {
                map.setView(point, 3.5, { animate: !reduceMotion });
            } else {
                map.fitBounds(bounds, { padding: [32, 32], maxZoom: 6, animate: !reduceMotion });
            }
        }
        const content = document.createElement("div");
        content.textContent = placeLabel(place);
        window.L.popup({ autoPan: false }).setLatLng(point).setContent(content).openOn(map);
    }

    function loadScript(path, ready) {
        if (ready()) return Promise.resolve();
        return new Promise(function (resolve, reject) {
            const script = document.createElement("script");
            script.src = path;
            script.onload = function () {
                if (ready()) resolve();
                else reject(new Error("Missing map asset"));
            };
            script.onerror = function () {
                script.remove();
                reject(new Error("Unable to load map asset"));
            };
            document.head.appendChild(script);
        });
    }

    async function initializeMap() {
        await Promise.all([
            loadScript("assets/vendor/leaflet/leaflet.js", function () { return Boolean(window.L); }),
            loadScript("assets/travel-countries.js", function () { return Boolean(window.NAKUL_TRAVEL_GEOGRAPHY); })
        ]);
        if (!dialog.open) return;
        const L = window.L;
        map = L.map(mapElement, {
            center: [20, 10], zoom: 1, zoomSnap: 0.25,
            maxZoom: 7, minZoom: 0.25,
            maxBounds: [[-80, -220], [85, 230]], maxBoundsViscosity: 0.8,
            scrollWheelZoom: false,
            attributionControl: true
        });
        map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
        L.geoJSON(window.NAKUL_TRAVEL_GEOGRAPHY, {
            filter: function (feature) { return feature.id !== "ATA"; },
            style: function (feature) { return styleFor(byId.get(feature.id)); },
            onEachFeature: function (feature, layer) {
                const place = byId.get(feature.id);
                if (!place) return;
                layers.set(place.id, layer);
                layer.bindTooltip(placeLabel(place), { sticky: true });
                layer.on("click", function () { selectPlace(place, false); });
            }
        }).addTo(map);
        places.forEach(function (place) {
            const layer = layers.get(place.id);
            if (!layer) throw new Error("Missing travel destination: " + place.id);
            if (!tinyPlaces.has(place.id)) return;
            const marker = L.circleMarker(layer.feature.properties.label, {
                radius: 3.5, color: "#fff", weight: 1,
                fillColor: "#487d6f", fillOpacity: 1
            }).addTo(map);
            marker.bindTooltip(placeLabel(place), { direction: "top" });
            marker.on("click", function () { selectPlace(place, false); });
            markers.set(place.id, marker);
        });
        mapElement.setAttribute("aria-busy", "false");
        worldButton.disabled = false;
        picker.disabled = false;
        status.hidden = true;
        resetWorld();
    }

    function ensureMap() {
        if (map) {
            map.invalidateSize();
            return;
        }
        if (loading) return;
        status.hidden = false;
        mapElement.setAttribute("aria-busy", "true");
        status.textContent = "Loading map...";
        retry.hidden = true;
        loading = initializeMap().catch(function (error) {
            if (map) map.remove();
            map = null;
            layers.clear();
            markers.clear();
            picker.disabled = true;
            worldButton.disabled = true;
            mapElement.setAttribute("aria-busy", "false");
            status.textContent = "The map could not be loaded.";
            retry.hidden = false;
            console.error(error);
        }).finally(function () { loading = null; });
    }

    trigger.addEventListener("click", function () {
        previousOverflow = document.body.style.overflow;
        dialog.showModal();
        document.body.style.overflow = "hidden";
        window.requestAnimationFrame(ensureMap);
    });
    document.getElementById("travel-close").addEventListener("click", function () { dialog.close(); });
    dialog.addEventListener("click", function (event) {
        const bounds = dialog.getBoundingClientRect();
        if (event.target === dialog && (event.clientX < bounds.left || event.clientX > bounds.right ||
            event.clientY < bounds.top || event.clientY > bounds.bottom)) dialog.close();
    });
    dialog.addEventListener("close", function () {
        document.body.style.overflow = previousOverflow;
        trigger.focus({ preventScroll: true });
    });
    worldButton.addEventListener("click", resetWorld);
    retry.addEventListener("click", ensureMap);
    picker.addEventListener("change", function () {
        if (picker.value) selectPlace(byId.get(picker.value), true);
        else resetWorld();
    });
    new ResizeObserver(function () {
        if (map && dialog.open) map.invalidateSize();
    }).observe(mapElement);
    places.forEach(function (place) {
        const option = document.createElement("option");
        option.value = place.id;
        option.textContent = placeLabel(place);
        picker.appendChild(option);
    });
    trigger.hidden = false;
}());
