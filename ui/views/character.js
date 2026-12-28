import { el, button } from '../dom.js';
import { store, t, tr, profile, profileName, weightIds, statInfo } from '../store.js';
import { allProfiles, setWeight, rename, removeProfile } from '../profile.js';
import { itemTitle } from './item.js';

const SLOTS = ['helmet', 'body', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2', 'main', 'off'];
const GROUPS = ['defence', 'resistance', 'damage', 'speed', 'resource', 'minion', 'attribute', 'other'];

export const profileSelect = (app) => el('label', { class: 'row' }, t('priorities'),
  el('select', { id: 'profile', onchange: (e) => app.update('profiles', { ...store.profiles, current: e.target.value }) },
    allProfiles(store.profiles, store.data.profiles).map((p) => el('option', { value: p.id, selected: p.id === store.profiles.current }, profileName(p)))));

function priorities(app) {
  const { data, profiles } = store;
  const current = profile();
  const change = (next) => app.update('profiles', next);
  const groupOf = (id) => data.stats.find((s) => s.id === id)?.group ?? 'damage';
  return el('div', { class: 'group first' },
    profileSelect(app),
    el('p', {}, current.hint ? tr(current.hint) : t('customHint')),
    !current.hint && el('label', { class: 'row' }, t('profileName'),
      el('input', { id: 'profile-name', type: 'text', maxlength: 40, value: current.name, onchange: (e) => change(rename(store.profiles, e.target.value)) })),
    !current.hint && button('profile-remove', t('removeProfile'), () => change(removeProfile(profiles, data.profiles)), { class: 'plain-button' }),
    el('details', { id: 'weights' }, el('summary', {}, t('adjust')),
      el('p', {}, t('adjustHint')),
      GROUPS.map((group) => el('details', { id: `weights-${group}` }, el('summary', {}, t(`group_${group}`)),
        weightIds().filter((id) => groupOf(id) === group).map((id) => {
          const output = el('output', {}, String(current.weights[id] ?? 0));
          return el('label', { class: 'weight' }, el('span', {}, statInfo(id).label),
            el('input', {
              id: `weight-${id}`, type: 'range', min: 0, max: 5, step: 1, value: current.weights[id] ?? 0,
              oninput: (e) => { output.textContent = e.target.value; },
              onchange: (e) => change(setWeight(store.profiles, data.profiles, id, Number(e.target.value), t('copyOf', { name: profileName(current) }))),
            }), output);
        })))));
}

function numbers(app) {
  const { player } = store;
  const field = (name, value, min, max, change) => el('label', { class: 'field' }, t(`player_${name}`),
    el('input', {
      id: `player-${name}`, type: 'number', min, max, value: value ?? '',
      onchange: (e) => {
        const x = e.target.value === '' || !e.target.validity.valid ? null : Number(e.target.value);
        app.update('player', change(Number.isInteger(x) ? x : null));
      },
    }));
  const own = (name) => field(name, player[name], name === 'level' ? 1 : 0, name === 'level' ? 100 : 9999, (x) => ({ ...store.player, [name]: x }));
  const resistance = (name) => field(name, player.resistances[name], -200, 300,
    (x) => ({ ...store.player, resistances: { ...store.player.resistances, [name]: x } }));
  return el('div', { class: 'group' }, el('strong', {}, t('myCharacter')), el('p', {}, t('characterHint')),
    el('div', { class: 'fields' }, ['level', 'str', 'dex', 'int'].map(own)),
    el('p', {}, t('resistancesHint')),
    el('div', { class: 'fields' }, ['fire', 'cold', 'lightning', 'chaos'].map(resistance)));
}

function worn(app) {
  const { gear } = store;
  const remove = (slot) => {
    const next = { ...gear };
    delete next[slot];
    app.update('gear', next);
  };
  return el('div', { class: 'group' }, el('strong', {}, t('gear')), el('p', {}, t('gearHint')),
    el('ul', { class: 'gear' }, SLOTS.map((slot) => el('li', {}, el('span', { class: 'sub' }, t(`slot_${slot}`)),
      gear[slot]
        ? [el('span', { class: gear[slot].rarity ? `rarity-${gear[slot].rarity}` : undefined }, itemTitle(gear[slot])),
          button(`remove-${slot}`, '×', () => remove(slot), { title: t('forget'), 'aria-label': `${t('forget')} ${t(`slot_${slot}`)}` })]
        : el('span', { class: 'sub' }, t('nothingWorn'))))));
}

export const characterView = (app) => [el('div', { class: 'scroll' }, el('div', { class: 'form' }, priorities(app), numbers(app), worn(app)))];
