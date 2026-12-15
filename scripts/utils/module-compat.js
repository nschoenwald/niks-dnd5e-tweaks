/**
 * Utility: Module Compatibility
 * Description: Central helpers that tell features whether midi-qol, Automated Conditions 5e or
 *              Automated Masteries 5e are active and which jobs they have been configured to take
 *              over, so the module can yield instead of doing the same job twice.
 *
 * @introduced v14.51.0
 * @updated v14.130.0 (canUseWeaponMasteries: NPCs through Nik's NPC Weapon Masteries)
 * @updated v14.134.0 (midiHandlesRangeCheck)
 * @updated v14.149.0 (compactCardsRetroAdvantage: Carolingian UI's retroactive advantage buttons)
 * @updated v14.171.0 (isRestRecoveryActive)
 */

const MIDI_ID = "midi-qol";
const AC5E_ID = "automated-conditions-5e";
const WM5E_ID = "wm5e";
const NPC_MASTERIES_ID = "niks-npc-weapon-masteries";
const REST_RECOVERY_ID = "rest-recovery";

/**
 * Whether Automated Conditions 5e is active. It computes advantage / disadvantage for d20 rolls
 * and marks its recommended roll button in roll dialogs.
 * @returns {boolean}
 */
export function isAc5eActive() {
    return Boolean(game.modules.get(AC5E_ID)?.active);
}

/**
 * Whether Rest Recovery for 5E is active. It replaces dnd5e's rest dialogs and automates Hit Point Die features,
 * Song of Rest, Chef, Arcane / Natural Recovery and Resourceful itself.
 * @returns {boolean}
 */
export function isRestRecoveryActive() {
    return Boolean(game.modules.get(REST_RECOVERY_ID)?.active);
}

/**
 * Whether Automated Masteries 5e is active. It automates all eight weapon masteries
 * (including Sap, Slow, Graze and Cleave) on its own.
 * @returns {boolean}
 */
export function isWm5eActive() {
    return Boolean(game.modules.get(WM5E_ID)?.active);
}

/**
 * Whether an actor can use weapon masteries: characters, and NPCs that Nik's NPC Weapon Masteries currently gives
 * them to (its enable setting and Challenge Rating filter). Which mastery a weapon offers is still decided by
 * dnd5e's `WeaponData#masteryOptions`, which that module extends for these NPCs.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
export function canUseWeaponMasteries(actor) {
    if (actor?.type === "character") return true;
    const npcMasteries = game.modules.get(NPC_MASTERIES_ID);
    return Boolean(npcMasteries?.active && npcMasteries.api?.hasMasteries?.(actor));
}

/** Global of the shared "dnd5e Compact Cards" package that Carolingian UI (and Flash Token Bar 5e) bundle. */
const COMPACT_CARDS_GLOBAL = "dnd5eCompactCards";

/** The package leaves its retroactive advantage buttons out while Ready Set Roll provides its own. */
const READY_SET_ROLL_ID = "ready-set-roll-5e";

/**
 * The module whose retroactive advantage buttons are in use on chat cards, or null. Carolingian UI (through its
 * bundled "dnd5e Compact Cards" package, which Flash Token Bar 5e bundles too) puts up / down buttons next to the
 * total of attack, check and save rolls when its "Retroactive advantage buttons" setting is on. One copy of the
 * package is active per world (its registry picks it), and it adds the buttons whether or not compact cards are on.
 * @returns {{id: string, label: string}|null}
 */
export function compactCardsRetroAdvantage() {
    const registry = globalThis[COMPACT_CARDS_GLOBAL];
    const active = registry?.active;
    if (!active?.activated || !active.isSupported) return null;
    if (game.modules.get(READY_SET_ROLL_ID)?.active) return null;
    let on = true;
    try {
        // The package treats a missing or failing setting as on
        on = active.options?.settings?.retroAdvantage?.() ?? true;
    } catch {
        on = true;
    }
    if (!on) return null;
    const id = registry.activeId ?? active.options?.id ?? "";
    return { id, label: game.modules.get(id)?.title ?? "Carolingian UI" };
}

/**
 * Whether midi-qol is installed and enabled in this world.
 * @returns {boolean}
 */
export function isMidiActive() {
    return Boolean(game.modules.get(MIDI_ID)?.active);
}

/**
 * Read midi-qol's live configuration settings object.
 * Prefers the live object exposed by midi's API and falls back to the stored world setting.
 * @returns {object|null}  The settings object, or null when midi-qol is inactive or unreadable.
 */
export function getMidiSettings() {
    if (!isMidiActive()) return null;
    try {
        return globalThis.MidiQOL?.configSettings?.() ?? game.settings.get(MIDI_ID, "ConfigSettings") ?? null;
    } catch {
        return null;
    }
}

/**
 * Value of one of midi-qol's optional rules for this user (false while optional rules are off). Uses midi's own
 * `checkRule`, which also honours the GM's "toggle optional rules" switch, and mirrors it when the API is missing.
 * @param {string} rule  Key in midi's `optionalRules`.
 * @returns {*}
 */
export function midiCheckRule(rule) {
    if (!isMidiActive()) return false;
    try {
        const checkRule = globalThis.MidiQOL?.checkRule;
        if (typeof checkRule === "function") return checkRule(rule);
    } catch {
        // Fall back to the stored settings below
    }
    const settings = getMidiSettings();
    if (!settings) return false;
    let enabled = Boolean(settings.optionalRulesEnabled);
    if (game.user?.isGM && settings.toggleOptionalRules) enabled = !enabled;
    return enabled ? settings.optionalRules?.[rule] : false;
}

/**
 * Whether midi-qol's optional "Condition Rules" add the attack, check and save effects of the conditions
 * (midi-qol 14.6.7 and later).
 * @returns {boolean}
 */
export function midiHandlesConditionRules() {
    return Boolean(midiCheckRule("conditionRules"));
}

/**
 * Whether midi-qol's optional "Invisible / can't see" rule gives attacks Advantage or Disadvantage when one side
 * can't see the other, which also covers Blinded and Invisible creatures.
 * @returns {boolean}
 */
export function midiHandlesCantSee() {
    const value = midiCheckRule("invisAdvantage");
    return Boolean(value) && (value !== "none");
}

/**
 * Whether midi-qol's optional "Nearby Foe" rule gives ranged attacks Disadvantage while an enemy is close
 * (its value is the distance in feet; 0 turns it off).
 * @returns {boolean}
 */
export function midiHandlesNearbyFoe() {
    const value = midiCheckRule("nearbyFoe");
    return (value === true) || (Number(value) > 0);
}

/**
 * Whether midi-qol's "Check range" mechanic is on ("longfail" or "longdisadv"). Either applies Disadvantage at long
 * range, including thrown weapons rolled in a melee mode. It's a mechanic, not an optional rule: midi reads it
 * unless the GM's "toggle optional rules" switch is on (`checkMechanic`).
 * @returns {boolean}
 */
export function midiHandlesRangeCheck() {
    const settings = getMidiSettings();
    if (!settings || settings.toggleOptionalRules) return false;
    const value = settings.optionalRules?.checkRange;
    return Boolean(value) && (value !== "none");
}

/**
 * Whether midi-qol automatically applies damage to targets ("Yes", "Yes + damage card", ...).
 * @returns {boolean}
 */
export function midiAutoAppliesDamage() {
    const value = getMidiSettings()?.autoApplyDamage;
    return typeof value === "string" && value.toLowerCase().startsWith("yes");
}

/**
 * Whether midi-qol automatically applies item Active Effects to targets.
 * @returns {boolean}
 */
export function midiAppliesItemEffects() {
    const value = getMidiSettings()?.autoItemEffects;
    return Boolean(value) && value !== "off" && value !== "none";
}

/**
 * Whether midi-qol rolls concentration saves itself when a concentrating actor takes damage.
 * "chatOnly" is dnd5e's default prompt passed through unchanged, so it does not count.
 * @returns {boolean}
 */
export function midiHandlesConcentration() {
    const value = getMidiSettings()?.doConcentrationCheck;
    return value === "chat" || value === "item";
}

/**
 * Whether midi-qol ends concentration itself when a concentration save made through
 * `Actor5e#rollConcentration` fails. midi skips this in its "item" mode, where the
 * concentration check item's own workflow handles the result.
 * @returns {boolean}
 */
export function midiEndsConcentrationOnFailure() {
    const settings = getMidiSettings();
    return Boolean(settings?.removeConcentration) && settings.doConcentrationCheck !== "item";
}

/**
 * Whether midi-qol applies a dead / unconscious status when a creature drops to 0 HP.
 * @returns {boolean}
 */
export function midiAppliesZeroHPStatus() {
    const value = getMidiSettings()?.addDead;
    return Boolean(value) && value !== "none";
}

/**
 * Whether midi-qol marks the combatant of a creature at 0 HP as defeated.
 * Mirrors midi's own split: characters, player-owned and important NPCs use the player setting.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
export function midiMarksDefeated(actor) {
    const settings = getMidiSettings();
    if (!settings || !midiAppliesZeroHPStatus()) return false;
    const isPlayerSide = actor?.type === "character" || actor?.hasPlayerOwner || actor?.system?.traits?.important;
    return Boolean(isPlayerSide ? settings.markPlayerDefeated : settings.markNonPlayerDefeated);
}

/**
 * Whether a chat message is a midi-qol workflow card or a roll midi-qol evaluated as part of a
 * workflow. Changing such a message after the fact does not update midi's results.
 * @param {ChatMessage} message
 * @returns {boolean}
 */
export function isMidiMessage(message) {
    if (!message || !isMidiActive()) return false;
    if (message.system?.midi) return true;
    const flags = message.flags?.[MIDI_ID];
    return Boolean(flags && typeof flags === "object" && Object.keys(flags).length);
}

/**
 * Resolve the midi-qol workflow attached to a roll process configuration, if any.
 * midi passes either the workflow itself or its id / item card uuid in `config.midiOptions`.
 * @param {object} config  Roll process configuration.
 * @returns {object|null}  The midi Workflow, or null.
 */
export function getMidiWorkflow(config) {
    if (!isMidiActive()) return null;
    const options = config?.midiOptions ?? {};
    const workflow = options.workflow ?? config?.workflow;
    if (workflow) return workflow;
    const id = options.workflowId ?? options.itemCardUuid;
    if (!id) return null;
    try {
        return globalThis.MidiQOL?.Workflow?.getWorkflow?.(id) ?? null;
    } catch {
        return null;
    }
}

/**
 * Resolve the item behind a midi-qol roll configuration: the workflow's item, or the item of
 * the workflow's chat card when the workflow is no longer in memory.
 * @param {object} config  Roll process configuration.
 * @returns {Item5e|null}
 */
export function getMidiSourceItem(config) {
    const workflow = getMidiWorkflow(config);
    const item = workflow?.saveActivity?.item ?? workflow?.item ?? workflow?.activity?.item;
    if (item) return item;
    const cardUuid = config?.midiOptions?.itemCardUuid;
    if (!cardUuid) return null;
    try {
        return fromUuidSync(cardUuid)?.getAssociatedItem?.() ?? null;
    } catch {
        return null;
    }
}
