// Raccourcis : du clavier au texte compris par Rust, et à ce que lit le joueur. Fonctions pures.

export const DEFAULT_KEYS = {
  toggle: 'Control+Shift+KeyG', lock: 'Control+Shift+KeyL',
  previous: 'Control+Shift+ArrowLeft', next: 'Control+Shift+ArrowRight',
  check: 'Control+Shift+KeyF', item: 'Control+Shift+KeyD',
};

const NAMED = /^(?:Digit[0-9]|F(?:[1-9]|1[0-2])|Arrow(?:Left|Right|Up|Down)|Space|Home|End|PageUp|PageDown|Insert|Delete|Numpad[0-9])$/;

/** Raccourcis courants de Windows et des logiciels : pris par MasterExile, ils ne marcheraient plus nulle part. */
const RESERVED = new Set(['KeyA', 'KeyC', 'KeyV', 'KeyX', 'KeyZ', 'KeyS'].map((k) => `Control+${k}`).concat('Alt+F4', 'Alt+Space'));

/**
 * Combinaison appuyée, ou null si elle est incomplète, ou 'invalid' si elle ne convient pas.
 * Les lettres viennent de `key` : sur un clavier AZERTY, `code` donnerait la lettre du clavier américain.
 */
export function fromEvent(e) {
  if (['Control', 'Shift', 'Alt', 'AltGraph', 'Meta'].includes(e.key)) return null;
  // Ctrl+Alt+E donne « € » : on lit alors la touche, sauf celles qui changent de place entre claviers.
  const moved = e.ctrlKey && e.altKey && /^Key[^AQWZMY]$/.test(e.code);
  const main = moved ? e.code : /^[a-z]$/i.test(e.key) ? `Key${e.key.toUpperCase()}` : NAMED.test(e.code) ? e.code : null;
  if (!main || e.metaKey || !(e.ctrlKey || e.altKey)) return 'invalid';
  const keys = [e.ctrlKey && 'Control', e.altKey && 'Alt', e.shiftKey && 'Shift', main].filter(Boolean).join('+');
  return RESERVED.has(keys) ? 'invalid' : keys;
}

const NAMES = {
  fr: { Control: 'Ctrl', Shift: 'Maj', Space: 'Espace', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓',
    Home: 'Début', End: 'Fin', PageUp: 'Page préc.', PageDown: 'Page suiv.', Insert: 'Inser', Delete: 'Suppr' },
  en: { Control: 'Ctrl', Space: 'Space', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓' },
};

export const keyLabel = (keys, lang) => keys.split('+')
  .map((k) => NAMES[lang][k] ?? k.replace(/^Key|^Digit/, '').replace(/^Numpad/, 'Num ')).join('+');

const VALID = /^(?=.*(?:Control|Alt)\+)(?:Control\+)?(?:Alt\+)?(?:Shift\+)?(?:Key[A-Z]|[A-Z][A-Za-z0-9]+)$/;

/** Raccourcis relus du disque : chaque valeur abîmée reprend sa valeur par défaut. */
export function restoreKeys(raw) {
  const ok = (k) => typeof raw?.[k] === 'string' && VALID.test(raw[k]) && !RESERVED.has(raw[k])
    && (/Key[A-Z]$/.test(raw[k]) || NAMED.test(raw[k].split('+').at(-1)));
  return Object.fromEntries(Object.entries(DEFAULT_KEYS).map(([k, v]) => [k, ok(k) ? raw[k] : v]));
}
