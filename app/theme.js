// Theme of the researcher pages: dark by default, light on request (sessions set their own theme from the protocol).
// body[data-ui="site"] marks a website page; the session runner removes it, so the site styling never reaches the
// participant screens.
import { getPref, setPref } from './storage.js';

export const uiTheme = () => getPref('ui_theme', 'dark');
export const applyUiTheme = () => { document.body.dataset.theme = uiTheme(); document.body.dataset.ui = 'site'; };
export const leaveSite = () => { delete document.body.dataset.ui; };
export function toggleTheme() {
  setPref('ui_theme', uiTheme() === 'dark' ? 'light' : 'dark');
  applyUiTheme();
  window.dispatchEvent(new HashChangeEvent('hashchange'));       // redraw the current page
}
