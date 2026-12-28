// Logique du guide : fonctions pures, sans DOM ni accès au système.
// État : { stage: index de l'étape affichée, done: { "étape/objectif": true } }

export const newState = () => ({ stage: 0, done: {} });
export const key = (stage, step) => `${stage.id}/${step.id}`;
export const isRequired = (step) => !step.optional && !step.permanent;

const isDone = (stage, state) => (step) => Boolean(state.done[key(stage, step)]);
const requiredDone = (stage, state) => stage.steps.filter(isRequired).every(isDone(stage, state));

/** Rend utilisable un état relu du disque, même abîmé ou d'une autre version. */
export function restore(raw, stages) {
  if (!raw || typeof raw !== 'object') return newState();
  const known = new Set(stages.flatMap((s) => s.steps.map((x) => key(s, x))));
  const done = {};
  for (const k of Object.keys(raw.done ?? {})) if (known.has(k) && raw.done[k] === true) done[k] = true;
  const stage = Number.isInteger(raw.stage) ? raw.stage : 0;
  return { stage: Math.min(Math.max(stage, 0), stages.length - 1), done };
}

export function go(state, stages, index) {
  return { ...state, stage: Math.min(Math.max(index, 0), stages.length - 1) };
}

/** Coche ou décoche. Quand tout est coché dans l'étape affichée, passe à la suivante. */
export function toggle(state, stages, stageIndex, stepId) {
  const stage = stages[stageIndex];
  const k = key(stage, { id: stepId });
  const done = { ...state.done };
  if (done[k]) delete done[k];
  else done[k] = true;
  const next = { ...state, done };
  const complete = done[k] && stageIndex === state.stage && stage.steps.every(isDone(stage, next));
  return complete ? go(next, stages, stageIndex + 1) : next;
}

/**
 * Le joueur entre dans une zone. On n'avance que si c'est certain :
 * - zone jamais vue sur la route : il a forcément progressé ;
 * - zone déjà vue (retour) : seulement si les objectifs requis sont cochés.
 * On ne recule jamais : repasser au campement ne change pas l'étape.
 */
export function enterZone(state, stages, zoneId) {
  const first = stages.findIndex((s) => s.zones.includes(zoneId));
  if (first > state.stage) return go(state, stages, first);
  const next = stages.findIndex((s, i) => i > state.stage && !s.optional);
  if (next !== -1 && stages[next].zones.includes(zoneId) && requiredDone(stages[state.stage], state)) {
    return go(state, stages, next);
  }
  return state;
}

/** Récompenses permanentes : obtenues / total. */
export function permanentProgress(state, stages) {
  const all = stages.flatMap((s) => s.steps.filter((x) => x.permanent && x.reward).map((x) => key(s, x)));
  return { done: all.filter((k) => state.done[k]).length, total: all.length };
}
