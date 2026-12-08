/**
 * Weapon Mastery Automation: Combat cleanup and socket requests to the active GM.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug } from "../../../context.js";
import { safeDeleteEffect, applyMasteryEffect } from "./effects.js";
import { applyProne, _openToppleSaveDialog } from "./topple.js";

/**
 * Hook deleteCombat to clean up any remaining mastery effects when combat is ended.
 * Prevents orphaned effects from persisting indefinitely.
 * @param {Combat} combat
 */
export async function onDeleteCombat(combat) {
    if (!game.user.isActiveGM) return;
    if (!getSetting("enableWeaponMasteries")) return;

    try {
        for (const combatant of combat.combatants ?? []) {
            const actor = combatant.actor;
            if (!actor) continue;

            const masteryEffects = actor.effects.filter(e => {
                const m = e.flags?.[MODULE_ID]?.mastery;
                let isMatch = m === "sap" || m === "slow" || m === "vex";
                if (!isMatch) {
                    const nameLower = (e.name || "").toLowerCase();
                    isMatch = nameLower.includes("sap") || nameLower.includes("slow");
                }
                return isMatch && ((e.start?.combat?.id ?? e.start?.combat) === combat.id);
            });

            for (const effect of masteryEffects) {
                debug(`Weapon Mastery | Deleting lingering combat mastery effect ${effect.name} on ${actor.name}`);
                await safeDeleteEffect(effect, actor);
            }
        }
    } catch (err) {
        console.error("Weapon Mastery | Error in deleteCombat handler:", err);
    }
}

/** Mastery effects the socket may create or remove. */
const SOCKET_MASTERIES = new Set(["sap", "slow", "vex"]);

/**
 * Resolve an actor (or a token's actor) from a UUID sent over the socket.
 * @param {string} uuid
 * @returns {Actor5e|null}
 */
function _socketActor(uuid) {
    const doc = uuid ? fromUuidSync(uuid, { strict: false }) : null;
    const actor = doc?.actor ?? doc;
    return (actor instanceof Actor) ? actor : null;
}

/**
 * Whether a user owns an actor (GMs own everything).
 * @param {User} user
 * @param {Actor5e|null} actor
 * @returns {boolean}
 */
function _owns(user, actor) {
    return Boolean(user && actor && (user.isGM || actor.testUserPermission(user, "OWNER")));
}

/**
 * Handle incoming socket messages on GM client for applying/removing weapon mastery effects.
 * The sender id comes from the server, never from the payload: the active GM only acts for a user who owns
 * the attacker (Sap, Slow), the saving creature (Topple) or one side of the effect (removal), and builds
 * the effect data itself.
 * @param {object} data
 * @param {string} senderId
 */
export async function weaponMasterySocketMessage(data, senderId) {
    if (data?.action === "openToppleSaveDialog") {
        if ((data.userId === game.user.id) && game.users.get(senderId)) await _openToppleSaveDialog(data.messageId);
        return;
    }
    if (!game.user.isActiveGM) return;
    const sender = game.users.get(senderId);
    if (!sender) return;

    try {
        if (data?.action === "applyWeaponMasteryEffect") {
            const actor = _socketActor(data.targetActorUuid);
            const attacker = _socketActor(data.attackerActorUuid);
            if (!actor || !["sap", "slow"].includes(data.mastery)) return;
            if (!_owns(sender, attacker)) {
                debug(`Weapon Mastery Socket | Ignored ${data.mastery} from ${sender.name}: not the attacker's owner`);
                return;
            }
            const weapon = data.weaponUuid ? fromUuidSync(data.weaponUuid, { strict: false }) : null;
            const ownWeapon = (weapon instanceof Item) && (weapon.actor === attacker) ? weapon : null;
            await applyMasteryEffect(data.mastery, actor, attacker, ownWeapon);
        } else if (data?.action === "resolveToppleSave") {
            const actor = _socketActor(data.targetActorUuid);
            const message = game.messages.get(data.messageId);
            const topple = message?.getFlag(MODULE_ID, "topple");
            if (!actor || !topple || topple.result || !_owns(sender, actor)) return;
            const toppled = _socketActor(topple.targetActorUuid);
            if (toppled !== actor) return;
            if (data.failed) await applyProne(actor);
            await message.setFlag(MODULE_ID, "topple.result", data.failed ? "prone" : "saved");
        } else if (data?.action === "removeWeaponMasteryEffect" && data.effectId) {
            const actor = _socketActor(data.targetActorUuid);
            const effect = actor?.effects.get(data.effectId);
            if (!effect) return;
            const mastery = effect.flags?.[MODULE_ID]?.mastery ?? effect.flags?.dnd5e?.rules;
            if (!SOCKET_MASTERIES.has(mastery)) return;
            const source = _socketActor(effect.flags?.[MODULE_ID]?.sourceActorUuid);
            if (!_owns(sender, actor) && !_owns(sender, source)) return;
            await safeDeleteEffect(effect, actor);
            debug(`Weapon Mastery Socket | GM removed effect ${data.effectId} on ${actor.name}`);
        }
    } catch (err) {
        console.error("Weapon Mastery | Error handling socket message:", err);
    }
}
