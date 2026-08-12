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
        ).onclick =
            () => YaMap.locate();

        document.getElementById(
            "mapButton"
        ).onclick =
            () => YaMap.openMapPanel();

        document.getElementById(
            "routeButton"
        ).onclick =
            () => YaMap.openRoutePanel();

        document.getElementById(
            "waypointButton"
        ).onclick =
            () => YaMap.openWaypointPanel();

        document.getElementById(
            "assistantButton"
        ).onclick =
            () => YaMap.openAssistantPanel();

        document.getElementById(
            "todoButton"
        ).onclick =
            () => YaMap.openTodoPanel();

        document.getElementById(
            "scheduleButton"
        ).onclick =
            () => YaMap.openSchedulePanel();

        document.getElementById(
            "assistantToggle"
        ).onclick =
            () => YaMap.toggleAssistant();

        document.getElementById(
            "closePanel"
        ).onclick =
            () => YaMap.closePanel();
    }
};
