import { flushSync, mount, unmount } from 'svelte';
import App from '../App.svelte';
import { isEnabledForDevice, mergeConfig } from './config.js';
import {
  APP_ID,
  MAILDO_MAIL,
  MAILDO_SMS,
  MAILDO_TEL,
  STYLE_ID,
} from './constants.js';
import { getMaildoTypeByElement, getMaildoTypeByUrl } from './detect.js';
import { parseMailPayload, parsePhonePayload } from './parser.js';
import {
  closeModal,
  modalState,
  openModal,
  resetModalState,
  setRuntimeState,
} from './state.svelte.js';
import { getComposedPath, validateEmail, validateTel } from './utils.js';
import { resolveLanguage } from '../i18n/index.js';

/** @type {Record<string, any> | null} */
let appInstance = null;
let initialized = false;
let listenerAttached = false;
let bundledCss = '';

/** @type {{ eventName: string, handler: EventListener, options: any } | null} */
let pendingInitListener = null;

/** @type {any} */
let stagedPayload = null;
/** @type {HTMLElement | null} */
let stagedTrigger = null;

/** @type {import('../../types/maildo').MaildoConfig} */
let lastUserConfig = {};

/**
 * Register raw CSS text (used by standalone CDN builds so loadCSS can inject it).
 * @param {string} css
 */
export function registerBundledCss(css) {
  bundledCss = css || '';
}

/**
 * Inject bundled CSS into document.head once.
 */
function injectBundledCss() {
  if (!bundledCss || typeof document === 'undefined') return;
  if (document.getElementById(STYLE_ID)) return;

  const styleEl = document.createElement('style');
  styleEl.id = STYLE_ID;
  styleEl.textContent = bundledCss;
  document.head.appendChild(styleEl);
}

/**
 * Mount the Svelte host component and attach the delegated click listener.
 */
function mountMaildo() {
  if (typeof document === 'undefined' || !document.body) return;

  const config = modalState.config;

  if (!isEnabledForDevice(config)) {
    return;
  }

  // Re-evaluate language in case <html lang> was set before DOMContentLoaded
  const lang = resolveLanguage(config.lang);
  setRuntimeState(config, lang);

  let targetEl = document.getElementById(APP_ID);
  if (!targetEl) {
    targetEl = document.createElement('div');
    targetEl.id = APP_ID;
    document.body.appendChild(targetEl);
  }

  if (!appInstance) {
    appInstance = mount(App, { target: targetEl });
  }

  if (!listenerAttached) {
    document.addEventListener('click', maildoClickListener);
    listenerAttached = true;
  }

  initialized = true;
}

/**
 * Check whether a modal is currently displayed.
 * @returns {boolean}
 */
export function maildoIsShowing() {
  return modalState.activeModal !== null;
}

/**
 * Delegated document click handler that intercepts mailto/maildo/tel/callto/sms and less-spam links.
 * @param {Event} event
 * @returns {boolean}
 */
export function maildoClickListener(event) {
  if (!initialized || maildoIsShowing()) {
    return false;
  }

  const config = modalState.config;
  if (!config.mailto && !config.tel && !config.sms) {
    return false;
  }

  const path = getComposedPath(event);
  for (const node of path) {
    if (
      !node ||
      (typeof Document !== 'undefined' && node instanceof Document) ||
      (typeof Window !== 'undefined' && node instanceof Window)
    ) {
      continue;
    }

    const detected = getMaildoTypeByElement(node);
    if (!detected) continue;

    const enabled =
      (detected.type === MAILDO_MAIL && config.mailto) ||
      (detected.type === MAILDO_TEL && config.tel) ||
      (detected.type === MAILDO_SMS && config.sms);

    if (!enabled) continue;

    const rendered = maildoPreRender(/** @type {HTMLElement} */ (node), detected);
    if (rendered) {
      event.preventDefault();
    }
    return rendered;
  }

  return false;
}

/**
 * Parse and validate an element or URL, then render the modal.
 * @param {HTMLElement | string} elementOrUrl
 * @param {import('../../types/maildo').MaildoType | null} [explicitType]
 * @returns {boolean}
 */
export function maildoPreRender(elementOrUrl, explicitType = null) {
  const detected =
    explicitType ||
    (typeof elementOrUrl === 'string'
      ? getMaildoTypeByUrl(elementOrUrl)
      : getMaildoTypeByElement(elementOrUrl));

  if (!detected?.type) {
    return false;
  }

  const config = modalState.config;

  // Refresh language in case <html lang> changed dynamically
  const lang = resolveLanguage(config.lang);
  if (lang !== modalState.lang) {
    setRuntimeState(config, lang);
  }

  let payload = null;
  if (detected.type === MAILDO_MAIL) {
    payload = parseMailPayload(elementOrUrl, detected.installation, config);
  } else if (detected.type === MAILDO_TEL || detected.type === MAILDO_SMS) {
    payload = parsePhonePayload(elementOrUrl, detected.type, detected.installation, config);
  }

  if (!payload) {
    stagedPayload = null;
    stagedTrigger = null;
    return false;
  }

  stagedPayload = payload;
  stagedTrigger =
    typeof elementOrUrl !== 'string'
      ? elementOrUrl
      : typeof document !== 'undefined'
        ? /** @type {HTMLElement | null} */ (document.activeElement)
        : null;

  return maildoRender();
}

/**
 * Display the staged modal payload.
 * @returns {boolean}
 */
export function maildoRender() {
  if (!stagedPayload) {
    return false;
  }

  if (!initialized) {
    mountMaildo();
  }

  if (!initialized) {
    stagedPayload = null;
    stagedTrigger = null;
    return false;
  }

  const payload = stagedPayload;
  const trigger = stagedTrigger;
  stagedPayload = null;
  stagedTrigger = null;

  flushSync(() => {
    openModal(payload, trigger);
  });
  return true;
}

/**
 * Render a maildo modal directly from a mailto:/maildo:/mailgo:/tel:/callto:/sms: URL string.
 * @param {string} directUrl
 * @returns {boolean}
 */
export function maildoDirectRender(directUrl) {
  if (!initialized) {
    maildo(lastUserConfig);
  }

  const detected = getMaildoTypeByUrl(directUrl);
  if (!detected) {
    return false;
  }

  return maildoPreRender(directUrl, detected);
}

/**
 * Close any open maildo modal and restore focus.
 */
export function maildoClose() {
  flushSync(() => {
    closeModal();
  });
}

/**
 * Validate an email address.
 * @param {string} email
 * @returns {boolean}
 */
export function maildoValidateEmail(email) {
  return validateEmail(email);
}

/**
 * Validate a phone number.
 * @param {string} tel
 * @returns {boolean}
 */
export function maildoValidateTel(tel) {
  return validateTel(tel);
}

/**
 * Initialize maildo with optional configuration.
 * @param {import('../../types/maildo').MaildoConfig} [maildoConfig]
 * @returns {boolean}
 */
export function maildo(maildoConfig) {
  try {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return false;
    }

    lastUserConfig = maildoConfig ? { ...maildoConfig } : {};
    const config = mergeConfig(lastUserConfig);
    const lang = resolveLanguage(config.lang);
    setRuntimeState(config, lang);

    if (config.loadCSS) {
      injectBundledCss();
    }

    if (pendingInitListener) {
      document.removeEventListener(
        pendingInitListener.eventName,
        pendingInitListener.handler,
        pendingInitListener.options
      );
      pendingInitListener = null;
    }

    if (config.initEvent) {
      // If waiting for DOMContentLoaded but the DOM is already ready, initialize immediately
      if (config.initEvent === 'DOMContentLoaded' && document.readyState !== 'loading') {
        mountMaildo();
      } else {
        const handler = () => {
          pendingInitListener = null;
          mountMaildo();
        };
        pendingInitListener = {
          eventName: config.initEvent,
          handler,
          options: config.listenerOptions,
        };
        document.addEventListener(config.initEvent, handler, config.listenerOptions);
      }
    } else {
      mountMaildo();
    }

    return true;
  } catch (error) {
    console.error('maildo initialization error:', error);
    return false;
  }
}

/**
 * Tear down maildo DOM, listeners, styles, and state (useful for tests or SPA cleanup).
 */
export function destroyMaildo() {
  if (pendingInitListener && typeof document !== 'undefined') {
    document.removeEventListener(
      pendingInitListener.eventName,
      pendingInitListener.handler,
      pendingInitListener.options
    );
    pendingInitListener = null;
  }

  if (listenerAttached && typeof document !== 'undefined') {
    document.removeEventListener('click', maildoClickListener);
    listenerAttached = false;
  }

  if (appInstance) {
    unmount(appInstance);
    appInstance = null;
  }

  if (typeof document !== 'undefined') {
    const appEl = document.getElementById(APP_ID);
    if (appEl) appEl.remove();

    const styleEl = document.getElementById(STYLE_ID);
    if (styleEl) styleEl.remove();
  }

  stagedPayload = null;
  stagedTrigger = null;
  lastUserConfig = {};
  initialized = false;
  resetModalState();
}

export { getMaildoTypeByElement };
