// Theme of the website pages: dark only, as on the sister site neurosync.ptomar.com (sessions set their own theme from
// the protocol). body[data-ui="site"] marks a website page; the session runner removes it, so the site styling never
// reaches the participant screens.
export const uiTheme = () => 'dark';
export const applyUiTheme = () => { document.body.dataset.theme = 'dark'; document.body.dataset.ui = 'site'; };
export const leaveSite = () => { delete document.body.dataset.ui; };
