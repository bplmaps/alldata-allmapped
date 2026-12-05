<!-- The rendered map: background image (optional) with the layers drawn on top. -->
<script>
  import { canvasSize, renderOverlay } from '../lib/render.js';

  /**
   * @type {{
   *   overlay: object,
   *   includeImage: boolean,
   *   canvas?: HTMLCanvasElement,
   *   busy?: boolean,
   *   error?: string | null,
   * }}
   */
  let {
    overlay,
    includeImage,
    canvas = $bindable(),
    busy = $bindable(false),
    error = $bindable(null),
  } = $props();

  let size = $derived(canvasSize(overlay.map));

  // Redraw whenever the overlay or background setting changes; ignore stale draws.
  let run = 0;
  $effect(() => {
    const o = overlay;
    const el = canvas;
    const opts = { includeImage };
    if (!o || !el) return;
    const current = ++run;
    busy = true;
    renderOverlay(el, o, opts)
      .then(() => {
        if (current === run) error = null;
      })
      .catch((e) => {
        if (current === run) error = e.message ?? String(e);
      })
      .finally(() => {
        if (current === run) busy = false;
      });
  });
</script>

{#if error}
  <div class="notification is-danger is-light"><strong>Render error:</strong> {error}</div>
{/if}
<canvas bind:this={canvas} width={size.width} height={size.height} class:is-busy={busy}></canvas>

<style>
  canvas {
    display: block;
    max-width: 100%;
    height: auto;
    border: 1px solid #ccc;
    transition: opacity 0.2s;
  }
  canvas.is-busy {
    opacity: 0.6;
  }
</style>
