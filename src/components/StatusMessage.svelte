<!-- The banner above the map: loading, errors, or how much was drawn. -->
<script>
  /**
   * @type {{
   *   mapStore: import('../lib/map.svelte.js').MapStore,
   *   store: import('../lib/layers.svelte.js').LayerStore,
   * }}
   */
  let { mapStore, store } = $props();
</script>

{#if mapStore.error}
  <div class="notification is-danger is-light"><strong>Error:</strong> {mapStore.error}</div>
{:else if !mapStore.info}
  <div class="notification is-light">Loading map…</div>
{:else if !store.visibleLayers.length}
  <div class="notification is-info is-light">
    Turn on a layer, or add your own GeoJSON file, to draw it on the map.
  </div>
{:else if !store.readyLayers.length && store.busy}
  <div class="notification is-light">Loading layers…</div>
{:else if !store.readyLayers.length}
  <div class="notification is-danger is-light">
    None of the selected layers could be drawn. See the errors in the Layers panel.
  </div>
{:else}
  <div class="notification is-success is-light">
    OK: {store.totalShapes} shape(s) from {store.readyLayers.length}
    layer{store.readyLayers.length === 1 ? '' : 's'}.
    {#if store.busy}Still loading other layers…{/if}
  </div>
{/if}
