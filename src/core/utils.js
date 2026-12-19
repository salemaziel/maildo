const EMAIL_RE =
  /^(([^<>()[\]\\.,;:\s@"]+(\.[^<>()[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;

const TEL_RE =
  /^[+]?[\s0-9]*[(]?[0-9]{1,4}[)]?[-\s./0-9]*[p]?[\s0-9]*$/;

/**
 * Validate a single email address.
 * @param {string} email
 * @returns {boolean}
 */
export function validateEmail(email) {
  if (typeof email !== 'string') return false;
  return EMAIL_RE.test(email.trim());
}

/**
 * Validate an array of email addresses.
 * @param {string[]} emails
 * @returns {boolean}
 */
export function validateEmails(emails) {
  if (!Array.isArray(emails) || emails.length === 0) return false;
  return emails.every((email) => validateEmail(email));
}

/**
 * Validate a telephone number.
 * @param {string} tel
 * @returns {boolean}
 */
export function validateTel(tel) {
  if (typeof tel !== 'string') return false;
  const trimmed = tel.trim();
  if (!trimmed || !/\d/.test(trimmed)) return false;
  return TEL_RE.test(trimmed);
}

/**
 * Truncate text to maxLength, appending '...' if longer.
 * @param {string} text
 * @param {number} maxLength
 * @returns {string}
 */
export function truncate(text, maxLength) {
  if (!text || text.length <= maxLength) return text;
  return text.slice(0, maxLength - 1) + '...';
}

const ALLOWED_CUSTOM_ACTION_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);

/**
 * Validate and normalize a custom action URL, rejecting unsafe schemes like javascript: or data:.
 * @param {string | null | undefined} rawUrl
 * @returns {string | null}
 */
export function sanitizeCustomActionUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const base =
      typeof window !== 'undefined' && window.location?.href
        ? window.location.href
        : 'https://example.invalid/';
    const parsed = new URL(trimmed, base);
    if (!ALLOWED_CUSTOM_ACTION_PROTOCOLS.has(parsed.protocol)) {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

/**
 * Safely decode a URI component without throwing on malformed escape sequences.
 * @param {string} value
 * @returns {string}
 */
export function safeDecodeURIComponent(value) {
  if (typeof value !== 'string') return '';
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

/**
 * Build an RFC 6068 compliant mailto: URL using %20 for spaces.
 * @param {{ to: string, cc?: string, bcc?: string, subject?: string, body?: string }} fields
 * @returns {string}
 */
export function buildMailtoHref({ to, cc, bcc, subject, body }) {
  const params = [];
  if (cc) params.push(`cc=${encodeURIComponent(cc)}`);
  if (bcc) params.push(`bcc=${encodeURIComponent(bcc)}`);
  if (subject) params.push(`subject=${encodeURIComponent(subject)}`);
  if (body) params.push(`body=${encodeURIComponent(body)}`);
  const query = params.length > 0 ? `?${params.join('&')}` : '';
  return `mailto:${encodeAddressList(to)}${query}`;
}

/**
 * Split a comma-separated address list into trimmed, non-empty addresses,
 * ignoring commas inside double-quoted local parts (e.g. "a,b"@x.com).
 * @param {string | null | undefined} list
 * @returns {string[]}
 */
export function splitAddressList(list) {
  if (!list) return [];
  /** @type {string[]} */
  const out = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === '\\' && inQuotes && i + 1 < list.length) {
      current += ch + list[++i];
      continue;
    }
    // A quote opens a quoted section only at the start of an address (RFC 5322 quoted local
    // part or display name), so a stray quote mid-address can't swallow later separators.
    if (ch === '"' && (inQuotes || current.trim() === '')) inQuotes = !inQuotes;
    if (ch === ',' && !inQuotes) {
      out.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  out.push(current);
  // An unclosed quote means the input wasn't really quoted; fall back to a plain comma split.
  const entries = inQuotes ? list.split(',') : out;
  return entries.map((entry) => entry.trim()).filter(Boolean);
}

/**
 * Percent-encode one address for a mailto: URL path. Only the last '@' (the one
 * separating the domain) stays unencoded, so quoted local parts like "a@b"@x.com work.
 * @param {string} address
 * @returns {string}
 */
function encodeAddress(address) {
  const at = address.lastIndexOf('@');
  if (at === -1) return encodeURIComponent(address);
  return `${encodeURIComponent(address.slice(0, at))}@${encodeURIComponent(address.slice(at + 1))}`;
}

/**
 * Percent-encode a comma-separated address list for the path of a mailto: URL,
 * with commas kept as separators (RFC 6068).
 * @param {string} list
 * @returns {string}
 */
function encodeAddressList(list) {
  return splitAddressList(list).map(encodeAddress).join(',');
}

/**
 * Build a tel: or sms: URL with optional message body.
 * @param {string} tel
 * @param {string} [msg]
 * @param {'tel:' | 'sms:'} [scheme]
 * @returns {string}
 */
export function buildPhoneHref(tel, msg = '', scheme = 'tel:') {
  const base = `${scheme}${tel}`;
  if (msg) {
    return `${base}?body=${encodeURIComponent(msg)}`;
  }
  return base;
}

/**
 * Copy a string to the clipboard, using navigator.clipboard with execCommand fallback.
 * @param {string} str
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(str) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(str);
      return true;
    } catch {
      // Fall through to execCommand fallback
    }
  }

  if (typeof document === 'undefined') return false;

  const el = document.createElement('textarea');
  el.value = str;
  el.setAttribute('readonly', '');
  el.style.position = 'absolute';
  el.style.left = '-9999px';
  document.body.appendChild(el);

  const selection = document.getSelection();
  const savedRange = selection && selection.rangeCount > 0 ? selection.getRangeAt(0) : null;

  el.select();
  let ok = false;
  try {
    ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
  } catch {
    ok = false;
  }

  document.body.removeChild(el);

  if (savedRange && selection) {
    selection.removeAllRanges();
    selection.addRange(savedRange);
  }

  return ok;
}

/**
 * Get the composed event path, falling back to walking parentElement.
 * @param {Event} event
 * @returns {EventTarget[]}
 */
export function getComposedPath(event) {
  if (typeof event.composedPath === 'function') {
    const path = event.composedPath();
    if (path && path.length > 0) return path;
  }

  /** @type {EventTarget[]} */
  const path = [];
  let el = /** @type {HTMLElement | null} */ (event.target);
  while (el) {
    path.push(el);
    if (el.tagName === 'HTML') {
      if (typeof document !== 'undefined') path.push(document);
      if (typeof window !== 'undefined') path.push(window);
      break;
    }
    el = el.parentElement;
  }
  return path;
}
