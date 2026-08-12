"use strict";

const YaMapAPI = {
    nominatimURL: "https://nominatim.openstreetmap.org",

    async search(query) {
        const params = new URLSearchParams({
            q: query,
            format: "jsonv2",
            addressdetails: "1",
            limit: "10"
        });

        const response = await fetch(
            `${this.nominatimURL}/search?${params.toString()}`,
            {
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                `Search failed: HTTP ${response.status}`
            );
        }

        return await response.json();
    },

    async reverse(latitude, longitude) {
        const params = new URLSearchParams({
            lat: latitude,
            lon: longitude,
            format: "jsonv2",
            addressdetails: "1"
        });

        const response = await fetch(
            `${this.nominatimURL}/reverse?${params.toString()}`,
            {
                headers: {
                    "Accept": "application/json"
                }
            }
        );

        if (!response.ok) {
            throw new Error(
                `Reverse geocoding failed: HTTP ${response.status}`
            );
        }

        return await response.json();
    }
};
