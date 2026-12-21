/**
 * Feature: Retroactive Critical Hit
 * Description: A button left of the total of an attack's damage card that changes the roll to a critical hit or back to a normal one, keeping the dice already rolled.
 *
 * @introduced v14.169.0
 * @updated v14.170.0 (players who can't change the damage see the button read-only)
 * @updated v14.173.1 (left of the total; with Show Only on Hover it is faded instead of hidden)
 * @updated v14.176.1 (Dice So Nice: see Dice Rerolls' showNewDice)
 */

/*
 * Overview
 *
 * - `convert.js`: the dice. Only the extra critical dice are rolled, and they are kept for the next change.
 * - This file: the button, the request to the active GM's client, and what follows the change.
 *
 * The GM's client makes the change, also for the roller's own card: it knows whether the damage was applied, rolls
 * where players can't interfere, and runs one change after the other together with Dice Rerolls (`enqueueRollChange`).
 * The card then carries `flags.niks-dnd5e-tweaks.retroCritical`: `{ isCritical, applied }`, `applied` being the total
 * that was applied before the change (null if none), so the card can show the difference. Hit Points stay as they are.
 *
 * What follows: dnd5e's damage tray and Player Damage Prompt read the new rolls; Crusher & Slasher add or remove their
 * critical hit effects; Chromatic Orb checks its dice again. `dnd5e.rollDamage` isn't called again.
 *
 * When the attack roll itself changed after it was made (Retroactive Advantage, Dice Rerolls) and no longer fits the
 * damage, the button is highlighted. It never switches by itself: the GM may have ruled otherwise.
 *
 * Users who may not change the card but see its result get the button read-only, as an indicator, without that highlight.
 *
 * Not offered on midi-qol cards: midi-qol keeps its own copy of the damage and may have applied it.
 */
import { MODULE_ID, debug, getSetting, log } from "../../../context.js";
import { getAttackD20 } from "../../../utils/attack-lookup.js";
import { isMidiMessage } from "../../../utils/module-compat.js";
import { newestMessages } from "../../../utils/recent-messages.js";
import { emitSocket, emitToActiveGM, registerSocketHandlers } from "../../../utils/socket-router.js";
import { attackOf, syncCriticalEffects } from "../damage-feats/index.js";
import { cardTotal, enqueueRollChange, showNewDice, wasDamageApplied } from "../rerolls/index.js";
import { CriticalConversionError, convertRolls, isCriticalDamage } from "./convert.js";

const FLAG = "retroCritical";

const _label = key => `ND5T.RetroCritical.${key}`;

/**
 * Initialize. Called once in `setup`.
 */
export function initRetroactiveCritical() {
    Hooks.on("dnd5e.renderChatMessage", (message, html) => {
        try {
            _onRender(message, html instanceof HTMLElement ? html : html?.[0]);
        } catch (err) {
            console.error(`${MODULE_ID} | Retroactive Critical Hit: the button failed`, err);
        }
    });
    Hooks.on("updateChatMessage", _onUpdateChatMessage);
    log("Retroactive Critical Hit initialized");
}

/**
 * Whether a card can be changed between a critical and a normal hit at all.
 * @param {ChatMessage|undefined} message
 * @returns {boolean}
 */
function _isConvertible(message) {
    if ((message?.type !== "damage") || !getSetting("enableRetroactiveCritical") || isMidiMessage(message)) return false;
    const activity = message.system?.activity?.type ?? message.getAssociatedActivity?.()?.type;
    return (activity === "attack") && message.rolls.some(roll => roll.dice.length);
}

/**
 * Whether a user may change a card between a critical and a normal hit.
 * @param {ChatMessage|undefined} message
 * @param {User} user
 * @returns {boolean}
 */
function _canChange(message, user) {
    if (!_isConvertible(message)) return false;
    if (user.isGM) return true;
    // The roller of a blind roll doesn't see its dice
    if (message.blind) return false;
    return (message.author === user) || Boolean(message.getAssociatedActor?.()?.testUserPermission(user, "OWNER"));
}

/**
 * What the attack roll says now, if it was changed after it was made and the damage doesn't fit it any more.
 * @param {ChatMessage} message  The damage card.
 * @returns {boolean|null}  Whether it is a critical hit, or null when nothing needs attention.
 */
function _changedAttack(message) {
    const roll = getAttackD20(attackOf(message));
    if (!roll || !(roll.options?.nd5tOriginalResults || roll.options?.nd5tRerolls)) return null;
    const isCritical = Boolean(roll.isCritical);
    return (isCritical === isCriticalDamage(message.rolls)) ? null : isCritical;
}

/* -------------------------------------------- */
/*  The damage card                             */
/* -------------------------------------------- */

function _onRender(message, html) {
    if (!html || (message.type !== "damage")) return;
    html.querySelectorAll(".nd5t-retro-critical, .nd5t-retro-critical-note").forEach(el => el.remove());
    const total = html.querySelector(".icon-row > button.dice-roll");
    if (!total) return;

    const applied = message.flags?.[MODULE_ID]?.[FLAG]?.applied;
    const difference = Number.isFinite(applied) ? (cardTotal(message.rolls) - applied) : 0;
    if (difference && message.isContentVisible) {
        const note = document.createElement("p");
        note.className = "nd5t-retro-critical-note";
        note.textContent = game.i18n.format(_label("Applied"), { applied, difference: difference.signedString() });
        total.parentElement.after(note);
    }

    if (!message.isContentVisible || !_isConvertible(message)) return;
    const readOnly = !_canChange(message, game.user);
    const critical = isCriticalDamage(message.rolls);
    // Only a hint for those who can act on it
    const changed = readOnly ? null : _changedAttack(message);
    let label = readOnly
        ? game.i18n.localize(critical ? "DND5E.CriticalHit" : _label("NormalHit"))
        : game.i18n.localize(_label(critical ? "ToNormal" : "ToCritical"));
    if (changed !== null) label = `${game.i18n.localize(_label(changed ? "AttackCritical" : "AttackNormal"))} ${label}`;

    const button = document.createElement("button");
    button.type = "button";
    button.className = "nd5t-retro-arrow nd5t-retro-critical";
    if (changed !== null) button.classList.add("nd5t-retro-suggested");
    else if (getSetting("retroactiveAdvantageHoverOnly")) button.classList.add("nd5t-hover-only");
    button.dataset.tooltip = label;
    button.setAttribute("aria-label", label);
    button.setAttribute("aria-pressed", String(critical));
    button.innerHTML = `<i class="fa-solid fa-burst" inert></i>`;
    if (readOnly) {
        button.disabled = true;
        button.classList.add("nd5t-retro-readonly");
    } else button.addEventListener("click", event => {
        event.preventDefault();
        event.stopPropagation();
        button.disabled = true;
        // The card is drawn again after the change; this only matters when nothing changed
        setTimeout(() => { button.disabled = false; }, 2000);
        _request(message, !critical);
    });
    total.before(button);
}

/**
 * updateChatMessage: the damage cards of a changed attack roll show whether they still fit it.
 * @param {ChatMessage} message
 * @param {object} changes
 */
function _onUpdateChatMessage(message, changes) {
    if (!("rolls" in changes) || (message.type !== "attack") || !getSetting("enableRetroactiveCritical")) return;
    for (const other of newestMessages()) {
        if ((other.type === "damage") && (attackOf(other) === message)) ui.chat?.updateMessage(other);
    }
}

/**
 * Redraw the button on the newest cards (after a setting change).
 */
export function refreshRetroactiveCritical() {
    for (const message of newestMessages()) if (message.type === "damage") ui.chat?.updateMessage(message);
}

/* -------------------------------------------- */
/*  The change                                  */
/* -------------------------------------------- */

function _request(message, critical) {
    const data = { action: "retroactiveCritical", messageId: message.id, critical };
    if (game.users.activeGM?.isSelf) _enqueue(data, game.user);
    else emitToActiveGM(data, { notify: "ND5T.NoGMConnected" });
}

function _enqueue(data, user) {
    enqueueRollChange(async () => {
        const refused = await _perform(data, user);
        if (!refused) return;
        if (user.isSelf) _showRefusal();
        else emitSocket({ action: "retroactiveCriticalRefused" }, { to: user });
    }, "Retroactive Critical Hit");
}

function _showRefusal() {
    ui.notifications.warn(_label("Refused"), { localize: true });
}

/**
 * Check a request and carry it out, on the active GM's client.
 * @param {{messageId: string, critical: boolean}} data
 * @param {User} user  Who asked, as the server names them.
 * @returns {Promise<boolean>}  Whether it was refused.
 */
async function _perform({ messageId, critical }, user) {
    const message = game.messages.get(messageId);
    if (!_canChange(message, user) || (typeof critical !== "boolean")) return true;
    // Two clicks in a row
    if (isCriticalDamage(message.rolls) === critical) return false;

    const before = cardTotal(message.rolls);
    let converted;
    try {
        const activity = message.getAssociatedActivity?.();
        converted = await convertRolls(message.rolls, critical, activity?.getRollData?.() ?? {});
    } catch (err) {
        if (!(err instanceof CriticalConversionError)) throw err;
        debug(`Retroactive Critical Hit | ${messageId}: ${err.message}`);
        return true;
    }
    if (converted.fresh.length) await showNewDice(message, converted.fresh, user);
    if (!game.messages.has(messageId)) return false;

    // The total that was applied stays the one from before the first change
    const earlier = message.getFlag(MODULE_ID, FLAG)?.applied;
    const applied = earlier ?? (wasDamageApplied(message) ? before : null);
    await message.update({ rolls: converted.rolls, flags: { [MODULE_ID]: { [FLAG]: { isCritical: critical, applied } } } });
    await syncCriticalEffects(message);
    debug(`Retroactive Critical Hit | ${user.name}: ${messageId} is ${critical ? "critical" : "normal"}, ${before} → ${cardTotal(message.rolls)}`);
    return false;
}

function _onSocketMessage(data, senderId) {
    const sender = game.users.get(senderId);
    if (!sender) return;
    if (data.action === "retroactiveCriticalRefused") {
        if (sender.isGM) _showRefusal();
    } else if (game.users.activeGM?.isSelf) _enqueue(data, sender);
}

registerSocketHandlers("Retroactive Critical Hit", ["retroactiveCritical", "retroactiveCriticalRefused"], _onSocketMessage);
