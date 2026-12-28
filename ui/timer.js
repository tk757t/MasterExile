// Chronomètre par acte : fonctions pures. L'heure est toujours donnée par l'appelant, en millisecondes.
// { running, since: heure du dernier départ ou null, act: 1 à 10 ou null, acts: { acte: temps déjà compté } }
//
// Le temps compté est la différence entre deux heures. Si l'ordinateur se met en veille pendant que le
// chronomètre tourne, ce temps compte aussi : le joueur met en pause s'il ne le veut pas.
import { isObject } from './item/gear.js';

const MAX = 1000 * 3600_000;   // 1000 heures par acte
const LAST_ACT = 10;

const isAct = (act) => Number.isInteger(act) && act >= 1 && act <= LAST_ACT;
const bounded = (ms) => Math.min(Math.max(ms, 0), MAX);

export const newTimer = () => ({ running: false, since: null, act: null, acts: {} });

/** Temps passé dans un acte. Si l'horloge a reculé depuis le départ, seul le temps déjà compté reste. */
export function elapsed(timer, act, now) {
  if (!isAct(act)) return 0;
  const current = timer.running && timer.act === act ? Math.max(now - timer.since, 0) || 0 : 0;
  return bounded((timer.acts[act] ?? 0) + current);
}

export function pause(timer, now) {
  if (!timer.running) return timer;
  return { ...timer, running: false, since: null, acts: { ...timer.acts, [timer.act]: elapsed(timer, timer.act, now) } };
}

/** Lance le chronomètre. S'il tourne déjà pour cet acte, rien ne change. */
export function start(timer, act, now) {
  if (!isAct(act) || (timer.running && timer.act === act)) return timer;
  return { ...pause(timer, now), running: true, since: now, act };
}

/** Change d'acte en gardant le temps de l'acte quitté. En pause, il reste en pause. */
export function toAct(timer, act, now) {
  if (!isAct(act) || timer.act === act) return timer;
  return timer.running ? start(timer, act, now) : { ...timer, act };
}

/** Remet un acte à zéro. S'il est en cours, il repart de maintenant. */
export function resetAct(timer, act, now) {
  if (!isAct(act)) return timer;
  const acts = { ...timer.acts };
  delete acts[act];
  return { ...timer, acts, since: timer.running && timer.act === act ? now : timer.since };
}

/**
 * Chronomètre relu du disque, même abîmé : toujours en pause. Le temps écoulé depuis `since` est perdu,
 * car on ignore quand l'application s'est fermée : l'appelant enregistre donc `pause(timer, now)`.
 */
export function restoreTimer(raw) {
  const timer = newTimer();
  if (!isObject(raw)) return timer;
  if (isAct(raw.act)) timer.act = raw.act;
  if (isObject(raw.acts)) {
    for (let act = 1; act <= LAST_ACT; act++) {
      if (Object.hasOwn(raw.acts, act) && Number.isFinite(raw.acts[act])) timer.acts[act] = bounded(Math.round(raw.acts[act]));
    }
  }
  return timer;
}

/** '0:07', '12:34', '1:02:03' */
export function formatTime(ms) {
  const total = Number.isFinite(ms) && ms > 0 ? Math.floor(ms / 1000) : 0;
  const two = (x) => String(x).padStart(2, '0');
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor(total / 60) % 60;
  return `${hours ? `${hours}:${two(minutes)}` : minutes}:${two(total % 60)}`;
}
