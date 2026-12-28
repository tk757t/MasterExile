import { go, toggle, key, permanentProgress, nextRequired } from '../guide.js';
import { el, button } from '../dom.js';
import { store, save, t, tr, shortcut } from '../store.js';
import { bonusRecap } from '../bonuses.js';
import { start, pause, elapsed, resetAct, formatTime } from '../timer.js';

/** Comment déverrouiller : par l'icône si le raccourci n'a pas pu être activé. */
export const lockHint = () => t(store.keyErrors.lock ? 'lockedHintTray' : 'lockedHint', { check: shortcut('check'), lock: shortcut('lock') });

function keyTrouble(app) {
  const broken = Object.keys(store.keyErrors);
  if (!broken.length || store.locked) return null;
  return el('p', { class: 'hint' }, `${t('keysBroken', { keys: broken.map(shortcut).join(', ') })} `,
    button('fix-keys', t('settings'), () => app.show('settings'), { class: 'plain-button' }));
}

const MISSED_SHOWN = 2;

function missedHint(app) {
  const { missed } = store;
  if (!missed.length) return null;
  return el('div', { class: 'hint', role: 'status' }, el('p', {}, el('strong', {}, t('missedTitle'))),
    missed.slice(0, MISSED_SHOWN).map((x) => el('p', {}, `${tr(x.step.reward)}${t('colon')}${tr(x.stage.name)}`)),
    missed.length > MISSED_SHOWN && el('p', {}, t('missedMore', { n: missed.length - MISSED_SHOWN })),
    !store.locked && el('p', { class: 'choices' }, button('missed-list', t('seeBonuses'), () => { app.dismissMissed(); app.show('route'); }),
      button('missed-ok', t('dismiss'), () => { app.dismissMissed(); app.render(); })));
}

/** Dernière étape d'un acte : proposer, une fois, de noter ses résistances. */
function actEndHint(app) {
  const { progress, seen, data: { stages } } = store;
  const { act } = stages[progress.stage];
  const id = `resistances/${act}`;
  if (stages[progress.stage + 1]?.act === act || seen.includes(id)) return null;
  return el('div', { class: 'hint' }, el('p', {}, t('actEnd', { n: act })),
    !store.locked && el('p', { class: 'choices' },
      button('act-end-review', t('reviewResistances'), () => { app.markSeen(id); app.show('resistances'); }),
      button('act-end-ignore', t('ignore'), () => app.markSeen(id))));
}

let ticking = null;

/** Chronomètre de l'acte affiché. L'horloge ne tourne que s'il est visible et lancé. */
function timerRow(app) {
  clearInterval(ticking);
  if (!store.settings.timer) return null;
  const { act } = store.data.stages[store.progress.stage];
  const show = () => formatTime(elapsed(store.timer, act, Date.now()));
  const time = el('span', { class: 'time', role: 'timer' }, show());
  const running = store.timer.running && store.timer.act === act;
  if (running) ticking = setInterval(() => { if (time.isConnected) time.textContent = show(); else clearInterval(ticking); }, 1000);
  const set = (next) => { app.setTimer(next); app.render(); };
  return el('div', { class: 'timer' }, el('span', { class: 'sub' }, t('act', { n: act })), time,
    !store.locked && button('timer-run', t(running ? 'timerPause' : 'timerStart'), () => set(running ? pause(store.timer, Date.now()) : start(store.timer, act, Date.now()))),
    !store.locked && button('timer-reset', t('timerReset'), (e) => {
      if (e.target.dataset.sure) { set(resetAct(store.timer, act, Date.now())); return; }
      e.target.dataset.sure = '1';
      e.target.textContent = t('timerResetSure');
    }));
}

export function guideView(app) {
  const { progress, settings, locked, blocked, data: { stages } } = store;
  const stage = stages[progress.stage];
  const info = stage.town ? t('town') : t('zoneLevel', { n: stage.level });
  const steps = stage.steps.filter((s) => settings.showOptional || !s.optional);
  return [
    el('div', { class: 'head' },
      el('h1', {}, tr(stage.name)),
      el('p', { class: 'sub' }, [t('act', { n: stage.act }), info, stage.optional && t('optional'), stage.group && t('anyOrder')].filter(Boolean).join(' · '))),
    timerRow(app),
    keyTrouble(app),
    missedHint(app),
    actEndHint(app),
    blocked && el('p', { class: 'hint', role: 'status' },
      t(blocked.remaining > 1 ? 'blockedMany' : 'blockedOne', { n: blocked.remaining, zone: tr(blocked.next.name), keys: shortcut('check') })),
    el('ul', { class: 'steps' }, steps.map((s) => {
      const tag = s.permanent ? t('permanent') : s.optional ? t('optional') : '';
      const extra = [[tag, s.reward && tr(s.reward)].filter(Boolean).join(t('colon')), s.confirm && t('toConfirm')].filter(Boolean).join(' · ');
      return el('li', {}, el('label', { class: 'step' },
        el('input', {
          id: `step-${s.id}`, type: 'checkbox', checked: Boolean(progress.done[key(stage, s)]),
          onchange: () => app.setProgress(toggle(store.progress, stages, store.progress.stage, s.id)),
        }),
        el('span', {}, el('span', { class: 'text' }, tr(s.text)),
          extra && el('small', { class: s.permanent ? 'bonus' : undefined }, extra))));
    })),
    progress.stage === stages.length - 1 && !nextRequired(progress, stages) && el('p', { class: 'hint' }, t('campaignEnd')),
    locked && el('p', { class: 'note' }, lockHint()),
    el('div', { class: 'nav' },
      button('prev', t('previous'), () => app.setProgress(go(progress, stages, progress.stage - 1)), { disabled: progress.stage === 0 }),
      button('route', t('stageOf', { a: progress.stage + 1, b: stages.length }), () => app.show('route'), { title: t('routeHint') }),
      button('next', t('next'), () => app.setProgress(go(progress, stages, progress.stage + 1)), { disabled: progress.stage === stages.length - 1 })),
  ];
}

function stageLine(app, s, i) {
  const { progress } = store;
  const done = s.steps.filter((x) => progress.done[key(s, x)]).length;
  // Un campement revient plusieurs fois : son premier objectif le distingue.
  const name = el('span', {}, tr(s.name), s.town && el('small', {}, tr(s.steps[0].text)));
  return el('li', {}, button(`stage-${s.id}`, name, () => {
    store.view = 'guide';
    app.setProgress(go(progress, store.data.stages, i));
    app.render();
  }, {
    'data-count': `${done}/${s.steps.length}`,
    class: done === s.steps.length ? 'complete' : undefined,
    'aria-current': i === progress.stage ? 'step' : undefined,
  }));
}

export function routeView(app) {
  const { progress, data: { stages } } = store;
  const p = permanentProgress(progress, stages);
  const recap = bonusRecap(progress, stages);
  const acts = [...new Set(stages.map((s) => s.act))];
  return [
    el('div', { class: 'head' }, el('h1', {}, t('routeTitle'))),
    el('div', { class: 'scroll' },
      el('details', { id: 'bonuses', class: 'recap' }, el('summary', {}, t('rewards', { a: p.done, b: p.total })),
        recap.map((group) => [
          el('h2', {}, `${t('act', { n: group.act })}${t('colon')}${group.done}/${group.total}`),
          el('ul', { class: 'plain' }, group.list.map((x) => el('li', { class: x.done ? 'got' : 'missing' },
            el('span', { 'aria-hidden': 'true' }, x.done ? '✓ ' : '○ '), `${tr(x.step.reward)} · ${tr(x.stage.name)}`,
            el('span', { class: 'hidden' }, ` (${t(x.done ? 'bonusGot' : 'bonusMissing')})`)))),
        ])),
      acts.map((act) => el('details', { id: `route-${act}`, class: 'recap', open: act === stages[progress.stage].act },
        el('summary', {}, t('act', { n: act })), el('ol', { class: 'route' }, stages.map((s, i) => s.act === act && stageLine(app, s, i)))))),
    el('div', { class: 'nav' }, button('back', t('backToGuide'), () => app.show('guide'))),
  ];
}
