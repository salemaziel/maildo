import { isActionEnabled } from './config.js';
import {
  CALLTO,
  CLASS_DARK,
  CLASSIC,
  CUSTOM_ACTION_TEXT_MAX_LENGTH,
  LESS_SPAM,
  MAILDO,
  MAILDO_MAIL,
  MAILDO_SMS,
  MAILDO_TEL,
  MAILGO,
  MAILTO,
  SMS,
  TEL,
} from './constants.js';
import {
  buildMailtoHref,
  buildPhoneHref,
  safeDecodeURIComponent,
  sanitizeCustomActionUrl,
  splitAddressList,
  truncate,
  validateEmails,
  validateTel,
} from './utils.js';

/**
 * Split a comma-separated email list into trimmed, non-empty addresses.
 * @param {string | null | undefined} value
 * @returns {string[]}
 */
function splitAddresses(value) {
  return splitAddressList(value);
}

/**
 * Parse a URI query string per RFC 6068 (preserving literal '+' and matching field names case-insensitively).
 * @param {string} queryStr
 * @returns {Map<string, string[]>}
 */
function parseQueryParams(queryStr) {
  /** @type {Map<string, string[]>} */
  const map = new Map();
  if (!queryStr) return map;

  for (const part of queryStr.split('&')) {
    if (!part) continue;
    const eqIndex = part.indexOf('=');
    const rawKey = eqIndex === -1 ? part : part.slice(0, eqIndex);
    const rawVal = eqIndex === -1 ? '' : part.slice(eqIndex + 1);
    const key = safeDecodeURIComponent(rawKey).trim().toLowerCase();
    if (!key) continue;
    const val = safeDecodeURIComponent(rawVal);
    const existing = map.get(key);
    if (existing) {
      existing.push(val);
    } else {
      map.set(key, [val]);
    }
  }

  return map;
}

/**
 * Extract query parameters from a raw URL string without relying on scheme support in URL().
 * Also handles iOS sms: semicolon body syntax (e.g. sms:+123;body=hello).
 * @param {string} href
 * @returns {{ pathPart: string, params: Map<string, string[]> }}
 */
function splitHrefParts(href) {
  const qIndex = href.indexOf('?');
  if (qIndex !== -1) {
    return {
      pathPart: href.slice(0, qIndex),
      params: parseQueryParams(href.slice(qIndex + 1)),
    };
  }

  // Handle iOS-style sms:+123456;body=hi
  const semiBodyIndex = href.toLowerCase().indexOf(';body=');
  if (semiBodyIndex !== -1) {
    return {
      pathPart: href.slice(0, semiBodyIndex),
      params: parseQueryParams(href.slice(semiBodyIndex + 1)),
    };
  }

  return {
    pathPart: href,
    params: new Map(),
  };
}

/**
 * Strip a leading URI scheme case-insensitively.
 * @param {string} value
 * @param {string[]} schemes
 * @returns {string}
 */
function stripScheme(value, schemes) {
  const trimmed = value.trim();
  const lower = trimmed.toLowerCase();
  for (const scheme of schemes) {
    if (lower.startsWith(scheme)) {
      return trimmed.slice(scheme.length);
    }
  }
  return trimmed;
}

/**
 * Parse a mailto/maildo/mailgo link or less-spam element into a normalized mail modal payload.
 * Returns null if validation fails.
 *
 * @param {HTMLElement | string} elementOrUrl
 * @param {import('../../types/maildo').MaildoInstallationType} installation
 * @param {ReturnType<import('./config.js').mergeConfig>} config
 */
export function parseMailPayload(elementOrUrl, installation, config) {
  const element = typeof elementOrUrl === 'string' ? null : elementOrUrl;
  const rawHref = typeof elementOrUrl === 'string' ? elementOrUrl.trim() : (element?.getAttribute('href') || '').trim();

  let addresses = [];
  let cc = [];
  let bcc = [];
  let subject = '';
  let body = '';
  let href = '';

  if (installation === CLASSIC) {
    const { pathPart, params } = splitHrefParts(rawHref);
    const rawTo = safeDecodeURIComponent(stripScheme(pathPart, [MAILTO, MAILDO, MAILGO])).trim();
    const queryTo = (params.get('to') || []).join(',');
    addresses = [...splitAddresses(rawTo), ...splitAddresses(queryTo)];
    cc = splitAddresses((params.get('cc') || []).join(','));
    bcc = splitAddresses((params.get('bcc') || []).join(','));
    subject = params.get('subject')?.[0] || '';
    body = params.get('body')?.[0] || '';
  } else if (installation === LESS_SPAM && element) {
    const addr = element.getAttribute('data-address')?.trim();
    const domain = element.getAttribute('data-domain')?.trim();
    if (addr && domain) {
      addresses = [`${addr}@${domain}`];
    }

    const ccAddr = element.getAttribute('data-cc-address')?.trim();
    const ccDomain = element.getAttribute('data-cc-domain')?.trim();
    if (ccAddr && ccDomain) {
      cc = [`${ccAddr}@${ccDomain}`];
    }

    const bccAddr = element.getAttribute('data-bcc-address')?.trim();
    const bccDomain = element.getAttribute('data-bcc-domain')?.trim();
    if (bccAddr && bccDomain) {
      bcc = [`${bccAddr}@${bccDomain}`];
    }

    subject = element.getAttribute('data-subject') || '';
    body = element.getAttribute('data-body') || '';
  }

  if (config.validateEmail !== false) {
    if (!validateEmails(addresses)) {
      return null;
    }
    if (cc.length > 0 && !validateEmails(cc)) {
      cc = [];
    }
    if (bcc.length > 0 && !validateEmails(bcc)) {
      bcc = [];
    }
  } else if (addresses.length === 0) {
    return null;
  }

  const rawAddress = addresses.join(',');
  const rawCc = cc.join(',');
  const rawBcc = bcc.join(',');

  // Always rebuild href from validated/normalized fields so Gmail and default match Outlook/Yahoo
  href = buildMailtoHref({
    to: rawAddress,
    cc: rawCc,
    bcc: rawBcc,
    subject,
    body,
  });

  let customAction = null;
  if (isActionEnabled(config, 'custom') && element) {
    const rawCustomText = element.getAttribute('data-custom-action-text') || '';
    const rawCustomUrl = (element.getAttribute('data-custom-action-url') || '').trim();
    if (rawCustomText) {
      const safeCustomUrl = rawCustomUrl ? sanitizeCustomActionUrl(rawCustomUrl) : '';
      if (!rawCustomUrl || safeCustomUrl) {
        customAction = {
          text: truncate(rawCustomText, CUSTOM_ACTION_TEXT_MAX_LENGTH),
          title: rawCustomText,
          url: safeCustomUrl || '',
        };
      }
    }
  }

  return {
    kind: MAILDO_MAIL,
    installation,
    addresses,
    rawAddress,
    cc,
    rawCc,
    bcc,
    rawBcc,
    subject,
    body,
    href,
    customAction,
    forceDark: Boolean(element?.classList?.contains(CLASS_DARK)),
  };
}

/**
 * Parse a tel/callto/sms link or less-spam element into a normalized phone/sms modal payload.
 * Returns null if validation fails.
 *
 * @param {HTMLElement | string} elementOrUrl
 * @param {typeof MAILDO_TEL | typeof MAILDO_SMS} modalType
 * @param {import('../../types/maildo').MaildoInstallationType} installation
 * @param {ReturnType<import('./config.js').mergeConfig>} config
 */
export function parsePhonePayload(elementOrUrl, modalType, installation, config) {
  const element = typeof elementOrUrl === 'string' ? null : elementOrUrl;
  const rawHref = typeof elementOrUrl === 'string' ? elementOrUrl.trim() : (element?.getAttribute('href') || '').trim();

  let tel = '';
  let msg = '';
  let href = '';

  if (installation === CLASSIC) {
    const { pathPart, params } = splitHrefParts(rawHref);
    tel = safeDecodeURIComponent(stripScheme(pathPart, [TEL, CALLTO, SMS])).trim();
    msg = params.get('body')?.[0] || '';
    href = rawHref;
  } else if (installation === LESS_SPAM && element) {
    tel = (element.getAttribute('data-tel') || '').trim();
    msg = element.getAttribute('data-msg') || '';
    href = buildPhoneHref(tel, msg, modalType === MAILDO_SMS ? SMS : TEL);
  }

  if (config.validateTel !== false) {
    // Allow SMS links that only specify data-msg; otherwise validate the phone number
    if (tel || modalType === MAILDO_TEL) {
      if (!validateTel(tel)) {
        return null;
      }
    }
  }

  if (!tel && !msg) {
    return null;
  }

  const rawTelegram = element?.getAttribute('data-telegram')?.trim() || '';
  const telegramUsername = rawTelegram.replace(/^@+/, '') || null;
  const skypeUsername = element?.getAttribute('data-skype')?.trim() || null;

  return {
    kind: modalType,
    installation,
    tel,
    msg,
    href,
    telegramUsername,
    skypeUsername,
    forceDark: Boolean(element?.classList?.contains(CLASS_DARK)),
  };
}
