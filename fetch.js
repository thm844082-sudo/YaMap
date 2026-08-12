const YaMapAPI = {
    async search(query) {
        const url =
            "https://nominatim.openstreetmap.org/search?" +
            new URLSearchParams({
                q: query,
                format: "json",
                addressdetails: "1",
                limit: "8"
            });

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Search HTTP ${response.status}`);
        }

        return response.json();
    },

    async reverse(lat, lon) {
        const url =
            "https://nominatim.openstreetmap.org/reverse?" +
            new URLSearchParams({
                lat,
                lon,
                format: "json",
                zoom: "18",
                addressdetails: "1"
            });

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Reverse HTTP ${response.status}`);
        }

        return response.json();
    },

    async route(start, destination) {
        const coordinates =
            `${start.lng},${start.lat};${destination.lng},${destination.lat}`;

        const url =
            `https://router.project-osrm.org/route/v1/driving/${coordinates}` +
            `?overview=full&geometries=geojson&steps=true&annotations=true`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Routing HTTP ${response.status}`);
        }

        const data = await response.json();

        if (data.code !== "Ok") {
            throw new Error(data.message || "Routing failed.");
        }

        return data;
    }
};
