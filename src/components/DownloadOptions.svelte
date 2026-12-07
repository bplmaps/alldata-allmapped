<!-- Download format (PNG, two-page PDF or combined PDF), PDF size and alignment marks. -->
<script>
  import { downloadPng } from '../lib/render.js';
  import { downloadPdf } from '../lib/pdf.js';

  /**
   * @type {{
   *   overlay: object,
   *   canvas?: HTMLCanvasElement,
   *   disabled?: boolean,
   *   rendering?: boolean,
   * }}
   */
  let { overlay, canvas, disabled = false, rendering = false } = $props();

  let format = $state('png'); // 'png' | 'pdf' (two pages) | 'pdf-combined'
  let pageWidthIn = $state(11);
  let alignmentMarks = $state(false);
  let separateLayers = $state(false);
  let busy = $state(false);
  let error = $state(null);
  let isPdf = $derived(format !== 'png');

  // Overlay pages in the two-page PDF: one per visible layer, or one in total.
  let overlayPages = $derived(separateLayers ? overlay.layers.length : 1);

  // Printed size of the PDF page in inches.
  let pageSize = $derived.by(() => {
    if (!(pageWidthIn > 0)) return null;
    const { width, height } = overlay.map.resource;
    const margin = format === 'pdf' && alignmentMarks ? 1 : 0; // 0.5 in each side
    const fmt = (n) => (Math.round(n * 100) / 100).toString();
    return `${fmt(pageWidthIn + margin)} × ${fmt((pageWidthIn * height) / width + margin)} in`;
  });

  async function download() {
    error = null;
    if (format === 'png') {
      downloadPng(canvas);
      return;
    }
    busy = true;
    try {
      await downloadPdf(overlay, {}, {
        layout: format === 'pdf-combined' ? 'combined' : 'two-page',
        pageWidthIn, 
        alignmentMarks,
        separateLayers,
      });
    } catch (e) {
      error = e.message ?? String(e);
    } finally {
      busy = false;
    }
  }
</script>

<nav class="panel">
  <p class="panel-heading"><span class="tag is-rounded is-white is-medium">3</span> Download Options</p>
<div class="box download">
  <div class="field is-grouped is-grouped-multiline is-align-items-flex-end">
    <div class="control">
      <label class="label is-small" for="format">Download as</label>
      <div class="select">
        <select id="format" bind:value={format}>
          <option value="png">PNG: overlay on map</option>
          <option value="pdf">PDF: overlay page(s) + map page (multiple pages)</option>
          <option value="pdf-combined">PDF: overlay on map (one page)</option>
        </select>
      </div>
    </div>
    {#if isPdf}
      <div class="control">
        <label class="label is-small" for="page-width">Map width (in)</label>
        <input
          id="page-width"
          class="input page-width"
          type="number"
          min="1"
          max="200"
          step="0.5"
          bind:value={pageWidthIn}
        />
      </div>
    {/if}
    <div class="control">
      <button
        class="button is-success"
        class:is-loading={busy}
        disabled={disabled || rendering || busy || (isPdf && !(pageWidthIn > 0))}
        onclick={download}
      >
        Download {isPdf ? 'PDF' : 'PNG'}
      </button>
    </div>
    {#if rendering}<p class="control has-text-grey">Rendering…</p>{/if}
  </div>

  {#if format === 'pdf'}
    <div class="field mt-3 mb-1">
      <label class="checkbox">
        <input type="checkbox" bind:checked={separateLayers} />
        Separate each overlay layer onto its own page
      </label>
    </div>
    <div class="field mt-3 mb-1">
      <label class="checkbox">
        <input type="checkbox" bind:checked={alignmentMarks} />
        Add alignment marks
      </label>
    </div>
    <p class="help">
      {#if overlayPages === 1}
        Page 1 is the geodata as vectors on a transparent page; page 2 is the map.
      {:else}
        Pages 1–{overlayPages} hold one layer each, top layer first, as vectors on transparent
        pages; page {overlayPages + 1} is the map.
      {/if}
      All pages share the same size and placement, so they line up, and each is bookmarked with
      its layer's name. Hidden layers get no page. Alignment marks add a 0.5 in margin with
      crop marks and registration targets at the corners of every page.
    </p>
  {:else if format === 'pdf-combined'}
    <p class="help">One page with the map and the geodata on top. The geodata stays as vectors.</p>
  {/if}
  {#if isPdf}
    <p class="help">
      Page size: {pageSize ?? '–'}. The map's height follows its proportions. PDFs always include
      the map, whatever the background setting.
    </p>
  {/if}
  {#if error}
    <p class="help is-danger"><strong>Download error:</strong> {error}</p>
  {/if}
</div>
</nav>

<style>
  .page-width {
    width: 7em;
  }
</style>
