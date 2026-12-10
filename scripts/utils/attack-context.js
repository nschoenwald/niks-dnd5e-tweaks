/**
 * Utility: Attack Context
 * Description: The attacker's token and the targets of an attack roll (dnd5e or midi-qol), and a helper that adds
 *              Advantage / Disadvantage to a roll process configuration. Shared by Prone Rules and
 *              Condition Advantage & Disadvantage.
 *
 * @introduced v14.80.0
 * @updated v14.156.0 (addRollModes records the reason for the Roll Breakdown)
 * @updated v14.157.1 (target override: Projectile Targeting rolls each ray against its creature without targeting it)
 * @updated v14.157.2 (the override is lent to the user's target set while dnd5e's after-roll hooks run, for animation modules)
 * @updated v14.162.0 (`withAttackTargets` option `lend`: other tokens, or none, for the animation modules)
 */

/** Tokens that stand in for the user's targets while a roll made by code runs (see `withAttackTargets`). */
let _override = null;

/** Tokens lent to the user's target set during dnd5e's after-roll hooks (default: `_override`). */
let _lendTokens = null;

/**
 * Run a roll with these tokens as the attack's targets for the module's target-based rules, without changing the
 * user's own targets (which other users and modules such as Smart Target would see). One at a time: the override is
 * cleared when `fn` settles.
 * @template T
 * @param {Token[]} tokens
 * @param {() => Promise<T>} fn
 * @param {object} [options]
 * @param {Token[]} [options.lend]  What the animation modules see as the roll's targets (see `lendUserTargets`),
 *   if not `tokens`. An empty array keeps them from animating the roll at all (Steel Wind Strike's attacks, which
 *   Boss Loot FX would turn into a teleport each).
 * @returns {Promise<T>}
 */
export async function withAttackTargets(tokens, fn, { lend } = {}) {
    _override = tokens;
    _lendTokens = Array.isArray(lend) ? lend : tokens;
    try {
        return await fn();
    } finally {
        returnUserTargets();
        _override = null;
        _lendTokens = null;
    }
}

/** The user's own targets while the override is lent to their target set (see `lendUserTargets`). */
let _lent = null;

/**
 * Put the override tokens into the user's target set while dnd5e's after-roll hooks run. Animation modules
 * (Automated Animations, Boss Loot FX) read `game.user.targets` in `dnd5e.rollAttack(V2)` / `dnd5e.rollDamage(V2)`
 * and have no other way to learn a roll's target. The set is changed without its `targetToken` hook and without
 * `token.targeted`, so nothing is drawn or broadcast (Smart Target, other users). Listen to the first of dnd5e's two
 * hooks (`dnd5e.rollAttack` / `dnd5e.rollDamage`, registered before `ready` so it runs before Boss Loot FX's own
 * listener there); `withAttackTargets` puts the user's targets back when the roll returns, right after the hooks.
 */
export function lendUserTargets() {
    if (!_override || _lent) return;
    const targets = game.user?.targets;
    if (!targets) return;
    _lent = Array.from(targets);
    Set.prototype.clear.call(targets);
    for (const token of (_lendTokens ?? _override)) Set.prototype.add.call(targets, token);
}

/** Restore the user's own targets after `lendUserTargets`, again without hooks. */
function returnUserTargets() {
    if (!_lent) return;
    const targets = game.user?.targets;
    if (targets) {
        Set.prototype.clear.call(targets);
        for (const token of _lent) if (!token.destroyed) Set.prototype.add.call(targets, token);
    }
    _lent = null;
}

/**
 * The attacker's token on the viewed scene.
 * @param {Actor5e} actor
 * @param {object|null} workflow  midi-qol workflow, if any.
 * @returns {Token|null}
 */
export function attackerToken(actor, workflow) {
    const fromWorkflow = workflow?.token?.object ?? workflow?.token;
    if (fromWorkflow?.document) return fromWorkflow;
    if (actor.isToken) return actor.token?.object ?? null;
    const tokens = actor.getActiveTokens();
    return tokens.find(t => t.controlled) ?? tokens[0] ?? null;
}

/**
 * The attack's targets as Token placeables.
 * @param {object|null} workflow  midi-qol workflow, if any.
 * @returns {Token[]}
 */
export function attackTargets(workflow) {
    const source = workflow?.targets?.size ? workflow.targets : (_override ?? game.user.targets);
    return Array.from(source ?? [], t => t?.object ?? t).filter(t => t?.document);
}

/**
 * The single target of an attack, or null when there is none or several (one roll can't carry a different mode
 * for each of them).
 * @param {object|null} workflow  midi-qol workflow, if any.
 * @returns {Token|null}
 */
export function singleAttackTarget(workflow) {
    if (!canvas?.ready) return null;
    const targets = attackTargets(workflow);
    return targets.length === 1 ? targets[0] : null;
}

/**
 * Add Advantage and / or Disadvantage to a roll process configuration and its rolls. dnd5e cancels the two out
 * when both apply, and keeps a mode another source already set.
 * The source names go into each roll's `options.nd5tModeSources`, which the Roll Breakdown shows as the reason.
 * @param {object} config  Roll process configuration (from a dnd5e.preRoll… hook).
 * @param {object} modes
 * @param {boolean} [modes.advantage]
 * @param {boolean} [modes.disadvantage]
 * @param {string|string[]} [modes.source]               Why, for both modes (e.g. "Pack Tactics").
 * @param {string|string[]} [modes.advantageSource]      Why advantage, when it differs from `source`.
 * @param {string|string[]} [modes.disadvantageSource]   Why disadvantage, when it differs from `source`.
 */
export function addRollModes(config, { advantage = false, disadvantage = false, source, advantageSource, disadvantageSource } = {}) {
    if (!advantage && !disadvantage) return;
    if (advantage) config.advantage = true;
    if (disadvantage) config.disadvantage = true;
    const names = value => [value].flat().map(v => String(v ?? "").trim()).filter(Boolean);
    const advNames = advantage ? names(advantageSource ?? source) : [];
    const disNames = disadvantage ? names(disadvantageSource ?? source) : [];
    for (const roll of config.rolls ?? []) {
        roll.options ??= {};
        if (advantage) roll.options.advantage = true;
        if (disadvantage) roll.options.disadvantage = true;
        if (advNames.length || disNames.length) {
            const sources = roll.options.nd5tModeSources ??= { advantage: [], disadvantage: [] };
            for (const n of advNames) if (!sources.advantage.includes(n)) sources.advantage.push(n);
            for (const n of disNames) if (!sources.disadvantage.includes(n)) sources.disadvantage.push(n);
        }
    }
}
