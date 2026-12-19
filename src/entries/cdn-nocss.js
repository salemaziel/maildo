import { maildo } from '../core/controller.js';
import { attachWindowGlobals } from '../core/globals.js';

attachWindowGlobals();

maildo({
  initEvent: 'DOMContentLoaded',
  loadCSS: false,
});
