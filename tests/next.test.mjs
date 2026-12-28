import test from 'node:test';
import { strings } from '../ui/i18n.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nextStep, ACTIONS, REASONS, RISKS } from '../ui/item/next.js';
import { judge } from '../ui/item/verdict.js';
import { parseItem } from '../ui/item/parser.js';
import { en, fr } from './fixtures/items.mjs';

const data = JSON.parse(readFileSync(new URL('../ui/data/currencies.json', import.meta.url), 'utf8'));
const currencyIds = data.currencies.map((c) => c.id);

const line = (id, value = 10, kind = 'explicit') => ({ raw: `${id} ${value}`, kind, known: true, local: false, stats: [{ id, value }] });
const fill = (n) => Array.from({ length: n }, (_, i) => line('life', i + 1));
const sockets = (n) => ({ id: 'sockets', values: [n], raw: 'Châsses: S' });
const make = (rarity, lines = [], extra = {}) => ({
  lang: 'fr', rarity, itemClass: 'helmet', classText: '', name: null, base: 'Test', identified: true, corrupted: false,
  quality: null, itemLevel: 10, requires: { level: null, str: null, dex: null, int: null },
  properties: [], lines, notes: [], ...extra,
});
const result = (verdict, extra = {}) => ({ verdict, slot: 'helmet', reasons: [], unknown: [], warnings: [], details: [], others: [], ...extra });
const doubt = (...codes) => result('unknown', { unknown: codes.map((code) => ({ code })) });
const worn = result('equal', { already: true });
const step = (item, r, level = null) => nextStep({ item, result: r, level });
const DESTRUCTIVE = ['sell', 'salvage', 'leave'];

/** Toutes les combinaisons utiles, pour vérifier les règles de prudence une par une. */
function* everything() {
  const verdicts = [result('better'), result('equal'), result('worse'), worn, doubt('not_worn'), doubt('unknown_line'), doubt(), undefined,
    result('worse', { already: true }), result('worse', { others: [doubt('not_worn')] })];
  for (const rarity of ['normal', 'magic', 'rare', 'unique', null]) for (const n of [0, 1, 2, 3, 5, 6, 8]) {
    for (const identified of [true, false]) for (const corrupted of [true, false]) for (const extra of [{}, { quality: 12 }, { properties: [sockets(1)] }]) {
      for (const r of verdicts) yield [make(rarity, fill(n), { identified, corrupted, ...extra }), r];
    }
  }
}

test('non identifié : identifier d’abord, quel que soit le verdict', () => {
  for (const rarity of ['magic', 'rare', 'unique']) for (const r of [doubt('unidentified'), result('worse'), worn, undefined]) {
    assert.deepEqual(step(make(rarity, [], { identified: false }), r),
      { action: 'identify', currency: 'wisdom', reason: 'unidentified', risk: 'scroll_used' });
  }
});

test('améliorer un objet normal ou magique au moins équivalent', () => {
  for (const r of [result('better'), result('equal'), worn]) {
    assert.deepEqual(step(make('normal'), r), { action: 'improve', currency: 'transmutation', reason: 'normal_to_magic', risk: 'random_effect' });
    assert.deepEqual(step(make('magic', fill(1)), r), { action: 'improve', currency: 'augmentation', reason: 'magic_has_room', risk: 'random_effect' });
    assert.deepEqual(step(make('magic', [line('life'), line('res_fire')]), r), { action: 'improve', currency: 'regal', reason: 'magic_to_rare', risk: 'random_effect' });
  }
});

test('deux lignes qui peuvent venir d’un seul effet : l’étape sans perte', () => {
  const s = step(make('magic', [line('armour_inc'), line('life')]), result('better'));
  assert.deepEqual(s, { action: 'improve', currency: 'augmentation', reason: 'magic_maybe_room', risk: 'maybe_full' });
  assert.equal(step(make('magic', fill(3)), result('better')).currency, 'regal');
});

test('implicites, runes et enchantements ne sont pas des effets explicites', () => {
  const base = [line('res_fire', 20, 'implicit'), line('res_cold', 10, 'rune'), line('mana', 5, 'enchant')];
  assert.equal(step(make('normal', base), result('better')).currency, 'transmutation');
  assert.equal(step(make('magic', [...base, line('life')]), result('better')).currency, 'augmentation');
  assert.equal(step(make('rare', [...base, ...fill(5)]), worn).currency, 'exalted');
});

test('lignes incohérentes avec la rareté : garder', () => {
  assert.equal(step(make('normal', fill(1)), result('better')).reason, 'unclear_item');
  assert.equal(step(make('magic'), result('better')).reason, 'unclear_item');
  assert.equal(step(make('rare'), worn).reason, 'unclear_item');
});

test('rare : le porter d’abord ; orbe exalté seulement s’il est déjà porté et a de la place', () => {
  assert.deepEqual(step(make('rare', fill(4)), result('better')), { action: 'keep', currency: null, reason: 'better_wear_it', risk: 'keep_old_item' });
  assert.deepEqual(step(make('rare', fill(4)), result('equal')), { action: 'keep', currency: null, reason: 'equal_no_rush', risk: 'none' });
  assert.deepEqual(step(make('rare', fill(5)), worn), { action: 'improve', currency: 'exalted', reason: 'worn_rare_has_room', risk: 'costly_random' });
  assert.deepEqual(step(make('rare', fill(6)), worn), { action: 'keep', currency: null, reason: 'worn_rare_full', risk: 'none' });
});

test('moins bon : démonter seulement s’il y a quelque chose à récupérer', () => {
  for (const rarity of ['normal', 'magic', 'rare']) {
    const lines = rarity === 'normal' ? [] : fill(2);
    assert.deepEqual(step(make(rarity, lines, { properties: [sockets(1)] }), result('worse')), { action: 'salvage', currency: null, reason: 'worse_has_sockets', risk: 'irreversible' });
    assert.deepEqual(step(make(rarity, lines, { quality: 5 }), result('worse')), { action: 'salvage', currency: null, reason: 'worse_has_quality', risk: 'irreversible' });
  }
  for (const rarity of ['magic', 'rare']) for (const extra of [{}, { quality: 0 }, { quality: -5 }, { properties: [sockets(0)] }]) {
    assert.deepEqual(step(make(rarity, fill(2), extra), result('worse')), { action: 'sell', currency: null, reason: 'worse_sell', risk: 'irreversible' });
  }
  assert.deepEqual(step(make('normal'), result('worse')), { action: 'leave', currency: null, reason: 'worse_normal', risk: 'left_behind' });
});

test('verdict inconnu : garder et dire pourquoi, le motif le plus utile d’abord', () => {
  const cases = {
    no_priorities: 'doubt_priorities', not_worn: 'doubt_not_worn', unidentified: 'doubt_worn_unidentified', worn_unique: 'doubt_worn_unique',
    weapon_type: 'doubt_other_type', hands: 'doubt_other_type', off_type: 'doubt_other_type', reload: 'doubt_other_type',
    unknown_line: 'doubt_unread', worn_unknown_line: 'doubt_unread', unknown_rarity: 'doubt_unread', jamais_vu: 'doubt_other',
  };
  for (const [code, reason] of Object.entries(cases)) {
    for (const rarity of ['normal', 'magic', 'rare']) assert.deepEqual(step(make(rarity, fill(2)), doubt(code)), { action: 'keep', currency: null, reason, risk: 'none' });
  }
  assert.equal(step(make('rare', fill(2)), doubt('unknown_line', 'not_worn')).reason, 'doubt_not_worn');
  for (const r of [undefined, null, {}, { verdict: 'super' }]) assert.equal(step(make('rare', fill(2)), r).reason, 'doubt_other');
});

test('anneau moins bon à un seul emplacement connu : garder', () => {
  const ring = make('rare', fill(2), { itemClass: 'ring' });
  assert.equal(step(ring, result('worse', { others: [doubt('not_worn')] })).reason, 'doubt_other_slot');
  assert.equal(step(ring, result('worse', { others: [result('worse')] })).action, 'sell');
});

test('niveau ou attributs insuffisants : garder pour plus tard, sans dépenser d’orbe', () => {
  const later = make('magic', fill(1), { requires: { level: 20, str: null, dex: null, int: null } });
  assert.deepEqual(step(later, result('better'), 12), { action: 'keep', currency: null, reason: 'level_too_low', risk: 'none' });
  assert.equal(step(later, result('better'), 20).action, 'improve');
  assert.equal(step(later, result('better')).action, 'improve');
  assert.equal(step(later, result('better', { warnings: [{ code: 'level', need: 20, have: 12 }] })).reason, 'level_too_low');
  assert.equal(step(later, result('better', { warnings: [{ code: 'str', need: 20, have: 12 }] })).reason, 'attributes_too_low');
  assert.equal(step(later, worn, 12).action, 'improve');
});

test('unique et corrompu : garder', () => {
  for (const r of [doubt('unique'), worn, result('worse')]) {
    assert.deepEqual(step(make('unique', fill(3)), r), { action: 'keep', currency: null, reason: 'unique_read_sheet', risk: 'none' });
  }
  for (const r of [result('better'), result('equal'), worn]) {
    assert.deepEqual(step(make('magic', fill(1), { corrupted: true }), r), { action: 'keep', currency: null, reason: 'corrupted_locked', risk: 'none' });
  }
});

test('règles de prudence sur toutes les combinaisons', () => {
  const seen = new Set();
  for (const [item, r] of everything()) {
    const s = step(item, r);
    const label = JSON.stringify([item.rarity, item.lines.length, item.identified, item.corrupted, r, s]);
    seen.add(s.action);
    assert.deepEqual(Object.keys(s), ['action', 'currency', 'reason', 'risk'], label);
    assert.ok(ACTIONS.includes(s.action) && REASONS.includes(s.reason) && RISKS.includes(s.risk), label);
    assert.equal(s.currency !== null, ['improve', 'identify'].includes(s.action), label);
    if (s.currency) assert.ok(currencyIds.includes(s.currency), label);
    if (item.corrupted || item.rarity === 'unique' || !item.identified) assert.notEqual(s.action, 'improve', label);
    if (DESTRUCTIVE.includes(s.action)) {
      assert.equal(r.verdict, 'worse', label);
      assert.ok(!r.already && !r.others.length && item.identified && ['normal', 'magic', 'rare'].includes(item.rarity), label);
    }
    if (['sell', 'salvage'].includes(s.action)) assert.equal(s.risk, 'irreversible', label);
    if (s.currency === 'exalted') assert.ok(r.already && item.rarity === 'rare', label);
  }
  assert.deepEqual([...seen].sort(), [...ACTIONS].sort());
});

test('ce qui ne s’équipe pas : null', () => {
  for (const itemClass of ['currency', 'skill_gem', 'support_gem', 'charm', 'life_flask', 'jewel', 'waystone', 'inconnue', null]) {
    assert.equal(step(make('normal', [], { itemClass }), result('better')), null);
    assert.equal(step(make('rare', [], { itemClass, identified: false }), doubt('not_equipment')), null);
  }
  for (const rarity of ['gem', 'currency']) assert.equal(step(make(rarity), result('better')), null);
});

test('avec le vrai analyseur et le vrai verdict', () => {
  const profile = { id: 't', weights: { life: 3, res_cold: 3, dps_phys: 5, str: 2 } };
  for (const texts of [en, fr]) {
    const magic = parseItem(texts.magic).item;
    const rare = parseItem(texts.rare).item;
    const run = (item, gear) => step(item, judge({ item, gear, profile, player: null }));
    assert.equal(run(magic, {}).reason, 'doubt_not_worn');
    assert.equal(run(magic, { main: magic }).currency, 'regal');
    assert.equal(run(rare, { ring1: rare }).currency, 'exalted');
    assert.equal(run(parseItem(texts.unique).item, {}).reason, 'unique_read_sheet');
    // Deuxième anneau non enregistré : le premier ne suffit pas pour conseiller de vendre.
    const weak = { ...rare, name: 'Faible', lines: rare.lines.slice(0, 2) };
    assert.equal(run(weak, { ring1: rare }).reason, 'doubt_other_slot');
    assert.equal(run(weak, { ring1: rare, ring2: { ...rare, name: 'Autre' } }).action, 'sell');
  }
});

test('données hostiles : jamais d’exception, jamais de conseil destructeur ni de dépense', () => {
  const junk = [undefined, null, 0, NaN, '', 'x', [], {}, true, () => {}, { __proto__: null }];
  for (const x of junk) {
    assert.equal(nextStep(x), null);
    assert.equal(nextStep({ item: x, result: x, level: x }), null);
    for (const key of ['rarity', 'lines', 'identified', 'corrupted']) {
      if ((key === 'lines' && Array.isArray(x)) || (key === 'identified' && x === true) || (key === 'corrupted' && x === true)) continue;
      for (const r of [result('worse'), result('better'), worn]) {
        const s = step(make('rare', fill(3), { [key]: x }), r);
        assert.equal(s.action, 'keep', `${key} ${typeof x}`);
      }
    }
    for (const key of ['quality', 'properties', 'requires']) assert.ok(step(make('rare', fill(3), { [key]: x }), result('worse')));
    for (const key of ['unknown', 'others', 'warnings', 'already']) {
      for (const v of ['better', 'worse', 'unknown']) assert.ok(step(make('rare', fill(3)), result(v, { [key]: x })));
    }
    assert.ok(step(make('rare', [x, x]), result('worse')));
    assert.ok(step(make('magic', fill(1), { properties: [x] }), result('worse', { others: [x], warnings: [x] })));
    assert.ok(step(make('magic', fill(1)), doubt(x)));
    assert.ok(step(make('magic', fill(1)), result('better'), x));
  }
  assert.equal(step(make('rare', [null, ...fill(2)]), result('worse')).action, 'keep');
});

test('ne modifie pas ses entrées', () => {
  const [item, r] = [make('rare', fill(3)), result('worse')];
  const before = structuredClone([item, r]);
  step(item, r);
  assert.deepEqual([item, r], before);
});

test('currencies.json : liste, textes et sources', () => {
  assert.match(data.gameVersion, /^\d+\.\d+\.\d+$/);
  assert.match(data.checked, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual([...currencyIds].sort(), ['alchemy', 'annulment', 'artificer', 'augmentation', 'chaos', 'divine', 'exalted', 'regal',
    'scrap', 'transmutation', 'vaal', 'whetstone', 'wisdom']);
  for (const url of Object.values(data.sources)) assert.equal(new URL(url).protocol, 'https:');
  for (const c of data.currencies) {
    assert.ok(Object.hasOwn(data.sources, c.source), c.id);
    for (const lang of ['fr', 'en']) {
      assert.ok(c.names[lang]?.trim(), `${c.id} : nom ${lang}`);
      assert.ok(c.does[lang]?.trim() && c.does[lang].length <= 160, `${c.id} : does ${lang}`);
    }
    if ('confirm' in c) assert.equal(c.confirm, true);
  }
  assert.deepEqual(data.currencies.filter((c) => c.confirm).map((c) => c.id).sort(), ['alchemy', 'artificer', 'scrap', 'whetstone']);
});

test('chaque code a son texte dans l’interface', () => {
  for (const [prefix, codes] of [['do', ACTIONS], ['reason', REASONS], ['risk', RISKS]]) {
    for (const code of codes) assert.ok(strings.fr[`${prefix}_${code}`], `${prefix}_${code}`);
  }
});
