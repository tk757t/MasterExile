import { go, toggle, key, permanentProgress } from '../guide.js';
import { el, button } from '../dom.js';
import { store, t, tr, shortcut } from '../store.js';

/** Comment déverrouiller : par l'icône si le raccourci n'a pas pu être activé. */
export const lockHint = () => t(store.keyErrors.lock ? 'lockedHintTray' : 'lockedHint', { check: shortcut('check'), lock: shortcut('lock') });

function keyTrouble(app) {
  const broken = Object.keys(store.keyErrors);
  if (!broken.length || store.locked) return null;
  return el('p', { class: 'hint' }, `${t('keysBroken', { keys: broken.map(shortcut).join(', ') })} `,
    button('fix-keys', t('settings'), () => app.show('settings'), { class: 'plain-button' }));
}

export function guideView(app) {
  const { progress, settings, locked, blocked, data: { stages } } = store;
  const stage = stages[progress.stage];
  const info = stage.town ? t('town') : t('zoneLevel', { n: stage.level });
  const steps = stage.steps.filter((s) => settings.showOptional || !s.optional);
  return [
    el('div', { class: 'head' },
      el('h1', {}, tr(stage.name)),
      el('p', { class: 'sub' }, `${t('act')} · ${info}${stage.optional ? ` · ${t('optional')}` : ''}`)),
    keyTrouble(app),
    blocked && el('p', { class: 'hint', role: 'status' },
      t(blocked.remaining > 1 ? 'blockedMany' : 'blockedOne', { n: blocked.remaining, zone: tr(blocked.next.name), keys: shortcut('check') })),
    el('ul', { class: 'steps' }, steps.map((s) => {
      const tag = s.permanent ? t('permanent') : s.optional ? t('optional') : '';
      const extra = [tag, s.reward && tr(s.reward)].filter(Boolean).join(t('colon'));
      return el('li', {}, el('label', { class: 'step' },
        el('input', {
          id: `step-${s.id}`, type: 'checkbox', checked: Boolean(progress.done[key(stage, s)]),
          onchange: () => app.setProgress(toggle(store.progress, stages, store.progress.stage, s.id)),
        }),
        el('span', {}, el('span', { class: 'text' }, tr(s.text)),
          extra && el('small', { class: s.permanent ? 'bonus' : undefined }, extra))));
    })),
    locked && el('p', { class: 'note' }, lockHint()),
    el('div', { class: 'nav' },
      button('prev', t('previous'), () => app.setProgress(go(progress, stages, progress.stage - 1)), { disabled: progress.stage === 0 }),
      button('route', t('stageOf', { a: progress.stage + 1, b: stages.length }), () => app.show('route'), { title: t('routeHint') }),
      button('next', t('next'), () => app.setProgress(go(progress, stages, progress.stage + 1)), { disabled: progress.stage === stages.length - 1 })),
  ];
}

export function routeView(app) {
  const { progress, data: { stages } } = store;
  const p = permanentProgress(progress, stages);
  return [
    el('div', { class: 'head' }, el('p', { class: 'sub' }, t('rewards', { a: p.done, b: p.total }))),
    el('div', { class: 'scroll' }, el('ol', { class: 'route' }, stages.map((s, i) => {
      const done = s.steps.filter((x) => progress.done[key(s, x)]).length;
      return el('li', {}, button(`stage-${s.id}`, el('span', {}, tr(s.name)), () => {
        store.view = 'guide';
        app.setProgress(go(progress, stages, i));
        app.render();
      }, {
        'data-count': `${done}/${s.steps.length}`,
        class: done === s.steps.length ? 'complete' : undefined,
        'aria-current': i === progress.stage ? 'step' : undefined,
      }));
    }))),
    el('div', { class: 'nav' }, button('back', t('backToGuide'), () => app.show('guide'))),
  ];
}
