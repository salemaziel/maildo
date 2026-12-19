import { DEFAULT_CONFIG } from './config.js';
import { DEFAULT_LANG } from './constants.js';
import { getStrings } from '../i18n/index.js';

/**
 * Shared Svelte 5 reactive state for maildo modals and runtime config.
 */
export const modalState = $state({
  config: DEFAULT_CONFIG,
  lang: DEFAULT_LANG,
  strings: getStrings(DEFAULT_LANG),
  /** @type {any} */
  activeModal: null,
  /** @type {HTMLElement | null} */
  triggerElement: null,
});

/**
 * Update runtime config and resolved language strings.
 * @param {ReturnType<import('./config.js').mergeConfig>} config
 * @param {string} lang
 */
export function setRuntimeState(config, lang) {
  modalState.config = config;
  modalState.lang = lang;
  modalState.strings = getStrings(lang);
}

/**
 * Open a modal with the given payload and remember the trigger element for focus restoration.
 * @param {any} payload
 * @param {HTMLElement | null} triggerElement
 */
export function openModal(payload, triggerElement) {
  modalState.triggerElement = triggerElement;
  modalState.activeModal = payload;
}

/**
 * Close the active modal and restore focus to the element that triggered it.
 */
export function closeModal() {
  const trigger = modalState.triggerElement;
  modalState.activeModal = null;
  modalState.triggerElement = null;

  if (trigger && typeof trigger.focus === 'function' && trigger.isConnected) {
    trigger.focus();
  }
}

/**
 * Reset modal state back to defaults (used by destroyMaildo).
 */
export function resetModalState() {
  modalState.config = DEFAULT_CONFIG;
  modalState.lang = DEFAULT_LANG;
  modalState.strings = getStrings(DEFAULT_LANG);
  modalState.activeModal = null;
  modalState.triggerElement = null;
}
