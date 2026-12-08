/**
 * Legendary Action Placeholders: Legendary activities and their remaining uses.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID } from "../../../context.js";
import { LEGENDARY_ACTIVATION_TYPES } from "./placement.js";

/**
 * Activities with a legendary activation on an actor that has no Legendary Actions count of its own.
 * NPCs (which have `system.resources.legact`) return none: their count decides.
 * @param {Actor} actor
 * @returns {object[]} dnd5e Activity instances
 */
function _getLegendaryActivities(actor) {
    if (!actor || actor.system?.resources?.legact) return [];
    const activities = [];
    for (const item of actor.items ?? []) {
        for (const activity of item.system?.activities ?? []) {
            if (LEGENDARY_ACTIVATION_TYPES.has(activity?.activation?.type)) activities.push(activity);
        }
    }
    return activities;
}

/**
 * Remaining uses of a legendary activity on an actor without a Legendary Actions count.
 * Uses the smallest value among its consumption targets; without numeric targets, its own or its item's limited
 * uses; without any limit, Infinity.
 * @param {object} activity dnd5e Activity
 * @returns {number}
 */
function _getActivityRemainingUses(activity) {
    const item = activity.item;
    const actor = activity.actor ?? item?.actor;
    const values = [];
    for (const target of activity.consumption?.targets ?? []) {
        let value;
        if (target.type === "activityUses") value = activity.uses?.value;
        else if (target.type === "itemUses") value = (target.target ? actor?.items?.get(target.target) : item)?.system?.uses?.value;
        else if ((target.type === "attribute") && target.target) value = foundry.utils.getProperty(actor?.system ?? {}, target.target);
        if ((value !== null) && (value !== undefined) && (value !== "") && Number.isFinite(Number(value))) values.push(Number(value));
    }
    if (!values.length) {
        if (Number(activity.uses?.max) > 0) values.push(Number(activity.uses.value) || 0);
        if (Number(item?.system?.uses?.max) > 0) values.push(Number(item.system.uses.value) || 0);
    }
    if (!values.length) return Infinity;
    return Math.max(0, Math.min(...values));
}

/**
 * Whether a combatant is a legendary creature: a Legendary Actions count above 0, or (for actors without that count,
 * e.g. player characters) a feature with a Legendary Action activation.
 * @param {Combatant} combatant
 * @returns {boolean}
 */
export function isLegendaryCombatant(combatant) {
    if (!combatant || combatant.flags?.[MODULE_ID]?.isLegendaryPlaceholder) return false;
    const actor = combatant.actor;
    if (!actor) return false;
    const legact = actor.system?.resources?.legact;
    if (legact) return Number(legact.max) > 0;
    return _getLegendaryActivities(actor).length > 0;
}

/**
 * Determine remaining legendary action uses for a given combatant.
 * Returns 0 if the combatant is defeated, dead, has 0 HP, or has no uses remaining.
 * @param {Combatant} combatant
 * @returns {number}
 */
export function getCombatantRemainingLegendaryActions(combatant) {
    if (!combatant || combatant.isDefeated) return 0;
    const actor = combatant.actor;
    if (!actor) return 0;
    if (actor.statuses?.has("dead") || (actor.system?.attributes?.hp?.value ?? 1) <= 0) return 0;

    const legact = actor.system?.resources?.legact;
    if (!legact) {
        let remaining = 0;
        for (const activity of _getLegendaryActivities(actor)) {
            remaining = Math.max(remaining, _getActivityRemainingUses(activity));
            if (remaining === Infinity) break;
        }
        return remaining;
    }

    const max = Number(legact.max) || 0;
    if (max <= 0) return 0;

    const remaining = typeof legact.value === "number"
        ? legact.value
        : max - (Number(legact.spent) || 0);

    return Math.max(0, remaining);
}
