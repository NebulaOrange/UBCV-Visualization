# UBC Through Time

[Open the atlas on a web server](./index.html) · [Walk in 3D](./walk.html) · GEOS 472, Exploratory Lab 3, Option 2

Which parts of UBC Vancouver grew together, and which bring different generations of campus architecture into contact? The map links construction year, current recorded use, proximity and building form. A structure can be one wing of a larger complex. The 754 records therefore represent fewer than 754 distinct destinations.

![Central campus with the construction timeline and year legend](docs/atlas.png)

### Explore

1. Press play or drag the slider to 1960. The snapshot contains 69 dated structures built by then. Follow how the gaps fill toward the Nest as you advance the year. The histogram counts structures per year across the full dataset.
2. Search for Koerner Library and press Enter. Switch to Building use. For the structure shown below, 15 of 22 other structures within 150 m share its broad academic and research group. Switch back to Built year to compare how much of that cluster dates to the same period.
3. Search for Irving K. Barber Learning Centre. Its 1925 and 2002 records illustrate how one destination can span different eras. Compare the two selections. Parts can overlap on the map.
4. Drag to pan, scroll or use + and − to zoom. The house returns to central campus. Aa toggles place names. Use the panel's minus button to expose more of the map.

![Koerner Library and surrounding uses within the dashed circle](docs/detail.png)

### Campus Walk · six-stop tour

Choose **Start campus tour** with no selection. Walk toward Ladner Clock Tower and press E within 12 m of its footprint to collect a stamp. The next prompt connects the clock tower with the learning centre, Koerner Library, Old Auditorium, the Nest and Earth Sciences. Each stop asks a different question about the campus. A stamp records an inspection, including visits reached by fast travel. Progress lasts until you leave or reload the walk.

![Ladner Clock Tower with suggested walking guide and live minimap](docs/walk.png)

For free exploration, select any atlas footprint and choose **Visit in 3D**. The 3D scene uses the full snapshot across all dates. The atlas cutoff filters recorded construction dates only.

| Control | Action |
| --- | --- |
| WASD and Shift | Walk and run |
| Walk button | Cycle through 1.4, 2.5, 4 and 5.5 m/s. The starting speed is 2.5 m/s. |
| Space | Jump once, then land before jumping again |
| Road name or green sign | Locate a mapped road on the phone |
| Drag or arrow keys | Turn and look up or down |
| V | Change between third and first person |
| E | Inspect a nearby structure and collect tour stamps |
| M or round map | Open the phone and pause movement |
| Escape | Close the phone or inspection |
| Afternoon / Sunset | Change the lighting preset |
| Atlas | Return to the historical map |

The inspection button shows the closest structure within 12 m of its walls. Press E or click the button to inspect it. You can keep walking with the card open. When the nearest structure changes or you leave its range, the old card closes automatically. Press E again to inspect the new building. The mission panel continues to show your destination.

![Inspection card beside Earth Sciences Building](docs/inspect.png)

The street label at the top identifies the nearest named line. Click it or a green sign to see the location on the phone. The linework comes from UBC. The game places the signs for readability.

![A clickable sign aligned with Main Mall](docs/roads.png)

![Phone showing direction of travel, elevation and a local walking suggestion](docs/phone.png)

The blue arrow marks your simulated position and the direction you are looking. North stays at the top. Drag the phone map, zoom, or tap a footprint. Search by building name or code. **Guide me** marks a goal and turns you toward it. **Travel here** relocates you to an estimated outdoor viewpoint. Resume the tour to return to the first uncollected stop.

Gold dots indicate a suggested walk when a local path can be found. Distances show a straight line to the centre of a structure. The guide can cross lawns or streets and may miss fences, steps, steep grades or closures. Use it only in the game.

![Warm evening light over the same campus geometry](docs/sunset.png)

### Run and publish

The separate UBC-Campus-Tour-v0.6.html file can be opened directly in a desktop browser. Run `python build_standalone.py` from this folder to regenerate it in the parent folder. The multi-file project uses the local server below.

From the extracted project directory run `python -m http.server 8000` and open [localhost](http://localhost:8000/). All resources are local. The atlas uses Canvas 2D. The walk uses [Three.js r161](src/THREE-LICENSE.txt) and requires WebGL and a desktop keyboard and mouse.

For publication, review UBC's redistribution terms for the included extracts. Place the contents of this directory at the repository root, including .nojekyll. In Settings → Pages, publish the main branch from the root. Once deployed, replace the relative atlas link above with the actual Pages URL, test it signed out, and submit that URL. No public deployment has been verified.

### Data and interpretation

Source credit goes to UBC Campus + Community Planning. [Data and methods](docs/DATA_AND_METHODS.md) documents the source layers and terrain processing. [Cartographic design](docs/CARTOGRAPHIC_DESIGN.md) explains the symbols and distance calculation.

The slider filters a snapshot by recorded construction year. Demolished structures may be absent, surfaces stay fixed and uses are not historical. Five undated records appear only at the final stop. Height, approximate block form and the local pattern of open space are more reliable than window placement, facade material or entrances. The walk is unsuitable for accessible routing.

### AI use and critical reflection

After testing the tour, the student requested automatic dismissal of stale inspection information, jumping, a faster way to travel, fewer windows and named roads. The assistant implemented adjustable speed, separated inspection from navigation and used UBC road geometries for orientation. Four landmarks received texture treatments informed by architectural references. The geometry stayed fixed. [Data and methods](docs/DATA_AND_METHODS.md) identifies the sources and the parts that remain speculative.

The student retained the timeline and asked for a new tour with a phone map. The assistant replaced the earlier walk implementation, retaining the atlas, underlying records and rendering library. The six-stop sequence is an authored interpretation. Concentrating on central campus makes the stops reachable, while housing and the southern campus receive less attention. The phone search provides a way to explore outside this sequence.

The first navigation test exposed a design problem. A marker pointed directly at a building even when a different structure blocked the way. The revised guide assigns lower movement costs to mapped pedestrian surfaces, tests for footprint obstructions and shows gold dots. This improves orientation but can lend the route more authority than the data warrant. The interface distinguishes direct distance from the suggested trail. A future field check could compare one suggested walk with the route a student actually takes between classes.

The terrain and trees also need critical interpretation. A tree point can tell us where to place a trunk. The crown shape, colours and shadows come from rendering decisions. Comparing the atlas with the walk makes it easier to identify which impressions follow from source geometry and which depend on the reconstruction.

The project began with a request for a game-like campus. The assistant proposed a Three.js walk, procedural architecture and live queries. That design made the viewer dependent on a chain of systems before seeing a map. The first diagnosis emphasized slow services. Chromium then reported an unexpected closing brace before the first query could execute. A second test exposed an external script failure. This changed the design in two ways. The atlas can start independently of WebGL, and the data and renderer travel with the project. The cost is a snapshot that requires deliberate updates.

The assistant also proposed treating time as a way to compare places. An early implementation took the first four characters of a timestamp. The resulting labels looked numeric but conveyed false dates. Decoding the source timestamps and comparing several parts of a named building made the unit of analysis clearer. A search result now preserves individual structure records. Combining them under one year would erase additions and give a misleading impression of simultaneous construction.

The 150 m circle is an exploratory choice made by the assistant. A count can change if the radius changes or a large structure is divided into several records. A common use category does not demonstrate interaction between the people inside. The aerial view helps check these effects against building geometry. The street view adds a sense of enclosure, though its convincing appearance can overstate how much architectural detail the data support.

[AI decision log](docs/AI_DECISION_LOG.md) records the iterations. Automated browser checks cover a limited set of interactions. They cannot establish whether a first-time visitor understands the year cutoff or can navigate the campus comfortably.

**Student review before submission** — Add your own account of a design decision you accepted or rejected, a specific place you checked against personal experience, and what you learned by changing the date or use layer. Record any remaining discrepancies here.
