"use strict";

const YaMapEvents = {

    initialize() {

        document.getElementById(
            "searchForm"
        ).addEventListener(
            "submit",
            event => {

                event.preventDefault();

                YaMap.search();
            }
        );

        document.getElementById(
            "locationButton"
        ).addEventListener(
            "click",
            () => YaMap.locate()
        );

        document.getElementById(
            "waypointButton"
        ).addEventListener(
            "click",
            () => YaMap.openWaypointPanel()
        );

        document.getElementById(
            "routeButton"
        ).addEventListener(
            "click",
            () => YaMap.openRoutePanel()
        );

        document.getElementById(
            "mapButton"
        ).addEventListener(
            "click",
            () => YaMap.openMapPanel()
        );

        document.getElementById(
            "assistantButton"
        ).addEventListener(
            "click",
            () => YaMap.openAssistantPanel()
        );

        document.getElementById(
            "todoButton"
        ).addEventListener(
            "click",
            () => YaMap.openTodoPanel()
        );

        document.getElementById(
            "scheduleButton"
        ).addEventListener(
            "click",
            () => YaMap.openSchedulePanel()
        );

        document.getElementById(
            "closePanel"
        ).addEventListener(
            "click",
            () => YaMap.closePanel()
        );

        document.getElementById(
            "assistantToggle"
        ).addEventListener(
            "click",
            () => YaMap.toggleAssistant()
        );
    }
};
