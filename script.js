"use strict";

const YaMap = {
    map: null,

    searchMarkers: [],

    locationMarker: null,

    initialize() {
        this.map = L.map("map", {
            zoomControl: true,
            attributionControl: true
        }).setView(
            [14.5995, 120.9842],
            6
        );

        L.tileLayer(
            "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                maxZoom: 19,

                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
        ).addTo(this.map);

        YaMapEvents.initialize();

        this.setStatus("Map ready.");
    },

    showResults(results) {
        const container =
            document.getElementById("searchResults");

        container.innerHTML = "";

        this.clearSearchMarkers();

        if (!results.length) {
            container.style.display = "none";
            return;
        }

        results.forEach(result => {
            const latitude =
                Number(result.lat);

            const longitude =
                Number(result.lon);

            const resultElement =
                document.createElement("div");

            resultElement.className = "result";

            const title =
                result.name ||
                result.display_name.split(",")[0];

            resultElement.innerHTML = `
                <div class="result-title">
                    ${this.escapeHTML(title)}
                </div>

                <div class="result-address">
                    ${this.escapeHTML(
                        result.display_name
                    )}
                </div>
            `;

            resultElement.addEventListener(
                "click",
                () => {
                    this.map.setView(
                        [latitude, longitude],
                        17
                    );

                    const marker =
                        this.searchMarkers.find(
                            item =>
                                item.result === result
                        );

                    if (marker) {
                        marker.marker.openPopup();
                    }

                    this.hideResults();
                }
            );

            container.appendChild(resultElement);

            const marker =
                L.marker([
                    latitude,
                    longitude
                ]).addTo(this.map);

            marker.bindPopup(`
                <strong>
                    ${this.escapeHTML(title)}
                </strong>
                <br>
                ${this.escapeHTML(
                    result.display_name
                )}
            `);

            this.searchMarkers.push({
                marker,
                result
            });
        });

        container.style.display = "block";
    },

    clearSearchMarkers() {
        this.searchMarkers.forEach(item => {
            this.map.removeLayer(item.marker);
        });

        this.searchMarkers = [];
    },

    hideResults() {
        document.getElementById(
            "searchResults"
        ).style.display = "none";
    },

    setLocationMarker(latitude, longitude) {
        if (this.locationMarker) {
            this.map.removeLayer(
                this.locationMarker
            );
        }

        this.locationMarker =
            L.marker([
                latitude,
                longitude
            ])
            .addTo(this.map)
            .bindPopup(
                "Your current location"
            );
    },

    setStatus(message) {
        document.getElementById(
            "status"
        ).textContent = message;
    },

    escapeHTML(value) {
        const element =
            document.createElement("div");

        element.textContent =
            String(value);

        return element.innerHTML;
    }
};

document.addEventListener(
    "DOMContentLoaded",
    () => YaMap.initialize()
);
