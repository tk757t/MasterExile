import { WEAPONS, makeFilter, filterSummary } from '../filter.js';
import { el, button } from '../dom.js';
import { store, t, profile, profileName } from '../store.js';
import { saveFile, fileNotice } from './build.js';

const weapons = new Set();

export function filterView(app) {
  const current = profile();
  const name = profileName(current);
  const chosen = { profile: current, weapons: [...weapons] };
  const make = () => saveFile(app, 'filter', `MasterExile ${name}`,
    makeFilter({ ...chosen, name, date: new Date().toISOString().slice(0, 10) }));
  return [
    el('div', { class: 'head' }, el('h1', {}, t('filterTitle')), el('p', { class: 'sub' }, t('filterFor', { name }))),
    el('div', { class: 'scroll' }, el('div', { class: 'form' },
      el('div', { class: 'group first' }, el('p', {}, t('filterHint'))),
      el('div', { class: 'group' }, el('strong', {}, t('filterWeapons')),
        el('div', { class: 'checks' }, WEAPONS.map((w) => el('label', { class: 'check' },
          el('input', { id: `weapon-${w.id}`, type: 'checkbox', checked: weapons.has(w.id), onchange: (e) => { weapons[e.target.checked ? 'add' : 'delete'](w.id); app.render(); } }),
          t(`weapon_${w.id}`))))),
      el('div', { class: 'group' }, el('strong', {}, t('filterShows')),
        el('ul', { class: 'plain' }, filterSummary(chosen).map((code) => el('li', {}, t(`filter_${code}`)))), el('p', {}, t('filterNothingHidden'))),
      button('filter-save', t('filterSave'), make, { class: 'primary' }), fileNotice(),
      el('div', { class: 'group' }, el('strong', {}, t('filterEnable')),
        el('ol', { class: 'steps-list' }, ['filterStep1', 'filterStep2', 'filterStep3'].map((s) => el('li', {}, t(s)))), el('p', {}, t('filterUntested'))),
      el('div', { class: 'group' }, el('strong', {}, t('filterOther')), el('p', {}, t('filterOtherHint'))))),
    el('div', { class: 'nav' }, button('back', t('character'), () => app.show('character'))),
  ];
}
