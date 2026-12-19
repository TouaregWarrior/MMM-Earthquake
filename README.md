# MMM-Earthquake

A worldwide earthquake list for [MagicMirror²](https://magicmirror.builders/) by TouaregWarrior.

## Example

![MMM-Earthquake](MMM-Earthquake.png)

Displays the latest earthquakes worldwide using USGS data, with colour-coded magnitudes, locations, depths and event times. Features configurable magnitude thresholds, geographic filtering, significant earthquake alerts, new event highlighting and rolling 24-hour statistics. No API key required.

## Features

- Monitor worldwide activity or set a radius around a location.
- Choose magnitude colours, bold thresholds, depth and absolute or relative times.
- Highlight new arrivals and keep a significant earthquake visible after it leaves the list.
- View the number and strongest magnitude of matching events over the last 24 hours.
- Follow tsunami information links when available.
- Newest event first, using earthquake origin time in the mirror's local time zone. Earlier days include a date.
- [USGS GeoJSON feeds](https://earthquake.usgs.gov/earthquakes/feed/v1.0/geojson.php) covering the past day, extending to 30 days if needed. Coverage varies by region. Fewer matches mean fewer rows.
- Long locations end in an ellipsis. Hover for the full description.
- A failed daily refresh leaves the previous results visible until the next successful request.

## Requirements

MagicMirror² with Node.js 20+ or the higher version required by your installation. Internet access to earthquake.usgs.gov. No API key or extra npm packages required.

## Installation

Extract the ZIP into ~/MagicMirror/modules so the main file is ~/MagicMirror/modules/MMM-Earthquake/MMM-Earthquake.js.

To install from GitHub, run the following commands.

```sh
cd ~/MagicMirror/modules
git clone https://github.com/TouaregWarrior/MMM-Earthquake.git
```

## Updating

Replace the module folder with the extracted version or, for a Git installation, run

```sh
cd ~/MagicMirror/modules/MMM-Earthquake
git pull
```

Restart MagicMirror² after installation, configuration changes or updates. Use `pm2 restart MagicMirror` if that is your PM2 process name.

## Configuration

In config/config.js, add the object inside your existing modules array.

```js
{
  module: "MMM-Earthquake",
  position: "top_right",
  header: "Earthquakes"
},

```

Full example

```js
{
  module: "MMM-Earthquake",
  position: "top_right",
  header: "Earthquakes",
  config: {
    highlightNew: true, highlightDuration: 300000,
    showStatistics: true, showSignificantAlert: true,
    significantMagnitude: 7, alertDuration: 3600000,
    timeMode: "absolute", showTsunamiInfo: true,
    latitude: null, longitude: null, radiusKm: 0,
    maxEntries: 5,
    minMagnitude: 2,
    updateInterval: 60000,
    width: "450px",
    showUpdateTime: true,
    showDepth: false,
    useColour: true,
    boldMagnitude: 7,
    magnitudeColours: [
      { min: 0, colour: "#B5E8B5" },
      { min: 3, colour: "#66DD88" },
      { min: 4, colour: "#CCDD55" },
      { min: 5, colour: "#FFDD44" },
      { min: 6, colour: "#FF9933" },
      { min: 7, colour: "#FF5533" },
      { min: 8, colour: "#FF0000" }
    ]
  }
},
```

## Configuration Options

| Option | Default | Description |
|---|---|---|
| position | Required | Mirror region outside config |
| header | Unset | Set outside config to display a heading and enable the timestamp |
| highlightNew | true | Tint newly seen daily events after the first successful load. Revisions to the same event ID do not restart the tint. |
| highlightDuration | 300000 | Highlight duration in milliseconds from detection. |
| showStatistics | true | Count and strongest magnitude for all matching USGS events over the last 24 hours, before limiting rows. Example: Worldwide · 24h · 61 quakes > M2 · Strongest M5.7. |
| showSignificantAlert | true | Show the newest matching significant event above the list even after it leaves the visible rows. |
| significantMagnitude | 7 | Inclusive banner threshold on the original magnitude. The normal list filters still apply. |
| alertDuration | 3600000 | Milliseconds from earthquake origin time, capped at 24 hours. |
| timeMode | "absolute" | "absolute" for local time with date on earlier days, "relative" for age or "both" for local clock and age. Allow extra width for both. |
| showTsunamiInfo | true | Show a wave link to [tsunami.gov](https://www.tsunami.gov/) when the USGS tsunami field is 1. The symbol gives no warning status. |
| latitude | null | Centre in decimal degrees from -90 to 90. Required with a positive radius. |
| longitude | null | Centre in decimal degrees from -180 to 180. Required with a positive radius. |
| radiusKm | 0 | Zero for worldwide. Positive values limit rows, banner and statistics to epicentres within the radius in kilometres. |
| maxEntries | 5 | Maximum rows, positive integer |
| minMagnitude | 2 | Only magnitudes strictly above this number qualify, before rounding |
| updateInterval | 60000 | Refresh interval in milliseconds, minimum 60000 |
| width | "450px" | CSS width |
| showUpdateTime | true | Append local refresh time including seconds to the header |
| showDepth | false | Show the Depth (km) column, rounded to whole kilometres |
| useColour | true | Colour magnitude by the bands below |
| boldMagnitude | 7 | Bold the magnitude at or above this value. Set to false to disable. |
| magnitudeColours | Seven bands above | Array of objects with a numeric inclusive minimum (min) and a CSS colour string (colour). |

The highest qualifying minimum wins. The lowest band also covers smaller values. The defaults progress from light green through green, yellow-green, yellow, orange and orange-red to bright red. Colours and bold use the displayed magnitude rounded to one decimal. Filtering uses the original value. Turning off colour leaves bold enabled.

These colours show magnitude only. They do not predict local shaking, damage or casualties.

For a 1,000 km radius around Doncaster, add `latitude: 53.5228, longitude: -1.1285, radiusKm: 1000` inside config. Coordinates are used locally. A regional list can include older events while the footer always covers only the daily feed. The monthly fallback is cached for 15 minutes.

The display is informational. Reports may be delayed or revised. Consult official local warning services for safety information.

## Notifications

No public notifications. EQ_GET and EQ_RESULT are internal socket messages.

## Development

Run `npm test` to check filtering, ordering, limits, colour bands, geographic filtering, daily statistics, significant events and invalid feeds. Use `node --check node_helper.js` and `node --check MMM-Earthquake.js` for syntax checks.

## Support

If you find this module useful, please consider buying me a coffee to support its continued development.

All my MagicMirror modules are developed and maintained in my spare time.

[![Buy Me a Coffee](https://cdn.buymeacoffee.com/buttons/v2/default-yellow.png)](https://buymeacoffee.com/touaregwarrior)

## License

[MIT](LICENSE.md) · 

## CHANGELOG

[Changelog](CHANGELOG.md) · 

## CODE_OF_CONDUCT
[Code of Conduct](CODE_OF_CONDUCT.md)
