// Logique du guide : fonctions pures, sans DOM ni accès au système.
// État : { stage: index de l'étape affichée, done: { "étape/objectif": true } }

export const newState = () => ({ stage: 0, done: {} });
export const key = (stage, step) => `${stage.id}/${step.id}`;
export const isRequired = (step) => !step.optional && !step.permanent;

const isDone = (stage, state) => (step) => Boolean(state.done[key(stage, step)]);
const requiredLeft = (stage, state) => stage.steps.filter((x) => isRequired(x) && !isDone(stage, state)(x));

/** Index de la prochaine étape non facultative si `zone` lui appartient, sinon -1. */
function nextIndexFor(state, stages, zone) {
  const next = stages.findIndex((s, i) => i > state.stage && !s.optional);
  return next !== -1 && stages[next].zones.includes(zone) ? next : -1;
}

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
  // Dans un groupe (îles de l'acte 4), l'ordre est libre : on suit le joueur dans les deux sens.
  const { group } = stages[state.stage];
  const inGroup = group ? stages.findIndex((s) => s.group === group && s.zones.includes(zoneId)) : -1;
  if (inGroup !== -1) return stages[state.stage].zones.includes(zoneId) ? state : go(state, stages, inGroup);
  const first = stages.findIndex((s) => s.zones.includes(zoneId));
  if (first > state.stage) return go(state, stages, first);
  const next = nextIndexFor(state, stages, zoneId);
  return next !== -1 && !nextRequired(state, stages) ? go(state, stages, next) : state;
}

/** Premier objectif obligatoire non coché de l'étape affichée, ou null. */
export function nextRequired(state, stages) {
  return requiredLeft(stages[state.stage], state)[0] ?? null;
}

/**
 * Coche l'objectif suivant, puis avance si l'obligatoire est fini et que le joueur est déjà
 * dans la zone suivante. Une seule étape au plus par appel ; rien à faire : même état.
 */
export function tickNext(state, stages, zone) {
  const step = nextRequired(state, stages);
  const ticked = step ? toggle(state, stages, state.stage, step.id) : state;
  // On part de l'étape d'origine : toggle a pu déjà avancer.
  const next = nextIndexFor(state, stages, zone);
  const finished = requiredLeft(stages[state.stage], ticked).length === 0;
  return next !== -1 && finished ? go(ticked, stages, next) : ticked;
}

/** Le joueur est déjà dans la zone suivante, mais des objectifs obligatoires retiennent le guide. */
export function blockedBy(state, stages, zone) {
  const stage = stages[state.stage];
  const next = nextIndexFor(state, stages, zone);
  const remaining = requiredLeft(stage, state).length;
  if (next === -1 || remaining === 0 || stage.zones.includes(zone)) return null;
  return { next: stages[next], remaining };
}

/** Récompenses permanentes : obtenues / total. */
export function permanentProgress(state, stages) {
  const all = stages.flatMap((s) => s.steps.filter((x) => x.permanent && x.reward).map((x) => key(s, x)));
  return { done: all.filter((k) => state.done[k]).length, total: all.length };
}
