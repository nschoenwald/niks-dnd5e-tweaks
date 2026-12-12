/**
 * Feature: Duplicate Token Warning: Place Members (D&D 5e part of Nik's Foundry Tweaks' Duplicate Token Warning)
 * Description: The Place Members button of groups and encounters asks first when a player character or linked NPC among
 * the members already has a token on the scene: keep the new tokens, keep both, or cancel.
 *
 * Switched by core's "Duplicate Token Warning" setting, no setting here. Uses core's
 * `api.duplicateTokens.askAndCreate` (API_VERSION 14, Nik's Foundry Tweaks 14.42.0); with an older core the button
 * works as without this feature.
 *
 * Core can't do this alone: dnd5e creates these tokens the same way as summons, which must not ask.
 *
 * @introduced v14.168.0
 */
import { debug } from "../../context.js";
import { coreApi } from "../../core-integration.js";
import { patchMethod } from "../../utils/patch-helper.js";

/** Wrapper for `placeMembers` of the group and encounter data models. */
async function onPlaceMembers(wrapped, ...args) {
    const askAndCreate = coreApi()?.duplicateTokens?.askAndCreate;
    if (!askAndCreate || !game.user.isGM || !canvas.scene) return wrapped(...args);

    const members = await this.getPlaceableMembers();
    const create = async () => {
        // Encounters roll their quantities and import compendium actors in `getPlaceableMembers`, so dnd5e gets the
        // result from above instead of asking again. Only for its next call.
        Object.defineProperty(this, "getPlaceableMembers", {
            configurable: true,
            value: async () => {
                delete this.getPlaceableMembers;
                return members;
            }
        });
        try {
            return await wrapped(...args);
        } finally {
            delete this.getPlaceableMembers;
        }
    };
    return askAndCreate({ actors: members.map(member => member.actor).filter(actor => actor), create });
}

export function initPlaceMembersWarning() {
    for (const type of ["group", "encounter"]) {
        patchMethod(`CONFIG.Actor.dataModels.${type}.prototype.placeMembers`, onPlaceMembers, "MIXED");
    }
    debug("Duplicate Token Warning: Place Members | Initialized");
}
