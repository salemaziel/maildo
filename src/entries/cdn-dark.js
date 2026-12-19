import appCss from '../app.css?inline';
import { maildo, registerBundledCss } from '../core/controller.js';
import { attachWindowGlobals } from '../core/globals.js';

registerBundledCss(appCss);
attachWindowGlobals();

maildo({
  initEvent: 'DOMContentLoaded',
  dark: true,
});
