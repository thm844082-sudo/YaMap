"use strict";

const YaMapAPI = {
    nominatimURL:
        "https://nominatim.openstreetmap.org",

    lastSearch: "",
    lastSearchTime: 0,

    async search(query) {
        const cleanQuery =
            query.trim();

        if (!cleanQuery) {
            return [];
        }

        const now =
            Date.now();

        if (
            cleanQuery === this.lastSearch &&
            now - this.lastSearchTime < 10000
        ) {
            return [];
        }

        this.lastSearch =
            cleanQuery;

        this.lastSearchTime =
            now;

        const params =
            new URLSearchParams({
                q: cleanQuery,
                format: "jsonv2",
                addressdetails: "1",
                limit: "10"
            });

        const response =
            await fetch(
                `${this.nominatimURL}/search?${params.toString()}`,
                {
                    headers: {
                        "Accept":
                            "application/json"
                    }
                }
            );

        if (!response.ok) {
            throw new Error(
                `Nominatim HTTP ${response.status}`
            );
        }

        return await response.json();
    },

    async reverse(latitude, longitude) {
        const params =
            new URLSearchParams({
                lat: latitude,
                lon: longitude,
                format: "jsonv2",
                addressdetails: "1"
            });

        const response =
            await fetch(
                `${this.nominatimURL}/reverse?${params.toString()}`,
                {
                    headers: {
                        "Accept":
                            "application/json"
                    }
                }
            );

        if (!response.ok) {
            throw new Error(
                `Reverse geocoding HTTP ${response.status}`
            );
        }

        return await response.json();
    }
};
