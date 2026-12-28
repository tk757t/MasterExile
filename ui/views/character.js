import { el, button } from '../dom.js';
import { store, t, tr, profile, profileName, weightIds, statInfo } from '../store.js';
import { allProfiles, setWeight, rename, removeProfile, addProfile } from '../profile.js';
import { exportProfile, importProfile } from '../backup.js';
import { openFile, saveFile, fail, fileNotice } from './build.js';
import { itemTitle } from './item.js';

const SLOTS = ['helmet', 'body', 'gloves', 'boots', 'belt', 'amulet', 'ring1', 'ring2', 'main', 'off'];
const GROUPS = ['defence', 'resistance', 'damage', 'speed', 'resource', 'minion', 'attribute', 'other'];

export const profileSelect = (app) => el('label', { class: 'row' }, t('priorities'),
  el('select', { id: 'profile', onchange: (e) => app.update('profiles', { ...store.profiles, current: e.target.value }) },
    allProfiles(store.profiles, store.data.profiles).map((p) => el('option', { value: p.id, selected: p.id === store.profiles.current }, profileName(p)))));

async function openProfile(app) {
  const text = await openFile(app, 'profile');
  if (text === null) return;
  const result = importProfile(text, weightIds());
  if (!result.ok) { fail(app, result.reason); return; }
  const next = addProfile(store.profiles, result.name, result.weights);
  if (next === store.profiles) { fail(app, 'too_many'); return; }
  store.fileNotice = { ok: true, id: 'profileImported' };
  app.update('profiles', next);
}

const tools = (app) => el('div', { class: 'group' }, el('strong', {}, t('buildAndLoot')),
  el('div', { class: 'choices' }, button('open-build', store.build ? (store.build.name || t('unnamedBuild')) : t('openBuildView'), () => app.show('build')),
    button('open-filter', t('filterTitle'), () => app.show('filter'))));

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
    el('div', { class: 'choices' },
      button('profile-export', t('profileExport'), () => {
        const p = profile(); // relu ici : le nom a pu changer depuis l'affichage
        saveFile(app, 'profile', profileName(p), exportProfile({ name: profileName(p), weights: p.weights }));
      }),
      button('profile-import', t('profileImport'), () => openProfile(app))),
    fileNotice(),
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
  return el('div', { class: 'group' }, el('strong', {}, t('myCharacter')), el('p', {}, t('characterHint')),
    el('div', { class: 'fields' }, ['level', 'str', 'dex', 'int'].map(own)),
    button('open-resistances', t('reviewResistances'), () => app.show('resistances'), { class: 'plain-button' }));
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

export const characterView = (app) => [el('div', { class: 'scroll' }, el('div', { class: 'form' }, priorities(app), tools(app), numbers(app), worn(app)))];
