/**
 * Area Spell Automation: The condition of a failed save for spells whose activity doesn't carry it (Web: Restrained).
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import { getUsageCard } from "../../../utils/attack-lookup.js";
import { getConcentrationEffect } from "./activity.js";
import { getProfile } from "./config.js";

/*
 * The official Web (PHB 2024) has a single Dexterity save activity with the 2d4 Fire damage of burning webs and no
 * effect, so neither dnd5e's effect tray nor Effects Only on Failed Saves can restrain anyone. `SpellProfile#failStatus`
 * names the condition. When a save rolled from the spell's card (the cast or an area trigger) fails, the creature gets
 * the condition as dnd5e's own status effect (static id), flagged with the card and made dependent on the caster's
 * concentration (`flags.dnd5e.dependentOn`, as the effect tray does), so it ends with the spell.
 *
 * A later success on the same card (a reroll, Legendary Resistance's forced success) removes it again, but only the
 * condition this card applied: Web's later start-of-turn saves don't free a creature that is already restrained
 * ("until it breaks free"). A creature that already has the condition from another source is left alone.
 *
 * One client applies it: the active GM, otherwise the user who rolled the save. midi-qol runs its own save workflow,
 * so this steps aside there.
 */

/**
 * Hook createChatMessage.
 * @param {ChatMessage5e} message
 */
export function onCreateSaveMessage(message) {
    _onSaveMessage(message);
}

/**
 * Hook updateChatMessage: Legendary Resistance marks an existing save message as resisted (`system.resisted`,
 * read by `forceSuccess`).
 * @param {ChatMessage5e} message
 * @param {object} changes
 */
export function onUpdateSaveMessage(message, changes) {
    if (foundry.utils.hasProperty(changes, "system.resisted")) _onSaveMessage(message);
}

/** @param {ChatMessage5e} message */
function _onSaveMessage(message) {
    if (message.type !== "save") return;
    if (!getSetting("enableDamageEmanation") || isMidiActive()) return;
    const activeGM = game.users.activeGM;
    if (activeGM ? !activeGM.isSelf : (message.author?.id !== game.user.id)) return;

    const card = getUsageCard(message);
    const activity = card?.system?.activity;
    const status = getProfile(activity?.item).failStatus;
    if (!status || !CONFIG.statusEffects.find(s => s.id === status)) return;

    const actor = message.getAssociatedToken()?.actor ?? message.getAssociatedActor?.();
    const [roll] = message.rolls;
    if (!actor || !(roll instanceof CONFIG.Dice.D20Roll)) return;

    const success = roll.isSuccess || message.system?.forceSuccess;
    const failure = !success && roll.isFailure;
    (failure ? _applyStatus(actor, status, card, activity) : success ? _removeStatus(actor, status, card) : null)
        ?.catch(err => console.error(`Nik's DnD5e Tweaks | Area Spells: Failed to update ${status} on ${actor.name}`, err));
}

/**
 * @param {Actor5e} actor
 * @param {string} status
 * @param {ChatMessage5e} card
 * @param {Activity} activity
 */
async function _applyStatus(actor, status, card, activity) {
    if (actor.statuses.has(status)) {
        debug(`Area Spells | ${actor.name} already has ${status}, not applying it from ${activity.item.name}`);
        return;
    }
    const effect = await ActiveEffect.implementation.fromStatusEffect(status);
    const concentration = getConcentrationEffect(activity.actor, activity.item);
    effect.updateSource({
        origin: activity.item.uuid,
        "flags.dnd5e.dependentOn": concentration?.uuid,
        [`flags.${MODULE_ID}.areaFailStatus`]: { card: card.id }
    });
    await ActiveEffect.implementation.create(effect.toObject(), { parent: actor, keepId: true });
    debug(`Area Spells | ${actor.name} failed the save against ${activity.item.name}: ${status}`);
}

/**
 * @param {Actor5e} actor
 * @param {string} status
 * @param {ChatMessage5e} card
 */
async function _removeStatus(actor, status, card) {
    const effects = actor.effects.filter(e => e.statuses.has(status)
        && (e.getFlag(MODULE_ID, "areaFailStatus")?.card === card.id));
    if (!effects.length) return;
    await actor.deleteEmbeddedDocuments("ActiveEffect", effects.map(e => e.id));
    debug(`Area Spells | ${actor.name} succeeded on the save after all: ${status} removed`);
}
