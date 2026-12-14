/**
 * Feature: Crusher & Slasher
 * Description: The once-per-turn benefit and the Enhanced Critical of both feats (2014 and 2024 rules):
 *              - Slasher: the creature's Speed is 10 ft lower; on a critical hit it has Disadvantage on attack rolls.
 *              - Crusher: a button on the damage card moves the creature 5 ft; on a critical hit attack rolls against it
 *                have Advantage.
 *              Piercer is part of Dice Rerolls.
 *
 * @introduced v14.169.0
 */

/*
 * Overview
 *
 * - `hit.js`: reads the hit from a damage card: feats, creatures, critical.
 * - `effects.js`: the effects. `push.js`: Crusher's push.
 *
 * The feats have no activity, so dnd5e never offers their effects on a card. Everything starts from the damage roll of
 * an attack, on the client that rolled it, like Sap and Slow: only that roll says which damage types the hit deals.
 * Slasher's Speed reduction goes to the first creature hit each turn that doesn't have it yet. Off-turn hits
 * (Opportunity Attacks) count for the turn they happen on, as the rules say.
 *
 * midi-qol: effects from its `midi-qol.DamageRollComplete` hook (creatures its workflow hit). Its cards hold the whole
 * workflow, so Crusher's push button isn't offered there.
 */
import { MODULE_ID, getSetting, log } from "../../../context.js";
import { isMidiActive } from "../../../utils/module-compat.js";
import { registerSocketHandlers } from "../../../utils/socket-router.js";
import { hasUsedBonusThisTurn, markBonusUsedThisTurn } from "../conditional-damage/combat-turn.js";
import { EFFECTS, applyFeatEffect, onDeleteCombat, removeCriticalEffects } from "./effects.js";
import { featsFor, findFeat, readHit } from "./hit.js";
import { onPreCreateChatMessage, onPushSocket, onRenderChatMessage, onUpdateChatMessage, turnOf } from "./push.js";

export { attackOf } from "./hit.js";

const HAMSTRING_USE = "slasherHamstring";

/**
 * Initialize. Called once in `setup`.
 */
export function initDamageFeats() {
    Hooks.on("preCreateChatMessage", onPreCreateChatMessage);
    Hooks.on("createChatMessage", _onCreateChatMessage);
    Hooks.on("updateChatMessage", onUpdateChatMessage);
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        try {
            onRenderChatMessage(message, html instanceof HTMLElement ? html : html?.[0]);
        } catch (err) {
            console.error(`${MODULE_ID} | Crusher: the push button failed`, err);
        }
    });
    Hooks.on("deleteCombat", onDeleteCombat);
    if (isMidiActive()) Hooks.on("midi-qol.DamageRollComplete", _onMidiDamageRollComplete);
    log("Crusher & Slasher initialized");
}

/**
 * Put the effects of a hit on the creatures.
 * @param {import("./hit.js").FeatHit} hit
 */
async function _applyHit({ attacker, crusher, slasher, isCritical, targets }, messageId = null) {
    const turn = turnOf(attacker);
    for (const { actor } of targets) {
        if (slasher && !hasUsedBonusThisTurn(attacker, HAMSTRING_USE, turn)
            && await applyFeatEffect("hamstring", actor, attacker, slasher, messageId)) {
            markBonusUsedThisTurn(attacker, HAMSTRING_USE, turn);
        }
        if (isCritical) await _applyCritical(actor, { attacker, crusher, slasher }, messageId);
    }
}

async function _applyCritical(actor, { attacker, crusher, slasher }, messageId) {
    if (slasher) await applyFeatEffect("slashed", actor, attacker, slasher, messageId);
    if (crusher) await applyFeatEffect("crushed", actor, attacker, crusher, messageId);
}

/**
 * A damage card was changed to a critical or normal hit (Retroactive Critical Hit, on the active GM's client): add or
 * remove the critical hit effects. Ones from another hit stay.
 * @param {ChatMessage} message
 */
export async function syncCriticalEffects(message) {
    if (!getSetting("enableDamageFeats")) return;
    const hit = readHit(message);
    if (!hit) return;
    if (!hit.isCritical) return removeCriticalEffects(hit.targets.map(t => t.actor), message.id);
    for (const { actor } of hit.targets) await _applyCritical(actor, hit, message.id);
}

/**
 * createChatMessage: a damage roll of this user.
 * @param {ChatMessage} message
 * @param {object} options
 * @param {string} userId
 */
async function _onCreateChatMessage(message, options, userId) {
    if ((userId !== game.user.id) || (message.type !== "damage") || !getSetting("enableDamageFeats")) return;
    try {
        const hit = readHit(message);
        if (hit) await _applyHit(hit, message.id);
    } catch (err) {
        console.error(`${MODULE_ID} | Crusher & Slasher failed`, err);
    }
}

/**
 * midi-qol.DamageRollComplete: the creatures a midi-qol workflow hit, on the attacker's client.
 * @param {object} workflow
 */
async function _onMidiDamageRollComplete(workflow) {
    if (!getSetting("enableDamageFeats") || (workflow?.activity?.type !== "attack")) return;
    try {
        const attacker = workflow.actor ?? workflow.activity.actor;
        const feats = featsFor(attacker, workflow.damageRolls);
        if (!feats) return;
        const targets = Array.from(workflow.hitTargets ?? [], t => ({ actor: t.actor ?? t.document?.actor }))
            .filter(t => (t.actor instanceof Actor) && (t.actor !== attacker));
        await _applyHit({ attacker, ...feats, isCritical: Boolean(workflow.isCritical), targets });
    } catch (err) {
        console.error(`${MODULE_ID} | Crusher & Slasher failed for a midi-qol workflow`, err);
    }
}

/**
 * Requests to the active GM. The sender must own the attacker, and the attacker must have the feat.
 * @param {object} data
 * @param {string} senderId  From the server.
 */
async function _onSocketMessage(data, senderId) {
    const sender = game.users.get(senderId);
    if (!sender) return;
    if (data.action !== "applyDamageFeatEffect") return onPushSocket(data, sender);
    if (!game.user.isActiveGM || !getSetting("enableDamageFeats") || !Object.hasOwn(EFFECTS, data.kind)) return;
    const [target, attacker] = [data.targetActorUuid, data.attackerActorUuid].map(uuid => {
        const doc = (typeof uuid === "string") ? fromUuidSync(uuid, { strict: false }) : null;
        return doc?.actor ?? doc;
    });
    if (!(target instanceof Actor) || !(attacker instanceof Actor) || !attacker.testUserPermission(sender, "OWNER")) return;
    const feat = findFeat(attacker, EFFECTS[data.kind].feat);
    if (feat) await applyFeatEffect(data.kind, target, attacker, feat, typeof data.messageId === "string" ? data.messageId : null);
}

registerSocketHandlers("Crusher & Slasher", ["applyDamageFeatEffect", "crusherPush", "crusherPushRefused"], _onSocketMessage);
