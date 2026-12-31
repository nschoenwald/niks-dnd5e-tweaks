/**
 * Feature: Long Range Disadvantage & Thrown Attack Mode
 * Description: An attack with a ranged weapon or in the Thrown attack mode has Disadvantage when its target is
 *              beyond the weapon's normal range but within its long range. Sharpshooter lifts it.
 *              Thrown Attack Mode: a weapon with the Thrown property starts in the Thrown mode when the target is
 *              out of its melee reach, and back in a melee mode when the target is within reach.
 *
 * @introduced v14.134.0
 * @updated v14.156.0 (names the reason for Advantage / Disadvantage in the Roll Breakdown)
 * @updated v14.179.0 (shown in the Automation section)
 */
import { MODULE_ID, getSetting, isFeatureActive, debug } from "../../context.js";
import { getMidiWorkflow, isAc5eActive, midiHandlesRangeCheck } from "../../utils/module-compat.js";
import { tokenDistance } from "../../utils/token-distance.js";
import { convertLength } from "../../utils/dnd5e-compat.js";
import { attackerToken, singleAttackTarget, addRollModes } from "../../utils/attack-context.js";
import { registerRecognition, itemRecognizer } from "../../utils/automation-registry.js";

/**
 * How it works
 *
 * dnd5e 6.1 shows a weapon's normal and long range but doesn't apply the rule, and preselects the attack mode used
 * last (`flags.dnd5e.last.<activity id>.attackMode`) whatever the distance.
 *
 *  - One dnd5e.preRollAttack handler, single target only (one roll can't carry a different mode for each target).
 *    The mode is switched first, so the long range check sees the mode the roll starts with.
 *  - Range: the item's `system.range` (`value` = normal, `long`, `reach`, `units`), like midi-qol's
 *    `activityRanges`, converted to the scene's grid units. An activity that overrides its range has no long range
 *    (the activity range schema has no `long`; dnd5e folds it into `value` in `Activity#prepareFinalData`). Reach is
 *    filled by `WeaponData#prepareDerivedData` (5 ft, 10 ft with Reach) for melee weapons.
 *  - Distance: the shared token distance (closest spaces, including height).
 *
 * Thrown Attack Mode (`enableAutoThrownMode` / `clientEnableAutoThrownMode`)
 *  - Melee weapons with the "thr" property (`attackModes` offers "thrown"). Target beyond reach: "oneHanded" /
 *    "twoHanded" become "thrown", "offhand" becomes "thrown-offhand" when the weapon offers it. Target within
 *    reach: "thrown" becomes the weapon's first melee mode, "thrown-offhand" becomes "offhand". The second
 *    direction undoes the mode dnd5e stored after a switched throw.
 *  - Set on `config.attackMode` (the roll dialog's preselected value and `_buildAttackConfig`'s fallback) and on
 *    the first roll's `options.attackMode` (used when the dialog is skipped). The user can still change it in the
 *    dialog. Advantage / Disadvantage that dnd5e already took from `rolls.attack.mwak` / `rwak` before the hook
 *    isn't recomputed for the new mode.
 *  - A mode supplied to midi-qol by a macro (`midiOptions.workflowOptions.attackMode`) is kept. midi-qol otherwise
 *    always passes its activity's `attackMode`, which is treated like dnd5e's preselection.
 *  - Not tied to the range check settings of AC5e or midi-qol: those only decide the Disadvantage.
 *
 * Long Range Disadvantage (`enableLongRangeDisadvantage`)
 *  - Weapons only, action type "rwak" for the (possibly switched) mode (`AttackActivity#getActionType`, which
 *    turns the Thrown mode of a melee weapon into "rwak"). Melee modes are never affected.
 *  - Disadvantage when normal < distance <= long. Beyond long range nothing (that's out of range).
 *  - Sharpshooter by identifier (English name as fallback): 2024 covers Ranged weapons (weapon type ranged),
 *    2014 every ranged weapon attack, thrown ones included. Version from the feat's `system.source.rules`, or the
 *    world's rules version. midi-qol's `flags.midi-qol.sharpShooter` / `flags.dnd5e.sharpShooter` count when true.
 *  - Steps aside while Automated Conditions 5e is active (its autoRanged applies long range Disadvantage) or
 *    midi-qol's "Check range" mechanic is on (anything but "none").
 */

const EPSILON = 1e-6;
const MELEE_MODES = new Set(["oneHanded", "twoHanded"]);

// ── Settings helpers ──────────────────────────────────────────────────

function _longRangeActive() {
    try {
        return Boolean(getSetting("enableLongRangeDisadvantage")) && !isAc5eActive() && !midiHandlesRangeCheck();
    } catch {
        return false;
    }
}

function _thrownModeActive() {
    try {
        return isFeatureActive("enableAutoThrownMode", "clientEnableAutoThrownMode");
    } catch {
        return false;
    }
}

function _isModernRules() {
    try {
        return (dnd5e?.settings?.rulesVersion ?? game.settings.get("dnd5e", "rulesVersion")) === "modern";
    } catch {
        return false;
    }
}

// ── Exceptions ────────────────────────────────────────────────────────

/**
 * Whether a flag value counts as set (formulas aren't evaluated).
 * @param {*} value
 * @returns {boolean}
 */
function _flagSet(value) {
    return (value === true) || (value === 1) || (value === "1") || (String(value).toLowerCase() === "true");
}

/**
 * The feature that lets this attack ignore long range, if any.
 * @param {Actor5e} actor
 * @param {Item5e} item  The weapon.
 * @returns {string|null}  Name of the feature, or null.
 */
function _exemption(actor, item) {
    if (_flagSet(actor.flags?.["midi-qol"]?.sharpShooter) || _flagSet(actor.flags?.dnd5e?.sharpShooter)) {
        return "sharpShooter flag";
    }
    const feat = actor.items.find(i => (i.type === "feat")
        && ((i.system?.identifier === "sharpshooter") || (i.name?.trim().toLowerCase() === "sharpshooter")));
    if (!feat) return null;
    const rules = feat.system?.source?.rules;
    const is2024 = rules ? (String(rules) === "2024") : _isModernRules();
    if (!is2024) return feat.name;
    return (CONFIG.DND5E.weaponTypeMap?.[item.system?.type?.value] === "ranged") ? feat.name : null;
}

// ── Range ─────────────────────────────────────────────────────────────

/**
 * Convert a length from the item's units to the viewed scene's grid units. Equal or unconvertible units keep the
 * value as is.
 * @param {number} value
 * @param {string} units
 * @returns {number}
 */
function _toSceneUnits(value, units) {
    const sceneUnits = canvas.scene?.grid?.units;
    if (!units || !sceneUnits || (units === sceneUnits)) return value;
    const movementUnits = CONFIG.DND5E.movementUnits ?? {};
    if (!(units in movementUnits) || !(sceneUnits in movementUnits)) return value;
    return convertLength(value, units, sceneUnits) ?? value;
}

/**
 * Normal range, long range and reach of the weapon in scene units. Missing values are 0.
 * @param {Activity} activity
 * @returns {{normal: number, long: number, reach: number}}
 */
function _ranges(activity) {
    const range = activity.item?.system?.range ?? {};
    const own = !activity.range?.override;
    const units = range.units;
    return {
        normal: own ? _toSceneUnits(Number(range.value) || 0, units) : 0,
        long: own ? _toSceneUnits(Number(range.long) || 0, units) : 0,
        reach: _toSceneUnits(Number(range.reach) || 5, units)
    };
}

// ── Thrown Attack Mode ────────────────────────────────────────────────

/**
 * The attack mode to start with for this distance, or null to keep the current one.
 * @param {Item5e} item       The weapon.
 * @param {string} mode       The preselected attack mode.
 * @param {boolean} inReach   Whether the target is within the weapon's melee reach.
 * @returns {string|null}
 */
function _modeForDistance(item, mode, inReach) {
    const offered = new Set((item.system.attackModes ?? []).map(m => m.value).filter(Boolean));
    if (!offered.has("thrown")) return null;
    if (!inReach) {
        if (MELEE_MODES.has(mode)) return "thrown";
        if ((mode === "offhand") && offered.has("thrown-offhand")) return "thrown-offhand";
        return null;
    }
    if ((mode === "thrown-offhand") && offered.has("offhand")) return "offhand";
    if (mode === "thrown") return ["oneHanded", "twoHanded"].find(m => offered.has(m)) ?? null;
    return null;
}

/**
 * Switch the roll's preselected attack mode.
 * @param {object} config  Attack roll process configuration.
 * @param {string} mode
 */
function _setAttackMode(config, mode) {
    config.attackMode = mode;
    const roll = config.rolls?.[0];
    if (roll) {
        roll.options ??= {};
        roll.options.attackMode = mode;
    }
}

// ── Attacks ───────────────────────────────────────────────────────────

/**
 * dnd5e.preRollAttack: pick Thrown or melee by distance, then Disadvantage on a ranged attack at long range.
 * @param {object} config  Attack roll process configuration.
 */
function _onPreRollAttack(config) {
    try {
        const thrownMode = _thrownModeActive();
        const longRange = _longRangeActive();
        if ((!thrownMode && !longRange) || !canvas?.ready) return;
        const activity = config.subject;
        const actor = activity?.actor;
        const item = activity?.item;
        if (!actor || (item?.type !== "weapon")) return;

        const workflow = getMidiWorkflow(config);
        const target = singleAttackTarget(workflow);
        const attacker = attackerToken(actor, workflow);
        if (!target || !attacker || (attacker === target)) return;
        if ((attacker.document.parent !== canvas.scene) || (target.document.parent !== canvas.scene)) return;

        const ranges = _ranges(activity);
        const distance = tokenDistance(attacker, target);
        let attackMode = config.attackMode ?? config.rolls?.[0]?.options?.attackMode;

        if (thrownMode && !config.midiOptions?.workflowOptions?.attackMode) {
            const mode = _modeForDistance(item, attackMode, distance <= ranges.reach + EPSILON);
            if (mode && (mode !== attackMode)) {
                debug(`Thrown Attack Mode | ${actor.name}: ${item.name} ${attackMode} → ${mode} (${target.name} at ${distance})`);
                _setAttackMode(config, mode);
                attackMode = mode;
            }
        }

        if (!longRange) return;
        const actionType = activity.getActionType?.(attackMode) ?? activity.actionType;
        if (actionType !== "rwak") return;
        if (!(ranges.normal > 0) || !(ranges.long > ranges.normal)) return;
        if ((distance <= ranges.normal + EPSILON) || (distance > ranges.long + EPSILON)) return;

        const exemption = _exemption(actor, item);
        if (exemption) {
            debug(`Long Range Disadvantage | ${actor.name} attacks ${target.name} at long range, ignored (${exemption})`);
            return;
        }
        debug(`Long Range Disadvantage | ${actor.name} attacks ${target.name} at ${distance} (normal range ${ranges.normal}): Disadvantage`);
        addRollModes(config, { disadvantage: true, source: game.i18n.localize("ND5T.RollModeSource.LongRange") });
    } catch (err) {
        console.error(`${MODULE_ID} | Long Range Disadvantage: preRollAttack failed`, err);
    }
}

// ── Init ──────────────────────────────────────────────────────────────

/**
 * Initialize Long Range Disadvantage and Thrown Attack Mode. Called once during the "setup" phase from main.js.
 * The hook stays registered and checks the settings on every call.
 */
export function initLongRangeDisadvantage() {
    Hooks.on("dnd5e.preRollAttack", _onPreRollAttack);
    debug("Long Range Disadvantage | Initialized");
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableLongRangeDisadvantage", itemRecognizer({ identifiers: ["sharpshooter"], names: /^sharpshooter$/i }, { types: ["feat"] }));
