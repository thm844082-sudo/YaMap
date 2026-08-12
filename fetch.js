"use strict";

const YaMapAPI = {
    nominatim:
        "https://nominatim.openstreetmap.org",

    router:
        "https://router.project-osrm.org",

    async search(query) {
        const params = new URLSearchParams({
            q: query.trim(),
            format: "jsonv2",
            addressdetails: "1",
            limit: "8"
        });

        const response = await fetch(
            `${this.nominatim}/search?${params}`
        );

        if (!response.ok) {
            throw new Error("Search request failed.");
        }

        return response.json();
    },

    async reverse(lat, lon) {
        const params = new URLSearchParams({
            lat,
            lon,
            format: "jsonv2",
            addressdetails: "1"
        });

        const response = await fetch(
            `${this.nominatim}/reverse?${params}`
        );

        if (!response.ok) {
            throw new Error("Reverse geocoding failed.");
        }

        return response.json();
    },

    async route(points) {
        if (points.length < 2) {
            throw new Error("A route needs at least two points.");
        }

        const coordinates = points
            .map(point =>
                `${point.lng},${point.lat}`
            )
            .join(";");

        const params = new URLSearchParams({
            overview: "full",
            geometries: "geojson",
            steps: "true",
            alternatives: "false"
        });

        const response = await fetch(
            `${this.router}/route/v1/driving/${coordinates}?${params}`
        );

        if (!response.ok) {
            throw new Error("Routing request failed.");
        }

        const data = await response.json();

        if (data.code !== "Ok") {
            throw new Error(
                data.message || "No route found."
            );
        }

        return data;
    }
};
