const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Trap Tab / Shift+Tab keyboard focus inside the given modal container.
 * @param {KeyboardEvent} event
 * @param {HTMLElement | null} container
 */
export function trapTabKey(event, container) {
  if (event.key !== 'Tab' || !container) return;

  const focusables = /** @type {HTMLElement[]} */ (
    Array.from(container.querySelectorAll(FOCUSABLE_SELECTOR))
  );

  if (focusables.length === 0) {
    event.preventDefault();
    container.focus();
    return;
  }

  const first = focusables[0];
  const last = focusables[focusables.length - 1];
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || active === container || !container.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last || !container.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

/**
 * Return true if the keyboard event has a modifier key that should bypass single-key shortcuts.
 * @param {KeyboardEvent} event
 * @returns {boolean}
 */
export function hasModifierKey(event) {
  return event.ctrlKey || event.metaKey || event.altKey;
}
