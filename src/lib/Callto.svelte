<script>
  import { onMount } from 'svelte';
  import { hasModifierKey, trapTabKey } from '../core/a11y.js';
  import { isActionEnabled, isDetailEnabled } from '../core/config.js';
  import {
    FOOTER_TEXT,
    FOOTER_URL,
    LEADING_ZEROS_RE,
    MAILDO_SMS,
    NON_DIGITS_RE,
  } from '../core/constants.js';
  import { closeModal, modalState } from '../core/state.svelte.js';
  import { buildPhoneHref, copyToClipboard } from '../core/utils.js';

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

  const isSmsModal = $derived(payload?.kind === MAILDO_SMS);
  const showMsg = $derived(Boolean(payload?.msg) && isDetailEnabled(config, 'msg'));

  const showTelegram = $derived(Boolean(payload?.telegramUsername) && isActionEnabled(config, 'telegram'));
  const showWhatsapp = $derived(Boolean(payload?.tel) && isActionEnabled(config, 'whatsapp'));
  const showSkype = $derived(
    Boolean(payload?.skypeUsername || payload?.tel) && isActionEnabled(config, 'skype')
  );
  const showCallDefault = $derived(Boolean(payload?.tel) && isActionEnabled(config, 'default'));
  const showSmsDefault = $derived(
    Boolean(payload?.tel || payload?.msg) && isActionEnabled(config, 'sms')
  );
  const showCopy = $derived(Boolean(payload?.tel) && isActionEnabled(config, 'copy'));

  const callHref = $derived(payload ? buildPhoneHref(payload.tel, '', 'tel:') : '');
  const smsHref = $derived(payload ? buildPhoneHref(payload.tel, payload.msg, 'sms:') : '');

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
  function openTelegram(event) {
    event?.preventDefault();
    const username = payload?.telegramUsername?.replace(/^@+/, '');
    if (!username) return;

    const tgUrl = `https://t.me/${encodeURIComponent(username)}`;
    window.open(tgUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  function openWhatsapp(event) {
    event?.preventDefault();
    if (!payload?.tel) return;

    // Remove non-digits and leading zeroes: https://faq.whatsapp.com/5913398998672934/
    const whatsappTel = payload.tel.replace(NON_DIGITS_RE, '').replace(LEADING_ZEROS_RE, '');
    let whatsappUrl = `https://wa.me/${encodeURIComponent(whatsappTel)}`;
    if (payload.msg) {
      whatsappUrl += `?text=${encodeURIComponent(payload.msg)}`;
    }

    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  function openSkype(event) {
    event?.preventDefault();
    const target = payload?.skypeUsername || payload?.tel;
    if (!target) return;

    const skypeUrl = `skype:${encodeURIComponent(target)}`;
    window.open(skypeUrl, '_blank', 'noopener,noreferrer');
    close();
  }

  /**
   * @param {Event} [event]
   */
  async function copy(event) {
    event?.preventDefault();
    if (!payload?.tel) return;

    const ok = await copyToClipboard(payload.tel);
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
      if (defaultLinkEl) {
        event.preventDefault();
        defaultLinkEl.click();
      }
      return;
    }

    switch (event.key.toLowerCase()) {
      case 't':
        if (showTelegram) {
          event.preventDefault();
          openTelegram();
        }
        break;
      case 'w':
        if (showWhatsapp) {
          event.preventDefault();
          openWhatsapp();
        }
        break;
      case 's':
        if (showSkype) {
          event.preventDefault();
          openSkype();
        }
        break;
      case 'c':
        if (showCopy) {
          event.preventDefault();
          copy();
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
    id={isSmsModal ? 'maildo-sms' : 'maildo-tel'}
    open
    tabindex="-1"
    aria-modal="true"
    aria-labelledby="maildo-tel-title"
    onclick={close}
  >
    <article>
      <h4 id="maildo-tel-title" class="maildo-title">{payload.tel || strings.text}</h4>

      {#if showMsg}
        <p class="maildo-details">
          <small>
            <span class="maildo-detail-row">
              <strong>{strings.body_}</strong><span class="maildo-detail-value">{payload.msg}</span>
            </span>
          </small>
        </p>
      {/if}

      <section>
        {#if showTelegram}
          <a href="#telegram" onclick={openTelegram}>
            {strings.open_in_}<strong>{strings.telegram}</strong>
          </a>
        {/if}

        {#if showWhatsapp}
          <a href="#whatsapp" onclick={openWhatsapp}>
            {strings.open_in_}<strong>{strings.whatsapp}</strong>
          </a>
        {/if}

        {#if showSkype}
          <a href="#skype" onclick={openSkype}>
            {strings.open_in_}<strong>{strings.skype}</strong>
          </a>
        {/if}

        {#if isSmsModal}
          {#if showSmsDefault}
            <a bind:this={defaultLinkEl} href={smsHref} onclick={handleDefaultClick}>
              <strong>{strings.text}</strong>{strings._as_default}
            </a>
          {/if}

          {#if showCallDefault}
            <a href={callHref} onclick={handleDefaultClick}>
              <strong>{strings.call}</strong>{strings._as_default}
            </a>
          {/if}
        {:else}
          {#if showCallDefault}
            <a bind:this={defaultLinkEl} href={callHref} onclick={handleDefaultClick}>
              <strong>{strings.call}</strong>{strings._as_default}
            </a>
          {/if}

          {#if showSmsDefault}
            <a href={smsHref} onclick={handleDefaultClick}>
              <strong>{strings.text}</strong>{strings._as_default}
            </a>
          {/if}
        {/if}

        {#if showCopy}
          <a href="#copy" onclick={copy}>
            <strong>{copied ? strings.copied : strings.copy}</strong>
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
