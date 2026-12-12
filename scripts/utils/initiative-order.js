/**
 * Utility: Initiative Order
 * Description: Changes the initiative of combatants who already rolled (a swap, a changed roll) without moving the turn to somebody else.
 *
 * @introduced v14.167.0
 */

import { MODULE_ID } from "../context.js";

/** Combat flag: the combatant that came first in the order during its turn, after others had acted already. */
const MOVED_FIRST_FLAG = "movedFirst";

/**
 * Whether a combat is on its very first turn, so nobody has finished a turn yet.
 * @param {Combat} combat
 * @returns {boolean}
 */
export function isFirstTurn(combat) {
    return (combat.round === 1) && (combat.turn === 0)
        && (combat.flags?.[MODULE_ID]?.[MOVED_FIRST_FLAG] !== combat.combatant?.id);
}

/**
 * Update option with the former initiative of each changed combatant, by id. It marks a change that isn't a new roll
 * of initiative, e.g. for Initiative Recovery.
 */
export const MOVED_OPTION = "nd5tInitiativeMoved";

/**
 * @param {Combat} combat
 * @param {object[]} updates           Combatant updates with `_id` and `initiative`.
 * @param {object} [options]
 * @param {string|null} [options.current]  Id of the combatant whose turn it is afterwards (default: who has it now).
 *   On the first turn of a combat this is ignored: nobody has acted yet, so the new order decides.
 * @param {object} [options.operation]     Further update options.
 */
export async function setInitiatives(combat, updates, { current = combat.combatant?.id ?? null, operation = {} } = {}) {
    const keep = combat.started && !isFirstTurn(combat) && Boolean(current);
    const options = {
        ...operation,
        [MOVED_OPTION]: Object.fromEntries(updates.map(u => [u._id, combat.combatants.get(u._id)?.initiative ?? null]))
    };
    // The same creature goes on with its turn: nothing starts or ends
    if (keep && (current === combat.combatant?.id)) options.turnEvents = false;
    await combat.updateEmbeddedDocuments("Combatant", updates, options);
    if (!keep) return;
    const turn = combat.turns.findIndex(c => c.id === current);
    if ((turn < 0) || (turn === combat.turn) || !combat.canUserModify(game.user, "update", { turn })) return;
    const update = { turn };
    if ((combat.round === 1) && (turn === 0) && game.user.isGM) update[`flags.${MODULE_ID}.${MOVED_FIRST_FLAG}`] = current;
    await combat.update(update, (options.turnEvents === false) ? { turnEvents: false } : {});
}
