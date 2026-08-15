# Malunar Map Maker

A lightweight browser-based world editor for building and refining RPG geography. It generates a procedural landmass from region data and lets you adjust terrain, cities, rifts, factions, and alliances in real time.

## Features

- Procedural continent generation based on region weight and seed
- Editable regions, cities, rifts, powers, and political relationships
- Layer controls for biome, politics, religion, and terrain overlays
- Island regions that stay separated from the mainland by a guaranteed sea ring
- Mouse zoom and pan controls, plus fit-to-view actions
- Touch support with pinch zoom and a responsive mobile layout
- Export map as PNG and save/load world data as JSON

## Run locally

Open `index.html` in any modern browser. No installation or backend is required.

## Project structure

- `index.html` — app shell
- `css/style.css` — visual styling
- `data/world.js` — world data and region definitions
- `js/engine.js` — map generation logic
- `js/render.js` — rendering and drawing layer
- `js/ui.js` — editor interactions and controls

## Mobile

Below 900 px the side panels turn into bottom sheets opened by the **Camadas** and
**Editar** buttons. Close them by tapping outside, dragging the handle down, or
pressing Esc. Pinch to zoom, drag with one finger to pan, tap to select.

While a region is being dragged or a slider moved, the map rebuilds on a coarser
grid and returns to full quality on release. Panning and zooming never rebuild —
they reuse cached layers, so they stay smooth on modest devices. If a device still
struggles, raise **Detalhe da malha** or turn off unused layers: the political and
religious overlays only allocate memory while visible.

## Deployment

This project is fully static and can be deployed on GitHub Pages, Netlify, Vercel, or any static web host.

## Notes

The world is generated from the region graph and seed values, so changing the seed or terrain settings can create a completely new coast without breaking the underlying political layout.
