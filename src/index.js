import appCss from './app.css?inline';
import {
  destroyMaildo,
  getMaildoTypeByElement,
  maildo,
  maildoClickListener,
  maildoClose,
  maildoDirectRender,
  maildoIsShowing,
  maildoPreRender,
  maildoRender,
  maildoValidateEmail,
  maildoValidateTel,
  registerBundledCss,
} from './core/controller.js';
import { attachWindowGlobals } from './core/globals.js';

registerBundledCss(appCss);
attachWindowGlobals();

const start = maildo;
const maildoCheckRender = maildoClickListener;

// Legacy mailgo named aliases for drop-in npm migration
const mailgo = maildo;
const getMailgoTypeByElement = getMaildoTypeByElement;
const mailgoClickListener = maildoClickListener;
const mailgoCheckRender = maildoClickListener;
const mailgoPreRender = maildoPreRender;
const mailgoDirectRender = maildoDirectRender;
const mailgoRender = maildoRender;
const mailgoValidateEmail = maildoValidateEmail;

export {
  destroyMaildo,
  getMaildoTypeByElement,
  getMailgoTypeByElement,
  maildo,
  maildoCheckRender,
  maildoClickListener,
  maildoClose,
  maildoDirectRender,
  maildoIsShowing,
  maildoPreRender,
  maildoRender,
  maildoValidateEmail,
  maildoValidateTel,
  mailgo,
  mailgoCheckRender,
  mailgoClickListener,
  mailgoDirectRender,
  mailgoPreRender,
  mailgoRender,
  mailgoValidateEmail,
  start,
};

export default maildo;
