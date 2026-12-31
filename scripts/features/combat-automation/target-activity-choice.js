/**
 * Feature: Target-Aware Activity Choice
 * Description: Spells with one activity per kind of target pick the right one from the target instead of asking:
 *              Toll the Dead uses its d12 activity against a creature missing any Hit Points and its d8 activity
 *              against one at full Hit Points.
 *
 * @introduced v14.145.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * How it works
 *  - `ActivityChoiceDialog.create` (dnd5e opens it from `Item5e#use` when an item has several usable activities)
 *    is wrapped. For a listed item with exactly one target, it returns the matching activity without showing the
 *    dialog; everything else (usage dialog, consumption, midi-qol's workflow) runs as usual. With no target or
 *    several targets, or when the right activity can't be found, the dialog opens as before. Shift-click still
 *    skips the dialog the dnd5e way (first activity).
 *  - Toll the Dead (`toll-the-dead`, Player's Handbook 2024): "missing any of its Hit Points" means current Hit
 *    Points below the effective maximum. The activities are told apart by their damage die (the larger die is
 *    the damaged-target one), with the English activity names as a fallback.
 */
import { MODULE_ID, debug, getSetting } from "../../context.js";
import { patchMethod } from "../../utils/patch-helper.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

/**
 * The largest damage die of an activity's first damage part.
 * @param {Activity} activity
 * @returns {number}
 */
function _die(activity) {
    const part = activity.damage?.parts?.[0];
    return Number(part?.denomination) || 0;
}

/**
 * Choosers by item identifier: given the usable activities and the target actor, return the activity to use.
 * @type {Record<string, (activities: Activity[], target: Actor5e) => Activity|null>}
 */
const CHOOSERS = {
    "toll-the-dead": (activities, target) => {
        const hp = target.system?.attributes?.hp;
        if (!hp || !Number.isFinite(hp.value)) return null;
        const max = hp.effectiveMax ?? hp.max;
        const damaged = hp.value < max;
        const saves = activities.filter(a => a.type === "save");
        if (saves.length === 2) {
            const [small, large] = [...saves].sort((a, b) => _die(a) - _die(b));
            if (_die(small) !== _die(large)) return damaged ? large : small;
        }
        const name = damaged ? /damaged/i : /healthy/i;
        return activities.find(a => name.test(a.name ?? "")) ?? null;
    }
};

/**
 * Wrapper for ActivityChoiceDialog.create: pick the activity from the target for listed items.
 * @param {Function} wrapped
 * @param {Item5e} item
 * @param {object} [options]
 * @returns {Promise<Activity|null>}
 */
async function _wrapCreate(wrapped, item, options = {}) {
    try {
        const chooser = CHOOSERS[item?.system?.identifier];
        if (chooser && getSetting("enableTargetActivityChoice")) {
            const targets = Array.from(game.user.targets ?? []);
            const target = (targets.length === 1) ? targets[0].actor : null;
            if (target) {
                const activities = (item.system.activities?.filter(a => a.canUse) ?? []);
                const activity = chooser(activities, target);
                if (activity) {
                    debug(`Target-Aware Activity Choice | ${item.name}: ${activity.name} against ${target.name}`);
                    return activity;
                }
            }
        }
    } catch (err) {
        console.error(`${MODULE_ID} | Target-Aware Activity Choice failed`, err);
    }
    return wrapped(item, options);
}

/**
 * Initialize Target-Aware Activity Choice. Called once during the "setup" phase from main.js.
 */
export function initTargetActivityChoice() {
    patchMethod("dnd5e.applications.activity.ActivityChoiceDialog.create", _wrapCreate, "MIXED");
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableTargetActivityChoice", itemRecognizer({ identifiers: Object.keys(CHOOSERS) }));
