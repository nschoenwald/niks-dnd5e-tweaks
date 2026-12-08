/**
 * Brutal Strike: Combat turn checks and when Brutal Strike is offered.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { getMidiWorkflow } from "../../../utils/module-compat.js";
import { attackTargets } from "../../../utils/attack-context.js";
import { getActiveCombat } from "../../../utils/combat-lookup.js";
import { isSharedTurn } from "../summon-initiative.js";
import { _brutal, clientActive, usedTurn } from "./rules.js";

/**
 * @param {Actor5e} actor
 * @returns {Combat|null}
 */
export function combatOf(actor) {
    return actor ? getActiveCombat(actor) : null;
}

/**
 * @param {Combat} combat
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isOwnTurn(combat, actor) {
    const current = combat?.combatant?.actor;
    if (current && actor && ((current === actor) || (current.uuid === actor.uuid))) return true;
    return isSharedTurn(combat, actor);
}

/**
 * @param {Combat} combat
 * @returns {string}
 */
export function turnKey(combat) {
    return `${combat.id}:${combat.round}:${combat.turn}`;
}

/**
 * Why the rules don't expect Brutal Strike now, ignoring the attack itself and Reckless Attack: "NotYourTurn",
 * "UsedThisTurn", or null.
 * @param {Actor5e} actor
 * @returns {string|null}
 */
function _turnReason(actor) {
    const combat = combatOf(actor);
    if (!combat) return null;
    if (!_isOwnTurn(combat, actor)) return "NotYourTurn";
    if (usedTurn.get(actor.uuid) === turnKey(combat)) return "UsedThisTurn";
    return null;
}

/**
 * The actor's Brutal Strike when this user chooses it with the automation (the dialog offers it at any time).
 * @param {Actor5e} actor
 * @returns {{item: Item5e, tier: number, sources: object}|null}
 */
export function _offer(actor) {
    const feature = _brutal(actor);
    return (feature && clientActive()) ? feature : null;
}

/**
 * The actor's Brutal Strike when the rules expect the choice now (own turn, not used this turn): for the prompts of
 * skipped dialogs, which shouldn't ask otherwise.
 * @param {Actor5e} actor
 * @returns {{item: Item5e, tier: number, sources: object}|null}
 */
export function expectedOffer(actor) {
    const feature = _offer(actor);
    return (feature && !_turnReason(actor)) ? feature : null;
}

/**
 * Why the rules don't expect Brutal Strike on this roll, as hint text ("" when they do).
 * @param {object} process  The dialog's roll process configuration.
 * @param {object} state
 * @param {string} state.ability
 * @param {boolean} state.reckless      Reckless already, or Reckless Attack offered on this roll.
 * @param {boolean} state.disadvantage
 * @returns {string}
 */
export function brutalHint(process, { ability, reckless, disadvantage }) {
    const actor = process?.subject?.actor;
    const reasons = [
        _turnReason(actor),
        (ability !== "str") && "NotStrength",
        !reckless && "NotReckless",
        disadvantage && "Disadvantage",
        !targetsAllowed(process) && "SeveralTargets"
    ].filter(Boolean);
    return reasons.map(r => game.i18n.localize(`ND5T.BrutalStrike.Reason.${r}`)).join(" ");
}

/**
 * Whether the attack has at most one target (Brutal Strike hits one creature).
 * @param {object} config  Attack roll process configuration.
 * @returns {boolean}
 */
export function targetsAllowed(config) {
    return attackTargets(getMidiWorkflow(config)).length <= 1;
}

// ── Attack rolls ──────────────────────────────────────────────────────
