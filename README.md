# YaMap

YaMap is a real-world interactive navigation map with a
late-2000s Aero-inspired interface.

## Features

- Real OpenStreetMap map tiles
- Leaflet map rendering
- Real place search
- Browser geolocation
- Real road routing
- Route visualization
- Turn-by-turn route steps
- WayPoint destination selection
- Optional Text Assistant
- Browser speech synthesis
- Muted urban map presentation
- Mobile-friendly interface

## Technologies

- HTML
- CSS
- JavaScript
- Leaflet
- OpenStreetMap
- Nominatim
- OSRM
- Browser Geolocation API
- Web Speech API

## Run

From the YaMap directory:

    python -m http.server 8080 --bind 127.0.0.1

Open:

    http://127.0.0.1:8080

## Navigation

1. Press `My Location`.
2. Allow browser location access.
3. Search for a destination.
4. YaMap calculates a road route.
5. The route is drawn on the map.
6. Turn instructions appear in the navigation panel.
7. Text Assistant can be switched ON or OFF.

You can also use `WayPoints` and click a destination directly
on the map.

## Map Data

Map tiles are provided by OpenStreetMap.

Place search uses Nominatim.

Road routing uses OSRM.

Please follow the usage policies of the services when deploying
YaMap publicly.

## Version

0.3.0

## License

To be determined.
