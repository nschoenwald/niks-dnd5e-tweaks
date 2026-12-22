/**
 * Dice So Nice: animate dice that a feature adds to an existing chat message (a changed roll), which Dice So Nice
 * doesn't animate by itself: it only animates rolls added to a message, not replaced ones.
 *
 * @introduced v14.176.1
 * @updated v14.176.2 (shorter wait on a client whose tab is hidden)
 */
import { debug } from "../context.js";

/** Longest wait for an animation before the card is updated anyway. */
const ANIMATION_TIMEOUT_MS = 10000;

/** The same while this client's tab is hidden: it only queues the animation, but others are watching theirs. */
const HIDDEN_TIMEOUT_MS = 3000;

/**
 * Whether chat waits for the dice: Dice So Nice's world setting "Immediately display chat messages" turns it off.
 * @returns {boolean}
 */
export function waitsForDice() {
    if (!game.dice3d) return false;
    return !game.settings.settings.has("dice-so-nice.immediatelyDisplayChatMessages")
        || !game.settings.get("dice-so-nice", "immediatelyDisplayChatMessages");
}

/**
 * Animate an evaluated roll with Dice So Nice on every client, with the visibility of `message` (whisper, blind,
 * ghost dice, hidden NPCs) and the dice of `user`. Resolves when the card may show the result: after the animation on
 * this client, at once when Dice So Nice doesn't hold chat messages back, after a timeout at the latest.
 * Never throws.
 *
 * @param {Roll} roll        Evaluated roll with only the dice to show.
 * @param {ChatMessage} message  The card the dice belong to.
 * @param {User} [user]      Whose dice (colors); default the card's author.
 * @returns {Promise<void>}
 */
export async function animateDiceForMessage(roll, message, user = message?.author) {
    if (!game.dice3d || !roll?.dice?.length) return;
    let shown;
    try {
        if (typeof game.dice3d.animateRoll === "function") {
            // Dice So Nice 6.4+: the same rules as a chat roll on each client
            shown = game.dice3d.animateRoll(roll, {
                author: user?.id ?? game.user.id,
                speaker: message.speaker,
                whisper: [...(message.whisper ?? [])],
                blind: message.blind ?? false
            });
        } else {
            const users = message.whisper?.length
                ? [...new Set([...message.whisper, message.author?.id].filter(Boolean))]
                : null;
            const blind = (message.blind ?? false) && !game.user.isGM;
            shown = game.dice3d.showForRoll(roll, user ?? game.user, true, users, blind, null, message.speaker);
        }
    } catch (err) {
        debug("Dice So Nice could not show the dice", err);
        return;
    }
    if (!waitsForDice()) return;
    let timer;
    await Promise.race([
        Promise.resolve(shown).catch(() => false),
        new Promise(resolve => { timer = setTimeout(resolve, document.hidden ? HIDDEN_TIMEOUT_MS : ANIMATION_TIMEOUT_MS); })
    ]);
    clearTimeout(timer);
}
