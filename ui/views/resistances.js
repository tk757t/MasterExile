import { reviewResistances } from '../resistances.js';
import { el, button } from '../dom.js';
import { store, save, t, tr, statInfo, amount } from '../store.js';

const NAMES = ['fire', 'cold', 'lightning', 'chaos'];
const SLOTS_SHOWN = 4;
const points = (x) => amount('res_fire', x);
const AFTER = 7; // après la campagne, le malus final
let chosen = null; // { act, guide } : le choix ne vaut que tant que le guide reste dans le même acte
const guideAct = () => store.data.stages[store.progress.stage].act;
const actNow = () => (chosen?.guide === guideAct() ? chosen.act : guideAct());

function advice(r) {
  const parts = [t(`state_${r.state}`, { n: r.missing })];
  if (r.state !== 'capped' && r.state !== 'unknown' && r.slots.length) {
    parts.push(t('whereToLook', { slots: r.slots.slice(0, SLOTS_SHOWN).map((s) => t(`slot_${s}`)).join(', ') }));
  }
  return parts.join(' ');
}

function review() {
  const { data, player, gear } = store;
  const act = actNow();
  const result = reviewResistances({ data: data.resistances, player, gear, act });
  const first = result.list.find((r) => r.id === result.first);
  const missing = result.list.filter((r) => r.state === 'unknown').map((r) => statInfo(r.id).label);
  const chaos = result.list.find((r) => r.id === 'res_chaos');
  return [
    first && el('p', { class: 'hint' }, el('strong', {}, `${t('fixFirst')}${t('colon')}${statInfo(first.id).label}`), el('br'), t(`why_${first.state}`)),
    chaos.state === 'negative' && first !== chaos && el('p', { class: 'hint' }, t('chaosNegative')),
    result.known && missing.length > 0 && el('p', { class: 'sub' }, t('alsoEnter', { list: missing.join(', ') })),
    !first && !missing.length && el('p', { class: 'hint' }, t('allCapped')),
    el('ul', { class: 'resistances' }, result.list.filter((r) => r.state !== 'unknown').map((r) => el('li', { class: `state-${r.state}` },
      el('strong', {}, `${statInfo(r.id).label}${t('colon')}${points(r.value)}`),
      el('p', {}, advice(r)),
      result.nextPenalty < 0 && r.afterNext !== r.value && el('p', { class: 'sub' }, t('afterNext', { value: points(r.afterNext) }))))),
    result.act !== null && el('p', { class: 'sub' }, t(result.act >= AFTER ? 'penaltyAfter' : 'penaltyNow', { act: result.act, penalty: points(result.penalty) })),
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
      el('label', { class: 'row' }, t('whichAct'),
        el('select', { id: 'which-act', onchange: (e) => { chosen = { act: Number(e.target.value), guide: guideAct() }; answer.replaceChildren(...review()); } },
          [1, 2, 3, 4, 5, 6, AFTER].map((n) => el('option', { value: n, selected: n === actNow() },
            n === AFTER ? t('afterCampaign') : t('act', { n }))))),
      answer),
    el('div', { class: 'nav' }, button('back', t('backToGuide'), () => app.show('guide')), button('resistance-card', t('learnMore'), () => app.openCard('resistances'))),
  ];
}
