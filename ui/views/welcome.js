import { el, button } from '../dom.js';
import { store, t } from '../store.js';
import { lockHint } from './guide.js';
import { profileSelect } from './character.js';
import { languageSelect, shortcutList, trackingFields } from './settings.js';

let page = 0;

/** Premier lancement : trois écrans, qu'on peut passer. */
export function welcomeView(app) {
  const pages = [
    () => [el('p', {}, t('welcomeIntro')), languageSelect(app), profileSelect(app), el('p', {}, t('welcomeProfile')), el('p', {}, t('autoHideInfo'))],
    () => [el('p', {}, t('welcomeKeys')), shortcutList(app)],
    () => [el('p', {}, t('welcomeTracking')), trackingFields(app)],
  ];
  const finish = () => { page = 0; store.notice = null; app.set('welcomed', true); app.show('guide'); };
  const turn = (by) => () => { page += by; app.render(); };
  const last = page === pages.length - 1;
  return [
    el('div', { class: 'head' }, el('h1', {}, t(`welcome${page + 1}`)), el('p', { class: 'sub' }, t('welcomePage', { a: page + 1, b: pages.length }))),
    el('div', { class: 'scroll' }, el('div', { class: 'form' }, el('div', { class: 'group first' }, pages[page]()))),
    store.notice && el('p', { class: 'hint', role: 'status' }, store.notice),
    store.locked && el('p', { class: 'note' }, lockHint()),
    el('div', { class: 'nav' },
      page ? button('welcome-back', t('previous'), turn(-1)) : button('welcome-skip', t('skip'), finish),
      last ? button('welcome-end', t('startGuide'), finish, { class: 'primary' }) : button('welcome-next', t('next'), turn(1), { class: 'primary' })),
  ];
}
