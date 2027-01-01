/**
 * Feature: No-Target Warning
 * Description: Warns in the attack, damage / healing and usage dialogs when nothing is targeted. Targeting a token
 *              while the dialog is open removes the warning, and the roll or card then uses that target. Healing and
 *              spells aimed at friends offer Self and allies to check, also on scenes without tokens. When the dialog
 *              is skipped, a notification (or, by personal choice, a question) takes its place. Healing and effects
 *              meant for allies also warn when only enemies are targeted (left over from an attack), with the same picker.
 *
 * @introduced v14.115.0
 * @updated v14.155.0 (spells and features without rolls; target picker for Self and allies, with actor-only targets on
 *   scenes without tokens; split into modules)
 * @updated v14.161.0 (Projectile Targeting's No Target rolls aren't warned about)
 * @updated v14.164.3 (usage cards take the targets picked or targeted while the usage dialog is open)
 * @updated v14.165.0 (warns when healing or an effect meant for allies has only enemies targeted; picking untargets them)
 * @updated v14.180.0 (no target picker for harmful effects such as Hunter's Mark and Hex)
 */
import { debug, getSetting } from "../../../context.js";
import { patchMethod } from "../../../utils/patch-helper.js";
import { onTargetToken } from "./box.js";
import { onCloseRollDialog, onPostRollConfiguration, onRenderRollDialog, wrapBuildConfigure } from "./rolls.js";
import { USAGE_TYPES, onCloseUsageDialog, onPreCreateUsageMessage, onPreUseActivity, onRenderUsageDialog, wrapUse } from "./usage.js";
import { patchActorTargets } from "./actor-targets.js";

/*
 * Overview
 *
 * - `checks.js`: which rolls and activities are warned about, the scene setting, target lists.
 * - `box.js`: the box at the top of the dialogs (warning line, target picker), open dialogs, `targetToken`.
 * - `picker.js`: Self and allies (tokens on the scene, or the primary party's actors without tokens), range marks.
 * - `rolls.js`: attack and damage / healing rolls (dialog box, targets after the dialog, skipped dialog).
 * - `usage.js`: activities without attack or damage rolls (usage dialog box, card targets, skipped dialog).
 * - `confirm.js`: the "Ask before rolling" question, with the picker for healing and activities aimed at friends.
 * - `actor-targets.js`: patches so actor-only targets work for player effect trays and healing trays.
 *
 * Only enemies targeted (`noTargetWarningEnemies`): healing rolls (unless the activity targets enemies) and utility
 * activities meant for an ally or a willing creature warn when every target is on the other side of the caster (token
 * disposition Friendly against Hostile; Neutral and Secret never count). Checking someone in the picker, or picking in
 * the question, untargets those enemies, so the card records the right creature. Not used with midi-qol.
 *
 * Skipped: activities that affect Self, rolls without an activity (enricher links), templates (usage), rolls made
 * deliberately without a target (Projectile Targeting's No Target button), and depending
 * on the scene setting scenes without tokens or rolls outside combat (the picker still shows, as a neutral list).
 *
 * midi-qol: its workflow takes the targets when the activity is used, so the targets aren't refreshed after the
 * dialog, the warning doesn't promise that, there is no picker, and the question is never shown (midi has
 * "Requires Targets").
 */

/**
 * Initialize the No-Target Warning. Called once during the "setup" phase from main.js.
 * Does nothing when the world setting is off (changing it reloads the game).
 */
export function initNoTargetWarning() {
    if (!getSetting("enableNoTargetWarning")) return;
    Hooks.on("renderRollConfigurationDialog", onRenderRollDialog);
    Hooks.on("closeRollConfigurationDialog", onCloseRollDialog);
    Hooks.on("dnd5e.postAttackRollConfiguration", onPostRollConfiguration);
    Hooks.on("dnd5e.postDamageRollConfiguration", onPostRollConfiguration);
    patchMethod("dnd5e.dice.BasicRoll.buildConfigure", wrapBuildConfigure, "WRAPPER");

    Hooks.on("dnd5e.preUseActivity", onPreUseActivity);
    Hooks.on("renderActivityUsageDialog", onRenderUsageDialog);
    Hooks.on("closeActivityUsageDialog", onCloseUsageDialog);
    Hooks.on("dnd5e.preCreateUsageMessage", onPreCreateUsageMessage);
    for (const type of USAGE_TYPES) {
        if (CONFIG.DND5E.activityTypes?.[type]?.documentClass) {
            patchMethod(`CONFIG.DND5E.activityTypes.${type}.documentClass.prototype.use`, wrapUse, "MIXED");
        }
    }

    Hooks.on("targetToken", onTargetToken);
    patchActorTargets();
    document.body.classList.add("nd5t-no-target-warning");
    debug("No-Target Warning | Initialized");
}
