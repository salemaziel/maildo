import {
  CALLTO,
  CLASS_MAILDO,
  CLASS_MAILGO,
  CLASSIC,
  HASH_MAILDO,
  HASH_MAILGO,
  LESS_SPAM,
  MAILDO,
  MAILDO_MAIL,
  MAILDO_SMS,
  MAILDO_TEL,
  MAILGO,
  MAILTO,
  NO_MAILDO,
  NO_MAILGO,
  SMS,
  TEL,
} from './constants.js';

/**
 * Check if a URL begins with the given scheme (case-insensitive) followed by at least one character.
 * @param {string | null | undefined} url
 * @param {string} scheme
 * @returns {boolean}
 */
export function matchesScheme(url, scheme) {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return trimmed.length > scheme.length && trimmed.slice(0, scheme.length).toLowerCase() === scheme;
}

/**
 * Determine the modal type and installation mode for a raw URL string.
 * @param {string} url
 * @returns {import('../../types/maildo').MaildoType | null}
 */
export function getMaildoTypeByUrl(url) {
  if (typeof url !== 'string') return null;

  if (matchesScheme(url, MAILTO) || matchesScheme(url, MAILDO) || matchesScheme(url, MAILGO)) {
    return { type: MAILDO_MAIL, installation: CLASSIC };
  }

  if (matchesScheme(url, TEL) || matchesScheme(url, CALLTO)) {
    return { type: MAILDO_TEL, installation: CLASSIC };
  }

  if (matchesScheme(url, SMS)) {
    return { type: MAILDO_SMS, installation: CLASSIC };
  }

  return null;
}

/**
 * Determine whether an HTML element triggers a maildo modal, and which kind.
 * Accepts both maildo and legacy mailgo classes/hashes/schemes.
 *
 * @param {EventTarget | HTMLElement | null | undefined} element
 * @returns {import('../../types/maildo').MaildoType | null}
 */
export function getMaildoTypeByElement(element) {
  const el = /** @type {HTMLElement | null} */ (element);
  if (!el || typeof el.getAttribute !== 'function') {
    return null;
  }

  // Respect opt-out classes
  if (el.classList?.contains(NO_MAILDO) || el.classList?.contains(NO_MAILGO)) {
    return null;
  }

  const rawHref = el.getAttribute('href');
  const href = typeof rawHref === 'string' ? rawHref.trim() : '';

  // Classic href detection
  if (href) {
    const classicType = getMaildoTypeByUrl(href);
    if (classicType) return classicType;
  }

  // Less-spam detection via #maildo / #mailgo hash or .maildo / .mailgo class
  const isLessSpamTrigger =
    href === HASH_MAILDO ||
    href === HASH_MAILGO ||
    el.classList?.contains(CLASS_MAILDO) ||
    el.classList?.contains(CLASS_MAILGO);

  if (isLessSpamTrigger) {
    if (el.hasAttribute('data-address') && el.hasAttribute('data-domain')) {
      return { type: MAILDO_MAIL, installation: LESS_SPAM };
    }
    if (el.hasAttribute('data-tel')) {
      return { type: MAILDO_TEL, installation: LESS_SPAM };
    }
    if (el.hasAttribute('data-msg')) {
      return { type: MAILDO_SMS, installation: LESS_SPAM };
    }
  }

  return null;
}
