# YaMap

YaMap is a real-world interactive mapping application with a
2008-era Aero-inspired interface.

The interface is designed to resemble the visual language of
desktop and web applications from the late 2000s while using
real modern geographic data underneath.

## Features

- Real OpenStreetMap map tiles
- Leaflet interactive map
- Real place search
- Search result markers
- Reverse geocoding
- Browser geolocation
- Aero-inspired 2008 interface
- WayPoint Tools
- Click-to-place waypoints
- Waypoint distance calculation
- Text Assistant
- Local command parsing
- TODO manager
- Schedule/calendar
- LocalStorage persistence
- Responsive layout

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
- Leaflet
- OpenStreetMap
- Nominatim
- Browser Geolocation API
- LocalStorage

## API Usage

YaMap uses OpenStreetMap tiles and Nominatim for geocoding.

API requests are centralized inside fetch.js.

The application avoids unnecessary repeated searches and does not
require an API key for the current services.

When deploying YaMap publicly, follow the usage policies of the
services being used.

## Run Locally

From the YaMap directory:

    python -m http.server 8080

Then open:

    http://localhost:8080

## WayPoint Tools

Enable WayPoint mode and click the map to create waypoints.

YaMap can:

- Create waypoints
- Remove individual waypoints
- Clear all waypoints
- Display coordinates
- Calculate total straight-line distance

## Text Assistant

The Text Assistant currently uses a local command parser.

Examples:

    Add a waypoint at Manila

    Add a waypoint at Angeles City

    Show my waypoint count

    Calculate waypoint distance

    Clear waypoints

The assistant does not require an external AI service.

## TODO

Tasks are stored locally using browser LocalStorage.

## Schedule

Schedule entries are stored locally and displayed in the current
month calendar.

## Version

0.2.0

## License

To be determined.
