/**
 * Feature: Teleport Spell Damage Patch
 * Description: Casting a spell whose first activity is a Teleport (Dimension Door) no longer opens a damage roll on
 * its own: the conditional damage activity doesn't open its damage dialog after use, and Shift-click casts the first
 * activity as listed on the sheet.
 *
 * @introduced v14.162.1
 * @updated v14.164.4 (Shift-click only steps in when dnd5e would pick a different activity)
 */
import { log, debug } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { isMidiActive } from "../../utils/module-compat.js";

/**
 * Fix: Dimension Door Opens a Damage Roll When Cast
 * ---------------------------------------------------------------------------
 * The Player's Handbook (2024) and SRD 5.2 *Dimension Door* have two activities: a Teleport activity (sort 100000,
 * listed first) and an unnamed Damage activity (4d6 Force, sort 200000) for the case where the caster would arrive
 * in an occupied space. Both are activated with an action and consume the spell slot, so both look like a cast.
 * Whenever the Damage activity is used, dnd5e's `DamageActivity#_triggerSubsequentActions` opens the damage roll
 * dialog right away (D&D 5e 6.1.2). It got used on a normal cast in two ways:
 *
 * 1. Shift-click (fast-forward) on the spell: `Item5e#use` takes `activities[0]` of
 *    `system.activities.filter(a => a.canUse)`, which follows the stored order of the activities, not their sort
 *    order. The Activity Choice dialog and the sheet list them by `sort`. Dimension Door stores its Damage activity
 *    (`dnd5eactivity000`) first, so Shift-click cast the damage instead of the teleport.
 * 2. Picking "Damage" in the choice dialog.
 *
 * Fixes, both general rather than by item:
 *  - Shift-click with several usable activities uses the one with the lowest `sort` (the first in the choice dialog
 *    and on the sheet). Only when that differs from dnd5e's own pick does it call that activity directly; otherwise
 *    dnd5e's `Item5e#use` runs as usual, so other modules' wrappers of it keep running for most items. midi-qol
 *    replaces `Item5e#use` with its own activity selection, so this steps aside there.
 *  - A Damage activity of a spell whose first activity (by sort) is a Teleport activity doesn't open the damage
 *    dialog after use: that damage is a consequence of the teleport going wrong (Dimension Door), rolled with the
 *    card's Damage button when it applies. Spells only: Heroes of Faerûn's *Bloodthirst* (a feature, Teleport
 *    reaction first) deals its "Aura of Malevolence" damage every time you teleport with it, so its dialog stays.
 *    Spells whose main activity is a Utility or a Cast with a separate damage activity (Hex, Hunter's Mark) keep
 *    dnd5e's automatic dialog too, because there the damage activity is used on purpose when the damage happens.
 */

/**
 * Usable activities of an item in sheet order.
 * @param {Item5e} item
 * @returns {Activity[]}
 */
function sortedUsableActivities(item) {
    return (item?.system?.activities?.filter?.(a => a.canUse) ?? []).sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
}

/**
 * Is this a Damage activity that only follows from its spell's Teleport activity?
 * @param {Activity} activity
 * @returns {boolean}
 */
export function isTeleportConsequenceDamage(activity) {
    if ((activity?.type !== "damage") || (activity.item?.type !== "spell")) return false;
    const activities = Array.from(activity.item?.system?.activities ?? [])
        .sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0));
    const first = activities[0];
    return !!first && (first !== activity) && (first.type === "teleport");
}

/**
 * MIXED wrapper for Item5e#use: Shift-click picks the first activity in sheet order.
 * @param {Function} wrapped
 * @param {object} [config]
 * @param {object} [dialog]
 * @param {object} [message]
 */
function wrapItemUse(wrapped, config = {}, dialog = {}, message = {}) {
    if (config?.event?.shiftKey) {
        const activities = sortedUsableActivities(this);
        // dnd5e's own pick: the first usable activity in stored order
        const dnd5ePick = this.system?.activities?.find?.(a => a.canUse);
        if ((activities.length > 1) && (activities[0] !== dnd5ePick)) {
            debug(`Fix: Teleport Spell Damage | Shift-click on "${this.name}": using ${activities[0].name} (first in sheet order)`);
            const { chooseActivity, ...usageConfig } = config;
            return activities[0].use(usageConfig, dialog, message);
        }
    }
    return wrapped(config, dialog, message);
}

/**
 * MIXED wrapper for DamageActivity#_triggerSubsequentActions: no automatic damage roll for teleport consequences.
 * @param {Function} wrapped
 * @param {object} config
 * @param {object} results
 */
function wrapTriggerSubsequentActions(wrapped, config, results) {
    if (isTeleportConsequenceDamage(this)) {
        debug(`Fix: Teleport Spell Damage | ${this.item?.name}: damage only applies in special cases, not rolling it`);
        return;
    }
    return wrapped(config, results);
}

export function initFixTeleportDamageActivity() {
    patchMethod("dnd5e.documents.activity.DamageActivity.prototype._triggerSubsequentActions",
        wrapTriggerSubsequentActions, "MIXED");
    if (!isMidiActive()) patchMethod("CONFIG.Item.documentClass.prototype.use", wrapItemUse, "MIXED");
    log("Fix: Teleport Spell Damage | Initialized.");
}
