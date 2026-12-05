<!-- The Allmaps annotation URL. Like the notebook, it only takes effect on Submit. -->
<script>
  /** @type {{ url: string, busy?: boolean }} */
  let { url = $bindable(), busy = false } = $props();

  let input = $state(url);

  function submit(event) {
    event.preventDefault();
    url = input.trim();
  }
</script>

<nav class="panel">
  <p class="panel-heading"><span class="tag is-rounded is-white is-medium">1</span> Allmaps Annotation</p>
<div class="box">
  <form onsubmit={submit}>
    <label class="label" for="annotation">Annotation URL</label>
    <div class="field has-addons">
      <div class="control is-expanded">
        <input id="annotation" class="input" type="url" required bind:value={input} />
      </div>
      <div class="control">
        <button class="button is-link" type="submit" class:is-loading={busy}>Submit</button>
      </div>
    </div>
  </form>
</div>
</nav>