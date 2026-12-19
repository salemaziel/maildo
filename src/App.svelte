<script>
  import Mailto from './lib/Mailto.svelte';
  import Callto from './lib/Callto.svelte';
  import { MAILDO_MAIL, MAILDO_SMS, MAILDO_TEL } from './core/constants.js';
  import { modalState } from './core/state.svelte.js';

  const activeModal = $derived(modalState.activeModal);
  const config = $derived(modalState.config);

  const theme = $derived.by(() => {
    if (activeModal?.forceDark || config.dark === true) return 'dark';
    if (config.dark === false) return 'light';
    return 'auto';
  });
</script>

{#if activeModal}
  <div class="maildo-root" data-theme={theme}>
    {#if activeModal.kind === MAILDO_MAIL}
      <Mailto />
    {:else if activeModal.kind === MAILDO_TEL || activeModal.kind === MAILDO_SMS}
      <Callto />
    {/if}
  </div>
{/if}
