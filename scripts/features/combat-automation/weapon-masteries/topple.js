/**
 * Weapon Mastery Automation: Topple: the save prompt, the roll dialog on the right client, and the Prone condition.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, getSetting, debug, isFeatureActive } from "../../../context.js";
import { isMidiMessage, canUseWeaponMasteries } from "../../../utils/module-compat.js";
import { emitSocket, emitToActiveGM } from "../../../utils/socket-router.js";
import { getAttackForMessage, getUsageCard } from "../../../utils/attack-lookup.js";
import { getResponsibleUser } from "../../../utils/responsible-user.js";
import { toppleTriggered } from "./effects.js";
import { catHandlesMasteries } from "./vex.js";
import { resolveDamageMastery } from "./damage.js";

/** The Topple prompt whose save button this client clicked last, until that save is rolled. */
let _pendingTopplePrompt = null;

/**
 * Whether an actor currently has the Prone condition.
 * @param {Actor5e} actor
 * @returns {boolean}
 */
function _isProne(actor) {
    return Boolean(actor?.statuses?.has("prone"));
}

/**
 * Give an actor the Prone condition. Callers make sure this client owns the actor
 * (it applied the damage or rolled the save) or is the active GM.
 * @param {Actor5e} actor
 */
export async function applyProne(actor) {
    if (!actor || _isProne(actor)) return;
    if (actor.isOwner) {
        await actor.toggleStatusEffect("prone", { active: true });
        debug(`Weapon Mastery | ✓ ${actor.name} is Prone (Topple)`);
    }
}

/**
 * Hook dnd5e.applyDamage: when the damage of a weapon attack with the Topple mastery is applied,
 * the target makes a Constitution saving throw or has the Prone condition.
 * Fires on the client that applied the damage, which owns the damaged actor.
 * @param {Actor5e} targetActor
 * @param {number} amount
 * @param {object} options      Damage application options; `origin` or `originatingMessage` is the
 *                              damage roll, the usage card or midi-qol's item card.
 */
export async function onApplyDamage(targetActor, amount, options = {}) {
    try {
        if (!isFeatureActive("enableWeaponMasteries")) return;
        if (!(targetActor instanceof Actor) || (amount < 0)) return;

        let message = options.originatingMessage ?? options.origin;
        if (typeof message === "string") message = game.messages.get(message) ?? fromUuidSync(message, { strict: false });
        if (!(message instanceof ChatMessage)) return;

        const activity = message.getAssociatedActivity?.() ?? null;
        if (activity?.type !== "attack") return;

        const weapon = activity.item;
        if (!weapon || weapon.type !== "weapon") return;

        const attackerActor = activity.actor;
        if (!attackerActor || !canUseWeaponMasteries(attackerActor) || attackerActor === targetActor) return;

        // A damage roll points to its usage card; a usage card or midi item card is the card itself
        const usageMessage = getUsageCard(message) ?? message;
        const attackMessage = getAttackForMessage(message);

        // midi-qol rolls the attack inside its workflow; the workflow lives on the attacker's client
        let midiAttackOptions = null;
        if (!attackMessage && isMidiMessage(message)) {
            try {
                midiAttackOptions = globalThis.MidiQOL?.Workflow?.getWorkflow?.(usageMessage.uuid)?.attackRoll?.options ?? null;
            } catch {}
        }

        let mastery;
        if (attackMessage) mastery = attackMessage.system?.mastery || attackMessage.rolls?.[0]?.options?.mastery || null;
        else if (midiAttackOptions?.mastery) mastery = midiAttackOptions.mastery;
        else mastery = resolveDamageMastery(message, activity, attackerActor, weapon);
        if (mastery !== "topple") return;
        if (catHandlesMasteries(attackerActor)) {
            debug(`Weapon Mastery | midi-qol's weapon mastery automation handles Topple for ${attackerActor.name}`);
            return;
        }

        const triggerKey = `${attackMessage?.id ?? usageMessage.id}:${targetActor.uuid}`;
        if (toppleTriggered.has(triggerKey)) {
            debug(`Weapon Mastery | Topple already triggered for ${targetActor.name} by this attack, skipping`);
            return;
        }
        toppleTriggered.add(triggerKey);

        if (_isProne(targetActor)) {
            debug(`Weapon Mastery | ${targetActor.name} is already Prone, skipping Topple`);
            return;
        }

        const ability = attackMessage?.system?.ability
            || attackMessage?.rolls?.[0]?.options?.ability
            || midiAttackOptions?.ability
            || weapon.getFlag("dnd5e", `last.${activity.id}.ability`)
            || activity.ability
            || "str";
        const abilityMod = attackerActor.system.abilities?.[ability]?.mod ?? 0;
        const dc = 8 + abilityMod + (attackerActor.system.attributes?.prof ?? 0);

        debug(`Weapon Mastery | TOPPLE on ${targetActor.name}: Constitution save DC ${dc}`);
        const saveMode = getSetting("masteryToppleSaveMode");
        if (saveMode === "auto") {
            await _rollToppleSave(targetActor, dc);
            return;
        }
        const prompt = await _createTopplePrompt(targetActor, attackerActor, weapon, dc);
        if (prompt && (saveMode !== "prompt")) _requestToppleSaveDialog(prompt, targetActor);
    } catch (err) {
        console.error("Weapon Mastery | Error processing Topple on damage application:", err);
    }
}

/**
 * Roll the Topple saving throw for the target right away and knock it Prone on a failure.
 * @param {Actor5e} targetActor
 * @param {number} dc
 */
async function _rollToppleSave(targetActor, dc) {
    const rolls = await targetActor.rollSavingThrow({ ability: "con", target: dc }, { configure: false }, {
        data: { flags: { [MODULE_ID]: { toppleSave: { promptId: null, targetActorUuid: targetActor.uuid } } } }
    });
    const roll = rolls?.[0];
    if (!roll) return;
    if (roll.total < dc) await applyProne(targetActor);
}

/**
 * Whisper a Constitution saving throw prompt for the Topple mastery to the target's owners.
 * @param {Actor5e} targetActor
 * @param {Actor5e} attackerActor
 * @param {Item5e} weapon
 * @param {number} dc
 * @returns {Promise<ChatMessage|undefined>}
 */
async function _createTopplePrompt(targetActor, attackerActor, weapon, dc) {
    const token = targetActor.token ?? targetActor.getActiveTokens?.(false, true)?.[0] ?? null;
    return ChatMessage.implementation.create({
        speaker: ChatMessage.implementation.getSpeaker({ actor: targetActor, token }),
        flavor: `<strong>Topple</strong>: ${attackerActor.name}'s ${weapon.name} knocks ${targetActor.name} Prone unless they succeed on a Constitution saving throw.`,
        system: { broadcast: false, buttons: [{ type: "save", ability: "con", dc, format: "short" }] },
        type: "prompt",
        whisper: game.users.filter(u => targetActor.testUserPermission(u, "OWNER")).map(u => u.id),
        flags: {
            [MODULE_ID]: {
                topple: { targetActorUuid: targetActor.uuid, sourceActorUuid: attackerActor.uuid, dc, result: null }
            }
        }
    });
}

/**
 * Open the Topple save dialog on the client responsible for the target, like concentration saves:
 * its first connected player owner, otherwise the active GM. The prompt card stays as a fallback
 * if the dialog is closed without rolling.
 * @param {ChatMessage} prompt
 * @param {Actor5e} targetActor
 */
function _requestToppleSaveDialog(prompt, targetActor) {
    const user = getResponsibleUser(targetActor);
    if (!user) return;
    if (user.isSelf) {
        _openToppleSaveDialog(prompt.id);
        return;
    }
    emitSocket({ action: "openToppleSaveDialog", userId: user.id, messageId: prompt.id }, { to: user });
}

/**
 * Open the saving throw dialog for a Topple prompt on this client. The save resolves the prompt
 * through onRollSavingThrow, just like clicking the card's button.
 * @param {string} messageId
 */
export async function _openToppleSaveDialog(messageId) {
    const topple = game.messages.get(messageId)?.getFlag(MODULE_ID, "topple");
    if (!topple || topple.result) return;
    const target = fromUuidSync(topple.targetActorUuid, { strict: false });
    const actor = target?.actor ?? target;
    if (!(actor instanceof Actor)) return;

    const pending = { messageId, targetActorUuid: topple.targetActorUuid, dc: topple.dc };
    _pendingTopplePrompt = pending;
    try {
        await actor.rollSavingThrow({ ability: "con", target: topple.dc });
    } catch (err) {
        console.error("Weapon Mastery | Error opening Topple saving throw dialog:", err);
    } finally {
        // Dialog closed without rolling
        if (_pendingTopplePrompt === pending) _pendingTopplePrompt = null;
    }
}

/**
 * Hook renderChatMessageHTML for Topple prompts: remember which prompt's save button was clicked,
 * and show the outcome once the save has been rolled.
 * @param {ChatMessage} message
 * @param {HTMLElement} html
 */
export function onRenderTopplePrompt(message, html) {
    const topple = message.getFlag(MODULE_ID, "topple");
    if (!topple || !(html instanceof HTMLElement)) return;

    if (topple.result) {
        html.querySelectorAll('button[data-action="roll"]').forEach(button => { button.disabled = true; });
        const content = html.querySelector(".message-content") ?? html;
        if (!content.querySelector(".nd5t-topple-result")) {
            const result = document.createElement("div");
            result.classList.add("nd5t-topple-result");
            result.innerHTML = {
                prone: '<i class="fa-solid fa-person-falling" inert></i> Failed: knocked Prone',
                resisted: '<i class="fa-solid fa-dragon" inert></i> Legendary Resistance: stays standing'
            }[topple.result] ?? '<i class="fa-solid fa-person" inert></i> Succeeded: stays standing';
            content.append(result);
        }
        return;
    }

    // Capture phase, so this runs before dnd5e's own click handler starts the roll
    html.addEventListener("click", event => {
        if (!event.target.closest?.('button[data-action="roll"]')) return;
        _pendingTopplePrompt = { messageId: message.id, targetActorUuid: topple.targetActorUuid, dc: topple.dc };
    }, { capture: true });
}

/**
 * Hook dnd5e.preRollSavingThrow: tag the save started from a Topple prompt, so a Legendary Resistance
 * spent on it later can be traced back to Topple.
 * @param {object} config
 * @param {object} dialog
 * @param {object} message
 */
export function onPreRollSavingThrow(config, dialog, message) {
    const pending = _pendingTopplePrompt;
    if (!pending || (config?.ability !== "con") || (config.subject?.uuid !== pending.targetActorUuid) || !message) return;
    foundry.utils.setProperty(message, `data.flags.${MODULE_ID}.toppleSave`, {
        promptId: pending.messageId,
        targetActorUuid: pending.targetActorUuid
    });
}

/** Update option: whether a Topple save's roll was a success before it was changed. */
const SAVED_BEFORE_OPTION = "nd5tToppleSavedBefore";

/** Active GM: changed Topple saves are handled one after the other. */
let _toppleChanges = Promise.resolve();

/**
 * Hook preUpdateChatMessage: tell the GM's client whether a changed Topple save succeeded before. Read from the
 * message's source, since other modules may change the prepared roll before the update.
 * @param {ChatMessage} message
 * @param {object} changes
 * @param {object} options
 */
export function onPreUpdateToppleSave(message, changes, options) {
    if (!("rolls" in changes) || !message.getFlag(MODULE_ID, "toppleSave")) return;
    const stored = message._source.rolls[0];
    const { total, options: { target } = {} } = ((typeof stored === "string") ? JSON.parse(stored) : stored) ?? {};
    if (Number.isFinite(total) && Number.isFinite(Number(target))) options[SAVED_BEFORE_OPTION] = total >= Number(target);
}

/**
 * Hook updateChatMessage: when a Legendary Resistance turns a failed Topple save into a success (dnd5e sets
 * `system.resisted` on the save message), or its changed roll now succeeds, remove the Prone condition again. When a
 * changed roll now fails, knock the target Prone.
 * Runs on the active GM, who can update the actor and the prompt card.
 * @param {ChatMessage} message
 * @param {object} changes
 * @param {object} options
 */
export function onUpdateToppleSave(message, changes, options) {
    if (!game.user.isActiveGM) return;
    const toppleSave = message.getFlag(MODULE_ID, "toppleSave");
    if (!toppleSave) return;
    const resisted = foundry.utils.getProperty(changes, "system.resisted") === true;
    // A reroll or Retroactive Advantage may have changed the result. After a Legendary Resistance it no longer counts
    if (!resisted && (!("rolls" in changes) || message.system.resisted)) return;
    const saved = resisted || Boolean(message.rolls[0]?.isSuccess);
    const savedBefore = options?.[SAVED_BEFORE_OPTION];
    _toppleChanges = _toppleChanges.then(() => _changeToppleResult(toppleSave, { resisted, saved, savedBefore }))
        .catch(err => console.error("Weapon Mastery | Error applying a changed Topple save:", err));
}

/**
 * Carry out the changed result of a Topple save.
 * @param {{promptId: string|null, targetActorUuid: string}} toppleSave
 * @param {{resisted: boolean, saved: boolean, savedBefore: boolean|undefined}} result
 */
async function _changeToppleResult(toppleSave, { resisted, saved, savedBefore }) {
    const target = fromUuidSync(toppleSave.targetActorUuid, { strict: false });
    const actor = target?.actor ?? target;
    if (!(actor instanceof Actor)) return;

    // Without a prompt (saves rolled automatically), only the roll itself tells what happened before
    const prompt = toppleSave.promptId ? game.messages.get(toppleSave.promptId) : null;
    const before = prompt?.getFlag(MODULE_ID, "topple.result") ?? null;
    if (!saved) {
        if (prompt ? (before !== "saved") : (savedBefore !== true)) return;
        await prompt?.setFlag(MODULE_ID, "topple.result", "prone");
        await applyProne(actor);
        return;
    }
    if (!resisted && (prompt ? (before !== "prone") : (savedBefore === true))) return;

    // Mark the prompt first: a failed-save result still on its way through the socket is then ignored
    // (resolveToppleSave skips prompts that have a result)
    await prompt?.setFlag(MODULE_ID, "topple.result", resisted ? "resisted" : "saved");

    // The failed save may still be applying Prone: wait for it a little (up to 2 s) rather than a fixed delay.
    // A prompt without a result had nothing applied yet, and now nothing will be.
    if (!prompt || before) {
        for (let i = 0; !_isProne(actor) && (i < 20); i++) await new Promise(resolve => setTimeout(resolve, 100));
    }
    if (_isProne(actor)) {
        await actor.toggleStatusEffect("prone", { active: false });
        debug(`Weapon Mastery | ${actor.name} ${resisted ? "used a Legendary Resistance" : "now succeeds"} against Topple; Prone removed`);
    }
}

/**
 * Hook dnd5e.rollSavingThrow: resolve the Topple prompt whose button started this save.
 * @param {D20Roll[]} rolls
 * @param {object} data
 * @param {string} data.ability
 * @param {Actor5e} data.subject
 */
export async function onRollSavingThrow(rolls, { ability, subject } = {}) {
    const pending = _pendingTopplePrompt;
    if (!pending || (ability !== "con") || (subject?.uuid !== pending.targetActorUuid)) return;
    _pendingTopplePrompt = null;

    try {
        const roll = rolls?.[0];
        if (!roll) return;
        const failed = roll.total < pending.dc;
        const message = game.messages.get(pending.messageId);

        if (subject.isOwner && (!message || message.canUserModify(game.user, "update"))) {
            if (failed) await applyProne(subject);
            await message?.setFlag(MODULE_ID, "topple.result", failed ? "prone" : "saved");
        } else {
            emitToActiveGM({
                action: "resolveToppleSave",
                messageId: pending.messageId,
                targetActorUuid: subject.uuid,
                failed
            }, { notify: "ND5T.NoGMConnected" });
        }
    } catch (err) {
        console.error("Weapon Mastery | Error resolving Topple saving throw:", err);
    }
}
