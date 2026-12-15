# AI Decision Log — UBC Virtual Campus

**Project:** UBC Virtual Campus: a walkable 3D geographical exploration  
**Course context:** GEOS 472, Exploratory Lab 3, Option 2  
**Status:** Initial implementation record — update this file throughout development.

This log records AI-assisted design decisions and their rationale. It is intentionally explicit about uncertainty. A proposed or generated feature should not be described as verified until it has been tested against the live data and in the browser.

## Entry 01 — Selecting the project form

**Decision:** Build a browser-based, walkable 3D campus environment rather than a static 3D scene.

**Reasoning:** The assignment asks for an ambitious interactive map that supports geographical discovery. Character movement makes the user experience spatial and embodied: users can experience distances, building massing, and pedestrian spaces from a human-scale viewpoint.

**Alternative considered:** A conventional 3D overview map with orbit controls. This would be easier to implement and would offer a clearer overview, but it would not meet the user's intended interaction as directly.

**Trade-off:** A walkable environment introduces game-like engineering concerns (camera control, movement, collision, and scale). These mechanics must serve the geographical question rather than become the entire project.

**Review question for the student:** Does the walking experience help a reader understand campus geography, or does it feel like a game demo with GIS data added afterward?

## Entry 02 — Selecting the rendering library

**Decision:** Use Three.js for the 3D environment.

**Reasoning:** Three.js supports custom geometry, camera control, collision logic, and a lightweight static deployment. It allows the project to use actual GIS polygons while giving the user a controllable avatar.

**Alternative considered:** MapLibre GL JS. It is familiar from earlier coursework and strong for interactive geographic layers, but a fully controllable character and custom collision system would require a substantial additional 3D scene layer. Unity WebGL was also considered but would introduce a larger build and deployment workflow.

**Trade-off:** Three.js requires us to implement more mapping conventions ourselves, including scale, geographic coordinate conversion, layer controls, and attribution.

## Entry 03 — Choosing source data

**Decision:** Use UBC Campus & Community Planning's public ArcGIS feature services for building structures and hard-landscape surfaces.

**Reasoning:** The building structures layer documents polygons and includes `BLDGHEIGHT`, `BASEELEV`, `YEAR_BL`, `STRUC_TYPE`, and `NEIGHBOURHOOD`. Its metadata explicitly says building heights were derived from 2021 LiDAR and that the data can support LOD1 3D modelling. The hard-landscape layer includes pedestrian and concrete surface classes.

**Alternative considered:** OpenStreetMap-only building footprints. OSM is useful and openly accessible, but the UBC-specific building service offers a stronger source for measured building heights and campus building attributes.

**Trade-off:** The application depends on external services at runtime. A future revision should cache a validated, appropriately licensed GeoJSON extract in the repository if permitted, to improve reliability and reproducibility.

**Validation still required:** Check that the live query returns all expected records, inspect null or anomalous heights, verify geometry alignment, and review UBC's current data reuse conditions.

## Entry 04 — Geographic coordinate conversion

**Decision:** Convert longitude/latitude to a local east/north coordinate system around a fixed UBC campus origin using a local tangent-plane approximation.

**Reasoning:** The campus study area is small enough for a local approximation to support a prototype, and this avoids adding a projection library to a simple static site.

**Alternative considered:** Convert the data to UTM Zone 10N (EPSG:26910) before building the scene. This is more rigorous and should be preferred for a refined analytical version.

**Trade-off:** The current conversion is not survey-grade and should not be used to report precise distances. The local origin and scale factor must be checked against known campus measurements.

## Entry 05 — Modelling building heights

**Decision:** Extrude building footprints using the `BLDGHEIGHT` attribute where present; use a documented fallback height where the attribute is missing or implausible.

**Reasoning:** This produces a 3D massing model grounded in UBC's height attribute rather than arbitrary visual guesses for every building.

**Trade-off:** A single extrusion per structure is a Level of Detail 1 representation. It does not reproduce roof form, facade detail, interior floors, or every vertical setback. Missing values use a generic fallback and must be identified as approximate.

## Entry 06 — Trees and landscape decoration

**Decision:** Use procedural trees only as visual context and explicitly disclose that they are not an authoritative tree inventory.

**Reasoning:** A campus environment can look empty when only buildings are shown. Simple vegetation helps establish a legible scene while the project focuses on building and pedestrian geography.

**Trade-off:** Decorative tree placement is synthetic. It must not be used to make claims about canopy cover, biodiversity, shade, or exact vegetation distribution. A measured UBC tree layer or LiDAR-derived canopy dataset would be needed for those analyses.

## Entry 07 — Character movement and collision

**Decision:** Implement WASD movement, mouse look, running, jumping, first-/third-person switching, and footprint-based collision.

**Reasoning:** These controls directly support the user's desired experience of walking around the campus.

**Trade-off:** The current collision method is a lightweight point-in-polygon test. It does not yet model entrances, ramps, steps, building overhangs, or a routable pedestrian network. The project should not claim accessibility compliance or realistic pedestrian navigation.

## Entry 08 — Cartographic hierarchy and interaction

**Decision:** Use muted campus-ground colours, warm neutral building massing, a restrained green accent, a compact information panel, layer toggles, building search, and a selected-feature state.

**Reasoning:** The interface should preserve visual hierarchy while keeping navigation and geographic information available. Building selection and labels provide a direct connection between the 3D scene and attribute data.

**Review question for the student:** Are labels readable without overwhelming the scene? Do the layer controls expose meaningful geographic information? Does the information panel provide enough context to interpret the selected building?

## Entry 09 — Known limitations to address before submission

- The ground plane is flat; no measured terrain DEM is currently integrated.
- Pedestrian polygons are contextual surfaces, not a routable network.
- The destination marker is a straight-line marker, not turn-by-turn navigation.
- Trees are procedural decoration, not measured data.
- The local coordinate conversion should be checked against a projected dataset.
- Building heights and missing-value fallbacks need validation.
- The live ArcGIS services and CDN introduce external dependencies.
- The deployed site needs browser testing and screenshots before the README is final.

## Student review entries — add dated observations here

Use this section to record what you personally tested, disagreed with, changed, or learned. Do not leave it as a generic AI-authored reflection.

### Test record template

- **Date:**
- **What I tested:**
- **What happened:**
- **What the AI suggested:**
- **What I accepted or rejected, and why:**
- **What I changed:**
- **What this taught me about cartography / GIS:**

---

## Revision 02 — Game presentation, keyboard focus and façade realism

**User-requested changes:** improve the visual quality so the experience reads as a game; prevent WASD from interfering with text entry; use open-source information to make buildings look more like buildings.

### Decision 10 — Shift the interface toward an exploration game

**Change:** Reworked the interface as a full-screen world with a translucent field-guide overlay, compact control strip, crosshair, and a clear enter-world prompt. Removed the visible engineering grid and introduced a subtle ground texture, stronger sunlight, softer fog, and a more detailed stylized player character.

**Reasoning:** The map's primary interaction is embodied exploration. The user should perceive the campus environment first, with geographic controls available as supporting instruments.

**Trade-off:** The current visual treatment remains a browser-based real-time 3D environment, not a AAA game. Performance and readability take priority over heavy post-processing.

### Decision 11 — Make keyboard controls context-aware

**Change:** WASD and gameplay shortcuts are handled only while the 3D canvas owns pointer lock. When an input, textarea, select or contenteditable field receives focus, held movement keys are cleared and pointer lock is released. Key events in text-entry controls are left to the browser.

**Reasoning:** Search and navigation controls must remain usable while the player can move around the scene. Global `preventDefault()` handling previously intercepted ordinary text input.

**Validation required:** Test mouse capture, Escape, clicking into the building search field, typing `wasd`, selecting a destination, and returning to the 3D scene in Chrome and Edge.

### Decision 12 — Use official UBC building attributes to inform architecture

**Change:** Added UBC Campus & Community Planning's building-detail layer (FeatureServer layer 23), joined to the LiDAR-derived structure layer using `BLDG_UID`. The detail layer documents building usage, construction type, maximum floors, building form, accessibility rating and green status. Construction type and building identity now inform façade profiles and floor/window patterns.

**Reasoning:** The building structure layer provides footprint geometry and LiDAR-derived height, while the detail layer provides richer building semantics. Combining them gives a stronger evidence base than generic extrusion alone.

**Trade-off:** The detail-layer join may not cover every structure. Missing official attributes fall back to height-derived floor counts and a restrained default façade profile.

### Decision 13 — Supplement UBC attributes with OpenStreetMap tags

**Change:** Added an Overpass query for nearby OSM building ways. The app uses available names, building/facade material, colour, levels and roof tags to enrich matching UBC structure features. Matching prefers similar names and nearby feature centres. If Overpass fails, the application continues with UBC data.

**Reasoning:** OSM can contain volunteered architectural semantics that are absent from a basic footprint layer.

**Trade-off:** OSM coverage is uneven. The proximity match is heuristic and can attach the wrong tags to adjacent structures; this requires spot checks. OSM tags are not proof of exact façade geometry. A visible OSM contributors / ODbL credit was added to the field-guide panel to meet interactive-map attribution expectations.

### Decision 14 — Generate façade detail without pretending it is photogrammetry

**Change:** Added instanced window frames, glazing panels and floor bands along actual building footprint edges. Window proportions and frame treatments respond to official construction type and matched OSM material tags. Instancing reduces draw calls compared with creating an individual mesh for every window.

**Reasoning:** The initial single extrusion looked like a set of rectangular blocks. Repeated façade elements make buildings legible at street level while retaining the true footprint and recorded height.

**Trade-off:** These façade details are procedural visualizations. They do not reproduce exact window placement, balconies, entrances, rooflines or façade panels. Exact building appearance would require verified LOD2/LOD3 meshes, BIM data, photogrammetry or individually licensed 3D assets.

### Revision validation status

- JavaScript syntax check: passed with `node --check`.
- Browser rendering and real service response: not yet independently verified in this environment.
- OSM match quality: requires spot-checking against named UBC buildings.
- Keyboard focus: requires manual Chrome/Edge test.
- Visual quality: requires screenshots from the actual running site and iterative review.

### Student review — complete after testing

- **Date tested:**
- **Buildings checked against photographs / site observation:**
- **Did the UBC attribute join match the correct structures?**
- **Did the OSM match appear correct? Give examples:**
- **Did search typing work without moving the character?**
- **Which façade treatments looked convincing or inaccurate?**
- **What I changed after reviewing the AI output:**

## Revision 04 · December 14, 2026

- Reproduced the parser error in Chromium and Node. Removed the stray brace after walking animation state updates. The earlier syntax-check claim did not hold for the uploaded archive.
- After the parser fix, Chromium reported ERR_EMPTY_RESPONSE for the CDN module and fonts. Direct GeoJSON downloads succeeded from the preparation environment. This evidence does not establish a UBC service outage.
- Replaced live loading and optional OSM requests with a local snapshot and local Three.js. Joined building details before facade creation. This sacrifices automatic refresh and requires a publication rights check.
- Added a Canvas atlas as the entry point. The timeline, use groups and radius allow comparisons that were difficult from eye level. Chose 150 m as an illustrative block-scale distance. No walking-time inference is intended.
- Converted UTC timestamps, retained separate structure IDs and kept unknown dates out of early-year counts. A snapshot cannot recover demolished structures.
- Inspected Chromium screenshots and adjusted the initial camera clearance, label visibility and colour scheme. Tested the atlas, Koerner Library lookup, use switch, 1960 cutoff, 3D launch and search field. The separate single-file build also opened from disk.
- Outstanding student review includes navigation on the intended computer, place-based verification, interpretation of overlapping footprints and the final public URL.

## Revision 05 · Campus Walk, December 14, 2026

The user retained the atlas, rejected the earlier walk and asked for a peaceful tour with an in-game phone. The assistant rewrote the scene, controls, character, camera and HUD. No combat, damage or destructive actions are implemented.

1. The first draft placed the goal marker on a direct bearing. To reduce collisions with intervening structures, the assistant added local raster pathfinding. Route weights are design choices and remain unvalidated for navigation outside the game.
2. The assistant chose a six-stop passport to connect exploration with historical questions. Fast travel counts because the learning action is inspection. No personal history or real GPS coordinates are collected.
3. A comparison of terrain tiles against UBC base elevations exposed differences at building scale. The phone marks elevation as approximate. The terrain grid is smoothed for walking. The simulated clock tower is a landmark interpretation. Other facade bays use repeating generated textures.
4. Browser checks included desktop views of the walk, phone and sunset preset. An offline test selected Koerner Library, travelled to Ladner Clock Tower, collected a stamp, resumed at the learning centre and returned to the atlas. These checks do not establish the accuracy of every path or the performance of the user's computer.
5. Student review remains open. Compare a familiar stretch of Main Mall with the simulated ground and trees. Evaluate whether the stamp questions help interpret the construction timeline. Record any changes before publishing.

## Revision 06 · December 14, 2026

**Feedback and response.** The student reported that the inspection prompt stayed visible after leaving a building. The old prompt depended on the selected goal and the open card paused movement. The assistant separated the navigation target from the nearest structure, reduced the interaction range from 25 to 12 metres and made the card non-modal. Closing it automatically when the feature changes keeps a previous building's year from appearing beside a new one. The routing endpoint moved from 19 to 10 metres so that the walk can reach the new inspection area.

**Movement.** The student offered a choice between speed adjustment and a summoned bike. Four speed settings preserve the same pedestrian navigation assumptions and avoid implying that every path permits cycling. A short jump uses vertical acceleration and resets on landing. It does not bypass footprint collision.

**Evidence and abstraction.** The student requested fewer windows without altering structure shapes. The assistant reduced the repeat frequency and consulted published materials for four landmarks. The initial broad rules confused structural material with exterior finish in some cases. The revised code gives reference-based landmark choices priority, while the other buildings remain approximations. See [Data and methods](DATA_AND_METHODS.md) for evidence and limitations.

**Wayfinding.** The road layer records line geometry. The assistant chose clickable screen labels and a phone map to relate those lines to the simulated view. These signs are navigation aids. They cannot be interpreted as observations of real campus signage.

**Checks.** Chromium opened the single-file build, launched from Koerner Library, visited Ladner Clock Tower, collected a stamp, resumed the tour and returned to the atlas. A separate browser test stepped the movement code with rendering disabled. It checked that leaving the tower removed its card, jumping returned to ground, speed changed to 4 m/s, the Main Mall label opened the phone and a later inspection showed Earth Sciences Building. Neither test establishes that every building can be reached. The student should record their own observations of a familiar street and building before submission.

A rendered Chromium check also rotated the camera until the Main Mall sign appeared and clicked it. The phone reported Main Mall and a 63 m direct distance to the selected point.
