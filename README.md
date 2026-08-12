# YaMap

YaMap is a real-world interactive navigation map using OpenStreetMap data.

## Features

- Real OpenStreetMap map data
- MapLibre interactive map
- Custom dark-blue urban map theme
- Map zooming and panning
- Place search
- Search result markers
- Reverse geocoding
- Browser GPS tracking
- Live GPS position
- Real road routing
- Live route progress
- Automatic route recalculation
- Dynamic distance remaining
- Dynamic ETA
- Turn-by-turn maneuver instructions
- Spoken Text Assistant
- WayPoint destination selection
- Mobile-friendly interface
- 2000s-inspired Aero interface

## Project Structure

    YaMap/
    ├── index.html
    ├── style.css
    ├── event.js
    ├── fetch.js
    ├── script.js
    └── README.md

## Technologies

- HTML
- CSS
- JavaScript
- MapLibre GL JS
- OpenStreetMap
- OpenFreeMap
- Nominatim
- OSRM

## Run Locally

From the YaMap directory:

    python -m http.server 8080 --bind 127.0.0.1

Then open:

    http://127.0.0.1:8080

## Map Data

YaMap uses OpenStreetMap-derived map data.

Place search and reverse geocoding use Nominatim.

Routing uses OSRM.

Please follow the usage policies and service limitations of each public service before deploying YaMap publicly.

## Version

0.5.0

## License

To be determined.
