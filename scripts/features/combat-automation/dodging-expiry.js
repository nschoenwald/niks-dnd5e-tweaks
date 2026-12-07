/**
 * Feature: Dodging Ends on Your Turn
 * Description: Dodging lasts until the start of the dodging creature's next turn: new effects with the Dodging status
 * get dnd5e's "start of the target's turn" expiry, whether they come from the token HUD, the Dodge action or a
 * feature that applies Dodging.
 *
 * @introduced v14.153.0
 */
import { getSetting, debug } from "../../context.js";

const STATUS = "dodging";


/**
 * How it works
 *
 * dnd5e's Dodging status (`CONFIG.statusEffects`) has no duration, so a Dodging effect toggled on the token HUD
 * stays until someone removes it. The SRD Dodge effect uses `sourceStart`, which reads the turn of the effect's
 * origin actor, not of the creature that is dodging.
 *
 * preCreateActiveEffect (runs on the creating client, after dnd5e's `_preCreate`): an effect on an actor whose
 * statuses include Dodging gets `duration.expiry = "targetStart"` and `duration.value = null` when its expiry is
 * `sourceStart`, or when it has no length of its own (no finite `duration.value`) and no expiry or `turnStart`
 * (the start of anyone's turn). dnd5e's pseudo expiry (`ActiveEffect5e#isExpiryEvent`) then ends it at
 * the start of the affected actor's next turn, skipping the turn it was applied on. Out of combat it ends when game
 * time advances; an effect made out of combat ends at the first turn start of a combat. Summon Initiative's shared
 * companion turns are covered by its `isExpiryEvent` fallback to the summoner's turn.
 *
 * Left alone: effects with another expiry or a length of their own, e.g. 1 minute (a deliberate choice), effects on items
 * (transferred effects), and Dodging effects that existed before. Disable Active Effect Expiry stops this expiry
 * too, as it does every other.
 */

/**
 * @param {ActiveEffect} effect
 */
function _onPreCreateActiveEffect(effect) {
    if (!getSetting("enableDodgingExpiry")) return;
    if (!(effect.parent instanceof Actor)) return;
    if (!effect.statuses?.has(STATUS)) return;
    const { expiry, value } = effect.duration ?? {};
    const replace = (expiry === "sourceStart") || (!Number.isFinite(value) && (!expiry || (expiry === "turnStart")));
    if (!replace) return;
    effect.updateSource({ "duration.expiry": "targetStart", "duration.value": null });
    debug(`Dodging Ends on Your Turn | ${effect.parent.name}: "${effect.name}" ends at the start of its next turn`);
}

export function initDodgingExpiry() {
    Hooks.on("preCreateActiveEffect", _onPreCreateActiveEffect);
}
