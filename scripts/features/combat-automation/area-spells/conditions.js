/**
 * Area Spell Automation: The condition of a failed save for spells whose activity doesn't carry it (Web: Restrained;
 * Grease, Sleet Storm, Yolande's Regal Presence: Prone), and the End Concentration button of a failed Sleet Storm save.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import { getUsageCard } from "../../../utils/attack-lookup.js";
import { createEndConcentrationButton } from "../auto-roll-concentration.js";
import { getConcentrationEffect } from "./activity.js";
import { getProfile } from "./config.js";

/** @import { SpellProfile } from "./config.js"; */

/*
 * Some official activities (PHB 2024) don't carry the condition of a failed save: Web's single Dexterity save only
 * has the Fire damage of burning webs, Grease and Sleet Storm have no effect, Yolande's Regal Presence only deals its
 * damage. Neither dnd5e's effect tray nor Effects Only on Failed Saves can apply anything then.
 * `SpellProfile#failStatus` names the condition. When a save rolled from the spell's card (the cast or an area
 * trigger) fails, the creature gets the condition as dnd5e's own status effect (static id), flagged with the card.
 * With `failStatusEndsWithSpell` (Web) it is made dependent on the caster's concentration (`flags.dnd5e.dependentOn`,
 * as the effect tray does), so it ends with the spell; Prone stays until the creature stands up.
 * `failOffersEndConcentration` (Sleet Storm) adds Auto-Roll Concentration's End Concentration button to the failed save
 * card of a concentrating creature, so its player ends concentration (the GM can too). It isn't ended automatically.
 *
 * A later success on the same card (a reroll, Legendary Resistance's forced success) removes the condition again, but
 * only the one this card applied: Web's later start-of-turn saves don't free a creature that is already restrained
 * ("until it breaks free"). A creature that already has the condition from
 * another source is left alone.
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
 * read by `forceSuccess`), and a reroll or Retroactive Advantage changes its roll.
 * @param {ChatMessage5e} message
 * @param {object} changes
 */
export function onUpdateSaveMessage(message, changes) {
    if (foundry.utils.hasProperty(changes, "system.resisted") || ("rolls" in changes)) _onSaveMessage(message);
}

/** @param {ChatMessage5e} message */
function _onSaveMessage(message) {
    if (message.type !== "save") return;
    if (!getSetting("enableDamageEmanation") || isMidiActive()) return;
    const activeGM = game.users.activeGM;
    if (activeGM ? !activeGM.isSelf : (message.author?.id !== game.user.id)) return;

    const card = getUsageCard(message);
    const activity = card?.system?.activity;
    const profile = getProfile(activity?.item);
    const status = profile.failStatus;
    if (!status || !CONFIG.statusEffects.find(s => s.id === status)) return;

    const actor = message.getAssociatedToken()?.actor ?? message.getAssociatedActor?.();
    const [roll] = message.rolls;
    if (!actor || !(roll instanceof CONFIG.Dice.D20Roll)) return;

    const success = roll.isSuccess || message.system?.forceSuccess;
    const failure = !success && roll.isFailure;
    const update = failure ? _applyStatus(actor, profile, card, activity) : success ? _removeStatus(actor, status, card) : null;
    update?.catch(err => console.error(`Nik's DnD5e Tweaks | Area Spells: Failed to update ${status} on ${actor.name}`, err));
}

/**
 * @param {Actor5e} actor
 * @param {SpellProfile} profile
 * @param {ChatMessage5e} card
 * @param {Activity} activity
 */
async function _applyStatus(actor, profile, card, activity) {
    const status = profile.failStatus;
    if (actor.statuses.has(status)) {
        debug(`Area Spells | ${actor.name} already has ${status}, not applying it from ${activity.item.name}`);
        return;
    }
    const effect = await ActiveEffect.implementation.fromStatusEffect(status);
    const concentration = profile.failStatusEndsWithSpell ? getConcentrationEffect(activity.actor, activity.item) : null;
    const changes = { origin: activity.item.uuid, [`flags.${MODULE_ID}.areaFailStatus`]: { card: card.id } };
    if (concentration) changes["flags.dnd5e.dependentOn"] = concentration.uuid;
    effect.updateSource(changes);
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

/**
 * Hook dnd5e.renderChatMessage: the End Concentration button on a failed save against a spell with
 * `failOffersEndConcentration`, while the creature concentrates. (Core's renderChatMessageHTML runs before dnd5e
 * replaces the save card's content.)
 * @param {ChatMessage5e} message
 * @param {HTMLElement} html
 */
export function onRenderSaveMessage(message, html) {
    html = (html instanceof HTMLElement) ? html : html?.[0];
    if ((message.type !== "save") || !(html instanceof HTMLElement)) return;
    if (!getSetting("enableDamageEmanation") || html.querySelector(".nd5t-end-concentration-btn")) return;
    const activity = getUsageCard(message)?.system?.activity;
    if (!getProfile(activity?.item).failOffersEndConcentration) return;
    const [roll] = message.rolls;
    if (!(roll instanceof CONFIG.Dice.D20Roll) || !roll.isFailure || message.system?.forceSuccess) return;
    const actor = message.getAssociatedToken()?.actor ?? message.getAssociatedActor?.();
    if (!actor?.concentration?.effects?.size) return;
    const target = html.querySelector(".card-content") || html.querySelector(".message-content") || html;
    target.appendChild(createEndConcentrationButton(actor));
}
