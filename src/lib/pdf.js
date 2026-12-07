// PDF export: a two-page overlay + map layout (with optional alignment marks)
// or a single combined page.
import { loadBackground, backgroundUrl, styledSvgElement } from './render.js';

/** Margin added around the map when alignment marks are on: 0.5 in, in PDF points. */
const MARK_MARGIN = 36;

/**
 * Draw alignment marks around a map placed at (m, m) with size pw x ph:
 * crop marks extending each map edge into the margin, and a registration
 * target (circle and crosshair) diagonally outside each corner.
 */
function drawAlignmentMarks(doc, m, pw, ph) {
  const gap = 6; // keep crop marks clear of the map edge
  const r = 6; // target radius
  // Set every stroke property explicitly: svg2pdf can leave round caps/joins
  // behind, which would make the marks differ between pages.
  doc.setDrawColor(0);
  doc.setLineWidth(0.5);
  doc.setLineCap('butt');
  doc.setLineJoin('miter');
  doc.setLineDashPattern([], 0);
  const corners = [
    [m, m, -1, -1],
    [m + pw, m, 1, -1],
    [m, m + ph, -1, 1],
    [m + pw, m + ph, 1, 1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    // Crop marks: extensions of the horizontal and vertical edges.
    doc.line(cx + dx * gap, cy, cx + dx * (m - 4), cy);
    doc.line(cx, cy + dy * gap, cx, cy + dy * (m - 4));
    // Registration target in the margin, outside the corner.
    const tx = cx + (dx * m) / 2;
    const ty = cy + (dy * m) / 2;
    doc.circle(tx, ty, r, 'S');
    doc.line(tx - r * 1.6, ty, tx + r * 1.6, ty);
    doc.line(tx, ty - r * 1.6, tx, ty + r * 1.6);
  }
}

/** Draw the styled overlay as vector paths at (x, y) with size pw x ph. */
async function drawVectorOverlay(doc, svg2pdf, overlay, style, x, y, pw, ph) {
  // svg2pdf needs the element in the document to read styles.
  const el = styledSvgElement(overlay, style, pw, ph);
  const holder = document.createElement('div');
  holder.style.cssText = 'position:absolute;left:-99999px;top:0;';
  holder.appendChild(el);
  document.body.appendChild(holder);
  try {
    await svg2pdf(el, doc, { x, y, width: pw, height: ph });
  } finally {
    holder.remove();
  }
}

/** Re-encode the map image as JPEG to keep the PDF small. */
function mapImageJpeg(background) {
  const cv = document.createElement('canvas');
  cv.width = background.naturalWidth;
  cv.height = background.naturalHeight;
  cv.getContext('2d').drawImage(background, 0, 0);
  return cv.toDataURL('image/jpeg', 0.92);
}

/**
 * Build a PDF and download it. Two layouts:
 *   'two-page' (default): the geodata as vector paths on transparent overlay
 *     page(s), then the map image on the last page. All pages share the same size
 *     and placement, so they register exactly when layered or printed.
 *     - `separateLayers`: one overlay page per layer, top layer first (the order
 *       of `overlay.layers`); otherwise all layers share one overlay page.
 *     - `alignmentMarks`: adds a margin with crop marks and registration targets
 *       at the corners of every page.
 *     Each page gets a bookmark naming its layer(s), and the document's Subject
 *     lists the pages.
 *   'combined': one page with the map image and the vector overlay on top.
 * `pageWidthIn` is the map's printed width in inches; its height follows the map.
 * `overlay.layers` holds only the visible layers, so hidden layers get no page.
 */
export async function downloadPdf(
  overlay,
  style,
  {
    layout = 'two-page',
    pageWidthIn = 11,
    alignmentMarks = false,
    separateLayers = false,
    filename,
  } = {},
) {
  // Load the PDF libraries only when needed, keeping the initial page light.
  const [{ jsPDF }, { svg2pdf }, background] = await Promise.all([
    import('jspdf'),
    import('svg2pdf.js'),
    loadBackground(backgroundUrl(overlay.map)),
  ]);

  const { width: w, height: h } = overlay.map.resource;
  const pw = pageWidthIn * 72; // map size in PDF points
  const ph = (pw * h) / w;
  const marks = layout === 'two-page' && alignmentMarks;
  const m = marks ? MARK_MARGIN : 0;
  const pageW = pw + 2 * m;
  const pageH = ph + 2 * m;
  const orientation = pageW > pageH ? 'landscape' : 'portrait';
  const doc = new jsPDF({ unit: 'pt', format: [pageW, pageH], orientation });
  const jpeg = mapImageJpeg(background);

  if (layout === 'combined') {
    doc.setProperties({ title: 'GeoJSON on map' });
    doc.addImage(jpeg, 'JPEG', 0, 0, pw, ph);
    await drawVectorOverlay(doc, svg2pdf, overlay, style, 0, 0, pw, ph);
    doc.save(filename ?? 'geojson-on-map.pdf');
    return;
  }

// One overlay page per layer, or a single page with all of them.
  const pages = separateLayers
    ? overlay.layers.map((layer) => ({ title: layer.name, overlay: { ...overlay, layers: [layer] } }))
    : [{ title: overlay.layers.map((l) => l.name).join(', '), overlay }];
  const titles = [...pages.map((p) => p.title), 'Map'];

  doc.setProperties({
    title: 'GeoJSON overlay',
    subject: titles.map((t, i) => `Page ${i + 1}: ${t}`).join('. ') + '.',
  });

  // Overlay pages: vector geodata on transparent pages.
  for (const [i, page] of pages.entries()) {
    if (i > 0) doc.addPage([pageW, pageH], orientation);
    await drawVectorOverlay(doc, svg2pdf, page.overlay, style, m, m, pw, ph);
    if (marks) drawAlignmentMarks(doc, m, pw, ph);
  }

  // Last page: the map image, in the same position.
  doc.addPage([pageW, pageH], orientation);
  doc.addImage(jpeg, 'JPEG', m, m, pw, ph);
  if (marks) drawAlignmentMarks(doc, m, pw, ph);

  // A bookmark per page, and open with the bookmarks panel showing.
  titles.forEach((title, i) => doc.outline.add(null, title, { pageNumber: i + 1 }));
  doc.setDisplayMode('fullpage', 'single', 'UseOutlines');

  doc.save(filename ?? (separateLayers ? 'geojson-overlay-by-layer.pdf' : 'geojson-overlay-2-page.pdf'));
}
