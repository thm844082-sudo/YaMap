"use strict";

const YaMapEvents = {

    initialize() {

        document
            .getElementById("searchForm")
            .addEventListener(
                "submit",
                event => {
                    event.preventDefault();

                    YaMap.search();
                }
            );

        document
            .getElementById("locateButton")
            .addEventListener(
                "click",
                () => YaMap.locate()
            );

        document
            .getElementById("closePanel")
            .addEventListener(
                "click",
                () => YaMap.closePanel()
            );

        document
            .getElementById("menuMap")
            .addEventListener(
                "click",
                () => YaMap.openMapPanel()
            );

        document
            .getElementById("menuWaypoints")
            .addEventListener(
                "click",
                () => YaMap.openWaypointPanel()
            );

        document
            .getElementById("menuAssistant")
            .addEventListener(
                "click",
                () => YaMap.openAssistantPanel()
            );

        document
            .getElementById("menuTodo")
            .addEventListener(
                "click",
                () => YaMap.openTodoPanel()
            );

        document
            .getElementById("menuSchedule")
            .addEventListener(
                "click",
                () => YaMap.openSchedulePanel()
            );

        YaMap.map.on(
            "click",
            event => {

                if (
                    YaMap.waypointMode
                ) {
                    YaMap.addWaypoint(
                        event.latlng.lat,
                        event.latlng.lng
                    );
                }
            }
        );

        YaMap.map.on(
            "mousemove",
            event => {

                YaMap.updateCoordinates(
                    event.latlng.lat,
                    event.latlng.lng
                );
            }
        );

        document.addEventListener(
            "keydown",
            event => {

                if (
                    event.key === "Escape"
                ) {
                    YaMap.disableWaypointMode();
                    YaMap.hideResults();
                }
            }
        );

        document.addEventListener(
            "click",
            event => {

                const results =
                    document.getElementById(
                        "searchResults"
                    );

                const search =
                    document.querySelector(
                        ".searchbar"
                    );

                if (
                    !results.contains(
                        event.target
                    ) &&
                    !search.contains(
                        event.target
                    )
                ) {
                    YaMap.hideResults();
                }
            }
        );
    }
};
