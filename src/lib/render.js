// Drawing the overlay: styling, canvas rendering and PNG export.

/** Width in pixels of the exported image; height follows the map's aspect ratio. */
export const CANVAS_WIDTH = 3000;

/** Preset layer colors; new layers take them in order. */
export const LAYER_PALETTE = ['#e67c9b', '#ef9b34', '#d04f2b', '#6ea845', '#306e7e'];

/** Stroke width, in map pixels, for new layers (the notebook's default). */
export const DEFAULT_STROKE_WIDTH = 40;

export function loadImage(src, cors) {
  return new Promise((resolve, reject) => {
    const im = new Image();
    if (cors) im.crossOrigin = 'anonymous';
    im.onload = () => resolve(im);
    im.onerror = () => reject(new Error('Could not load image: ' + src.slice(0, 90)));
    im.src = src;
  });
}

// The IIIF background is the slow part, so keep loaded images around; changing
// the stroke color or width then only redraws the vector layer.
const backgroundCache = new Map();
export function loadBackground(src) {
  if (!backgroundCache.has(src)) {
    const p = loadImage(src, true);
    p.catch(() => backgroundCache.delete(src));
    backgroundCache.set(src, p);
  }
  return backgroundCache.get(src);
}

/** Canvas size for a given map, matching the notebook's 3000 px wide export. */
export function canvasSize(map) {
  const { width: w, height: h } = map.resource;
  return { width: CANVAS_WIDTH, height: Math.round((CANVAS_WIDTH * h) / w) };
}

/**
 * Build the overlay as a styled <svg> element in the map's pixel space, scaled to
 * the given output size. Shared by the PNG and PDF exports so they look the same.
 *
 * `overlay` is { map, layers: [{ color, width, svg }] }, listed top layer first.
 * A layer without its own `width` uses `lineWidth`.
 */
export function styledSvgElement(overlay, { lineWidth = DEFAULT_STROKE_WIDTH } = {}, outWidth, outHeight) {
  const { width: w, height: h } = overlay.map.resource;
  // Draw bottom layer first so the first layer in the list ends up on top.
  const groups = [...overlay.layers].reverse().map((l) => `<g>${l.svg}</g>`);
  const markup = `<svg xmlns="http://www.w3.org/2000/svg">${groups.join('\n')}</svg>`;
  const el = new DOMParser().parseFromString(markup, 'image/svg+xml').documentElement;
  el.setAttribute('viewBox', `0 0 ${w} ${h}`);
  el.setAttribute('width', outWidth);
  el.setAttribute('height', outHeight);
  [...overlay.layers].reverse().forEach(({ color, width = lineWidth }, i) => {
    el.children[i].querySelectorAll('polyline, polygon, circle').forEach((p) => {
      p.setAttribute('fill', p.tagName === 'polyline' ? 'none' : color);
      p.setAttribute('fill-opacity', p.tagName === 'circle' ? 1 : 0.3);
      p.setAttribute('stroke', color);
      p.setAttribute('stroke-width', width);
      p.setAttribute('stroke-linejoin', 'round');
      p.setAttribute('stroke-linecap', 'round');
      if (p.tagName === 'circle') p.setAttribute('r', width * 1.5);
    });
  });
  return el;
}

/** IIIF URL for the map image at the export width. */
export function backgroundUrl(map) {
  return `${map.resource.id}/full/${CANVAS_WIDTH},/0/default.jpg`;
}

/**
 * Draw the (optional) IIIF background and the styled vector overlay onto a canvas.
 */
export async function renderOverlay(canvas, overlay, { lineWidth, includeImage }) {
  const { width: cw, height: ch } = canvasSize(overlay.map);
  const el = styledSvgElement(overlay, { lineWidth }, cw, ch);

  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(el)], { type: 'image/svg+xml' }),
  );
  try {
    // Load everything first so the canvas is never left half drawn.
    const [background, vectors] = await Promise.all([
      includeImage ? loadBackground(backgroundUrl(overlay.map)) : null,
      loadImage(url),
    ]);
    canvas.width = cw;
    canvas.height = ch;
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, cw, ch);
    if (background) g.drawImage(background, 0, 0, cw, ch);
    g.drawImage(vectors, 0, 0, cw, ch);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Save the canvas as a PNG file. */
export function downloadPng(canvas, filename = 'geojson-on-map.png') {
  canvas.toBlob((blob) => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }, 'image/png');
}
