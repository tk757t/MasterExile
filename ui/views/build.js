import { parseBuild, buildMentions, weightsFor } from '../build.js';
import { addProfile, allProfiles, currentProfile } from '../profile.js';
import { el, button } from '../dom.js';
import { store, t, statInfo, profileName, invoke } from '../store.js';

let dialogOpen = false;

/** Une seule fenêtre de Windows à la fois. L'ancien message disparaît dès qu'on en ouvre une autre. */
async function withDialog(app, run) {
  if (dialogOpen) return null;
  dialogOpen = true;
  store.fileNotice = null;
  app.render();
  try { return await run(); } finally { dialogOpen = false; }
}

/** Ouvre un fichier choisi par le joueur. Rend son texte, ou null ; une erreur devient un message. */
export const openFile = (app, kind) => withDialog(app, async () => {
  try {
    return (await invoke('open_file', { kind })) ?? null;
  } catch (error) {
    fail(app, ['too_big', 'not_text'].includes(error) ? error : 'other');
    return null;
  }
});
export const saveFile = (app, kind, name, text) => withDialog(app, async () => {
  try {
    if (await invoke('save_file', { kind, name, text })) store.fileNotice = { ok: true, id: 'fileSaved' };
  } catch (error) {
    fail(app, error === 'exists' ? 'exists' : 'write');
  }
  app.render();
});
export function fail(app, reason) {
  store.fileNotice = { ok: false, id: `file_${reason}` };
  app.render();
}
export const fileNotice = () => store.fileNotice
  && el('p', { class: store.fileNotice.ok ? 'note' : 'note error', role: 'status' }, t(store.fileNotice.id, store.fileNotice.vars));

let draft = null; // statistiques cochées pour le profil du build

export async function chooseBuild(app) {
  const text = await openFile(app, 'build');
  if (text === null) return;
  const parsed = parseBuild(text);
  if (!parsed.ok) { fail(app, parsed.reason); return; }
  draft = null;
  app.update('build', parsed.build);
  app.show('build');
}

export const levels = (range) => (range && !(range[0] <= 1 && range[1] >= 100) ? ` (${t('levels', { a: range[0], b: range[1] })})` : '');

/** Le fichier ne dit pas quelles statistiques comptent : le joueur confirme, MasterExile ne devine pas. */
function priorities(app, build) {
  const { data } = store;
  const mentions = buildMentions(build, data.stats);
  draft ??= { build, base: store.data.profiles.some((p) => p.id === store.profiles.current) ? store.profiles.current : data.profiles[0].id, stats: new Set(mentions) };
  const create = () => {
    const base = allProfiles(store.profiles, data.profiles).find((p) => p.id === draft.base);
    const next = addProfile(store.profiles, build.name || t('unnamedBuild'), weightsFor(base.weights, [...draft.stats]));
    if (next === store.profiles) { fail(app, 'too_many'); return; }
    store.fileNotice = { ok: true, id: 'buildProfileMade', vars: { name: profileName(currentProfile(next, data.profiles)) } };
    app.update('profiles', next);
  };
  return el('div', { class: 'group' }, el('strong', {}, t('buildPriorities')), el('p', {}, t('buildPrioritiesHint')),
    el('label', { class: 'row' }, t('startFrom'),
      el('select', { id: 'build-base', onchange: (e) => { draft.base = e.target.value; } },
        data.profiles.map((p) => el('option', { value: p.id, selected: p.id === draft.base }, profileName(p))))),
    el('p', {}, t(mentions.length ? 'buildMentions' : 'buildNoMention')),
    mentions.map((id) => el('label', { class: 'check' },
      el('input', { id: `mention-${id}`, type: 'checkbox', checked: draft.stats.has(id), onchange: (e) => draft.stats[e.target.checked ? 'add' : 'delete'](id) }),
      statInfo(id).label)),
    button('build-profile', t('makeBuildProfile'), create, { class: 'primary' }), fileNotice());
}

export function buildView(app) {
  const { build } = store;
  if (!build) return [el('div', { class: 'head' }, el('h1', {}, t('buildTitle'))), el('p', { class: 'note' }, t('buildHint')), fileNotice(),
    el('div', { class: 'nav' }, button('back', t('character'), () => app.show('character')), button('build-open', t('openBuild'), () => chooseBuild(app)))];
  if (draft && draft.build !== build) draft = null;
  const facts = [build.author && t('by', { name: build.author }), build.ascendancy].filter(Boolean).join(' · ');
  return [
    el('div', { class: 'head' }, el('h1', {}, build.name || t('unnamedBuild')), facts && el('p', { class: 'sub' }, facts)),
    el('div', { class: 'scroll' }, el('div', { class: 'form' },
      el('div', { class: 'group first' }, build.description && el('p', { class: 'long' }, build.description), el('p', {}, t('buildExperimental'))),
      priorities(app, build),
      build.slots.length > 0 && el('div', { class: 'group' }, el('strong', {}, t('buildGear')),
        el('ul', { class: 'plain' }, build.slots.filter((s) => s.unique || s.text).map((s) => el('li', { class: 'advice' },
          el('strong', {}, `${s.slot ? t(`slot_${s.slot}`) : t('otherSlot')}${levels(s.levels)}`), el('p', {}, [s.unique, s.text].filter(Boolean).join(' — ')))))),
      build.skills.length > 0 && el('div', { class: 'group' }, el('strong', {}, t('buildSkills')),
        el('ul', { class: 'plain' }, build.skills.map((s) => el('li', { class: 'advice' }, `${s.name}${levels(s.levels)}`, s.text && el('p', {}, s.text))))),
    )),
    el('div', { class: 'nav' }, button('back', t('character'), () => app.show('character')),
      button('build-forget', t('forgetBuild'), () => app.update('build', null)), button('build-open', t('openOther'), () => chooseBuild(app))),
  ];
}
