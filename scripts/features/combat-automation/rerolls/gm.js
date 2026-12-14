/**
 * Dice Rerolls: The active GM's client checks every request, pays, rolls, updates the card and logs.
 * Part of the feature in `./index.js` (history and overview there).
 */
import { MODULE_ID, debug, getSetting } from "../../../context.js";
import { emitSocket, emitToActiveGM, registerSocketHandlers } from "../../../utils/socket-router.js";
import { replaceDeathSave } from "./death-saves.js";
import { cardTotal, rerollDice } from "./engine.js";
import { postLog } from "./log.js";
import { RULES, getOffer, turnKeyOf } from "./rules.js";

/** Longest wait for Dice So Nice before the card is updated anyway. */
const ANIMATION_TIMEOUT_MS = 10000;

/** Requests run one after the other, so two quick clicks can't both pass the limit check. */
let _queue = Promise.resolve();

/** GM's client: damage cards whose damage was applied to someone this session, by message id. */
const _appliedCards = new Set();

/** This client: cards it already reported as applied. */
const _reportedCards = new Set();

/**
 * Ask for a reroll. Every request goes to the active GM's client, also the GM's own.
 * @param {ChatMessage} message
 * @param {string} feature
 * @param {import("./engine.js").RerollDie[]} dice
 */
export function requestReroll(message, feature, dice) {
    const data = {
        action: "diceReroll",
        messageId: message.id,
        feature,
        dice: dice.map(({ key, value }) => ({ key, value }))
    };
    if (game.users.activeGM?.isSelf) _enqueue(data, game.user);
    else emitToActiveGM(data, { notify: "ND5T.NoGMConnected" });
}

/**
 * GM's client: run a change of a chat card's rolls after the ones before it.
 * @param {() => Promise<void>} change
 * @param {string} feature  For the error message.
 */
export function enqueueRollChange(change, feature) {
    _queue = _queue.then(change).catch(err => console.error(`${MODULE_ID} | ${feature}: changing the roll failed`, err));
}

function _enqueue(data, user) {
    enqueueRollChange(async () => {
        const refused = await _perform(data, user);
        if (!refused) return;
        debug(`Dice Rerolls | Refused ${data.feature} of ${user.name}: ${refused}`);
        if (user.isSelf) _showRefusal(refused);
        else emitSocket({ action: "diceRerollRefused", reason: refused }, { to: user });
    }, "Dice Rerolls");
}

function _showRefusal(reason) {
    ui.notifications.warn(reason, { localize: true });
}

/**
 * Check a request and carry it out.
 * @param {{messageId: string, feature: string, dice: {key: string, value: number}[]}} data
 * @param {User} user  Who asked, as the server names them.
 * @returns {Promise<string|null>}  Localization key of why it was refused, or null when done.
 */
async function _perform(data, user) {
    const message = game.messages.get(data.messageId);
    const offer = getOffer(message, data.feature, user);
    if (typeof offer === "string") return offer;

    // The chosen dice must still be on the card as the player saw them, each only once
    const requested = Array.isArray(data.dice) ? data.dice : [];
    const chosen = [...new Set(requested.map(d => d?.key))].map(key => offer.dice.find(d => d.key === key));
    const seen = new Map(requested.map(d => [d?.key, d?.value]));
    if (!chosen.length || (chosen.length > offer.max)) return "ND5T.Reroll.Refused.Dice";
    if (chosen.some(d => !d || (d.value !== seen.get(d.key)))) return "ND5T.Reroll.Refused.Dice";

    const before = cardTotal(message.rolls);
    const { rolls, changes } = await rerollDice(message.rolls, chosen, data.feature, offer.bonus);
    const after = cardTotal(rolls);
    // Only now, so an error while rolling costs nothing
    if (offer.pay && !(await offer.pay())) return "ND5T.Reroll.Refused.Cost";
    await showNewDice(message, changes, user);

    const applied = wasDamageApplied(message);
    if (game.messages.has(message.id)) {
        const outcome = (message.system?.type === "death") ? await replaceDeathSave(message, offer.actor, rolls[0]) : {};
        await message.update({ rolls, ...outcome });
    }
    const note = await postLog({
        message, rule: RULES[data.feature], actor: offer.actor, user, turn: turnKeyOf(offer.actor),
        changes, before, after, applied, bonus: offer.bonus, mark: offer.mark
    });
    if (note) ui.notifications.warn(note);
    debug(`Dice Rerolls | ${user.name}: ${data.feature} on ${message.id}, ${before} → ${after}`, changes);
    return null;
}

/**
 * Show the new dice, and only them, with Dice So Nice, in the colors of whoever asked. It doesn't animate a changed
 * roll by itself.
 */
export async function showNewDice(message, changes, user) {
    if (!game.dice3d) return;
    try {
        const { Die, OperatorTerm } = foundry.dice.terms;
        const DieClass = CONFIG.Dice.terms.d ?? Die;
        const terms = [];
        for (const { die, result } of changes) {
            if (terms.length) terms.push(new OperatorTerm({ operator: "+" }));
            const options = die.type ? { flavor: die.type } : {};
            terms.push(new DieClass({ number: 1, faces: die.faces, results: [{ result, active: true }], options }));
        }
        for (const term of terms) term._evaluated = true;
        const roll = Roll.fromTerms(terms);
        const users = message.whisper?.length ? [...new Set([...message.whisper, message.author?.id].filter(Boolean))] : null;
        const shown = game.dice3d.showForRoll(roll, user, true, users, message.blind ?? false, null, message.speaker);
        await Promise.race([shown, new Promise(resolve => { setTimeout(resolve, ANIMATION_TIMEOUT_MS); })]);
    } catch (err) {
        debug("Dice Rerolls | Dice So Nice could not show the dice", err);
    }
}

// ── Damage that was already applied ───────────────────────────────────

/**
 * Whether a card's damage was applied: reported by the applying client this session, or by a Player Damage Prompt.
 * @param {ChatMessage} message
 * @returns {boolean}
 */
export function wasDamageApplied(message) {
    if (_appliedCards.has(message.id)) return true;
    return game.messages.some(m => {
        const flags = m.flags?.[MODULE_ID];
        return flags?.damageApplied && (flags.damageMessageId === message.id);
    });
}

/**
 * `dnd5e.applyDamage` only runs on the client that applied the damage: tell the active GM's client once per card.
 * The damage tray names the card as `origin`, the right-click menu as `originatingMessage`.
 */
export function reportAppliedDamage(actor, amount, options) {
    if (!getSetting("enableDiceRerolls") && !getSetting("enableRetroactiveCritical")) return;
    const card = [options?.origin, options?.originatingMessage].find(m => ["damage", "healing"].includes(m?.type));
    if (!card || _reportedCards.has(card.id)) return;
    if (game.users.activeGM?.isSelf) _appliedCards.add(card.id);
    else if (!emitToActiveGM({ action: "diceRerollApplied", messageId: card.id })) return;
    _reportedCards.add(card.id);
}

// ── Socket ────────────────────────────────────────────────────────────

function onSocketMessage(data, senderId) {
    const sender = game.users.get(senderId);
    if (!sender) return;
    if (data.action === "diceRerollRefused") {
        if (sender.isGM && String(data.reason).startsWith("ND5T.Reroll.")) _showRefusal(data.reason);
        return;
    }
    if (!game.users.activeGM?.isSelf) return;
    if (data.action === "diceRerollApplied") {
        if (game.messages.has(data.messageId)) _appliedCards.add(data.messageId);
    } else if (data.action === "diceReroll") {
        _enqueue(data, sender);
    }
}

registerSocketHandlers("Dice Rerolls", ["diceReroll", "diceRerollRefused", "diceRerollApplied"], onSocketMessage);
