"use strict";

const YaMap = {

    map: null,
    userMarker: null,
    destinationMarker: null,
    routeLayer: null,

    currentLocation: null,
    destination: null,
    routeData: null,

    assistantEnabled: true,
    waypointMode: false,

    initialize() {

        this.map = new maplibregl.Map({
            container: "map",

            style:
                "https://tiles.openfreemap.org/styles/liberty",

            center: [120.9842, 14.5995],

            zoom: 6,

            attributionControl: true
        });

        this.map.addControl(
            new maplibregl.NavigationControl(),
            "bottom-right"
        );

        this.map.on("load", () => {

            this.applyYaMapTheme();

            this.setStatus(
                "Map ready."
            );

            this.updateZoom();

        });

        this.map.on("mousemove", event => {

            const lng =
                event.lngLat.lng.toFixed(5);

            const lat =
                event.lngLat.lat.toFixed(5);

            document.getElementById(
                "coords"
            ).textContent =
                `Coordinates: ${lat}, ${lng}`;
        });

        this.map.on("zoom", () => {
            this.updateZoom();
        });

        this.map.on("click", event => {

            if (!this.waypointMode) {
                return;
            }

            this.destination = {
                lat: event.lngLat.lat,
                lng: event.lngLat.lng
            };

            this.setDestinationMarker(
                this.destination
            );

            this.waypointMode = false;

            this.setStatus(
                "Destination selected."
            );

            if (this.currentLocation) {
                this.routeFromCurrentLocation();
            }
        });

        YaMapEvents.initialize();
    },

    applyYaMapTheme() {

        const style =
            this.map.getStyle();

        if (!style.layers) {
            return;
        }

        /*
         * The source style supplies the real
         * geographic vector data.
         *
         * We recolor the presentation through
         * MapLibre layers rather than applying
         * a global CSS filter.
         */

        const setColor = (
            layerId,
            property,
            value
        ) => {

            try {

                if (
                    this.map.getLayer(
                        layerId
                    )
                ) {
                    this.map.setPaintProperty(
                        layerId,
                        property,
                        value
                    );
                }

            } catch (_) {}
        };

        for (
            const layer of style.layers
        ) {

            const id =
                layer.id.toLowerCase();

            const type =
                layer.type;

            /*
             * Water = dark blue
             */

            if (
                id.includes("water") &&
                type === "fill"
            ) {

                setColor(
                    layer.id,
                    "fill-color",
                    "#102a43"
                );

                setColor(
                    layer.id,
                    "fill-opacity",
                    1
                );
            }

            /*
             * Parks = muted green
             */

            if (
                (
                    id.includes("park") ||
                    id.includes("forest") ||
                    id.includes("grass")
                ) &&
                type === "fill"
            ) {

                setColor(
                    layer.id,
                    "fill-color",
                    "#405844"
                );
            }

            /*
             * Buildings = gray
             */

            if (
                id.includes("building") &&
                type === "fill"
            ) {

                setColor(
                    layer.id,
                    "fill-color",
                    "#4b5157"
                );

                setColor(
                    layer.id,
                    "fill-opacity",
                    .9
                );
            }

            /*
             * Road network.
             */

            if (
                (
                    id.includes("road") ||
                    id.includes("transportation")
                ) &&
                type === "line"
            ) {

                setColor(
                    layer.id,
                    "line-color",
                    "#eeeeea"
                );
            }
        }

        /*
         * Add our own strong highway overlay
         * using the source's transportation data
         * when available.
         */

        this.addHighwayHighlight();
    },

    addHighwayHighlight() {

        const style =
            this.map.getStyle();

        const roadLayer =
            style.layers.find(layer =>
                layer.type === "line" &&
                (
                    layer.id.includes(
                        "transportation"
                    ) ||
                    layer.id.includes("road")
                )
            );

        if (!roadLayer) {
            return;
        }

        try {

            this.map.setPaintProperty(
                roadLayer.id,
                "line-color",
                [
                    "case",

                    [
                        "match",
                        [
                            "get",
                            "class"
                        ],

                        [
                            "motorway",
                            "motorway_link"
                        ],

                        true,

                        false
                    ],

                    "#e1b12c",

                    "#eeeeea"
                ]
            );

        } catch (_) {}
    },

    updateZoom() {

        document.getElementById(
            "zoom"
        ).textContent =
            `Zoom: ${this.map.getZoom().toFixed(1)}`;
    },

    setStatus(text) {

        document.getElementById(
            "status"
        ).textContent = text;
    },

    async search() {

        const query =
            document.getElementById(
                "searchInput"
            ).value.trim();

        if (!query) {
            return;
        }

        this.setStatus(
            "Searching..."
        );

        try {

            const results =
                await YaMapAPI.search(
                    query
                );

            if (!results.length) {

                this.setStatus(
                    "No places found."
                );

                return;
            }

            const result =
                results[0];

            this.destination = {
                lat: Number(result.lat),
                lng: Number(result.lon)
            };

            this.setDestinationMarker(
                this.destination
            );

            this.map.flyTo({
                center: [
                    this.destination.lng,
                    this.destination.lat
                ],
                zoom: 15,
                speed: .8
            });

            this.setStatus(
                result.display_name
            );

            if (this.currentLocation) {
                this.routeFromCurrentLocation();
            }

        } catch (error) {

            console.error(error);

            this.setStatus(
                "Search failed."
            );
        }
    },

    setDestinationMarker(point) {

        if (this.destinationMarker) {
            this.destinationMarker.remove();
        }

        const element =
            document.createElement("div");

        element.className =
            "destination-marker";

        this.destinationMarker =
            new maplibregl.Marker({
                element
            })
            .setLngLat([
                point.lng,
                point.lat
            ])
            .addTo(this.map);
    },

    locate() {

        if (!navigator.geolocation) {

            this.setStatus(
                "Geolocation unavailable."
            );

            return;
        }

        this.setStatus(
            "Finding your location..."
        );

        navigator.geolocation.getCurrentPosition(

            position => {

                this.currentLocation = {
                    lat:
                        position.coords.latitude,

                    lng:
                        position.coords.longitude
                };

                if (this.userMarker) {
                    this.userMarker.remove();
                }

                const element =
                    document.createElement("div");

                element.className =
                    "user-marker";

                this.userMarker =
                    new maplibregl.Marker({
                        element
                    })
                    .setLngLat([
                        this.currentLocation.lng,
                        this.currentLocation.lat
                    ])
                    .addTo(this.map);

                this.map.flyTo({
                    center: [
                        this.currentLocation.lng,
                        this.currentLocation.lat
                    ],
                    zoom: 16,
                    speed: .8
                });

                this.setStatus(
                    "Location found."
                );

                if (this.destination) {
                    this.routeFromCurrentLocation();
                }
            },

            () => {

                this.setStatus(
                    "Location permission denied."
                );
            },

            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 10000
            }
        );
    },

    async routeFromCurrentLocation() {

        if (
            !this.currentLocation ||
            !this.destination
        ) {
            return;
        }

        this.setStatus(
            "Calculating route..."
        );

        try {

            const route =
                await YaMapAPI.route([
                    this.currentLocation,
                    this.destination
                ]);

            this.routeData =
                route.routes[0];

            this.drawRoute();

            this.updateNavigation();

            this.openRoutePanel();

            this.setStatus(
                "Route ready."
            );

        } catch (error) {

            console.error(error);

            this.setStatus(
                "Unable to calculate route."
            );
        }
    },

    drawRoute() {

        if (
            this.map.getSource(
                "yamap-route"
            )
        ) {

            this.map.removeLayer(
                "yamap-route-line"
            );

            this.map.removeSource(
                "yamap-route"
            );
        }

        this.map.addSource(
            "yamap-route",
            {
                type: "geojson",

                data: {
                    type: "Feature",

                    geometry:
                        this.routeData.geometry
                }
            }
        );

        this.map.addLayer({
            id: "yamap-route-line",

            type: "line",

            source: "yamap-route",

            paint: {
                "line-color": "#c83232",
                "line-width": 7,
                "line-opacity": .95
            },

            layout: {
                "line-cap": "round",
                "line-join": "round"
            }
        });
    },

    updateNavigation() {

        if (!this.routeData) {
            return;
        }

        const km =
            this.routeData.distance / 1000;

        const minutes =
            Math.max(
                1,
                Math.round(
                    this.routeData.duration / 60
                )
            );

        document.getElementById(
            "routeInfo"
        ).textContent =
            `${km.toFixed(1)} km · ${minutes} min`;

        const firstStep =
            this.routeData.legs?.[0]?.steps?.[0];

        if (!firstStep) {
            return;
        }

        const instruction =
            this.stepInstruction(
                firstStep
            );

        document.getElementById(
            "routeInstruction"
        ).textContent =
            instruction;

        if (this.assistantEnabled) {
            this.speak(instruction);
        }
    },

    stepInstruction(step) {

        const maneuver =
            step.maneuver || {};

        const modifier =
            maneuver.modifier || "";

        const names = {
            left: "Turn left",
            right: "Turn right",
            straight: "Continue straight",
            "slight left":
                "Keep slightly left",
            "slight right":
                "Keep slightly right",
            "sharp left":
                "Make a sharp left",
            "sharp right":
                "Make a sharp right"
        };

        const action =
            names[modifier] ||
            "Continue";

        const road =
            step.name
                ? ` onto ${step.name}`
                : "";

        return `${action}${road}.`;
    },

    speak(text) {

        if (
            !this.assistantEnabled ||
            !("speechSynthesis" in window)
        ) {
            return;
        }

        speechSynthesis.cancel();

        const utterance =
            new SpeechSynthesisUtterance(
                text
            );

        utterance.rate = .95;
        utterance.pitch = 1;

        speechSynthesis.speak(
            utterance
        );
    },

    toggleAssistant() {

        this.assistantEnabled =
            !this.assistantEnabled;

        document.getElementById(
            "assistantToggle"
        ).textContent =
            `Text Assistant: ${
                this.assistantEnabled
                    ? "ON"
                    : "OFF"
            }`;

        if (
            !this.assistantEnabled &&
            "speechSynthesis" in window
        ) {
            speechSynthesis.cancel();
        }
    },

    enableWaypointMode() {

        this.waypointMode = true;

        this.setStatus(
            "Click the map to choose a destination."
        );
    },

    openMapPanel() {

        this.openPanel(
            "Map Theme",
            `
            <div class="info">
                <strong>YaMap Urban Theme</strong><br><br>
                Dark blue water<br>
                Gray buildings<br>
                White roads<br>
                Yellow highways<br>
                Red navigation route<br>
                Muted green parks
            </div>
            `
        );
    },

    openRoutePanel() {

        this.openPanel(
            "Route",
            this.routeData
                ? this.routeStepsHTML()
                : `
                    <div class="info">
                        Search for a destination
                        or select a WayPoint.
                    </div>
                  `
        );
    },

    routeStepsHTML() {

        const steps =
            this.routeData.legs
                ?.flatMap(
                    leg => leg.steps || []
                ) || [];

        return steps.map(
            (step, index) => `
                <div class="routeStep">
                    <strong>${index + 1}.</strong>
                    ${this.escapeHTML(
                        this.stepInstruction(step)
                    )}
                </div>
            `
        ).join("");
    },

    openWaypointPanel() {

        this.enableWaypointMode();

        this.openPanel(
            "WayPoints",
            `
            <div class="info">
                Click anywhere on the map to
                select a navigation destination.
            </div>
            `
        );
    },

    openAssistantPanel() {

        this.openPanel(
            "Text Assistant",
            `
            <div class="info">
                Navigation instructions can be
                spoken using your browser's
                speech synthesis.
                <br><br>
                Current state:
                <strong>
                    ${
                        this.assistantEnabled
                            ? "ON"
                            : "OFF"
                    }
                </strong>
            </div>
            `
        );
    },

    openTodoPanel() {

        this.openPanel(
            "TODO",
            `
            <div class="info">
                Navigation planning tasks.
            </div>
            `
        );
    },

    openSchedulePanel() {

        this.openPanel(
            "Schedule",
            `
            <div class="info">
                Plan trips and navigation events.
            </div>
            `
        );
    },

    openPanel(title, content) {

        document.getElementById(
            "panelTitle"
        ).textContent = title;

        document.getElementById(
            "panelContent"
        ).innerHTML = content;

        document.getElementById(
            "navigationPanel"
        ).classList.add("visible");
    },

    closePanel() {

        document.getElementById(
            "navigationPanel"
        ).classList.remove("visible");
    },

    escapeHTML(value) {

        const div =
            document.createElement("div");

        div.textContent =
            String(value);

        return div.innerHTML;
    }
};

document.addEventListener(
    "DOMContentLoaded",
    () => YaMap.initialize()
);
