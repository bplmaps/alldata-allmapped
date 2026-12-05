// GeoJSON and Allmaps handling, ported from the Observable notebook
// "Allmaps + Geojson Overlay Maker".
import { parseAnnotation } from '@allmaps/annotation';
import { GcpTransformer } from '@allmaps/transform';

/**
 * Explode any GeoJSON into a flat FeatureCollection of Point / LineString / Polygon features.
 */
export function flattenGeo(input) {
  const out = [];
  const addGeometry = (g) => {
    if (!g) return;
    switch (g.type) {
      case 'Point':
      case 'LineString':
      case 'Polygon':
        out.push({ type: 'Feature', properties: {}, geometry: g });
        break;
      case 'MultiPoint':
        g.coordinates.forEach((c) => addGeometry({ type: 'Point', coordinates: c }));
        break;
      case 'MultiLineString':
        g.coordinates.forEach((c) => addGeometry({ type: 'LineString', coordinates: c }));
        break;
      case 'MultiPolygon':
        g.coordinates.forEach((c) => addGeometry({ type: 'Polygon', coordinates: c }));
        break;
      case 'GeometryCollection':
        g.geometries.forEach(addGeometry);
        break;
      default:
        throw new Error(`Unsupported geometry type: ${g.type}`);
    }
  };
  const walk = (o) => {
    if (o.type === 'FeatureCollection') o.features.forEach(walk);
    else if (o.type === 'Feature') addGeometry(o.geometry);
    else addGeometry(o);
  };
  walk(input);
  return { type: 'FeatureCollection', features: out };
}

/**
 * Fetch an Allmaps annotation and build its transformer.
 * Returns { map, transformer }; throws on errors.
 */
export async function loadMap(annotationUrl) {
  const response = await fetch(annotationUrl);
  if (!response.ok) {
    throw new Error(`Annotation request failed: ${response.status} ${response.statusText}`);
  }
  const maps = parseAnnotation(await response.json());
  if (!maps.length) throw new Error('No georeferenced maps found in that annotation.');
  const map = maps[0];
  return { map, transformer: GcpTransformer.fromGeoreferencedMap(map) };
}

/**
 * Transform every feature of one GeoJSON layer into the map's pixel space.
 * Each feature is transformed on its own so one bad shape doesn't sink the layer.
 * Returns { svg (inner SVG markup), features, skipped }; throws if nothing worked.
 */
export function transformLayer(transformer, geojson) {
  const collection = flattenGeo(geojson);
  if (!collection.features.length) throw new Error('No geometries found in the GeoJSON.');
  const parts = [];
  const skipped = [];
  collection.features.forEach((f, i) => {
    try {
      const s = GcpTransformer.transformGeojsonFeatureCollectionToSvgString(transformer, {
        type: 'FeatureCollection',
        features: [f],
      });
      parts.push(s.replace(/^<svg[^>]*>|<\/svg>\s*$/g, ''));
    } catch (e) {
      skipped.push(`feature ${i} (${f.geometry.type}): ${e.message}`);
    }
  });
  if (!parts.length) throw new Error('No features could be transformed. ' + skipped.join('; '));
  return { svg: parts.join('\n'), features: parts.length, skipped };
}
