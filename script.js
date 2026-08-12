"use strict";

const YaMap = {

    version: "0.2.0",

    map: null,

    searchMarkers: [],

    locationMarker: null,

    waypointMarkers: [],

    waypoints: [],

    waypointMode: false,

    todos: [],

    schedule: [],

    panelMode: null,

    initialize() {

        this.loadStorage();

        this.map =
            L.map("map", {
                zoomControl: true,
                attributionControl: true
            })
            .setView(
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

        this.map.on(
            "zoomend",
            () => this.updateZoom()
        );

        this.updateZoom();

        this.setStatus(
            "Map ready."
        );
    },

    setStatus(message) {

        document
            .getElementById("statusText")
            .textContent =
                message;
    },

    updateCoordinates(
        latitude,
        longitude
    ) {

        document
            .getElementById("coordinates")
            .textContent =
                `Coordinates: ${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
    },

    updateZoom() {

        document
            .getElementById("zoomLevel")
            .textContent =
                `Zoom: ${this.map.getZoom()}`;
    },

    search() {

        const input =
            document.getElementById(
                "searchInput"
            );

        const query =
            input.value.trim();

        if (!query) {
            this.setStatus(
                "Enter a location to search."
            );

            return;
        }

        this.setStatus(
            "Searching..."
        );

        YaMapAPI.search(query)
            .then(
                results => {

                    this.showSearchResults(
                        results
                    );

                    this.setStatus(
                        `${results.length} search result(s).`
                    );
                }
            )
            .catch(
                error => {

                    console.error(error);

                    this.setStatus(
                        "Search service unavailable."
                    );
                }
            );
    },

    showSearchResults(results) {

        const container =
            document.getElementById(
                "searchResults"
            );

        container.innerHTML = "";

        this.clearSearchMarkers();

        if (!results.length) {

            container.style.display =
                "none";

            return;
        }

        results.forEach(
            result => {

                const latitude =
                    Number(result.lat);

                const longitude =
                    Number(result.lon);

                const title =
                    result.name ||
                    result.display_name
                        .split(",")[0];

                const element =
                    document.createElement(
                        "div"
                    );

                element.className =
                    "search-result";

                element.innerHTML = `
                    <div class="search-result-title">
                        ${this.escapeHTML(title)}
                    </div>

                    <div class="search-result-address">
                        ${this.escapeHTML(result.display_name)}
                    </div>
                `;

                element.addEventListener(
                    "click",
                    () => {

                        this.map.setView(
                            [
                                latitude,
                                longitude
                            ],
                            16
                        );

                        const marker =
                            this.searchMarkers.find(
                                item =>
                                    item.result ===
                                    result
                            );

                        if (marker) {
                            marker.marker.openPopup();
                        }

                        this.hideResults();
                    }
                );

                container.appendChild(
                    element
                );

                const marker =
                    L.marker([
                        latitude,
                        longitude
                    ])
                    .addTo(this.map);

                marker.bindPopup(`
                    <strong>
                        ${this.escapeHTML(title)}
                    </strong>
                    <br>
                    ${this.escapeHTML(result.display_name)}
                `);

                this.searchMarkers.push({
                    marker,
                    result
                });
            }
        );

        container.style.display =
            "block";
    },

    clearSearchMarkers() {

        this.searchMarkers.forEach(
            item => {

                this.map.removeLayer(
                    item.marker
                );
            }
        );

        this.searchMarkers = [];
    },

    hideResults() {

        document
            .getElementById(
                "searchResults"
            )
            .style.display =
                "none";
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

            async position => {

                const latitude =
                    position.coords.latitude;

                const longitude =
                    position.coords.longitude;

                this.map.setView(
                    [
                        latitude,
                        longitude
                    ],
                    16
                );

                this.setLocationMarker(
                    latitude,
                    longitude
                );

                try {

                    const result =
                        await YaMapAPI.reverse(
                            latitude,
                            longitude
                        );

                    this.setStatus(
                        result.display_name ||
                        "Location found."
                    );

                } catch {

                    this.setStatus(
                        "Location found."
                    );
                }
            },

            error => {

                if (
                    error.code ===
                    error.PERMISSION_DENIED
                ) {

                    this.setStatus(
                        "Location permission denied."
                    );

                } else {

                    this.setStatus(
                        "Unable to determine location."
                    );
                }
            }
        );
    },

    setLocationMarker(
        latitude,
        longitude
    ) {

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
                "Your current location."
            )
            .openPopup();
    },

    /* --------------------------------------------------
       PANELS
    -------------------------------------------------- */

    openPanel(title, content) {

        const panel =
            document.getElementById(
                "sidePanel"
            );

        document
            .getElementById(
                "panelTitle"
            )
            .textContent =
                title;

        document
            .getElementById(
                "panelContent"
            )
            .innerHTML =
                content;

        panel.classList.add(
            "visible"
        );

        this.panelMode =
            title;

        this.refreshActiveToolbar();
    },

    closePanel() {

        document
            .getElementById(
                "sidePanel"
            )
            .classList.remove(
                "visible"
            );

        this.panelMode = null;

        this.disableWaypointMode();

        this.refreshActiveToolbar();
    },

    openMapPanel() {

        this.openPanel(
            "Map",
            `
            <div class="panel-section">
                <div class="panel-section-title">
                    Map Information
                </div>

                <div class="info-box">
                    YaMap uses live OpenStreetMap
                    geographic data and Leaflet
                    for map rendering.
                </div>
            </div>

            <div class="panel-section">
                <div class="panel-section-title">
                    Map Controls
                </div>

                <div class="button-row">
                    <button
                        class="aero-button"
                        onclick="YaMap.map.setView([14.5995,120.9842],6)"
                    >
                        Reset View
                    </button>

                    <button
                        class="aero-button"
                        onclick="YaMap.locate()"
                    >
                        Find Me
                    </button>
                </div>
            </div>

            <div class="panel-section">
                <div class="panel-section-title">
                    Current Map
                </div>

                <div class="info-box">
                    Zoom:
                    ${this.map.getZoom()}
                    <br>
                    Center:
                    ${this.map.getCenter().lat.toFixed(5)},
                    ${this.map.getCenter().lng.toFixed(5)}
                </div>
            </div>
            `
        );
    },

    openWaypointPanel() {

        this.openPanel(
            "WayPoint Tools",
            this.waypointHTML()
        );

        this.refreshWaypointPanel();
    },

    waypointHTML() {

        return `
        <div class="panel-section">

            <div class="panel-section-title">
                WayPoint Mode
            </div>

            <div class="info-box">
                Enable waypoint mode, then click
                anywhere on the map to create a
                waypoint.
            </div>

            <br>

            <div class="button-row">

                <button
                    id="waypointModeButton"
                    class="aero-button"
                    onclick="YaMap.toggleWaypointMode()"
                >
                    Add WayPoint
                </button>

                <button
                    class="aero-button"
                    onclick="YaMap.clearWaypoints()"
                >
                    Clear
                </button>

            </div>

        </div>

        <div class="panel-section">

            <div class="panel-section-title">
                WayPoints
            </div>

            <div
                id="waypointList"
                class="list"
            >
                No waypoints.
            </div>

        </div>

        <div class="panel-section">

            <div class="panel-section-title">
                Measurements
            </div>

            <div
                id="waypointDistance"
                class="info-box"
            >
                Total distance:
                0 m
            </div>

        </div>
        `;
    },

    toggleWaypointMode() {

        this.waypointMode =
            !this.waypointMode;

        const button =
            document.getElementById(
                "waypointModeButton"
            );

        if (button) {

            button.textContent =
                this.waypointMode
                    ? "Click Map..."
                    : "Add WayPoint";
        }

        this.setStatus(
            this.waypointMode
                ? "Waypoint mode enabled. Click the map."
                : "Waypoint mode disabled."
        );
    },

    disableWaypointMode() {

        this.waypointMode = false;

        const button =
            document.getElementById(
                "waypointModeButton"
            );

        if (button) {
            button.textContent =
                "Add WayPoint";
        }
    },

    addWaypoint(
        latitude,
        longitude,
        name = null
    ) {

        const waypoint = {

            id:
                Date.now() +
                Math.random(),

            latitude,
            longitude,

            name:
                name ||
                `WayPoint ${this.waypoints.length + 1}`
        };

        this.waypoints.push(
            waypoint
        );

        const marker =
            L.marker([
                latitude,
                longitude
            ])
            .addTo(this.map);

        marker.bindPopup(`
            <strong>
                ${this.escapeHTML(
                    waypoint.name
                )}
            </strong>
            <br>
            ${latitude.toFixed(6)},
            ${longitude.toFixed(6)}
        `);

        this.waypointMarkers.push(
            marker
        );

        this.saveStorage();

        this.setStatus(
            `${waypoint.name} added.`
        );

        if (
            this.panelMode ===
            "WayPoint Tools"
        ) {
            this.refreshWaypointPanel();
        }
    },

    removeWaypoint(id) {

        const index =
            this.waypoints.findIndex(
                waypoint =>
                    waypoint.id === id
            );

        if (index === -1) {
            return;
        }

        const marker =
            this.waypointMarkers[index];

        if (marker) {

            this.map.removeLayer(
                marker
            );
        }

        this.waypoints.splice(
            index,
            1
        );

        this.waypointMarkers.splice(
            index,
            1
        );

        this.renumberWaypoints();

        this.saveStorage();

        this.refreshWaypointPanel();
    },

    renumberWaypoints() {

        this.waypoints.forEach(
            (waypoint, index) => {

                waypoint.name =
                    `WayPoint ${index + 1}`;
            }
        );
    },

    clearWaypoints() {

        this.waypointMarkers.forEach(
            marker => {

                this.map.removeLayer(
                    marker
                );
            }
        );

        this.waypointMarkers = [];

        this.waypoints = [];

        this.saveStorage();

        this.refreshWaypointPanel();

        this.setStatus(
            "All waypoints cleared."
        );
    },

    calculateWaypointDistance() {

        let total = 0;

        for (
            let i = 1;
            i < this.waypoints.length;
            i++
        ) {

            const previous =
                this.waypoints[i - 1];

            const current =
                this.waypoints[i];

            total +=
                this.map.distance(
                    [
                        previous.latitude,
                        previous.longitude
                    ],
                    [
                        current.latitude,
                        current.longitude
                    ]
                );
        }

        return total;
    },

    refreshWaypointPanel() {

        const list =
            document.getElementById(
                "waypointList"
            );

        const distance =
            document.getElementById(
                "waypointDistance"
            );

        if (!list || !distance) {
            return;
        }

        if (!this.waypoints.length) {

            list.innerHTML =
                "No waypoints.";

            distance.textContent =
                "Total distance: 0 m";

            return;
        }

        list.innerHTML = "";

        this.waypoints.forEach(
            (waypoint, index) => {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "list-item waypoint-item";

                item.innerHTML = `
                    <div class="waypoint-number">
                        ${index + 1}
                    </div>

                    <div style="flex:1">
                        <div class="list-item-title">
                            ${this.escapeHTML(
                                waypoint.name
                            )}
                        </div>

                        <div class="list-item-subtitle">
                            ${waypoint.latitude.toFixed(6)},
                            ${waypoint.longitude.toFixed(6)}
                        </div>
                    </div>

                    <button
                        class="aero-button"
                        onclick="YaMap.removeWaypoint(${waypoint.id})"
                    >
                        ×
                    </button>
                `;

                list.appendChild(
                    item
                );
            }
        );

        const meters =
            this.calculateWaypointDistance();

        distance.textContent =
            `Total distance: ${this.formatDistance(meters)}`;
    },

    /* --------------------------------------------------
       TEXT ASSISTANT
    -------------------------------------------------- */

    openAssistantPanel() {

        this.openPanel(
            "Text Assistant",
            `
            <div class="panel-section">

                <div class="panel-section-title">
                    Command
                </div>

                <textarea
                    id="assistantInput"
                    class="textarea"
                    placeholder="Try: Add a waypoint at Manila"
                ></textarea>

                <br><br>

                <button
                    class="aero-button"
                    onclick="YaMap.runAssistant()"
                >
                    Run Command
                </button>

            </div>

            <div class="panel-section">

                <div class="panel-section-title">
                    Assistant Output
                </div>

                <div
                    id="assistantOutput"
                    class="info-box"
                >
                    Ready.
                </div>

            </div>

            <div class="panel-section">

                <div class="panel-section-title">
                    Examples
                </div>

                <div class="info-box">
                    Add a waypoint at Manila
                    <br>
                    Add a waypoint at Angeles City
                    <br>
                    Show my waypoint count
                    <br>
                    Calculate waypoint distance
                    <br>
                    Clear waypoints
                </div>

            </div>
            `
        );
    },

    runAssistant() {

        const input =
            document.getElementById(
                "assistantInput"
            );

        const output =
            document.getElementById(
                "assistantOutput"
            );

        if (!input || !output) {
            return;
        }

        const command =
            input.value.trim();

        const lower =
            command.toLowerCase();

        if (!command) {

            output.textContent =
                "Enter a command.";

            return;
        }

        if (
            lower.includes(
                "clear"
            ) &&
            lower.includes(
                "waypoint"
            )
        ) {

            this.clearWaypoints();

            output.textContent =
                "All waypoints cleared.";

            return;
        }

        if (
            lower.includes(
                "waypoint"
            ) &&
            lower.includes(
                "count"
            )
        ) {

            output.textContent =
                `There are ${this.waypoints.length} waypoint(s).`;

            return;
        }

        if (
            lower.includes(
                "distance"
            ) &&
            lower.includes(
                "waypoint"
            )
        ) {

            output.textContent =
                `Total waypoint distance: ${this.formatDistance(
                    this.calculateWaypointDistance()
                )}.`;

            return;
        }

        if (
            lower.includes(
                "add"
            ) &&
            lower.includes(
                "waypoint"
            )
        ) {

            const match =
                command.match(
                    /at\s+(.+)$/i
                );

            if (match) {

                const location =
                    match[1].trim();

                output.textContent =
                    `Searching for ${location}...`;

                YaMapAPI.search(
                    location
                )
                .then(
                    results => {

                        if (
                            !results.length
                        ) {

                            output.textContent =
                                `Could not find ${location}.`;

                            return;
                        }

                        const result =
                            results[0];

                        this.addWaypoint(
                            Number(result.lat),
                            Number(result.lon),
                            location
                        );

                        this.map.setView(
                            [
                                Number(result.lat),
                                Number(result.lon)
                            ],
                            15
                        );

                        output.textContent =
                            `Added waypoint at ${result.display_name}.`;
                    }
                )
                .catch(
                    () => {

                        output.textContent =
                            "The location service could not be reached.";
                    }
                );

                return;
            }
        }

        output.textContent =
            "I do not recognize that command yet.";
    },

    /* --------------------------------------------------
       TODO
    -------------------------------------------------- */

    openTodoPanel() {

        this.openPanel(
            "TODO",
            `
            <div class="panel-section">

                <div class="panel-section-title">
                    New Task
                </div>

                <input
                    id="todoInput"
                    class="input"
                    placeholder="Enter a task..."
                >

                <br><br>

                <button
                    class="aero-button"
                    onclick="YaMap.addTodo()"
                >
                    Add Task
                </button>

            </div>

            <div class="panel-section">

                <div class="panel-section-title">
                    Tasks
                </div>

                <div
                    id="todoList"
                    class="list"
                >
                </div>

            </div>
            `
        );

        this.refreshTodoPanel();
    },

    addTodo() {

        const input =
            document.getElementById(
                "todoInput"
            );

        if (!input) {
            return;
        }

        const text =
            input.value.trim();

        if (!text) {
            return;
        }

        this.todos.push({
            id:
                Date.now() +
                Math.random(),

            text,

            completed: false
        });

        input.value = "";

        this.saveStorage();

        this.refreshTodoPanel();
    },

    toggleTodo(id) {

        const todo =
            this.todos.find(
                item =>
                    item.id === id
            );

        if (!todo) {
            return;
        }

        todo.completed =
            !todo.completed;

        this.saveStorage();

        this.refreshTodoPanel();
    },

    deleteTodo(id) {

        this.todos =
            this.todos.filter(
                item =>
                    item.id !== id
            );

        this.saveStorage();

        this.refreshTodoPanel();
    },

    refreshTodoPanel() {

        const list =
            document.getElementById(
                "todoList"
            );

        if (!list) {
            return;
        }

        list.innerHTML = "";

        if (!this.todos.length) {

            list.innerHTML =
                `
                <div class="info-box">
                    No tasks.
                </div>
                `;

            return;
        }

        this.todos.forEach(
            todo => {

                const item =
                    document.createElement(
                        "div"
                    );

                item.className =
                    "list-item";

                item.innerHTML = `
                    <div class="checkbox-row">

                        <input
                            type="checkbox"
                            ${todo.completed ? "checked" : ""}
                            onchange="YaMap.toggleTodo(${todo.id})"
                        >

                        <span class="${
                            todo.completed
                                ? "todo-done"
                                : ""
                        }">
                            ${this.escapeHTML(
                                todo.text
                            )}
                        </span>

                        <button
                            class="aero-button"
                            onclick="YaMap.deleteTodo(${todo.id})"
                            style="margin-left:auto"
                        >
                            Delete
                        </button>

                    </div>
                `;

                list.appendChild(
                    item
                );
            }
        );
    },

    /* --------------------------------------------------
       SCHEDULE
    -------------------------------------------------- */

    openSchedulePanel() {

        const now =
            new Date();

        const year =
            now.getFullYear();

        const month =
            now.getMonth();

        this.openPanel(
            "Schedule",
            `
            <div class="panel-section">

                <div class="panel-section-title">
                    ${now.toLocaleString(
                        "default",
                        {
                            month: "long"
                        }
                    )} ${year}
                </div>

                <div
                    id="scheduleCalendar"
                    class="schedule-grid"
                ></div>

            </div>

            <div class="panel-section">

                <div class="panel-section-title">
                    Add Schedule Item
                </div>

                <input
                    id="scheduleText"
                    class="input"
                    placeholder="Event name..."
                >

                <br><br>

                <input
                    id="scheduleDate"
                    class="input"
                    type="date"
                >

                <br><br>

                <button
                    class="aero-button"
                    onclick="YaMap.addSchedule()"
                >
                    Add Event
                </button>

            </div>

            <div class="panel-section">

                <div class="panel-section-title">
                    Upcoming
                </div>

                <div
                    id="scheduleList"
                    class="list"
                ></div>

            </div>
            `
        );

        this.refreshSchedule();
    },

    addSchedule() {

        const text =
            document.getElementById(
                "scheduleText"
            );

        const date =
            document.getElementById(
                "scheduleDate"
            );

        if (
            !text ||
            !date ||
            !text.value.trim() ||
            !date.value
        ) {
            return;
        }

        this.schedule.push({
            id:
                Date.now() +
                Math.random(),

            text:
                text.value.trim(),

            date:
                date.value
        });

        text.value = "";

        this.saveStorage();

        this.refreshSchedule();
    },

    deleteSchedule(id) {

        this.schedule =
            this.schedule.filter(
                item =>
                    item.id !== id
            );

        this.saveStorage();

        this.refreshSchedule();
    },

    refreshSchedule() {

        const calendar =
            document.getElementById(
                "scheduleCalendar"
            );

        const list =
            document.getElementById(
                "scheduleList"
            );

        if (!calendar || !list) {
            return;
        }

        const now =
            new Date();

        const year =
            now.getFullYear();

        const month =
            now.getMonth();

        const firstDay =
            new Date(
                year,
                month,
                1
            ).getDay();

        const days =
            new Date(
                year,
                month + 1,
                0
            ).getDate();

        calendar.innerHTML = "";

        [
            "Sun",
            "Mon",
            "Tue",
            "Wed",
            "Thu",
            "Fri",
            "Sat"
        ].forEach(
            day => {

                const head =
                    document.createElement(
                        "div"
                    );

                head.className =
                    "schedule-head";

                head.textContent =
                    day;

                calendar.appendChild(
                    head
                );
            }
        );

        for (
            let i = 0;
            i < firstDay;
            i++
        ) {

            const empty =
                document.createElement(
                    "div"
                );

            calendar.appendChild(
                empty
            );
        }

        for (
            let day = 1;
            day <= days;
            day++
        ) {

            const cell =
                document.createElement(
                    "div"
                );

            cell.className =
                "schedule-day";

            const date =
                new Date(
                    year,
                    month,
                    day
                );

            if (
                date.toDateString() ===
                now.toDateString()
            ) {

                cell.classList.add(
                    "today"
                );
            }

            cell.innerHTML =
                `<strong>${day}</strong>`;

            const dateString =
                `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

            this.schedule
                .filter(
                    item =>
                        item.date ===
                        dateString
                )
                .forEach(
                    item => {

                        const event =
                            document.createElement(
                                "div"
                            );

                        event.className =
                            "schedule-event";

                        event.textContent =
                            item.text;

                        cell.appendChild(
                            event
                        );
                    }
                );

            calendar.appendChild(
                cell
            );
        }

        list.innerHTML = "";

        const sorted =
            [...this.schedule]
                .sort(
                    (a, b) =>
                        a.date.localeCompare(
                            b.date
                        )
                );

        if (!sorted.length) {

            list.innerHTML =
                `
                <div class="info-box">
                    No scheduled events.
                </div>
                `;

            return;
        }

        sorted.forEach(
            item => {

                const element =
                    document.createElement(
                        "div"
                    );

                element.className =
                    "list-item";

                element.innerHTML = `
                    <div class="list-item-title">
                        ${this.escapeHTML(
                            item.text
                        )}
                    </div>

                    <div class="list-item-subtitle">
                        ${item.date}
                    </div>

                    <br>

                    <button
                        class="aero-button"
                        onclick="YaMap.deleteSchedule(${item.id})"
                    >
                        Delete
                    </button>
                `;

                list.appendChild(
                    element
                );
            }
        );
    },

    /* --------------------------------------------------
       STORAGE
    -------------------------------------------------- */

    saveStorage() {

        localStorage.setItem(
            "yamap_waypoints",
            JSON.stringify(
                this.waypoints
            )
        );

        localStorage.setItem(
            "yamap_todos",
            JSON.stringify(
                this.todos
            )
        );

        localStorage.setItem(
            "yamap_schedule",
            JSON.stringify(
                this.schedule
            )
        );
    },

    loadStorage() {

        try {

            this.waypoints =
                JSON.parse(
                    localStorage.getItem(
                        "yamap_waypoints"
                    )
                ) || [];

            this.todos =
                JSON.parse(
                    localStorage.getItem(
                        "yamap_todos"
                    )
                ) || [];

            this.schedule =
                JSON.parse(
                    localStorage.getItem(
                        "yamap_schedule"
                    )
                ) || [];

        } catch {

            this.waypoints = [];
            this.todos = [];
            this.schedule = [];
        }
    },

    /* --------------------------------------------------
       UTILITIES
    -------------------------------------------------- */

    formatDistance(meters) {

        if (
            meters < 1000
        ) {

            return `${Math.round(meters)} m`;
        }

        return `${(
            meters / 1000
        ).toFixed(2)} km`;
    },

    escapeHTML(value) {

        const element =
            document.createElement(
                "div"
            );

        element.textContent =
            String(value);

        return element.innerHTML;
    },

    refreshActiveToolbar() {

        document
            .querySelectorAll(
                ".toolbar-button"
            )
            .forEach(
                button =>
                    button.classList.remove(
                        "active"
                    )
            );

        const mapping = {
            "Map":
                "menuMap",

            "WayPoint Tools":
                "menuWaypoints",

            "Text Assistant":
                "menuAssistant",

            "TODO":
                "menuTodo",

            "Schedule":
                "menuSchedule"
        };

        if (
            this.panelMode &&
            mapping[this.panelMode]
        ) {

            document
                .getElementById(
                    mapping[this.panelMode]
                )
                .classList.add(
                    "active"
                );
        }
    }
};

document.addEventListener(
    "DOMContentLoaded",
    () => YaMap.initialize()
);
