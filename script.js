"use strict";

const YaMap = {

    map: null,

    userMarker: null,

    destinationMarker: null,

    routeLayer: null,

    routeData: null,

    currentLocation: null,

    destination: null,

    assistantEnabled: true,

    waypointMode: false,

    initialize() {

        this.map = L.map("map", {
            zoomControl: true
        }).setView(
            [14.5995, 120.9842],
            6
        );

        L.tileLayer(
            "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
            {
                maxZoom: 19,

                attribution:
                    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
        ).addTo(this.map);

        this.map.on(
            "mousemove",
            event => {
                this.updateCoordinates(
                    event.latlng
                );
            }
        );

        this.map.on(
            "click",
            event => {

                if (this.waypointMode) {

                    this.destination =
                        event.latlng;

                    this.setDestinationMarker(
                        event.latlng
                    );

                    this.routeFromCurrentLocation();

                    this.waypointMode = false;

                    this.setStatus(
                        "Destination selected."
                    );
                }
            }
        );

        this.map.on(
            "zoomend",
            () => {
                document.getElementById(
                    "zoom"
                ).textContent =
                    `Zoom: ${this.map.getZoom()}`;
            }
        );

        YaMapEvents.initialize();

        this.setStatus("Map ready.");
    },

    setStatus(text) {

        document.getElementById(
            "status"
        ).textContent = text;
    },

    updateCoordinates(latlng) {

        document.getElementById(
            "coords"
        ).textContent =
            `Coordinates: ${latlng.lat.toFixed(5)}, ${latlng.lng.toFixed(5)}`;
    },

    async search() {

        const input =
            document.getElementById(
                "searchInput"
            );

        const query =
            input.value.trim();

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

            const lat =
                Number(result.lat);

            const lon =
                Number(result.lon);

            this.destination =
                L.latLng(lat, lon);

            this.setDestinationMarker(
                this.destination
            );

            this.map.setView(
                this.destination,
                15
            );

            this.setStatus(
                result.display_name
            );

            if (this.currentLocation) {
                this.routeFromCurrentLocation();
            } else {
                this.openRoutePanel();
            }

        } catch (error) {

            console.error(error);

            this.setStatus(
                "Search failed."
            );
        }
    },

    setDestinationMarker(latlng) {

        if (this.destinationMarker) {
            this.map.removeLayer(
                this.destinationMarker
            );
        }

        this.destinationMarker =
            L.marker(
                latlng
            )
            .addTo(this.map)
            .bindPopup(
                "<strong>Destination</strong>"
            )
            .openPopup();
    },

    locate() {

        if (!navigator.geolocation) {

            this.setStatus(
                "Geolocation is unavailable."
            );

            return;
        }

        this.setStatus(
            "Finding your location..."
        );

        navigator.geolocation.getCurrentPosition(

            position => {

                const lat =
                    position.coords.latitude;

                const lng =
                    position.coords.longitude;

                this.currentLocation =
                    L.latLng(lat, lng);

                if (this.userMarker) {

                    this.map.removeLayer(
                        this.userMarker
                    );
                }

                this.userMarker =
                    L.circleMarker(
                        this.currentLocation,
                        {
                            radius: 8,
                            weight: 3,
                            fillOpacity: .9
                        }
                    )
                    .addTo(this.map)
                    .bindPopup(
                        "Your location"
                    );

                this.map.setView(
                    this.currentLocation,
                    16
                );

                this.setStatus(
                    "Location found."
                );

                if (this.destination) {
                    this.routeFromCurrentLocation();
                }
            },

            error => {

                console.error(error);

                this.setStatus(
                    "Location permission was not granted."
                );
            },

            {
                enableHighAccuracy: true,
                maximumAge: 10000,
                timeout: 15000
            }
        );
    },

    async routeFromCurrentLocation() {

        if (
            !this.currentLocation ||
            !this.destination
        ) {

            this.openRoutePanel();

            return;
        }

        this.setStatus(
            "Calculating road route..."
        );

        try {

            const route =
                await YaMapAPI.route([
                    {
                        lat:
                            this.currentLocation.lat,

                        lng:
                            this.currentLocation.lng
                    },

                    {
                        lat:
                            this.destination.lat,

                        lng:
                            this.destination.lng
                    }
                ]);

            this.routeData =
                route.routes[0];

            this.drawRoute(
                this.routeData
            );

            this.updateNavigationBar();

            this.openRoutePanel();

            this.setStatus(
                "Route calculated."
            );

        } catch (error) {

            console.error(error);

            this.setStatus(
                "No drivable route was found."
            );
        }
    },

    drawRoute(route) {

        if (this.routeLayer) {

            this.map.removeLayer(
                this.routeLayer
            );
        }

        this.routeLayer =
            L.geoJSON(
                route.geometry,
                {
                    style: {
                        color: "#6eb7e8",
                        weight: 7,
                        opacity: .92
                    }
                }
            ).addTo(this.map);

        this.map.fitBounds(
            this.routeLayer.getBounds(),
            {
                padding: [70, 70]
            }
        );
    },

    updateNavigationBar() {

        if (!this.routeData) {
            return;
        }

        const distance =
            this.routeData.distance;

        const duration =
            this.routeData.duration;

        const km =
            distance / 1000;

        const minutes =
            Math.max(
                1,
                Math.round(
                    duration / 60
                )
            );

        document.getElementById(
            "routeInfo"
        ).textContent =
            `${km.toFixed(1)} km · ${minutes} min`;

        const firstStep =
            this.routeData.legs?.[0]?.steps?.[0];

        if (firstStep) {

            const instruction =
                this.stepInstruction(
                    firstStep
                );

            document.getElementById(
                "routeInstruction"
            ).textContent =
                instruction;

            if (
                this.assistantEnabled
            ) {
                this.speak(
                    instruction
                );
            }
        }
    },

    stepInstruction(step) {

        const maneuver =
            step.maneuver || {};

        const type =
            maneuver.type || "";

        const modifier =
            maneuver.modifier || "";

        const street =
            step.name
                ? ` onto ${step.name}`
                : "";

        if (
            type === "depart"
        ) {
            return `Start navigation${street}.`;
        }

        if (
            type === "arrive"
        ) {
            return "You have arrived at your destination.";
        }

        const words = {
            left: "Turn left",
            right: "Turn right",
            "slight left":
                "Keep slightly left",
            "slight right":
                "Keep slightly right",
            "sharp left":
                "Make a sharp left",
            "sharp right":
                "Make a sharp right",
            straight:
                "Continue straight"
        };

        const action =
            words[modifier] ||
            "Continue";

        return `${action}${street}.`;
    },

    speak(text) {

        if (
            !this.assistantEnabled ||
            !("speechSynthesis" in window)
        ) {
            return;
        }

        window.speechSynthesis.cancel();

        const utterance =
            new SpeechSynthesisUtterance(
                text
            );

        utterance.rate = .95;
        utterance.pitch = 1;

        window.speechSynthesis.speak(
            utterance
        );
    },

    toggleAssistant() {

        this.assistantEnabled =
            !this.assistantEnabled;

        const button =
            document.getElementById(
                "assistantToggle"
            );

        button.textContent =
            `Text Assistant: ${
                this.assistantEnabled
                    ? "ON"
                    : "OFF"
            }`;

        if (
            !this.assistantEnabled &&
            "speechSynthesis" in window
        ) {
            window.speechSynthesis.cancel();
        }
    },

    enableWaypointMode() {

        this.waypointMode =
            true;

        this.setStatus(
            "Click the map to choose a destination."
        );
    },

    openRoutePanel() {

        this.openPanel(
            "Route",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    Current Route
                </div>

                <div class="info">
                    ${
                        this.routeData
                            ? "A real road route is active."
                            : "Search for a destination or click WayPoints."
                    }
                </div>

            </div>

            ${
                this.routeData
                    ? this.routeStepsHTML()
                    : ""
            }
            `
        );
    },

    routeStepsHTML() {

        const steps =
            this.routeData
                ?.legs
                ?.flatMap(
                    leg =>
                        leg.steps || []
                ) || [];

        return `
            <div class="panelSection">

                <div class="panelTitle">
                    Turn-by-Turn
                </div>

                ${
                    steps
                        .map(
                            (step, index) => `
                                <div class="routeStep">
                                    <strong>
                                        ${index + 1}.
                                    </strong>
                                    ${this.escapeHTML(
                                        this.stepInstruction(step)
                                    )}
                                </div>
                            `
                        )
                        .join("")
                }

            </div>
        `;
    },

    openPanel(title, content) {

        document.getElementById(
            "panelTitle"
        ).textContent =
            title;

        document.getElementById(
            "panelContent"
        ).innerHTML =
            content;

        document.getElementById(
            "navigationPanel"
        ).classList.add(
            "visible"
        );
    },

    closePanel() {

        document.getElementById(
            "navigationPanel"
        ).classList.remove(
            "visible"
        );
    },

    openMapPanel() {

        this.openPanel(
            "Map",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    Map Theme
                </div>

                <div class="info">
                    YaMap uses real OpenStreetMap
                    data with a muted urban
                    navigation presentation.
                </div>

            </div>

            <div class="panelSection">

                <button
                    class="aeroButton"
                    onclick="YaMap.map.setView([14.5995,120.9842],6)"
                >
                    Reset Map
                </button>

            </div>
            `
        );
    },

    openWaypointPanel() {

        this.enableWaypointMode();

        this.openPanel(
            "WayPoints",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    Navigation WayPoint
                </div>

                <div class="info">
                    Click any location on the map.
                    YaMap will use that point as
                    the destination and calculate
                    a real road route when your
                    current location is available.
                </div>

            </div>

            <button
                class="aeroButton"
                onclick="YaMap.enableWaypointMode()"
            >
                Select Another WayPoint
            </button>
            `
        );
    },

    openAssistantPanel() {

        this.openPanel(
            "Text Assistant",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    Navigation Assistant
                </div>

                <div class="info">
                    The assistant can read
                    navigation instructions
                    aloud using your browser's
                    speech system.
                </div>

            </div>

            <button
                class="aeroButton"
                onclick="YaMap.toggleAssistant()"
            >
                Toggle Assistant
            </button>
            `
        );
    },

    openTodoPanel() {

        this.openPanel(
            "TODO",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    TODO
                </div>

                <div class="info">
                    TODO manager is preserved
                    for navigation planning.
                </div>

            </div>
            `
        );
    },

    openSchedulePanel() {

        this.openPanel(
            "Schedule",
            `
            <div class="panelSection">

                <div class="panelTitle">
                    Schedule
                </div>

                <div class="info">
                    Schedule tools are available
                    for planning trips and events.
                </div>

            </div>
            `
        );
    },

    escapeHTML(value) {

        const element =
            document.createElement(
                "div"
            );

        element.textContent =
            String(value);

        return element.innerHTML;
    }
};

document.addEventListener(
    "DOMContentLoaded",
    () => YaMap.initialize()
);
