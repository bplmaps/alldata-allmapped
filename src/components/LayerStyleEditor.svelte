<!-- Color (preset or custom) and stroke width for one layer. -->
<script>
  import { LAYER_PALETTE } from '../lib/render.js';

  /** @type {{ layer: import('../lib/layers.svelte.js').Layer, store: import('../lib/layers.svelte.js').LayerStore }} */
  let { layer, store } = $props();

  let isPreset = $derived(LAYER_PALETTE.includes(layer.color.toLowerCase()));
</script>

<div class="layer-style">
  <p class="label is-small mb-1">Color</p>
  <div class="color-choices" role="radiogroup" aria-label={`Color for ${layer.name}`}>
    {#each LAYER_PALETTE as preset}
      <button
        type="button"
        class="preset"
        role="radio"
        aria-checked={layer.color.toLowerCase() === preset}
        aria-label={preset.toUpperCase()}
        title={preset.toUpperCase()}
        style:background-color={preset}
        onclick={() => store.setColor(layer.id, preset)}
      ></button>
    {/each}
    <label class="custom" class:is-selected={!isPreset} title="Pick a custom color">
      <input
        type="color"
        aria-label={`Custom color for ${layer.name}`}
        value={layer.color}
        oninput={(e) => store.setColor(layer.id, e.currentTarget.value)}
      />
      <span>Custom</span>
    </label>
    <span class="tag is-light is-family-monospace">{layer.color.toUpperCase()}</span>
  </div>

  <label class="label is-small mt-3 mb-1" for={`width-${layer.id}`}>
    Stroke width: {layer.width} px
  </label>
  <input
    id={`width-${layer.id}`}
    class="slider"
    type="range"
    min="1"
    max="200"
    step="1"
    value={layer.width}
    oninput={(e) => store.setWidth(layer.id, e.currentTarget.value)}
  />
</div>

<style>
  .layer-style {
    flex-basis: 100%;
    margin: 0.4rem 0 0.2rem 0;
    padding: 0.6rem 0.75rem;
    background: #fafafa;
    border: 1px solid #eee;
    border-radius: 6px;
  }
  .color-choices {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .preset {
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 50%;
    border: 2px solid #fff;
    box-shadow: 0 0 0 1px #ccc;
    cursor: pointer;
    padding: 0;
  }
  .preset[aria-checked='true'] {
    box-shadow: 0 0 0 2px #363636;
  }
  .custom {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.1rem 0.5rem 0.1rem 0.2rem;
    border: 1px solid #ccc;
    border-radius: 999px;
    font-size: 0.8rem;
    cursor: pointer;
    background: #fff;
  }
  .custom.is-selected {
    box-shadow: 0 0 0 2px #363636;
    border-color: transparent;
  }
  .custom input[type='color'] {
    width: 1.3rem;
    height: 1.3rem;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: none;
    cursor: pointer;
  }
  .slider {
    width: 100%;
  }
</style>
