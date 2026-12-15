# Data and methods · v0.6

UBC Campus + Community Planning, ArcGIS feature services, retrieved December 14, 2026.

| Source | Records retrieved | Application |
| --- | ---: | --- |
| [Time slider structures](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/Timeslider_UBC_Buildings_WFL1/FeatureServer/0) | 754 | Polygon parts, names, codes, neighbourhood, height, identifier and construction date |
| [Building details](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/ubcv_basemap_sitelabel/FeatureServer/23) | 427 | Primary use, construction type, floor count and green status |
| [Hard landscape](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/UBC_Hard_Landscape/FeatureServer/12) | 866 | Surface context including 568 pedestrian and 77 concrete features used in 3D |

Each layer was queried at /query with where=1%3D1&outFields=*&outSR=4326&f=geojson. Coordinates were rounded to seven decimal places. The stored arrays retain selected fields and omit editor metadata. YEAR_BL was converted from milliseconds since the Unix epoch to a UTC calendar year. Dated records range from 1911 to 2023. The five missing dates stay null.

BLDG_UID joins building details to structures. 735 structures received supplemental attributes. VBST_UID identifies the individual part passed to the walk. Different source vintages and overlapping parts can complicate interpretation. No OSM enrichment is active in this release.

The atlas converts longitude and latitude differences to metres near 49.266° N using 72,650 and 111,320 metres per degree respectively. Both views use the same horizontal origin and scale. The walk reads recorded heights above 1 m and uses a 9 m fallback. Roofs, facade bays, clock details and materials are stylized.

The ArcGIS item licence fields inspected during preparation were blank. Credit is retained. Verify redistribution terms before publishing the extracts publicly.

## Tour geography

The 3D scene uses all 866 hard-landscape features, including roads, pedestrian surfaces, driveways, concrete and parking. Terrain tiles are textured in local metres. Surface polygons retain holes. The same geometry is used for the phone.

- [UBC Vancouver trees](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/ubcv_trees/FeatureServer/0) provided 6,452 distinct feature IDs. The extract includes location, a conifer flag inferred from common names, height and crown width. The renderer uses plausible dimensions when values are missing or outside its usable range. Coverage is concentrated in the academic core.
- [UBC Vancouver soft landscape](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/ubcv_landscape_soft/FeatureServer/0) supplied 3,785 records. After separating polygon parts, simplifying at 0.32 m and discarding parts under 3 square metres, 3,599 polygons represent lawns, planting beds and other vegetated areas. Both layers were paged in batches of 2,000 ordered by ID and retrieved December 14, 2026.
- [Mapzen Terrain Tiles on AWS](https://registry.opendata.aws/terrain-tiles/) provided the Terrarium grid at zoom 14, x 2581–2583 and y 5607–5610. Decoded elevation in metres equals 256R + G + B/256 − 32768. The local 10 m grid was bilinearly sampled, smoothed with a Gaussian kernel of standard deviation 13 m, then stored as decimetres. Terrain follows broad slopes. It cannot resolve kerbs or individual stairs. Sampled elevations at structure locations differed from UBC base elevations by a median of about +3.1 m before smoothing. No vertical adjustment was applied.

Canada terrain data contains information licensed under the [Open Government Licence – Canada](https://open.canada.ca/en/open-government-licence-canada). Global GMTED2010 and SRTM terrain data courtesy of the U.S. Geological Survey. See [terrain attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).

## Walking guidance

Within 700 m, the game rasterizes a local one-metre grid and uses an A* search toward a point within 10 m of the destination footprint. Costs per cell are 1 for pedestrian and concrete surfaces, 3 for lawns, 4 for other ground, 6 for vehicle surfaces and 10 for planting areas. Building interiors and an edge margin are excluded. The guide refreshes after approximately 9 m of movement. It ignores grade, access rules, traffic, temporary barriers and tree trunks. At longer ranges or where search fails, direction and direct distance remain available. The phone is internal to the simulation and reads no device location.

## Road names and inspection distance · revision 06

The [UBC Campus + Community Planning Road Names layer, service 51](https://services2.arcgis.com/NlsizNmbMFiinWw4/ArcGIS/rest/services/ubcv_basemap_sitelabel/FeatureServer/51) returned 220 features on December 14, 2026. The preparation step retained ROADNAME or, when missing, NAME. It skipped unnamed records and the ambiguous short label Vanier. Splitting multipart lines produced 214 polylines with 99 distinct labels in land.json. Coordinates use the same local east and south axes as the buildings.

The road readout finds the nearest point along all labelled line segments. Beyond eight metres, the interface adds “Near” to distinguish proximity from being on a street. The illustrated sign locations are generated at intervals along the source lines. The source gives the alignment and name, not the physical location of a sign. Road names can include walkways as well as vehicle streets.

Inspection uses the shortest horizontal distance from the player to a footprint edge. The 12 m threshold is a gameplay setting. Overlapping parts can have similar distances, so the tour destination wins ties within half a metre if it is also in range. Crossing out of range or changing the nearest feature closes the existing card. A new inspection requires an explicit keypress or click so passing a building does not collect a stamp.

## Architectural references and texture choices

The footprint and height inputs remain unchanged. The facade generator now draws two bays per 7.5 m repeat, down from three per 6.5 m. Short walls round to the nearest whole bay with a minimum of one. Recorded maximum floor counts limit repeated rows when available. Structural material in the UBC inventory can describe the supporting frame, so it cannot establish exterior finish on its own.

| Building | Reference and design interpretation |
| --- | --- |
| Irving K. Barber Learning Centre | [UBC Board of Governors facilities report, p. 19](https://bog3.sites.olt.ubc.ca/files/2020/05/5_2020.06_Student-Financial-Support-Annual-Report.pdf#page=19) shows the stone entrance. The texture uses light masonry and pale window surrounds, generalizing the historic finish across different parts of the complex. |
| Walter C. Koerner Library | [UBC Library design description](https://koerner.library.ubc.ca/koerner-library/about-walter-c-koerner-library/) describes screened glazing on the front and stucco on the back. The simplified texture emphasizes the broad glazed face. The rear and front are not separately modelled. |
| AMS Nest | [Bird Construction project photographs](https://www.bird.ca/project-experience/project/the-ams-student-nest-at-university-of-british-columbia/) informed the glazing and red trim. Warm vertical details suggest timber. Their spacing is illustrative. |
| Earth Sciences Building | The [Pacific Museum of Earth](https://pme.ubc.ca/exhibits/outdoor-rock-slabs/) describes 21 outdoor stone slabs. Varied panel colours suggest this collection. The texture repeats across the building and does not locate individual specimens. |

All textures are generated with canvas drawing commands. Photos were consulted as references. No photographic textures are embedded. The remaining buildings use generalized styles. No field survey was conducted.
