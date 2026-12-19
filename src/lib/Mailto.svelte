<script>
  import { onMount } from 'svelte';
  import { hasModifierKey, trapTabKey } from '../core/a11y.js';
  import { isActionEnabled, isDetailEnabled } from '../core/config.js';
  import { FOOTER_TEXT, FOOTER_URL } from '../core/constants.js';
  import { closeModal, modalState } from '../core/state.svelte.js';
  import { copyToClipboard, sanitizeCustomActionUrl } from '../core/utils.js';

  const payload = $derived(modalState.activeModal);
  const config = $derived(modalState.config);
  const strings = $derived(modalState.strings);

  let copied = $state(false);
  /** @type {HTMLDialogElement | null} */
  let dialogEl = $state(null);
  /** @type {HTMLAnchorElement | null} */
  let defaultLinkEl = $state(null);
  /** @type {ReturnType<typeof setTimeout> | null} */
  let copyTimer = null;

  const showGmail = $derived(isActionEnabled(config, 'gmail'));
  const showOutlook = $derived(isActionEnabled(config, 'outlook'));
  const showYahoo = $derived(isActionEnabled(config, 'yahoo'));
  const showDefault = $derived(isActionEnabled(config, 'default'));
  const showCopy = $derived(isActionEnabled(config, 'copy'));
  const showCustom = $derived(Boolean(payload?.customAction) && isActionEnabled(config, 'custom'));

  const showCc = $derived(Boolean(payload?.cc?.length) && isDetailEnabled(config, 'cc'));
  const showBcc = $derived(Boolean(payload?.bcc?.length) && isDetailEnabled(config, 'bcc'));
  const showSubject = $derived(Boolean(payload?.subject) && isDetailEnabled(config, 'subject'));
  const showBody = $derived(Boolean(payload?.body) && isDetailEnabled(config, 'body'));
  const hasDetails = $derived(showCc || showBcc || showSubject || showBody);

  /**
   * @param {Event} [event]
   */
  function close(event) {
    if (event && event.currentTarget !== event.target) return;
    if (copyTimer) {
      clearTimeout(copyTimer);
      copyTimer = null;
    }
    closeModal();
  }

  /**
   * @param {Event} [event]
   */
  function openGmail(event) {
    event?.preventDefault();
    if (!payload) return;

    const gmailUrl = `https://mail.google.com/mail/?extsrc=mailto&url=${encodeURIComponent(payload.href)}`;
    window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  function openOutlook(event) {
    event?.preventDefault();
    if (!payload) return;

    const params = new URLSearchParams();
    params.set('path', '/mail/action/compose');
    if (payload.rawAddress) params.set('to', payload.rawAddress);
    if (payload.rawCc) params.set('cc', payload.rawCc);
    if (payload.rawBcc) params.set('bcc', payload.rawBcc);
    if (payload.subject) params.set('subject', payload.subject);
    if (payload.body) params.set('body', payload.body);

    const baseUrl = config.office365
      ? 'https://outlook.office365.com/owa/'
      : 'https://outlook.live.com/owa/';
    const url = new URL(baseUrl);
    url.search = params.toString();

    window.open(url.toString(), '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  function openYahoo(event) {
    event?.preventDefault();
    if (!payload) return;

    const params = new URLSearchParams();
    if (payload.rawAddress) params.set('to', payload.rawAddress);
    if (payload.rawCc) params.set('cc', payload.rawCc);
    if (payload.rawBcc) params.set('bcc', payload.rawBcc);
    if (payload.subject) params.set('subject', payload.subject);
    if (payload.body) params.set('body', payload.body);

    const url = new URL('https://compose.mail.yahoo.com/');
    url.search = params.toString();

    window.open(url.toString(), '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  function openCustomAction(event) {
    event?.preventDefault();
    const safeUrl = sanitizeCustomActionUrl(payload?.customAction?.url);
    if (!safeUrl) {
      close();
      return;
    }

    window.open(safeUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  async function copy(event) {
    event?.preventDefault();
    if (!payload) return;

    const ok = await copyToClipboard(payload.rawAddress);
    if (ok) {
      copied = true;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => {
        copied = false;
        copyTimer = null;
        close();
      }, 1000);
    }
  }

  function handleDefaultClick() {
    close();
  }

  /**
   * @param {KeyboardEvent} event
   */
  function handleKeydown(event) {
    if (event.key === 'Tab') {
      trapTabKey(event, dialogEl);
      return;
    }

    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (hasModifierKey(event)) return;

    if ((event.key === 'Enter' || event.key === ' ') && document.activeElement === dialogEl) {
      if (showDefault && defaultLinkEl) {
        event.preventDefault();
        defaultLinkEl.click();
      }
      return;
    }

    switch (event.key.toLowerCase()) {
      case 'g':
        if (showGmail) {
          event.preventDefault();
          openGmail();
        }
        break;
      case 'o':
        if (showOutlook) {
          event.preventDefault();
          openOutlook();
        }
        break;
      case 'y':
        if (showYahoo) {
          event.preventDefault();
          openYahoo();
        }
        break;
      case 'c':
        if (showCopy) {
          event.preventDefault();
          copy();
        }
        break;
      case 'a':
        if (showCustom) {
          event.preventDefault();
          openCustomAction();
        }
        break;
    }
  }

  onMount(() => {
    dialogEl?.focus();
    document.addEventListener('keydown', handleKeydown);

    return () => {
      document.removeEventListener('keydown', handleKeydown);
      if (copyTimer) {
        clearTimeout(copyTimer);
        copyTimer = null;
      }
    };
  });
</script>

{#if payload}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <dialog
    bind:this={dialogEl}
    id="maildo"
    open
    tabindex="-1"
    aria-modal="true"
    aria-labelledby="maildo-title"
    onclick={close}
  >
    <article>
      <h4 id="maildo-title" class="maildo-title">{payload.addresses.join('\n')}</h4>

      {#if hasDetails}
        <p class="maildo-details">
          <small>
            {#if showCc}
              <span class="maildo-detail-row">
                <strong>{strings.cc_}</strong><span class="maildo-detail-value">{payload.cc.join('\n')}</span>
              </span>
            {/if}

            {#if showBcc}
              <span class="maildo-detail-row">
                <strong>{strings.bcc_}</strong><span class="maildo-detail-value">{payload.bcc.join('\n')}</span>
              </span>
            {/if}

            {#if showSubject}
              <span class="maildo-detail-row">
                <strong>{strings.subject_}</strong><span class="maildo-detail-value">{payload.subject}</span>
              </span>
            {/if}

            {#if showBody}
              <span class="maildo-detail-row">
                <strong>{strings.body_}</strong><span class="maildo-detail-value">{payload.body}</span>
              </span>
            {/if}
          </small>
        </p>
      {/if}

      <section>
        {#if showGmail}
          <a href="#gmail" onclick={openGmail}>
            {strings.open_in_}<strong>{strings.gmail}</strong>
          </a>
        {/if}

        {#if showOutlook}
          <a href="#outlook" onclick={openOutlook}>
            {strings.open_in_}<strong>{strings.outlook}</strong>
          </a>
        {/if}

        {#if showYahoo}
          <a href="#yahoo" onclick={openYahoo}>
            {strings.open_in_}<strong>{strings.yahoo}</strong>
          </a>
        {/if}

        {#if showDefault}
          <a bind:this={defaultLinkEl} href={payload.href} onclick={handleDefaultClick}>
            <strong>{strings.open}</strong>{strings._default}
          </a>
        {/if}

        {#if showCopy}
          <a href="#copy" onclick={copy}>
            <strong>{copied ? strings.copied : strings.copy}</strong>
          </a>
        {/if}

        {#if showCustom && payload.customAction}
          <a
            href="#custom-action"
            title={payload.customAction.title}
            onclick={openCustomAction}
          >
            <strong>{payload.customAction.text}</strong>
          </a>
        {/if}
      </section>

      {#if config.showFooter !== false}
        <footer>
          <small>
            <a href={FOOTER_URL} target="_blank" rel="noopener noreferrer">{FOOTER_TEXT}</a>
          </small>
        </footer>
      {/if}
    </article>
  </dialog>
{/if}
