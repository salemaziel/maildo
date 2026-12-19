import { DESKTOP, MOBILE } from './constants.js';

/** @type {import('../../types/maildo').MaildoConfig} */
export const DEFAULT_CONFIG = {
  mailto: true,
  tel: true,
  sms: false,
  desktop: true,
  mobile: true,
  actions: {
    gmail: true,
    outlook: true,
    yahoo: true,
    telegram: true,
    whatsapp: true,
    skype: true,
    copy: true,
    default: true,
    sms: true,
    custom: true,
  },
  details: {
    cc: true,
    bcc: true,
    subject: true,
    body: true,
    msg: true,
  },
  dark: 'auto',
  lang: undefined,
  validateEmail: true,
  validateTel: true,
  office365: false,
  showFooter: true,
  initEvent: undefined,
  listenerOptions: undefined,
  loadCSS: true,
};

/**
 * Merge defaults, passed config, legacy window.mailgoConfig, and window.maildoConfig.
 * Window configs override passed config so CDN bundles respect inline window.maildoConfig.
 *
 * @param {import('../../types/maildo').MaildoConfig} [userConfig]
 * @returns {Required<Omit<import('../../types/maildo').MaildoConfig, 'lang' | 'initEvent' | 'listenerOptions'>> & Pick<import('../../types/maildo').MaildoConfig, 'lang' | 'initEvent' | 'listenerOptions'>}
 */
export function mergeConfig(userConfig = {}) {
  const win = typeof window !== 'undefined' ? /** @type {any} */ (window) : null;
  const legacyWinConfig = win?.mailgoConfig && typeof win.mailgoConfig === 'object' ? win.mailgoConfig : {};
  const winConfig = win?.maildoConfig && typeof win.maildoConfig === 'object' ? win.maildoConfig : {};
  const passed = userConfig && typeof userConfig === 'object' ? userConfig : {};

  return {
    ...DEFAULT_CONFIG,
    ...passed,
    ...legacyWinConfig,
    ...winConfig,
    actions: {
      ...DEFAULT_CONFIG.actions,
      ...(passed.actions || {}),
      ...(legacyWinConfig.actions || {}),
      ...(winConfig.actions || {}),
    },
    details: {
      ...DEFAULT_CONFIG.details,
      ...(passed.details || {}),
      ...(legacyWinConfig.details || {}),
      ...(winConfig.details || {}),
    },
  };
}

/**
 * Detect whether the current user agent is mobile or desktop.
 * @returns {'mobile' | 'desktop'}
 */
export function getUserAgentType() {
  if (typeof navigator === 'undefined') return DESKTOP;
  if (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent)) {
    return MOBILE;
  }
  return DESKTOP;
}

/**
 * Check if maildo should run on the current device type.
 * @param {ReturnType<typeof mergeConfig>} config
 * @returns {boolean}
 */
export function isEnabledForDevice(config) {
  const isMobile = getUserAgentType() === MOBILE;
  if (!isMobile && config.desktop === false) return false;
  if (isMobile && config.mobile === false) return false;
  return true;
}

/**
 * Check whether an action button is enabled.
 * @param {ReturnType<typeof mergeConfig>} config
 * @param {import('../../types/maildo').MaildoAction} action
 * @returns {boolean}
 */
export function isActionEnabled(config, action) {
  if (!config?.actions) return true;
  return config.actions[action] !== false;
}

/**
 * Check whether a modal detail field is enabled.
 * @param {ReturnType<typeof mergeConfig>} config
 * @param {import('../../types/maildo').MaildoDetail} detail
 * @returns {boolean}
 */
export function isDetailEnabled(config, detail) {
  if (!config?.details) return true;
  return config.details[detail] !== false;
}
