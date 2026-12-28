import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseBuild, restoreBuild, buildMentions, weightsFor, adviceFor } from '../ui/build.js';

const stats = JSON.parse(readFileSync(new URL('../ui/data/stats.json', import.meta.url), 'utf8'));

// Exemple fabriqué pour ces tests, sur la structure documentée par GGG (version 1, expérimentale).
const EXAMPLE = {
  name: 'Secousse <m>{ tranquille }',
  author: 'Pseudo',
  link: 'https://example.invalid/guide',
  description: 'Un build <red>{simple}.\nPrends de la vie et de l\'armure.',
  ascendancy: 'Warrior1',
  passives: ['melee1', { id: 'melee2', level_interval: [10, 40], weapon_set: 1, additional_text: 'Plus tard' }],
  skills: [
    'Metadata/Items/Gems/SkillGemIceNova',
    {
      id: 'Metadata/Items/Gems/SkillGemEarthquake', level_interval: [0, 100], additional_text: '<b>{Aptitude} principale',
      support_skills: ['Metadata/Items/Gems/SupportGemMartialTempo', { id: 'Metadata/Items/Gems/SupportGemConcussiveUnleash', level_interval: 20 }],
    },
  ],
  inventory_slots: [
    { inventory_id: 'Weapon1', level_interval: [0, 30], additional_text: 'Attack speed' },
    { inventory_id: 'Weapon1', level_interval: 31, unique_name: 'Masse inventée' },
    { inventory_id: 'Ring2', slot_x: 0, slot_y: 0, additional_text: 'Fire <rgb(255, 0, 0)>{and} cold res' },
    { inventory_id: 'Flask1', additional_text: 'Texte gardé' },
  ],
};
const parse = (x) => parseBuild(typeof x === 'string' ? x : JSON.stringify(x));
const minimal = (extra) => ({ name: 'x', skills: [], ...extra });
const textOf = (description) => parse(minimal({ description })).build.description;
const cited = (...descriptions) => buildMentions(parse(minimal({ description: descriptions.join('\n') })).build, stats);

test('build : exemple complet', () => {
  assert.deepEqual(parse(EXAMPLE), { ok: true, build: {
    name: 'Secousse tranquille', author: 'Pseudo', description: "Un build simple.\nPrends de la vie et de l'armure.",
    ascendancy: 'Warrior1', passives: 2,
    skills: [
      { id: 'Metadata/Items/Gems/SkillGemIceNova', name: 'Ice Nova', levels: null, text: '', supports: 0 },
      { id: 'Metadata/Items/Gems/SkillGemEarthquake', name: 'Earthquake', levels: [0, 100], text: 'Aptitude principale', supports: 2 },
    ],
    slots: [
      { slot: 'main', unique: null, text: 'Attack speed', levels: [0, 30] },
      { slot: 'main', unique: 'Masse inventée', text: '', levels: [31, 100] },
      { slot: 'ring2', unique: null, text: 'Fire and cold res', levels: null },
      { slot: null, unique: null, text: 'Texte gardé', levels: null },
    ],
  } });
});

test('build : le lien n’est jamais gardé', () => {
  assert.doesNotMatch(JSON.stringify(parse(EXAMPLE)), /example\.invalid|link/);
});

test('build : champs facultatifs absents ou nuls', () => {
  const empty = { name: 'x', author: null, description: '', ascendancy: null, passives: 0, skills: [], slots: [] };
  assert.deepEqual(parse({ name: 'x', passives: [] }), { ok: true, build: empty });
  assert.deepEqual(parse({ name: 'x', passives: null, skills: null, inventory_slots: [], author: null, description: null }), { ok: true, build: empty });
});

test('build : motifs de refus', () => {
  for (const t of ['', ' \n\t', '\ufeff', null, undefined, 3, {}]) assert.deepEqual(parseBuild(t), { ok: false, reason: 'empty' });
  for (const t of ['pas du json', '{', '{"name":', "{'name':1}", '\0']) assert.deepEqual(parseBuild(t), { ok: false, reason: 'not_json' });
  for (const x of ['null', '3', '"x"', '[]', '{}', { name: 'x' }, { skills: [] }, { name: 3, skills: [] }, { name: ['x'], skills: [] },
    { name: 'x', skills: 'a', passives: {}, inventory_slots: 4 }, { name: 'x', skills: null }]) {
    assert.deepEqual(parse(x), { ok: false, reason: 'not_build' }, JSON.stringify(x));
  }
  assert.equal(parse(`\ufeff${JSON.stringify(EXAMPLE)}`).ok, true);
});

test('build : 1 Mo au plus, en octets', () => {
  const sized = (n, c = ' ') => JSON.stringify(minimal()) + c.repeat(n);
  const base = sized(0).length;
  assert.equal(parseBuild(sized(1048576 - base)).ok, true);
  assert.deepEqual(parseBuild(sized(1048577 - base)), { ok: false, reason: 'too_big' });
  assert.deepEqual(parseBuild(JSON.stringify(minimal({ description: 'é'.repeat(600000) }))), { ok: false, reason: 'too_big' });
});

test('build : types faux partout, sans exception', () => {
  const junk = [null, true, 3, -1.5, '', 'x', [], [[]], {}, { id: 3 }, { id: null }, { id: 'a', support_skills: 'x' }, { inventory_id: {} }];
  for (const j of junk) {
    const { ok, build } = parse({ name: 'x', author: j, link: j, description: j, ascendancy: j, passives: junk, skills: [...junk, { id: 'a', level_interval: j, additional_text: j, support_skills: [j] }],
      inventory_slots: [...junk, { inventory_id: j, level_interval: j, unique_name: j, additional_text: j }, { inventory_id: 'Ring1', level_interval: j, unique_name: j, additional_text: j }] });
    assert.equal(ok, true);
    assert.deepEqual(restoreBuild(build), build);
    assert.equal(build.passives, 2);
    for (const s of build.skills) assert.ok(s.id && typeof s.text === 'string' && Number.isInteger(s.supports));
    buildMentions(build, stats);
    adviceFor(build, ['ring1'], 3);
  }
});

test('build : niveaux', () => {
  const levels = (level_interval) => parse(minimal({ skills: [{ id: 'a', level_interval }] })).build.skills[0].levels;
  assert.deepEqual(levels([5, 20]), [5, 20]);
  assert.deepEqual(levels([20, 5]), [5, 20]);
  assert.deepEqual(levels(12), [12, 100]);
  assert.deepEqual(levels([12]), [12, 100]);
  assert.deepEqual(levels([-5, 9999]), [0, 100]);
  for (const bad of [[], [1, 2, 3], ['1', '2'], [1.5, 3], '5', null, {}, [null, 4]]) assert.equal(levels(bad), null);
});

test('build : emplacements', () => {
  const slot = (inventory_id) => parse(minimal({ inventory_slots: [{ inventory_id, additional_text: 't' }] })).build.slots[0];
  const known = { Weapon1: 'main', Offhand1: 'off', BodyArmour1: 'body', Boots1: 'boots', Helm1: 'helmet', Gloves1: 'gloves', Belt1: 'belt', Ring1: 'ring1', Ring2: 'ring2', Amulet1: 'amulet' };
  for (const [id, expected] of Object.entries(known)) assert.equal(slot(id).slot, expected);
  // Weapon2 désigne peut-être le second jeu d'armes : pas de supposition.
  for (const id of ['Weapon2', 'Offhand2', '__proto__', 'constructor', '', 3]) assert.deepEqual(slot(id), { slot: null, unique: null, text: 't', levels: null });
});

test('build : noms d’aptitudes lisibles', () => {
  const name = (id) => parse(minimal({ skills: [id] })).build.skills[0].name;
  assert.equal(name('Metadata/Items/Gems/SkillGemEarthquake'), 'Earthquake');
  assert.equal(name('SkillGemHeraldOfAsh'), 'Herald Of Ash');
  assert.equal(name('Ice Nova'), 'Ice Nova');
  assert.equal(name('a/b/'), 'b');
  assert.equal(name('///'), '///');
});

test('build : balises retirées, texte gardé', () => {
  const cases = {
    '<m>{ Texte }': 'Texte',
    '<red>{a <rgb(255, 255, 255)>{b <b>{c}} d} e': 'a b c d e',
    'Un <m>{ mot }.': 'Un mot.',
    '<red>{jamais fermé': 'jamais fermé',
    '<red>{trop fermé}}} fin': 'trop fermé fin',
    '<red>sans accolade': 'sans accolade',
    '<red{oubli}': 'oubli',
    'fin coupée <rgb(255, 2': 'fin coupée',
    'vie < 50 et mana > 3': 'vie < 50 et mana > 3',
    'garde {ceci}': 'garde {ceci}',
    '<img src=x onerror=alert(1)>': '<img src=x onerror=alert(1)>',
  };
  for (const [raw, clean] of Object.entries(cases)) assert.equal(textOf(raw), clean);
  assert.equal(textOf('a\u202eb\u0000c\u200bd\r\ne\n\n\n\nf'), 'abcd\ne\n\nf');
  assert.equal(textOf('\ud800x'), 'x');
});

test('build : chaînes coupées proprement', () => {
  const long = textOf('mot '.repeat(5000));
  assert.ok(long.length <= 4000 && long.endsWith('mot…'));
  const emoji = textOf(`a${'😀'.repeat(5000)}`);
  assert.ok(emoji.length <= 4000 && emoji.isWellFormed());
  assert.ok(parse({ name: 'n'.repeat(9999), skills: [] }).build.name.length <= 100);
});

test('build : tableaux géants et imbrication profonde, sans blocage', () => {
  const start = performance.now();
  const big = parse({ name: 'x', passives: Array(200000).fill('a'), skills: Array(50000).fill('a') }).build;
  assert.equal(big.passives, 200000);
  assert.equal(big.skills.length, 100);
  assert.equal(parse(minimal({ inventory_slots: Array(10000).fill({ inventory_id: 'Ring1' }) })).build.slots.length, 100);
  const deep = '['.repeat(400000) + ']'.repeat(400000);
  assert.ok(['not_build', 'not_json'].includes(parseBuild(deep).reason));
  assert.doesNotThrow(() => parseBuild(`{"name":"x","skills":${deep}}`));
  for (const piece of ['<a>{', '<a', '<a(', '{', '}', '< ', ' ', '<a>\n', '-a', "'a", ' .']) {
    const { build } = parse(minimal({ description: piece.repeat(Math.floor(900000 / piece.length / (piece.includes('\n') ? 2 : 1))) }));
    buildMentions(build, stats);
  }
  assert.ok(performance.now() - start < 5000);
});

test('build : __proto__ ne pollue rien', () => {
  const { build } = parseBuild('{"name":"x","skills":[{"id":"a","__proto__":{"additional_text":"z"}}],"__proto__":{"author":"mal","polluted":1}}');
  assert.equal(build.author, null);
  assert.equal(build.skills[0].text, '');
  assert.equal({}.polluted, undefined);
  assert.equal(parseBuild('{"__proto__":{"name":"x","skills":[]}}').reason, 'not_build');
  assert.deepEqual(weightsFor({ life: 2 }, ['__proto__']), { life: 2 });
});

test('build : aller-retour par le stockage', () => {
  const builds = [EXAMPLE, minimal(), minimal({ description: 'mot '.repeat(5000), skills: [`x${'y'.repeat(900)}`, 'z'.repeat(90) + 'SkillGem/Aa'] }), minimal({ description: '< b>{x} <<m>{m}>{y' })];
  for (const raw of builds) {
    const { build } = parse(raw);
    assert.deepEqual(restoreBuild(JSON.parse(JSON.stringify(build))), build);
  }
});

test('build : un stockage abîmé est écarté ou réparé', () => {
  for (const raw of [null, undefined, 3, 'x', [], {}, { name: 'x' }, { name: 3, skills: [], slots: [] }, { name: 'x', skills: {}, slots: [] }]) assert.equal(restoreBuild(raw), null);
  assert.deepEqual(restoreBuild({
    name: 'x', author: 4, description: [], passives: -3, evil: 1,
    skills: [null, 'a', { id: 'SkillGemArc', name: 'Faux', levels: [9, 2], supports: 1.5 }],
    slots: [null, { slot: 'constructor', unique: 3, text: 't', levels: [0, 5, 6] }, { slot: 'ring1', levels: [1, 5] }],
  }), {
    name: 'x', author: null, description: '', ascendancy: null, passives: 0,
    skills: [{ id: 'SkillGemArc', name: 'Arc', levels: null, text: '', supports: 0 }],
    slots: [{ slot: null, unique: null, text: 't', levels: null }, { slot: 'ring1', unique: null, text: '', levels: [1, 5] }],
  });
});

test('mentions : chaque libellé, dans les deux langues, est reconnu', () => {
  for (const { id, label } of stats.stats) for (const text of [label.fr, label.en]) assert.ok(cited(text).includes(id), `${text} -> ${cited(text)}`);
});

test('mentions : synonymes courants', () => {
  const cases = {
    'Get life, mana and spirit': ['life', 'mana', 'spirit'],
    'Vie, mana et esprit': ['life', 'mana', 'spirit'],
    'fire res': ['res_fire'],
    'Fire, cold and lightning resistances': ['res_fire', 'res_cold', 'res_lightning'],
    'cold/chaos res': ['res_cold', 'res_chaos'],
    'Résistances au feu, au froid et à la foudre': ['res_fire', 'res_cold', 'res_lightning'],
    'résistance chaos': ['res_chaos'],
    'all res': ['res_all'],
    'Toutes les résistances': ['res_all'],
    'maximum fire resistance': ['max_res'],
    'Résistance au feu maximale': ['max_res'],
    'fire-res': ['res_fire'],
    'move speed': ['move_speed'],
    'attack and cast speed': ['attack_speed', 'cast_speed'],
    'Vitesse d’attaque': ['attack_speed'],
    'stack crit': ['crit_chance_inc', 'crit_chance_add'],
    'crit damage': ['crit_damage'],
    'armor + evasion': ['armour', 'evasion'],
    'ES or energy-shield': ['energy_shield'],
    'strength, dex, int': ['str', 'dex', 'int'],
    'Il faut de la force': ['str'],
    'minion damage and minion life': ['minion_damage', 'minion_life'],
    'gain mana on kill': ['mana_on_kill'],
    'life regen': ['life_regen'],
    'increased armour': ['armour_inc'],
    'au moins 2000 de vie': ['life'],
    'No armour. Get mana': ['mana'],
    'Nothing but life': ['life'],
  };
  for (const [text, ids] of Object.entries(cases)) assert.deepEqual(cited(text), ids, text);
});

test('mentions : pas de faux positif', () => {
  for (const text of ['lifetap', 'Life Tap', 'life-tap', 'manaforged', 'Romana', 'without life', 'no crit', 'No life, mana or armour', "Don't take life", 'You don’t need mana',
    'Life is useless', 'sans vie', 'pas de mana', 'ni vie ni mana', "La vie n'est pas utile", 'évite la vie', 'Reste en vie', 'tu es mort', 'TU ES MORT', 'life flask',
    'flacon de vie', 'mana cost', 'at 50% life', 'sous 35 % de vie', 'low life', 'quality of life', 'ignore enemy armour', 'penetrates fire resistance', 'body armour',
    'Force enemies back', 'The strengths of this build', 'fire damage', 'resistances', 'max res', 'Avoid: life, mana', 'Avoid:\n- life\n- mana', 'spirit gem', 'on fire', 'reduced mana cost',
    'zero life', '0 mana', 'non-crit', 'life instead of armour', 'the strength of this build', 'block', 'too much life', 'trop de vie', 'converts armour to evasion', 'Spirit Walker', 'life_total']) {
    assert.deepEqual(cited(text), [], text);
  }
  assert.deepEqual(cited('Avoid:\n- life\n\nTake mana'), ['mana']);
});

test('mentions : textes des emplacements et aptitudes, ordre et entrées abîmées', () => {
  assert.deepEqual(buildMentions(parse(EXAMPLE).build, stats), ['life', 'res_fire', 'res_cold', 'armour', 'attack_speed']);
  assert.deepEqual(buildMentions(parse(minimal({ skills: [{ id: 'SkillGemMana', additional_text: 'cast speed' }], inventory_slots: [{ inventory_id: 'Ring1', unique_name: 'Life' }] })).build, stats), ['cast_speed']);
  const { build } = parse(EXAMPLE);
  assert.deepEqual(buildMentions(build, stats.stats), buildMentions(build, stats));
  assert.deepEqual(buildMentions(build, [{ id: 'life', label: { fr: 'Vie' } }, null, {}]), ['life']);
  for (const bad of [null, undefined, {}, 'x']) {
    assert.deepEqual(buildMentions(bad, stats), []);
    assert.deepEqual(buildMentions(build, bad), []);
  }
});

test('poids : jamais diminués, 5 au plus, base intacte', () => {
  const base = Object.freeze({ life: 5, mana: 1, armour: 4, dps_phys: 0 });
  assert.deepEqual(weightsFor(base, ['life', 'mana', 'spirit', 'armour', 'mana']), { life: 5, mana: 4, armour: 4, dps_phys: 0, spirit: 4 });
  assert.deepEqual(weightsFor(base, []), base);
  for (let w = 0; w <= 5; w++) assert.equal(weightsFor({ life: w }, ['life']).life, Math.max(w, 4));
  assert.deepEqual(weightsFor(null, null), {});
  assert.deepEqual(weightsFor({ life: 9, mana: 'x' }, [3, null, 'mana']), { life: 5, mana: 4 });
});

test('poids : ce que le verdict répartit est réparti aussi', () => {
  assert.deepEqual(weightsFor({ res_fire: 5 }, ['res_all']), { res_fire: 5, res_all: 4, res_cold: 4, res_lightning: 4 });
  assert.deepEqual(weightsFor({}, ['all_attributes']), { all_attributes: 4, str: 4, dex: 4, int: 4 });
});

test('conseils : avec et sans niveau', () => {
  const { build } = parse(EXAMPLE);
  const early = 'Attack speed';
  const late = 'Masse inventée';
  const texts = (slots, level) => adviceFor(build, slots, level).map((a) => a.unique ?? a.text);
  assert.deepEqual(texts(['main'], 30), [early]);
  assert.deepEqual(texts(['main'], 31), [late]);
  for (const level of [null, undefined, 'x']) assert.deepEqual(texts(['main', 'off'], level), [early, late]);
  assert.deepEqual(adviceFor(build, ['ring1', 'ring2'], 5).map((a) => [a.slot, a.text]), [['ring2', 'Fire and cold res']]);
  for (const slots of [[], ['helmet'], [null], null, 'main']) assert.deepEqual(adviceFor(build, slots, 5), []);
  assert.deepEqual(adviceFor(null, ['main'], 5), []);
});

test('conseils : sans doublon ni entrée vide', () => {
  const same = { additional_text: 'Vie' };
  const { build } = parse(minimal({ inventory_slots: [{ inventory_id: 'Ring1', ...same }, { inventory_id: 'Ring2', ...same }, { inventory_id: 'Ring1' }] }));
  assert.deepEqual(adviceFor(build, ['ring1', 'ring2'], null), [{ slot: 'ring1', levels: null, unique: null, text: 'Vie' }]);
});

test('relecture : une statistique déconseillée n’est pas citée', () => {
  for (const text of ['Low priority: mana', 'Mana is the worst stat', 'Mana is a waste', 'Vous pouvez vous passer de vie']) {
    const { build } = parse(minimal({ inventory_slots: [{ inventory_id: 'Ring1', additional_text: text }] }));
    assert.deepEqual(buildMentions(build, stats), [], text);
  }
});
