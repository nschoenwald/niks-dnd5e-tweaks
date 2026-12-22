/**
 * Feature: Condition Immunity Notice
 * Description: Tells the user who applies a condition when the creature is immune to it.
 *
 * @introduced v14.174.0
 * @updated v14.176.2 (one notification when a condition is given to several creatures at once)
 */
import { MODULE_ID, debug, getSetting, log } from "../../context.js";

/*
 * dnd5e (6.1.2) still creates the effect when a creature is immune to its condition, and says nothing. The immunity
 * (`system.traits.ci`) then keeps it from working: a condition effect (type "condition", e.g. from the Token HUD) is
 * suppressed, and every immune status is removed from `actor.statuses` while the actor is prepared, so its rules don't
 * apply. Another effect carrying the status (a spell's effect) keeps its other changes.
 *
 * `createActiveEffect` runs on every client; only the one that created the effect shows the notice, so whoever applied
 * it (GM or player, Token HUD or effect tray) learns about it once. Only effects on actors count, not effects on items.
 * Recognized by status id, which is the same in every language.
 *
 * A condition given to several creatures creates one effect after the other: the notices are collected for a moment
 * and creatures immune to the same conditions share one notification.
 */

/** How long (ms) to wait for further creatures. */
const COLLECT_TIME = 250;

/** @type {Map<string, Set<string>>}  Conditions as text → names of the immune creatures, not yet shown. */
const _collected = new Map();

/** @type {(() => void)|null} */
let _showSoon = null;

/** Show the collected notices. */
function _show() {
    const list = game.i18n.getListFormatter();
    for (const [conditions, names] of _collected) {
        const key = (names.size > 1) ? "ND5T.ConditionImmunity.NoticeSeveral" : "ND5T.ConditionImmunity.Notice";
        ui.notifications.info(game.i18n.format(key, { name: list.format([...names]), conditions }));
    }
    _collected.clear();
}

/**
 * The display name of a status.
 * @param {string} id
 * @returns {string}
 */
function _statusName(id) {
    const name = CONFIG.statusEffects.find(e => e.id === id)?.name ?? CONFIG.DND5E.conditionTypes?.[id]?.name ?? id;
    return game.i18n.localize(name);
}

/**
 * createActiveEffect: notify about statuses the actor is immune to.
 * @param {ActiveEffect} effect
 * @param {object} options
 * @param {string} userId
 */
function _onCreateActiveEffect(effect, options, userId) {
    if ((userId !== game.user.id) || !getSetting("enableConditionImmunityNotice")) return;
    const actor = effect.parent;
    if (!(actor instanceof Actor) || !effect.statuses?.size) return;
    const immunities = actor.system?.traits?.ci?.value;
    if (!(immunities instanceof Set)) return;
    const immune = [...effect.statuses].filter(id => immunities.has(id));
    if (!immune.length) return;

    const name = actor.token?.name ?? actor.getActiveTokens(false, true)[0]?.name ?? actor.name;
    const conditions = game.i18n.getListFormatter().format(immune.map(_statusName));
    debug(`Condition Immunity Notice | ${actor.name} is immune to ${immune.join(", ")} (${effect.name})`);
    if (!_collected.has(conditions)) _collected.set(conditions, new Set());
    _collected.get(conditions).add(name);
    _showSoon ??= foundry.utils.debounce(_show, COLLECT_TIME);
    _showSoon();
}

/**
 * Initialize. Called once in `setup`.
 */
export function initConditionImmunityNotice() {
    Hooks.on("createActiveEffect", (...args) => {
        try {
            _onCreateActiveEffect(...args);
        } catch (err) {
            console.error(`${MODULE_ID} | Condition Immunity Notice failed`, err);
        }
    });
    log("Condition Immunity Notice initialized");
}
