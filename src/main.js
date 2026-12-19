import './app.css';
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
} from './core/controller.js';
import { attachWindowGlobals } from './core/globals.js';

attachWindowGlobals();
maildo({ loadCSS: false });

export {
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
};

export default maildo;
