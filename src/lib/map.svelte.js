// The georeferenced map: loads an Allmaps annotation and keeps its transformer.
import { loadMap } from './geo.js';

export class MapStore {
  /** { map, transformer, url } once loaded, otherwise null. */
  info = $state.raw(null);
  error = $state(null);
  busy = $state(false);

  #run = 0;

  /** Load the annotation at `url`. Results of superseded loads are ignored. */
  async load(url) {
    const run = ++this.#run;
    this.busy = true;
    try {
      const info = await loadMap(url);
      if (run !== this.#run) return;
      this.info = { ...info, url };
      this.error = null;
    } catch (e) {
      if (run !== this.#run) return;
      this.info = null;
      this.error = e.message ?? String(e);
    } finally {
      if (run === this.#run) this.busy = false;
    }
  }
}
