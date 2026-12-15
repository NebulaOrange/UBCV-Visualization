# Revision 04 · Reading the atlas

North is up. The scale bar measures ground distances. Roofs shift upward by 0.57 times mapped height, capped at 65 screen pixels. This is a perspective cue. The dashed radius uses unshifted footprint bounding-box centres, including other parts of the same building. It measures straight-line proximity and ignores barriers.

Warm to cool colours distinguish five unequal construction eras. The histogram retains construction colours in both modes. Building use combines academic and research, groups both housing classes, separates athletics and services and pools remaining known uses. Grey marks missing classifications. Faded footprints retain the context of later development. White surfaces indicate pedestrian or concrete areas, grey indicates vehicle surfaces and the pale green background is neutral unmapped space.

## Earlier design notes (historical)

# Cartographic Design Notes

## Design intent

The website is designed as a walkable campus exploration environment. The 3D scene is the primary map canvas; controls and geographic information should support exploration without covering the campus or turning the interface into a dashboard.

## Visual hierarchy

1. **Campus environment:** full-screen scene, continuous ground texture, natural lighting, atmospheric depth and building massing.
2. **Player perspective:** a human-scale third-person avatar, with first-person mode available for closer inspection.
3. **Geographic cues:** building labels appear only near the player; pedestrian surfaces provide context; destination markers guide attention.
4. **Information:** a translucent field-guide panel contains building search, layer visibility, and selected-building attributes.
5. **Controls:** a compact HUD communicates movement and interaction keys.

## Building representation

- Footprints and recorded heights are taken from UBC Campus & Community Planning's structure layer.
- Official building attributes and OSM tags inform façade style and floor/window proportions.
- Instanced façade elements provide windows, frames and floor bands while limiting draw calls.
- Material colours are restrained and distinguish broad building forms without turning the scene into a categorical thematic map.
- The models are not exact photogrammetric reconstructions. Generated façade detail is labelled as procedural in the methods documentation.

## Interaction design

- Pointer lock is the explicit game state: movement and gameplay shortcuts are active only while the 3D world is captured.
- Text inputs and select controls are excluded from game keyboard handling.
- Clicking into a text-entry field clears held movement keys and exits pointer lock.
- Building search and destination selection remain available while paused.
- Escape releases the mouse and returns control to the page.

## Cartographic questions

The experience should help users notice how the campus is structured at human scale: how tall buildings relate to pedestrian space, how construction types vary, and how academic/residential uses are distributed. The building information panel links the visual representation back to the underlying geographic attributes.

## Remaining design review

- Check façade repetition and avoid a uniform window-grid appearance on buildings with different construction types.
- Check whether labels are legible without obstructing the scene.
- Check player scale against known building heights and door dimensions.
- Check visual performance with shadows and instanced façades enabled.
- Capture real browser screenshots and refine the interface based on observed results.

## Revision 05 · Tour and phone

The 3D camera follows the traveller while both inset maps keep north up. A blue arrow encodes camera heading independently of movement. Gold symbols connect the goal, the local guide and the street-level scene. The phone pauses walking to let readers query a place without losing their current position. Switching between afternoon and sunset changes illumination only. The six stamps draw attention to construction dates, heights, land use and the visibility of landmarks. Camera placement, light direction, glazing and tree crowns are artistic choices.

## Revision 06 · Local context during movement

The mission panel answers “Where am I going?” The inspection button answers “What am I standing beside?” Giving these questions separate controls lets the user investigate a structure without losing the route. The 12 m threshold uses the wall instead of the centre so a large footprint remains inspectable from its perimeter.

The nearest road stays visible at the top of the scene. Up to two green signs identify nearby lines ahead. Screen bounds, spacing and approximate building obstruction checks limit clutter. Clicking a sign locates the corresponding point on the north-up phone map. Zooming out suppresses dense street labels. The repeated windows were reduced to keep the upper floors from visually overpowering the signs and the gold walking guide.
