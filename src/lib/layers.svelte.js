// Layer state: every sample and uploaded layer, which of them are on the map
// (the "stack", in drawing order), and their loading, caching and styling.
import { untrack } from 'svelte';
import { transformLayer } from './geo.js';
import { LAYER_PALETTE, DEFAULT_STROKE_WIDTH } from './render.js';

/**
 * @typedef {object} Layer
 * @property {string} id
 * @property {string} name
 * @property {string} description
 * @property {'sample' | 'upload'} kind
 * @property {boolean} enabled   visible on the map (when in the stack)
 * @property {string} color
 * @property {number} width      stroke width in map pixels
 * @property {'idle' | 'loading' | 'ok' | 'error'} status
 * @property {number} features
 * @property {string[]} skipped
 * @property {string | null} error
 */

export class LayerStore {
  /** @type {Layer[]} Every layer, samples and uploads, in the order added. */
  library = $state([]);
  /** @type {string[]} Ids of the layers on the map; the first is drawn on top. */
  stack = $state([]);
  samplesStatus = $state('loading'); // 'loading' | 'ready' | 'missing'

  /** Layers on the map, top first. */
  stackLayers = $derived(
    this.stack.map((id) => this.library.find((l) => l.id === id)).filter(Boolean),
  );
  /** Layers on the map that are switched on. */
  visibleLayers = $derived(this.stackLayers.filter((l) => l.enabled));
  /** Visible layers that have been transformed for the current map. */
  readyLayers = $derived(this.visibleLayers.filter((l) => l.status === 'ok'));
  busy = $derived(this.visibleLayers.some((l) => l.status === 'loading' || l.status === 'idle'));
  totalShapes = $derived(this.readyLayers.reduce((n, l) => n + l.features, 0));

  #retryTick = $state(0);
  #nextId = 0;
  #colorIndex = 0;
  // Large data stays out of reactive state.
  #sources = new Map(); // id -> { url } | { file }
  #geojson = new Map(); // id -> Promise<GeoJSON>
  #results = new Map(); // `${mapUrl}|${id}` -> { svg, features, skipped }
  #mapInfo = null;

  // ---- Adding and removing ---------------------------------------------------

  #add({ name, description = '', kind, source, enabled, onMap = true }) {
    const id = `${kind}-${this.#nextId++}`;
    this.#sources.set(id, source);
    this.library.push({
      id,
      name,
      description,
      kind,
      enabled,
      color: LAYER_PALETTE[this.#colorIndex++ % LAYER_PALETTE.length],
      width: DEFAULT_STROKE_WIDTH,
      status: 'idle',
      features: 0,
      skipped: [],
      error: null,
    });
    if (onMap) this.stack.push(id);
  }

  /** Load the sample list (`samples.json`) from `dir` and add each sample. */
  async loadSamples(dir) {
    try {
      const res = await fetch(`${dir}samples.json`);
      if (!res.ok) throw new Error(res.statusText);
      const samples = await res.json();
      const base = new URL(dir, location.href);
      for (const sample of samples) {
        this.#add({
          name: sample.name,
          description: sample.description,
          kind: 'sample',
          source: { url: new URL(sample.file, base).href },
          enabled: true,
          onMap: !!sample.enabled,
        });
      }
      this.samplesStatus = 'ready';
    } catch {
      this.samplesStatus = 'missing';
    }
  }

  /** Add uploaded GeoJSON files as new layers at the bottom of the map. */
  addFiles(files) {
    for (const file of files) {
      this.#add({
        name: file.name.replace(/\.(geo)?json$/i, ''),
        description: file.name,
        kind: 'upload',
        source: { file },
        enabled: true,
      });
    }
  }

  isOnMap = (id) => this.stack.includes(id);

  /** Take a layer off the map. It stays in the Samples / Your files lists. */
  removeFromMap(id) {
    const i = this.stack.indexOf(id);
    if (i >= 0) this.stack.splice(i, 1);
  }

  /** Put a layer back on the map, at the bottom, switched on. */
  addToMap(id) {
    if (this.isOnMap(id)) return;
    this.stack.push(id);
    this.#layer(id).enabled = true;
  }

  /** Delete an uploaded layer entirely. */
  deleteUpload(id) {
    this.removeFromMap(id);
    const i = this.library.findIndex((l) => l.id === id);
    if (i >= 0) this.library.splice(i, 1);
    this.#sources.delete(id);
    this.#geojson.delete(id);
    for (const key of this.#results.keys()) if (key.endsWith(`|${id}`)) this.#results.delete(key);
  }

  // ---- Order and style -------------------------------------------------------

  /** Move a map layer from stack position `from` to insertion point `to` (0..length). */
  move(from, to) {
    if (to > from) to -= 1;
    if (to === from || from < 0 || to < 0 || to >= this.stack.length) return;
    const [id] = this.stack.splice(from, 1);
    this.stack.splice(to, 0, id);
  }

  setEnabled(id, enabled) {
    this.#layer(id).enabled = enabled;
  }

  setColor(id, color) {
    this.#layer(id).color = color;
  }

  setWidth(id, width) {
    this.#layer(id).width = Number(width);
  }

  retry(id) {
    this.#geojson.delete(id);
    this.#layer(id).status = 'idle';
    this.#retryTick++;
  }

  #layer(id) {
    return this.library.find((l) => l.id === id);
  }

  // ---- Loading and transforming --------------------------------------------

  /**
   * Transform every visible map layer for `mapInfo`, once per map (results are
   * cached). Call from an effect: it re-runs when the map, the stack or
   * visibility changes.
   */
  sync(mapInfo) {
    this.#retryTick;
    const wanted = this.visibleLayers.map((l) => l.id);
    untrack(() => {
      this.#mapInfo = mapInfo;
      for (const layer of this.library) {
        const cached = mapInfo && this.#results.get(`${mapInfo.url}|${layer.id}`);
        if (cached) {
          Object.assign(layer, { status: 'ok', features: cached.features, skipped: cached.skipped, error: null });
        } else if (layer.status === 'ok') {
          layer.status = 'idle'; // the map changed
        }
      }
      if (!mapInfo) return;
      for (const id of wanted) {
        const layer = this.#layer(id);
        if (!layer || layer.status !== 'idle') continue;
        layer.status = 'loading';
        const key = `${mapInfo.url}|${id}`;
        this.#loadGeojson(id)
          .then((geojson) => {
            const result = transformLayer(mapInfo.transformer, geojson);
            this.#results.set(key, result);
            this.#update(id, mapInfo, {
              status: 'ok',
              features: result.features,
              skipped: result.skipped,
              error: null,
            });
          })
          .catch((e) => this.#update(id, mapInfo, { status: 'error', error: e.message ?? String(e) }));
      }
    });
  }

  /** The overlay to draw for `mapInfo`: ready layers, top first. */
  overlayFor(mapInfo) {
    if (!mapInfo) return null;
    // Only layers already transformed for this map: just after the map changes,
    // layers can still be marked ready from the previous map until sync() runs.
    const layers = this.readyLayers
      .map((l) => ({ l, result: this.#results.get(`${mapInfo.url}|${l.id}`) }))
      .filter(({ result }) => result)
      .map(({ l, result }) => ({ name: l.name, color: l.color, width: l.width, svg: result.svg }));
    return layers.length ? { map: mapInfo.map, layers } : null;
  }

  // Apply an async result only if the layer still exists and the map hasn't changed.
  #update(id, mapInfo, fields) {
    if (this.#mapInfo !== mapInfo) return;
    const layer = this.#layer(id);
    if (layer) Object.assign(layer, fields);
  }

  #loadGeojson(id) {
    if (!this.#geojson.has(id)) {
      const src = this.#sources.get(id);
      const p = (async () => {
        if (src.file) return JSON.parse(await src.file.text());
        const res = await fetch(src.url);
        if (!res.ok) throw new Error(`Could not load sample: ${res.status} ${res.statusText}`);
        return res.json();
      })();
      p.catch(() => this.#geojson.delete(id));
      this.#geojson.set(id, p);
    }
    return this.#geojson.get(id);
  }
}
