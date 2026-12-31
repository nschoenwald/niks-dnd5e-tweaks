/**
 * Feature: Short & Long Rest Features
 * Description: Rules of items and class features that act on rests and Hit Point Dice: Hit Point Die bonuses
 * (Periapt / Blessing of Wound Closure, Durable 2014, Black Blood Healing, Special Traits), Song of Rest & Chef,
 * Arcane Recovery & Natural Recovery slot choice in the Short Rest dialog, and Resourceful.
 *
 * @introduced v14.171.0
 * @updated v14.179.0 (shown in the Automation section)
 *
 * Four world settings, one per part (`enableHitDieBonuses`, `enableShortRestDice`, `enableSlotRecovery`,
 * `enableResourceful`). Every part steps aside while Rest Recovery for 5E is active, which does the same with its own
 * rest dialog. dnd5e 6.1.2 already handles the minimum of 1 Hit Point per Hit Point Die (2024 rules) and the
 * exhaustion level a Long Rest removes, so neither is part of this feature.
 *
 * - `hit-dice.js`: `dnd5e.preRollHitDieV2`, Special Traits (registered at setup when the setting is on; reload).
 * - `short-rest-dice.js`: wraps `Actor5e#_rest` for Short Rests that spent Hit Point Dice.
 * - `slot-recovery.js`: `renderShortRestDialog` and `dnd5e.preRestCompleted`.
 * - Resourceful (here): `dnd5e.preRestCompleted` of a Long Rest gives Heroic Inspiration to a character with the
 *   feature (identifier `resourceful`) that doesn't have it.
 * - `common.js`: companions, rules version of an item, lines added to dnd5e's rest chat card.
 */
import { isFeatureActive, log } from "../../../context.js";
import { patchMethod } from "../../../utils/patch-helper.js";
import { findItem } from "../../../utils/item-match.js";
import { addRestNote, initRestNotes, restFeatureOn } from "./common.js";
import { onPreRollHitDie, registerHitDieTraits } from "./hit-dice.js";
import { addShortRestDice } from "./short-rest-dice.js";
import { applySlotRecovery, renderSlotRecovery } from "./slot-recovery.js";
import { registerRecognition, itemRecognizer } from "../../../utils/automation-registry.js";

const RESOURCEFUL = { identifiers: ["resourceful"], names: /^Resourceful$/i };

const hitDieBonusesOn = () => restFeatureOn("enableHitDieBonuses", isFeatureActive);
const shortRestDiceOn = () => restFeatureOn("enableShortRestDice", isFeatureActive);
const slotRecoveryOn = () => restFeatureOn("enableSlotRecovery", isFeatureActive);
const resourcefulOn = () => restFeatureOn("enableResourceful", isFeatureActive);

/**
 * Resourceful: Heroic Inspiration at the end of a Long Rest.
 * @param {Actor5e} actor
 * @param {object} result
 * @param {object} config
 */
function _applyResourceful(actor, result, config) {
    if (!resourcefulOn() || (config?.type !== "long") || (actor.type !== "character")) return;
    if (actor.system.attributes?.inspiration) return;
    const item = findItem(actor, RESOURCEFUL, { types: ["feat"] });
    if (!item) return;
    result.updateData ??= {};
    result.updateData["system.attributes.inspiration"] = true;
    addRestNote(actor, game.i18n.format("ND5T.Resourceful.Note", { feature: item.name }));
}

/**
 * Initializes the rest features (setup).
 */
export function initRestFeatures() {
    initRestNotes();

    if (hitDieBonusesOn()) registerHitDieTraits();
    Hooks.on("dnd5e.preRollHitDieV2", (config) => onPreRollHitDie(config, hitDieBonusesOn));

    patchMethod("CONFIG.Actor.documentClass.prototype._rest", async function nd5tRestFeatures(wrapped, config, result = {}) {
        if ((config?.type === "short") && (this.type !== "group") && shortRestDiceOn()) {
            try {
                await addShortRestDice(this, result);
            } catch (err) {
                console.error("Nik's DnD5e Tweaks | Song of Rest & Chef failed", err);
            }
        }
        return wrapped(config, result);
    }, "WRAPPER");

    Hooks.on("dnd5e.preRestCompleted", (actor, result, config) => {
        try {
            applySlotRecovery(actor, result, config, slotRecoveryOn);
            _applyResourceful(actor, result, config);
        } catch (err) {
            console.error("Nik's DnD5e Tweaks | Rest features failed", err);
        }
    });

    Hooks.on("renderShortRestDialog", (app, element) => renderSlotRecovery(app, element, slotRecoveryOn));

    log("Short & Long Rest Features initialized.");
}

// ── Automation section: what this feature recognizes ──────────────────

registerRecognition("enableResourceful", itemRecognizer(RESOURCEFUL, { types: ["feat"] }));
