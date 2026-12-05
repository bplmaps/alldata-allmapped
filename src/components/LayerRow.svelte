<!--
  One layer in the Layers panel.
  mode "map":     a layer on the map (All tab): drag handle, position, visibility,
                  style, status and a trash button that takes it off the map.
  mode "library": a layer in the Samples / Your files tabs: shows whether it is on
                  the map, with a button to add it back; uploads can be deleted.
-->
<script>
  import LayerStyleEditor from './LayerStyleEditor.svelte';

  /**
   * @type {{
   *   layer: import('../lib/layers.svelte.js').Layer,
   *   store: import('../lib/layers.svelte.js').LayerStore,
   *   mode: 'map' | 'library',
   *   position?: number,
   *   count?: number,
   *   reorderable?: boolean,
   *   editing?: boolean,
   *   onToggleEdit?: () => void,
   * }}
   */
  let {
    layer,
    store,
    mode,
    position = 0,
    count = 0,
    reorderable = false,
    editing = false,
    onToggleEdit = () => {},
  } = $props();

  let onMap = $derived(store.isOnMap(layer.id));
  let showStatus = $derived(onMap && layer.enabled);
</script>

<div
  class="panel-block layer"
  class:is-off={mode === 'map' ? !layer.enabled : !onMap}
  data-sort-item={mode === 'map' ? '' : undefined}
>
  <div class="layer-controls">
  {#if mode === 'map' && reorderable}
    <button
      type="button"
      class="handle"
      data-sort-handle
      title="Drag to reorder, or use the arrow keys"
      aria-label={`Reorder ${layer.name}: position ${position} of ${count}. Use arrow keys to move.`}
    >
      <span aria-hidden="true">⠿</span>
    </button>
    <span class="tag is-rounded is-white order" title="Stacking position: 1 is on top">{position}</span>
  {/if}

  {#if mode === 'map'}
    <input
      type="checkbox"
      class="mr-1"
      aria-label={`Show ${layer.name}`}
      checked={layer.enabled}
      onchange={(e) => store.setEnabled(layer.id, e.currentTarget.checked)}
    />
    <button
      type="button"
      class="swatch mr-1"
      style:background-color={layer.color}
      aria-label={`Style for ${layer.name}`}
      aria-expanded={editing}
      title="Color and stroke width"
      onclick={onToggleEdit}
    ></button>
  {:else}
    <span class="dot mr-1" style:background-color={layer.color} aria-hidden="true"></span>
  {/if}
  </div>

  <div class="layer-text">
    <p class="layer-name">{layer.name}</p>
    {#if layer.status === 'error' && showStatus}
      <p class="help is-danger">
        {layer.error}
        <button class="button is-ghost is-small p-0 retry" onclick={() => store.retry(layer.id)}>Retry</button>
      </p>
    {:else if layer.description}
      <p class="help has-text-grey layer-desc" title={layer.description}>{layer.description}</p>
    {/if}
  </div>

  <div class="layer-meta">
    {#if mode === 'map' && layer.kind === 'upload'}
      <span class="tag is-info is-light">Uploaded</span>
    {/if}
    {#if showStatus}
      {#if layer.status === 'loading' || layer.status === 'idle'}
        <span class="tag is-light">Loading…</span>
      <!-- {:else if layer.status === 'ok'}
        <span
          class="tag"
          class:is-warning={layer.skipped.length > 0}
          title={layer.skipped.length ? `Skipped: ${layer.skipped.join('; ')}` : ''}
        >
          {layer.features} shape{layer.features === 1 ? '' : 's'}{layer.skipped.length
            ? `, ${layer.skipped.length} skipped`
            : ''}
        </span> -->
      {:else if layer.status === 'error'}
        <span class="tag is-danger is-light">Error</span>
      {/if}
    {/if}
    {#if mode === 'library' && onMap}
      <span class="tag is-success is-light">On map</span>
    {/if}
  </div>

  <div class="layer-actions">
    {#if mode === 'map'}
      <button
        type="button"
        class="button is-small is-white trash"
        aria-label={`Remove ${layer.name} from the map`}
        title={`Remove from the map (it stays in ${layer.kind === 'upload' ? 'Your files' : 'Samples'})`}
        onclick={() => store.removeFromMap(layer.id)}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <path
            d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h1.5v-8H10zm3.5 0v8H15v-8h-1.5z"
            fill="currentColor"
          />
        </svg>
      </button>
    {:else}
      {#if !onMap}
        <button
          type="button"
          class="button is-small is-link is-light"
          aria-label={`Add ${layer.name} to the map`}
          onclick={() => store.addToMap(layer.id)}
        >
          + Add to map
        </button>
      {/if}
      {#if layer.kind === 'upload'}
        <button
          class="delete is-small"
          aria-label={`Delete ${layer.name}`}
          title="Delete this file from the app"
          onclick={() => store.deleteUpload(layer.id)}
        ></button>
      {/if}
    {/if}
  </div>

  {#if mode === 'map' && editing}
    <LayerStyleEditor {layer} {store} />
  {/if}
</div>

<style>
  /* Columns: controls | name | status tags | actions. The actions column is
     always rightmost; on narrow rows the tags stack instead of squeezing the name. */
  .layer {
    display: grid;
    grid-template-columns: auto minmax(7rem, 1fr) auto auto;
    align-items: start;
    column-gap: 0.4rem;
  }
  .layer-controls {
    display: flex;
    align-items: flex-start;
    gap: 0.25rem;
  }
  .layer > :global(.layer-style) {
    grid-column: 1 / -1;
  }
  .layer.is-off .layer-text {
    opacity: 0.55;
  }
  input[type='checkbox'] {
    margin-top: 0.45rem;
  }
  .handle {
    flex: none;
    border: none;
    background: none;
    padding: 0.2rem 0.15rem;
    margin-top: 0.1rem;
    color: #888;
    font-size: 1.1rem;
    line-height: 1;
    cursor: grab;
    touch-action: none;
    border-radius: 4px;
  }
  .handle:hover,
  .handle:focus-visible {
    color: #363636;
    background: #f0f0f0;
  }
  .order {
    flex: none;
    margin-top: 0.15rem;
    min-width: 1.6rem;
    font-variant-numeric: tabular-nums;
    border: 1px solid #ddd;
  }
  .swatch {
    flex: none;
    width: 1.75rem;
    height: 1.75rem;
    padding: 0;
    border: 1px solid #ccc;
    border-radius: 4px;
    cursor: pointer;
  }
  .dot {
    flex: none;
    width: 0.9rem;
    height: 0.9rem;
    margin-top: 0.3rem;
    border-radius: 50%;
    border: 1px solid rgba(0, 0, 0, 0.15);
  }
  .layer-text {
    min-width: 0;
  }
  .layer-name {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .layer-desc {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .layer-meta {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.15rem;
  }
  .layer-actions {
    display: flex;
    align-items: center;
    gap: 0.35rem;
    margin-top: 0.1rem;
  }
  .retry {
    height: auto;
    vertical-align: baseline;
  }
  .trash {
    color: #888;
    padding-left: 0.4rem;
    padding-right: 0.4rem;
  }
  .trash:hover,
  .trash:focus-visible {
    color: #cc0f35;
    background: #feecf0;
  }
</style>
