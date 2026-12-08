/**
 * Weapon Mastery Automation: Which mastery a damage roll triggers (dnd5e cards and midi-qol workflows).
 * Part of the feature in `./index.js` (history and overview there).
 */
import { debug, isFeatureActive } from "../../../context.js";
import { isMidiMessage, canUseWeaponMasteries } from "../../../utils/module-compat.js";
import { getAttackForMessage, getUsageCard } from "../../../utils/attack-lookup.js";
import { actorHasMastery, applyMasteryEffect } from "./effects.js";
import { consumeVex, targetTokenDoc, applyVexEffect, removeSapFromActor } from "./vex.js";

/**
 * Resolve the mastery used for a damage roll.
 * Prefers the mastery chosen on the most recent attack roll from the same usage card, then the
 * last mastery dnd5e remembered for the activity, then the weapon's own mastery if the actor qualifies.
 * @param {ChatMessage} message           The damage roll message.
 * @param {Activity|null} activity
 * @param {Actor5e} attackerActor
 * @param {Item5e} weapon
 * @returns {string|null}
 */
export function resolveDamageMastery(message, activity, attackerActor, weapon) {
    const attackMessage = getAttackForMessage(message);
    if (attackMessage) {
        return attackMessage.system?.mastery || attackMessage.rolls?.[0]?.options?.mastery || null;
    }

    const activityId = activity?.id ?? message.system?.activity?.id;
    const lastMastery = activityId ? weapon.getFlag("dnd5e", `last.${activityId}.mastery`) : null;
    if (lastMastery) return lastMastery;

    const weaponMastery = weapon.system?.mastery;
    if (weaponMastery && actorHasMastery(attackerActor, weapon, weaponMastery)) return weaponMastery;
    return null;
}

/**
 * Handle newly created chat messages to evaluate weapon mastery triggers.
 * - Attack rolls: remove Sap from the attacking creature.
 * - Damage rolls: apply Sap or Slow to the damage roll's targets.
 * @param {ChatMessage} message
 * @param {object} options
 * @param {string} userId
 */
export async function onCreateChatMessage(message, options, userId) {
    try {
        if (!isFeatureActive("enableWeaponMasteries")) return;

        const isAuthor = message.author?.id ? message.author.id === game.user.id : (message.author === game.user || message.isAuthor);
        if (!isAuthor && userId !== game.user.id) return;

        const rollType = message.type;
        if (rollType !== "attack" && rollType !== "damage") return;

        // Rolls from a midi-qol workflow are handled by onMidiDamageRollComplete
        if (isMidiMessage(message)) return;

        // Resolve attacker actor
        let attackerActor = null;
        try {
            attackerActor = message.getAssociatedActor?.() ?? null;
        } catch {}
        if (!attackerActor) {
            const subjectUuid = message.system?.item?.uuid ?? message.getFlag("dnd5e", "subject.uuid");
            if (subjectUuid) {
                const doc = fromUuidSync(subjectUuid, { strict: false });
                attackerActor = doc?.actor ?? doc;
            }
        }
        if (!attackerActor && message.speaker?.token) {
            const scene = game.scenes.get(message.speaker.scene) ?? canvas.scene;
            const tokenDoc = scene?.tokens.get(message.speaker.token);
            attackerActor = tokenDoc?.actor;
        }
        if (!attackerActor && message.speaker?.actor) {
            attackerActor = game.actors.get(message.speaker.actor);
        }

        // If the attacking creature itself is sapped, remove Sap on ANY attack roll made
        if (rollType === "attack") {
            if (attackerActor) await removeSapFromActor(attackerActor);
            return;
        }

        // Characters, and NPCs with masteries from Nik's NPC Weapon Masteries
        if (!attackerActor || !canUseWeaponMasteries(attackerActor)) {
            debug("Weapon Mastery | Attacker can't use weapon masteries, skipping mastery application");
            return;
        }

        // Check activity type
        const activity = message.getAssociatedActivity?.() ?? null;

        const activityType = message.system?.activity?.type ?? activity?.type;
        if (activityType !== "attack") return;

        // Resolve weapon item with safe fallbacks
        let weapon = activity?.item;
        if (!weapon) {
            try {
                weapon = message.getAssociatedItem?.();
            } catch {}
        }
        weapon ??= (message.system?.item?.uuid ? fromUuidSync(message.system.item.uuid, { strict: false }) : null);
        if (!weapon || weapon.type !== "weapon") return;

        const originatingMessage = getUsageCard(message);
        const activeMastery = resolveDamageMastery(message, activity, attackerActor, weapon);
        if (!["sap", "slow", "vex"].includes(activeMastery)) return;

        // Vex needs damage to be dealt
        if ((activeMastery === "vex") && !((message.rolls ?? []).reduce((sum, r) => sum + (Number(r.total) || 0), 0) > 0)) return;

        // Damage roll targets, falling back to the usage card's targets
        const damageTargets = message.system?.targets;
        const originTargets = originatingMessage
            ? (originatingMessage.system?.targets)
            : null;
        const targets = (damageTargets?.length ? damageTargets : null)
            || (originTargets?.length ? originTargets : null)
            || [];

        if (!targets.length) {
            debug("Weapon Mastery | No targets found on damage roll, skipping");
            return;
        }

        debug(`Weapon Mastery | Damage rolled against ${targets.length} target(s) with ${activeMastery.toUpperCase()} mastery`);

        for (const target of targets) {
            if (activeMastery === "vex") {
                const tokenDoc = targetTokenDoc(target);
                if (tokenDoc) await applyVexEffect(attackerActor, tokenDoc, weapon);
                continue;
            }
            let targetActor = null;
            if (target.token) {
                const tokenDoc = fromUuidSync(target.token, { strict: false });
                targetActor = tokenDoc?.actor;
            }
            if (!targetActor && target.actor) {
                const doc = fromUuidSync(target.actor, { strict: false });
                targetActor = doc?.actor ?? doc;
            }
            if (!targetActor && target.uuid) {
                const doc = fromUuidSync(target.uuid, { strict: false });
                targetActor = doc?.actor ?? doc;
            }
            if (!targetActor || !(targetActor instanceof Actor)) continue;
            await applyMasteryEffect(activeMastery, targetActor, attackerActor, weapon);
        }
    } catch (err) {
        console.error("Weapon Mastery | Error processing roll message:", err);
    }
}

/**
 * Resolve the actor behind a midi-qol workflow target (a Token, TokenDocument or uuid).
 * @param {Token|TokenDocument|string} target
 * @returns {Actor5e|null}
 */
function _resolveMidiTargetActor(target) {
    if (!target) return null;
    if (typeof target === "string") {
        const doc = fromUuidSync(target, { strict: false });
        return doc?.actor ?? (doc instanceof Actor ? doc : null);
    }
    return target.actor ?? target.document?.actor ?? null;
}

/**
 * Hook midi-qol.DamageRollComplete: apply Sap or Slow to the targets a midi-qol workflow hit.
 * Fires on the client running the workflow (the attacker's), like the chat message handler.
 * @param {object} workflow  The midi-qol Workflow.
 */
export async function onMidiDamageRollComplete(workflow) {
    try {
        if (!isFeatureActive("enableWeaponMasteries")) return;

        const activity = workflow?.activity;
        if (activity?.type !== "attack") return;

        const attackerActor = workflow.actor ?? activity.actor;
        if (!attackerActor || !canUseWeaponMasteries(attackerActor)) return;

        const weapon = workflow.item ?? activity.item;
        if (!weapon || weapon.type !== "weapon") return;

        const hitTargets = [...(workflow.hitTargets ?? [])];
        if (!hitTargets.length) return;

        const lastMastery = activity.id ? weapon.getFlag("dnd5e", `last.${activity.id}.mastery`) : null;
        let activeMastery = workflow.attackRoll?.options?.mastery || lastMastery || null;
        if (!activeMastery && weapon.system?.mastery && actorHasMastery(attackerActor, weapon, weapon.system.mastery)) {
            activeMastery = weapon.system.mastery;
        }
        if (!["sap", "slow", "vex"].includes(activeMastery)) return;

        if (activeMastery === "vex") {
            const dealt = Number(workflow.damageTotal ?? (workflow.damageRolls ?? []).reduce((sum, r) => sum + (Number(r.total) || 0), 0));
            if (!(dealt > 0)) return;
            for (const target of hitTargets) {
                const tokenDoc = targetTokenDoc(target);
                if (tokenDoc) await applyVexEffect(attackerActor, tokenDoc, weapon);
            }
            return;
        }

        debug(`Weapon Mastery | midi-qol workflow hit ${hitTargets.length} target(s) with ${activeMastery.toUpperCase()} mastery`);

        for (const target of hitTargets) {
            const targetActor = _resolveMidiTargetActor(target);
            if (!targetActor || !(targetActor instanceof Actor)) continue;
            await applyMasteryEffect(activeMastery, targetActor, attackerActor, weapon);
        }
    } catch (err) {
        console.error("Weapon Mastery | Error processing midi-qol workflow:", err);
    }
}

/**
 * Hook dnd5e.rollAttack to remove Sap from any sapped creature that rolls an attack.
 * @param {D20Roll[]} rolls
 * @param {object} data
 */
export async function onRollAttack(rolls, data) {
    if (!isFeatureActive("enableWeaponMasteries")) return;

    try {
        const actor = data.subject?.actor;
        if (actor) await consumeVex(actor);
        if (actor) await removeSapFromActor(actor);
    } catch (err) {
        if (!err?.message?.includes("does not exist")) {
            console.error("Weapon Mastery | Error in dnd5e.rollAttack handler:", err);
        }
    }
}

/* -------------------------------------------- */
/*  Topple                                      */
/* -------------------------------------------- */
