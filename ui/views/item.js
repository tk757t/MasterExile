import { slotsFor, wear } from '../item/gear.js';
import { judge } from '../item/verdict.js';
import { nextStep } from '../item/next.js';
import { explainGem } from '../item/gem.js';
import { normalize } from '../item/patterns.js';
import { adviceFor } from '../build.js';
import { levels } from './build.js';
import { el, button } from '../dom.js';
import { store, invoke, t, tr, shortcut, profile, profileName, statInfo, amount, number } from '../store.js';

const SIGNS = { better: '▲', equal: '＝', worse: '▼', unknown: '?' };
const SMALL = 1.5; // en dessous d'un point et demi, l'écart est dit « un peu »

export const itemTitle = (item) => item.name || item.base || item.classText;

function header(item) {
  const facts = [item.name && item.base, item.classText, item.rarity && t(`rarity_${item.rarity}`),
    item.requires.level && t('levelNeeded', { n: item.requires.level })];
  return el('div', { class: 'head' },
    el('h1', { class: item.rarity ? `rarity-${item.rarity}` : undefined }, itemTitle(item)),
    el('p', { class: 'sub' }, facts.filter(Boolean).join(' · ')));
}

const doubt = (u) => t(`doubt_${u.code}`, { raw: u.raw, slot: u.slot && t(`slot_${u.slot}`) });

/** Un seul message par motif ; les lignes non comprises sont regroupées. */
function doubts(unknown) {
  const byCode = new Map();
  for (const u of unknown) if (!byCode.has(u.code)) byCode.set(u.code, u);
  return [...byCode.values()].map((u) => el('li', {}, doubt(u)));
}

/** Au-delà de 75 %, une résistance ne sert plus : sans la fiche du joueur, on ne peut que le rappeler. */
const unknownResistance = ({ reasons }) => reasons.some((r) => r.id.startsWith('res_') && store.player.resistances[r.id.slice(4)] === null);

function verdictBlock(result) {
  const { verdict, reasons, unknown, warnings } = result;
  const lines = reasons.map((r) => el('li', { class: r.impact > 0 ? 'plus' : 'minus' },
    el('span', { class: 'sign', 'aria-hidden': 'true' }, r.impact > 0 ? '+' : '−'),
    el('span', {}, `${statInfo(r.id).label}${t('colon')}${amount(r.id, r.delta, true)}`,
      Math.abs(r.impact) < SMALL && el('small', {}, ` (${t('aLittle')})`))));
  return el('section', { class: `verdict ${verdict}`, role: 'status' },
    el('p', { class: 'answer' }, el('span', { class: 'sign', 'aria-hidden': 'true' }, SIGNS[verdict]),
      el('strong', {}, t(result.already ? 'verdict_already' : `verdict_${verdict}`))),
    result.already ? el('p', { class: 'sub' }, t('alreadyWorn', { slot: t(`slot_${result.slot}`) }))
      : verdict !== 'unknown' && el('p', { class: 'sub' }, t('estimate', { profile: profileName(profile()), slot: t(`slot_${result.slot}`) })),
    result.changed && el('p', { class: 'sub' }, t('changed', { slot: t(`slot_${result.changed}`) })),
    lines.length > 0 && el('ul', { class: 'reasons' }, lines),
    verdict === 'equal' && result.ignored.length > 0 && el('p', { class: 'sub' },
      t('ignored', { list: result.ignored.map((r) => `${statInfo(r.id).label} ${amount(r.id, r.delta, true)}`).join(', ') })),
    unknownResistance(result) && el('p', { class: 'sub' }, t('unknownResistances')),
    unknown.length > 0 && el('ul', { class: 'doubts' }, doubts(unknown)),
    warnings.map((w) => el('p', { class: 'warning' }, t(`need_${w.code}`, w))));
}

const currency = (id) => store.data.currencies.find((c) => c.id === id);

/** Une seule prochaine étape. Les doutes déjà listés sous le verdict ne sont pas répétés. */
function nextBlock(item, result) {
  const step = nextStep({ item, result, level: store.player.level });
  if (!step || (result.unknown.length && step.reason.startsWith('doubt_'))) return null;
  const orb = step.currency && currency(step.currency);
  return el('section', { class: 'next' },
    el('p', {}, el('strong', {}, t(`do_${step.action}`)), orb && `${t('colon')}${tr(orb.names)}`),
    el('p', {}, t(`reason_${step.reason}`)),
    step.risk !== 'none' && el('p', { class: 'sub' }, t(`risk_${step.risk}`)));
}

const explanation = (id) => {
  const text = store.data.explain[id];
  return text && [el('p', {}, tr(text.what)), el('p', { class: 'who' }, tr(text.who))];
};

function why(result) {
  if (!result.reasons.length) return [el('p', { class: 'sub' }, t('noReasons'))];
  return result.reasons.map((r) => el('div', { class: 'fact' },
    el('h2', {}, statInfo(r.id).label), explanation(r.id) ?? el('p', {}, t(`about_${r.id}`))));
}

function sheet(item) {
  const properties = item.properties.map((p) => el('li', {}, p.raw));
  return [
    ...item.lines.map((line) => el('div', { class: line.known ? 'fact' : 'fact unknown' },
      el('h2', {}, line.raw.trim()),
      line.known
        ? line.stats.map((s) => explanation(s.id))
        : el('p', {}, t('notUnderstood')))),
    properties.length > 0 && el('div', { class: 'fact' }, el('h2', {}, t('properties')), el('ul', { class: 'plain' }, properties)),
    item.notes.length > 0 && el('div', { class: 'fact' }, el('h2', {}, t('otherText')), item.notes.map((n) => el('p', {}, n))),
  ];
}

function detailsTable(result) {
  if (!result.details.length) return el('p', { class: 'sub' }, t('noDetails'));
  const cell = (text) => el('td', {}, text);
  return el('table', {},
    el('caption', {}, t('comparedWith', { slot: t(`slot_${result.slot}`) })),
    el('thead', {}, el('tr', {}, ['d_stat', 'd_before', 'd_after', 'd_delta', 'd_weight', 'd_impact'].map((k) => el('th', { scope: 'col' }, t(k))))),
    el('tbody', {}, result.details.map((d) => el('tr', {},
      el('th', { scope: 'row' }, statInfo(d.id).label, (d.capped || d.idle) && el('small', {}, ` ${t(d.idle ? 'idle' : 'capped')}`)),
      cell(amount(d.id, d.before)), cell(amount(d.id, d.after)), cell(amount(d.id, d.delta, true)),
      cell(String(d.weight)), cell(`${d.impact > 0 ? '+' : d.impact < 0 ? '−' : ''}${number(Math.abs(d.impact))}`)))));
}

function details(result) {
  return [detailsTable(result), ...(result.others ?? []).map((o) => (o.details.length
    ? [el('p', { class: 'sub' }, `${t(`slot_${o.slot}`)}${t('colon')}${t(`verdict_${o.verdict}`)}`), detailsTable(o)]
    : el('p', { class: 'sub' }, t('otherNotWorn', { slot: t(`slot_${o.slot}`) })))), el('p', { class: 'sub' }, t('detailsNote'))].flat();
}

async function saveExample(app) {
  try {
    store.notice = t('exampleSaved', { path: await invoke('save_example', { text: store.item.text }) });
  } catch {
    store.notice = t('exampleFailed');
  }
  app.render();
}

const footer = (app, extra = []) => [
  store.notice && el('p', { class: 'note selectable', role: 'status' }, store.notice),
  el('div', { class: 'actions' }, extra, store.item?.text && button('save-example', t('saveExample'), () => saveExample(app), { title: t('saveExampleHint') })),
];

function emptyView(app) {
  const { item } = store;
  return [
    el('div', { class: 'head' }, el('h1', {}, t(item ? `item_${item.error}` : 'itemTitle'))),
    el('p', { class: 'note' }, item?.error === 'unreadable' ? t('unreadableHelp') : t('itemHelp', { keys: shortcut('item') })),
    footer(app),
  ];
}

const ADVICE_SHOWN = 3;

/** Ce que l'auteur du build a écrit pour cet emplacement, tel quel. */
function buildAdvice(slots) {
  const advice = store.build && slots.length ? adviceFor(store.build, slots, store.player.level) : [];
  if (!advice.length) return null;
  return el('section', { class: 'next' }, el('p', {}, el('strong', {}, t('buildSays', { name: store.build.name || t('unnamedBuild') }))),
    advice.slice(0, ADVICE_SHOWN).map((a) => el('p', { class: 'long' },
      (slots.length > 1 || levels(a.levels)) && el('span', { class: 'who' }, `${t(`slot_${a.slot}`)}${levels(a.levels)}${t('colon')}`),
      [a.unique, a.text].filter(Boolean).join(' — '))),
    advice.length > ADVICE_SHOWN && el('p', { class: 'sub' }, t(store.player.level ? 'moreAdvice' : 'moreAdviceLevel', { n: advice.length - ADVICE_SHOWN })));
}

const isGem = (item) => item.rarity === 'gem' || ['skill_gem', 'support_gem', 'spirit_gem'].includes(item.itemClass);

/** Fiche d'une gemme : les inconvénients d'abord. Rien n'est inventé pour une gemme inconnue. */
function gemView(app, item) {
  const { data } = store;
  const gem = explainGem(item, data.gems);
  const section = (title, rows, cls = 'fact') => rows.length > 0 && el('div', { class: cls }, el('h2', {}, title), rows);
  const text = (raw) => el('p', {}, raw);
  return [
    header(item),
    el('div', { class: 'scroll facts' },
      section(t('gemDrawbacks'), [
        gem.known && el('p', {}, el('strong', {}, tr(gem.known.drawback))),
        ...gem.drawbacks.map((d) => [text(d.raw), el('p', { class: 'who' }, t(`drawback_${d.code}`))]).flat(),
      ].filter(Boolean), 'fact unknown'),
      !gem.known && !gem.drawbacks.length && el('p', { class: 'sub' }, t('gemNoDrawback')),
      section(t('gemWhat'), [gem.known && el('p', {}, tr(gem.known.what)), ...gem.effects.map(text)].filter(Boolean)),
      section(t('commonMistake'), [gem.known && el('p', {}, tr(gem.known.mistake)), ...gem.pitfalls.map((code) => el('p', {}, tr(data.gems.rules[code])))].filter(Boolean)),
      section(t('otherText'), gem.rest.map(text)),
      !gem.known && el('p', { class: 'sub' }, t('gemUnknown'))),
    store.locked ? itemLockedNote() : footer(app),
  ];
}

const itemLockedNote = () => el('p', { class: 'note' }, t('itemLockedHint', { item: shortcut('item'), lock: shortcut('lock') }));

export function itemView(app) {
  const item = store.item?.item;
  if (!item) return emptyView(app);
  if (isGem(item)) return gemView(app, item);
  const known = store.data.currencies.find((c) => [c.names.fr, c.names.en].some((n) => normalize(n) === normalize(itemTitle(item))));
  const slots = slotsFor(item);
  const result = judge({ item, gear: store.gear, profile: profile(), player: store.player });
  const comparable = slots.length > 0 || result.unknown[0].code === 'unknown_class';
  const tabs = comparable ? ['why', 'sheet', 'details'] : ['sheet'];
  const tab = store.itemTab ?? (comparable && result.verdict !== 'unknown' && !result.already ? 'why' : 'sheet');
  const body = { why: () => why(result), sheet: () => sheet(item), details: () => details(result) }[tab]();
  const wearIn = (slot) => {
    store.notice = t('nowWorn', { slot: t(`slot_${slot}`) });
    app.update('gear', wear(store.gear, slot, item));
  };
  return [
    header(item),
    known && el('section', { class: 'next' }, el('p', {}, tr(known.does)), known.confirm && el('p', { class: 'sub' }, t('toConfirm'))),
    comparable && verdictBlock(result),
    comparable && nextBlock(item, result),
    buildAdvice(slots),
    // Verrouillé : le verdict suffit s'il est connu ; sinon la fiche aide à décider.
    (!store.locked || tab === 'sheet') && [
      tabs.length > 1 && el('div', { class: 'tabs' }, tabs.map((x) => button(`item-${x}`, t(`tab_${x}`),
        () => { store.itemTab = x; app.render(); }, { 'aria-pressed': String(tab === x) }))),
      el('div', { class: 'scroll facts' }, body),
    ],
    store.locked
      ? itemLockedNote()
      : footer(app, slots.map((slot) => button(`wear-${slot}`,
        slots.length > 1 ? t('wearIn', { slot: t(`slot_${slot}`) }) : t('wear'), () => wearIn(slot), { class: 'primary' }))),
  ];
}
