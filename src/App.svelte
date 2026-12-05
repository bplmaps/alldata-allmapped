<script>
  import { onMount } from 'svelte';
  import { MapStore } from './lib/map.svelte.js';
  import { LayerStore } from './lib/layers.svelte.js';
  import AnnotationForm from './components/AnnotationForm.svelte';
  import LayerPanel from './components/LayerPanel.svelte';
  import StatusMessage from './components/StatusMessage.svelte';
  import DownloadOptions from './components/DownloadOptions.svelte';
  import OverlayCanvas from './components/OverlayCanvas.svelte';

  const DEFAULT_ANNOTATION = 'https://annotations.allmaps.org/manifests/ba2f07561971dcaa';

  const mapStore = new MapStore();
  const layers = new LayerStore();

  let annotationUrl = $state(DEFAULT_ANNOTATION);
  let includeImage = $state(true);
  let canvas = $state();
  let rendering = $state(false);
  let renderError = $state(null);

  onMount(() => layers.loadSamples(`${import.meta.env.BASE_URL}samples/`));

  // Load the map whenever the annotation URL is submitted.
  $effect(() => {
    mapStore.load(annotationUrl);
  });

  // Transform visible layers for the current map.
  $effect(() => {
    layers.sync(mapStore.info);
  });

  let overlay = $derived(layers.overlayFor(mapStore.info));
</script>

<nav class="navbar is-dark" role="navigation" aria-label="main navigation">
  <div class="navbar-brand">
    <a class="navbar-item has-text-weight-bold has-text-white" href="https://leventhalmap.org" target="_blank">LMEC</a>
    <span class="navbar-item px-0 has-text-weight-light">⧽</span>
    <span class="navbar-item has-text-weight-semibold">All data, Allmapped</span>
  </div>
</nav>

<section class="section">
  <div class="container">
    <h1 class="title">Allmaps + GeoJSON Overlay Maker</h1>
    <div class="content">
      <p>
        Create overlays of GeoJSON files onto georeferenced maps using
        <a href="https://allmaps.org" target="_blank" rel="noreferrer">Allmaps</a> annotations.
      </p>
      <p>
        Choose a map using its Allmaps annotation, then turn on any of the sample layers or add
        your own GeoJSON files. Click a layer's color square to change its color and stroke width,
        and drag the handles to change which layers draw on top.
      </p>
    </div>

    <div class="columns">
      <div class="column is-5-tablet is-4-desktop">
        <AnnotationForm bind:url={annotationUrl} busy={mapStore.busy} />
        <LayerPanel store={layers} />
        <div class="box">
          <label class="checkbox">
            <input type="checkbox" bind:checked={includeImage} />
            Include background image
          </label>
        </div>
      </div>

      <div class="column">
        {#if overlay}
          <DownloadOptions {overlay} {canvas} {rendering} disabled={!!renderError} />
          <StatusMessage {mapStore} store={layers} />
          <OverlayCanvas {overlay} {includeImage} bind:canvas bind:busy={rendering} bind:error={renderError} />
        {/if}
      </div>
    </div>
  </div>
</section>
<footer>
  <div class="content has-text-centered">
    <p>Built with <a href="https://allmaps.org/">Allmaps</a> by the team at the <a href="https://www.leventhalmap.org/">Leventhal Center</a></p>
  </div>
</footer>