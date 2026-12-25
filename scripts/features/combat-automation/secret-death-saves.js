/**
 * Feature: Secret Death Saves
 * Description: Death saving throws of player characters are rolled as Blind GM Rolls (only the GM sees them, and
 * players don't see the successes and failures on the sheet) or as Private GM Rolls (the roller sees them too).
 * A character stabilized by its third success keeps the three successes on its sheet.
 *
 * Idea from "Secret Death Saves" by malde (blind-death-saves 14.1), written anew.
 *
 * - Roll mode: set in `dnd5e.preRollDeathSaveV2` (the dialog's default, and rolls without a dialog) and again in
 *   `dnd5e.postDeathSaveRollConfiguration`, after the dialog, so neither the dialog nor another module (midi-qol's
 *   `rollSavesBlind`) can change it. dnd5e 6.1.2 creates the message with `message.rollMode` after that hook.
 * - Dialog: the Roll Mode field is removed from the roll configuration dialog of a covered death save.
 * - Chat card: the outcome ("X is stable", "X has died") and the HP regained on a natural 20 are already hidden from
 *   users who can't see the roll, by the Private Roll Tags patch (`patches/fix-private-roll-tags.js`).
 * - Stable: dnd5e resets successes and failures to 0 on the third success, so the sheet no longer shows that the
 *   creature is stable, and dnd5e (and Prompt for Death Saves) would let it roll again. The `dnd5e.rollDeathSaveV2`
 *   hook writes 3 successes instead; healing resets them (dnd5e's `preUpdateHP`). A new failure while stable (from
 *   damage at 0 HP: Damage at 0 Hit Points or midi-qol) resets the successes, as the creature is dying again.
 * - Sheet: in blind mode non-GM clients get the body class `nd5t-secret-death-saves` (and `…-npcs` when NPCs are
 *   covered), and `style.css` hides the success and failure marks on the dnd5e and Tidy5e sheets.
 *
 * @introduced v14.172.0
 * @updated v14.176.2 (a death save changed afterwards into the third success keeps the three successes too)
 * @updated v14.178.0 (the mode is shared with Damage at 0 Hit Points)
 */
import { debug, getSetting, isFeatureActive } from "../../context.js";

const BODY_CLASS = "nd5t-secret-death-saves";
const BODY_CLASS_NPCS = "nd5t-secret-death-saves-npcs";

/** The message mode of each setting choice (`CONFIG.ChatMessage.modes`). */
const MODES = { blind: "blind", private: "gm" };

/**
 * The message mode the death saves of this actor are rolled with, or null when the feature doesn't cover it.
 * @param {Actor5e|null|undefined} actor
 * @returns {string|null}
 */
export function deathSaveMode(actor) {
    if (!actor || !isFeatureActive("enableSecretDeathSaves")) return null;
    if ((actor.type !== "character") && !((actor.type === "npc") && getSetting("secretDeathSaves_npcs"))) return null;
    return MODES[getSetting("secretDeathSaves_mode")] ?? MODES.blind;
}

/**
 * What dnd5e writes to the character for a death save, with the three successes of a stabilized creature kept.
 * @param {Actor5e} actor
 * @param {string|null} outcome  dnd5e's outcome of the save.
 * @param {object} updates       Changed in place.
 */
export function keepStableSuccesses(actor, outcome, updates) {
    if ((outcome === "stable") && deathSaveMode(actor)) updates["system.attributes.death.success"] = 3;
}

/**
 * Whether a roll configuration is a death saving throw.
 * @param {object} config  dnd5e's roll process configuration.
 * @returns {boolean}
 */
function isDeathSave(config) {
    return Boolean(config?.hookNames?.includes("deathSave"));
}

/** Set the body classes that hide death save results on this client's sheets. */
export function refreshSecretDeathSaves() {
    const blind = !game.user.isGM && isFeatureActive("enableSecretDeathSaves")
        && (getSetting("secretDeathSaves_mode") !== "private");
    document.body.classList.toggle(BODY_CLASS, blind);
    document.body.classList.toggle(BODY_CLASS_NPCS, blind && Boolean(getSetting("secretDeathSaves_npcs")));
}

/** Initialize Secret Death Saves (setup hook). */
export function initSecretDeathSaves() {
    // The dialog's default, and the mode of rolls without a dialog
    Hooks.on("dnd5e.preRollDeathSaveV2", (config, dialog, message) => {
        const mode = deathSaveMode(config.subject);
        if (mode) message.rollMode = mode;
    });

    // After the dialog: whatever was picked there or set by another module
    Hooks.on("dnd5e.postDeathSaveRollConfiguration", (rolls, config, dialog, message) => {
        const mode = deathSaveMode(config.subject);
        if (!mode || (message.rollMode === mode)) return;
        debug(`Secret Death Saves | ${config.subject.name}: roll mode ${message.rollMode} → ${mode}.`);
        message.rollMode = mode;
    });

    // No Roll Mode choice in the dialog
    Hooks.on("renderRollConfigurationDialog", (app, element) => {
        if (!isDeathSave(app.config) || !deathSaveMode(app.config.subject)) return;
        const field = element.querySelector('[name="rollMode"]')?.closest(".form-group");
        if (!field) return;
        const fieldset = field.closest("fieldset");
        field.remove();
        if (fieldset && !fieldset.querySelector(".form-group")) fieldset.remove();
    });

    // Keep the three successes of a stabilized creature
    Hooks.on("dnd5e.rollDeathSaveV2", (rolls, details) => {
        keepStableSuccesses(details.subject, details.outcome, details.updates);
    });

    // A stable creature that gains a failure (damage at 0 HP) is dying again and rolls anew
    Hooks.on("preUpdateActor", (actor, changes) => {
        const death = actor.system.attributes?.death;
        if (!death || (death.success < 3) || (actor.system.attributes.hp.value > 0)) return;
        const failure = foundry.utils.getProperty(changes, "system.attributes.death.failure");
        if ((failure === undefined) || (failure <= death.failure)) return;
        if (foundry.utils.hasProperty(changes, "system.attributes.death.success") || !deathSaveMode(actor)) return;
        foundry.utils.setProperty(changes, "system.attributes.death.success", 0);
    });

    Hooks.once("ready", refreshSecretDeathSaves);
}
