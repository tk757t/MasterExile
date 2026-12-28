import { el, button } from '../dom.js';
import { store, t, tr } from '../store.js';
import { searchEntries } from '../search.js';

const CATEGORIES = ['mechanic', 'stat', 'item', 'currency', 'gem'];

/** Toutes les fiches, y compris celles déjà écrites ailleurs : statistiques, orbes et gemmes. */
export function allCards() {
  const { cards, stats, explain, currencies, gems } = store.data;
  const own = new Set(cards.map((c) => c.id));
  return [
    ...cards,
    ...stats.filter((s) => explain[s.id] && !own.has(s.id)).map((s) => ({ id: s.id, category: 'stat', title: s.label, what: explain[s.id].what, who: explain[s.id].who })),
    ...currencies.filter((c) => !own.has(c.id)).map((c) => ({ id: c.id, category: 'currency', title: c.names, what: c.does, confirm: c.confirm })),
    ...(gems.gems ?? []).filter((g) => !own.has(g.id)).map((g) => ({ id: g.id, category: 'gem', title: { fr: g.names.fr ?? g.names.en, en: g.names.en }, what: g.what, drawback: g.drawback, mistake: g.mistake })),
  ];
}

const PARTS = ['what', 'who', 'drawback', 'when', 'mistake'];

function card(app, c, cards) {
  const part = (name) => c[name] && el('div', { class: 'fact' }, el('h2', {}, t(`card_${name}`)), el('p', {}, tr(c[name])));
  const see = (c.see ?? []).map((id) => cards.find((x) => x.id === id)).filter(Boolean);
  return [
    el('div', { class: 'head' }, el('h1', {}, tr(c.title)),
      el('p', { class: 'sub' }, [t(`category_${c.category}`), c.confirm && t('toConfirm')].filter(Boolean).join(' · '))),
    el('div', { class: 'scroll facts' },
      part('what'), part('who'), part('drawback'),
      c.steps && el('div', { class: 'fact' }, el('h2', {}, t('card_steps')), el('ol', { class: 'steps-list' }, c.steps.map((s) => el('li', {}, tr(s))))),
      part('when'), part('mistake'),
      c.details && el('details', { id: 'card-details' }, el('summary', {}, t('card_details')), el('p', {}, tr(c.details))),
      ['death', 'resistances'].includes(c.id) && button('card-review', t('reviewResistances'), () => app.show('resistances'), { class: 'plain-button' }),
      see.length > 0 && el('div', { class: 'fact' }, el('h2', {}, t('card_see')),
        see.map((x) => button(`see-${x.id}`, tr(x.title), () => app.openCard(x.id), { class: 'link' })))),
    el('div', { class: 'nav' }, button('card-back', t('allCards'), () => app.openCard(null))),
  ];
}

export function cardsView(app) {
  const cards = allCards();
  const open = cards.find((c) => c.id === store.card);
  if (open) return card(app, open, cards);
  const entries = cards.map((c) => ({ card: c, title: tr(c.title), text: PARTS.map((p) => (c[p] ? tr(c[p]) : '')).join(' ') }));
  const line = ({ card: c, title }) => el('li', {}, button(`card-${c.id}`, el('span', {}, title), () => app.openCard(c.id)));
  const list = () => {
    const found = searchEntries(entries, store.cardQuery);
    if (!found.length) return [el('p', { class: 'note' }, t('noCard'))];
    // Une recherche classe par pertinence ; sinon, par catégorie.
    if (store.cardQuery.trim()) return [el('ul', { class: 'route' }, found.map(line))];
    return CATEGORIES.map((k) => [k, found.filter((e) => e.card.category === k)]).filter(([, group]) => group.length)
      .map(([k, group]) => el('details', { id: `cards-${k}`, class: 'recap' }, el('summary', {}, `${t(`category_${k}`)} (${group.length})`),
        el('ul', { class: 'route' }, group.map(line))));
  };
  const results = el('div', { 'aria-live': 'polite' }, list());
  return [
    el('div', { class: 'head' }, el('h1', {}, t('cardsTitle')),
      el('input', {
        id: 'card-search', type: 'text', class: 'search', placeholder: t('searchCards'), 'aria-label': t('searchCards'), value: store.cardQuery, spellcheck: 'false',
        oninput: (e) => { store.cardQuery = e.target.value; results.replaceChildren(...list()); },
      })),
    el('div', { class: 'scroll' }, results, el('p', { class: 'note' }, t('cardsCover'))),
  ];
}
