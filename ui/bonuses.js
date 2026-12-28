// Bonus permanents : rappel des oublis et récapitulatif. Fonctions pures, sans DOM ni stockage.
import { key } from './guide.js';

/** Tous les bonus, dans l'ordre de la route. Sans récompense, un objectif permanent n'est qu'une préparation. */
const bonusesOf = (progress, stages) => stages.flatMap((stage, index) => stage.steps
  .filter((step) => step.permanent && step.reward)
  .map((step) => ({ index, key: key(stage, step), stage, step, done: Boolean(progress.done[key(stage, step)]) })));

/** Bonus non cochés des étapes avant l'étape affichée, moins ceux déjà rappelés (`seen` : tableau de clés). */
export function missedBonuses(progress, stages, seen) {
  const reminded = new Set(Array.isArray(seen) ? seen : []);
  return bonusesOf(progress, stages)
    .filter((x) => x.index < progress.stage && !x.done && !reminded.has(x.key))
    .map(({ key, stage, step }) => ({ key, stage, step }));
}

/** Bonus groupés par acte. Un acte sans bonus n'apparaît pas. */
export function bonusRecap(progress, stages) {
  const acts = new Map();
  for (const { key, stage, step, done } of bonusesOf(progress, stages)) {
    const act = stage.act ?? 1;
    if (!acts.has(act)) acts.set(act, { act, done: 0, total: 0, list: [] });
    const group = acts.get(act);
    group.list.push({ key, stage, step, done });
    group.total += 1;
    if (done) group.done += 1;
  }
  return [...acts.values()];
}
