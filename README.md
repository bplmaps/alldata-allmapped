# Allmaps + GeoJSON Overlay Maker

This is an app that draws GeoJSON shapes onto a georeferenced map using its [Allmaps](https://allmaps.org/) annotation and exports the result based on user selection. 

## Setup

```bash
npm install
npm run dev      # local development server
npm run build    # static site in dist/
```

## Sample layers

Sample layers are listed in `public/samples/samples.json`, and their files go in `public/samples/`.
Copy `shoreline_1630.geojson` there for the default layer, Boston's 1630 shoreline. To add a sample, drop the
file in that folder and add an entry:

```json
{
  "name": "Rail lines, 1900",
  "description": "Historic railroad routes",
  "file": "rail-1900.geojson",
  "enabled": false
}
```

`enabled: true` turns the layer on when the app opens. Users can also add their own GeoJSON files,
one or several at a time.

## The Layers panel

- **All** lists the layers on the map, from top (drawn above everything) to bottom (drawn
  first). Here you can:
  - switch a layer's visibility with its checkbox;
  - click its color square to pick a preset color (`#E67C9B`, `#EF9B34`, `#D04F2B`, `#6EA845`,
    `#306E7E`) or a custom one, and set its stroke width (1–200 map pixels);
  - drag its handle to reorder, or focus the handle and use the arrow keys (Home and End jump to
    the top or bottom);
  - click the trash can to take it off the map.
- **Samples** and **Your files** list every sample and upload, including ones taken off the
  map, which have an **Add to map** button (they return at the bottom, switched on, with their
  style kept). On **Your files**, the ✕ deletes an upload from the app entirely.

New layers take the preset colors in order, with a 40 px stroke. The presets are
`LAYER_PALETTE` in `src/lib/render.js`.