/**
 * Dice Rerolls: Piercer's Enhanced Critical, one more damage die on a critical hit that deals Piercing damage.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { findItem } from "../../../utils/item-match.js";
import { PIERCER } from "./rules.js";

/**
 * Hook handler for `dnd5e.postBuildRollConfig`: dnd5e rolls `critical.bonusDice` more of a roll's first dice on a
 * critical hit (its own support for Half-Orcs and Brutal Critical). Only the attack's own damage gets the die, not
 * Sneak Attack and other added rolls.
 *
 * The dialog builds its configuration again for every change, also of the damage type, so the die is always counted
 * from the bonus that was there before.
 * @param {DamageRollProcessConfiguration} process
 * @param {DamageRollConfiguration} config
 * @param {number} index
 */
export function addPiercerCritical(process, config, index) {
    try {
        const activity = process?.subject;
        if ((activity?.type !== "attack") || !getSetting("enablePiercerCritical")) return;
        if (!process.hookNames?.some(name => String(name).toLowerCase() === "damage")) return;
        // A weapon's own damage is marked as base; a spell's first damage part isn't
        const isOwnDamage = config.base || ((index === 0) && !process.rolls?.some(r => r.base));
        if (!isOwnDamage || !findItem(activity.actor, PIERCER, { types: ["feat"] })) return;

        const isPiercing = config.options?.type === "piercing";
        if (!isPiercing && (config.options?.critical?.nd5tBaseBonusDice === undefined)) return;
        const critical = (config.options ??= {}).critical ??= {};
        critical.nd5tBaseBonusDice ??= Number.parseInt(critical.bonusDice ?? process.critical?.bonusDice ?? 0) || 0;
        critical.bonusDice = critical.nd5tBaseBonusDice + (isPiercing ? 1 : 0);
        if (isPiercing) debug(`Dice Rerolls | Piercer: ${critical.bonusDice} extra critical dice for ${activity.item?.name}`);
    } catch (err) {
        console.error(`${MODULE_ID} | Dice Rerolls: Piercer's critical die failed`, err);
    }
}
