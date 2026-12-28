import { el, button } from '../dom.js';
import { store, t, tr } from '../store.js';

const title = (id) => tr(store.data.cards.find((c) => c.id === id).title);

function card(app, c) {
  const part = (name) => c[name] && el('div', { class: 'fact' }, el('h2', {}, t(`card_${name}`)), el('p', {}, tr(c[name])));
  return [
    el('div', { class: 'head' }, el('h1', {}, tr(c.title)), c.confirm && el('p', { class: 'sub' }, t('toConfirm'))),
    el('div', { class: 'scroll facts' },
      part('what'),
      c.steps && el('div', { class: 'fact' }, el('h2', {}, t('card_steps')), el('ol', { class: 'steps-list' }, c.steps.map((s) => el('li', {}, tr(s))))),
      part('when'), part('mistake'),
      c.details && el('details', { id: 'card-details' }, el('summary', {}, t('card_details')), el('p', {}, tr(c.details))),
      c.id === 'death' || c.id === 'resistances' ? button('card-review', t('reviewResistances'), () => app.show('resistances'), { class: 'plain-button' }) : null,
      c.see?.length > 0 && el('div', { class: 'fact' }, el('h2', {}, t('card_see')),
        c.see.map((id) => button(`see-${id}`, title(id), () => app.openCard(id), { class: 'link' })))),
    el('div', { class: 'nav' }, button('card-back', t('allCards'), () => app.openCard(null))),
  ];
}

export function cardsView(app) {
  const { cards } = store.data;
  const open = cards.find((c) => c.id === store.card);
  if (open) return card(app, open);
  return [
    el('div', { class: 'head' }, el('h1', {}, t('cardsTitle'))),
    el('div', { class: 'scroll' }, el('ul', { class: 'route' }, cards.map((c) => el('li', {}, button(`card-${c.id}`, el('span', {}, tr(c.title)), () => app.openCard(c.id)))))),
  ];
}
