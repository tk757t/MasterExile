import { reviewResistances } from '../resistances.js';
import { el, button } from '../dom.js';
import { store, save, t, tr, statInfo } from '../store.js';

const NAMES = ['fire', 'cold', 'lightning', 'chaos'];
const SLOTS_SHOWN = 4;
const points = (x) => `${x < 0 ? '−' : ''}${Math.abs(x)} %`;

function advice(r) {
  const parts = [t(`state_${r.state}`, { n: r.missing })];
  if (r.state !== 'capped' && r.state !== 'unknown' && r.slots.length) {
    parts.push(t('whereToLook', { slots: r.slots.slice(0, SLOTS_SHOWN).map((s) => t(`slot_${s}`)).join(', ') }));
  }
  return parts.join(' ');
}

function review() {
  const { data, player, gear, progress } = store;
  const { act } = data.stages[progress.stage];
  const result = reviewResistances({ data: data.resistances, player, gear, act });
  const first = result.list.find((r) => r.id === result.first);
  return [
    first && el('p', { class: 'hint' }, el('strong', {}, `${t('fixFirst')}${t('colon')}${statInfo(first.id).label}`), el('br'), t(`why_${first.state}`)),
    result.known && !first && el('p', { class: 'hint' }, t('allCapped')),
    el('ul', { class: 'resistances' }, result.list.filter((r) => r.state !== 'unknown').map((r) => el('li', { class: `state-${r.state}` },
      el('strong', {}, `${statInfo(r.id).label}${t('colon')}${points(r.value)}`),
      el('p', {}, advice(r)),
      result.nextPenalty < 0 && r.afterNext !== r.value && el('p', { class: 'sub' }, t('afterNext', { value: points(r.afterNext) }))))),
    result.act !== null && el('p', { class: 'sub' }, t('penaltyNow', { act: result.act, penalty: points(result.penalty) })),
    el('p', { class: 'sub' }, tr(data.resistances.notes)),
  ].filter(Boolean);
}

/** Bilan des résistances : le joueur recopie quatre valeurs, l'écran répond aussitôt. */
export function resistancesView(app) {
  const answer = el('div', { class: 'answer-area', 'aria-live': 'polite' }, review());
  const read = (name) => (e) => {
    const value = e.target.value === '' || !e.target.validity.valid ? null : Number(e.target.value);
    store.player = { ...store.player, resistances: { ...store.player.resistances, [name]: Number.isInteger(value) ? value : null } };
    save('player');
    answer.replaceChildren(...review());
  };
  return [
    el('div', { class: 'head' }, el('h1', {}, t('resistancesTitle')), el('p', { class: 'sub' }, t('resistancesHint'))),
    el('div', { class: 'scroll facts' },
      el('div', { class: 'fields' }, NAMES.map((name) => el('label', { class: 'field' }, t(`player_${name}`),
        el('input', { id: `player-${name}`, type: 'number', min: -200, max: 300, value: store.player.resistances[name] ?? '', oninput: read(name) })))),
      answer),
    el('div', { class: 'nav' }, button('back', t('backToGuide'), () => app.show('guide')), button('resistance-card', t('learnMore'), () => app.openCard('resistances'))),
  ];
}
