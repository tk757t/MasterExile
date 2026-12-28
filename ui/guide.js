// Logique du guide : fonctions pures, sans DOM ni accès au système.
// État : { stage: index de l'étape affichée, done: { "étape/objectif": true } }

export const newState = () => ({ stage: 0, done: {} });
export const key = (stage, step) => `${stage.id}/${step.id}`;
export const isRequired = (step) => !step.optional && !step.permanent;

const isDone = (stage, state) => (step) => Boolean(state.done[key(stage, step)]);
const requiredLeft = (stage, state) => stage.steps.filter((x) => isRequired(x) && !isDone(stage, state)(x));

const inGroupOf = (stage) => (s) => Boolean(stage.group) && s.group === stage.group;

/** Étapes du groupe affiché, ou l'étape seule, où il reste des objectifs obligatoires. */
const unfinished = (state, stages) => stages.filter((s) => (s === stages[state.stage] || inGroupOf(stages[state.stage])(s))
  && requiredLeft(s, state).length > 0);

/**
 * Index de la prochaine étape non facultative si `zone` lui appartient, sinon -1.
 * On ne sort d'un groupe que lorsqu'il est fini : repasser au campement entre deux îles ne compte pas.
 */
function nextIndexFor(state, stages, zone) {
  const together = inGroupOf(stages[state.stage]);
  if (stages[state.stage].group && unfinished(state, stages).some((s) => s !== stages[state.stage])) return -1;
  const next = stages.findIndex((s, i) => i > state.stage && !s.optional && !together(s));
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
  if (!complete) return next;
  // Un acte précédent peut être déjà fait : on saute ce qui est entièrement coché.
  const after = stages.findIndex((s, i) => i > stageIndex && !s.steps.every(isDone(s, next)));
  if (!stage.group) return go(next, stages, after === -1 ? stageIndex + 1 : after);
  // Dans un groupe : ce qui reste à faire d'abord, puis la suite.
  const left = unfinished(next, stages)[0];
  return go(next, stages, left ? stages.indexOf(left) : stages.findLastIndex(inGroupOf(stage)) + 1);
}

/**
 * Le joueur entre dans une zone. On n'avance que si c'est certain :
 * - zone jamais vue sur la route : il a forcément progressé ;
 * - zone déjà vue (retour) : seulement si les objectifs requis sont cochés.
 * On ne recule que pour une raison précise : une zone facultative laissée de côté, ou l'obligatoire
 * qu'elle a interrompu. Repasser au campement ne change pas l'étape.
 */
export function enterZone(state, stages, zoneId) {
  // Dans un groupe (îles de l'acte 4), l'ordre est libre : on suit le joueur dans les deux sens.
  const { group } = stages[state.stage];
  const inGroup = group ? stages.findIndex((s) => s.group === group && s.zones.includes(zoneId)) : -1;
  if (inGroup !== -1) return stages[state.stage].zones.includes(zoneId) ? state : go(state, stages, inGroup);
  const here = stages[state.stage];
  const first = stages.findIndex((s) => s.zones.includes(zoneId));
  if (first > state.stage) {
    // L'étape affichée envoie elle-même le joueur dans cette zone, avant d'y revenir plus tard.
    if (here.visits?.includes(zoneId) && nextRequired(state, stages)) return state;
    const open = stages.findIndex((s) => s.zones.includes(zoneId) && requiredLeft(s, state).length > 0);
    return go(state, stages, open === -1 ? first : open);
  }
  const back = here.zones.includes(zoneId) ? -1 : stages.findLastIndex((s, i) => i < state.stage && s.act === here.act && !s.town
    && s.zones.includes(zoneId) && (s.optional ? !s.steps.every(isDone(s, state)) : here.optional && requiredLeft(s, state).length > 0));
  if (back !== -1) return go(state, stages, back);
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
  if (next !== -1 && finished) return go(ticked, stages, next);
  // Acte terminé, et le suivant existe maintenant : ne pas rester bloqué sur sa dernière étape.
  const following = stages[state.stage + 1];
  return !step && finished && following && following.act !== stages[state.stage].act ? go(state, stages, state.stage + 1) : ticked;
}

/** Le joueur est déjà dans la zone suivante, mais des objectifs obligatoires retiennent le guide. */
export function blockedBy(state, stages, zone) {
  const stage = stages[state.stage];
  const next = nextIndexFor(state, stages, zone);
  const remaining = requiredLeft(stage, state).length;
  // L'objectif en cours se fait au campement : y être n'est pas un oubli.
  if (nextRequired(state, stages)?.inTown) return null;
  if (next === -1 || remaining === 0 || stage.group || stage.zones.includes(zone)) return null;
  return { next: stages[next], remaining };
}

/** Récompenses permanentes : obtenues / total. */
export function permanentProgress(state, stages) {
  const all = stages.flatMap((s) => s.steps.filter((x) => x.permanent && x.reward).map((x) => key(s, x)));
  return { done: all.filter((k) => state.done[k]).length, total: all.length };
}
