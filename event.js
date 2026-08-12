"use strict";

const YaMapEvents = {
    initialize() {
        const searchForm =
            document.getElementById("searchForm");

        const locateButton =
            document.getElementById("locateButton");

        searchForm.addEventListener(
            "submit",
            async event => {
                event.preventDefault();
                await this.search();
            }
        );

        locateButton.addEventListener(
            "click",
            () => this.locate()
        );

        document.addEventListener(
            "click",
            event => {
                const results =
                    document.getElementById("searchResults");

                const search =
                    document.querySelector(".search");

                if (
                    !results.contains(event.target) &&
                    !search.contains(event.target)
                ) {
                    YaMap.hideResults();
                }
            }
        );
    },

    async search() {
        const input =
            document.getElementById("searchInput");

        const query =
            input.value.trim();

        if (!query) {
            YaMap.setStatus("Enter a place to search.");
            return;
        }

        YaMap.setStatus("Searching...");

        try {
            const results =
                await YaMapAPI.search(query);

            YaMap.showResults(results);

            if (results.length === 0) {
                YaMap.setStatus("No results found.");
            } else {
                YaMap.setStatus(
                    `${results.length} result(s) found.`
                );
            }
        } catch (error) {
            console.error(error);

            YaMap.setStatus(
                "Unable to contact the map service."
            );
        }
    },

    locate() {
        if (!navigator.geolocation) {
            YaMap.setStatus(
                "Geolocation is not supported."
            );

            return;
        }

        YaMap.setStatus("Finding your location...");

        navigator.geolocation.getCurrentPosition(
            async position => {
                const latitude =
                    position.coords.latitude;

                const longitude =
                    position.coords.longitude;

                YaMap.map.setView(
                    [latitude, longitude],
                    16
                );

                YaMap.setLocationMarker(
                    latitude,
                    longitude
                );

                try {
                    const location =
                        await YaMapAPI.reverse(
                            latitude,
                            longitude
                        );

                    YaMap.setStatus(
                        location.display_name ||
                        "Location found."
                    );
                } catch (error) {
                    console.error(error);

                    YaMap.setStatus(
                        "Location found."
                    );
                }
            },

            error => {
                console.error(error);

                if (error.code === 1) {
                    YaMap.setStatus(
                        "Location permission denied."
                    );
                } else if (error.code === 2) {
                    YaMap.setStatus(
                        "Location unavailable."
                    );
                } else if (error.code === 3) {
                    YaMap.setStatus(
                        "Location request timed out."
                    );
                } else {
                    YaMap.setStatus(
                        "Unable to determine location."
                    );
                }
            }
        );
    }
};
