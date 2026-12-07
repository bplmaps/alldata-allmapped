<!--
  The Layers panel. The All tab lists the layers on the map, top to bottom, and
  is where they are reordered, styled and removed. The Samples and Your files
  tabs list every sample and upload, including ones taken off the map.
-->
<script>
  import LayerRow from './LayerRow.svelte';
  import { sortable } from '../lib/sortable.js';

  /** @type {{ store: import('../lib/layers.svelte.js').LayerStore }} */
  let { store } = $props();

  let tab = $state('all'); // 'all' | 'sample' | 'upload'
  let editingId = $state(null);

  let tabLayers = $derived(tab === 'all' ? [] : store.library.filter((l) => l.kind === tab));
  let reorderable = $derived(store.stackLayers.length > 1);

  function addFiles(event) {
    store.addFiles(event.currentTarget.files);
    event.currentTarget.value = ''; // allow adding the same file again
  }

  const tabs = [
    { id: 'all', label: 'All' },
    { id: 'sample', label: 'Samples' },
    { id: 'upload', label: 'Your files' },
  ];
</script>

<nav class="panel layers">
  <p class="panel-heading"><span class="tag is-rounded is-white is-medium">2</span> Layers</p>
  <p class="panel-tabs">
    {#each tabs as t}
      <a
        href={`#${t.id}`}
        class:is-active={tab === t.id}
        onclick={(e) => {
          e.preventDefault();
          tab = t.id;
        }}>{t.label}</a
      >
    {/each}
  </p>

  {#if tab === 'all'}
    {#if store.stackLayers.length}
      <div class="layer-list scrollable-list" use:sortable={{ enabled: reorderable, onMove: (from, to) => store.move(from, to) }}>
        {#each store.stackLayers as layer, i (layer.id)}
          <LayerRow
            {layer}
            {store}
            mode="map"
            position={i + 1}
            count={store.stackLayers.length}
            {reorderable}
            editing={editingId === layer.id}
            onToggleEdit={() => (editingId = editingId === layer.id ? null : layer.id)}
          />
        {/each}
      </div>
    {:else}
      <div class="panel-block empty">
        {#if store.samplesStatus === 'loading'}
          Loading samples…
        {:else if store.library.length}
          No layers on the map. Add one from the Samples or Your files tab, or add a GeoJSON file below.
        {:else}
          No layers yet. Add a GeoJSON file below.
        {/if}
      </div>
    {/if}
  {:else}
    <div class="scrollable-list">
      {#each tabLayers as layer (layer.id)}
        <LayerRow {layer} {store} mode="library" />
      {:else}
      <div class="panel-block empty">
        {#if tab === 'upload'}
          No files added yet.
        {:else if store.samplesStatus === 'loading'}
          Loading samples…
        {:else}
          No sample layers found (public/samples/samples.json).
        {/if}
      </div>
      {/each}
    </div>
  {/if}

  <div class="panel-block">
    <div class="file is-small is-fullwidth">
      <label class="file-label">
        <input class="file-input" type="file" accept=".geojson,.json" multiple onchange={addFiles} />
        <span class="file-cta">
          <span class="file-label">+ Add your own GeoJSON…</span>
        </span>
      </label>
    </div>
  </div>
</nav>

<style>
  .scrollable-list {
    max-height: 300px; /* or any fixed/viewport height like 60vh */
    overflow-y: auto;
  }
  .stack-label {
    font-size: 0.75rem;
    color: #7a7a7a;
    background: #fafafa;
    padding-top: 0.3rem;
    padding-bottom: 0.3rem;
  }
  .empty {
    font-size: 0.8rem;
    color: #7a7a7a;
  }
  /* Classes set by the sortable action while dragging. */
  .layer-list:global(.is-dragging) {
    cursor: grabbing;
    user-select: none;
  }
  .layer-list :global(.is-dragged) {
    opacity: 0.45;
    background: #f5f5f5;
  }
  .layer-list :global(.drop-before) {
    box-shadow: inset 0 3px 0 #485fc7;
  }
  .layer-list :global(.drop-after) {
    box-shadow: inset 0 -3px 0 #485fc7;
  }
</style>
