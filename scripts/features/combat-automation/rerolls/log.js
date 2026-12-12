/**
 * Dice Rerolls: The chat message that logs each reroll. It is also the record the limits are checked against.
 * Part of the feature in `./index.js` (history and overview there).
 *
 * The GM's client creates it, so players can neither edit nor delete it (Foundry allows both only to a message's
 * author and GMs). The rolled card itself belongs to the player who rolled it and proves nothing.
 */
import { MODULE_ID } from "../../../context.js";

const FLAG = "diceReroll";

/**
 * @typedef {object} RerollLog
 * @property {string} feature
 * @property {string} messageId    The card whose dice were rerolled.
 * @property {string|null} actorUuid
 * @property {string} userId       Who asked for the reroll.
 * @property {string|null} turn    Combat turn of the reroll.
 * @property {{faces: number, from: number, to: number}[]} dice
 * @property {string|null} mark     What a limit is bound to besides the card and the turn (Fanatical Focus: the Rage).
 * @property {number} before       Total of the card before and after.
 * @property {number} after
 */

/**
 * The logged rerolls that match. Only messages written by a GM count.
 * @param {(log: RerollLog) => boolean} matches
 * @returns {RerollLog[]}
 */
export function findLogs(matches) {
    const found = [];
    for (const message of game.messages) {
        const log = message.flags?.[MODULE_ID]?.[FLAG];
        if (log && message.author?.isGM && matches(log)) found.push(log);
    }
    return found;
}

/**
 * The dice of a reroll as text: "Longbow d8, 2 → 7", joined by semicolons.
 * @param {{die: object, from: number, to: number}[]} changes
 * @returns {string}
 */
function _diceText(changes) {
    return changes.map(({ die, from, to }) => `${die.source ? `${die.source} ` : ""}d${die.faces}, ${from} → ${to}`).join("; ");
}

/**
 * Post the log message of a reroll, for the same people who see the card.
 * @param {object} data
 * @param {ChatMessage} data.message      The card whose dice were rerolled.
 * @param {RerollRule} data.rule
 * @param {Actor5e|null} data.actor
 * @param {User} data.user                Who asked for the reroll.
 * @param {string|null} data.turn
 * @param {object[]} data.changes         From `rerollDice`.
 * @param {number} data.before
 * @param {number} data.after
 * @param {{value: number}} [data.bonus]  Added to the new roll.
 * @param {string} [data.mark]
 * @param {boolean} data.applied          Whether the card's damage was already applied to someone.
 */
export async function postLog({ message, rule, actor, user, turn, changes, before, after, applied, bonus = null, mark = null }) {
    const escape = foundry.utils.escapeHTML;
    const isHealing = message.type === "healing";
    const name = message.speaker?.alias || actor?.name || user.name;
    const lead = game.i18n.format(`ND5T.Reroll.Log.${user.isGM ? "ByGM" : "ByPlayer"}${rule.id === "manual" ? "Manual" : ""}`, {
        name: escape(name),
        feature: escape(game.i18n.localize(rule.label))
    });
    const totalKey = { damage: "Damage", healing: "Healing" }[message.type] ?? "Total";
    const total = game.i18n.format(`ND5T.Reroll.Log.${totalKey}`, {
        // A tiebreaker's decimals don't add up exactly
        before: Math.round(before * 100) / 100,
        after: Math.round(after * 100) / 100
    });
    const difference = after - before;
    const note = (applied && difference)
        ? game.i18n.format(isHealing ? "ND5T.Reroll.Log.HealingApplied" : "ND5T.Reroll.Log.DamageApplied", {
            difference: difference.signedString()
        })
        : "";

    // A private card's author sees it without being in its whisper list, but not this message by the GM
    const whisper = [...(message.whisper ?? [])];
    if (whisper.length && !message.blind && message.author && !whisper.includes(message.author.id)) {
        whisper.push(message.author.id);
    }
    await ChatMessage.create({
        content: `<div class="nd5t-reroll-log"><p>${lead} ${escape(_diceText(changes))}${bonus?.value ? ` (${bonus.value.signedString()})` : ""}. <strong>${total}</strong></p>${
            note ? `<p class="nd5t-reroll-applied">${note}</p>` : ""}</div>`,
        speaker: { ...(message.speaker ?? {}) },
        whisper,
        blind: message.blind,
        flags: {
            [MODULE_ID]: {
                [FLAG]: {
                    feature: rule.id,
                    messageId: message.id,
                    actorUuid: actor?.uuid ?? null,
                    userId: user.id,
                    turn,
                    mark,
                    dice: changes.map(({ die, from, to }) => ({ faces: die.faces, from, to })),
                    before,
                    after
                }
            }
        }
    });
    return note;
}
