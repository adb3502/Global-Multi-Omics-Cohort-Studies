# Map outlines

India is drawn with its official external boundary as published by the Survey of India. Jammu and Kashmir, Ladakh (with Gilgit and Aksai Chin) and Arunachal Pradesh are inside it.

| File | What it is |
|---|---|
| `india_outline.geojson` | India's external boundary, one shape |
| `india_states.geojson` | 36 states and union territories (property `state`) |
| `world.topojson` | World countries without Antarctica (id is the country name). India is the outline above, and neighboring countries are cut back to it |

## Sources

- **India:** state boundary polygons from the Survey of India portal, as archived by [DataMeet](https://github.com/datameet/maps) (`Survey-of-India-Index-Maps/StateBoundary`, commit `b3fbbde`, May 11, 2022), CC BY 4.0. The Survey of India portal offers the data free for consultative, research and education purposes.
- **Line between Jammu and Kashmir and Ladakh:** DataMeet `States/Admin2` from the same commit.
- **Other countries:** [Natural Earth](https://www.naturalearthdata.com/) 1:50m, public domain, through the `world-atlas` package.

## What was changed

The lines were simplified for the web, so use the originals for measurement. Dadra and Nagar Haveli was joined with Daman and Diu. In the world file, land that Natural Earth gives to neighboring countries inside India's official boundary was moved to India.

## Credit line

India boundary: Survey of India, via DataMeet (CC BY 4.0). Other countries: Natural Earth.

These are simplified web outlines for showing where studies are. They are not an authority on any boundary.
