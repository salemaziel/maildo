import {
  destroyMaildo,
  getMaildoTypeByElement,
  maildo,
  maildoClickListener,
  maildoClose,
  maildoDirectRender,
  maildoPreRender,
  maildoRender,
  maildoValidateEmail,
  maildoValidateTel,
} from './controller.js';

/**
 * Expose maildo functions on window, plus legacy mailgo aliases as drop-in fallbacks.
 */
export function attachWindowGlobals() {
  if (typeof window === 'undefined') return;
  const win = /** @type {any} */ (window);

  // Primary maildo globals
  win.maildo = maildo;
  win.getMaildoTypeByElement = getMaildoTypeByElement;
  win.maildoClickListener = maildoClickListener;
  win.maildoCheckRender = maildoClickListener;
  win.maildoPreRender = maildoPreRender;
  win.maildoDirectRender = maildoDirectRender;
  win.maildoRender = maildoRender;
  win.maildoClose = maildoClose;
  win.maildoValidateEmail = maildoValidateEmail;
  win.maildoValidateTel = maildoValidateTel;
  win.destroyMaildo = destroyMaildo;

  // Legacy mailgo drop-in compatibility aliases (only if not already defined)
  const legacyMap = {
    mailgo: maildo,
    getMailgoTypeByElement: getMaildoTypeByElement,
    mailgoClickListener: maildoClickListener,
    mailgoCheckRender: maildoClickListener,
    mailgoPreRender: maildoPreRender,
    mailgoDirectRender: maildoDirectRender,
    mailgoRender: maildoRender,
    mailgoValidateEmail: maildoValidateEmail,
  };

  for (const [key, fn] of Object.entries(legacyMap)) {
    if (typeof win[key] === 'undefined') {
      win[key] = fn;
    }
  }
}
