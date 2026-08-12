const YaMap = {
    map: null,
    userMarker: null,
    destinationMarker: null,

    currentLocation: null,
    previousLocation: null,
    destination: null,

    routeData: null,
    routeGeometry: null,
    routeSteps: [],
    currentStepIndex: 0,

    watchId: null,
    assistantEnabled: true,
    waypointMode: false,

    isRouting: false,
    lastRerouteTime: 0,
    lastSpokenInstruction: "",

    ROUTE_OFF_DISTANCE: 45,
    REROUTE_COOLDOWN: 8000,
    GPS_MIN_MOVE: 3,

    initialize() {
        this.map = new maplibregl.Map({
            container: "map",
            style: "https://tiles.openfreemap.org/styles/liberty",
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
            this.setStatus("Map ready.");
            this.updateZoom();
            this.startLocationTracking();
        });

        this.map.on("mousemove", event => {
            document.getElementById("coords").textContent =
                `Coordinates: ${event.lngLat.lat.toFixed(5)}, ${event.lngLat.lng.toFixed(5)}`;
        });

        this.map.on("zoom", () => this.updateZoom());

        this.map.on("click", event => {
            if (!this.waypointMode) return;

            this.destination = {
                lat: event.lngLat.lat,
                lng: event.lngLat.lng
            };

            this.setDestinationMarker(this.destination);
            this.waypointMode = false;

            this.setStatus("Destination selected. Calculating route...");

            if (this.currentLocation) {
                this.calculateRoute(true);
            }
        });

        YaMapEvents.initialize();
    },

    applyYaMapTheme() {
        const layers = this.map.getStyle().layers || [];

        for (const layer of layers) {
            const id = String(layer.id).toLowerCase();

            try {
                if (layer.type === "fill" && id.includes("water")) {
                    this.map.setPaintProperty(
                        layer.id,
                        "fill-color",
                        "#102a43"
                    );
                }

                if (
                    layer.type === "fill" &&
                    id.includes("building")
                ) {
                    this.map.setPaintProperty(
                        layer.id,
                        "fill-color",
                        "#4b5157"
                    );
                }

                if (
                    layer.type === "fill" &&
                    (
                        id.includes("park") ||
                        id.includes("forest") ||
                        id.includes("grass")
                    )
                ) {
                    this.map.setPaintProperty(
                        layer.id,
                        "fill-color",
                        "#526b4f"
                    );
                }
            } catch (_) {}
        }
    },

    startLocationTracking() {
        if (!navigator.geolocation) {
            this.setStatus("Browser geolocation unavailable.");
            return;
        }

        this.setStatus("Waiting for GPS...");

        this.watchId = navigator.geolocation.watchPosition(
            position => this.handleGPS(position),
            () => this.setStatus("Unable to obtain GPS position."),
            {
                enableHighAccuracy: true,
                maximumAge: 1000,
                timeout: 15000
            }
        );
    },

    handleGPS(position) {
        const location = {
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            accuracy: position.coords.accuracy,
            heading: position.coords.heading,
            speed: position.coords.speed
        };

        if (
            this.previousLocation &&
            this.distanceBetween(
                this.previousLocation,
                location
            ) < this.GPS_MIN_MOVE
        ) {
            return;
        }

        this.previousLocation = this.currentLocation;
        this.currentLocation = location;

        this.updateUserMarker(location);

        document.getElementById("status").textContent =
            `GPS ±${Math.round(location.accuracy)}m`;

        if (this.routeData && this.routeGeometry) {
            this.updateNavigationProgress();
        }

        if (this.destination && !this.isRouting) {
            this.maybeReroute();
        }
    },

    updateUserMarker(location) {
        if (!this.userMarker) {
            const element = document.createElement("div");
            element.className = "user-marker";

            this.userMarker = new maplibregl.Marker({
                element,
                rotationAlignment: "map"
            })
                .setLngLat([location.lng, location.lat])
                .addTo(this.map);
        } else {
            this.userMarker.setLngLat([
                location.lng,
                location.lat
            ]);
        }

        if (Number.isFinite(location.heading)) {
            this.userMarker.setRotation(location.heading);
        }
    },

    locate() {
        if (!navigator.geolocation) {
            this.setStatus("Geolocation unavailable.");
            return;
        }

        this.setStatus("Locating...");

        navigator.geolocation.getCurrentPosition(
            position => {
                this.handleGPS(position);

                this.map.flyTo({
                    center: [
                        position.coords.longitude,
                        position.coords.latitude
                    ],
                    zoom: 16,
                    speed: 0.8
                });

                this.setStatus("Location found.");

                if (this.destination) {
                    this.calculateRoute(true);
                }
            },
            () => this.setStatus("Location permission denied."),
            {
                enableHighAccuracy: true,
                timeout: 15000,
                maximumAge: 0
            }
        );
    },

    async search() {
        const query =
            document.getElementById("searchInput")
                .value
                .trim();

        if (!query) return;

        this.setStatus("Searching...");

        try {
            const results = await YaMapAPI.search(query);

            if (!results.length) {
                this.setStatus("No places found.");
                return;
            }

            const result = results[0];

            this.destination = {
                lat: Number(result.lat),
                lng: Number(result.lon)
            };

            this.setDestinationMarker(this.destination);

            this.map.flyTo({
                center: [
                    this.destination.lng,
                    this.destination.lat
                ],
                zoom: 15,
                speed: 0.8
            });

            this.setStatus(result.display_name);

            if (this.currentLocation) {
                await this.calculateRoute(true);
            }
        } catch (error) {
            console.error(error);
            this.setStatus("Search failed.");
        }
    },

    async calculateRoute(force = false) {
        if (
            !this.currentLocation ||
            !this.destination ||
            this.isRouting
        ) {
            return;
        }

        const now = Date.now();

        if (
            !force &&
            now - this.lastRerouteTime <
            this.REROUTE_COOLDOWN
        ) {
            return;
        }

        this.isRouting = true;
        this.lastRerouteTime = now;

        this.setStatus("Calculating live route...");

        try {
            const response = await YaMapAPI.route(
                this.currentLocation,
                this.destination
            );

            if (!response.routes?.length) {
                throw new Error("No route returned.");
            }

            this.routeData = response.routes[0];
            this.routeGeometry = this.routeData.geometry;

            this.routeSteps =
                this.routeData.legs?.flatMap(
                    leg => leg.steps || []
                ) || [];

            this.currentStepIndex = 0;

            this.drawRoute();
            this.updateNavigationProgress();
            this.openRoutePanel();

            this.setStatus("Live navigation active.");
        } catch (error) {
            console.error(error);
            this.setStatus("Route calculation failed.");
        } finally {
            this.isRouting = false;
        }
    },

    drawRoute() {
        const geojson = {
            type: "Feature",
            properties: {},
            geometry: this.routeGeometry
        };

        const source =
            this.map.getSource("yamap-route");

        if (source) {
            source.setData(geojson);
            return;
        }

        this.map.addSource("yamap-route", {
            type: "geojson",
            data: geojson
        });

        this.map.addLayer({
            id: "yamap-route-glow",
            type: "line",
            source: "yamap-route",
            paint: {
                "line-color": "#7d1f1f",
                "line-width": 11,
                "line-opacity": 0.35,
                "line-blur": 2
            },
            layout: {
                "line-cap": "round",
                "line-join": "round"
            }
        });

        this.map.addLayer({
            id: "yamap-route-line",
            type: "line",
            source: "yamap-route",
            paint: {
                "line-color": "#c83232",
                "line-width": 6,
                "line-opacity": 0.96
            },
            layout: {
                "line-cap": "round",
                "line-join": "round"
            }
        });
    },

    updateNavigationProgress() {
        if (!this.routeData || !this.currentLocation) {
            return;
        }

        const nearest =
            this.nearestPointOnRoute(
                this.currentLocation
            );

        if (!nearest) return;

        if (
            nearest.distance >
            this.ROUTE_OFF_DISTANCE
        ) {
            this.setStatus(
                `Off route (${Math.round(nearest.distance)}m). Recalculating...`
            );

            this.calculateRoute();
            return;
        }

        const progress =
            this.routeProgress(nearest.index);

        const remainingDistance =
            Math.max(
                0,
                this.routeData.distance *
                (1 - progress)
            );

        const remainingMinutes =
            Math.max(
                1,
                Math.round(
                    this.routeData.duration *
                    (1 - progress) /
                    60
                )
            );

        this.updateStep();

        document.getElementById("routeInfo")
            .textContent =
            `${this.formatDistance(
                remainingDistance
            )} · ${remainingMinutes} min`;
    },

    updateStep() {
        if (!this.routeSteps.length) return;

        let closestIndex =
            this.currentStepIndex;

        let closestDistance = Infinity;

        for (
            let i = this.currentStepIndex;
            i < this.routeSteps.length;
            i++
        ) {
            const location =
                this.routeSteps[i]
                    .maneuver?.location;

            if (!location) continue;

            const distance =
                this.distanceBetween(
                    this.currentLocation,
                    {
                        lat: location[1],
                        lng: location[0]
                    }
                );

            if (distance < closestDistance) {
                closestDistance = distance;
                closestIndex = i;
            }

            if (
                distance > 100 &&
                i > this.currentStepIndex
            ) {
                break;
            }
        }

        if (
            closestIndex !==
            this.currentStepIndex &&
            closestDistance < 45
        ) {
            this.currentStepIndex =
                closestIndex;
        }

        const step =
            this.routeSteps[
                this.currentStepIndex
            ];

        if (!step) return;

        const instruction =
            this.stepInstruction(step);

        document.getElementById(
            "routeInstruction"
        ).textContent = instruction;

        if (
            this.assistantEnabled &&
            this.lastSpokenInstruction !==
            instruction
        ) {
            this.speak(instruction);
        }
    },

    maybeReroute() {
        if (!this.routeGeometry) return;

        const nearest =
            this.nearestPointOnRoute(
                this.currentLocation
            );

        if (!nearest) return;

        if (
            nearest.distance >
            this.ROUTE_OFF_DISTANCE
        ) {
            this.calculateRoute();
        }
    },

    nearestPointOnRoute(location) {
        if (!this.routeGeometry?.coordinates) {
            return null;
        }

        const coordinates =
            this.routeGeometry.coordinates;

        let best = null;

        for (
            let i = 0;
            i < coordinates.length - 1;
            i++
        ) {
            const a = {
                lng: coordinates[i][0],
                lat: coordinates[i][1]
            };

            const b = {
                lng: coordinates[i + 1][0],
                lat: coordinates[i + 1][1]
            };

            const result =
                this.projectPoint(
                    location,
                    a,
                    b
                );

            if (
                !best ||
                result.distance <
                best.distance
            ) {
                best = {
                    ...result,
                    index: i
                };
            }
        }

        return best;
    },

    projectPoint(p, a, b) {
        const latScale = 111320;

        const lngScale =
            111320 *
            Math.cos(
                p.lat *
                Math.PI /
                180
            );

        const px =
            p.lng * lngScale;

        const py =
            p.lat * latScale;

        const ax =
            a.lng * lngScale;

        const ay =
            a.lat * latScale;

        const bx =
            b.lng * lngScale;

        const by =
            b.lat * latScale;

        const dx = bx - ax;
        const dy = by - ay;

        const lengthSquared =
            dx * dx + dy * dy;

        let t = 0;

        if (lengthSquared > 0) {
            t =
                (
                    (px - ax) * dx +
                    (py - ay) * dy
                ) /
                lengthSquared;

            t = Math.max(
                0,
                Math.min(1, t)
            );
        }

        const x = ax + t * dx;
        const y = ay + t * dy;

        return {
            point: {
                lat: y / latScale,
                lng: x / lngScale
            },

            distance: Math.hypot(
                px - x,
                py - y
            )
        };
    },

    routeProgress(segmentIndex) {
        const coordinates =
            this.routeGeometry?.coordinates;

        if (!coordinates?.length) {
            return 0;
        }

        let completed = 0;

        for (
            let i = 0;
            i < segmentIndex;
            i++
        ) {
            completed +=
                this.distanceBetween(
                    {
                        lat: coordinates[i][1],
                        lng: coordinates[i][0]
                    },
                    {
                        lat: coordinates[i + 1][1],
                        lng: coordinates[i + 1][0]
                    }
                );
        }

        return Math.max(
            0,
            Math.min(
                1,
                completed /
                Math.max(
                    1,
                    this.routeData.distance
                )
            )
        );
    },

    distanceBetween(a, b) {
        const R = 6371000;

        const lat1 =
            a.lat *
            Math.PI /
            180;

        const lat2 =
            b.lat *
            Math.PI /
            180;

        const dLat =
            (b.lat - a.lat) *
            Math.PI /
            180;

        const dLon =
            (b.lng - a.lng) *
            Math.PI /
            180;

        const x =
            Math.sin(dLat / 2) ** 2 +
            Math.cos(lat1) *
            Math.cos(lat2) *
            Math.sin(dLon / 2) ** 2;

        return 2 * R *
            Math.atan2(
                Math.sqrt(x),
                Math.sqrt(1 - x)
            );
    },

    formatDistance(meters) {
        if (meters < 1000) {
            return `${Math.round(meters)} m`;
        }

        return `${(
            meters / 1000
        ).toFixed(1)} km`;
    },

    stepInstruction(step) {
        const maneuver =
            step.maneuver || {};

        const type =
            maneuver.type || "";

        const modifier =
            maneuver.modifier || "";

        const names = {
            left: "Turn left",
            right: "Turn right",
            straight: "Continue straight",
            "slight left": "Keep slightly left",
            "slight right": "Keep slightly right",
            "sharp left": "Make a sharp left",
            "sharp right": "Make a sharp right",
            uturn: "Make a U-turn"
        };

        let action =
            names[modifier] ||
            "Continue";

        if (type === "roundabout") {
            action =
                "Enter the roundabout";
        }

        if (type === "arrive") {
            return "You have arrived.";
        }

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

        this.lastSpokenInstruction = text;

        speechSynthesis.cancel();

        const utterance =
            new SpeechSynthesisUtterance(text);

        utterance.rate = 0.95;
        utterance.pitch = 1;

        speechSynthesis.speak(
            utterance
        );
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
                Green parks
            </div>
            `
        );
    },

    openRoutePanel() {
        if (!this.routeSteps.length) {
            this.openPanel(
                "Route",
                `
                <div class="info">
                    No active route.
                    Search for a destination
                    or select a WayPoint.
                </div>
                `
            );

            return;
        }

        this.openPanel(
            "Live Route",
            this.routeStepsHTML()
        );
    },

    routeStepsHTML() {
        return this.routeSteps.map(
            (step, index) =>
                `
                <div class="routeStep ${
                    index ===
                    this.currentStepIndex
                        ? "active-step"
                        : ""
                }">
                    <strong>
                        ${index + 1}.
                    </strong>
                    ${this.escapeHTML(
                        this.stepInstruction(
                            step
                        )
                    )}
                </div>
                `
        ).join("");
    },

    openWaypointPanel() {
        this.waypointMode = true;

        this.openPanel(
            "WayPoints",
            `
            <div class="info">
                Click anywhere on the map
                to select a destination.
                <br><br>
                YaMap will calculate a
                real road route from your
                current GPS position.
            </div>
            `
        );

        this.setStatus(
            "Click the map to select a destination."
        );
    },

    openAssistantPanel() {
        this.openPanel(
            "Text Assistant",
            `
            <div class="info">
                Spoken navigation:
                <strong>
                    ${
                        this.assistantEnabled
                            ? "ON"
                            : "OFF"
                    }
                </strong>
                <br><br>
                The assistant speaks when
                navigation instructions change.
            </div>
            `
        );
    },

    openTodoPanel() {
        this.openPanel(
            "TODO",
            `
            <div class="info">
                Navigation tasks can be
                added here in a future
                YaMap update.
            </div>
            `
        );
    },

    openSchedulePanel() {
        this.openPanel(
            "Schedule",
            `
            <div class="info">
                Trip scheduling interface.
                <br><br>
                Scheduled navigation can
                be added here later.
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

    updateZoom() {
        document.getElementById(
            "zoom"
        ).textContent =
            `Zoom: ${
                this.map.getZoom()
                    .toFixed(1)
            }`;
    },

    setStatus(text) {
        document.getElementById(
            "status"
        ).textContent = text;
    },

    escapeHTML(value) {
        const div =
            document.createElement("div");

        div.textContent = String(value);

        return div.innerHTML;
    }
};

document.addEventListener(
    "DOMContentLoaded",
    () => YaMap.initialize()
);
